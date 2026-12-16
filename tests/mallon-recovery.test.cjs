const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {design,linerOrder,createRun,ledger}=require('../public/mallon-production.js');
const {hopperCapacity}=require('../public/mallon-spoil.js');
const {northSite}=require('../public/mallon-layout.js');
const {mallonRoute,mallonDatum,mallonReserve}=require('../public/mallon-route.js');
const {campusLayout,padConflict}=require('../public/mallon-campus.js');
const {rear,entryPlan}=require('../public/mallon-entry.js');
const {siloLayout}=require('../public/mallon-loadout.js');
const {createWashPlant,createSandLift}=require('../public/mallon-wash-plant.js');
const {chute,radius,stopAt,roadPoint,roadLength,loadingTime,haulDuration,haulCycle,
  workingVolume,haulBalance,frontage}=require('../public/mallon-haul.js');
const {createRecovery}=require('../public/mallon-recovery.js');

const near=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol,a+' vs '+b);
const fixture=()=>createRecovery(T,new T.Group(),{pad:{x:-16.3,z:-5.1,angle:.78}});
const trial=linerOrder({metres:3379.29,diameter:4.2672});
const options={washRate:65,payload:14,interval:45};
function rates(d=trial,patch={}){
 return haulBalance(d,design(d),{...options,...patch})
}

test('Cut, moisture, rejected solids, lining demand and tipper offtake reconcile in separate units',()=>{
 const r=rates();
 const dryPerMetre=Math.PI*trial.diameter**2/4*trial.density;
 near(r.gross,trial.metres*dryPerMetre);
 near(r.solids,dryPerMetre*trial.advance/trial.hours);
 near(r.wetFeed,r.solids*(1+trial.water/100));
 near(r.accepted,r.solids*trial.yield/100);
 near(r.accepted+r.residue,r.solids);
 near(r.required,Math.PI*(trial.outer**2-trial.inner**2)/4*trial.sandDose*trial.advance/trial.hours);
 near(r.required+r.surplus,r.accepted);
 near(r.loadRate,options.payload*60/options.interval);
 near(r.loadRate+r.backlog,r.surplus);
 near(r.loadsPerDay*options.payload,r.surplus*trial.hours);
 near(r.surgeMinutes*r.solids/60,hopperCapacity*trial.density);
 near(workingVolume,2*Math.PI*3**2*8);
 near(r.capacity,workingVolume*trial.bulk);
 near(r.hoursToFill*r.backlog,r.capacity);
 // A wet-feed shortfall must not be subtracted from dry product tonnes.
 near(r.washGap,0);
 const wet=rates({...trial,water:75});
 near(wet.washGap,r.solids*1.75-options.washRate);
 for(const key of ['gross','solids','residue','surplus','loadRate','capacity'])near(wet[key],r[key]);
 const spare=rates(trial,{interval:5});
 near(spare.backlog,0);assert.equal(spare.hoursToFill,Infinity);
 const shortage=rates({...trial,yield:1});
 assert.ok(shortage.required>shortage.accepted);
 near(shortage.surplus,0);near(shortage.loadsPerDay,0)
});

test('Unknown water, loose bulk density or haulage inputs leave the corresponding rate unknown',()=>{
 const dry=rates({...trial,water:null,bulk:null});
 assert.equal(dry.wetFeed,null);assert.equal(dry.washGap,null);
 assert.equal(dry.capacity,null);assert.equal(dry.hoursToFill,null);
 near(dry.solids,rates().solids);
 const noDose=rates({...trial,sandDose:null});
 for(const key of ['required','surplus','backlog','loadsPerDay','hoursToFill'])assert.equal(noDose[key],null);
 for(const patch of [{interval:0},{payload:null}]){
   const r=rates(trial,patch);
   for(const key of ['loadRate','backlog','hoursToFill'])assert.equal(r[key],null)
 }
 near(rates(trial,{washRate:0}).washGap,rates().wetFeed)
 for(const washRate of [null,NaN,-1])assert.equal(rates(trial,{washRate}).washGap,null)
});

test('Linked North alignments keep the turning apron and processing line clear',()=>{
 for(const choice of ['original','shared-north','north','both']){
   const route=mallonRoute(T,undefined,choice),pad=rear(mallonDatum(T,route),false);
   const reserved=[...mallonReserve(T,route),...frontage];
   for(const banks of [1,5,14]){
     const e=entryPlan(northSite,pad,banks,choice);
     const campus=campusLayout(e.hub.x,e.hub.z,banks,e.site,reserved,northSite,e.pins);
     assert.ok(campus.office&&campus.garden);
     assert.equal(padConflict(frontage,campus),false,choice+' / '+banks);
   }
 }
});

