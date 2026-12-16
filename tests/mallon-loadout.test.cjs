const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {createLoadout,siloLayout}=require('../public/mallon-loadout.js');
const {createDock}=require('../public/mallon-dock.js');
const {createWashPlant,createSandLift}=require('../public/mallon-wash-plant.js');

const near=(x,y,delta=.001)=>assert.ok(Math.abs(x-y)<=delta,`${x} vs ${y}`);
function steelwork(group){
 const parts=[],matrix=new T.Matrix4();
 for(const obj of group.children){
   if(!obj.isInstancedMesh||obj.name)continue;
   obj.geometry.computeBoundingBox();
   for(let i=0;i<obj.count;i++){
     obj.getMatrixAt(i,matrix);
     parts.push(obj.geometry.boundingBox.clone().applyMatrix4(matrix))
   }
 }
 return parts
}

test('The command centre and yard use the same truck envelope, clear of fixed loading equipment',()=>{
 for(const lightweight of [true,false]){
   const {bridge,truck}=createLoadout(T,{lightweight});
   const envelope=new T.Box3();
   for(const part of steelwork(truck))envelope.union(part);
   const size=envelope.getSize(new T.Vector3());
   near(size.x,9.183);near(size.z,3.128);near(envelope.max.y,3.544);
   const belt=new T.Box3().setFromObject(bridge.getObjectByName('Silo feed'));
   near(belt.min.z,-siloLayout.length);near(belt.min.y,siloLayout.beltY,.04);
   envelope.min.x=-12;envelope.max.x=12;
   for(const part of steelwork(bridge))assert.ok(!part.intersectsBox(envelope))
 }
});

test('Sand falls under a fixed outlet and follows the rising load without exceeding the tray',()=>{
 const {bridge,truck,update}=createLoadout(T,{length:6,lightweight:true});
 const stream=bridge.getObjectByName('Discharge stream'),pile=truck.getObjectByName('Screened sand in tray');
 update(0,false,0);
 assert.ok(!pile.visible&&!stream.visible);
 let last=0;
 for(const fill of [.05,.25,.5,.75,.99]){
   update(fill*10,true,fill);
   const sand=new T.Box3().setFromObject(pile),drop=new T.Box3().setFromObject(stream);
   assert.ok(stream.visible&&sand.intersectsBox(drop));
   assert.ok(sand.min.y>=1.465&&sand.max.y<2.78&&sand.max.y>last);
   near(drop.max.y,4.43);
   last=sand.max.y
 }
 update(10,false,1);truck.position.x=10;truck.updateMatrixWorld();
 assert.ok(!stream.visible&&new T.Box3().setFromObject(pile).min.x>6);
 assert.throws(()=>createLoadout(T,{length:5}),RangeError)
});

test('The wash plant connects to the silo lift and the loading bay fits the wide shot',()=>{
 const {scene,wide,update}=createDock(T);
 update(57.5,true);
 const plant=createWashPlant(T),lift=createSandLift(T);
 const washer=scene.getObjectByName(plant.group.name),elevator=scene.getObjectByName(lift.group.name);
 near(washer.localToWorld(plant.outlet).distanceTo(elevator.localToWorld(lift.inlet)),0);
 near(elevator.localToWorld(lift.outlet).distanceTo(new T.Vector3(0,siloLayout.inputY,siloLayout.inputZ)),0);
 const bins=scene.getObjectByName('Screened sand buffers');
 const cylinders=steelwork(bins).filter(b=>Math.abs(b.max.y-b.min.y-siloLayout.workingHeight)<.001);
 assert.deepEqual(cylinders.map(b=>b.getCenter(new T.Vector3()).z),siloLayout.centres);
 for(const cylinder of cylinders)near(cylinder.max.x-cylinder.min.x,siloLayout.diameter+.08);
 const camera=new T.PerspectiveCamera(wide.fov,16/9,.012,250);
 camera.position.set(...wide.eye);camera.lookAt(...wide.target);camera.updateMatrixWorld();
 const view=camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse);
 for(const group of [washer,elevator,bins,scene.getObjectByName('Mallon tipper')]){
   const area=new T.Box3().setFromObject(group).applyMatrix4(view);
   assert.ok(area.min.x>=-1&&area.max.x<=1&&area.min.y>=-1&&area.max.y<=1,group.name)
 }
});

test('The bay replay holds the truck still under the chute and carries the load away',()=>{
 const {scene,update}=createDock(T);
 const truck=scene.getObjectByName('Mallon tipper'),pile=truck.getObjectByName('Screened sand in tray');
 const stream=scene.getObjectByName('Discharge stream');
 update(50,true);
 assert.ok(truck.position.x<0&&!stream.visible&&!pile.visible);
 update(53,true);
 const initial=pile.scale.y;
 near(truck.position.x,0);assert.ok(stream.visible);
 update(61,true);
 near(truck.position.x,0);assert.ok(stream.visible&&pile.scale.y>initial);
 update(65,true);
 assert.ok(truck.position.x>0&&!stream.visible&&pile.visible);
 update(53,true);
 near(truck.position.x,0);near(pile.scale.y,initial)
});
