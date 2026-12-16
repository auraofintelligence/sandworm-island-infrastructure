const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {model,defaults,worksCoverage}=require('../public/business-model.js')
const {packages,fleetCuts,priceMachine,pricingRows,forecastCSV}=require('../public/business-pricing.js')

test('No prototype estimate, sale, monthly charge or island transfer is supplied',()=>{
 const html=fs.readFileSync('public/business.html','utf8')
 for(const id of [...Object.keys(defaults).filter(k=>defaults[k]===null),'sprint','prototype','yard','works','dig','risk']){
   const input=html.match(new RegExp('<input[^>]+id="'+id+'"[^>]*>'))?.[0]
   assert.ok(input,id)
   assert.doesNotMatch(input,/ value=/,id)
 }
 const empty=model()
 assert.equal(empty.cash,null)
 assert.equal(empty.overhead,null)
 assert.equal(empty.straddie,null)
 assert.equal(worksCoverage(empty,1,1),null)
 assert.deepEqual(empty.rows,[])
 assert.ok(empty.missing.includes('cost'))
 for(const cut of fleetCuts){
   const bill=priceMachine(cut)
   assert.equal(bill.priced,0)
   assert.equal(bill.delivered,null)
   assert.equal(bill.prototype,null)
 }
 assert.throws(()=>priceMachine(5),RangeError)
})

test('Separate first-machine, island repeat and export costs use quantities once each',()=>{
 const entries=Object.fromEntries(packages.flatMap(([, ,lines])=>lines.map(([id])=>[id,{quantity:0}])))
 Object.assign(entries,{
   steel:{quantity:.75,rate:100,source:'Ref 01'},
   fabricate:{quantity:3,rate:20,origin:'Australian'},
   machine:{quantity:4,rate:25},
   freight:{quantity:2,rate:5},
   assembly:{quantity:1.5,rate:30},
   drive:{quantity:1,rate:11,origin:'Imported'},
   design:{quantity:10,rate:35},
   tooling:{quantity:1,rate:100},
   prove:{quantity:2,rate:25},
   ship:{quantity:2,rate:5},
   site:{quantity:3,rate:10},
   warranty:{quantity:1,rate:5}
 })
 const bill=priceMachine(4.5,entries)
 assert.equal(bill.documented,1)
 assert.equal(bill.priced,bill.items.length)
 assert.equal(bill.repeat,301)
 assert.equal(bill.oneOff,500)
 assert.equal(bill.prototype,801)
 assert.equal(bill.delivery,45)
 assert.equal(bill.delivered,346)
 const r=model({price:.001,cost:bill.delivered/1e6,overheadMonths:0,metres:0})
 assert.equal(r.machineCosts,.000346)
 assert.equal(r.cash,.000654)
 assert.equal(r.straddie,null)
 assert.equal(r.direct,null)
 assert.equal(r.contracts[0].paid,r.contracts[0].site+2)
 assert.equal(r.accepted,0)
 assert.equal(r.feeReceipts,0)
 assert.equal(r.supportCosts,0)
})

test('Incomplete scopes suppress only the totals that depend on them',()=>{
 const entries=Object.fromEntries(priceMachine(1).items.map(i=>[i.key,{quantity:1,rate:1}]))
 delete entries.design
 let bill=priceMachine(1,entries)
 assert.equal(bill.prototype,null)
 assert.ok(bill.delivered>0)
 entries.design={quantity:1,rate:1}
 delete entries.ship.rate
 bill=priceMachine(1,entries)
 assert.equal(bill.delivered,null)
 assert.ok(bill.prototype>0)
 for(const quantity of [undefined,null,'',-1,NaN]){
   entries.steel={quantity,rate:2}
   assert.equal(priceMachine(1,entries).repeat,null)
 }
})

test('Shared overhead is charged only once over the selected inclusive period',()=>{
 for(const sites of [0,1,4]){
   const r=model({sites,cost:1,price:2,metres:0,overheadStart:15,overheadMonths:3,burden:.01})
   assert.equal(r.overhead,.03)
   assert.deepEqual(r.rows.filter(row=>row.overhead).map(row=>row.month),[15,16,17])
   assert.equal(r.cash,sites-.03)
   assert.equal(r.patient,null)
 }
 assert.equal(model({sites:0,overheadMonths:0}).cash,0)
 assert.equal(model({sites:0,overheadStart:60,overheadMonths:1,burden:.1}).cash,-.1)
 assert.throws(()=>model({overheadStart:60,overheadMonths:2}),RangeError)
 assert.throws(()=>model({overheadMonths:1.5}),RangeError)
 assert.throws(()=>model({reservePct:101}),RangeError)
 const order={cost:1,price:2,metres:1,overheadMonths:0}
 assert.deepEqual(model(order).missing,['rate','fee','support'])
 const partial=model({...order,rate:1,fee:0,support:0,claims:0,reservePct:10,share:50})
 assert.equal(partial.straddie,.45)
 assert.equal(partial.direct,null)
})

test('Source notes are exported literally alongside unknown amounts and origins',()=>{
 const bill=priceMachine(1,{assembly:{quantity:2,rate:7,origin:'Australian',source:' =CMD("1")'}})
 const csv=forecastCSV(pricingRows(bill))
 assert.ok(csv.includes('Australian'))
 assert.ok(csv.includes('"\'=CMD(""1"")"'))
 assert.ok(csv.includes('Unpriced'))
 assert.ok(!/NaN|undefined|null/.test(csv))
})
