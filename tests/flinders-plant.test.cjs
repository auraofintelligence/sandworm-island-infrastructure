const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {createPlant,plot}=require('../public/flinders-plant-model.js');
const {siloLayout}=require('../public/mallon-loadout.js');

test('Four full-size Mallon lines have separate raw, screened and dewatering areas',()=>{
 const {scene,trains}=createPlant(T);
 const boundary=new T.Box3().setFromObject(scene.getObjectByName('Plant boundary'));
 const span=boundary.getSize(new T.Vector3());
 assert.equal(span.x,204);assert.equal(span.z,128);
 assert.equal(trains.length,4);
 const seen=[];
 for(const [i,{group}] of trains.entries()){
   const id='ABCD'[i],z=plot.rows[i];
   const feed=scene.getObjectByName('FEED '+id);
   const sorted=scene.getObjectByName(i===3?'D  •  HOLD':'LOT '+id);
   assert.equal(feed.position.z,z);assert.equal(sorted.position.z,z);
   assert.ok(feed.position.x<group.position.x&&group.position.x<sorted.position.x);
   for(const stage of ['Wet screen','Hydrocyclones','Dewatering deck','Clarifier','Water return','Fines press','Heavy fraction sample'])
     assert.ok(group.getObjectByName(stage),stage);
   for(const obj of [feed,group,sorted]){
     const box=new T.Box3().setFromObject(obj);
     assert.ok(box.min.x>=boundary.min.x&&box.max.x<=boundary.max.x);
     assert.ok(box.min.z>=boundary.min.z&&box.max.z<=boundary.max.z);
     assert.ok(!seen.some(b=>b.intersectsBox(box)),obj.name);
     seen.push(box)
   }
 }
});

test('Elevator discharge and collector line up with the bulk route',()=>{
 const {scene,loads}=createPlant(T);
 const tower=scene.getObjectByName('Sand bucket elevator');
 const bins=scene.getObjectByName('Screened sand buffers');
 const {inputY,inputZ,beltY,length}=siloLayout;
 const p=(obj,x,y,z)=>obj.localToWorld(new T.Vector3(x,y,z));
 assert.ok(p(tower,4,19.8,0).distanceTo(p(bins,0,inputY,inputZ))<.001);
 assert.ok(p(bins,0,beltY,-length).distanceTo(p(loads[0].bridge,0,beltY,-length))<.001);
 for(const {bridge,truck} of loads){
   assert.equal(bridge.position.x,truck.position.x);
   assert.equal(bridge.position.z,truck.position.z)
 }
});

test('The court stock gate defaults to hold, separate from the bulk route',()=>{
 const {scene,loads,update}=createPlant(T);
 const [bulk,sport]=loads;
 const gate=scene.getObjectByName('Court sand release'),closed=gate.position.y;
 const flow=line=>line.bridge.getObjectByName('Discharge stream').visible;
 const pile=line=>line.truck.getObjectByName('Screened sand in tray').visible;
 assert.ok(!flow(sport)&&!pile(sport));
 update(1,false);
 assert.ok(flow(bulk)&&!flow(sport)&&!pile(sport));
 update(2,true);
 assert.ok(flow(sport)&&pile(sport)&&gate.position.y>closed);
 update(12,true);
 assert.ok(!flow(sport)&&pile(sport)&&gate.position.y===closed);
 update(13,false);
 assert.equal(gate.position.y,closed);
 assert.ok(!flow(sport)&&!pile(sport)&&!sport.bridge.getObjectByName('Silo feed').visible)
});
