import {surfaceRouter} from './stage-roads.js';
import {trace,lonLat,valid} from './tunnel-plan.js?v=10';
import {junctionGraph,shortest,itinerary} from './junction-model.js?v=12';
import {takeoff} from './tunnel-concept.js';

export const hours=[8,12,17];
export const uses=['Tunnel walls','Building components','Erosion protection','Artificial reef modules','Sand battery · heat storage','Gravity battery · ballast'];

// Each party has a desired day, independent of which tunnels have opened.
// A missing leg can be made by other means. Never shift it to a nearby station.
export function exampleTrips(graph,population){
 const stops=graph.stops,trips=[];
 if(stops.length<2)return trips;
 let seed=671;
 const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 const pick=(group,except)=>{
   const options=group.filter(s=>s!==except);
   const pool=options.length?options:stops.filter(s=>s!==except);
   return pool[Math.floor(rand()*pool.length)]
 };
 const gateways=stops.filter(s=>/Junner Street|One Mile/.test(s.name));
 const homes=stops.filter(s=>/Village|Heights|Community|Rise|Crescent|Ridge|Mallon/.test(s.name));
 const town=stops.filter(s=>/Library|Shops|QUAMPI|Industry Court|Hotel|Airport|Hall/.test(s.name));
 const coast=stops.filter(s=>s.beach||/Beach|Camp|Gorge|Track|Surf Club/i.test(s.name));
 for(let left=Math.round(population*.1);left>0;left-=8){
   const start=pick(rand()<(population>2200?.7:.2)?gateways:homes);
   const morning=pick(rand()<.65?town:coast,start);
   const noon=pick(rand()<.7?coast:town,morning);
   const route=[start,morning,noon,start];
   hours.forEach((hour,wave)=>{
     if(route[wave]!==route[wave+1])trips.push({wave,from:route[wave],to:route[wave+1],
       n:Math.min(left,8),t:hour*3600+Math.floor(rand()*3600)})
   })
 }
 return trips
}

// Independent ranked lists. Ties in rank use drawing order. A tie for the
// most popular position retains the original. Never mutate the editor.
export function tally(votes){
 function points(key){
   const scores=new Map();
   for(const vote of votes)for(const [i,id] of vote[key].entries()){
     if(i<3&&vote[key].indexOf(id)===i)scores.set(id,(scores.get(id)||0)+3-i)
   }
   return [...scores].sort((a,b)=>b[1]-a[1]||a[0]-b[0])
 }
 const shifts=new Map(),positions=new Map();
 for(const v of votes){
   const id=v.stations[0];
   if(id==null)continue;
   if(!positions.has(id))positions.set(id,new Map());
   const counts=positions.get(id),key=[v.east||0,v.north||0].join(',');
   counts.set(key,(counts.get(key)||0)+1)
 }
 for(const [id,counts] of positions){
   const [best,second]=[...counts].sort((a,b)=>b[1]-a[1]);
   if(best[0]!=='0,0'&&best[1]!==second?.[1])shifts.set(id,best[0].split(',').map(Number))
 }
 return {lines:points('lines'),stations:points('stations'),shifts}
}

export function refined(T,original,lines,shifts){
 if(!shifts.size)return original;
 const proposed=structuredClone(lines);
 for(const [id,[east,north]] of shifts){
   for(const {line,index,point} of original.stops[id].ports.values()){
     const p=proposed[line].points[index];
     [p.lon,p.lat]=lonLat([point.x+east,point.z-north])
   }
 }
 if(!proposed.every(valid))return null;
 const graph=junctionGraph(proposed.map(l=>{
   const r=trace(T,l);
   return {...r,name:l.name,colour:l.colour,points:r.anchors.map((p,i)=>({...p,name:l.points[i].name,levelSet:l.points[i].levelSet}))}
 }));
 const membership=g=>JSON.stringify(g.stops.map(s=>[...s.ports.values()].map(p=>[p.line,p.index])));
 if(membership(graph)!==membership(original)||graph.blocks.length!==original.blocks.length)return null;
 // Keep the very same example travellers when comparing two alignments.
 graph.stops.forEach((s,i)=>s.beach=original.stops[i].beach);
 return graph
}

// Find the shortest approach from any point already reached by the drive.
function approach(reached,targets){
 const distance=new Map(),via=new Map(),todo=new Set(reached);
 for(const s of reached)distance.set(s,0);
 while(todo.size){
   let here;
   for(const s of todo)if(!here||distance.get(s)<distance.get(here))here=s;
   if(targets.has(here)){
     const path=[];
     while(via.has(here)){
       const {block,prev}=via.get(here);
       path.push(block);here=prev
     }
     return path.reverse()
   }
   todo.delete(here);
   for(const {block,to} of here.edges){
     const d=distance.get(here)+block.length;
     if(d>=(distance.get(to)??Infinity))continue;
     distance.set(to,d);via.set(to,{prev:here,block});todo.add(to)
   }
 }
 return null
}

