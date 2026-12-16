const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {maintenance}=require('../public/smbi-rail.js');
const {pack,options}=require('../public/smbi-corridor.js');
const {railInspector,inspectionSite,crawlerCamera}=require('../public/smbi-inspection.js');

const {crewPod}=require('../public/smbi-crew.js');
function example(crew){
 const gap=25,robot=400;
 const layout=pack(options('all'),crew?3000:1500,robot,gap,45,crew);
 const mount=layout.core/2-12,L=crew?6700:layout.radius*3.65;
 const transport=new T.Group();
 const cart=crew?crewPod(T,transport,layout.radius,L):maintenance(T,transport,L,robot,mount);
 const pipes=layout.list.map(o=>{
   const g=new T.Group();
   g.position.set(o.x,o.y,0);return {o,g}
 });
 const site=inspectionSite(T,pipes,!crew);
 return {pipes,site,transport,cart,mount,L}
}

test('The 360° robot uses the crew pod side guide alone and stops with a clear view of the joint',()=>{
 const {site,transport,cart,mount,L}=example(true);
 const {rig,pod,move}=railInspector(T,transport,cart);
 assert.equal(cart.visible,false);
 assert.equal(transport.getObjectByName('Robot guide'),undefined);
 const rollers=rig.children.filter(m=>m.name==='Patrol roller');
 assert.equal(rollers.length,2);
 assert.equal(cart.userData.sideRailX,1500-26.4);
 for(const roller of rollers){
   assert.ok(Math.abs(cart.userData.sideRailX-(rig.position.x+roller.position.x+52))<1e-8)
 }
 for(let i=0;i<=60;i++){
   const eye=move(i/60,false);
   assert.equal(pod.visible,false);
   transport.updateMatrixWorld(true);
   const ray=new T.Raycaster(eye,site.point.clone().sub(eye).normalize(),1,eye.distanceTo(site.point));
   const obstacles=[];
   transport.traverseVisible(m=>{if(m.isMesh)obstacles.push(m)});
   assert.equal(ray.intersectObjects(obstacles,false).length,0,'Camera blocked at step '+i)
 }
 const arrival=move(1,false);
 assert.deepEqual(move(1,true),arrival);
 assert.equal(pod.visible,true);
 const bounds=new T.Box3().setFromObject(rig);
 assert.ok(bounds.max.z<L/2&&bounds.min.z> -L/2);
 assert.equal(site.pipe.o.name,'Drinking water')
});

test('The small crawler points at the water leak and droplets stop before entering another pipe',()=>{
 const {site,transport,cart,pipes,L}=example(false);
 const bot=transport.children.find(m=>m.isGroup&&m!==cart);
 const aim=crawlerCamera(T,bot),head=bot.children.at(-1);
 for(let i=0;i<=60;i++){
   bot.position.z=-580+440*i/60;aim(site.point);
   const beam=new T.Vector3(0,0,1).applyQuaternion(head.quaternion);
   const direction=site.point.clone().sub(head.getWorldPosition(new T.Vector3())).normalize();
   assert.ok(beam.dot(direction)>.99999);
   const box=new T.Box3().setFromObject(bot);
   assert.ok(box.min.z> -L/2&&box.max.z<L/2);
   site.update(i/60);
   for(const drop of site.site.children.slice(-9)){
     const p=drop.getWorldPosition(new T.Vector3());
     for(const {o} of pipes){
       assert.ok(Math.hypot(p.x-o.x,p.y-o.y)>o.r+drop.geometry.parameters.radius,o.name)
     }
   }
 }
 const held=site.site.children.map(m=>m.position.clone());
 site.update(1);
 assert.deepEqual(held,site.site.children.map(m=>m.position))
});

test('The enclosed cabin keeps to the guide half of the bore throughout the ride',()=>{
 for(const diameter of [2700,3000]){
   const layout=pack(options('all'),diameter,400,25,45,true);
   assert.ok(layout.fits);
   assert.equal(layout.list.length,22);
   const L=7600;
   const cart=crewPod(T,new T.Group(),layout.radius,L);
   for(const o of layout.list)assert.ok(o.x+o.r+Math.min(o.r*.09,10)<=-100);
   for(const step of [0,.25,.5,.75,1]){
     cart.position.z=(step-.5)*(L-cart.userData.length-160);
     cart.userData.roll(cart.position.z);
     const b=new T.Box3().setFromObject(cart,true);
     assert.ok(b.min.x>=99.99&&b.min.z>=-L/2+79.99&&b.max.z<=L/2-79.99);
   }
 }
 assert.equal(pack(options('all'),2400,400,25,45,true).fits,false);
 assert.equal(pack(options('all'),1500,400,25,45).fits,true);
});
