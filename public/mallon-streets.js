import {local} from './tunnel-plan.js';
import {centralSite} from './mallon-layout.js?v=lot2';

// Short centreline excerpts from gumpi-geography.js, projected into yard
// metres. © OpenStreetMap contributors via Protomaps, ODbL 1.0. See
// gumpi-geography.md. Road widths, gates and markings are illustrative.
export const streetLines=[
 [[153.410068,-27.500692],[153.409889,-27.500597],[153.409629,-27.500492],
  [153.4095,-27.500451],[153.409258,-27.500406],[153.409089,-27.500397],[153.406861,-27.500406]],
 [[153.40924,-27.498286],[153.409486,-27.498424],[153.409615,-27.498527],
  [153.409616,-27.498527],[153.409798,-27.498715],[153.409969,-27.49895],
  [153.410227,-27.499436],[153.410304,-27.499626],[153.410337,-27.499752],
  [153.41035,-27.499883],[153.410347,-27.500023],[153.410323,-27.500161],
  [153.410283,-27.500299],[153.410224,-27.500428],[153.410068,-27.500692]],
 [[153.408255,-27.497825],[153.408183,-27.497944],[153.408137,-27.497996],
  [153.408076,-27.498037],[153.408003,-27.498065],[153.407917,-27.498082],[153.404125,-27.498103]]
].map(line=>line.map(p=>local(p).map((v,i)=>v-centralSite.origin[i])));

function crossing(line,axis,value){
 const i=line.findIndex((p,k)=>k&&(p[axis]-value)*(line[k-1][axis]-value)<=0);
 const a=line[i-1],b=line[i],t=(value-a[axis])/(b[axis]-a[axis]);
 return a.map((v,j)=>v+(b[j]-v)*t)
}
const [mallon,mitchell,finnegan]=streetLines;
// Clip the long western segment beyond the parcel. The footpath uses
// the short Finnegan frontage west of the adjoining northern lot.
finnegan[finnegan.length-1]=crossing(finnegan,0,-190);
export const streetEnds=[crossing(mallon,0,-104),crossing(mitchell,1,0),crossing(finnegan,0,-124)];
export const staffDrive=[[88,0],streetEnds[1]];
export const northPins={office:[49.67,-25.05],garden:[12,67]};
const [ox,oz]=northPins.office;
const ramp=[ox-.32,oz+5.28],walk=[[79,0],[61,-16.5],[ramp[0],-16.5],ramp];
// Turn past the solar row before approaching the frontage squarely.
export const foot=[[-100.45,-48.5],[-110,-95],[-124,-115],streetEnds[2]];
const lerp=([x,z],[a,b],t)=>[x+(a-x)*t,z+(b-z)*t];
function strip([x,z],[a,b],depth){
 return {x:(x+a)/2,z:(z+b)/2,angle:Math.atan2(z-b,a-x),width:Math.hypot(a-x,b-z),depth}
}
// Leave the office ramp and the reuse apron free to meet their paths.
export const staffReserve=[
 {x:88,z:0,width:18,depth:18},strip(...staffDrive,7),
 strip(walk[0],walk[1],2.2),strip(walk[1],walk[2],2.2),
 strip(lerp(foot[0],foot[1],.2),foot[1],3),strip(foot[1],foot[2],3),strip(foot[2],foot[3],4.2)
];

