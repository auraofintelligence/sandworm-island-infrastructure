import {south,west,cols,height,cells} from './point-lookout-grid.js';
import {local} from './tunnel-plan.js?v=offshore';
import {lookout,pointAt,minimumKm} from './spaceport.js';

// Approximate tracing of the user's north-up sketch. Preserve the measured
// line length and its direction. The red stroke is not a site boundary.
const metresPerPixel=40450/Math.hypot(197,295);
const pixelPoint=([x,y])=>pointAt(Math.hypot(x-1232,658-y)*metresPerPixel/1000,Math.atan2(x-1232,658-y)*180/Math.PI);
export const sketch=[[1386,290],[1445,285],[1445,333],[1466,413],[1448,421],[1434,420],[1427,409],[1417,378],[1398,332]].map(pixelPoint);
export const exampleBearing=Math.atan2(197,295)*180/Math.PI;
export const exampleSite=pointAt(40.45,exampleBearing);
export function locationFromLookout([x,y]){
 const k=Math.PI/180,a=lookout[1]*k,b=y*k,d=(x-lookout[0])*k;
 const t=Math.sin((b-a)/2)**2+Math.cos(a)*Math.cos(b)*Math.sin(d/2)**2;
 const km=12742.0176*Math.asin(Math.sqrt(t));
 const bearing=(Math.atan2(Math.sin(d)*Math.cos(b),Math.cos(a)*Math.sin(b)-Math.sin(a)*Math.cos(b)*Math.cos(d))/k+360)%360;
 return {km,bearing,eligible:km>=minimumKm-1e-7}
}
export function depthAt([lon,lat]){
 const x=Math.round((lon-west)*240),y=Math.round((lat-south)*240);
 if(!(x>=0&&x<cols&&y>=0&&y<height))return null;
 return -cells[y*cols+x]
}
// Use the actual sea-floor relief, including the steep slope offshore.
// Brightness is shaded by the local gradient. Land is shown in green.
let raster;
export function seabed(ctx){
 if(!raster){
   raster=document.createElement('canvas');raster.width=cols;raster.height=height;
   const target=raster.getContext('2d'),img=target.createImageData(cols,height);
   const stops=[[0,43,151,147],[100,38,130,141],[200,34,107,136],[300,35,83,123],[600,31,65,104],[1200,21,45,80],[2800,13,29,57],[6000,6,20,39]];
   for(let y=0;y<height;y++)for(let x=0;x<cols;x++){
     const i=y*cols+x,n=4*((height-1-y)*cols+x),h=cells[i],d=-h;
     let rgb=[63,100,79];
     if(d>0){
       const j=stops.findIndex(s=>s[0]>=d),a=stops[j-1],b=stops[j],f=(d-a[0])/(b[0]-a[0]);
       rgb=a.slice(1).map((c,k)=>c+(b[k+1]-c)*f)
     }
     const light=1+.37*Math.tanh(((cells[i-1]??h)-(cells[i+1]??h)+(cells[i+cols]??h)-(cells[i-cols]??h))/120);
     img.data.set([...rgb.map(c=>c*light),255],n)
   }
   target.putImageData(img,0,0)
 }
 const [x,z]=local([west-.5/240,south+(height-.5)/240]),[u,v]=local([west+(cols-.5)/240,south-.5/240]);
 ctx.drawImage(raster,x,z,u-x,v-z)
}
export function footprint(polygon=sketch){
 // Integrate only whole grid centres inside the approximate sketch.
 const poly=polygon.map(local);
 let whole=0,area=0,volume=0,min=Infinity,max=0;
 for(let j=0;j<height;j++)for(let i=0;i<cols;i++){
   const point=[west+i/240,south+j/240],depth=-cells[j*cols+i];
   if(depth<=0)continue;
   const [x,z]=local(point);
   let inside=false;
   for(let k=0;k<poly.length;k++){
     const [x1,z1]=poly[k],[x2,z2]=poly[(k+1)%poly.length];
     if((z1>z)!==(z2>z)&&x<x1+(z-z1)*(x2-x1)/(z2-z1))inside=!inside
   }
   if(!inside)continue;
   const cell=(6371.0088*Math.PI/43200)**2*Math.cos(point[1]*Math.PI/180);
   whole+=cell;
   if(!locationFromLookout(point).eligible)continue;
   area+=cell;volume+=cell*depth*1e6;min=Math.min(min,depth);max=Math.max(max,depth)
 }
 return {area,volume,min,max,whole}
}

// Shape study within the north end of the rough outline. A long ocean beach,
// northern headland and sheltered western inlets echo the two existing islands.
// The screen points are just a drawing space tied to the 40.45 km scale bar.
const outline=[[1400,294],[1406,292],[1414,293],[1421,291],[1427,290],[1431,293],
 [1434,293],[1436,296],[1434,299],[1433,307],[1433.5,316],[1436,331],[1439,345],
 [1441,355],[1441,361],[1440,367],[1439,371],[1435,366],[1430,363],[1428,361],
 [1424,355],[1423,350],[1420,345],[1421,340],[1419,335],[1414,332],[1415,328],
 [1413,323],[1408,319],[1409,315],[1408,308],[1404,302],[1404,299]];
export const barrier=outline.flatMap(([x,y],i)=>{
 const n=outline.length,a=outline[(i+n-1)%n],b=outline[(i+1)%n],c=outline[(i+2)%n];
 return Array.from({length:8},(_,j)=>{
   const t=j/8;
   return pixelPoint([x,y].map((p,k)=>p+.5*t*(b[k]-a[k]+t*(2*a[k]-5*p+4*b[k]-c[k]+t*(3*(p-b[k])+c[k]-a[k])))))
 })
});
