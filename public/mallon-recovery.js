import {createLoadout,createSilos,transferParts} from './mallon-loadout.js';
import {createWashPlant,createSandLift} from './mallon-wash-plant.js';
import {northHaul} from './mallon-haul.js?v=lot2';
import {at} from './mallon-entry.js?v=lot2';

const half=Math.PI/2,grade=.42;

// Keep the buried runs and the yard planner on the same coordinates. The
// wet feed ends at the riser beside the hopper, the return at the clarifier.
const pipeRadius=.64,headerOffset=1.38;
function transferPaths(entry){
 const {wash}=northHaul(entry);
 const sump=at(entry.pad,-4.82,5.03);
 const feed={x:wash.x+13,z:wash.z},water={x:wash.x+4.06,z:wash.z+4.95+headerOffset};
 const turn=Math.atan2(feed.z-sump.z,feed.x-sump.x);
 return [feed,water].map((end,i)=>{
   const offset=i?-1.55:1.55;
   const bend=t=>({x:sump.x+(end.x-sump.x)*t+offset*Math.sin(turn),
     z:sump.z+(end.z-sump.z)*t-offset*Math.cos(turn)});
   return [sump,bend(.09),bend(.91),end]
 })
}

// Bound both lines, including the bends, in a frame running from the
// launch sump towards the midpoint of the two plant connections.
export function northTransferReserve(entry){
 const paths=transferPaths(entry),sump=paths[0][0],[a,b]=paths.map(path=>path.at(-1));
 const angle=Math.atan2(sump.z-(a.z+b.z)/2,(a.x+b.x)/2-sump.x);
 const c=Math.cos(angle),s=Math.sin(angle),points=paths.flat();
 const along=points.map(p=>p.x*c-p.z*s),across=points.map(p=>p.x*s+p.z*c);
 const mid=v=>(Math.min(...v)+Math.max(...v))/2;
 const span=v=>Math.max(...v)-Math.min(...v)+2*pipeRadius;
 const u=mid(along),v=mid(across);
 return {x:c*u+s*v,z:c*v-s*u,angle,width:span(along),depth:span(across)}
}

function access(T,root,{roadPoint,roadLength,inset,gateZ,wash}){
 const {box,post,label,steel,teal,white,amber,finish}=transferParts(T,root);
 // A continuous swept strip. The corners widen beyond the straight lane
 // for the cab's outward swing. Both gates have long clear approaches.
 const xyz=[],ix=[],count=Math.ceil(roadLength*2);
 for(let i=0;i<=count;i++){
   const {x,z,angle}=roadPoint(i/count*roadLength);
   for(const side of [-1,1])xyz.push(x+4.1*side*Math.sin(angle),grade,z+4.1*side*Math.cos(angle));
   const k=i*2;
   if(i)ix.push(k-2,k-1,k,k,k-1,k+1)
 }
 const surface=new T.BufferGeometry();
 surface.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 surface.setIndex(ix);surface.computeVertexNormals();
 const paving=new T.Mesh(surface,new T.MeshStandardMaterial({color:0x677578,side:T.DoubleSide}));
 paving.name='Forward tipper circuit';paving.receiveShadow=true;root.add(paving);
 box(0x4c5d60,-90,.19,121.2,226,.38,8.6);
 for(let x=-194;x<16;x+=6)box(white,x,.435,121.4,2.9,.02,.13);
 box(0x696e65,-91,.18,wash.z-4,35,.36,inset?36:42);
 box(0x737d75,-91,.205,wash.z-4,15,.405,27);
 box(0x88928f,-41,.19,wash.z,65,.38,22);
 box(0xaaa99e,-41,.398,wash.z,64,.04,21);
 for(let i=74;i<200+2*inset;i+=.6){
   const {x,z,angle}=roadPoint(i);
   if(z>116)continue;
   for(const side of [-1,1]){
     const d=3.54*side;
     box(side>0?amber:white,x+d*Math.sin(angle),.434,z+d*Math.cos(angle),.74,.018,.135,[0,angle,0])
   }
 }
 for(const m of [96,110,128,146,162,180,193]){
   const {x,z,angle}=roadPoint(m+inset);
   for(const side of [-1,1])box(white,x+side*.43*Math.sin(angle),.437,z+side*.43*Math.cos(angle),1.71,.019,.24,[0,angle+side*.57,0])
 }
 for(const [x,word] of [[-104,'IN'],[-78,'OUT']]){
   for(const side of [-1,1]){
     const u=x+4.55*side;
     post(steel,u,1.8,gateZ,.17,2.85);
     post(amber,u,3.26,gateZ,.2,.21);
     for(const dz of [-2,-1,0,1]){
       post(amber,u,.98,gateZ+dz,.124,1.12);
       post(steel,u,1.22,gateZ+dz,.126,.23)
     }
   }
   const u=x+(word==='IN'?-6.65:6.65);
   box(steel,u,1.4,gateZ,.17,2,.19);box(teal,u,2.55,gateZ,3.46,1.14,.18);
   label(word,u,2.55,gateZ+.11,3.28,1);
   label(word,u,2.55,gateZ-.11,3.28,1,Math.PI)
 }
 for(let x=-108;x<-11;x+=1.55)if(Math.abs(x+104)>7.1&&Math.abs(x+78)>7.1){
   post(steel,x,1.07,gateZ,.062,1.36);
   for(const y of [1.15,1.63])box(y>1.2?amber:steel,x,y,gateZ,1.56,.08,.08)
 }
 finish()
}