export function rank(trips,key){
 const counts=new Map();
 for(const t of trips)counts.set(t[key],(counts.get(t[key])||0)+t.n);
 return [...counts].sort((a,b)=>b[1]-a[1])
}
function router(allowed){
 const cache=new Map();
 return ({from,to})=>{
   const key=from.id+'/'+to.id;
   if(!cache.has(key))cache.set(key,shortest(from,to,allowed));
   return cache.get(key)
 }
}

// Identify the local pilot by its line name or its two ferry stops. An edited
// route with an unfinished loop must not silently become a full island trial.
export function dunwichLine(lines){
 return lines.find(l=>/^Dunwich(?: loop)?$/i.test(l.name))||
   lines.find(l=>['Junner Street','One Mile'].every(n=>l.points.some(p=>p.name===n)))
}

// A complete cycle is a map check only. Operations still need a separate trial.
export function loopCheck(graph,opened){
 const line=dunwichLine(graph.lines);
 if(!line?.loop)return false;
 const stops=graph.stops.filter(s=>s.lines.has(graph.lines.indexOf(line)));
 if(stops.length<3)return false;
 const edges=s=>s.edges.filter(e=>e.block.line===line&&opened.has(e.block));
 if(!stops.every(s=>edges(s).length===2))return false;
 const visited=new Set(),todo=[stops[0]];
 while(todo.length){
   const here=todo.pop();
   if(visited.has(here))continue;
   visited.add(here);
   for(const e of edges(here))todo.push(e.to)
 }
 return visited.size===stops.length
}

// One connected work front at a time. A highly used trunk can be worth
// cutting before its end-to-end journeys become possible.
export function programme(graph,trips,yard,policy,priorities=tally([])){
 const route=router(),load=new Map(),remaining=new Set(graph.blocks);
 for(const trip of trips)for(const {block} of route(trip)||[])load.set(block,(load.get(block)||0)+trip.n);
 const reached=new Set([yard]),steps=[];
 let length=0;
 function cut(best,reverse=!reached.has(best.a)){
   steps.push({block:best,from:reverse?best.b:best.a,to:reverse?best.a:best.b,
     start:length,end:length+best.length,load:load.get(best)||0});
   length+=best.length;
   reached.add(best.a);reached.add(best.b);remaining.delete(best)
 }
 // Every scenario shares exactly the same first drive, including the return
 // to the yard. Never let a short branch, load estimate or vote split the loop.
 const pilot=dunwichLine(graph.lines);
 if(pilot){
   const ring=graph.blocks.filter(b=>b.line===pilot);
   if(!loopCheck(graph,new Set(ring)))return {steps,length,excluded:remaining.size,unfinished:true};
   const first=ring.findIndex(b=>b.a===yard);
   if(first<0)throw RangeError('The trial yard must be on the Dunwich loop');
   for(let i=0;i<ring.length;i++)cut(ring[(first+i)%ring.length],false)
 }
 const trialLength=length;
 const initial=policy==='stations'?['stations','lines']:policy==='lines'?['lines','stations']:[];
 for(const key of initial)for(const [id] of priorities[key]){
   if(key==='stations'){
     const path=approach(reached,new Set([graph.stops[id]]));
     if(path)for(const block of path)cut(block);
     continue
   }
   const blocks=[...remaining].filter(b=>b.line===graph.lines[id]);
   const path=approach(reached,new Set(blocks.flatMap(b=>[b.a,b.b])));
   if(!path)continue;
   for(const block of path)cut(block);
   // Complete the voted line from its nearest reachable station. At a fork
   // prefer the side with the most highly ranked station, then the shorter cut.
   const priority=s=>priorities.stations.find(([i])=>s.id===i)?.[1]||0;
   while(true){
     const options=blocks.filter(b=>remaining.has(b)&&(reached.has(b.a)||reached.has(b.b)));
     if(!options.length)break;
     const value=b=>priority(reached.has(b.a)?b.b:b.a);
     cut(options.sort((a,b)=>value(b)-value(a)||a.length-b.length)[0])
   }
 }
 while(remaining.size){
   let best,score=-1;
   for(const block of remaining){
     if(!reached.has(block.a)&&!reached.has(block.b))continue;
     const value=(policy==='short'?1:load.get(block)||0)/block.length;
     if(value>score||value===score&&block.length<best.length){score=value;best=block}
   }
   if(!best)break;
   cut(best)
 }
 return {steps,length,trialLength,excluded:remaining.size}
}

