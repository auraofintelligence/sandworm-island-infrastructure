const test=require('node:test')
const assert=require('node:assert/strict')
const {serviceCapacity,peakStudy}=require('../public/peak-service.js')
const {supply,yardInputs,launchOrder}=require('../public/loop-supply.js')
const {independentLines,driveComparison}=require('../public/loop-review.js')
const {yardSettings}=require('../public/mallon-preview.js')
const trial={...yardInputs(3379.285867,{diameter:4.5,density:1.6,yield:90}),washRate:120}
test('Continuous production, two sites and a separate cutter limit change the comparison',()=>{
 for(const [patch,expected] of [
  [{},[75.01,75.01,37.69]],
  [{cutRate:1},[141.17,75.03,70.77]],
  [{cutRate:1,wetRate:120},[141.17,70.79,70.77]],
  [{cutRate:1,pauseToFit:true},[171.97,86.19,86.17]]
 ]){
  const d={...trial,...patch},one=supply(d,1,12),two=supply(d,2,12)
  assert.deepEqual(driveComparison(one,two).map(r=>+r.days.toFixed(2)),expected)
  assert.equal(driveComparison(one,null).length,1)
  for(const run of [one,two]){
   assert.ok(run.end+1e-5>=run.first+run.shared*run.p.rings)
   for(const face of run.faces)for(let i=1;i<face.length;i++)assert.ok(face[i]-face[i-1]>=run.cycle-1e-5)
  }
  assert.equal(yardSettings(launchOrder(one)).washRate,d.washRate)
 }
})
test('Splitting odd orders conserves rings, even with a full starter batch',()=>{
 const order=supply({...trial,metres:trial.width*20.3},1,12,21)
 const split=independentLines(order)
 assert.deepEqual(split.rings,[11,10])
 assert.deepEqual(split.start,[11,10])
 assert.equal(independentLines(supply({...trial,metres:.8},1,12)),null)
})
test('Two ferry bottlenecks are separate from the rail capacity and road benchmark',()=>{
 const {service:s,pilot,scenario:r,minimum}=peakStudy()
 assert.deepEqual([s.seats,s.span,s.gap,s.rate,minimum],[32,27,30,3840,1])
 assert.ok(s.power<=720)
 assert.deepEqual([r.trips,r.peak,r.needed,r.carSeats,r.busSeats],[60000,6000,3000,600,600])
 assert.deepEqual([pilot.served,pilot.waiting,r.served,r.waiting,r.unlanded],[700,3300,4000,0,2000])
 const fast=peakStudy({oneGap:10,junnerGap:10}).scenario
 assert.equal(fast.served,6000)
 assert.equal(peakStudy({carriages:1}).scenario.waiting,2080)
 assert.equal(peakStudy({carriages:1,tracks:2}).service.rate,1920)
})
test('Fits, parked fleets, power and charging slots all limit service',()=>{
 for(const patch of [{sets:0},{bore:1},{grid:0},{plugs:3},{platform:26},{usable:.1},{spaces:0}]){
   const {service:s,scenario:r,minimum}=peakStudy(patch)
   assert.equal(s.rate,0)
   assert.ok(s.holds.length)
   assert.equal(r.waiting,r.arrived)
   assert.equal(minimum,null)
 }
 for(const patch of [{sets:5},{bays:1},{grid:120},{dwell:180},{slot:60},{spaces:6},{metres:6500},{plugs:6}]){
   assert.ok(serviceCapacity(patch).rate<serviceCapacity().rate)
 }
 assert.throws(()=>peakStudy({carriages:2.5}))
 assert.throws(()=>peakStudy({sets:Infinity}))
})
test('Higher passenger peaks keep person and power balances across vehicle sizes',()=>{
 for(const carriages of [1,3,4,8,12])for(const tracks of [1,2,5])for(const grid of [0,120,425,720,1400]){
   const {scenario:r,service:s}=peakStudy({carriages,tracks,grid,platform:100,peak:35,offset:7,ferry:73.1})
   assert.equal(r.served+r.waiting+r.unlanded,r.peak)
   assert.equal(r.capacity%s.seats,0)
   assert.ok(s.power<=grid*tracks+1e-6)
   assert.ok(s.rate<=s.seats*3600*tracks/30)
   assert.ok(r.served<=r.capacity)
 }
})
test('Dunwich trains stop three times and higher speed cannot undo junction and charging limits',()=>{
 const normal=serviceCapacity()
 assert.equal(normal.speed,36)
 assert.equal(normal.running,368)
 assert.equal(normal.circuit,683)
 assert.equal(normal.legs.length,3)
 const fast=serviceCapacity({speed:100}),top=serviceCapacity({speed:120})
 assert.ok(top.running<fast.running&&fast.running<normal.running)
 assert.equal(top.legs[0].peakKmh,100.8)
 assert.equal(top.legs[0].seconds,56)
 assert.equal(top.legs[1].peakKmh,120)
 assert.deepEqual(fast.limits,['Junction','Charging bays'])
 assert.equal(fast.rate,normal.rate)
 assert.ok(serviceCapacity({speed:1}).rate<normal.rate)
 assert.ok(serviceCapacity({speed:100,sets:6}).rate>serviceCapacity({speed:36,sets:6}).rate)
 assert.ok(serviceCapacity({metres:500,speed:100}).legs.every(x=>x.peakKmh<100))
 for(const speed of [0,121,NaN])assert.throws(()=>serviceCapacity({speed}),RangeError)
})