test('Mallon St approach, turnaround and departure join continuously with a forward tangent',()=>{
 const start=roadPoint(0),end=roadPoint(roadLength);
 near(start.z,end.z);near(start.angle,0);near(end.angle,0);
 assert.ok(start.x<chute.x&&end.x>chute.x);
 const u=roadPoint(stopAt);
 near(u.x,chute.x);near(u.z,chute.z);near(u.angle,-Math.PI/2);
 let maxCurve=0;
 const step=.05;
 for(let m=0;m+step<=roadLength;m+=step){
   const a=roadPoint(m),b=roadPoint(m+step),angle=(a.angle+b.angle)/2;
   near(b.x-a.x,step*Math.cos(angle),.0001);
   near(b.z-a.z,-step*Math.sin(angle),.0001);
   maxCurve=Math.max(maxCurve,Math.abs(b.angle-a.angle)/step)
 }
 near(maxCurve,1/radius)
});

test('Cab and tray corners stay on the rendered road and inside the reserved turnaround',()=>{
 const {root}=fixture(),road=root.getObjectByName('Forward tipper circuit');
 const truck=root.getObjectByName('Mallon tipper');
 // Measure the complete rigid model including mirrors, excluding the shadow decals.
 const vehicle=new T.Box3();
 for(const set of truck.children)if(set.isInstancedMesh){
   set.computeBoundingBox();vehicle.union(set.boundingBox)
 }
 assert.ok(vehicle.max.x-vehicle.min.x>8&&vehicle.max.z-vehicle.min.z>2.4);
 const down=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
 // Trim only the first and last few metres of the public-road strip, where
 // the truck enters or exits the view. Both entrances and all curves are tested.
 const clear=Math.ceil(Math.max(vehicle.max.x,-vehicle.min.x));
 for(let m=clear;m<=roadLength-clear;m+=.5){
   const p=roadPoint(m),c=Math.cos(p.angle),s=Math.sin(p.angle);
   for(const u of [vehicle.min.x,vehicle.max.x])for(const v of [vehicle.min.z,vehicle.max.z]){
     const x=p.x+u*c+v*s,z=p.z-u*s+v*c;
     down.ray.origin.set(x,2,z);
     assert.ok(down.intersectObject(road,false).length,'Unpaved corner at '+m+' m');
     if(Math.abs(z-108)<.5)assert.ok(Math.min(Math.abs(x+104),Math.abs(x+78))<4.3,'Gate post');
     if(z<=108){
       assert.ok(northSite.fits(x,z,.01,.01),'Turn crosses parcel');
       assert.ok(frontage.some(b=>Math.abs(x-b.x)<=b.width/2&&Math.abs(z-b.z)<=b.depth/2),'Outside reservation')
     }
   }
 }
});

test('Sand falls only over the parked tray and leaves with the tipper',()=>{
 const {root,update}=fixture(),truck=root.getObjectByName('Mallon tipper');
 const pile=truck.getObjectByName('Screened sand in tray'),stream=root.getObjectByName('Discharge stream');
 let previous=haulCycle(0),moving=0,loaded=0;
 for(let t=.05;t<=haulDuration;t+=.05){
   const c=haulCycle(t);
   assert.ok(c.m>=previous.m&&c.fill>=previous.fill);
   if(c.flow){
     near(c.m,stopAt);near(c.x,chute.x);near(c.z,chute.z);loaded++
   }
   if(c.m!==stopAt){assert.ok(!c.flow);moving++}
   previous=c
 }
 assert.ok(moving>0&&loaded>0);
 for(const t of [0,loadingTime,haulDuration,loadingTime,0]){
   const c=update(t,'truck');
   near(truck.position.x,c.x);near(truck.position.z,c.z);near(truck.rotation.y,c.angle);
   assert.equal(stream.visible,c.flow);assert.equal(pile.visible,c.fill>0);
   if(c.flow){
     const landing=stream.getWorldPosition(new T.Vector3());
     near(landing.x,truck.position.x);near(landing.z,truck.position.z);
     near(pile.scale.y,c.fill);assert.ok(c.fill>0&&c.fill<1)
   }
 }
 near(haulCycle(-1).m,0);near(haulCycle(haulDuration+1).m,roadLength);
 near(haulCycle(haulDuration).fill,1)
});

