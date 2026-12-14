import {local,lonLat,trace} from './tunnel-plan.js';
import {project} from './smbi-coverage.js';

export const key='sandworm.smbi.passenger.1';
export const islands=['Russell','Karragarra','Macleay','Lamb','Coochiemudlo'];
const inside=([lon,lat])=>lon>=153.31&&lon<=153.42&&lat>=-27.716&&lat<=-27.55;
const range=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b;
export function roadIndex(records){
 const lines=[];
 for(const [street,place,,paths] of records){
   const island=place.replace(/ Island$/,'');
   if(!islands.includes(island)||street==='Jetty')continue;
   for(const path of paths)for(let i=1;i<path.length;i++){
     const [x,y]=local(path[i-1]),[u,v]=local(path[i]);
     lines.push({x,y,u,v,street,island})
   }
 }
 function snap(pos,allowed=islands){
   const [x,y]=local(pos);
   let best;
   for(const s of lines){
     if(!allowed.includes(s.island))continue;
     const p=project(x,y,s);
     if(!best||p.distance<best.distance)best=p
   }
   if(!best)return null;
   const [lon,lat]=lonLat([best.u,best.v]);
   return {lon,lat,distance:best.distance,street:best.s.street,island:best.s.island}
 }
 return {lines,snap}
}

// The Russell interchange lives on the island line. Store only the new stops,
// so edits to the common station are shared even after reversing the loop.
export function attachRussell(plan,roads){
 const [x,y]=local([153.38219,-27.645901]);
 const candidates=plan.main.filter(p=>p.name&&roads.snap([p.lon,p.lat])?.island==='Russell');
 const distance=p=>{const [u,v]=local([p.lon,p.lat]);return Math.hypot(x-u,y-v)};
 const hub=candidates.sort((a,b)=>distance(a)-distance(b))[0];
 if(!hub)return false;
 hub.russellHub=true;
 plan.localOn=true;
 plan.russell=[
   ['Laurel Street',153.378,-27.6535],
   ['Harvey Street',153.375,-27.660],
   ['Titania Terrace',153.378,-27.666],
   ['Magnolia Street',153.382,-27.673],
   ['Kurrajong Road',153.38398,-27.682101],
   ['Waikiki Beach Road',153.383337,-27.690158],
   ['Glendale Road',153.381913,-27.698829]
 ].map(([name,a,b])=>{
   const {lon,lat}=roads.snap([a,b],['Russell']);
   return {lon,lat,depth:18,name}
 }).filter(p=>{
   const [a,b]=local([hub.lon,hub.lat]),[u,v]=local([p.lon,p.lat]);
   return Math.hypot(a-u,b-v)>=15
 });
 return true
}
export function upgrade(plan,roads){
 if(plan?.format===key&&plan.russell===undefined&&plan.localOn===undefined){
   plan.russell=[];plan.localOn=false;
   attachRussell(plan,roads)
 }
 return plan
}
export function initial(roads){
 function stop(name,lon,lat,depth){
   const p=roads.snap([lon,lat]);
   return {name,lon:p.lon,lat:p.lat,depth}
 }
 return upgrade({format:key,loop:true,include:true,kph:70,dwell:20,bore:5,yield:90,
   main:[
     stop('Russell',153.382190,-27.645901,18),
     stop('Karragarra',153.362,-27.638,24),
     {...stop('Macleay South',153.360,-27.627,20),hub:true},
     stop('Lamb',153.38,-27.626,18)
   ],
   spur:[
     stop('Macleay Central',153.356,-27.603,20),
     stop('Macleay North',153.362388,-27.582033,24),
     stop('Coochiemudlo',153.332346,-27.57391,18)
   ]},roads)
}

