// Local yard coordinates in metres. -X points down the dispatch lane.
// Each batch rolls across the EV from one fixed berth, then the EV indexes
// one saddle pitch. Stop both axes during each change of direction.
import {unloadOrder} from './mallon-stacks.js';
export const entry=-5.4;
export const saddlePitch=p=>p.width+.14;
export const batchCount=p=>Math.ceil(p.pieces/3);
export function berthOffset(p,i){
 return p.pieces===6?2.53+2.50*i:1.31+(i+.5)*Math.max(1.1,p.chord+.07)
}
export function loadOrder(p){
 const order=unloadOrder(p),lifts=[];
 for(let b=0;b<order.length;b+=3)lifts.push(...order.slice(b,b+3).reverse());
 return lifts
}
// Set-km uses mean loaded distance per segment. Empty approach adds time
// only. Inbound metres from the final docking point are counted separately.
export function handlingDistance(p){
 let metres=0;
 for(let i=0;i<batchCount(p);i++){
   metres+=Math.min(3,p.pieces-i*3)*(berthOffset(p,i)+(batchCount(p)-1-i)*saddlePitch(p))
 }
 return metres/p.pieces
}
export function loadingMinutes(p,x,speed){
 let metres=x-entry+(batchCount(p)-1)*saddlePitch(p);
 for(let i=0;i<batchCount(p);i++)metres+=berthOffset(p,i);
 return (metres/speed+batchCount(p)*2)/60
}
const ramp=(f,a,b)=>{
 const u=Math.min(1,Math.max(0,(f-a)/(b-a)));
 return u*u*(3-2*u)
};
export function loadingPose(p,f,x,sign=-1){
 const n=batchCount(p),pitch=saddlePitch(p);
 const period=n===2?.335:.61/n,stacks=[];
 let front=entry+(x-entry)*ramp(f,0,.35),label='Empty trolley approaching';
 for(let i=0;i<n;i++){
   const start=.35+i*period,stop=start+(n===2?(i?.27:.20):period*.73);
   if(i)front-=pitch*ramp(f,start-(n===2?.135:period*.27),start);
   if(f>=start)label=f<stop?'Loading stack '+(i+1)+' of '+n:
     i+1<n?'Moving the next saddle into place':'All stacks aboard';
   stacks.push({x,z:sign*berthOffset(p,i)*(1-ramp(f,start,stop)),loaded:f>=stop})
 }
 stacks.forEach((o,i)=>{if(o.loaded)o.x=front+i*pitch});
 return {front,stacks,label}
}
