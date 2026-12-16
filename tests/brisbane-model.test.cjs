const {test}=require('node:test')
const assert=require('node:assert/strict')
const {simulateBrisbane,brisbaneDefaults,brisbaneCuts,fleetCuts,serviceCuts}=require('../public/brisbane-model.js')
const {fleetGroups}=require('../public/brisbane-fleet.js')
const {section}=require('../public/brisbane-links.js')

const short={start:'2027-01-01',deadline:'2027-02-01',reserve:7,
  lead:3,commission:2,pilot:1,cadence:4,drive:10,advance:5,launchGap:1,relaunch:3}

test('Three separate fleets, with service-only cuts excluded from passenger studies',()=>{
  assert.deepEqual(brisbaneCuts,[4.5,4,3.3,3,2.7,2.4,2.1,1.8])
  assert.deepEqual(serviceCuts,[1.5,1.2,1])
  assert.deepEqual(fleetGroups.map(g=>g.cuts),[[4.5,4],[3.3,3,2.7,2.4,2.1,1.8],[1.5,1.2,1]])
  assert.deepEqual(fleetCuts,fleetGroups.flatMap(g=>g.cuts))
  for(const group of fleetGroups)assert.ok(group.cuts.includes(group.diameter))
  for(const cut of serviceCuts)assert.throws(()=>section({cut}),RangeError)
  assert.throws(()=>simulateBrisbane({diameter:5}),RangeError)
})

test('Cut trials distinguish the clear bore, lining wall and excavation diameter',()=>{
  const studies=fleetCuts.map(diameter=>simulateBrisbane({...short,diameter}))
  assert.deepEqual(studies.map(s=>s.inner),[4.2,3.7,3,2.7,2.4,2.1,1.8,1.5,1.2,.9,.7])
  assert.deepEqual(studies.map(s=>s.outer),[4.44,3.94,3.24,2.94,2.64,2.34,2.04,1.74,1.44,1.14,.94])
  for(const s of studies){
    assert.ok(Math.abs(s.ringVolume-Math.PI*(s.inner+.12)*.12*s.pitch)<1e-9)
    assert.ok(Math.abs(s.area-Math.PI*s.diameter**2/4)<1e-9)
  }
  assert.throws(()=>simulateBrisbane({...short,diameter:2.5}),RangeError)
})

test('One pilot gates staggered assembly, commissioning and first production ring',()=>{
  const study=simulateBrisbane({...short,lines:2})
  const {daily,machines}=study
  assert.equal(study.pilotBuilt,'2027-01-04')
  assert.equal(study.pilotLaunch,'2027-01-06')
  assert.equal(study.gate,'2027-01-07')
  assert.equal(study.cutoff,'2027-01-25')
  assert.equal(machines[0].rings,0)
  assert.equal(daily[2].building,1)
  assert.equal(daily[3].built,1)
  assert.deepEqual(machines.slice(1,5).map(m=>[m.line,m.order,m.built,m.ready]),[
    [1,6,10,12],[2,8,12,14],[1,10,14,16],[2,12,16,18]
  ])
  assert.equal(daily[9].building,2)
  assert.equal(daily[9].serial,0)
  assert.equal(daily[10].commissioning,1)
  assert.equal(machines[1].launch,12)
  assert.equal(daily[12].rings,0)
  assert.equal(daily[13].rings,5)
  assert.equal(daily[14].drives,1)
  assert.equal(daily[14].relaunching,1)
  assert.equal(machines[1].starts[1],17)
})

test('Testing reserve protects the deadline and the line continues making whole TBMs',()=>{
  const a=simulateBrisbane()
  assert.equal(a.days,2030)
  assert.equal(a.cutoff,'2031-07-24')
  assert.equal(a.handover.serial,6)
  assert.equal(a.handover.building,1)
  assert.equal(a.handover.completeKm,30)
  assert.equal(a.handover.partialKm,2.7)
  assert.equal(a.final.serial,8)
  const b=simulateBrisbane({reserve:0})
  assert.deepEqual(a.daily,b.daily)
  assert.deepEqual(b.handover,b.final)
  assert.equal(simulateBrisbane({reserve:a.days}).handover.rings,0)
  const late=simulateBrisbane({...short,lead:32})
  assert.equal(late.final.built,0)
  assert.equal(late.final.building,1)
  assert.equal(late.final.rings,0)
  assert.equal(late.machines.length,1)
})

