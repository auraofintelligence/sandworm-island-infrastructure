import {accessReport} from './beach-access.js';

// Proximity is a trial interchange rule. Keep the original drawing unmodified.
export function network(traces){
 const stops=[],blocks=[];
 let markers=0;
 const lookup=new Map();
 traces.forEach((line,i)=>{
   if(line.amity)return; // Freight must not create passenger shortcuts or stops.
   const ports=[];
   line.points.forEach((p,j)=>{
     if(!p.name)return;
     markers++;
     let stop=stops.find(s=>!s.lines.has(i)&&Math.hypot(s.x-p.x,s.z-p.z)<=25);
     if(!stop){
       stop={id:stops.length,name:p.name,x:p.x,z:p.z,lines:new Set(),ports:new Map(),edges:[],distance:Infinity};
       stops.push(stop)
     }
     stop.lines.add(i);stop.ports.set(i,{line:i,index:j,point:p});lookup.set(p,stop);ports.push({stop,at:p.at})
   });
   if(ports.length<2)return;
   if(line.loop)ports.push({...ports[0],at:ports[0].at+line.length});
   for(let j=1;j<ports.length;j++){
     const a=ports[j-1],b=ports[j],length=b.at-a.at;
     if(length<=0)continue;
     const block={a:a.stop,b:b.stop,length,at:a.at,line};
     blocks.push(block);
     a.stop.edges.push({block,dir:0,to:b.stop});
     b.stop.edges.push({block,dir:1,to:a.stop})
   }
 });
 const origin=stops.find(s=>s.name==='Junner Street')||stops[0];
 const access=accessReport(traces.map(line=>line.amity?{points:[]}:line));
 for(const c of access)if(c.best&&c.best.max<=400)lookup.get(c.best.p).beach=c.beach;
 if(origin){
   origin.distance=0;origin.path=[];
   const todo=new Set(stops);
   while(todo.size){
     let a;
     for(const s of todo)if(!a||s.distance<a.distance)a=s;
     if(!Number.isFinite(a.distance))break;
     todo.delete(a);
     for(const e of a.edges){
       const d=a.distance+e.block.length;
       if(e.to.distance>d){e.to.distance=d;e.to.path=[...a.path,e]}
     }
   }
 }
 const targets=stops.filter(s=>s.path?.length);
 return {stops,blocks,targets,markers,origin,access,unreachable:stops.filter(s=>!s.path)}
}

