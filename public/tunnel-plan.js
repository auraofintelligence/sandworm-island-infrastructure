// Local tangent approximation for concept editing. East and south in metres.
const rad=Math.PI/180,m=6371008.8*rad,east=m*Math.cos(27.5*rad);
export const local=([lon,lat])=>[(lon-153.404)*east,(-27.498-lat)*m];
export const lonLat=([x,z])=>[153.404+x/east,-27.498-z/m];
export const limits=[local([153.364,-27.363]),local([153.583,-27.761])];
export function example(){
 return {loop:true,points:[
   [153.403497,-27.492814,14,"One Mile"],
   [153.407409,-27.490508,20,"Yuli-Moopi"],
   [153.409037,-27.491724,20],
   [153.408407,-27.498101,22,"Mallon Street Park & Ride"],
   [153.407309,-27.499856,22],
   [153.406054,-27.500932,22,"QUAMPI"],
   [153.402633,-27.502182,25,"Junner Street"],
   [153.401462,-27.499841,23],
   [153.401094,-27.498194,22,"Sandy Screen"],
   [153.401616,-27.495102,19]
 ].map(([lon,lat,depth,name=''])=>({lon,lat,depth,name}))};
}
export function valid(plan){
 return plan&&typeof plan.loop==='boolean'&&Array.isArray(plan.points)&&plan.points.length<=250&&(!plan.loop||plan.points.length>=3)&&
 plan.points.every(p=>p&&Number.isFinite(p.lon)&&p.lon>=153.364&&p.lon<=153.583&&Number.isFinite(p.lat)&&
 p.lat>=-27.761&&p.lat<=-27.363&&Number.isInteger(p.depth)&&p.depth>=1&&p.depth<=100&&typeof p.name==='string'&&p.name.length<=32);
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
 const path=[],n=anchors.length,parts=loop?n:n-1;
 let length=0;
 if(n>1){
   const spline=new T.CatmullRomCurve3(anchors.map(({x,z})=>new T.Vector3(x,0,z)),loop,'centripetal');
   for(let i=0;i<parts;i++){
     const a=anchors[i],b=anchors[(i+1)%n];
     const steps=Math.min(100,Math.max(24,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/18)));
     for(let j=i?1:0;j<=steps;j++){
       const f=j/steps,{x,z}=spline.getPoint((i+f)/parts);
       const d=a.d+(b.d-a.d)*f*f*(3-2*f),prev=path.at(-1);
       if(prev)length+=Math.hypot(x-prev.x,z-prev.z,d-prev.d);
       path.push({x,z,d,at:length,part:i})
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
