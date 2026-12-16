const test=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {createErector}=require('../public/mallon-erector.js');
const {linerOrder,design}=require('../public/mallon-production.js');

test('Camera 03 sees the alignment cross, socket and pin at the manual pickup cue',()=>{
 for(const width of [.9144,1.524,2]){
   const d=linerOrder({metres:1962},width);
   const {cameras,scene,update}=createErector(T,d,design(d));
   const {eye,target,fov}=cameras[0];
   const camera=new T.PerspectiveCamera(fov,16/9,.012,250);
   camera.position.set(...eye);camera.lookAt(...target);camera.updateMatrixWorld();
   const pin=scene.getObjectByName('Threaded pickup pin');
   const socket=scene.getObjectByName('Pickup socket');
   const cross=scene.getObjectByName('Laser alignment cross');
   update(12.05);scene.updateMatrixWorld(true);
   assert.ok(cross.visible&&cross.material.opacity===1);
   const check=(parent,offset,expected)=>{
     const point=parent.localToWorld(new T.Vector3(...offset));
     assert.ok(point.clone().project(camera).toArray().every(n=>Math.abs(n)<1));
     const ray=new T.Raycaster(camera.position,point.sub(camera.position).normalize());
     const first=ray.intersectObjects(scene.children,true)[0].object;
     assert.ok(first===expected||first.parent===expected,expected.name+' is obstructed')
   };
   check(pin,[0,.031,0],pin);
   check(socket,[0,0,0],socket);
   for(const s of [-1,1]){
     check(socket,[s*.1,.006,0],cross);
     check(socket,[0,.0036,s*.14],cross)
   }
 }
});

test('Camera 04 shows fixed frame targets on the left and right while the arm travels',()=>{
 const d=linerOrder({metres:1962},1.524);
 const {cameras,scene,update}=createErector(T,d,design(d));
 const {eye,target,fov}=cameras[1];
 const camera=new T.PerspectiveCamera(fov,16/9,.012,250);
 camera.position.set(...eye);camera.lookAt(...target);camera.updateMatrixWorld();
 const plates=scene.getObjectsByProperty('name','Receiving frame target');
 assert.equal(plates.length,3);
 const poses=[];
 for(const time of [15.05,16.25,17.75]){
   update(time);scene.updateMatrixWorld(true);
   let right=0;
   for(const [i,plate] of plates.entries()){
     if(!poses[i])poses[i]=plate.matrixWorld.toArray();
     assert.deepEqual(plate.matrixWorld.toArray(),poses[i]);
     const centre=plate.getWorldPosition(new T.Vector3());
     if(centre.clone().project(camera).x>0)right++;
     for(const [x,y] of [[0,0],[-.1,-.1],[.1,-.1],[-.1,.1],[.1,.1]]){
       const point=plate.localToWorld(new T.Vector3(x,y,0));
       assert.ok(point.clone().project(camera).toArray().every(n=>Math.abs(n)<1));
       const ray=new T.Raycaster(camera.position,point.sub(camera.position).normalize());
       assert.ok(ray.intersectObjects(scene.children,true)[0].object===plate)
     }
   }
   assert.equal(right,2)
 }
});

test('The threaded pickup seats before lift, stays aligned in transfer and replays on seek',()=>{
 const d=linerOrder({metres:1962},1.524);
 const {scene,update}=createErector(T,d,design(d));
 const pin=scene.getObjectByName('Threaded pickup pin');
 const socket=scene.getObjectByName('Pickup socket');
 const cross=scene.getObjectByName('Laser alignment cross');
 const sample=t=>{
   update(t);scene.updateMatrixWorld(true);
   return [pin.matrixWorld.toArray(),socket.matrixWorld.toArray(),cross.visible,cross.material.opacity]
 };
 const first=sample(12.05);
 const position=o=>o.getWorldPosition(new T.Vector3());
 const start=position(socket);
 sample(13.4);
 assert.equal(cross.visible,false);
 assert.ok(pin.rotation.y>0&&position(socket).distanceTo(start)<1e-9);
 for(const t of [13.7,14.6,15.05,18.05,20.56]){
   sample(t);
   assert.ok(position(pin).distanceTo(position(socket))<1e-8);
   assert.equal(cross.visible,false)
 }
 const installed=position(socket);
 sample(22.5);
 assert.ok(position(socket).distanceTo(installed)<1e-8);
 assert.ok(position(pin).distanceTo(installed)>1);
 assert.equal(pin.rotation.y,0);
 assert.deepEqual(sample(12.05),first)
});