// A partial last day on the pilot is not used to start the next line.
export function cuttingDay(plan,metres,advance){
 const pilot=plan.trialLength||0;
 if(plan.pilotDays!=null&&metres>=pilot)return plan.pilotDays+Math.ceil((metres-pilot)/advance);
 return metres<=pilot?Math.ceil(metres/advance):Math.ceil(pilot/advance)+Math.ceil((metres-pilot)/advance)
}

export function progress(plan,day,advance){
 const pilot=plan.trialLength||0,end=plan.pilotDays??Math.ceil(pilot/advance);
 const cut=day<end?day*advance:pilot+(day-end)*advance;
 const metres=Math.max(0,Math.min(cut,plan.length));
 const opened=new Set(plan.steps.filter(s=>s.end<=metres).map(s=>s.block));
 const next=plan.steps[opened.size];
 return {metres,opened,next,partial:next?metres-next.start:0}
}

export function reachable(graph,trips,opened,roads=null){
 const path=router(opened),index=new Map(graph.lines.map((l,i)=>[l,i]));
 const fallback=roads&&surfaceRouter(graph,roads,opened,path);
 const bookings=[],waves=hours.map(()=>({requested:0,connected:0,tunnel:0,mixed:0,road:0,trips:[]}));
 for(const t of trips){
   const wave=waves[t.wave],direct=path(t);
   const {route,legs,entry}=direct||!fallback?{route:direct,legs:[],entry:0}:fallback(t);
   wave.trips.push({...t,route,legs});wave.requested+=t.n;
   if(!route)continue;
   wave.connected+=t.n;
   wave[direct?'tunnel':route.length?'mixed':'road']+=t.n;
   if(route.length)bookings.push(itinerary(index,route,t.t+entry*3.6/30,t.n))
 }
 return {waves,bookings}
}

export function openGraph(graph,opened){
 const hubs=[];
 for(const h of graph.hubs){
   const stop=graph.stops[h.id];
   const ports=h.ports.filter(p=>stop.edges.some(e=>opened.has(e.block)&&e.block.line===graph.lines[p.line]));
   if(ports.length<2)continue;
   const d=ports.map(p=>p.point.d);
   hubs.push({...h,ports,connected:true,span:Math.max(...d)-Math.min(...d)})
 }
 return {...graph,hubs}
}

// All amounts stay in equivalent in-place cubic metres. The selected yard
// accepts the cut, screens it and releases only the daily handling allowance.
export function ledger(metres,dig,days,capacity,shares=[]){
 const {gross,usable,rest}=takeoff(metres,dig);
 const split=uses.map((_,i)=>Math.max(0,Number(shares[i])||0)/100);
 const total=split.reduce((a,b)=>a+b,0);
 if(total>1+1e-10)throw RangeError('The selected shares exceed 100%');
 const available=Math.min(usable,capacity*days);
 const released=available*total;
 return {gross,usable,rest,available,stock:Math.max(0,usable-released),split,allocated:split.map(f=>available*f)}
}

// Production counts completed machines. It says nothing about where or when
// they launch. Keep the selected launch scenario independent of annual deliveries.
export function workshopOutput(rows,years){
 if(!Number.isSafeInteger(years)||years<1||years>100)return null;
 const diameters=new Set();
 let annual=0;
 for(const {diameter,rate} of rows){
   if(!Number.isFinite(diameter)||diameter<=0||diameters.has(diameter)||
      !Number.isSafeInteger(rate)||rate<0||!Number.isSafeInteger((annual+rate)*years))return null;
   diameters.add(diameter);
   annual+=rate
 }
 return {annual,total:annual*years,bySize:rows.map(r=>r.rate*years)}
}

// Independent projects each start with one machine. Further machines enter
// service after evenly spaced delivery dates, subject to the drive limit.
export function fleetTrial(metres,diameter,advance,rate,limit,days,years,combined=Infinity){
 if(![metres,diameter,advance].every(n=>Number.isFinite(n)&&n>0)||
    ![rate,limit,days,years].every(Number.isSafeInteger)||rate<0||
    limit<1||limit>32||days<1||days>366||years<1||years>100)return null;
 const timeline=[];
 let cut=0,finish=null,peak=0;
 for(let d=0;d<years*days;d++){
   if(cut<metres){
     peak=Math.min(limit,1+Math.floor(d*rate/days));
     cut=Math.min(metres,cut+(peak===1?advance:Math.min(peak*advance,combined)));
     if(cut===metres)finish=d+1
   }
   if((d+1)%days===0)timeline.push(cut)
 }
 return {cut,peak,finish,timeline,gross:cut*Math.PI*diameter**2/4}
}
