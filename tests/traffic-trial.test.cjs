const test=require('node:test')
const assert=require('node:assert/strict')
const {defaults,runTraffic,podFit,loads,landing,loopMetres,sensitivity}=require('../public/traffic-trial.js')
const {sizes}=require('../public/pod-service.js')
test('The commuter envelope is checked on a bend before dispatch',()=>{
  assert.ok(podFit(defaults).ok)
  for(const bore of [1,1.5,2,2.5,3,3.3,4]){
    const r=runTraffic({bore})
    assert.equal(r.fit.ok,false)
    assert.equal(r.plan.length,0)
    assert.ok(r.pending>0)
  }
  assert.ok(runTraffic({bore:4.1,clear:4}).fit.ok)
  assert.ok(!runTraffic({bend:10}).fit.ok)
  for(const length of [3,4.5,6]){
    const r=runTraffic({length})
    assert.equal(r.services[0].capacity,sizes[length].seats)
    assert.equal(r.services[1].capacity,2)
  }
  assert.throws(()=>runTraffic({fleet:Infinity}))
  assert.throws(()=>runTraffic({parking:-2}))
  assert.throws(()=>runTraffic({waste:2.4}))
})
test('Each circulation reserves both legs and off-line bays without overlapping jobs',()=>{
  for (const s of [{},{stop:'one',interval:21,merge:28,berths:1},{fleet:55,parking:60,waste:2000,turn:1,merge:5,interval:5},{people:0,waste:0,turn:0}]) {
    const c={...defaults,...s}, r=runTraffic(s)
    const booked=new Map()
    function reserve(key,start,end){
      if(!booked.has(key))booked.set(key,[])
      for(const [a,b] of booked.get(key))assert.ok(end<=a||start>=b,key)
      booked.get(key).push([start,end])
    }
    let km=0
    for(const [i,t] of r.plan.entries()){
      const w=t.id==='waste',p=r.charging[i]
      assert.ok(t.loading>=0 && t.home<=3600)
      assert.ok(w?t.loading>=r.cutoff:t.home<=r.cutoff)
      assert.ok(p.plug>=t.home)
      if(c.waste)assert.equal(p.point===c.chargers-1,w)
      reserve('charge'+p.point,p.plug,p.ready)
      reserve('track',t.launch,t.launch+r.gap)
      reserve('track',t.release,t.release+r.gap)
      reserve('bay'+t.a,t.loading,t.launch)
      reserve('destination'+t.b,t.arrival,t.release)
      reserve(t.id+t.pod,t.loading,p.ready)
      km+=(w?landing[c.stop]:loopMetres-landing[c.stop])/1000
    }
    assert.ok(Math.abs(km-r.emptyKm)<1e-6)
    assert.ok(r.peakCharging<=c.chargers)
    assert.equal(r.slots,2*r.plan.length)
    assert.equal(r.plan.length+r.pending,r.services.reduce((n,s)=>n+s.jobs,0))
    for (const sv of r.services){
      const lifted=r.plan.filter(x=>x.id===sv.id).reduce((n,x)=>n+x.load,0)
      assert.equal(sv.served,lifted)
      assert.ok(lifted<=c[sv.id])
    }
  }
})
test('The depot can cap throughput and a dedicated waste period cannot carry passengers',()=>{
  const a=runTraffic({fleet:8,parking:8}),b=runTraffic({fleet:120,parking:8})
  assert.deepEqual(a.plan,b.plan)
  assert.ok(runTraffic({fleet:1}).pending>runTraffic({fleet:16}).pending)
  const onlyWaste=Object.fromEntries(loads.map(([name])=>[name,0]))
  assert.equal(runTraffic(onlyWaste).pending,0)
  const r=runTraffic({...onlyWaste,waste:130})
  assert.equal(r.cargo,130)
  assert.equal(r.plan.length,2)
  assert.equal(r.passengers,0)
  assert.ok(r.plan.every(t=>t.loading>=2700))
  assert.equal(sensitivity(defaults)[0].extra,0)
})
test('mixed pods accelerate from rest at both ends and reserve slots using the selected speed',()=>{
 const base=runTraffic()
 assert.deepEqual([base.speed,base.out,base.back],[36,89,270])
 assert.equal(runTraffic({speed:1}).plan.length,0)
 const quick=runTraffic({speed:100}),top=runTraffic({speed:120})
 assert.ok(quick.out<base.out&&quick.back<base.back)
 assert.equal(top.legs[0].peakKmh,100.8)
 assert.equal(top.out,56)
 assert.equal(top.legs[1].peakKmh,120)
 for(const run of [base,quick,top,runTraffic({speed:120,stop:'one'})]){
   assert.ok(run.plan.length)
   for(const t of run.plan){
     assert.equal(t.arrival-t.launch,run.out)
     assert.equal(t.home-t.release,run.back)
   }
 }
 for(const speed of [0,121,NaN])assert.throws(()=>runTraffic({speed}),RangeError)
})
