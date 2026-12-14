import {network,arrivals} from './island-dispatch.js?v=10';

// Independent classroom assumptions. Units are seconds, years and relative cost points.
export const defaults={
 target:150,localShare:30,peakDays:45,years:50,level:false,
 change:{time:65,spacing:30,vertical:6,build:100,perMetre:4,upkeep:1,life:30,cycles:1500000},
 merge:{time:12,spacing:12,vertical:4,build:145,perMetre:12,upkeep:2,life:22,cycles:750000}
};

export function junctionGraph(lines){
 const graph=network(lines);
 const hubs=graph.stops.filter(s=>s.lines.size>1).map(s=>{
   const ports=[...s.ports.values()].map(p=>({...p,name:lines[p.line].name,colour:lines[p.line].colour}));
   const depths=ports.map(p=>p.point.d);
   return {id:s.id,name:s.name,ports,span:Math.max(...depths)-Math.min(...depths),connected:!!s.path}
 });
 return {...graph,hubs,lines}
}

// Match the three waves used by Island flow. Preserve all itineraries across
// designs so the only time differences come from junctions and their queues.
export function shortest(start,end,allowed){
 if(start===end)return [];
 const best=new Map([[start,0]]),via=new Map(),open=new Set([start]);
 while(open.size){
   let s;
   for(const candidate of open)if(!s||best.get(candidate)<best.get(s))s=candidate;
   if(s===end)break;
   open.delete(s);
   for(const e of s.edges){
     if(allowed&&!allowed.has(e.block))continue;
     const d=best.get(s)+e.block.length;
     if(d>=(best.get(e.to)??Infinity))continue;
     best.set(e.to,d);via.set(e.to,{s,e});open.add(e.to)
   }
 }
 if(!via.has(end))return null;
 const path=[];
 for(let p=end;p!==start;p=via.get(p).s)path.push(via.get(p).e);
 return path.reverse()
}

export function manifest(graph,population,localShare=defaults.localShare){
 const index=new Map(graph.lines.map((l,i)=>[l,i]));
 const bookings=[];
 let seed=41,quota=0;
 const random=()=>((seed=seed*16807%2147483647)/2147483647);
 for(const [hour,back] of [10,50,90].entries()){
   for(const e of arrivals(population,10,back,0,graph.targets,35)){
     const destination=graph.targets[e.dest];
     let path=destination.path;
     // Keep the same parties, directions and arrival times. Swap the hub
     // for a different connected stop on a deterministic share of bookings.
     quota+=localShare;
     if(quota>=100&&graph.targets.length>1){
       quota-=100;
       const k=Math.floor(random()*(graph.targets.length-1));
       path=shortest(graph.targets[k>=e.dest?k+1:k],destination)
     }
     const route=e.back?path.slice().reverse().map(x=>({block:x.block,dir:1-x.dir})):path;
     bookings.push(itinerary(index,route,(hour*60+e.minute)*60,e.out+e.back))
   }
 }
 return bookings
}

export function itinerary(index,route,t,n){
 const changes=[];
 let travel=0,prev;
 for(const {block,dir} of route){
   const from=dir?block.b:block.a,line=index.get(block.line);
   if(prev!==undefined&&prev!==line){
     const gap=Math.abs(from.ports.get(prev).point.d-from.ports.get(line).point.d);
     changes.push({hub:from.id,from:prev,to:line,gap,at:travel,exit:block})
   }
   travel+=block.length*3.6/60+15;
   prev=line
 }
 return {t,n,changes,travel}
}

function stats(){
 return {passengers:0,seconds:0,groups:0,wait:0,samples:[],pairs:new Map(),next:new Map()}
}
function record(s,n,delay,wait){
 s.passengers+=n;s.seconds+=n*delay;s.wait+=n*wait;s.groups++;
 s.samples.push([delay,n])
}
function finish(s){
 let remaining=.95*s.passengers;
 s.p95=0;s.mean=s.seconds/(s.passengers||1);
 for(const [delay,n] of s.samples.sort((a,b)=>a[0]-b[0])){
   remaining-=n;
   if(remaining<=0){s.p95=delay;break}
 }
 delete s.samples;delete s.next
}