// Timed stop-to-stop motion with symmetric 1 m/s² acceleration and braking.
export function trip(distance,kph){
 const v=Math.min(kph/3.6,Math.sqrt(distance));
 const seconds=distance/v+v;
 function at(t){
   if(t<=0)return 0;
   if(t>=seconds)return distance;
   if(t<v)return t*t/2;
   if(t>seconds-v)return distance-(seconds-t)**2/2;
   return v*(t-v/2)
 }
 return {seconds,at}
}
export function schedule(route,points,{kph,dwell}){
 const stops=route.anchors.map((p,i)=>({...p,index:i,name:points[i].name})).filter(p=>p.name);
 const legs=[];
 let elapsed=0;
 function add(a,b,forward){
   const motion=trip(Math.abs(b.at-a.at),kph);
   legs.push({a,b,motion,start:elapsed,forward});
   elapsed+=motion.seconds+dwell
 }
 for(let i=1;i<stops.length;i++)add(stops[i-1],stops[i],true);
 if(route.loop)add(stops.at(-1),{...stops[0],at:route.length},true);
 const journey=elapsed-dwell;
 if(!route.loop)for(let i=stops.length-1;i>0;i--)add(stops[i],stops[i-1],false);
 function locate(t){
   const time=t%elapsed;
   const leg=legs.findLast(l=>time>=l.start);
   return route.sample(leg.a.at+(leg.forward?1:-1)*leg.motion.at(time-leg.start))
 }
 return {legs,journey,cycle:elapsed,locate,stops}
}
export function model(T,plan,roads){
 const invalid=message=>{throw Error(message)};
 if(!plan||plan.format!==key||typeof plan.localOn!=='boolean'||!Array.isArray(plan.russell)||plan.russell.length>80||
   typeof plan.include!=='boolean'||typeof plan.loop!=='boolean'||
   !range(plan.kph,10,150)||!range(plan.dwell,0,180)||!range(plan.bore,2,10)||!range(plan.yield,0,100)||
   ![plan.main,plan.spur].every(v=>Array.isArray(v)&&v.length>0&&v.length<=80))invalid('Use a valid SMBI passenger file and settings.');
 const hubs=plan.main.filter(p=>p?.hub===true);
 if(hubs.length!==1)invalid('Keep one Macleay interchange.');
 const transfers=plan.main.filter(p=>p?.russellHub===true);
 if(transfers.length!==(plan.russell.length?1:0)||plan.localOn&&!transfers.length)invalid('Keep a shared Russell interchange.');
 function build(points,loop,id){
   const stations=new Map();
   if(!points[0]?.name||(!loop&&!points.at(-1)?.name))invalid('An open line must start and end at stations.');
   points.forEach((p,i)=>{
     if(!p||!Number.isFinite(p.lon)||!Number.isFinite(p.lat)||!inside([p.lon,p.lat])||
       !range(p.depth,0,200)||typeof p.name!=='string'||p.name.length>45||(p.name&&!p.name.trim())||
       (p.russellHub!==undefined&&(p.russellHub!==true||p!==transfers[0]||!p.name))||
       (p.hub!==undefined&&(p.hub!==true||p!==hubs[0]||!p.name)))invalid('Check the study area, names and depths (0–200 m).');
     if(!p.name)return;
     const match=roads.snap([p.lon,p.lat]);
     if(!match||match.distance>1)invalid('Stations must be on a mapped island street.');
     if(p.hub&&match.island!=='Macleay')invalid('The shared interchange must stay on Macleay.');
     if((p.russellHub||id==='russell')&&match.island!=='Russell')invalid('Russell local stops must stay on Russell Island.');
     if(id==='spur'){
       if(!['Macleay','Coochiemudlo'].includes(match.island)||i===points.length-1&&match.island!=='Coochiemudlo')
         invalid('The shuttle links Macleay to a Coochiemudlo terminus.')
     }else if(match.island==='Coochiemudlo')invalid('Use the shuttle for Coochiemudlo stops.');
     stations.set(i,match)
   });
   if(stations.size<(loop?3:2))invalid(loop?'Keep at least three stops on the loop.':'Keep at least two stops.');
   const route=trace(T,{points,loop});
   if(route.path.some(p=>!inside(lonLat([p.x,p.z]))))invalid('Keep the entire route in the island study area.');
   for(let i=0;i<points.length-(loop?0:1);i++){
     const a=route.anchors[i],b=route.anchors[(i+1)%points.length];
     if(Math.hypot(a.x-b.x,a.z-b.z)<15)invalid('Separate consecutive handles by at least 15 m.')
   }
   const time=schedule(route,points,plan);
   const cut=route.length*Math.PI*plan.bore**2/4;
   return {id,points,route,time,stations,cut,recovered:cut*plan.yield/100}
 }
 const main=build(plan.main,plan.loop,'main'),spur=build([hubs[0],...plan.spur],false,'spur');
 const russell=transfers.length?build([transfers[0],...plan.russell],false,'russell'):null;
 const active=[main];
 if(plan.localOn)active.push(russell);
 if(plan.include)active.push(spur);
 const sum=fn=>active.reduce((n,line)=>n+fn(line),0);
 return {main,spur,russell,active,length:sum(l=>l.route.length),cut:sum(l=>l.cut),recovered:sum(l=>l.recovered),
   count:sum(l=>l.stations.size)-(active.length-1),
   places:new Set(active.flatMap(line=>Array.from(line.stations.values(),s=>s.island)))}
}

export function russellReach(network,addresses,radius=800){
 const stops=l=>l.time.stops.filter(s=>l.stations.get(s.index).island==='Russell');
 const base=stops(network.main),added=network.russell?stops(network.russell).slice(1):[];
 let existing=0,extra=0;
 for(const [x,z] of addresses){
   const near=s=>(x-s.x)**2+(z-s.z)**2<=radius*radius;
   if(base.some(near))existing++;
   else if(added.some(near))extra++
 }
 return {existing,extra,total:addresses.length}
}
