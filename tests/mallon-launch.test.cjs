const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {createLaunch,launchCut}=require('../public/mallon-launch.js');
const {launchPreview,yardSettings,readLaunchOrder,startLaunch}=require('../public/mallon-preview.js');
const {launchOrder,supply,yardInputs}=require('../public/loop-supply.js');
const {createRun,ledger}=require('../public/mallon-production.js');

const centre=(launch,name='Cutter cassette')=>launch.group.getObjectByName(name).getWorldPosition(new T.Vector3());
const installed=launch=>launch.group.getObjectByName('Ramp cutaway').children
 .reduce((sum,o)=>sum+(o.isInstancedMesh&&o.material.vertexColors?o.count:0),0);

test('Mallon couples before the dive, with reversible movement and lining behind the machine',()=>{
 const launch=createLaunch(T,{width:2}),nose=centre(launch),backup=centre(launch,'Backup conveyor');
 assert.equal(launch.cutOpen,false);
 launch.update(.4);
 assert.ok(centre(launch).y<nose.y);
 assert.ok(centre(launch,'Backup conveyor').x<backup.x);
 assert.equal(launch.cutOpen,false);
 launch.update(.55);
 assert.equal(launch.cutOpen,true);
 assert.equal(installed(launch),0);
 const midway=centre(launch);
 assert.ok(midway.x<launchCut.maxX);
 assert.ok(launch.group.getObjectByName('Cutter cassette').rotation.z>0);
 assert.equal(launch.group.getObjectByName('Backup conveyor').rotation.z,0);
 launch.update(1);
 assert.ok(centre(launch).y<0&&centre(launch).x>launchCut.minX);
 assert.equal(installed(launch),11*6);
 launch.update(.55);
 assert.ok(centre(launch).distanceTo(midway)<1e-9);
 assert.equal(installed(launch),0);
 launch.update(0);
 assert.equal(launch.cutOpen,false);
 assert.ok(centre(launch).distanceTo(nose)<1e-9)
});

test('Two independent drives respect the placed origin, heading and liner pitch',()=>{
 const a=createLaunch(T,{width:.9144}),b=createLaunch(T,{width:1.524,pieces:8});
 a.group.position.set(42,0,-17);
 b.group.position.copy(a.group.position);
 a.group.rotation.y=Math.PI*.24;b.group.rotation.y=a.group.rotation.y+Math.PI;
 a.update(1);
 assert.equal(b.cutOpen,false);
 b.update(1);
 const sum=centre(a).add(centre(b));
 assert.ok(Math.abs(sum.x-84)<1e-9&&Math.abs(sum.z+34)<1e-9);
 assert.equal(installed(a),24*6);
 assert.equal(installed(b),14*8);
 assert.throws(()=>createLaunch(T,{width:0}),RangeError)
});

test('An explicit launch takes the Studio order from the first pour without replacing earlier trials',()=>{
 const d=yardInputs(3379.28587,{diameter:5,density:1.6,yield:87});
 const run=supply({...d,bays:6,width:1.68,pick:1,water:13,outSpeed:2,wetRate:73,finishMin:5},2,12,4);
 const settings=yardSettings(launchOrder(run));
 const order=readLaunchOrder({...d,...settings},settings,'both');
 for(const k of ['diameter','metres','density','yield','machines','width','bays','pick','water','outSpeed','wetRate','finishMin']){
   assert.equal(order[k],run.order[k],k)
 }
 assert.equal(order.reserve,4);
 const previous={d:{...d,offset:[8,-2]},t:930};
 const book={pilot:[structuredClone(previous)],regional:[],chosen:[0,0],cleared:true};
 startLaunch(book,order);
 assert.equal(book.chosen[0],1);
 assert.equal(book.cleared,false);
 assert.deepEqual(book.pilot[0],previous);
 const current=book.pilot[1],sim=createRun(current.d);
 assert.equal(current.t,0);
 assert.equal(sim.done,0);
 assert.equal(ledger(sim).volume,0);
 current.t=476;
 for(let i=0;i<4;i++)startLaunch(book,structuredClone(order));
 assert.equal(book.pilot.length,2);
 assert.equal(book.pilot[book.chosen[0]].t,476);
 startLaunch(book,{...order,machines:1});
 assert.equal(book.pilot.length,3);
 assert.equal(book.pilot[book.chosen[0]].t,0);
 startLaunch(book,structuredClone(order));
 assert.equal(book.chosen[0],1);
 assert.equal(book.pilot[1].t,476)
});

test('Invalid launch overrides never enter the saved configuration',()=>{
 const settings=yardSettings(new URLSearchParams('machines=2.2&bays=99&pitch=0&reserve=-5&water= &metres=NaN&diameter=7&wetRate=0&yield=0&exit=3&offset=-2'));
 assert.deepEqual(settings,{wetRate:0,yield:0});
 const d=yardInputs(100,{diameter:5,density:1.6,yield:87});
 const order=readLaunchOrder(d,settings,'both');
 assert.equal(order.machines,2);
 assert.equal(order.wetRate,0);
 assert.equal(order.yield,0)
});

test('Scrubbing refocuses the camera and matching the preview count requires a separate run',()=>{
 const before={document:global.document,location:global.location};
 const ui={};
 global.document={getElementById:id=>ui[id]??={dataset:{}},body:{classList:{toggle(){}}}};
 global.location={search:'?view=launch&drive=forward'};
 try{
   let tilt,requested;
   const preview=launchPreview(T,{scene:new T.Scene(),dirty(){},
     focus(){tilt=preview.camera()[4]},newRun(n){requested=n}});
   preview.reset({machines:1,bays:5},2,[0,0]);
   preview.show(true);
   const start=preview.camera()[4];
   ui.dive.value=1000;ui.dive.oninput();
   assert.ok(tilt>start);
   assert.equal(preview.playing,false);
   ui.dive.value=0;ui.dive.oninput();
   assert.equal(tilt,start);
   assert.equal(ui.matchHeads.hidden,true);
   ui.heads.value='both';ui.heads.oninput();
   assert.equal(ui.matchHeads.hidden,false);
   assert.match(ui.machineNote.textContent,/1 machine/);
   assert.equal(requested,undefined);
   ui.matchHeads.onclick();
   assert.equal(requested,2)
 }finally{
   for(const [name,v] of Object.entries(before))if(v===undefined)delete global[name];else global[name]=v
 }
});