// Earliest ready party first, including parties arriving from another junction.
// A transfer takes a departure slot on its outgoing branch. Through carts
// reserve a single shared merge slot. No headway here is a safety specification.
export function run(graph,bookings,design,cfg){
 const sites=new Map(graph.hubs.map(h=>[h.id,stats()]));
 const total=stats(),events=[];
 let transfers=0,rideSeconds=0,affected=0,multiple=0;
 const through=new Map();
 function queue(v){
   let a=0,b=events.length;
   while(a<b){
     const m=(a+b)>>1;
     if(events[m].ready>=v.ready)a=m+1;else b=m
   }
   events.splice(a,0,v)
 }
 function arrive(v){
   const {trip,i,delay}=v,change=trip.changes[i];
   if(!change){record(total,trip.n,delay,v.wait);return}
   const mode=design.get(change.hub),p=cfg[mode];
   v.time=p.time+(cfg.level?0:change.gap*p.vertical);
   v.ready=trip.t+change.at+delay+(mode==='change'?v.time:0);
   queue(v)
 }
 for(const trip of bookings){
   rideSeconds+=trip.travel*trip.n;
   if(trip.changes.length)affected+=trip.n;
   if(trip.changes.filter(c=>design.get(c.hub)==='change').length>=2)multiple+=trip.n;
   for(let i=1;i<trip.changes.length;i++){
     const prev=trip.changes[i-1],next=trip.changes[i];
     const key=[prev.to,...[prev.hub,next.hub].sort((a,b)=>a-b)].join(',');
     through.set(key,(through.get(key)||0)+trip.n)
   }
   arrive({trip,i:0,delay:0,wait:0})
 }
 while(events.length){
   const v=events.pop(),{trip,i,time,ready}=v,c=trip.changes[i],s=sites.get(c.hub);
   const mode=design.get(c.hub),p=cfg[mode],change=mode==='change';
   const key=change?c.exit:'shared';
   const slot=change?Math.ceil(ready/p.spacing)*p.spacing:ready;
   const start=Math.max(slot,s.next.get(key)??0),wait=start-ready;
   s.next.set(key,start+p.spacing);
   if(change)transfers+=trip.n;
   record(s,trip.n,time+wait,wait);
   const pair=c.from+','+c.to;
   s.pairs.set(pair,(s.pairs.get(pair)||0)+trip.n);
   v.delay+=time+wait;v.wait+=wait;v.i++;arrive(v)
 }
 for(const s of [total,...sites.values()])finish(s);
 return {sites,total,transfers,affected,rideSeconds,multiple,through}
}

export function lifecycle(hub,mode,normal,peak,cfg){
 const p=cfg[mode],annual=normal*(365-cfg.peakDays)+peak*cfg.peakDays;
 // One equipment cycle per party. Scale the base plant by the number
 // of extra lines. Renew the wear package, not the whole excavation.
 const units=hub.ports.length-1;
 const build=units*p.build+(cfg.level?0:hub.span*p.perMetre);
 const life=Math.min(p.life,annual?p.cycles/annual:Infinity);
 const renewals=Math.max(0,Math.ceil(cfg.years/life-1e-9)-1);
 const cost=build+units*(cfg.years*p.upkeep+renewals*p.build*.35);
 return {annual,build,life,renewals,cost}
}

export function compare(graph,cfg=defaults,stayAboard=[],bookings){
 const days=bookings??[manifest(graph,2200,cfg.localShare),manifest(graph,30000,cfg.localShare)];
 function trial(design){
   const [normal,peak]=days.map(d=>run(graph,d,design,cfg));
   const sites=new Map();
   let cost=0,build=0,renewals=0,life=Infinity,misses=0;
   for(const h of graph.hubs){
     const a=normal.sites.get(h.id),b=peak.sites.get(h.id),mode=design.get(h.id);
     const asset=lifecycle(h,mode,a.groups,b.groups,cfg);
     const worst=Math.max(a.p95,b.p95),used=!!(a.groups+b.groups);
     sites.set(h.id,{...asset,worst,used,mode,normal:a,peak:b});
     if(!used)continue;
     if(worst>cfg.target)misses++;
     cost+=asset.cost;build+=asset.build;renewals+=asset.renewals;life=Math.min(life,asset.life)
   }
   return {design,sites,normal,peak,cost,build,renewals,life,misses}
 }
 const pure=mode=>trial(new Map(graph.hubs.map(h=>[h.id,mode])));
 const change=pure('change'),merge=pure('merge');
 // Screen each site against both waves, then retest the mixed queue timings.
 const pick=new Map();
 for(const h of graph.hubs){
   const a=change.sites.get(h.id),b=merge.sites.get(h.id);
   const useMerge=a.worst<=cfg.target?b.worst<=cfg.target&&b.cost<a.cost:
     b.worst<=cfg.target||b.worst<a.worst;
   pick.set(h.id,useMerge||stayAboard.includes(h.id)?'merge':'change')
 }
 // Costs and cycle counts depend on the fixed bookings. Only queue times
 // depend on adjacent designs. Price the combinations first, then replay
 // the cheapest candidates until both days meet the service target.
 const busy=graph.hubs.filter(h=>change.sites.get(h.id).used&&!stayAboard.includes(h.id));
 const fixed=stayAboard.reduce((n,id)=>n+(merge.sites.get(id)?.used?merge.sites.get(id).cost:0),0);
 const exact=busy.length<=10;
 let mix=trial(pick);
 if(exact){
   const options=[];
   for(let mask=0;mask<2**busy.length;mask++){
     let cost=fixed;
     const design=new Map(pick);
     busy.forEach((h,i)=>{
       const m=!!(mask&(1<<i));
       design.set(h.id,m?'merge':'change');
       cost+=(m?merge:change).sites.get(h.id).cost
     });
     if(mix.misses||cost<mix.cost)options.push({cost,design})
   }
   options.sort((a,b)=>a.cost-b.cost);
   for(const {design} of options){
     const candidate=trial(design);
     if(!candidate.misses){mix=candidate;break}
   }
 }
 return {change,merge,mix,exact}
}
