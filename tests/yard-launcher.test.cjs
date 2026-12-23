const {test}=require('node:test')
const assert=require('node:assert/strict')
const T=require('../public/three.min.js')
const {amityStudy}=require('../public/amity-network.js')
const {planYard}=require('../public/amity-yard.js')
const {turn,indexes,launchFrame}=require('../public/yard-launcher.js')
const gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])

test('turntable crosses north by the short arc',()=>{
 assert.equal(turn(359,1),2)
 assert.equal(turn(1,359),-2)
})

for(const yard of ['claytons','reserve'])test(yard+' · align the cutter on each drive and keep the fixed conveyor connected',()=>{
 const study=amityStudy(T,yard,'bend')
 const p=planYard(study,'point')
 const targets=indexes(p,study.routes)
 assert.deepEqual(targets.map(t=>t.key).sort(),['point','reef','sports','toompany'])
 const before=JSON.stringify(p.parts)
 for(const target of targets){
  const f=launchFrame(p,target.bearing,.2,target)
  const {x,z}=target.route.sample(f.front+f.advance)
  assert.ok(gap(f.nose,[x-p.site.origin[0],z-p.site.origin[1]])<.001)
  assert.equal(launchFrame(p,target.bearing+1,.2,target),null)
 }
 for(let a=0;a<360;a++){
  const f=launchFrame(p,a)
  assert.ok(Math.abs(gap(f.rear,p.axis.origin)-p.site.spec.pit/2)<.001)
  assert.ok(gap(f.rear,p.axis.origin)<=p.parts.table.radius+.001)
  assert.ok(gap(f.ring[0],f.lift)<.001)
  assert.ok(gap(f.ring.at(-1),p.paths.belt[0])<.001)
 }
 assert.equal(JSON.stringify(p.parts),before)
 assert.equal(launchFrame({...p,issues:['blocked']},0),null)
})