test('Camera 05 sees the shield attachment and both slide roots throughout the replay, including 59 s',()=>{
 for(const width of [.9144,1.524,2]){
   const d=linerOrder({metres:1962},width);
   const {scene,update,cameras}=createErector(T,d,design(d));
   const {eye,target,fov}=cameras[2],camera=new T.PerspectiveCamera(fov,16/9,.012,250);
   camera.position.set(...eye);camera.lookAt(...target);camera.updateMatrixWorld();
   const get=name=>scene.getObjectByName(name);
   const yoke=get('Erector yoke'),bearing=get('Rotating bearing');
   function visible(part,point){
     if(!point.clone().project(camera).toArray().every(n=>Math.abs(n)<1))return false;
     const ray=new T.Raycaster(camera.position,point.clone().sub(camera.position).normalize());
     const hit=ray.intersectObject(scene,true).find(({object})=>object.visible);
     return hit&&part.getObjectById(hit.object.id)
   }
   for(const time of [...Array.from({length:24},(_,i)=>i/2),8.68,59]){
     update(time);scene.updateMatrixWorld(true);
     const check=(name,...local)=>{
       const part=get(name);
       assert.ok(visible(part,part.localToWorld(new T.Vector3(...local))),name+' hidden at '+time+' s')
     };
     // Different portions of each race are exposed as the yoke rotates.
     for(const [part,r] of [[bearing,1.226],[get('Shield bearing flange'),1.49]]){
       const seen=[0,1,2,3].some(i=>{
         const a=i*Math.PI/2;
         return visible(part,yoke.localToWorld(new T.Vector3(r*Math.cos(a),r*Math.sin(a),bearing.position.z)))
       });
       assert.ok(seen,part.name+' hidden at '+time+' s')
     }
     check('Erector yoke',.402,1.355,bearing.position.z+.188);
     check('Radial carriage',0,0,bearing.position.z+.315);
     check('Left slide 1',0,0,.14);
     check('Right slide 1',0,0,.14);
     if((time>=5&&time<=11)||time===59)check('Pickup shoe',0,.28,.03);
     if(time>=8.68)check('Moving lining sector',-.5,-1.8,.01)
   }
 }
});

test('The slide tubes retain their lengths and overlap from the carriage to the shoe',()=>{
 const V=T.Vector3;
 for(const width of [.9144,1.524,2]){
   const d=linerOrder({metres:1962},width),{scene,update}=createErector(T,d,design(d));
   const carriage=scene.getObjectByName('Radial carriage'),shoe=scene.getObjectByName('Pickup shoe');
   const lengths=new Map();
   for(const time of [0,1.68,3.31,4.52,5.48,6.71,8.68,9.48,59,11.96]){
     update(time);scene.updateMatrixWorld(true);
     for(const side of ['Left','Right']){
       let previous;
       for(let i=1;i<=6;i++){
         const part=scene.getObjectByName(side+' slide '+i);
         const box=new T.Box3().setFromObject(part),length=box.max.z-box.min.z;
         if(!lengths.has(part))lengths.set(part,length);
         assert.ok(Math.abs(length-lengths.get(part))<1e-6,'Fixed tube length');
         if(previous){
           assert.ok(box.max.z>previous.max.z&&box.min.z<previous.max.z,'Nested overlap');
           assert.ok(box.max.x-box.min.x<previous.max.x-previous.min.x,'Narrower tube')
         }
         // A ray from inside the hollow stage must meet a plate at the
         // exact end of the slide, even while the radial carriage turns.
         if(i===1||i===6){
           const centre=box.getCenter(new V()),sign=i===1?-1:1;
           const ray=new T.Raycaster(centre,new V(0,0,sign));
           const end=i===1?carriage:shoe;
           const hit=ray.intersectObjects(end.children,false)[0];
           assert.ok(hit&&Math.abs(hit.distance-length/2)<1e-5,'Slide contacts '+end.name)
         }
         previous=box
       }
     }
   }
 }
});

test('The thrust pads advance into contact with the end of the seated concrete sector',()=>{
 for(const width of [.9144,1.524,2]){
   const d=linerOrder({metres:1962},width),{scene,update}=createErector(T,d,design(d));
   const pads=scene.getObjectByName('Seating thrust pads'),sector=scene.getObjectByName('Moving lining sector');
   const state=time=>{
     update(time);scene.updateMatrixWorld(true);
     return new T.Box3().setFromObject(pads).max.z
   };
   const retracted=state(7.55),seated=state(8.68);
   assert.ok(seated>retracted);
   assert.equal(state(59),seated);
   const matrix=new T.Matrix4(),forward=new T.Vector3(0,0,1);
   let contacts=0;
   for(const batch of pads.children){
     if(batch.geometry.type!=='BoxGeometry')continue;
     for(let i=0;i<batch.count;i++){
       batch.getMatrixAt(i,matrix);
       const face=new T.Vector3(0,0,.5).applyMatrix4(matrix).applyMatrix4(batch.matrixWorld);
       if(Math.abs(face.z-seated)>1e-6)continue;
       const ray=new T.Raycaster(face.clone().addScaledVector(forward,-.05),forward);
       const hit=ray.intersectObject(sector,false)[0];
       assert.ok(hit&&hit.point.distanceTo(face)<1e-6,'Pad flush against the concrete');
       contacts++
     }
   }
   assert.ok(contacts>=2)
 }
});

