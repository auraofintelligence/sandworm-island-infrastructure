import {southEntry} from './mallon-south-entry.js?v=2';
import {fitsRect,overlapsRect} from './mallon-campus.js?v=5';
import {spine} from './mallon-layout.js?v=lot2';
import {northPins} from './mallon-streets.js';

// The origin is the rear of the launch bay. The first drive heads along -X.
export function at(p,x,z,yaw=0,width,depth){
 const c=Math.cos(p.angle),s=Math.sin(p.angle);
 return {x:p.x+c*x+s*z,z:p.z-s*x+c*z,angle:p.angle+yaw,width,depth}
}
export function rear(mapped,south){
 return at({x:mapped.x,z:mapped.z,angle:mapped.turn},south?27.5:0,0)
}
function northEntry(pad){
 // A single bend across the shop apron. The EV squares up before the shed.
 const R=5,gate=23.5,tail=.75,straight=gate-R,length=straight+R*Math.PI/2+tail;
 const point=s=>{
   if(s<=straight)return {x:R+tail,z:gate-s,angle:-Math.PI/2};
   if(s>=length-tail)return {x:length-s,z:0,angle:0};
   const t=(s-straight)/R;
   return {x:tail+R*Math.cos(t),z:R-R*Math.sin(t),angle:t-Math.PI/2}
 };
 return {hub:at(pad,R+tail,gate+8,-Math.PI/2),shop:at(pad,31.5,6,0,52,34),
   lanes:[at(pad,5,12,0,10,26)],straight,length,point,door:10.5}
}
export function entryPlan(parcel,pad,bays,option){
 const plan=parcel.compact?southEntry(parcel,pad,bays,option):northEntry(pad);
 if(!plan)return null;
 if(!parcel.compact&&option==='central'){
   plan.central=true;
   plan.pins=northPins
 }
 const {hub,shop,lanes}=plan;
 const plant=spine(bays),mill=at(hub,plant.centre,0,0,plant.width,plant.height);
 const bed=at(pad,-27.5,0,0,55,12);
 const rectangles=[mill,shop,bed];
 if(rectangles.some((a,i)=>!fitsRect(parcel,a)||rectangles.slice(i+1).some(b=>overlapsRect(a,b))))return null;
 const site={dx:shop.x-hub.x,dz:shop.z-hub.z,plantYaw:hub.angle,shopYaw:shop.angle,sign:1,lanes};
 return {...plan,pad,bed,mill,site}
}

// s measures trolley centre travel from the factory gate. The model's origin
// is the first saddle, so it must be offset along the tangent on a bend.
export function trolley(plan,s,pitch){
 const {hub,pad,point,length}=plan;
 const p=point(Math.min(length,Math.max(0,s)));
 const world=at(at(pad,p.x,p.z,p.angle),s<0?-s:Math.min(0,length-s),0);
 const front=at(world,-pitch/2,0);
 const local=at({x:0,z:0,angle:-hub.angle},front.x-hub.x,front.z-hub.z,front.angle);
 return {world,local}
}

// At the end of the launch preview the rear of the train has cleared
// 28 m. Keep the leading edge of the load on the temporary running deck.
export const handover=28;
export const dockCentre=pitch=>handover-pitch;
export function deliveryLead(plan,pitch){
 // The dispatch clock starts with the front saddle one pitch past the berth.
 return 8-pitch/2+plan.length+dockCentre(pitch)
}

export function deliveryPose(plan,pitch,s){
 const {world,local}=trolley(plan,s,pitch);
 const angle=d=>plan.point(Math.min(plan.length,Math.max(0,d))).angle;
 const curve=angle(s+.5)-angle(s-.5);
 return {world,local,curvature:Math.atan2(Math.sin(curve),Math.cos(curve))}
}

export function buildEntry(T,assembly,plan){
 const root=new T.Group();
 root.position.set(plan.pad.x,0,plan.pad.z);root.rotation.y=plan.pad.angle;
 assembly.add(root);
 const {length,point,door}=plan;
 // Each cross section follows the local tangent. The top is flush with the
 // .36 m factory slab plus the .173 m loading deck. No continuous guide track.
 const grade=.533,top=new T.MeshStandardMaterial({roughness:.98,vertexColors:true});
 const fill=new T.MeshStandardMaterial({color:0x958775,roughness:1,vertexColors:true});
 const joint=new T.MeshStandardMaterial({color:0x77766c,roughness:1});
 function surface(curve,len,half,m,level,edge=true){
   const pos=[],rgb=[],idx=[],steps=Math.ceil(len/.17),segments=32;
   for(let i=0;i<=steps;i++){
     const s=len*i/steps,p=curve(s);
     for(let j=0;j<=segments;j++){
       const u=j/segments*2-1,z=half*u;
       const shoulder=edge&&Math.abs(u)>.89;
       const v=shoulder?z+Math.sin(s*5+u)*.045:z,q=at(p,0,v);
       pos.push(q.x,level-(shoulder?.183*(Math.abs(u)-.89)/.11:0),q.z);
       const wear=Math.exp(-((Math.abs(z)-.83)**2)/.042);
       const noise=Math.sin(i*71.3+j*175.6)*1544;
       const c=.93+.11*(noise-Math.floor(noise))-.14*wear+.033*Math.sin(i*.34+j*.82);
       if(edge&&Math.abs(u)===.875)rgb.push(1.25,.69,.11);
         else rgb.push(c,c*(shoulder?.92:1),c*(shoulder?.84:1));
       const k=i*(segments+1)+j;
       if(i&&j)idx.push(k-segments-2,k-1,k-segments-1,k-segments-1,k-1,k)
     }
   }
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
   g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(idx);g.computeVertexNormals();
   const mesh=new T.Mesh(g,m);mesh.receiveShadow=true;root.add(mesh);return mesh
 }
 // Only the short launch skid remains under the TBM. Install the EV deck
 // up to the transfer point once the machine has cleared the bay.
 const bridge=surface(s=>({x:-s,z:0,angle:0}),handover,1.60,top,grade,false);
 bridge.visible=false;
 if(door)surface(s=>({x:door-s,z:0,angle:0}),door,2.37,fill,.392,false);
 surface(point,length,2.3,top,grade);
 const seams=new T.Group();root.add(seams);
 const line=new T.BoxGeometry(.018,.002,4.01);
 for(let s=2.9;s<length;s+=3){
   const p=point(s),mesh=new T.Mesh(line,joint);
   mesh.position.set(p.x,grade+.001,p.z);mesh.rotation.y=p.angle;seams.add(mesh)
 }
 function finish(kind){
   top.color.setHex(({gravel:0xb59e80,asphalt:0x696762,panels:0xc3bdb1})[kind]);
   seams.visible=kind==='panels'
 }
 finish('panels');
 return {root,bridge,finish}
}
