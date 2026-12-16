const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {equipment}=require('../public/mallon-equipment.js');
const {linerKit}=require('../public/mallon-liners.js');
const {linerOrder,createRun,advance}=require('../public/mallon-production.js');
const {saddlePitch}=require('../public/mallon-loading.js');
const {spine}=require('../public/mallon-layout.js');

function plant(t,width){
 const previous=global.document;
 global.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})};
 t.after(()=>{global.document=previous});
 const d=linerOrder({metres:25*width,diameter:5,lead:22},width);
 d.reserve=1;d.paths=spine(d.bays).beds.map(([x])=>x+d.lead);
 const run=createRun(d),root=new T.Group();
 const tick=equipment(T,root,false,linerKit(T,d,run.plan),d,run.plan);
 while(Number.isFinite(run.next)&&!run.active.some(j=>j.stage==='out'))advance(run,run.next);
 tick(run);
 const cart=root.getObjectByName('Tunnel trolley');
 assert.ok(cart.visible);
 return {tick,root,cart,run}
}
const near=(a,b,tolerance=1e-6)=>assert.ok(Math.abs(a-b)<tolerance,`${a} vs ${b}`);

test('A continuous concrete lane replaces vehicle rails and leaves the transverse rollers in place',t=>{
 const {root,run,cart}=plant(t,1.524),apron=root.getObjectByName('Factory EV apron');
 const lane=new T.Box3().setFromObject(apron);
 near(lane.min.x,-8);near(lane.max.x,spine(run.d.bays).width-8);
 near(lane.max.y,.173);
 assert.ok(lane.max.z<1.265&&lane.min.z> -1.265);
 const rollers=cart.children.filter(m=>m.geometry?.type==='CylinderGeometry'&&Math.abs(m.position.y-.913)<1e-5);
 assert.equal(rollers.length,26);
 root.updateMatrixWorld();
 const matrix=new T.Matrix4(),bounds=new T.Box3();
 for(const mesh of root.children){
   if(mesh===apron||mesh.geometry?.type!=='BoxGeometry')continue;
   for(let i=0;i<(mesh.isInstancedMesh?mesh.count:1);i++){
     if(mesh.isInstancedMesh){mesh.getMatrixAt(i,matrix);matrix.premultiply(mesh.matrixWorld)}
     else matrix.copy(mesh.matrixWorld);
     bounds.setFromBufferAttribute(mesh.geometry.attributes.position).applyMatrix4(matrix);
     if(bounds.max.x-bounds.min.x<10||bounds.min.z>1.22||bounds.max.z< -1.22)continue;
     assert.ok(bounds.max.y<.04||bounds.min.y>.46,'unexpected longitudinal track in tyre lane')
   }
 }
});

for(const width of [.9144,1.524,2]){
 test('Eight cambered tyres retain contact and follow both turns at '+width+' m ring width',t=>{
   const {tick,cart,run}=plant(t,width);
   const wheels=cart.children.filter(o=>o.name==='EV wheel');
   assert.equal(wheels.length,8);
   const axle=new T.Vector3(),vertex=new T.Vector3();
   const centre=saddlePitch(run.plan)/2;
   for(const k of [0,1/7,-1/3,1/3,0]){
     assert.ok(tick.dispatch(-11,7,.28,0,11.9,k));
     for(const mount of wheels){
       const {x,z}=mount.position,side=Math.sign(z);
       axle.set(0,1,0).applyQuaternion(mount.quaternion);
       // The shaft rises towards each outer hub, inclining both tops inwards.
       near(side*axle.y,Math.sin(4*Math.PI/180));
       near(Math.atan2(axle.x,axle.z),Math.atan2(-k*(x-centre),1-k*z));
       const tyre=mount.getObjectByName('Rubber tyre');
       const points=tyre.geometry.attributes.position;
       mount.updateMatrix();
       let bottom=Infinity;
       for(let i=0;i<points.count;i++){
         vertex.fromBufferAttribute(points,i).applyMatrix4(mount.matrix);
         bottom=Math.min(bottom,vertex.y);
         assert.ok(vertex.y<.645&&side*vertex.z>.58&&side*vertex.z<1.21);
       }
       // The finite number of facets can lift a contact by a fraction of a millimetre.
       assert.ok(bottom>=.173-1e-6&&bottom<.1735,'tyre contact at '+bottom)
     }
   }
 })
}
