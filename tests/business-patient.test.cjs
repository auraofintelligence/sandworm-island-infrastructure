const {test}=require('node:test')
const assert=require('node:assert/strict')
const {model}=require('./business-fixture.cjs')
const {worksCoverage}=require('../public/business-model.js')
const {totals}=require('../public/business-register.js')

test('A zero fund share keeps the original island allocation entirely in direct works',()=>{
 const r=model()
 assert.equal(r.inputs.patientShare,0)
 assert.equal(r.straddie,1.75)
 assert.equal(r.patient,0)
 assert.equal(r.direct,1.75)
 assert.equal(worksCoverage(r,12000,10000).metres,145)
})

test('Split the island share only after priority claims, reserve and fleet retention',()=>{
 const r=model({claims:1,patientShare:25})
 assert.equal(r.claimsPaid,1)
 assert.equal(r.reserve,1.2)
 assert.equal(r.retained,1.4)
 assert.equal(r.straddie,1.4)
 assert.equal(r.patient,.35)
 assert.equal(r.direct,1.05)
 assert.equal(r.direct+r.patient,r.straddie)
 assert.equal(r.claimsPaid+r.reserve+r.retained+r.patient+r.direct,r.cash)
 assert.deepEqual(worksCoverage(r,10000,1000),{later:10,metres:105,percent:10.5})
 assert.equal(totals([]).paid,0)
 assert.deepEqual(r.rows,model().rows)
})

test('All patient capital leaves zero direct works and never changes the payment ledger',()=>{
 const r=model({patientShare:100})
 assert.equal(r.patient,1.75)
 assert.equal(r.direct,0)
 assert.deepEqual(worksCoverage(r,12000,1000),{later:12,metres:0,percent:0})
 assert.equal(totals([]).distribution,0)
})

test('No allocation is available without surplus, or while orders remain open',()=>{
 for(const opts of [{sites:0},{price:0},{delay:22},{claims:5},{claims:99},{share:0}]){
   const r=model({...opts,patientShare:75})
   assert.equal(r.patient,0)
   assert.equal(r.direct,0)
   assert.ok(r.claimsPaid<=r.surplus)
 }
 for(const opts of [{claims:-1},{patientShare:-1},{patientShare:101},{patientShare:NaN}])assert.throws(()=>model(opts))
 assert.equal(worksCoverage(model(),0,5),null)
})
