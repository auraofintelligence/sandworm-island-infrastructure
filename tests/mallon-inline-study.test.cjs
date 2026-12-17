const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {gumpiLoop}=require('../public/straddie-start.js');
const {mallonRoute,mallonDatum,yardVariant}=require('../public/mallon-route.js');
const {routeStudies,targetYard}=require('../public/mallon-options.js');
const {launchPreview,revisedOrder}=require('../public/mallon-preview.js');
const {pilotKey,readPilot}=require('../public/loop-supply.js');

test('Vote comparisons use one bore diameter and show each loop against the saved length',()=>{
 const draft=gumpiLoop(),saved=structuredClone(draft);
 const rows=routeStudies(T,draft,5);
 assert.deepEqual(rows.map(r=>r.key),['original','central','shared-north','north','south','both']);
 assert.deepEqual(rows.map(r=>r.stations.length),[1,1,1,1,1,2]);
 for(const row of rows){
   assert.ok(Math.abs(row.volume-6.25*Math.PI*row.length)<1e-6);
   assert.equal(row.delta,row.length-rows[0].length);
   assert.equal(yardVariant(mallonRoute(T,draft,row.key)),row.key);
   assert.ok(row.radius>0&&Number.isFinite(row.radius));
 }
 assert.deepEqual(draft,saved)
});

test('Switching yards keeps stock inputs but drops stale footage and deep links',()=>{
 const u='https://example.org/mallon-yard.html?site=north&alignment=both&chapter=4&options=1&view=growth&drive=both#metres=333&scope=line&diameter=4.7';
 const a=new URL(targetYard(u,'south',true));
 assert.equal(a.search,'?site=south&alignment=south&view=site');
 assert.equal(a.hash,'#diameter=4.7');
 const b=new URL(targetYard(a.href,'original',false));
 assert.equal(b.search,'?site=north&alignment=original&view=site')
});

test('Preview production preferences are isolated by route and yard',()=>{
 const values=new Map(),store={getItem:key=>values.get(key)};
 for(const key of ['original','both','north','south','shared-north']){
   const south=key==='south';
   values.set(pilotKey(south,key),JSON.stringify({linerTrial:true,key}))
 }
 assert.equal(readPilot(store).key,'original');
 assert.equal(readPilot(store,false,'both').key,'both');
 assert.equal(readPilot(store,false,'shared-north').key,'shared-north');
 assert.equal(readPilot(store,true,'south').key,'south');
 assert.equal(readPilot(store,true,'both'),null);
 assert.equal(readPilot(store,true),null);
 values.set('mallon.south.v1.both.',JSON.stringify({pilot:[{d:{linerTrial:true,bays:4}}],chosen:[0]}));
 assert.equal(readPilot(store,true,'both').bays,4)
});

test('Chapter replay, shed and dive share a cutter and keep the assembly on the same axis',t=>{
 const before={document:global.document,location:global.location};
 t.after(()=>{for(const [key,v] of Object.entries(before))if(v===undefined)delete global[key];else global[key]=v});
 global.location={search:'?view=shed&drive=forward'};
 for(const [alignment,south] of [['original',false],['shared-north',false],['north',false],['south',true],['both',true],['both',false]]){
   const ui={},scene=new T.Scene();
   global.document={getElementById:id=>ui[id]??={dataset:{}},body:{classList:{toggle(){}}}};
   const route=mallonRoute(T,gumpiLoop(),alignment),mapped=mallonDatum(T,route,south);
   const preview=launchPreview(T,{scene,alignment,south,route,mapped,dirty(){},focus(){}});
   preview.reset({machines:1,bays:5},1,[0,0]);
   preview.show(false,true,0);
   const [machine]=scene.children,base=machine.position.clone(),q=machine.quaternion.clone();
   const nose=machine.getObjectByName('Cutter cassette'),bed=machine.getObjectByName('Ramp cutaway');
   const world=()=>nose.getWorldPosition(new T.Vector3());
   const side=new T.Vector3(0,0,1).applyQuaternion(q);
   assert.ok(machine.getObjectByName('Folding assembly shed'));
   preview.illustrate(0,0);
   const start=world();
   for(let n=0;n<=50;n++){
     preview.illustrate(n/50,1);
     // Rolling clear of the canopy precedes ground contact.
     assert.equal(bed.visible,n>=32);
     assert.ok(Math.abs(world().sub(start).dot(side))<1e-7);
     assert.ok(machine.position.equals(base)&&machine.quaternion.equals(q));
   }
   assert.ok(world().y<0);
   preview.illustrate(.4,1);
   const coupled=world();
   preview.cue(.4);preview.show(true);
   assert.ok(world().distanceTo(coupled)<1e-9);
   assert.equal(scene.getObjectByName('Cutter cassette'),nose);
   assert.equal(scene.children.filter(c=>c.visible).length,1);
   ui.dive.value=100;ui.dive.oninput();
   assert.equal(preview.progress,.1);
   assert.match(ui.toMap.href,new RegExp('site='+(south?'south':'north')));
   if(alignment!=='original')assert.ok(ui.toMap.href.includes('alignment='+alignment));
   if(alignment==='shared-north')assert.match(ui.padNote.textContent,/Curve offset at 55 m ≈ 5.2 m/);
 }
});

test('Map edits recalculate route orders while preserving manual lengths, old production and factory position',()=>{
 const prior={exit:[1,2],offset:[20,8],metres:3400,followLoop:true,campusLayout:2,enableAt:85};
 const changed=revisedOrder(prior,[5,0],3410,false,true);
 assert.equal(changed.metres,3410);
 assert.equal(changed.enableAt,0);
 assert.deepEqual(changed.offset,[16,10]);
 assert.equal(prior.metres,3400);
 assert.deepEqual(prior.offset,[20,8]);
 assert.equal(revisedOrder(changed,[5,0],3410,false,true),null);
 assert.equal(revisedOrder(prior,[1,2],3380,true,true),null);
 assert.equal(revisedOrder({...prior,followLoop:false},[1,2],3380,false,true),null);
 assert.equal(revisedOrder({...prior,followLoop:undefined},[1,2],3380,false,true).metres,3380)
});
