// Local tangent approximation for concept editing. East and south in metres.
const rad=Math.PI/180,m=6371008.8*rad,east=m*Math.cos(27.5*rad);
export const local=([lon,lat])=>[(lon-153.404)*east,(-27.498-lat)*m];
export const lonLat=([x,z])=>[153.404+x/east,-27.498-z/m];
export const limits=[local([153.364,-27.363]),local([153.583,-27.761])];
// Keep imagery and water layers at their actual coverage. The editor and
// saved routes can extend farther east and north across the Coral Sea.
const west=153.364,eastEdge=154.40,north=-26.85,south=-27.761;
export const studyLimits=[local([west,north]),local([eastEdge,south])];
export const inStudy=(lon,lat)=>Number.isFinite(lon)&&lon>=west&&lon<=eastEdge&&Number.isFinite(lat)&&lat>=south&&lat<=north;
// Digitised from the north-up Studio screenshot. Positions are approximate.
// Depths are trial values retained from the earlier profile.
export function example(){
 return {loop:true,points:[
   [153.4031047,-27.4935433,14,"One Mile"],
   [153.4055639,-27.491649,18],
   [153.4070092,-27.4917255,20,"Yuli-Moopi"],
   [153.4082172,-27.4931606,20],
   [153.4081525,-27.4991688,22,"Mallon Street Park & Ride"],
   [153.4070523,-27.5011014,22],
   [153.4058012,-27.5020581,22,"QUAMPI"],
   [153.4038597,-27.5031105,24],
   [153.4022202,-27.5032062,25,"Junner Street"],
   [153.4010122,-27.5022495,23],
   [153.4007749,-27.4995707,22,"Sandy Screen"],
   [153.4013142,-27.497064,19]
 ].map(([lon,lat,depth,name=''])=>({lon,lat,depth,name}))};
}
// Three-point radius in plan, measured before depth exaggeration or camera tilt.
// Include the seam once for a closed line. A reversal is a cusp, not a straight.
export function tightestBend({path,loop}){
 let radius=Infinity;
 for(let i=loop?0:1;i<path.length-1;i++){
   const a=path[i?i-1:path.length-2],b=path[i],c=path[i+1];
   const x=b.x-a.x,z=b.z-a.z,u=c.x-b.x,v=c.z-b.z;
   const ab=Math.hypot(x,z),bc=Math.hypot(u,v);
   if(ab<1e-7||bc<1e-7)continue;
   const cross=Math.abs(x*v-u*z);
   if(cross<1e-10*ab*bc){
     if(x*u+z*v<0)return 0;
     continue
   }
   radius=Math.min(radius,ab*bc*Math.hypot(x+u,z+v)/(2*cross))
 }
 return radius
}
export function valid(plan){
 return plan&&typeof plan.loop==='boolean'&&Array.isArray(plan.points)&&plan.points.length<=250&&(!plan.loop||plan.points.length>=3)&&
 plan.points.every(p=>p&&inStudy(p.lon,p.lat)&&
 Number.isInteger(p.depth)&&p.depth>=-300&&p.depth<=100&&(p.levelSet===undefined||p.levelSet===true)&&typeof p.name==='string'&&p.name.length<=32);
}
export function projection(cx,cz,px,py,scale,yaw,pitch,exag){
 const co=Math.cos(yaw),si=Math.sin(yaw),c=Math.cos(pitch),s=Math.sin(pitch);
 function screen(x,z,depth=0){
   const a=x-cx,b=z-cz;
   return [px+scale*(a*co-b*si),py+scale*((a*si+b*co)*c+depth*exag*s)]
 }
 function ground(x,y,depth=0){
   const a=(x-px)/scale,b=((y-py)/scale-depth*exag*s)/c;
   return [cx+a*co+b*si,cz-a*si+b*co]
 }
 return {screen,ground,matrix:[co*scale,si*c*scale,-si*scale,co*c*scale,...screen(0,0)]};
}
export function trace(T,plan){
 const points=plan.points,loop=plan.loop&&points.length>2;
 const anchors=points.map(p=>{const [x,z]=local([p.lon,p.lat]);return {x,z,d:p.depth,at:0}});
 // Only editable points define the centreline.
 const path=[],n=anchors.length,parts=loop?n:n-1;
 const add=(x,z,d,part)=>{
   const prev=path.at(-1);
   if(prev)length+=Math.hypot(x-prev.x,z-prev.z,d-prev.d);
   path.push({x,z,d,at:length,part})
 };
 let length=0;
 if(n>1){
   const spline=new T.CatmullRomCurve3(anchors.map(({x,z})=>new T.Vector3(x,0,z)),loop,'centripetal');
   for(let i=0;i<parts;i++){
     const a=anchors[i],b=anchors[(i+1)%n];
     const steps=Math.min(100,Math.max(24,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/18)));
     for(let j=i?1:0;j<=steps;j++){
       const f=j/steps,{x,z}=spline.getPoint((i+f)/parts);
       add(x,z,a.d+(b.d-a.d)*f*f*(3-2*f),i)
     }
     if(i+1<n)b.at=length;
   }
 }
 function sample(distance){
   if(!length)return anchors[0];
   const at=Math.min(length,Math.max(0,distance));let lo=0,hi=path.length-1;
   while(hi-lo>1){const mid=(lo+hi)>>1;if(path[mid].at<at)lo=mid;else hi=mid}
   const a=path[lo],b=path[hi],k=(at-a.at)/(b.at-a.at||1);
   return {x:a.x+(b.x-a.x)*k,z:a.z+(b.z-a.z)*k,d:a.d+(b.d-a.d)*k,at}
 }
 return {anchors,path,length,loop,sample};
}
// Nearest projected segment, including the closing segment of a loop.
export function nearest(path,screen,x,y,below=false){
 let best=Infinity,index=-1,a,prev,point;
 for(const p of path){
   const b=screen(p.x,p.z,below?p.d:0);
   if(a){
     const dx=b[0]-a[0],dy=b[1]-a[1];
     const k=Math.min(1,Math.max(0,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1)));
     const distance=Math.hypot(x-a[0]-dx*k,y-a[1]-dy*k);
     if(distance<best){
       best=distance;index=p.part+1;
       point={x:prev.x+(p.x-prev.x)*k,z:prev.z+(p.z-prev.z)*k,d:prev.d+(p.d-prev.d)*k}
     }
   }
   a=b;prev=p
 }
 return {index,distance:best,point}
}
