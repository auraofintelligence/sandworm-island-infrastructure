import {plot} from './flinders-layout.js';
import {local,lonLat,trace} from './tunnel-plan.js?v=offshore';

// All layouts share Studio's local metres. Only the interpreted clearing
// and the recorded parcel rings define the extent, never a building pad.
export function area(points){
 return Math.abs(points.reduce((sum,[x,z],i)=>{
   const [u,v]=points[(i+1)%points.length];return sum+x*v-z*u
 },0))/2
}
export function contains(points,[x,z]){
 let inside=false;
 for(let i=0,j=points.length-1;i<points.length;j=i++){
   const [a,b]=points[j],[c,d]=points[i];
   if((b>z)!==(d>z)&&x<a+(z-b)*(c-a)/(d-b))inside=!inside
 }
 return inside
}
export function readLots(data){
 return data.features.map(f=>({...f.properties,ring:f.geometry.coordinates[0].map(local)}))
}
export function fieldGrid([x,z]){
 const a=-42*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
 return (u,v)=>[x+c*u-s*v,z+s*u+c*v]
}
export function rect(point,u,v,w,h){
 return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>point(u+a*w/2,v+b*h/2))
}
// A volleyball module allows 3 m around 16 × 8 m, with 2 m between modules.
// The depth scenario covers the sand modules only, excluding paths and stands.
export const club={banks:[[-161,-180],[-96,-180],[-31,-180],[34,-180]],
 fields:[[-158,-54],[-58,-54]],depth:.40};
export function sportsAreas(){
 const courts=club.banks.flatMap(([x,y])=>Array.from({length:8},(_,i)=>[x+(i%2-.5)*24,y+(Math.floor(i/2)-1.5)*16,22,14]));
 const fields=club.fields.map(([x,y])=>[x,y,70,40]);
 const surface=[...courts,...fields].reduce((sum,[,,w,h])=>sum+w*h,0);
 return {courts,fields,surface,volume:surface*club.depth}
}
export const plantPad=[-85,-164,plot.width,plot.depth];
export function launchPoint(centre){
 // Former launch becomes the sports stop, just south of the internal grove.
 return fieldGrid(centre)(34,145)
}
export const sportsName='Sandy Sports Club',busName='Bus depot';
function pointAt(route,at,name=''){
 const p=route.sample(at),[lon,lat]=lonLat([p.x,p.z]);
 return {lon,lat,depth:Math.round(p.d),name}
}
// Changes are proposed on a new array. The Studio editor owns undo and save.
export function routeOption(T,line,route,axis,depot=null){
 if(!route||!axis||!line||line.name!==route.name||axis.distance>450)return null;
 const points=line.points.slice(),name=depot?(depot===busTarget?busName:plantName):sportsName;
 if(points.some(p=>p.name===name))return null;
 let index;
 if(depot){
   index=points.findIndex(p=>['Industry Court',busName,plantName].includes(p.name));
   if(index<=0||index>=points.length-1)return null;
   const [lon,lat]=lonLat(depot);
   points[index]={...points[index],lon,lat,name};
 }else{
   if(axis.distance>45)return null;
   const next=route.path.find(p=>p.at>=axis.at);
   if(!next)return null;
   const part=next.part;
   const start=route.anchors[part].at,end=route.anchors[part+1]?.at??route.length;
   if(Math.min(axis.at-start,end-axis.at)<12)return null;
   // Additional samples preserve the long, gentle bend on either side
   // when Studio rebuilds the Catmull-Rom spline for the new stop.
   const samples=(a,b)=>{
     const count=Math.ceil((b-a)/230);
     return Array.from({length:count-1},(_,i)=>pointAt(route,a+(i+1)*(b-a)/count))
   };
   const before=samples(start,axis.at),after=samples(axis.at,end);
   index=part+1+before.length;
   points.splice(part+1,0,...before,pointAt(route,axis.at,name),...after)
 }
 if(points.length>250)return null;
 const plan={...line,points},r=trace(T,plan);
 return {name,plan,index,delta:r.length-route.length,route:{...r,name:line.name,colour:line.colour,
   points:r.anchors.map((p,i)=>({...p,name:points[i].name}))}}
}
// Inside Lot 99, close to the centre of the existing bus hardstand.
export const busTarget=[821,-1834],plantTarget=[1244,-1954],plantName='Industry Court depot';

// A 12 m wide straight strip spanning a selected property. Test both
// edges each 0.25 m. This is a desktop dimension, not a clearance check.
export function stripInLot(ring,anchor,theta,width=12){
 const C=Math.cos(theta),S=Math.sin(theta);
 const pt=(u,v)=>[anchor[0]+u*C-v*S,anchor[1]+u*S+v*C];
 const offset=sign=>{
   let s=0;
   while(s<200&&[-.5,0,.5].every(k=>contains(ring,pt(sign*(s+.25),width*k))))s+=.25;
   return s
 };
 const a=offset(-1),b=offset(1),length=a+b;
 return {length,ring:rect(pt,(b-a)/2,0,length,width)}
}
