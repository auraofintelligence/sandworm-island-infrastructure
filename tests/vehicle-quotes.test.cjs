const test=require('node:test')
const assert=require('node:assert/strict')
const {quoteTotals,vehicleQuotes}=require('../public/vehicle-quotes.js')
const {dispatchPods}=require('../public/pod-dispatch.js')

const road={pods:4,served:15,asked:15,kWh:30}
const rail={pods:2,served:15,asked:15,kWh:20}
const quotes={car:80,roadway:50,pod:120,track:100,power:.25}

test('all prices start unknown and an explicit zero remains a valid quote',()=>{
 const blank=quoteTotals(road,rail,2500,{car:'',pod:'  ',power:null})
 for(const k of ['cars','pods','difference','parity','carPower','podPower'])assert.equal(blank[k],null)
 const free=quoteTotals(road,rail,2500,{car:'0',roadway:0,pod:0,track:0,power:'0'})
 for(const k of ['cars','pods','difference','parity','carPower','podPower'])assert.equal(free[k],0)
})

test('installed quotes already cover both directions and energy is separate from capital',()=>{
 const r=quoteTotals(road,rail,2500,quotes)
 assert.deepEqual(r,{km:2.5,cars:445,pods:490,difference:-45,parity:91.25,carPower:7.5,podPower:5,differentService:false})
 const parity=quoteTotals(road,rail,2500,{...quotes,car:r.parity,power:''})
 assert.equal(parity.difference,0)
 assert.equal(parity.carPower,null)
 assert.equal(parity.podPower,null)
 assert.equal(quoteTotals(road,rail,2500,{...quotes,car:100}).difference,35)
})

test('parity can guide the first car quote and identifies an unaffordable road even without vehicles',()=>{
 const pending=quoteTotals(road,rail,2500,{...quotes,car:''})
 assert.equal(pending.cars,null)
 assert.equal(pending.difference,null)
 assert.equal(pending.parity,91.25)
 assert.ok(quoteTotals(road,rail,2500,{...quotes,roadway:200}).parity<0)
 const idle=quoteTotals({...road,pods:0,served:0,kWh:0},rail,2500,quotes)
 assert.equal(idle.parity,null)
 assert.equal(idle.differentService,true)
 assert.equal(idle.carPower,0)
})

test('a dispatch replay uses the simulated fleet and grid energy including empty travel',()=>{
 const request=at=>({from:0,to:1,n:1,kind:'local',at,by:at+60})
 const day=dispatchPods([0],[request(500),request(620)])
 assert.ok(day.emptyMetres>0)
 const r=quoteTotals(day,day,1000,{power:.32})
 assert.equal(r.carPower,Math.round(day.kWh*32)/100)
 assert.equal(r.carPower,r.podPower)
 assert.equal(r.difference,null)
})

test('invalid prices and lengths never produce a cost or a false claim of parity',()=>{
 for(const price of [NaN,Infinity,-1,'bad',false,1e18]){
  assert.throws(()=>quoteTotals(road,rail,2500,{...quotes,car:price}),RangeError)
 }
 for(const distance of [NaN,-1,Infinity])assert.throws(()=>quoteTotals(road,rail,distance,quotes),RangeError)
})

test('the panel keeps quotes across days and reveals the service warning only when needed',()=>{
 const inputs=Object.keys(quotes).map(name=>({name,value:'',validity:{valid:true}}))
 const result={},warning={}
 const host={
  classList:{add(){}},
  querySelectorAll:()=>inputs,
  querySelector:s=>s.endsWith('result')?result:warning,
  addEventListener(key,fn){this[key]=fn}
 }
 const panel=vehicleQuotes(host)
 panel.update(road,rail,2500)
 assert.doesNotMatch(result.textContent,/A\$/)
 for(const input of inputs)input.value=String(quotes[input.name])
 host.input()
 assert.match(result.textContent,/A\$445/)
 assert.ok(warning.hidden)
 panel.update({...road,pods:5,served:12},rail,2500)
 assert.match(result.textContent,/A\$525/)
 assert.equal(warning.hidden,false)
 assert.match(warning.textContent,/12 passenger trips/)
 assert.equal(inputs[0].value,'80')
})
