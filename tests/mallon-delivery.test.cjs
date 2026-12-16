const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {northSite,southSite,spine}=require('../public/mallon-layout.js');
const {mallonRoute,mallonDatum}=require('../public/mallon-route.js');
const {rear,entryPlan,buildEntry,deliveryLead,deliveryPose,dockCentre,handover}=require('../public/mallon-entry.js');
const {loadingPose,saddlePitch}=require('../public/mallon-loading.js');
const {linerOrder,design,createRun,stockPoint,advance}=require('../public/mallon-production.js');
const {equipment}=require('../public/mallon-equipment.js');
const {linerKit}=require('../public/mallon-liners.js');

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} vs ${b}`);
function yard(south,width,metres){
 const d=linerOrder({diameter:5,metres},width);
 d.reserve=1;
 const pad=rear(mallonDatum(T,mallonRoute(T),south),south);
 const plan=entryPlan(south?southSite:northSite,pad,d.bays,'original');
 const pitch=saddlePitch(design(d));
 d.lead=deliveryLead(plan,pitch);
 d.paths=spine(d.bays).beds.map(([x])=>x+d.lead);
 return {run:createRun(d),plan,pitch}
}
function nextDispatch(run){
 while(Number.isFinite(run.next)&&!run.active.some(j=>j.stage==='out'))advance(run,run.next);
 const job=run.active.find(j=>j.stage==='out');
 assert.ok(job,'Expected a finished ring to leave the factory');
 return job
}

for(const south of [false,true]){
 const site=south?'South':'North';
 test(site+' production tracks both saddles from their actual berth to the handover',()=>{
   for(const width of [.9144,1.524,2]){
     // The final order is split into equal rings slightly shorter than the nominal mould.
     const {run,plan,pitch}=yard(south,width,21*width+.24);
     assert.ok(run.plan.width<width);
     for(let i=0;i<2;i++){
       const job=nextDispatch(run);
       const [x,z]=stockPoint(job.buffer,job.slot);
       const {stacks}=loadingPose(run.plan,1,x,Math.sign(z));
       assert.equal(stacks.length,2);
       const toGate=(stacks[0].x+stacks[1].x)/2+8;
       const start=deliveryPose(plan,pitch,-toGate).local;
       near(start.x,stacks[0].x);near(start.x+pitch,stacks[1].x);
       near(start.z,0);near(start.angle,0);
       near((job.end-job.start)*60*run.d.inSpeed,job.distance);
       // Further rings travel through the additional lining beyond this fixed deck.
       const dock=job.distance-i*run.plan.width-toGate;
       near(dock-plan.length,dockCentre(pitch));
       near(dock-plan.length+pitch,28);
       const pose=deliveryPose(plan,pitch,dock);
       near(pose.curvature,0);
       near(pose.world.angle,plan.pad.angle);
       advance(run,job.end)
     }
   }
 });

 test(site+' loaded EV keeps its tyres on the approach and the full transfer deck',t=>{
   const previous=global.document;
   global.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})};
   t.after(()=>{global.document=previous});
   const {run,plan,pitch}=yard(south,2,50);
   const assembly=new T.Group(),plant=new T.Group();
   plant.position.set(plan.hub.x,.36,plan.hub.z);plant.rotation.y=plan.hub.angle;
   assembly.add(plant);
   const tick=equipment(T,plant,false,linerKit(T,run.d,run.plan),run.d,run.plan);
   nextDispatch(run);tick(run);
   const {root,bridge}=buildEntry(T,assembly,plan);
   assert.equal(bridge.visible,false);
   bridge.visible=true;
   assembly.updateMatrixWorld(true);
   const apron=plant.getObjectByName('Factory EV apron');
   const surfaces=[apron,...root.children.filter(m=>m.isMesh)];
   const cart=plant.getObjectByName('Tunnel trolley');
   const wheels=cart.children.filter(m=>m.name==='EV wheel');
   assert.equal(wheels.length,8);
   const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
   const end=plan.length+dockCentre(pitch);
   const samples=[0,plan.length,end];
   for(let s=-2.5;s<end;s+=.8)samples.push(s);
   let turned=false;
   for(const s of samples){
     const {local,curvature,world}=deliveryPose(plan,pitch,s);
     if(Math.abs(curvature)>1e-6){
       assert.equal(Math.sign(curvature),south?-1:1);
       turned=true
     }
     assert.ok(tick.dispatch(local.x,local.z,local.angle,0,s+2.6+pitch/2,curvature));
     cart.updateMatrixWorld(true);
     const centre=cart.localToWorld(new T.Vector3(pitch/2,0,0));
     near(centre.x,world.x);near(centre.z,world.z);
     for(const wheel of wheels){
       wheel.getWorldPosition(ray.ray.origin);
       const [hit]=ray.intersectObjects(surfaces,false);
       assert.ok(hit,'Unsupported wheel at '+s);
       near(hit.point.y,.533);
       if(s===end)assert.ok(hit.object===bridge,'Wheel has not reached the handover deck')
     }
     if(s===end){
       const edge=cart.localToWorld(new T.Vector3(-pitch/2,0,0));
       const inBay=root.worldToLocal(edge);
       near(inBay.x,-handover);near(inBay.z,0);
       const trays=plant.children.filter(m=>m.visible&&m.name.startsWith('Transfer tray '));
       assert.equal(trays.length,2);
       trays.forEach((tray,i)=>{
         assert.equal(tray.children.filter(m=>m.visible&&m.name.startsWith('Tray segment ')).length,3);
         const centre=root.worldToLocal(tray.getWorldPosition(new T.Vector3()));
         near(centre.x,-handover+(i+.5)*pitch);near(centre.z,0)
       })
     }
   }
   assert.ok(turned)
 })
}
