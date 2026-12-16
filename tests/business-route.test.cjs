const test=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {trace}=require('../public/tunnel-plan.js');
const {straddieStart,gumpiLoop}=require('../public/straddie-start.js');
const {yardInputs,supply}=require('../public/loop-supply.js');

const loop=gumpiLoop();
const {length}=trace(T,loop);
const yard=yardInputs(length,straddieStart().dig);
const installMinutes=12;
const one=supply(yard,1,installMinutes);

test('The Dunwich business trial counts the starting loop and its lining order once',()=>{
 assert.equal(loop.name,'Dunwich');
 assert.equal(loop.loop,true);
 assert.equal(Math.round(length),3379);
 assert.equal(one.p.rings,3696);
 assert.equal(one.p.rings*one.p.pieces,22176)
});

test('The 80% use target includes lining sand and applies to the original dry mass',()=>{
 const {dry,volume,rings}=one.p;
 const excavated=dry*length;
 const lining=volume*rings*yard.sandDose;
 assert.equal(yard.sandDose,1);
 assert.equal(Math.round(excavated),106163);
 assert.equal(Math.round(lining),9431);
 // Subtract the unrounded lining requirement before rounding the balance.
 assert.equal(Math.round(.8*excavated-lining),75499)
});

test('Two drives share the 60 t/h return, while one drive at 120 t/h finishes sooner',()=>{
 assert.equal(yard.wetRate,60);
 const pair=supply(yard,2,installMinutes);
 const faster=supply({...yard,wetRate:120},1,installMinutes);
 for(const [run,days] of [[one,93],[pair,93],[faster,67]]){
   assert.equal(run.days,days);
   assert.ok(run.at(days-1).installed<one.p.rings);
   assert.equal(run.at(days).installed,one.p.rings);
   assert.equal(run.at(days).metres,length)
 }
});
