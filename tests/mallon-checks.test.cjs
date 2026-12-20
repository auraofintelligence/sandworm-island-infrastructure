const test=require('node:test')
const assert=require('node:assert/strict')
const {createRun,linerOrder,ledger,advance,binVolume}=require('../public/mallon-production.js')
const {checkYard,checkedAdvance,binMarkers}=require('../public/mallon-checks.js')
const room={sand:3000,residue:3000}
const trial=(options={})=>createRun(linerOrder({diameter:4.5,metres:100,lead:34,...options}))

test('a day jump cannot pass a full bunker even between events',()=>{
 for(const [yieldPercent,index] of [[90,1],[10,0]]){
  const s=trial({yield:yieldPercent})
  assert.match(checkedAdvance(s,1440),/storage full/)
  const report=checkYard(s)
  assert.ok(Math.abs(report.bins[index].volume-binVolume)<1e-6)
  assert.ok(s.t<1440)
  assert.equal(checkedAdvance(s,Infinity,room),'')
  assert.equal(s.done,s.plan.rings)
  assert.deepEqual(checkYard(s,room).faults,[])
 }
})
test('insufficient sand, binder or grout stops at booking and resumes with stock',()=>{
 for(const [key,limit,message] of [['supply',3,/dry tonnes/],['binderLimit',1,/Binder short/],['groutLimit',0,/Grout short/]]){
  const s=trial()
  assert.match(checkedAdvance(s,Infinity,{...room,binder:300,grout:100,[key]:limit}),message)
  assert.equal(s.done,0)
  assert.equal(checkedAdvance(s,Infinity,{...room,supply:2000,binder:300,grout:100,binderLimit:100,groutLimit:20}),'')
  assert.equal(s.done,s.plan.rings)
 }
})
test('same mould and same berth cannot be occupied twice and bad mass cannot pass',()=>{
 const s=trial()
 advance(s,s.next)
 const [one,two]=s.active
 two.bay=one.bay;two.bed=one.bed
 assert.match(checkYard(s).stop,/mould/)
 one.stage=two.stage='stock';one.slot=two.slot=one.buffer=two.buffer=0
 assert.match(checkYard(s).stop,/berth/)
 const good=trial()
 const a=ledger(good)
 assert.match(checkYard(good,{}, {...a,wet:1}).stop,/wet sand/)
 assert.match(checkYard(good,{}, {...a,recovered:1}).stop,/Dry solids/)
 assert.match(checkYard(good,{}, {...a,volume:1}).stop,/Mixed volume/)
})
test('complete two-machine trial conserves each stream across shifts',()=>{
 const s=trial({machines:2,hours:10,workDays:5})
 assert.equal(checkedAdvance(s,Infinity,room),'')
 const a=ledger(s)
 assert.equal(s.done,s.plan.rings)
 assert.ok(Math.abs(a.wet-a.dryReceived*1.25)<1e-7)
 assert.ok(Math.abs(a.dryReceived-s.reuse-a.reject-a.surplus)<1e-7)
})
test('missing recipes stay visible and implausible dry mass or belt rates block the clock',()=>{
 const s=trial({curedDensity:2.35})
 assert.match(checkYard(s,{binder:1600}).stop,/exceed the cured mass/)
 assert.match(checkYard(s,{groutLimit:0}).stop,/dose/)
 assert.ok(checkYard(s).unknown.includes('Binder dose missing.'))
 while(Number.isFinite(s.next)&&!s.active.some(j=>j.stage==='install'))advance(s,s.next)
 s.d.wetRate=1
 const before=s.t
 assert.match(checkedAdvance(s,Infinity,room),/wet return capacity/)
 assert.equal(s.t,before)
})
test('3D capacity frames match bunker positions and signal full, warning and unknown',()=>{
 const T=require('../public/three.min.js')
 const g=new T.Group()
 const mark=binMarkers(T,g)
 mark([{fill:.8},{fill:1}],true)
 assert.deepEqual(g.children.map(o=>o.position.x),[6.9,12.4])
 assert.deepEqual(g.children.map(o=>o.material.color.getHex()),[0xffcb60,0xff6138])
 mark([{fill:null},{fill:0}],false)
 assert.ok(g.children.every(o=>!o.visible))
 assert.equal(g.children[0].material.color.getHex(),0xdddddd)
})
