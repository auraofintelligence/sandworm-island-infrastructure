const test=require('node:test')
const assert=require('node:assert/strict')
const {trialHours, labPlan, labSheet}=require('../public/lining-lab.js')

test('Cure time comes from the Dunwich comparison and invalid links fall back to the example',()=>{
  assert.equal(trialHours('11.5'),11.5)
  for(const x of [null,undefined,'0','-1','Infinity','10001','bad'])assert.equal(trialHours(x),8)
})
test('Independent batches need separate samples at each destructive strength test',()=>{
  const plan=labPlan(8,28,3,3)
  assert.equal(plan.perAge,18)
  assert.equal(plan.specimens.length,36)
  assert.equal(new Set(plan.specimens.map(row=>row[0])).size,36)
  assert.deepEqual(plan.specimens[0],['R-1-P-1','Reference',1,'Proposed lift',8])
  assert.deepEqual(plan.specimens.at(-1),['G-3-L-3','Geopolymer',3,'Later strength',672])
  const [header,...rows]=labSheet(plan).trim().split('\r\n')
  assert.equal(rows.length,36)
  assert.match(header,/Compressive strength \(MPa\)/)
  assert.ok(rows.every(row=>row.split(',').length===header.split(',').length && /^,+$/.test(row.split(',').slice(5).join(','))))
})
test('Reject reversed ages and incomplete or excessive batches',()=>{
  for (const row of [[24,1,2,3],[48,1,2,3],[0,1,2,3],[8,2,1.5,3],[8,28,3,0],[8,28,20,11],[8,28,21,2]])assert.equal(labPlan(...row),null)
  assert.equal(labPlan(12.5,7,4,2).specimens.length,32)
})
