import {areas,inspectionView} from './section-inspect.js';
import {buildHead} from './cutterhead-model.js';
import {train,breaks,bridgeExtra} from './cutterhead-train.js';
import {track,joint,landing,returnAt,atTime,faceDepth,firstContact,spoilMotion} from './section-path.js';
import {sandTexture} from './section-sand.js';
import {skyline} from './section-skyline.js';
import {cradle} from './section-cradle.js';
import {sectionBelts} from './section-belts.js';

import {sectionLining} from './section-lining.js';
import {roadTop} from './section-ev.js';
import {operation,portal,tail as shieldLength,ringWidth,ringOffset,inner,dock,pieces} from './section-cycle.js';

const pi=Math.PI;
// Full-width EV surface with tapered edges inside the circular lining.
// The launch apron supports the flat underside between the chamfers.
export function roadSection(T){
 const profile=[[-.394,roadTop],[.394,roadTop],[.394,-.791],[.19,-.863],[-.19,-.863],[-.394,-.791]];
 const shape=new T.Shape(profile.map(p=>new T.Vector2(...p)));
 return new T.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false})
   .translate(0,0,-.5).rotateY(pi/2)
}
export function createSection(T,renderer){
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-8,8,4,-4,.1,150);
 const vec=(...a)=>new T.Vector3(...a);
 const lit=(color,metalness=.18,roughness=.54)=>new T.MeshStandardMaterial({color,metalness,roughness});
 function mesh(geometry,material,x=0,y=0,z=0,parent=scene){
   const obj=new T.Mesh(geometry,material);
   obj.position.set(x,y,z);parent.add(obj);return obj
 }
 const box=new T.BoxGeometry();
 function block(mat,x,y,z,w,h,d,parent){
   const obj=mesh(box,mat,x,y,z,parent);obj.scale.set(w,h,d);return obj
 }
 const pose=new T.Object3D();
 function instances(g,m,n){
   const obj=new T.InstancedMesh(g,m,n);obj.frustumCulled=false;scene.add(obj);
   return (i,x,y,z,w,h,d,angle=0,c=null)=>{
     pose.position.set(x,y,z);pose.rotation.set(0,0,angle);pose.scale.set(w,h,d);pose.updateMatrix();
     obj.setMatrixAt(i,pose.matrix);if(c!==null)obj.setColorAt(i,new T.Color(c));
     return obj
   }
 }
 // A warm section face against a cooler, more distant surface.
 scene.background=new T.Color(0xa4d9e8);
 const sky=document.createElement('canvas');sky.width=4;sky.height=512;
 const ctx=sky.getContext('2d'),air=ctx.createLinearGradient(0,0,0,512);
 air.addColorStop(0,'#4681aa');air.addColorStop(.6,'#83c4de');air.addColorStop(1,'#f2eddb');
 ctx.fillStyle=air;ctx.fillRect(0,0,4,512);
 const texture=new T.CanvasTexture(sky);texture.colorSpace=T.SRGBColorSpace;
 mesh(new T.PlaneGeometry(200,13),new T.MeshBasicMaterial({map:texture}),landing/2,6,-15);
 const hills=skyline(T,landing);
 hills.traverse(o=>{if(o.isMesh){
   const original=o.material;
   o.material=original.clone();
   o.material.color.lerp(new T.Color(0xdce6db),.09)
 }});
 scene.add(hills);
 const soil=sandTexture(T);soil.repeat.x=144/12;
 const earth=new T.MeshBasicMaterial({map:soil,color:0xf3ede9});
 mesh(new T.PlaneGeometry(144,12),earth,landing/2,-6,-1.1);
 block(lit(0x6a7943,0),landing/2,.004,-7.45,144,.05,12.7);
 block(lit(0x6f543c,0),landing/2,-.023,-1.135,144,.048,.2);
 for(const x of [-11,landing+11]){
   block(lit(0x868c8b),x,-.055,0,22,.126,4.5);
   block(lit(0xb0b2ad),x,-.061,2.253,22,.092,.006);
   block(lit(0xe6a339),x,.01,1.49,22,.007,.052);
   block(lit(0x596775),x,.015,-1.28,22,.04,.05)
 }
 const scenery=scene.children.slice(),skyColor=scene.background,studio=new T.Color(0x1b343f);
 const steel=lit(0x536371,.39),iron=lit(0x27333c,.32);
 const start=cradle(T),end=cradle(T);
 start.position.x=-4;scene.add(start,end);
 for(const z of [-1.038,1.038]){
   block(steel,landing+7.4,.032,z,14.8,.049,.156);
   block(iron,landing+7.4,.035,z,14.8,.051,.068)
 }
 const receivingRails=scene.children.slice(scenery.length+2);
 // The train has a local +Z nose and an open +X side. Show the nose to
 // the right and keep the cut side towards the viewer.
 let head=buildHead(T,'rollerCross');
 const assembly=train(T,head,{articulated:true}),bodies=assembly.children.slice();
 const host=head.parent;
 const units=bodies.map(body=>{
   const pivot=new T.Group();
   body.position.set(0,0,0);body.scale.x=-1;body.rotation.y=pi/2;
   pivot.add(body);scene.add(pivot);return pivot
 });
 // Removable half of the front can. Seams and paint match the open shield.
 const cover=new T.Group();units[0].add(cover);
 for(const [from,to,col] of [[.155,.37,0xa1a8ab],[.37,.41,0x3f4a51],[.41,1.32,0xe3e7e5],[1.32,1.34,0x72808b],[1.34,2.18,0xe6eae7]]){
   const shell=new T.CylinderGeometry(.995,.995,to-from,64,1,true,-pi/2,pi);
   const surface=lit(col,.28);surface.side=T.DoubleSide;
   mesh(shell,surface,breaks[1]/2-(to+from)/2,0,0,cover).rotation.z=-pi/2
 }
 const badge=document.createElement('canvas');badge.width=800;badge.height=150;
 const b=badge.getContext('2d');b.font='bold 94px Arial';b.fillStyle='#163037';b.textAlign='center';b.fillText('SANDWORM',400,111);
 const stamp=new T.CanvasTexture(badge);stamp.colorSpace=T.SRGBColorSpace;
 mesh(new T.PlaneGeometry(1.6,.3),new T.MeshBasicMaterial({map:stamp,transparent:true}),-.18,0,1,cover);
 function pattern(key){
   const next=buildHead(T,key);
   next.position.copy(head.position);host.remove(head);host.add(next);
   const resources=new Set();
   head.traverse(o=>{if(o.isMesh){
     resources.add(o.geometry);resources.add(o.material);if(o.material.map)resources.add(o.material.map);o.dispose?.()
   }});
   resources.forEach(o=>o.dispose());head=next
 }
 const belts=sectionBelts(T,track);scene.add(belts.group);
 // Stationary concrete rings. Only their far half is present in section.
 // As the tail of the shield passes, expose one complete ring at a time.
 const erection=sectionLining(T);scene.add(erection.group);
 const count=Math.round((returnAt-portal*2)/ringWidth);
 const rings=[];
 function lining(radius,material,d,along=0){
   const arc=new T.CylinderGeometry(radius,radius,d,32,1,true,pi/2,pi).rotateZ(-pi/2);
   material.side=T.DoubleSide;
   const set=instances(arc,material,count);
   for(let i=0;i<count;i++){
     const u=portal+i*ringWidth+.5*ringWidth+along;
     const {x,y,angle}=track(u);
     const part=set(i,x,y,0,1,1,1,angle);
     if(i===0)rings.push(part)
   }
 }
 lining(1.018,lit(0x262524,0),ringWidth+.03);
 lining(inner+.008,lit(0x414f53,0),ringWidth+.009);
 lining(inner,lit(0x738083,.08),ringWidth-.011);
 // Segment divisions, alternating joints and casting pockets on the intrados.
 for(let j=0;j<3;j++){
   const seams=instances(box,iron,count),socket=instances(box,steel,count);
   for(let i=0;i<count;i++){
     const a=pi*[.125,.5,.875][j]+(i%2?.085:0);
     const {x,y,angle}=track(portal+(i+.5)*ringWidth);
     const detail=(batch,theta,w,h,d)=>{
       const dy=-(inner-.002)*Math.cos(theta);
       const o=batch(i,x-dy*Math.sin(angle),y+dy*Math.cos(angle),-inner*Math.sin(theta),w,h,d,angle);
       if(!i)rings.push(o)
     };
     detail(seams,a,ringWidth-.006,.009,.009);
     detail(socket,a+.12,.06,.027,.028)
   }
 }
 for(const h of [-.949,.949]){
   const set=instances(box,lit(0xbbbbb3,.06),count);
   for(let i=0;i<count;i++){
     const {x,y,angle}=track(portal+(i+.5)*ringWidth);
     const part=set(i,x-h*Math.sin(angle),y+h*Math.cos(angle),.002,ringWidth-.009,.115,.045,angle,i%3?0xf8f9f9:0xdfdfdd);
     if(!i)rings.push(part)
   }
 }
 // The two outer rails carry the TBM gantries. The EV drives on the
 // continuous slab between them. Both stay in place behind the shield.
 const ways=[],pitch=.18,first=-16,spans=Math.ceil((returnAt+15-first)/pitch);
 for(const z of [-.60,.60]){
   const top=-.57;
   for(const [h,height,depth,m] of [[top-.046,.058,.058,steel],[top-.009,.018,.083,lit(0xbccacf,.44)]]){
     const set=instances(box,m,spans);
     for(let i=0;i<spans;i++){
       const {x,y,angle}=track(first+(i+.5)*pitch);
       const part=set(i,x-h*Math.sin(angle),y+h*Math.cos(angle),z,pitch+.02,height,depth,angle);
       if(!i)ways.push({part,z})
     }
   }
 }
 const roadPitch=pitch/2,roadCount=Math.ceil((returnAt-first)/roadPitch);
 const placeSlab=instances(roadSection(T),lit(0xa6a49c,.01,.91),roadCount);
 let road;
 for(let i=0;i<roadCount;i++){
   const {x,y,angle}=track(first+(i+.5)*roadPitch);
   road=placeSlab(i,x,y,0,roadPitch+.004,1,1,angle)
 }
 road.name='Segment EV road';
 // Lay slab i to a given fraction of its length, measured from the portal end.
 let shortSlab=-1;
 function laySlab(i,part){
   const {x,y,angle}=track(first+(i+part/2)*roadPitch);
   placeSlab(i,x,y,0,roadPitch*part+(part===1?.004:0),1,1,angle);
   road.instanceMatrix.needsUpdate=true
 }
 const supports=instances(box,iron,Math.ceil(-first/(pitch*6)));
 let feet;
 for(let i=0;first+i*pitch<0;i+=6){
   // Move the one support immediately over the launch saddle into the clear bay.
   const u=first+(i+.5)*pitch;
   const {x,y,angle}=track(Math.abs(u+2.95)<.18?u+.27:u);
   const height=y-.863-.008,h=-.863-height/2;
   feet=supports(i/6,x-h*Math.sin(angle),y+h*Math.cos(angle),0,.106,height,.376,angle)
 }
 // Small grains at the active face, with a short ballistic fall near daylight.
 const placeGrain=instances(new T.IcosahedronGeometry(1,0),lit(0xf5e3c8,0),120);
 const grains=placeGrain(0,0,0,0,0,0,0,0);
 grains.name='Cutter face sand';
 const grit=Array.from({length:120},(_,i)=>{
   const k=Math.sin(i*193.73)*2718.5;
   return k-Math.floor(k)
 });
 // Feather the newly cut edge into the ground behind the rotating face.
 const shade=document.createElement('canvas');shade.width=shade.height=128;
 const sc=shade.getContext('2d'),halo=sc.createRadialGradient(64,64,10,64,64,64);
 halo.addColorStop(0,'#1c0e07e8');halo.addColorStop(.64,'#251008ca');halo.addColorStop(1,'#27110800');
 sc.fillStyle=halo;sc.fillRect(0,0,128,128);
 const shadow=new T.CanvasTexture(shade);shadow.colorSpace=T.SRGBColorSpace;
 const contact=mesh(new T.PlaneGeometry(3.86,3.05),new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false}));
 scenery.push(contact);
 const bedShadow=new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false,opacity:.67});
 for(const x of [-7.7,landing+6.8]){
   const shadowPlane=mesh(new T.PlaneGeometry(18,3.35),bedShadow,x,.087,0);
   shadowPlane.rotation.x=-pi/2;scenery.push(shadowPlane)
 }
 const light=new T.HemisphereLight(0xf2f7ff,0x918579,1.27);scene.add(light);
 const key=new T.DirectionalLight(0xfff1d6,2.22);key.position.set(5,8,4);scene.add(key);
 const fill=new T.DirectionalLight(0xd2ecff,1.04);fill.position.set(-5,1,4);scene.add(fill);
 const rim=new T.DirectionalLight(0xd9edff,1.9);rim.position.set(-1,5,-3);scene.add(rim);
 const workLights=[2.9,6.3,9.4,11.73].map(u=>{
   const lamp=new T.PointLight(0xffe3b2,.77,2.33,1.83);scene.add(lamp);return {u,lamp}
 });
 function location(s,h=0,z=0){
   const {x,y,angle}=track(s);
   return vec(x-h*Math.sin(angle),y+h*Math.cos(angle),z)
 }
 // Wire outlines identify a study volume only. They are excluded from
 // the physical model and from picking. No pressure threshold or ice model.
 const study=new T.Group();study.name='Ground freezing study';scene.add(study);
 const guide=new T.LineDashedMaterial({color:0x66e6ff,dashSize:.083,gapSize:.04});
 const trace=points=>{
   const line=new T.Line(new T.BufferGeometry().setFromPoints(points),guide);
   line.computeLineDistances();study.add(line)
 };
 const onArc=(x,a)=>vec(x,1.10*Math.sin(a),1.10*Math.cos(a));
 for(const x of [.26,.83,1.4])trace(Array.from({length:129},(_,i)=>onArc(x,i*pi/64)));
 for(let i=0;i<10;i++)trace([onArc(.26,i*pi/5),onArc(1.4,i*pi/5)]);
 const get=name=>erection.group.getObjectByName(name);
 const layers={
   drive:units.slice(0,2),gantries:units.slice(2),belts:[belts.group],
   rails:[...ways.map(v=>v.part),feet,road],cradles:[start,end,...receivingRails],
   lining:rings,hoist:['Overhead transfer frame','Hoist trolley','Receiving saddle'].map(get),
   rotor:[get('Rotary erector')],thrust:['Hydraulic thrust legs','Thrust sleeves','Thrust pistons','Thrust rings','Ram collars','Thrust shoes'].map(get)
 };
 const carrier=get('Delivery lane'),prior=get('Previous ring');
 const fasteners=['Ring locator pins','Locator tapers','Recessed ring bolts','Bolt heads'].map(get);
 let frame;
 function pick(x,y){
   const ray=new T.Raycaster(),objects=[];
   ray.setFromCamera({x,y},camera);
   scene.traverseVisible(o=>{
     if(!o.isMesh||o===grains||o.material.opacity<.3||o.count===0)return;
     // The matrix buffers have moved since the last pick.
     if(o.isInstancedMesh)o.computeBoundingSphere();
     objects.push(o)
   });
   return ray.intersectObjects(objects,false).find(hit=>frame.planes.every(p=>p.distanceToPoint(hit.point)>=0))?.point
 }
 function draw(t,view,aspect){
   const {s,stage}=atTime(t),op=operation(t);
   for(const [i,unit] of units.entries()){
     const pos=joint(s,breaks[i],breaks[i+1]);
     unit.position.set(pos.x,pos.y,0);unit.rotation.z=pos.angle
   }
   const cut=Math.min(71,Math.max(0,s-3));
   head.rotation.z=-cut*.52;
   cover.visible=!view.open;
   end.position.x=landing+Math.max(0,s-returnAt-3.2);
   const completed=op?op.ring-1:Math.max(0,Math.min(count,Math.floor((s-shieldLength-portal)/ringWidth+1e-7)));
   const tool=erection.update(s,op,completed,view.push);
   rings.forEach(o=>o.count=completed-Number(!!op));
   const built=Math.max(0,Math.min(spans,Math.floor((s-shieldLength-.55-first)/pitch)));
   ways.forEach(({part,z})=>{
     part.count=built;part.visible=!(view.clip?.joint&&z>0)
   });
   // Continue the road under the full saddle foot, stopping short of
   // the ring being built. The last slab is cast to length.
   const roadEnd=s-ringOffset-ringWidth/2-.04;
   const slabs=Math.max(0,Math.min(roadCount,(roadEnd-first)/roadPitch)),whole=Math.floor(slabs);
   if(shortSlab>=0&&shortSlab!==whole)laySlab(shortSlab,1);
   shortSlab=slabs-whole>.01?whole:-1;
   if(shortSlab>=0)laySlab(whole,slabs-whole);
   road.count=whole+Number(shortSlab>=0);
   feet.count=Math.min(feet.instanceMatrix.count,Math.ceil(road.count/12));
   const belt=spoilMotion(t,s);
   belts.update(s,belt.seconds,belt);
   workLights.forEach(({lamp,u})=>lamp.position.copy(location(s-u,.39,.69)));
   const face=track(s),depth=faceDepth(s),cutting=depth>0&&(!op||op.inbound);
   contact.position.copy(location(s-.76,0,-.13));contact.rotation.z=face.angle;
   contact.material.opacity=Math.max(0,Math.min(1,(-face.y-.5)*.93));
   grains.count=0;
   for(let i=0;cutting&&i<grit.length;i++){
     const a=grit[i],q=grit[(i+77)%grit.length],age=(t*1.65+q)%1;
     // Only the submerged part of the circular face can release sand.
     const z=.1+q*.54,source=(2*a-1)*Math.sqrt(1-z*z);
     if(source>depth-1||age>(t-firstContact)*1.65)continue;
     const h=source+.45*age-1.39*age*age;
     if(h<=-1.03)continue;
     const pos=location(s+.24+.67*age*q,h,z),r=.01+(1-age)*q*.049;
     placeGrain(grains.count++,pos.x,pos.y,pos.z,r,1.5*r,r,t*4+i,i%3?0xc4905c:0x815c45)
   }
   grains.instanceMatrix.needsUpdate=true;
   if(grains.instanceColor)grains.instanceColor.needsUpdate=true;
   // Orthographic framing keeps each module the same apparent size on a slope.
   const detail=view.focus==='shield',rear=view.focus==='belt';
   const approaching=Math.exp(-(((s-72.4)/4.35)**2));
   const centre=location(s-(detail?2.05:rear?11.63+bridgeExtra:6.14+bridgeExtra/2));
   const tail=track(s-breaks.at(-1)),slope=Math.abs(face.y-tail.y);
   let width=Math.max(15.8,aspect*(4.32+.81*slope));
   if(detail||rear){
     const gradient=Math.abs(Math.sin(track(s-(detail?2.05:11.63+bridgeExtra)).angle));
     width=Math.max(detail?7.4:8.25,(3.97+2.3*gradient)*aspect);
     centre.y+=.07
   }else{
     // Allow for both the curve of the train and the receiving bed ahead.
     centre.x+=2.43*approaching;
     centre.y=(face.y+tail.y)/2+.14+.22*approaching;
     width=Math.max(width,15.3+7.9*approaching)
   }
   if(view.focus==='ev'&&op){
     centre.copy(location(op.u,-.23));
     width=Math.max(3.94,aspect*2.28)
   }
   if(view.focus==='lining'){
     centre.copy(location(s-ringOffset-.39,-.035));
     width=Math.max(3.65,aspect*2.75)
   }
   if(view.clip){
     const {offset,h}=view.clip;
     centre.copy(location(offset==='ev'?op.u:s-offset,h));
     width=view.clip.width/view.zoom
   }
   const explore=view.inspect;
   // Visibility and section planes affect the rendering only. Restore every
   // layer on exit so neither the timeline nor the camera wall is modified.
   for(const object of scenery)object.visible=!explore;
   scene.background=explore?studio:skyColor;
   for(const [key,nodes] of Object.entries(layers)){
     if(key==='rails'&&!explore){feet.visible=road.visible=true;continue}
     for(const n of nodes)n.visible=!explore?.hidden.has(key)
   }
   if(explore?.hidden.has('ev'))carrier.visible=false;
   if(explore?.hidden.has('lining'))prior.visible=false;
   for(const fastener of fasteners)fastener.visible=!explore?.hidden.has('panels')&&!explore?.hidden.has('lining');
   if(explore?.hidden.has('panels')&&op){
     for(let i=0;i<op.placed;i++)get(pieces[i].name).visible=false
   }
   study.visible=explore?.area==='freeze';
   if(study.visible){study.position.set(face.x,face.y,0);study.rotation.z=face.angle}
   if(explore){
     const [,offset,h,w]=areas[explore.area];
     if(explore.area==='train')width=Math.max(width,w);
     else{
       const u=offset===null?(op?.u??s-dock):s-offset;
       centre.copy(location(u,h));
       const height={joint:1.29,power:1.91,hydraulics:2.05,hoist:2.1,ev:2.28}[explore.area]??2.77;
       width=Math.max(w,aspect*height)
     }
     frame={...inspectionView(T,camera,centre,width,explore,aspect),camera}
   }else{
     const height=width/aspect;
     camera.left=-width/2;camera.right=width/2;camera.top=height/2;camera.bottom=-height/2;
     const yaw=view.yaw*pi/180;
     camera.position.copy(centre).add(vec(48*Math.sin(yaw),3.35,48*Math.cos(yaw)));
     camera.lookAt(centre);camera.updateProjectionMatrix();
     frame={camera,planes:[],width,target:centre}
   }
   const originalPlanes=renderer.clippingPlanes;
   renderer.clippingPlanes=frame.planes;
   try{renderer.render(scene,camera)}finally{renderer.clippingPlanes=originalPlanes}
   return {stage,s,op,tool,completed,project:(offset,h=0,z=0)=>{
     // A moving callout uses the same piston instance as the two stroke meters.
     const instance=typeof offset==='string'?get(offset):null;
     const point=instance?new T.Vector3().fromArray(instance.instanceMatrix.array,h*16+12)
       .applyMatrix4(instance.matrixWorld):location(s-offset,h,z);
     point.clipped=frame.planes.some(p=>p.distanceToPoint(point)<0);
     return point.project(camera)
   }}
 }
 return {draw,pattern,frame:()=>frame,pick}
}
