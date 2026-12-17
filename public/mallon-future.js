import {fitsRect,solarCanopy} from './mallon-campus.js?v=7';
import {trace} from './tunnel-plan.js';
import {mallonStudy,northOnly} from './mallon-route.js?v=lot2';
import {straddieStart} from './straddie-start.js?v=13';
import {streetEnds,streets} from './mallon-streets.js';

function groundPoint({x,z,angle},u,v){
 const c=Math.cos(angle),s=Math.sin(angle);
 return [x+u*c+v*s,z-u*s+v*c]
}

// Stop the concourse at the northern recess. The south-west rows can
// extend further without moving either the station or the crossing.
function centralParking(parcel,centre){
 let best=null;
 for(let banks=1;banks<=3;banks++){
   const depth=14+34.4*banks;
   for(let left=5;left<=25;left++)for(let right=5;right<=25;right++){
     const spaces=4*banks*(left+right);
     if(spaces<=(best?.spaces||0))continue;
     const offset=1.3*(right-left),width=2.6*(right+left)+19;
     const [x,z]=groundPoint(centre,offset,0);
     // Four metres of model margin around the slab, before access design.
     if(fitsRect(parcel,{x,z,angle:centre.angle,width:width+8,depth:depth+8}))
       best={...centre,width,depth,banks,left,right,offset,spaces,central:true}
   }
 }
 return best
}

export function parkingAccess(plan){
 if(!plan?.central)return [];
 const link=(a,b,c)=>[[a,b],[b,c]];
 return [
   ...link(groundPoint(plan,plan.offset-plan.width/2+3.5,-15.6),[-104,54],streetEnds[0]),
   ...link(groundPoint(plan,plan.offset+plan.width/2-3.5,15.6),[30,0],streetEnds[1]),
   ...link(groundPoint(plan,0,-plan.depth/2),[streetEnds[2][0],-49],streetEnds[2])
 ]
}

// Fit two banks of solar parking around the station landing. Retain the
// station coordinate and local through-line bearing even on a small plot.
// Leave the reserved area blank if a custom alignment puts it outside.
export function stationFootprint(parcel,axis){
 const centre={x:axis.x-parcel.origin[0],z:axis.z-parcel.origin[1],angle:axis.yaw};
 if(parcel.lotplan==='2D90450')return centralParking(parcel,centre);
 for(let banks=parcel.compact?1:3;banks>0;banks--){
   for(let bays=parcel.compact?8:17;bays>=4;bays--){
     const rect={...centre,width:5.2*bays+19,depth:14+2*banks*17.2,bays,banks};
     if(fitsRect(parcel,{...rect,width:rect.width+3,depth:rect.depth+3}))return {...rect,spaces:8*bays*banks}
   }
 }
 return null
}

