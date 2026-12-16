// Australian product series. All packing distances are millimetres.
// PE is OD-designated. Electrical and telecommunications envelopes include
// the upper body ovality in the linked Tri Underground tables, excluding sockets.
const pe=[63,75,90,110,125,160,180,200,225,250,280,315,355,400].map(n=>['PE '+n,n]);
const storm=[['DN225',259],['DN300',343],['DN375',428]];
const electrical=[['HD25',25.1],['HD32',32.1],['HD40',40.1],['HD50',50.1],['HD63',63.1],['HD80',89.3],['HD100',114.9],['HD125',140.9],['HD150',161.1],['HD200',226.4]];
const comms=[['P20',26.9],['P50',60.5],['P100',114.55]];
export const catalogue=[
 // Display name, family, tint, product series, trial size, quantity.
 ['Drinking water','Water & drainage','#4dbdff',pe,160,1],
 ['Fire main','Water & drainage','#ff6359',pe,110,1],
 ['Recycled water','Water & drainage','#c18bff',pe,110,1],
 ['Stormwater','Water & drainage','#8cc6cc',storm,343,1],
 ['Sewer rising main','Water & drainage','#dd905d',pe,160,1],
 ['Sump discharge','Water & drainage','#5bdec3',pe,63,1],
 ['Grid feeder','Power & lighting','#ff812f',electrical,140.9,2],
 ['Local distribution','Power & lighting','#ffc04d',electrical,114.9,2],
 ['Street lighting','Power & lighting','#ffef85',electrical,50.1,1],
 ['Solar & batteries','Power & lighting','#ff9b62',electrical,89.3,1],
 ['EV charging','Power & lighting','#ffd398',electrical,89.3,1],
 ['Backup power','Power & lighting','#f67646',electrical,63.1,1],
 ['Broadband fibre','Communications','#46dbca',comms,114.55,1],
 ['Mobile backhaul','Communications','#52a4ef',comms,60.5,1],
 ['Phone & data','Communications','#abcaee',comms,60.5,1],
 ['Emergency radio','Communications','#ee98c7',comms,60.5,1],
 ['Controls & metering','Communications','#78d5a1',comms,26.9,1],
 ['CCTV & sensors','Communications','#96f1c6',comms,26.9,1],
 ['Spare fibre duct','Communications','#c4d5e3',comms,114.55,1],
 ['Spare power duct','Expansion','#d9b272',electrical,114.9,1],
 ['Heat supply & return','Expansion','#ff748c',pe,90,0],
 ['Vacuum waste trial','Expansion','#b6b8a5',pe,315,0],
 ['Extra pipe / duct','Expansion','#b4d477',pe,110,0],
 ['Gas comparison','Separate gas study','#f4dc45',[['PE 90',90]],90,1]
].map(([name,family,tint,sizes,od,count],id)=>({name,family,tint,sizes,od,count,id}));

// Each inflated pipe gets its own angular interval. Two adjacent intervals
// meet on a shared tangent, so the physical circles keep at least the trial gap.
export function pack(services,bore,robot,gap,wall,crew=false){
 const list=services.flatMap(o=>Array.from({length:o.count},()=>({...o,r:o.od/2})));
 // The enclosed crew pod and the patrol take turns on the +X guides.
 // Put every utility on the -X wall, including supports and coupling bands.
 const tau=crew?Math.PI:2*Math.PI;
 if(crew)list.sort((a,b)=>Number(a.family==='Water & drainage')-Number(b.family==='Water & drainage'));
 const minRadius=crew?Math.max(1350,100+robot+2*gap+120):robot/2;
 function span(o,R){
   const centre=R-wall-o.r;
   if(centre<o.r+gap/2||(!crew&&centre<o.r+robot/2+gap))return Infinity;
   return 2*Math.asin((o.r+gap/2)/centre)
 }
 let lo=minRadius,hi=Math.max(1,lo);
 // Reserve a strip along the split at both ends of the semicircle.
 function edge(R){
   if(!crew||!list.length)return 0;
   let margin=0;
   for(const o of list){
     const centre=R-wall-o.r;
     const reach=o.r+Math.max(100,gap)+Math.min(.09*o.r,.4*gap);
     if(centre<=reach)return Infinity;
     margin=Math.max(margin,Math.asin(reach/centre)-span(o,R)/2)
   }
   return margin
 }
 const sum=R=>list.reduce((v,o)=>v+span(o,R),2*edge(R));
 while(sum(hi)>tau)hi*=2;
 for(let i=0;i<48;i++){
   const m=(lo+hi)/2;
   if(sum(m)>tau)lo=m;else hi=m
 }
 const radius=Math.max(hi,bore/2),space=(tau-sum(radius))/(list.length||1);
 const wet=list.filter(o=>o.family==='Water & drainage');
 let angle=crew?Math.PI/2+edge(radius):-Math.PI/2-wet.reduce((v,o)=>v+span(o,radius)+space,0)/2;
 let core=radius;
 for(const o of list){
   const step=span(o,radius)+space,dist=radius-wall-o.r;
   o.a=angle+step/2;o.x=Math.cos(o.a)*dist;o.y=Math.sin(o.a)*dist;angle+=step;
   core=Math.min(core,dist-o.r)
 }
 return {list,crew,required:hi*2,radius,core:2*core,fits:hi<=bore/2+1e-6}
}

export function options(scenario){
 return catalogue.filter(o=>scenario==='gas'?o.family==='Separate gas study':
   scenario==='dry'?o.family==='Power & lighting'||o.family==='Communications'||o.name==='Spare power duct':
   scenario==='wet'?o.family==='Water & drainage':o.family!=='Separate gas study')
   .map(o=>({...o}))
}
