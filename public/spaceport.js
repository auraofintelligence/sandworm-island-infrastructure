import {local} from './tunnel-plan.js?v=offshore';

// Approximate Point Lookout shoreline reference, Queensland SL 2019 No. 76.
// Great-circle distance on a mean-radius sphere, then project for display.
export const lookout=[153+32.78/60,-27-26.06/60];
export const minimumKm=40;
const rad=Math.PI/180;
export function pointAt(km,bearing){
 const [lon,lat]=lookout.map(n=>n*rad),a=km/6371.0088,b=bearing*rad;
 const y=Math.asin(Math.sin(lat)*Math.cos(a)+Math.cos(lat)*Math.sin(a)*Math.cos(b));
 const x=lon+Math.atan2(Math.sin(b)*Math.sin(a)*Math.cos(lat),Math.cos(a)-Math.sin(lat)*Math.sin(y));
 return [x/rad,y/rad]
}
const arc=km=>Array.from({length:91},(_,i)=>local(pointAt(km,i)));
const inner=arc(minimumKm),centre=local(lookout);
export function drawOffshore(ctx,cam,w,h,data){
 const project=p=>cam.screen(...p);
 ctx.save();
 function path(pts,stroke,width,dash=[],fill=''){
   ctx.beginPath();ctx.setLineDash(dash);
   for(const p of pts)ctx.lineTo(...project(p));
   if(fill){ctx.fillStyle=fill;ctx.fill()}
   ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()
 }
 const gold='#ffda96';
 path(inner,gold,2.5,[8,5]);
 const site=local(data.exampleSite),measured=data.sketch.map(local);
 const island=data.barrier.map(local);
 path([...island,island[0]],'#ffdb93',2,[],'#588f6f');
 path([centre,site],'#ffffff',2);
 path([...measured,measured[0]],'#ff715b',3,[],'#ff7e652b');
 const [x,y]=project(site);
 ctx.beginPath();ctx.arc(x,y,5,0,2*Math.PI);ctx.fillStyle='#fff';ctx.fill();

 function label(point,text,dy,colour,dx=0){
   let [u,v]=project(point);u+=dx;v+=dy;
   ctx.font='600 '+(w<480?12:14)+'px system-ui, sans-serif';
   const width=ctx.measureText(text).width+18;
   if(u<0||u>w||v<0||v>h)return;
   u=Math.max(width/2+5,Math.min(w-width/2-5,u));
   ctx.fillStyle='#071d28ef';ctx.beginPath();ctx.roundRect(u-width/2,v-14,width,28,6);ctx.fill();
   ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillStyle=colour;ctx.fillText(text,u,v)
 }

 label(centre,'Point Lookout',22,'#fff',60);
 label(site,'40.45 km · ≈ '+data.depthAt(data.exampleSite)+' m deep',w<550?-74:-12,'#fff',w<550?0:128);
 label(inner[72],'40 km minimum',8,gold);
 ctx.restore()
}
