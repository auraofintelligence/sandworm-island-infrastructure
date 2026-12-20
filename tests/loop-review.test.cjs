const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {supply,yardInputs,batches}=require('../public/loop-supply.js')
const {beltTrial,priceRows,packages}=require('../public/loop-review.js')
const {journeys,routes,sceneStep}=require('../public/reading-routes.js')
const {scenes}=require('../public/journey-catalogue.js')
const {power,powerFields}=require('../public/pod-power.js')
const {shuttle,settings,transfer}=require('../public/amity-study.js')
const {runTraffic,loopMetres,defaults}=require('../public/traffic-trial.js')
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b)
const trial={...yardInputs(3379.285867,{diameter:4.5,density:1.6,yield:90}),washRate:120}
test('The same source of truth covers each visual study once',()=>{
 const ids=journeys.flatMap(j=>j.ids)
 assert.deepEqual(ids.sort(),scenes.map(s=>s.id).sort())
 for(const j of journeys){
   assert.ok(routes.find(r=>r.id===j.route))
   assert.equal(sceneStep(j.ids.at(-1)).next,undefined)
   assert.equal(sceneStep(j.ids[0]).next,j.ids[1])
 }
})
test('The two-drive comparison leaves shared return and wash capacity unchanged',()=>{
 const one=supply(trial,1,12),two=supply(trial,2,12)
 close(one.end,two.end)
 assert.ok(beltTrial(one,12).saved>1)
 const wash=supply({...trial,washRate:30},2,12)
 assert.ok(wash.end>one.end)
 close(beltTrial(wash,12).saved,0)
 assert.equal(priceRows(packages(one,'Recovery',6),[]).priced.length,0)
 assert.throws(()=>supply({...trial,washRate:0},1,12))
})
test('Every dry tonne from the cut and outside supplies has exactly one destination',()=>{
 for(const drives of [1,2])for(const workDays of [5,7]){
  const d={...trial,workDays,hours:14,metres:190}
  const run=supply(d,drives,12),stock=batches(run)
  assert.ok(stock(0).imported>0)
  assert.equal(stock(run.first/1440).free,0)
  for(let t=0;t<run.days+5;t+=.13){
   const m=stock(t,{retest:65,release:250,split:[.2,.5]})
   close(m.dry,m.inTransit+m.queue+m.held+m.secondary+m.used+m.free+m.reserved)
   close(m.dry+m.imported,m.inTransit+m.queue+m.held+m.secondary+m.lining+m.reserved+m.assigned+m.unassigned)
   close(m.accounted,m.input)
   close(m.held+m.secondary,m.initialHold)
   close(m.assigned,.7*m.available)
   assert.ok(m.available<=m.free)
   close(m.dry*d.water/100,m.water)
  }
  const m=stock(run.days+10)
  close(m.used+m.imported,run.p.rings*run.p.volume*d.sandDose)
  close(m.held,m.dry*.1)
  assert.equal(m.secondary,0)
  assert.equal(m.queue+m.inTransit,0)
 }
})
test('First pass and secondary trials can each span zero to 100% without double counting',()=>{
 for(const yieldPct of [0,37.5,90,100]){
  const run=supply({...trial,yield:yieldPct},1,12),stock=batches(run)
  const day=Math.ceil(stock(0).last/1440)
  const base=stock(day)
  close(base.initialHold,base.dry*(1-yieldPct/100))
  for(const retest of [0,25,100]){
   const m=stock(day,{retest,release:100000,split:[1]})
   close(m.secondary,base.initialHold*retest/100)
   close(m.held,base.initialHold-m.secondary)
   close(m.used,base.used)
   close(m.free,base.free)
   close(m.input,m.lining+m.held+m.secondary+m.assigned+m.unassigned)
   if(!yieldPct){close(m.imported,m.lining);close(m.assigned,0)}
  }
  for(const options of [{retest:101},{retest:-1},{split:[.6,.5]},{release:-1}])assert.throws(()=>stock(day,options))
 }
})
test('No release capacity accrues before surplus exists, even when the wash plant has already started',()=>{
 const returns=[10,1450,3000]
 const stock=batches({
   order:{hours:24,workDays:7,washRate:60,density:1,water:0,sandDose:1,yield:100},
   p:{dry:10,wet:10,width:1,volume:5,rings:3},pours:[0,30,40],returns,
   at:day=>({installed:returns.filter(t=>t<=day*1440).length})
 })
 const at=minutes=>stock(minutes/1440,{release:10,split:[1]})
 close(at(20).reserved,10)
 close(at(1460).free,10)
 close(at(1460).assigned,0)
 close(at(2180).assigned,5)
 close(at(3010).assigned,10)
 close(at(4450).assigned,20)
})
test('The storage check uses loose dry density and keeps the two standard bunkers separate',()=>{
 const {binVolume}=require('../public/mallon-production.js')
 const run=supply(trial,1,12),stock=batches(run),m=stock(100,{retest:50,release:250,split:[1]})
 close(m.storage.first,(m.unassigned+m.reserved)/trial.bulk)
 close(m.storage.other,m.initialHold/trial.bulk)
 close(m.storage.extra,m.storage.volume-2*binVolume)
 const all=batches({...run,order:{...run.order,yield:100}})(100)
 close(all.storage.extra,all.storage.volume-binVolume)
 assert.equal(batches({...run,order:{...run.order,bulk:null}})(100).storage,null)
})
test('First bunker overflow uses the actual wash sequence, preceding pours and dispatched loads',()=>{
 const schedule=(yieldPct=100,dose=0,pour=0,bulk=1)=>batches({
  order:{hours:24,workDays:7,washRate:60,density:1,bulk,water:0,sandDose:dose,yield:yieldPct},
  p:{dry:40,wet:40,width:1,volume:1,rings:2},pours:[0,pour],returns:[10,1450],
  at:day=>({installed:[10,1450].filter(t=>t<=day*1440).length})
 })
 const stock=schedule(),first={batch:2,minute:1490,stream:'first'}
 assert.deepEqual(stock(0).storage.overflow,first)
 assert.equal(stock(0,{release:20,split:[1]}).storage.overflow,null)
 assert.deepEqual(stock(0,{release:20,split:[.5]}).storage.overflow,first)
 const later=stock(10,{release:10,split:[1]}).storage
 assert.equal(later.extra,0)
 assert.deepEqual(later.overflow,first)
 assert.equal(schedule(0)(0,{retest:100}).storage.overflow.stream,'held')
 assert.equal(schedule(50,0,0,.5)(0).storage.overflow.stream,'both')
 assert.equal(schedule(100,20,1489)(0).storage.overflow,null)
 assert.deepEqual(schedule(100,20,1490)(0).storage.overflow,first)
})
test('Amity holds all stock until a receiving capacity is entered and pays only once',()=>{
 const c=Object.fromEntries(settings.map(([key,,value])=>[key,value]))
 assert.equal(shuttle(c).sent,0)
 assert.ok(transfer(c).missing.length)
 Object.assign(c,{sort:5,make:2,bring:1,haul:3,place:4,receive:19,share:0})
 const r=shuttle(c)
 assert.equal(r.minutes,24);assert.equal(r.cycles,10);assert.equal(r.held,81);close(r.volume,Math.PI*1000)
 for(const share of [0,40,100]){
  const bill=transfer({...c,share})
  close(bill.total,19*12+30);close(bill.source+bill.destination,bill.total)
 }
 assert.throws(()=>transfer({...c,share:101}))
 assert.throws(()=>shuttle({...c,speed:0}))
})
test('Pod circuit includes the return and cooling, zero supply or dwell never clears charging',()=>{
 const r=runTraffic(),trips=r.plan.length,coldTrips=r.plan.filter(t=>t.id==='chilled'||t.id==='frozen').length
 const d={trips,coldTrips,vehicleKm:trips*loopMetres/1000,peakCharging:r.peakCharging,minutes:defaults.turn,chargers:defaults.chargers}
 const c=Object.fromEntries(powerFields.map(([key,,value])=>[key,value]))
 const energy=power(d,c)
 close(energy.grid*.9,d.vehicleKm*.35+coldTrips*.25)
 assert.equal(power({...d,minutes:0,peakCharging:0},c).dwellOK,false)
 assert.equal(power(d,{...c,supply:0}).steadyOK,false)
 assert.throws(()=>power(d,{...c,eff:101}))
})
