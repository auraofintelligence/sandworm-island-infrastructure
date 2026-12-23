const test=require('node:test')
const assert=require('node:assert/strict')
const {haulRoute,shuttle,settings}=require('../public/amity-study.js')
const query=(arm='point',yard='claytons',metres='2041')=>new URLSearchParams({arm,yard,metres})

test('Studio hands off one coastal branch length without opening the receiving bay',()=>{
 const params=query()
 params.set('tonnes','72.5')
 params.set('receive','300')
 const route=haulRoute(params,'#amity-haul')
 assert.deepEqual(route,{from:'82 Claytons Road',to:'Amity Point Erosion Control',metres:2041})
 const c=Object.fromEntries(settings.map(([key,,value])=>[key,value]))
 const result=shuttle({...c,length:route.metres,batch:Number(params.get('tonnes'))})
 assert.equal(result.sent,0)
 assert.equal(result.held,72.5)
 assert.deepEqual(haulRoute(query('toompany','reserve','1'),'#amity-haul'),{from:'South reserve yard',to:'Toompany Erosion Control',metres:1})
 assert.equal(haulRoute(query('reef','reserve','100000'),'#amity-haul').metres,100000)
})

test('Missing, ambiguous or invalid route data leaves the standalone example unchanged',()=>{
 assert.equal(haulRoute(query(),'#amity'),null)
 for(const key of ['arm','yard','metres']){
  const missing=query(),duplicate=query()
  missing.delete(key)
  duplicate.append(key,duplicate.get(key))
  assert.equal(haulRoute(missing,'#amity-haul'),null)
  assert.equal(haulRoute(duplicate,'#amity-haul'),null)
 }
 for(const value of ['','0','-2','2.5','100001','3e4','500m','0x20']){
  assert.equal(haulRoute(query('point','reserve',value),'#amity-haul'),null)
 }
 for(const value of ['sports','transfer','__proto__','constructor','<script>']){
  assert.equal(haulRoute(query(value),'#amity-haul'),null)
  assert.equal(haulRoute(query('reef',value),'#amity-haul'),null)
 }
})
