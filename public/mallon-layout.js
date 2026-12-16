import {north,south} from './gumpi-boundaries.js';
import {local} from './tunnel-plan.js';

function outline(points,origin){
 const lot=points.map(p=>local(p).map((v,i)=>v-origin[i]));
 return {origin,lot,fits:(x,z,w=16,h=11)=>encloses(lot,x,z,w,h)}
}
export const northSite={...outline(north,[480,146]),name:'Mallon Street North',maxBays:22};
// The South study has room for a smaller pilot to the west of one launch
// apron. The transfer hub is a suggested starting position, not a survey fix.
export const southSite={...outline(south,[207,323]),name:'Mallon Street South',hub:[-57,18.5],maxBays:10,compact:true};
export const {origin,lot,fits}=northSite;

function encloses(lot,x,z,w,h){
 // Separate the rectangle from every boundary segment, including the recessed corner.
 let inside=false;
 for(let i=0;i<lot.length;i++){
   const [a,b]=lot[i],[c,d]=lot[(i+1)%lot.length];
   if((b>z)!==(d>z)&&x<a+(c-a)*(z-b)/(d-b))inside=!inside;
   if(Math.min(a,c)>x+w||Math.max(a,c)<x-w||Math.min(b,d)>z+h||Math.max(b,d)<z-h)continue;
   if(Math.abs((c-a)*(z-b)-(d-b)*(x-a))<=w*Math.abs(d-b)+h*Math.abs(c-a))return false
 }
 return inside
}
export function replicated(dig,bays){
 const d={...dig};
 for(const k of ['batchRate','batchArea','cureArea','carriers'])d[k]*=bays;
 return d
}

export const pitchX=44,pitchZ=32;
export const pads=[];
for(const z of [18,50,82,-14,-46,-78])for(const x of [-22,22,-66,66]){
 if(fits(x,z,pitchX/2,pitchZ/2))pads.push([x,z])
}
export function placement(count,offset=[0,0]){
 const points=pads.slice(0,count).map(([x,z])=>[x+offset[0],z+offset[1]]);
 return points.length===count&&points.every(([x,z])=>fits(x,z,pitchX/2,pitchZ/2))?points:null
}


// Local transfer point is the origin. Paired mould banks share a single feed spine.
export function spine(n){
 const beds=Array.from({length:n},(_,i)=>[27+10*Math.floor(i/2),i%2?11.14:-11.14]);
 const width=beds.at(-1)[0]+16;
 return {beds,width,height:44,centre:width/2-8,area:44*width}
}
