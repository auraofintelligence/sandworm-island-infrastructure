const test=require('node:test')
const assert=require('node:assert/strict')
const {runPeak,peakDefaults,peakFields}=require('../public/peak-demand.js')

test('30,000 people is a daily planning case. The two-hour pilot, ferries and roads are separate limits',()=>{
  const r=runPeak()
  assert.deepEqual([r.people,r.trips,r.demand,r.peak,r.needed],[30000,60000,60000,6000,3000])
  assert.deepEqual(r.terminals.map(s=>[s.sailings,s.capacity,s.served,s.waiting,s.unlanded]),
    [[8,2400,420,1980,1200],[8,1600,280,1320,800]])
  assert.deepEqual([r.capacity,r.landed,r.waiting,r.unlanded,r.clearance],[700,4000,3300,2000,566])
  assert.deepEqual([r.carSeats,r.busSeats,r.road],[600,600,1200])
  const moreRoad=runPeak({cars:500,occupancy:2.3,buses:12,turns:3})
  assert.equal(moreRoad.road,2950)
  assert.deepEqual(moreRoad.profile,r.profile)
  assert.deepEqual(moreRoad.terminals,r.terminals)
  const morePods=runPeak({rate:r.needed})
  assert.equal(morePods.waiting,0)
  assert.equal(morePods.unlanded,2000)
  const both=runPeak({rate:r.needed,junnerSeats:450,oneSeats:300})
  assert.equal(both.served,r.peak)
  assert.equal(both.maxQueue,750)
  assert.equal(both.clearance,0)
})

test('Local riders bypass the ferry seat limit and share the same service',()=>{
  const r=runPeak({share:50,ferry:40,junnerSeats:100,oneSeats:50,rate:1500})
  assert.deepEqual([r.demand,r.peak,r.local,r.ferryDemand,r.landed,r.unlanded],[30000,3000,1800,1200,1120,80])
  assert.equal(r.arrived,2920)
  assert.deepEqual(r.profile.map(p=>p.arrivals).slice(0,3),[165,15,15])
  const local=runPeak({people:60,rides:1,peak:100,ferry:0,junner:50,hours:1,rate:60})
  assert.ok(local.profile.every(p=>p.arrivals===1&&p.served===1&&p.waiting===0))
  assert.deepEqual(local.terminals.map(s=>s.served),[30,30])
})

test('Simultaneous bursts share places, staggering reduces queues, missed places expire',()=>{
  const c={people:60,rides:1,peak:100,junner:50,hours:1,rate:60}
  const same=runPeak(c),spaced=runPeak({...c,offset:30}),late=runPeak({...c,offset:58})
  assert.equal(same.maxQueue,60)
  assert.equal(same.profile[29].junner,15)
  assert.equal(same.profile[29].one,15)
  assert.equal(spaced.maxQueue,30)
  assert.equal(spaced.waiting,0)
  assert.equal(late.capacity,60)
  assert.equal(late.served,32)
  assert.deepEqual(late.terminals.map(s=>s.clearance),[0,28])
  const outside=runPeak({...c,offset:60})
  assert.equal(outside.terminals[1].sailings,0)
  assert.equal(outside.unlanded,30)
  assert.equal(outside.clearance,0)
})

test('The oldest batch boards first, including after the peak. Closed service cannot clear a queue',()=>{
  const c={people:60,rides:1,peak:100,junner:50,hours:0.25,rate:60}
  assert.deepEqual(runPeak({...c,offset:5}).terminals.map(s=>s.clearance),[15,45])
  assert.deepEqual(runPeak(c).terminals.map(s=>s.clearance),[44,45])
  const none=runPeak({...c,rate:0,junnerSeats:0})
  assert.deepEqual([none.served,none.waiting,none.unlanded,none.clearance],[0,30,30,null])
  assert.deepEqual(none.terminals.map(s=>s.clearance),[0,null])
  assert.equal(runPeak({people:0,rate:0}).clearance,0)
})

test('Seats leave in whole trains and a partially full last departure still takes a full interval',()=>{
  const c={people:105,rides:1,peak:100,junner:50,hours:0.25,rate:300,batchSize:30}
  const r=runPeak(c)
  assert.equal(r.capacity,60)
  assert.deepEqual(r.profile.filter(p=>p.served).map(p=>[p.minute,p.served]),[[5,30],[11,30]])
  assert.deepEqual([r.waiting,r.clearance],[45,9])
  assert.deepEqual(r.terminals.map(s=>s.clearance),[9,9])
  const late=runPeak({...c,offset:13})
  assert.deepEqual(late.terminals.map(s=>s.clearance),[0,9])
  assert.equal(late.served,53)
  assert.equal(runPeak({...c,rate:0}).clearance,null)
  assert.equal(runPeak({...c,batchSize:100}).clearance,25)
})

test('Passenger balances hold at both landings and each minute across mixed cases',()=>{
  for(const rate of [0,1,17.75,350,3000,100000]) for(const ferry of [0,37.1,100]) for(const junner of [0,48.5,100]){
    const r=runPeak({rate,ferry,junner,people:30001,share:71.3,peak:13.4,hours:1.75,offset:8,oneGap:23})
    assert.equal(r.peak,r.served+r.waiting+r.unlanded)
    let waiting=0,served=0,maxQueue=0
    for(const p of r.profile){
      maxQueue=Math.max(maxQueue,waiting+p.arrivals)
      waiting+=p.arrivals-p.served
      served+=p.served
      assert.ok(p.served<=Math.floor((p.minute+1)*rate/60)-Math.floor(p.minute*rate/60))
      assert.ok(p.junner>=0&&p.one>=0)
      assert.equal(p.junner+p.one,waiting)
      assert.equal(p.waiting,waiting)
    }
    assert.deepEqual([maxQueue,served,waiting],[r.maxQueue,r.served,r.waiting])
    if(rate&&waiting) assert.equal(r.clearance,Math.ceil((r.capacity+waiting)*60/rate)-r.minutes)
    for(const [i,s] of r.terminals.entries()){
      assert.equal(s.demand,s.served+s.waiting+s.unlanded)
      assert.equal(s.arrived,s.local+s.landed)
      assert.equal(s.landed,Math.min(s.ferryDemand,s.capacity))
      assert.equal(s.waiting,i?r.profile.at(-1).one:r.profile.at(-1).junner)
    }
  }
})

test('Invalid time, people and capacity inputs fail explicitly',()=>{
  for(const [key,,value,min,max] of peakFields){
    assert.equal(peakDefaults[key],value)
    for(const v of [NaN,Infinity,null,min-1,max+1]) assert.throws(()=>runPeak({[key]:v}),RangeError)
  }
  for(const bad of [{oneGap:0.5},{people:1.2},{hours:0.26},{buses:1.5},{batchSize:0},{batchSize:1.5}])
    assert.throws(()=>runPeak(bad),RangeError)
})
