const test=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {beats,duration,shotAt,sequence,reuseView}=require('../public/mallon-story.js');
const {createTunnel}=require('../public/mallon-tunnel.js');
const {createErector}=require('../public/mallon-erector.js');
const {createDock}=require('../public/mallon-dock.js');
const {linerOrder,design}=require('../public/mallon-production.js');

test('Each Mallon tour beat owns its start time and the last shot holds at the end',()=>{
 assert.equal(beats.length,13);assert.equal(beats[0],0);
 assert.equal(beats[2],12); // Unloading begins at the start of a replay.
 for(const [i,t] of beats.entries()){
   const end=beats[i+1]??duration;
   assert.ok(end>t);
   assert.equal(shotAt(t),i);assert.equal(shotAt(end-.001),i)
 }
 assert.equal(shotAt(duration),12)
});

test('The 13 cameras follow delivery, unloading, wet return and on-site reuse with valid 16:9 views',()=>{
 const d=linerOrder({metres:1962},1.524),p=design(d);
 const tunnel=createTunnel(T,d,p),arm=createErector(T,d,p),dock=createDock(T),yard=reuseView(T,d);
 const shots=sequence(tunnel,arm,dock,yard,d);
 assert.equal(shots.length,beats.length);
 assert.equal(new Set(shots.map(s=>s.name)).size,13);
 assert.deepEqual(shots.map(s=>[tunnel,arm,dock,yard].indexOf(s.set)),[0,0,1,1,1,0,0,0,0,2,2,2,3]);
 // The controller moves this camera along the bore. All views share one clock.
 assert.equal(shots[1].name,'Segment delivery');
 assert.deepEqual(shots.slice(2,5).map(s=>s.name),arm.cameras.map(c=>c.name));
 assert.deepEqual(shots.slice(9,12).map(s=>s.name),dock.cameras.map(c=>c.name));
 for(const [i,{name,copy,description,set,eye,target,fov}] of shots.entries()){
   assert.ok(name.trim()&&copy.trim()&&description.trim());
   assert.ok(fov>0&&fov<180&&[...eye,...target].every(Number.isFinite),name);
   assert.equal(eye.length,3);assert.equal(target.length,3);assert.notDeepEqual(eye,target);
   const camera=new T.PerspectiveCamera(fov,16/9,.012,250);
   camera.position.set(...eye);camera.lookAt(...target);camera.updateMatrixWorld();
   const view=new T.Frustum().setFromProjectionMatrix(
     new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
   assert.ok(view.containsPoint(new T.Vector3(...target)),name);
   set.update(beats[i],true);
   set.scene.updateMatrixWorld(true);
   let visible=0;
   set.scene.traverseVisible(obj=>{
     if(!obj.isMesh)return;
     assert.ok(obj.matrixWorld.elements.every(Number.isFinite),name);
     if(view.intersectsObject(obj))visible++
   });
   assert.ok(visible>0,name+' has no visible geometry')
 }
});

test('The tipper discharge stops, holds the belt still and reproduces a frame after seeking',()=>{
 const {scene,update}=createDock(T);
 const stream=scene.getObjectByName('Discharge stream');
 const particles=scene.getObjectByName('Moving wet spoil');
 const frame=()=>particles.instanceMatrix.array.slice(0,particles.count*16);
 update(43,true);
 const start=frame();
 assert.ok(stream.visible&&start.every(Number.isFinite));
 update(44,true);assert.notDeepEqual(frame(),start);
 update(46,false);
 const stopped=frame();
 assert.equal(stream.visible,false);
 assert.ok(stopped.length>0&&stopped.length<start.length);
 update(49,false);assert.deepEqual(frame(),stopped);
 update(43,true);
 assert.equal(stream.visible,true);assert.deepEqual(frame(),start)
});