// Maximum shared-section clearance is based on simulated vehicle exit times.
// Once the opposing queue wins, drain every in-flight vehicle before reversing.
export function control(b,t,adaptive,limit){
 const [left,right]=b.queues;
 if(!left.length&&!right.length)return;
 if(b.dir==null)b.dir=(!left.length||right.length&&right[0].since<left[0].since)?1:0;
 const same=b.queues[b.dir],other=b.queues[1-b.dir];
 const cycling=adaptive&&(same.length+other.length>=4||b.moving.length>=2);
 if(other.length&&(!same.length||t-b.phase>=limit||
   (!cycling&&other[0].since<same[0].since)))b.drain=true;
 if(b.drain){
   if(b.moving.length)return;
   b.dir=1-b.dir;b.phase=t;b.drain=false;b.switches++;
 }
 if(t<b.next)return;
 const v=b.queues[b.dir].shift();
 if(v){if(!b.moving.length)b.phase=t;v.grouped=cycling;return v}
}
export function simulation(graph,settings){
 const {fleet,seats,speed,phase,headway,adaptive,robots,payload}=settings;
 const blocks=new Map(graph.blocks.map(b=>[b,{...b,queues:[[],[]],moving:[],phase:0,next:0,dir:null,drain:false,switches:0}]));
 const targets=graph.targets.map(s=>({...s,out:0,back:0,bins:0,reserved:0,reservedKg:0,waitingSince:null,binSince:null}));
 const trips=new Set();
 const state={t:0,targets,blocks,trips,arrivals:0,delivered:0,waste:0,removed:0,peak:0,waitSeconds:0,departures:0};
 function demand(dest,out,back,kg){
   const s=targets[dest];
   if(!s||![out,back,kg].every(n=>Number.isSafeInteger(n)&&n>=0))throw Error('Invalid arrival');
   s.out+=out;s.back+=back;s.bins+=kg;
   if(out+back)s.waitingSince??=state.t;
   if(kg)s.binSince??=state.t;
   state.arrivals+=out+back;state.waste+=kg
 }
 function enqueue(v){
   const e=v.s.path[v.i],b=blocks.get(e.block);
   v.since=state.t;v.dir=v.home?1-e.dir:e.dir;
   b.queues[v.dir].push(v)
 }
 function launch(waste){
   let best,score=-1;
   for(const s of targets){
     const load=waste?s.bins-s.reservedKg:s.out+Math.max(0,s.back-s.reserved);
     if(load<=0)continue;
     const age=state.t-(waste?s.binSince:s.waitingSince);
     const rank=age+60*Math.min(4,load/(waste?payload:seats));
     if(rank>score){best=s;score=rank}
   }
   if(!best)return false;
   const s=best,people=waste?0:Math.min(s.out,seats),reserve=waste?0:Math.min(seats,s.back-s.reserved);
   const kg=waste?Math.min(payload,s.bins-s.reservedKg):0;
   s.out-=people;s.reserved+=reserve;s.reservedKg+=kg;
   if(!s.out&&s.back===s.reserved)s.waitingSince=null;
   const v={s,i:0,home:false,waste,people,reserve,kg};
   trips.add(v);enqueue(v);state.departures++;return true
 }
 function exit(v){
   v.i+=v.home?-1:1;
   const s=v.s;
   if(v.i===s.path.length){
     state.delivered+=v.people;
     s.reserved-=v.reserve;s.reservedKg-=v.kg;
     v.people=v.waste?0:Math.min(seats,s.back-s.reserved);
     s.back-=v.people;s.bins-=v.kg;
     if(!s.out&&!s.back)s.waitingSince=null;
     if(!s.bins)s.binSince=null;
     v.home=true;v.i--;v.turn=state.t+60
   }else if(v.i<0){
     state.delivered+=v.people;state.removed+=v.kg;trips.delete(v)
   }else enqueue(v)
 }
 function status(){
   let waiting=0,bins=0,wasteBusy=0,aboard=0,carried=0;
   for(const s of targets){waiting+=s.out+s.back;bins+=s.bins}
   for(const v of trips){
     if(v.waste)wasteBusy++;
     if(v.home)carried+=v.kg;
     aboard+=v.people
   }
   let worst=null,queue=0,switches=0;
   for(const b of blocks.values()){
     switches+=b.switches;
     const n=b.queues[0].length+b.queues[1].length;
     if(n>queue){worst=b;queue=n}
   }
   return {waiting,bins,aboard,carried,wasteBusy,busy:trips.size-wasteBusy,worst,queue,switches}
 }
 function tick(){
   for(const b of blocks.values())while(b.moving.length&&b.moving[0].end<=state.t)exit(b.moving.shift());
   for(const v of trips)if(v.turn&&v.turn<=state.t){v.turn=0;enqueue(v)}
   const info=status();
   state.peak=Math.max(state.peak,info.waiting);
   for(let i=info.busy;i<fleet;i++)if(!launch(false))break;
   for(let i=info.wasteBusy;i<robots;i++)if(!launch(true))break;
   for(const b of blocks.values()){
     const v=control(b,state.t,adaptive,phase);
     if(!v)continue;
     v.start=state.t;v.end=state.t+5*Math.ceil((b.length*3.6/speed+15)/5);
     b.next=state.t+headway;b.moving.push(v)
   }
   for(const s of targets)state.waitSeconds+=(s.out+s.back)*5;
   state.t+=5
 }
 return Object.assign(state,{tick,demand,status})
}

// Spread each hour's hypothetical trips across the connected destinations.
export function arrivals(population,percent,backPercent,wasteKg,targets,campShare){
 const people=Math.round(population*percent/100),back=Math.round(people*backPercent/100);
 const camps=targets.map((s,i)=>s.beach?i:-1).filter(i=>i>=0);
 const other=targets.map((s,i)=>s.beach?-1:i).filter(i=>i>=0);
 const events=[];
 const spread=(count,ids,field)=>{
   if(!ids.length)return;
   // Parties arrive together. Each collection request represents one camp bin.
   const lot=field==='kg'?Math.ceil(count/ids.length):8;
   for(let i=0;i*lot<count;i++){
     const e={minute:Math.floor(i*lot*60/count),dest:ids[i%ids.length],out:0,back:0,kg:0};
     e[field]=Math.min(lot,count-i*lot);events.push(e)
   }
 };
 for(const [n,field] of [[people-back,'out'],[back,'back']]){
   const amount=!camps.length?0:!other.length?n:Math.round(n*campShare/100);
   spread(amount,camps,field);spread(n-amount,other,field)
 }
 spread(wasteKg,camps,'kg');
 return events.sort((a,b)=>a.minute-b.minute)
}


// A three-hour teaching example. One arrival wave, mixed demand, then returns.
export function lesson(graph,population){
 const sim=simulation(graph,{fleet:160,seats:8,speed:60,phase:120,headway:15,adaptive:true,robots:6,payload:100});
 const events=[10,50,90].flatMap((share,hour)=>
   arrivals(population,10,share,hour===1?Math.round(population*.02):0,sim.targets,35)
     .map(e=>({...e,minute:e.minute+hour*60})));
 let index=0;
 function advance(seconds){
   for(let i=0;i<seconds;i+=5){
     while(events[index]&&events[index].minute*60<=sim.t){
       const e=events[index++];sim.demand(e.dest,e.out,e.back,e.kg)
     }
     sim.tick()
   }
 }
 return {sim,advance,finished:()=>index===events.length&&!sim.trips.size&&sim.delivered===sim.arrivals&&sim.removed===sim.waste}
}