export function createRecovery(T,parent,entry){
 const root=new T.Group();root.name='Mallon North · sand recovery';
 const road=northHaul(entry);
 const {chute,wash,haulCycle,haulDuration,stopAt,roadPoint,inset}=road;
 parent.add(root);access(T,root,road);
 const line=createLoadout(T,{lightweight:true}),silos=createSilos(T);
 for(const item of [line.bridge,silos]){
   item.position.set(chute.x,grade,chute.z);item.rotation.y=-half;root.add(item)
 }
 root.add(line.truck);
 const plant=createWashPlant(T),lift=createSandLift(T);
 for(const [item,x] of [[plant,wash.x],[lift,wash.x-plant.outlet.x]]){
   item.group.position.set(x,grade,wash.z);item.group.rotation.y=Math.PI;root.add(item.group)
 }
 const start=at(entry.pad,-4.82,3.75);
 const paths=transferPaths(entry),sump=paths[0][0],end=paths[0].at(-1);
 const inlet=wash.x-plant.inlet.x;
 const valves=new T.Group();root.add(valves);
 const {box,post,rod,teal,steel,amber,alloy,blue,finish}=transferParts(T,valves);
 // Side take-off at the end of the hopper screw. Below-grade wet main
 // and return water are highlighted on demand, leaving the EV lane clear.
 rod(steel,[start.x,.575,start.z],[sump.x,.575,sump.z],.185);
 post(teal,sump.x,.41,sump.z,.57,.8);
 for(const y of [.19,.78])post(amber,sump.x,y,sump.z,.59,.064);
 post(steel,sump.x,.95,sump.z,.36,.34);
 post(teal,end.x,1.12,end.z,1.04,1.4);
 for(const y of [.62,1.75])post(amber,end.x,y,end.z,1.06,.08);
 for(const d of [-.25,.25]){
   const c=steel,z=end.z+d;
   rod(c,[end.x,1.65,z],[end.x,6,z],.23);
   for(const y of [2,3.5,5.73])post(alloy,end.x,y,z,.29,.095);
   rod(c,[end.x+.2,5.94,z],[inlet-.53,5.94,z],.214);
   rod(c,[inlet-.45,5.94,z],[inlet-.45,5.31,z],.21);
   rod(0xad7844,[inlet-.45,5.31,z],[inlet-.45,4.46,z],.124)
 }
 // Branch from the clarifier recycle pump to the buried return header.
 const {x:px,z:header}=paths[1].at(-1);
 rod(blue,[px,.92,header-headerOffset],[px,.92,header],.118);
 rod(blue,[px,.92,header],[px,-.2,header],.118);
 post(alloy,px,.58,header,.17,.085);
 for(const y of [2.8,4.88])box(amber,end.x,y,end.z,.54,.09,1.25);
 finish();
 const overlay=new T.Group();root.add(overlay);overlay.name='Buried wet feed and water return · indicative';
 const courier=[];
 const dx=end.x-sump.x,dz=end.z-sump.z,length=Math.hypot(dx,dz);
 const pipe=(a,b,r,c)=>{
   const mat=new T.MeshBasicMaterial({color:c,depthTest:false,depthWrite:false,transparent:true});
   const v=b.clone().sub(a);
   const q=new T.Mesh(new T.CylinderGeometry(r,r,v.length(),8),mat);
   q.position.copy(a).lerp(b,.5);q.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());
   q.renderOrder=11;overlay.add(q)
 };
 for(const [i,path] of paths.entries()){
   const side=i?-1:1;
   const [a,u,v,b]=path.map(p=>new T.Vector3(p.x,.18,p.z));
   const colour=side>0?0xffba43:0x39f1f7;
   for(const [p,q] of [[a,u],[u,v],[v,b]])pipe(p,q,pipeRadius,colour);
   for(let j=0;j<6;j++){
     const m=new T.Mesh(new T.ConeGeometry(1.47,3.7,8),new T.MeshBasicMaterial({color:0xffffff,depthTest:false,depthWrite:false,transparent:true}));
     m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize().multiplyScalar(side));
     m.renderOrder=12;overlay.add(m);courier.push(t=>m.position.copy(u).lerp(v,((j+t*side*.69)%6+6)%6/6))
   }
 }
 const cameras={
   wash:[-29,3.6,wash.z,-2.89,.53,32,17],
   store:[-51,9.5,wash.z,.58,.52,42,30],
   truck:[chute.x+3,3.25,chute.z,-.80,.38,22,14],
   circuit:[-91,0,95-inset/2,.04,1.43,66,72+inset],
   feed:[(sump.x+end.x)/2,0,(sump.z+end.z)/2,0,1.565,Math.max(66,Math.abs(dx)+42),length+32]
 };
 // The wash panel replays a whole visit independently. Production only
 // shows material that has reached the yard and is available after reuse.
 const waiting={...roadPoint(stopAt),m:stopAt,flow:false,fill:0,stage:'Waiting for screened sand'};
 function update(seconds,mode,stock){
   const received=!stock||stock.dryReceived>0;
   const available=received&&(!stock||stock.surplus>0);
   const c=available?haulCycle(seconds):waiting;
   line.truck.position.set(c.x,grade,c.z);line.truck.rotation.y=c.angle;
   line.update(seconds,c.flow,c.fill);
   plant.update(seconds,received);
   lift.update(seconds,received&&(!stock||stock.recovered>0));
   overlay.visible=mode==='feed';
   if(overlay.visible)for(const step of courier)step(seconds);
   return c
 }
 function production(minutes,stock){
   return update(minutes*60%haulDuration,null,stock)
 }
 production(0,{dryReceived:0});
 return {root,cameras,update,production,sump,road,wash}
}
