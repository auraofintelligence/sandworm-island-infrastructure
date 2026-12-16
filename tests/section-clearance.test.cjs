const test=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {createEV,roadTop}=require('../public/section-ev.js');
const {roadSection}=require('../public/section-scene.js');
const {pieces,inner,ringWidth,ringOffset,dock,operation,pickup,start,finish}=require('../public/section-cycle.js');
const {track,atTime,joint}=require('../public/section-path.js');
const {createHoist}=require('../public/section-hoist.js');
const {train,breaks}=require('../public/cutterhead-train.js');
const {buildHead}=require('../public/cutterhead-model.js');
const lane=new T.Box3(new T.Vector3(-.57,-.785,-breaks.at(-1)),new T.Vector3(.57,.04,.95-dock));

// Bound each rendered part separately. A batch can span both rails while
// leaving the central lane empty, and a crossbar can span it with no vertex
// inside the lane. Use the real transformed vertices for both cases.
function bounds(group,origin=new T.Vector3(),clear=null){
 const parts=[],matrix=new T.Matrix4(),v=new T.Vector3();
 group.updateWorldMatrix(true,true);
 group.traverse(mesh=>{
   if(!mesh.isMesh)return;
   const vertices=mesh.geometry.attributes.position;
   const count=mesh.isInstancedMesh?mesh.count:1;
   for(let i=0;i<count;i++){
     if(mesh.isInstancedMesh)mesh.getMatrixAt(i,matrix);
     else matrix.identity();
     matrix.premultiply(mesh.matrixWorld);
     const box=new T.Box3();
     for(let j=0;j<vertices.count;j++){
       v.fromBufferAttribute(vertices,j).applyMatrix4(matrix).sub(origin);
       box.expandByPoint(v)
     }
     // The screw slopes down ahead of the dock. Its whole bounding box
     // overlaps the lane, so check the actual triangles behind the nose.
     if(clear&&box.intersectsBox(clear)){
       const index=mesh.geometry.index;
       const vertex=j=>new T.Vector3().fromBufferAttribute(vertices,index?index.getX(j):j)
         .applyMatrix4(matrix).sub(origin);
       for(let j=0;j<(index?.count??vertices.count);j+=3){
         const triangle=new T.Triangle(vertex(j),vertex(j+1),vertex(j+2));
         assert.ok(!clear.intersectsTriangle(triangle),group.name+' crosses the loaded EV corridor')
       }
     }
     parts.push(box)
   }
 });
 return parts
}

// The vehicle travels along X, the unposed train along Z. Check the lowest
// points against the running surface and pair the axles across the bore.
function checkContacts(parts,top,offset,along,across){
 const tolerance=1e-6,tracks=[[],[]];
 for(const box of parts){
   const gap=box.min.y-top;
   assert.ok(gap>=-tolerance,'Part extends below the running surface');
   if(gap>tolerance)continue;
   const centre=box.getCenter(new T.Vector3());
   assert.ok(Math.abs(Math.abs(centre[across])-offset)<tolerance,'Wheel offset from vehicle centre');
   tracks[centre[across]>0?1:0].push(centre[along])
 }
 for(const track of tracks){
   track.sort((a,b)=>a-b);
   assert.equal(track.length,4);
   for(let i=1;i<track.length;i++)assert.ok(track[i]-track[i-1]>tolerance,'Distinct axles')
 }
 for(let i=0;i<4;i++)assert.ok(Math.abs(tracks[0][i]-tracks[1][i])<tolerance,'Aligned axle pair')
}

test('Both EVs stay on eight tyre contacts on the straight sections',()=>{
 for(const id of [1,2]){
   const {group,roll}=createEV(T,id);
   for(const distance of [-1.2,10,38]){
     roll(distance);
     const parts=bounds(group);
     checkContacts(parts,-.784,.32,'x','z');
     for(const {min,max} of parts){
       assert.ok(min.z>lane.min.x&&max.z<lane.max.x,'EV fits between gantry legs');
       assert.ok(max.y<lane.max.y,'EV fits below the upper deck')
     }
   }
 }
});

// Project a world point onto the alignment independently of the axle solve.
// Return its signed height above the bore axis along the local normal.
function height(u,x,y){
 let i=0;
 while(i++<8){
   const p=track(u),dx=x-p.x,dy=y-p.y;
   const tx=Math.cos(p.angle),ty=Math.sin(p.angle);
   const correction=dx*tx+dy*ty;
   if(Math.abs(correction)<1e-8)return dy*tx-dx*ty;
   u+=correction
 }
 assert.fail('Unresolved track projection')
}

