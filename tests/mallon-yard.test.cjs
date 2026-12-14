'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {trialLining,defaultDig,flow,schedule,production,initial,concept}=require('../public/tunnel-concept.js');
const {fits,replicated}=require('../public/mallon-layout.js');
const trial={...defaultDig,...trialLining,hours:24,method:1,advance:160,machines:1};

test('Keep the pilot deck within Mallon North, including the indented edge',()=>{
 assert.ok(fits(-55,55));
 assert.ok(fits(0,0));
 assert.ok(!fits(200,0));
 assert.ok(!fits(110,0));
 assert.ok(!fits(22,-50));
});
test('Replicate production bays while keeping the pilot and site limits independent',()=>{
 assert.equal(flow(trial).pace,48);
 const two=replicated(trial,2);
 assert.equal(flow(two).pace,96);
 assert.deepEqual(flow(two).bottlenecks,['Lining delivery']);
 assert.equal(flow(two).plant.required,4);
 assert.equal(flow(two).plant.area,240);
 assert.equal(flow(replicated(trial,4)).pace,160);
 const limited=flow(replicated({...trial,lineRate:3},4));
 assert.equal(limited.pace,72);
 assert.deepEqual(limited.bottlenecks,['Lining installation']);
 assert.equal(trial.carriers,1);
});
test('Batching, curing and haulage can each stop or constrain output',()=>{
 assert.equal(flow({...trial,cureArea:0}).pace,0);
 assert.equal(flow({...trial,cureHours:16}).pace,30);
 assert.equal(flow({...trial,batchRate:1}).pace,12);
 assert.equal(flow({...trial,carriers:0}).pace,0);
 assert.equal(flow({...trial,method:2,carriers:0}).pace,60);
 assert.equal(flow({...trial,method:0}).pace,160);
 assert.equal(flow(trial).unchecked,8);
 assert.equal(flow({...trial,sand:90}).pace,null);
});
test('Parallel drives share one supply chain, with no double use of recovered solids',()=>{
 const dig={...trial,machines:2,diameter:5,sand:1.5,liningEnergy:1,tripEnergy:2,cutPower:3,prepPower:4};
 const m=111816.3,totals=production(m,dig);
 assert.ok(Math.abs(schedule(m,dig).elapsed-m/48)<1e-8);
 assert.ok(Math.abs(totals.liningSand+totals.feed+totals.storage+totals.unallocated-totals.mass)<1e-6);
 assert.equal(totals.trips,111817);
 assert.equal(totals.energy,totals.gross*3+totals.recovered*4+m+2*totals.trips);
 assert.deepEqual(concept({...initial(),dig}).dig,dig);
});