export function streets(T,construction,drives=[]){
 const root=new T.Group();
 root.name='Mallon North · Street frontages';
 const asphalt=0x4c5d60,lane=0x627275,cream=0xf1edcf,amber=0xffbb40,path=0xe0cca1,teal=0x086963;
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.94,side:T.DoubleSide});
 // Each marking is part of the road mesh. Miter the outside edges to
 // follow the mapped bends without seams or overlapping pavement.
 const xyz=[],rgb=[];
 function tri(a,b,c,y,colour){
   const ink=new T.Color(colour);
   for(const [x,z] of [a,b,c]){xyz.push(x,y,z);rgb.push(ink.r,ink.g,ink.b)}
 }
 function finish(name){
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
   geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
   geo.computeVertexNormals();
   const mesh=new T.Mesh(geo,material);mesh.name=name;mesh.receiveShadow=true;
   root.add(mesh);xyz.length=rgb.length=0
 }
 function ribbon(points,width,y,colour,offset=0){
   const normals=points.slice(1).map(([x,z],i)=>{
     const [a,b]=points[i],d=Math.hypot(x-a,z-b);
     return [(b-z)/d,(x-a)/d]
   });
   let prev;
   points.forEach(([x,z],i)=>{
     const a=normals[i-1]||normals[0],b=normals[i]||a;
     const dot=1+a[0]*b[0]+a[1]*b[1];
     const edge=d=>[x+d*(a[0]+b[0])/dot,z+d*(a[1]+b[1])/dot];
     const next=[edge(offset-width/2),edge(offset+width/2)];
     if(prev){
       tri(prev[0],prev[1],next[0],y,colour);
       tri(prev[1],next[1],next[0],y,colour)
     }
     prev=next
   })
 }
 function dashed(points,y){
   let start=0;
   for(let i=1;i<points.length;i++){
     const a=points[i-1],b=points[i],d=Math.hypot(b[0]-a[0],b[1]-a[1]);
     for(let k=Math.floor(start/6)*6;k<start+d;k+=6){
       const u=Math.max(0,k-start),v=Math.min(d,k+2.9-start);
       if(v>u)ribbon([lerp(a,b,u/d),lerp(a,b,v/d)],.14,y,cream)
     }
     start+=d
   }
 }
 function disc([x,z],r,y,colour){
   const at=t=>[x+r*Math.cos(t),z+r*Math.sin(t)];
   for(let i=0;i<24;i++)tri([x,z],at((i+1)*Math.PI/12),at(i*Math.PI/12),y,colour)
 }
 // During construction the tipper model already includes the straight
 // Mallon Street section up to x=23, including its lane markings.
 const south=construction?[...mallon.slice(0,-2),[23,121.2]]:mallon;
 for(const [name,points,w] of [['Mallon Street',south,8.6],['Mitchell Crescent',mitchell,7],['Finnegan Street',finnegan,6]]){
   ribbon(points,w,.1,asphalt);
   if(points!==finnegan)dashed(points,.12);
   if(points===mitchell)disc(points.at(-1),3.5,.101,asphalt);
   finish(name)
 }
 function drive(points,width,name){
   ribbon(points,width,.13,lane);
   dashed(points,.15);
   for(const side of [-1,1])ribbon(points,.13,.15,cream,side*(width/2-.28));
   finish(name)
 }
 function post(x,z){
   const marker=new T.Mesh(new T.CylinderGeometry(.1,.12,.85,8),new T.MeshStandardMaterial({color:amber}));
   marker.position.set(x,.56,z);root.add(marker)
 }
 function pedestrian(points){
   ribbon(points,2.4,.16,path);
   const [a,b]=points.slice(-2),[x,z]=lerp(a,b,(-125-a[1])/(b[1]-a[1]));
   // A pedestrian roundel and bollards mark a walking link at Finnegan.
   disc([x,z],1.95,.18,teal);
   disc([x,z-1.04],.31,.20,cream);
   for(const limb of [[[-.28,.14],[.04,-.58],[.76,-.06]],[[-.97,-.19],[.04,-.58]],
     [[-.28,.14],[-.89,1.09]],[[-.28,.14],[.41,.51],[.7,1.15]]]){
     ribbon(limb.map(([u,v])=>[x+u,z+v]),.26,.2,cream)
   }
   for(const side of [-1,1])post(x+1.9*side,z);
   finish('Finnegan Street · Pedestrian access only')
 }
 if(construction){
   drive([[97,0],staffDrive[1]],6,'Mitchell Crescent · Staff entry');
   ribbon([[79,0],[97,0]],18,.14,lane);
   for(const side of [-1,1]){
     for(let i=0;i<=5;i++)ribbon([[82+i*2.7,3.4*side],[82+i*2.7,8.55*side]],.11,.16,cream);
     ribbon([[82,8.55*side],[95.5,8.55*side]],.14,.16,amber);
     post(102,3.28*side)
   }
   ribbon(walk,1.85,.17,path);
   finish('Staff parking and office walk');
   pedestrian(foot)
 }else if(drives.length){
   const route=i=>[drives[i][0],...drives.slice(i,i+2).map(segment=>segment[1])];
   drive(route(0),7,'Mallon Street · Station entry');
   drive(route(2),7,'Mitchell Crescent · Station entry');
   pedestrian(route(4))
 }
 return root
}
