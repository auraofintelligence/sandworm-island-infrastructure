const {test}=require('node:test')
const assert=require('node:assert/strict')
const {dispatch}=require('../public/brisbane-dispatch.js')
const {hop}=require('../public/brisbane-links.js')

const study=options=>dispatch({
  metres:600,lanes:1,population:1000,uptake:2,share:75,interval:5,mode:'clock',...options
})
const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-9,actual+' vs '+expected)

test('The steady timetable includes the return leg and both end dwells',()=>{
  const a=study()
  near(a.ride,80+1/3)
  near(a.cycle,2*a.ride+40)
  near(a.minInterval,a.cycle)
  assert.equal(a.requested,300)
  assert.equal(a.interval,300)
  assert.equal(a.capacity,12)
  assert.deepEqual([a.demand,a.peak,a.quiet],[20,15,5])
  assert.deepEqual([a.served,a.unmet,a.empty,a.emptyReturn],[17,3,7,7])
  assert.equal(a.meetsDemand,false)
  assert.equal(a.meetsInterval,true)
})

test('Requests serve the busier end and match riders on returns when possible',()=>{
  const a=study({mode:'request'})
  assert.equal(a.interval,240)
  assert.equal(a.capacity,15)
  assert.deepEqual([a.served,a.unmet,a.empty,a.emptyReturn],[20,0,10,10])
  assert.equal(a.meetsDemand,true)
  const balanced=study({mode:'request',share:50,interval:1})
  assert.equal(balanced.interval,360)
  assert.equal(balanced.empty,0)
  assert.equal(balanced.meetsInterval,false)
  assert.equal(balanced.meetsDemand,true)
})

test('The second wall doubles the throughput ceiling even if every return is empty',()=>{
  for(const mode of ['clock','request']){
    const settings={mode,uptake:3,share:100,interval:2}
    const one=study(settings),two=study({...settings,lanes:2})
    near(one.maxCapacity,hop(600,{lanes:1}).seatsHour)
    near(one.capacity,one.maxCapacity)
    near(one.interval,one.minInterval)
    near(one.emptyReturn,one.capacity)
    near(one.unmet,30-one.maxCapacity)
    assert.equal(one.meetsDemand,false)
    assert.equal(one.meetsInterval,false)
    near(two.maxCapacity,2*one.maxCapacity)
    near(two.minInterval,one.minInterval/2)
    near(two.empty,30)
    assert.equal(two.meetsDemand,true)
    assert.equal(two.meetsInterval,true)
  }
})

test('No riders means no request service, while an empty timetable still circulates',()=>{
  const a=study({population:0,mode:'request'})
  assert.equal(a.interval,null)
  assert.deepEqual([a.capacity,a.served,a.unmet,a.empty],[0,0,0,0])
  assert.equal(a.meetsDemand,true)
  const b=study({uptake:0})
  assert.equal(b.empty,24)
  assert.equal(b.emptyReturn,12)
  const c=study({interval:0})
  assert.equal(c.interval,c.minInterval)
  assert.equal(c.meetsInterval,false)
})

test('Departures balance on both walls across load levels and desired intervals',()=>{
  for(const mode of ['clock','request'])for(const lanes of [1,2])
    for(const share of [50,62.5,100])for(const interval of [0,1,3,12])
      for(const uptake of [0,.15,2.8,40,100]){
        const a=study({mode,lanes,share,interval,uptake})
        near(a.served+a.unmet,a.demand)
        near(a.served+a.empty,2*a.capacity)
        assert.ok(a.interval===null||a.interval>=a.minInterval)
        assert.ok(a.capacity<=a.maxCapacity)
        assert.equal(a.meetsDemand,a.unmet===0)
        if(mode==='request')near(a.empty,a.emptyReturn)
      }
})

test('Reject invalid inputs rather than silently choosing another service',()=>{
  for(const row of [{metres:0},{lanes:3},{lanes:undefined},{mode:'express'},
    {population:-1},{population:NaN},{uptake:-1},{uptake:101},{share:49},{share:101},
    {interval:-1},{interval:'3'},{interval:Infinity}])
    assert.throws(()=>study(row),RangeError)
})

const {branchPlan}=require('../public/brisbane-dispatch.js')
test('Selection respects the requested space, timetable, reversible travel and funding',()=>{
 const timed=branchPlan()
 assert.equal(timed.start.first,3)
 assert.equal(timed.start.shape.lanes,2)
 const small=branchPlan({cut:2.7})
 assert.equal(small.preview.shape.lanes,1)
 assert.equal(small.start.first,3)
 assert.equal(branchPlan({}, {funded:1}).start,undefined)
 const quiet=branchPlan({}, {mode:'request',funded:1})
 assert.equal(quiet.start.first,2.4)
 assert.equal(quiet.start.shape.lanes,1)
 near(quiet.start.volume,Math.PI*1.2**2*600)
 assert.equal(branchPlan({height:1.2},{mode:'request'}).start.first,2.1)
 assert.equal(branchPlan({height:.9},{mode:'request'}).start,undefined)
 assert.equal(branchPlan({width:.60,height:1},{mode:'request'}).start.first,1.8)
 assert.equal(branchPlan({}, {mode:'request',population:2000}).start.shape.lanes,2)
 assert.equal(branchPlan({}, {mode:'request',population:5000}).start,undefined)
 assert.equal(branchPlan({}, {mode:'request',population:0}).start,undefined)
 assert.equal(branchPlan({}, {mode:'clock',interval:10}).start,undefined)
 assert.throws(()=>branchPlan({}, {funded:0}),RangeError)
})