export function proposedStation(T,parcel,axis){
 const root=new T.Group(),plan=stationFootprint(parcel,axis);
 root.name='After works · solar parking study';
 if(!plan)return root;
 const {x,z,width,depth,angle,banks,offset=0}=plan;
 root.position.set(x,.04,z);root.rotation.y=angle;
 if(plan.central){
   // Drives and road centrelines are in yard space, not station space.
   const roads=streets(T,false,parkingAccess(plan));
   root.updateMatrix();
   roads.applyMatrix4(root.matrix.clone().invert());
   root.add(roads)
 }
 const cuboid=new T.BoxGeometry(),crown=new T.IcosahedronGeometry(1,1),items=new Map(),temp=new T.Object3D();
 function box(col,u,y,v,w,h,d,tilt=0,shape=cuboid){
   temp.position.set(u,y,v);temp.rotation.set(tilt,0,0);temp.scale.set(w,h,d);temp.updateMatrix();
   if(!items.has(shape))items.set(shape,[]);
   items.get(shape).push([temp.matrix.clone(),new T.Color(col)])
 }
 const asphalt=0x455358,path=0xe0c9a2,kerb=0xf2ebd1,steel=0x1e3846,frame=0xeac063;
 box(asphalt,offset,.07,0,width,.14,depth);
 // The crossing ties each aisle to the concourse. Side lanes stay open.
 box(path,offset,.17,0,width-14,.06,14);
 box(kerb,0,.151,0,4.7,.022,depth);
 for(const side of [-1,1])for(let b=0;b<banks;b++){
   const aisle=side*(15.6+17.2*b);
   for(let k=-2;k<=2;k++)box(kerb,0,.18,aisle+k*1.2,4.8,.038,.61);
   for(const sign of [-1,1]){
     const row=aisle+sign*5.9;
     for(const half of [-1,1]){
       const bays=plan.central?(half<0?plan.left:plan.right):plan.bays;
       const w=bays*2.6,u=half*(2.5+w/2);
       for(let n=0;n<=bays;n++)box(kerb,half*(2.5+n*2.6),.157,row,.09,.02,5.18);
       solarCanopy(box,u,row,w-.18,5.25,3.45,Math.max(1,bays-1)/bays*.5-.5/bays);
     }
   }
 }
 // The entry pavilion and the canopy spine use the same yaw as the bore.
 box(steel,0,2,0,13.6,3.7,7);
 box(0x467980,0,2.35,0,13.8,2.95,7.2);
 box(frame,0,4.06,0,16,.5,9.4);
 box(0xf6f0d3,0,4.48,0,16.4,.42,9.8);
 for(const side of [-1,1]){
   for(let n=-6;n<=6;n+=3)box(steel,n,2,side*3.7,.18,3.9,.19);
   for(let k=0;k<Math.floor((width/2+side*offset-15)/6);k++){
     const u=side*(10.5+6*k);
     for(const s of [-1,1]){
       box(0x316958,u,.44,s*5,4.2,.42,2.6);
       box(0x805034,u,1.35,s*5,.28,2.3,.28);
       box(0x42755a,u,3.2,s*5,1.85,1.75,1.85,0,crown)
     }
   }
 }
 // Access off the end aisle, stopping at the mapped parcel edge.
 const dir=parcel.compact?1:-1,c=Math.cos(angle),s=Math.sin(angle);
 let end=width/2;
 while(!plan.central&&end<275&&fitsRect(parcel,{x:x+dir*c*(end+.25),z:z-dir*s*(end+.25),angle,width:.5,depth:7}))end+=.5;
 const run=end-width/2;
 if(run>0){
   box(asphalt,dir*(width/2+run/2),.07,0,run,.14,7);
   for(let n=2;n<run-1;n+=5)box(kerb,dir*(width/2+n),.157,0,2,.02,.12)
 }
 for(const [geo,rows] of items){
   const set=new T.InstancedMesh(geo,new T.MeshStandardMaterial({roughness:.74}),rows.length);
   rows.forEach(([m,col],i)=>{set.setMatrixAt(i,m);set.setColorAt(i,col)});
   set.receiveShadow=set.castShadow=true;root.add(set)
 }
 root.userData.plan=plan;
 return root
}

// Project Studio's exact splines over the plan. The straight building
// follows the 42 m station chord, not a replacement for the curving line.
export function siteRoutes(T,parcel,axis,ref,choice){
 const group=new T.Group(),[east,south]=parcel.origin;
 group.name='Mapped station approaches';
 const study=mallonStudy(T,straddieStart(),choice);
 const routes=[ref];
 if((northOnly(choice)||choice==='south'||choice==='both')&&study){
   for(const l of study.lines.filter(o=>['Bummiera line','Airport line'].includes(o.name))){
     const end=trace(T,l).anchors.at(-1);
     if(Math.hypot(end.x-axis.x,end.z-axis.z)<5)routes.push(l)
   }
 }
 const ink=colour=>new T.MeshBasicMaterial({color:colour,depthTest:false,depthWrite:false,side:T.DoubleSide});
 for(const [i,line] of routes.entries()){
   const points=trace(T,line).path.map(p=>new T.Vector3(p.x-east,.24,p.z-south));
   const coords=[];
   for(let k=1;k<points.length;k++){
     const a=points[k-1],b=points[k];
     if(Math.abs(a.x)>230||Math.abs(a.z)>230)continue;
     const n=new T.Vector3(a.z-b.z,0,b.x-a.x).normalize().multiplyScalar(parcel.compact?.49:.97);
     for(const [p,sign] of [[a,1],[b,1],[a,-1],[a,-1],[b,1],[b,-1]])coords.push(p.x+n.x*sign,p.y,p.z+n.z*sign)
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(coords,3));
   const mesh=new T.Mesh(g,ink(line.colour||0x37e5c0));mesh.name=line.name;mesh.renderOrder=15-i;group.add(mesh)
 }
 const r=parcel.compact?2.7:5;
 for(const [i,colour] of [0x052531,0xfef3cc,0x12514d].entries()){
   const dot=new T.Mesh(new T.CircleGeometry(r*[1,.79,.4][i],40),ink(colour));
   dot.position.set(axis.x-east,.27,axis.z-south);dot.rotation.x=-Math.PI/2;dot.renderOrder=20+i;group.add(dot)
 }
 return group
}
