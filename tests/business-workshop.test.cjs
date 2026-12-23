const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {workshop,workshopRows,buildThreshold,mountWorkshop}=require('../public/business-workshop.js')
const {priceMachine}=require('../public/business-pricing.js')

test('In-house workshop uses crew weeks, one quarter of testing and a partial plate order',()=>{
 const s=workshop(24)
 assert.equal(s.sheets,24)
 assert.equal(s.plate,34278.11)
 assert.equal(s.wages,653721.60)
 assert.equal(s.subtotal,687999.71)
 assert.equal(s.labour.reduce((t,x)=>t+x.quantity,0),11*24*38+2*6*38)
 assert.equal(workshop(16).subtotal,470092.51)
 assert.equal(workshop(36).subtotal,1014860.51)
 assert.equal(workshop(24,{extra:10}).labour[0].rate,53.68)
 assert.equal(workshop(24,{extra:-1}),null)
 assert.equal(workshop(24,{hours:NaN}),null)
 assert.equal(workshop(24,{length:0}),null)
 assert.deepEqual(workshopRows(s).at(-2),['Machine total','Unknown'])
 const bill=priceMachine(4.5,Object.fromEntries(s.labour.map(l=>[l.key,l])))
 assert.equal(bill.priced,5)
 assert.equal(bill.prototype,null)
 assert.equal(bill.repeat,null)
})

test('Make or buy compares whole machines and counts tooling once',()=>{
 const cost=(oneOff,repeat,cut=4.5)=>({oneOff,repeat,cut})
 assert.deepEqual(buildThreshold(cost(201,10),cost(100,30)),{first:6,last:null})
 assert.deepEqual(buildThreshold(cost(200,10),cost(100,30)),{first:5,last:null})
 assert.deepEqual(buildThreshold(cost(100,30),cost(200,10)),{first:1,last:5})
 assert.deepEqual(buildThreshold(cost(100,10),cost(100,10)),{first:1,last:null})
 assert.equal(buildThreshold(cost(101,10),cost(100,10)).first,null)
 assert.equal(buildThreshold(cost(100,20),cost(101,10)).first,null)
 assert.equal(buildThreshold(cost(100,20),cost(100,null)),null)
 assert.equal(buildThreshold(cost(100,20),cost(100,20,3)),null)
})

test('Crew transfer honours the location, cut and existing rows',t=>{
 const html=fs.readFileSync('public/business.html','utf8')
 const element=()=>({append(){},replaceChildren(){},setAttribute(){},style:{},addEventListener(){},querySelector:()=>({})})
 const nodes=Object.fromEntries([...html.matchAll(/ id="([^"]+)"/g)].map(m=>[m[1],element()]))
 for(const [name,value] of [['hours',38],['extra',0],['length',6]])Object.assign(nodes['crew-'+name],{validity:{valid:true},valueAsNumber:value})
 const buttons=[16,24,36].map(value=>({...element(),value}))
 const original=globalThis.document
 globalThis.document={getElementById:id=>nodes[id],createElement:element,querySelectorAll:()=>buttons}
 t.after(()=>{if(original===undefined)delete globalThis.document;else globalThis.document=original})
 for(const l of workshop(24).labour)for(const key of ['qty','rate','origin','source'])nodes[l.key+'-'+key]={value:key==='origin'?'Unknown':''}
 const {cut,fabrication}=nodes
 cut.value='4.5';fabrication.value='mainland';nodes['design-source'].value='Drawing rev 1'
 mountWorkshop({cut,locationPicker:fabrication,update(){}})
 nodes['apply-crew'].onclick()
 assert.equal(nodes['fabricate-rate'].value,'')
 cut.value='1';fabrication.value='island'
 nodes['apply-crew'].onclick()
 assert.equal(nodes['fabricate-rate'].value,'')
 cut.value='4.5'
 nodes['apply-crew'].onclick()
 assert.equal(nodes['fabricate-rate'].value,49.28)
 assert.equal(nodes['design-rate'].value,'')
 buttons[0].onclick()
 nodes['apply-crew'].onclick()
 assert.equal(nodes['fabricate-qty'].value,3648)
})

test('Dunwich business copy matches the 4.5 m model and preserves the legacy comparison',()=>{
 const T=require('../public/three.min.js')
 const {straddieStart,gumpiLoop}=require('../public/straddie-start.js')
 const {supply,yardInputs}=require('../public/loop-supply.js')
 const length=require('../public/tunnel-plan.js').trace(T,gumpiLoop()).length
 const d={...yardInputs(length,straddieStart().dig),diameter:4.5}
 const one=supply(d,1,12)
 const html=fs.readFileSync('public/business.html','utf8')
 assert.doesNotMatch(html,/\bt\/h\b/)
 for(const run of [one,supply(d,2,12),supply({...d,wetRate:120},1,12)]){
  assert.ok(html.includes((run.end/1440).toFixed(2)+' days'))
 }
 assert.match(html,/92\.53 days/)
 const dry=one.p.dry*length
 assert.equal(Math.round(dry),85992)
 assert.equal(Math.round(.8*dry-one.p.volume*one.p.rings),59362)
})