test('Manufacturing faster cannot bypass shared launch slots or crew limits',()=>{
  const plan=simulateBrisbane({...short,relaunch:1,drive:5,lines:4,launchGap:3,crews:1})
  const dates=plan.machines.flatMap(m=>m.starts).sort((a,b)=>a-b)
  assert.ok(dates.length>1)
  for(let i=1;i<dates.length;i++)assert.ok(dates[i]-dates[i-1]>=3)
  assert.ok(plan.daily.every(r=>r.digging<=1))
  assert.ok(plan.final.idle>0)
  assert.equal(plan.final.rings,dates.length*5)
  const noCrews=simulateBrisbane({...short,crews:0})
  assert.ok(noCrews.final.serial>0)
  assert.equal(noCrews.final.launches,0)
  assert.equal(noCrews.final.rings,0)
})

test('Each branch balances fleet, installed rings, supply capacities and material across repeated drives',()=>{
  for(const extra of [{},{diameter:3.3,drive:600},{diameter:1.8,drive:600},{moulds:4},{spoil:7.5},{plants:1}]){
    const study=simulateBrisbane({cadence:90,lines:2,launchGap:4,...extra})
    const {diameter,settings:s,daily,machines,final}=study
    assert.ok(study.inner<study.outer&&study.outer<diameter)
    for(const r of daily){
      assert.equal(r.built,r.pilot+r.serial)
      assert.equal(r.serial,r.digging+r.idle+r.commissioning)
      assert.ok(r.digging<=s.crews&&r.relaunching<=r.idle&&r.building<=s.lines)
      assert.equal(r.launches,r.drives+r.digging)
      assert.equal(r.segments,6*r.rings)
      assert.equal(r.rings,r.metres)
      assert.equal(r.drives*s.drive/1000,r.completeKm)
      assert.ok(r.partialKm>=0&&r.partialKm<=r.digging*s.drive/1000)
      assert.ok(r.rate<=study.ringRate&&r.rate<=study.spoilRate&&r.rate<=r.digging*s.advance)
      assert.ok(Math.abs(r.volume-Math.PI*(diameter/2)**2*r.metres)<1e-6)
      assert.ok(Math.abs(r.tonnes-r.volume*1.6*1.25)<1e-6)
    }
    assert.equal(final.rings,machines.reduce((n,m)=>n+m.rings,0))
    assert.equal(final.drives,machines.reduce((n,m)=>n+m.drives,0))
    const activeDays=daily.slice(0,-1).filter(r=>r.digging>0).length
    assert.ok(final.metres<=activeDays*Math.min(study.ringRate,study.spoilRate))
    assert.equal(Object.values(final.rollup).reduce((n,d)=>n+d,0),study.days)
    for(const m of machines){
      for(const [i,start] of m.starts.entries()){
        assert.ok(start>=m.ready)
        if(i)assert.ok(start-m.starts[i-1]>=Math.ceil(s.drive/s.advance)+s.relaunch)
      }
    }
  }
})

test('No lift from unavailable resources or invalid calendar and machine inputs',()=>{
  for(const key of ['spoil','plants','moulds','advance']){
    const s=simulateBrisbane({...short,[key]:0})
    assert.equal(s.final.rings,0)
  }
  for(const inputs of [{lines:0},{lines:1.5},{relaunch:-1},{advance:Infinity},{spoil:NaN},
    {start:'2028-02-30'},{reserve:32},{cadence:0},{diameter:7},{drive:1.1}]){
    assert.throws(()=>simulateBrisbane({...short,...inputs}),RangeError)
  }
  assert.equal(brisbaneDefaults.diameter,4.5)
})

test('Fractional work across consecutive shifts only counts once a full ring is installed',()=>{
  const study=simulateBrisbane({...short,advance:.25,crews:1})
  assert.equal(study.daily[15].rings,0)
  assert.equal(study.daily[16].rings,1)
  assert.equal(study.daily[17].rings,1)
  assert.equal(study.final.rings,4)
  assert.equal(study.final.completeKm,0)
  assert.equal(study.final.partialKm,.004)
})