test('The road spans the full tyre width and clears the circular lining',()=>{
 const section=roadSection(T),vertices=section.attributes.position;
 const box=new T.Box3().setFromBufferAttribute(vertices);
 assert.ok(Math.abs(box.max.y-roadTop)<1e-6);
 const {group}=createEV(T,1);
 for(const wheel of bounds(group.getObjectByName('Tyres'))){
   assert.ok(wheel.min.z>box.min.z&&wheel.max.z<box.max.z)
 }
 for(let i=0;i<vertices.count;i++){
   assert.ok(Math.hypot(vertices.getY(i),vertices.getZ(i))<inner-.004)
 }
 const hits=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
 const slab=new T.Mesh(section,new T.MeshBasicMaterial());
 for(const z of [-.37,-.32,0,.32,.37]){
   hits.ray.origin.z=z;
   assert.ok(Math.abs(hits.intersectObject(slab)[0].point.y-roadTop)<1e-6)
 }
});

test('Cambered axles stay tangent through both vertical curves, grade breaks and reverse travel',()=>{
 const {group,roll}=createEV(T,1),tyres=group.getObjectByName('Tyres');
 assert.equal(tyres.count,8);
 const m=new T.Matrix4(),positions=[];
 const vertices=tyres.geometry.attributes.position,contact=new T.Vector3();
 const up=new T.Vector3(),camber=4*Math.PI/180;
 for(let i=0;i<=270;i++)positions.push(i/10);
 for(const u of [...positions,...positions.reverse()]){
   const p=track(u),tx=Math.cos(p.angle),ty=Math.sin(p.angle);
   roll(u);
   for(let i=0;i<tyres.count;i++){
     tyres.getMatrixAt(i,m);
     const z=m.elements[14];
     assert.ok(Math.abs(Math.abs(z)-.32)<1e-6);
     up.set(0,1,0).transformDirection(m);
     assert.ok(Math.abs(up.z+Math.sign(z)*Math.sin(camber))<1e-6,'Tyre leans inward');
     let gap=Infinity;
     // The contact is the lower tread shoulder, not the centre of the tyre.
     for(let j=0;j<vertices.count;j++){
       contact.fromBufferAttribute(vertices,j).applyMatrix4(m);
       const {x,y}=contact;
       assert.ok(y<-.620,'Tyre stays below its mudguard');
       gap=Math.min(gap,height(u+x,p.x+x*tx-y*ty,p.y+y*tx+x*ty)-roadTop)
     }
     assert.ok(Math.abs(gap)<1e-6,`Tyre ${i} road gap ${gap} at ${u}`)
   }
 }
});

test('Loaded and empty trips clear the lining, outer rails and gantry entrance through to the dock',()=>{
 const {group,roll}=createEV(T,1);
 const samples=[0,3.5,6.75,7,7.3,12,17.7,18,18.3,21,24.7,25,25.3,31];
 for(const u of samples){
   const p=track(u),tx=Math.cos(p.angle),ty=Math.sin(p.angle);
   roll(u);
   for(const {min,max} of bounds(group)){
     const width=Math.max(Math.abs(min.z),Math.abs(max.z));
     assert.ok(width<.60-.083/2,'Body clears the gantry rails');
     for(const x of [min.x,max.x]){
       const h=height(u+x,p.x+x*tx-min.y*ty,p.y+min.y*tx+x*ty);
       assert.ok(Math.hypot(h,width)<inner-.004,'Body clears the lining on curves')
     }
   }
 }
 const nose=Math.max(...bounds(group).map(part=>part.max.x));
 for(const {r,half} of pieces){
   const width=Math.sin(half);
   // Conservative allowance for the rigid deck crossing a vertical curve.
   assert.ok(Math.hypot(r+.02,width)<inner);
   assert.ok(width<.60-.083/2,'Widest load clears both outer rails')
 }
 for(let time=start;time<finish;time+=.125){
   const {u}=operation(time),{s}=atTime(time);
   // All three gantries and the screw bridge lie on the straight when
   // either EV enters. The fixed clear corridor starts behind the screw.
   assert.equal(track(s-breaks.at(-1)).angle,0);
   assert.equal(track(s).angle,0);
   assert.ok(u+nose-s<=lane.max.z,'EV nose stays behind the screw');
   if(u+nose>=s-breaks.at(-1))assert.equal(track(u-nose).angle,0)
 }
});

test('Two stacks of three curved sectors fit the full delivery envelope at the dock',()=>{
 const stacks=new Map();
 for(const {x,r,half} of pieces){
   if(!stacks.has(x))stacks.set(x,new Set());
   stacks.get(x).add(r);
   // The widest points are on the outer arc. The uppermost corners
   // are on the inner arc, higher than the centre of that same piece.
   const width=Math.sin(half),top=1-r-inner*Math.cos(half);
   const box=new T.Box3(new T.Vector3(-width,-r,x-dock-ringWidth/2),
     new T.Vector3(width,top,x-dock+ringWidth/2));
   assert.ok(lane.containsBox(box),'Entire sector fits, including the front edge and raised corners')
 }
 assert.equal(pieces.length,6);
 assert.deepEqual([...stacks.values()].map(levels=>levels.size),[3,3])
});