test('Production waits for recovered surplus and resumes independently of the wash replay',()=>{
 const {root,update,production}=fixture();
 const stream=root.getObjectByName('Discharge stream'),pile=root.getObjectByName('Screened sand in tray');
 const wash=root.getObjectByName('Material and wash water'),buckets=root.getObjectByName('Ascending sand');
 const minutes=(3*haulDuration+loadingTime)/60,empty=ledger(createRun(trial));
 const idle=()=>assert.ok(!stream.visible&&!pile.visible&&!wash.visible&&buckets.count===0);
 idle();
 production(minutes,empty);idle();
 update(loadingTime,'truck');
 assert.ok(stream.visible&&pile.visible&&wash.visible&&buckets.count>0);
 production(minutes,empty);idle();
 production(minutes,{dryReceived:12,recovered:10,surplus:0});
 assert.ok(!stream.visible&&!pile.visible&&wash.visible);
 const stock={dryReceived:12,recovered:10,surplus:8};
 const loaded=production(minutes,stock);
 near(loaded.fill,haulCycle(loadingTime).fill);
 assert.ok(stream.visible&&pile.visible);
 production(0,stock);
 assert.ok(!stream.visible&&!pile.visible);
 update(haulDuration,'circuit');
 assert.ok(!stream.visible&&pile.visible);
 production(0,empty);idle()
});

test('Grading, lift, bins and truck bridge hand over at the same 3D coordinates',()=>{
 const {root,update}=fixture(),plant=createWashPlant(T),lift=createSandLift(T);
 const screen=root.getObjectByName(plant.group.name),tower=root.getObjectByName(lift.group.name);
 const bins=root.getObjectByName('Screened sand buffers'),bridge=root.getObjectByName('Screened sand loadout');
 const overlay=root.getObjectByName('Buried wet feed and water return · indicative');
 update(loadingTime,'feed');assert.equal(overlay.visible,true);
 update(loadingTime,'wash');assert.equal(overlay.visible,false);
 const {inputY,inputZ,beltY,length}=siloLayout;
 const same=(a,b)=>near(a.distanceTo(b),0);
 same(screen.localToWorld(plant.outlet),tower.localToWorld(lift.inlet));
 same(tower.localToWorld(lift.outlet),bins.localToWorld(new T.Vector3(0,inputY,inputZ)));
 const collector=bins.localToWorld(new T.Vector3(0,beltY,-length));
 same(collector,bridge.localToWorld(new T.Vector3(0,beltY,-length)));
 const surface=bridge.getObjectByName('Silo feed');
 const start=surface.getWorldPosition(new T.Vector3());
 start.add(new T.Vector3(0,0,-surface.geometry.parameters.height/2).applyQuaternion(bridge.quaternion));
 same(start,collector)
});

test('Wash plant stays on its pad, separates samples and animates only the ascending load',()=>{
 const plant=createWashPlant(T),lift=createSandLift(T);
 const bounds=new T.Box3().setFromObject(plant.group);
 near(bounds.min.x,-11);near(bounds.max.x,11);near(bounds.min.z,-7);near(bounds.max.z,7);
 for(const name of ['Receiving hopper','Wet screen','Hydrocyclones','Dewatering deck','Sand conveyor',
   'Clarifier','Water return','Fines press','Oversize skip','Sample spiral','Heavy fraction sample']){
   assert.ok(plant.group.getObjectByName(name),name)
 }
 const cups=lift.group.getObjectByName('Bucket chain'),filled=lift.group.getObjectByName('Ascending sand');
 const initial=cups.instanceMatrix.array.slice(),obj=new T.Matrix4();
 for(const t of [1.3,11.7,32,60.38]){
   lift.update(t,true);
   assert.notDeepEqual(cups.instanceMatrix.array,initial);
   assert.ok(filled.count>0&&filled.count<cups.count/2);
   for(let i=0;i<filled.count;i++){
     filled.getMatrixAt(i,obj);
     const [x,y]=new T.Vector3().setFromMatrixPosition(obj).toArray();
     assert.ok(y>2&&y<21.85);
     if(y<20)assert.ok(x<2,'No product on the return run')
   }
 }
 lift.update(0,true);assert.deepEqual(cups.instanceMatrix.array,initial);
 lift.update(1,false);assert.equal(filled.count,0);
 plant.update(10,false);assert.equal(plant.group.getObjectByName('Material and wash water').visible,false)
});
