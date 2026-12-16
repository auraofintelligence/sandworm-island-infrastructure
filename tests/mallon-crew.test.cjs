const test=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {createWorker}=require('../public/mallon-crew.js');
const {operator,shifts,advanceWatch,yearMinutes}=require('../public/mallon-shifts.js');

test('Console crew sit, roll, stand and leave without cutting through the seat or desk',()=>{
 const {root,pose}=createWorker(T),point=new T.Vector3(),s=shifts[0];
 const sitting=[];
 for(let i=-220;i<=220;i++){
   const state=operator(s.start+(i<0?-2:480)+i/100,s);
   pose(state);root.position.set(state.x,0,state.z);root.rotation.y=state.yaw;
   root.updateMatrixWorld();
   if(state.sit>0&&state.sit<1){
     sitting.push(state.sit);
     for(const side of ['Left','Right']){
       root.getObjectByName(side+' boot').getWorldPosition(point);
       assert.ok(Math.abs(point.z+.96)<1e-6&&Math.abs(point.y-.088)<1e-6);
     }
   }
   root.traverse(mesh=>{
     if(!mesh.isMesh)return;
     const a=mesh.geometry.attributes.position;
     for(let j=0;j<a.count;j++){
       const {x,y,z}=point.fromBufferAttribute(a,j).applyMatrix4(mesh.matrixWorld);
       const dx=Math.abs(x-s.desk);
       if(y<-.00001||
         dx<.235&&Math.abs(z-state.chair)<.2245&&y>.389&&y<.459||
         dx<.2325&&Math.abs(z-state.chair-.22)<.025&&y>.444&&y<.916||
         y>.679&&y<.743&&z< -1.217||
         y>.746&&y<.764&&Math.abs(z+1.308)<.0725&&dx<.2165){
         assert.fail(mesh.name+' overlaps console furniture at step '+i);
       }
     }
   });
 }
 assert.ok(sitting.length>80);
});

test('The replacement is seated and at work before each watch is handed over',()=>{
 for(const [i,s] of shifts.entries()){
   const previous=shifts[(i+2)%3];
   assert.equal(operator(s.start-1,s).typing,1);
   assert.equal(operator(s.start-1,previous).seated,true);
   assert.ok(operator(s.start-1,s).look*operator(s.start-1,previous).look<0);
   assert.equal(operator(s.start+5,previous),null);
 }
});

test('Watch clock crosses speed changes, repeated handovers and year end on fractional frames',()=>{
 for(const start of [345,yearMinutes-135]){
   for(const repeat of [false,true]){
     let t=start;
     for(let i=0;i<3000;i++)t=advanceWatch(t,1/60,repeat);
     assert.equal(t,repeat?start:start+20);
     assert.equal(advanceWatch(start,50+460/24),(start+480)%yearMinutes);
   }
 }
 assert.ok(Math.abs(advanceWatch(364.8,.75)-371)<1e-8);
 assert.equal(advanceWatch(yearMinutes-12,.5),0);
});