// Test the actual triangle surfaces. A complete ring's bounding box includes
// the camera even when every part of its concrete is well outside the lens.
function geometryParts(root){
 const list=[];
 root.traverse(mesh=>{
   if(!mesh.isMesh)return;
   const g=mesh.geometry;
   if(!g.boundingBox)g.computeBoundingBox();
   for(let j=0;j<(mesh.isInstancedMesh?mesh.count:1);j++){
     const local=new T.Matrix4();
     if(mesh.isInstancedMesh)mesh.getMatrixAt(j,local);
     list.push({mesh,local,world:new T.Matrix4(),bounds:new T.Box3()})
   }
 });
 return list
}

test('Camera 03–05 lens clearance holds through pickup, rotation, seating and return',()=>{
 const tri=new T.Triangle(),near=new T.Vector3(),matrix=new T.Matrix4();
 for(const width of [.9144,1.524,2]){
   const d=linerOrder({metres:1962},width);
   const {scene,cameras,update}=createErector(T,d,design(d));
   const eyes=cameras.map(c=>new T.Vector3(...c.eye)),parts=geometryParts(scene);
   for(let tick=0;tick<240;tick++){
     const time=tick/20;
     update(time);scene.updateMatrixWorld(true);
     for(const {mesh,local,world,bounds} of parts){
       matrix.multiplyMatrices(mesh.matrixWorld,local);
       if(tick&&world.equals(matrix))continue;
       world.copy(matrix);
       const {attributes:{position},index,boundingBox}=mesh.geometry;
       bounds.copy(boundingBox).applyMatrix4(world);
       for(const [i,eye] of eyes.entries()){
         if(bounds.distanceToPoint(eye)>.05)continue;
         for(let j=0;j<(index?.count??position.count);j+=3){
           tri.a.fromBufferAttribute(position,index?index.getX(j):j).applyMatrix4(world);
           tri.b.fromBufferAttribute(position,index?index.getX(j+1):j+1).applyMatrix4(world);
           tri.c.fromBufferAttribute(position,index?index.getX(j+2):j+2).applyMatrix4(world);
           tri.closestPointToPoint(eye,near);
           assert.ok(eye.distanceTo(near)>.05,cameras[i].name+' obstruction at '+time+' s')
         }
       }
     }
   }
 }
});

test('The grip pads, shoe frame, rails, services and adjacent lining stay out of the moving sector',()=>{
 const v=new T.Vector3(),inverse=new T.Matrix4(),localToPanel=new T.Matrix4();
 for(const width of [.9144,1.524,2]){
   const d=linerOrder({metres:1962},width),p=design(d);
   const {scene,update}=createErector(T,d,p);
   const panel=scene.getObjectByName('Moving lining sector'),shoe=scene.getObjectByName('Pickup shoe');
   const r=-scene.getObjectByName('Pickup socket').position.y,R=r*d.outer/d.inner;
   const half=Math.max(...p.parts.map(part=>part.half)),depth=r*p.width/d.inner;
   // The pins enter cast sockets intentionally. Check the actual contact
   // surfaces and their supporting members separately from those pins.
   const fixtures=[
     ...geometryParts(scene.getObjectByName('Fixed shield')),
     ...geometryParts(shoe).filter(({mesh})=>mesh.name==='Curved grip pad'||mesh.geometry.type==='BoxGeometry'),
     ...scene.children.filter(o=>o.isMesh&&o!==panel).flatMap(geometryParts)
   ];
   const sector=new T.Box3();
   if(!panel.geometry.boundingBox)panel.geometry.computeBoundingBox();
   for(let tick=0;tick<120;tick++){
     const time=tick/10;
     update(time);scene.updateMatrixWorld(true);
     inverse.copy(panel.matrixWorld).invert();
     sector.copy(panel.geometry.boundingBox).applyMatrix4(panel.matrixWorld);
     for(const {mesh,local,world,bounds} of fixtures){
       world.multiplyMatrices(mesh.matrixWorld,local);
       bounds.copy(mesh.geometry.boundingBox).applyMatrix4(world);
       if(!bounds.intersectsBox(sector))continue;
       localToPanel.multiplyMatrices(inverse,world);
       const pos=mesh.geometry.attributes.position;
       for(let i=0;i<pos.count;i++){
         v.fromBufferAttribute(pos,i).applyMatrix4(localToPanel);
         // Permit flush pad contact on the end face, including float32 rounding.
         if(Math.abs(v.z)>=depth-.004-1e-6||Math.abs(Math.atan2(v.x,-v.y))>=half-.004/r)continue;
         const radius=Math.hypot(v.x,v.y);
         if(radius>r+.0001&&radius<R-.0001)
           assert.fail((mesh.name||mesh.parent.name||'Lining')+' enters the moving sector at '+time+' s')
       }
     }
   }
 }
});