test('The five pressure pickups stay on the bulkhead and behind every rotating head',()=>{
 const head=buildHead(T,'rollerCross'),frame=train(T,head,{articulated:true});
 const sensors=frame.getObjectByName('Fixed pressure sensors');
 assert.ok(sensors&&sensors.parent===head.parent,'Fixed wall mounting independent of the rotor');
 const origin=head.getWorldPosition(new T.Vector3());
 const parts=bounds(sensors,origin);
 const front=Math.max(...parts.map(box=>box.max.z));
 const back=Math.min(...parts.map(box=>box.min.z));
 assert.ok(Math.abs(back+.389)<1e-6,'Mounting flanges meet the chamber wall');
 // Rotation about local Z preserves every part's axial extent. The full
 // sweep clears the sensors if the rear of the head is ahead of them.
 for(const pattern of ['rollerCross','cross','radial','disc','hybrid','compact','slots','clusters','spokes']){
   const rotor=pattern==='rollerCross'?head:buildHead(T,pattern);
   const rear=new T.Box3().setFromObject(rotor).min.z-rotor.position.z;
   assert.ok(rear>front,pattern+' clears the fixed pressure pickups')
 }
 // Look through the cutaway at the inspection angle. Each ray should hit
 // a different cyan centre before hitting the spokes, ribs or drive plate.
 head.rotation.z=1.07;
 frame.updateMatrixWorld(true);
 const yaw=Math.PI/12,view=new T.Vector3(Math.cos(yaw),3.35/48,Math.sin(yaw)).normalize();
 const seen=new Set();
 for(let i=-2;i<=2;i++){
   const a=i*Math.PI/6;
   const eye=origin.clone().add(new T.Vector3(.922*Math.cos(a),.922*Math.sin(a),-.318))
     .addScaledVector(view,4);
   const ray=new T.Raycaster(eye,view.clone().negate());
   const hit=ray.intersectObject(frame,true)[0];
   assert.ok(hit&&hit.object.parent===sensors&&Math.abs(hit.distance-4)<1e-5,'Visible sensor '+i);
   seen.add(hit.instanceId)
 }
 assert.equal(seen.size,5)
});

test('The screw bridge and all three rolling gantries leave the loaded EV corridor clear',()=>{
 const head=buildHead(T,'rollerCross');
 const machine=train(T,head,{articulated:true});
 const origin=head.getWorldPosition(new T.Vector3());
 const [,bridge,...gantries]=machine.children;
 assert.equal(gantries.length,3);
 for(const module of [bridge,...gantries]){
   const parts=bounds(module,origin,lane);
   assert.ok(parts.length>0,module.name);
   if(module===bridge)continue;
   for(const {min,max} of parts){
     if(max.x<=lane.min.x||min.x>=lane.max.x)continue;
     assert.ok(min.y>=lane.max.y&&max.y<=.442,module.name+' exceeds its overhead space')
   }
   checkContacts(parts,-.57,.60,'z','x')
 }
});

test('The first gantry stays behind the entire hoist on straight and curved track',()=>{
 const head=buildHead(T,'rollerCross'),machine=train(T,head,{articulated:true});
 const gantry=machine.children[2],parts=bounds(gantry,head.getWorldPosition(new T.Vector3()));
 // A gap between part envelopes catches a detached cabinet, mount or
 // cable left at its old station after the front platform was shortened.
 const floor=parts.find(p=>p.max.x-p.min.x>1&&p.min.y<.06);
 assert.ok(floor);
 const attached=new Set([floor]);
 for(const part of attached){
   const near=part.clone().expandByScalar(1e-5);
   for(const other of parts)if(near.intersectsBox(other))attached.add(other)
 }
 assert.equal(attached.size,parts.length,'No isolated equipment on the first gantry');
 const ring=new T.Group(),move=createHoist(T,ring);
 let back=Infinity;
 for(const i of [0,3]){
   for(const phase of [0,.09,.18,.28,.34,.435]){
     move(pickup(i,phase).hoist);
     for(const part of bounds(ring))back=Math.min(back,part.min.x)
   }
 }
 assert.ok(Number.isFinite(back));
 const middle=(breaks[2]+breaks[3])/2;
 // Project the front corners of every gantry part onto the hoist axis.
 // The transfer rails use the ring tangent, the gantry uses its own chord.
 for(let s=-.8;s<=90;s+=.05){
   const a=joint(s,breaks[2],breaks[3]),b=track(s-ringOffset);
   const centre=(a.x-b.x)*Math.cos(b.angle)+(a.y-b.y)*Math.sin(b.angle);
   const c=Math.cos(a.angle-b.angle),h=Math.sin(a.angle-b.angle);
   let front=-Infinity;
   for(const {min,max} of parts){
     front=Math.max(front,centre+c*(max.z+middle)-h*(h<0?max.y:min.y))
   }
   assert.ok(front<back,`Gantry reaches the hoist by ${front-back} at ${s}`)
 }
});
