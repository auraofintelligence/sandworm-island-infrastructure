const test=require('node:test')
const assert=require('node:assert/strict')
const {benchmark,passengerUse,mountBenchmark}=require('../public/brisbane-benchmark.js')
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7, a+' != '+b)
// Synthetic arithmetic fixtures only. The public form starts with no prices.
const caseA={km:2,basis:'km',road:12000,bores:2,civil:4,systems:2,stations:2000,fleet:1500,allowance:500}

test('A route mile counts once for two bores and one comparator lane',()=>{
  const a=benchmark(caseA)
  close(a.miles,2/1.609344)
  assert.equal(a.metres,4000)
  assert.equal(a.build,24000)
  assert.equal(a.difference,0)
  assert.equal(a.ceiling,4)
  close(a.laneRate,12000*1.609344)
  close(a.laneRate,a.routeRate)
  const b=benchmark({...caseA,basis:'mile',road:a.laneRate,civil:3.5})
  close(b.lane,a.lane)
  close(b.difference,2000)
  close(benchmark({...caseA,civil:5}).difference,-4000)
  // Doubling distance leaves lump sums unchanged.
  close(benchmark({...caseA,km:4}).build,44000)
})

test('Unknown inputs do not become zero and a ceiling needs no civil quote',()=>{
  assert.equal(benchmark({km:1}).lane,null)
  assert.equal(benchmark({km:1}).build,null)
  for(const key of ['stations','systems','fleet','allowance','civil','bores']){
    const b=benchmark({...caseA,[key]:NaN})
    assert.equal(b.build,null)
    assert.equal(b.difference,null)
    assert.equal(b.ceiling,key==='civil'?4:null)
  }
  assert.equal(benchmark({...caseA,road:0}).laneRate,null)
  assert.equal(benchmark({...caseA,bores:1.2}).routeRate,null)
  assert.equal(benchmark({...caseA,road:1}).ceiling,null)
  assert.equal(benchmark({...caseA,road:4000}).ceiling,0)
  for(const km of [0,-1,NaN,Infinity,null])assert.equal(benchmark({km}),null)
})

test('Lifetime cost per passenger-km depends on actual load and annual use independently',()=>{
  const use={seats:1000,load:50,annual:10,renewals:100}
  assert.deepEqual(passengerUse(300,10,use),{movement:5000,perKm:.1})
  assert.equal(passengerUse(300,10,{...use,load:25}).perKm,.2)
  assert.equal(passengerUse(null,10,use).perKm,null)
  assert.equal(passengerUse(300,10,{...use,load:0}).perKm,null)
  assert.equal(passengerUse(300,10,{...use,load:101}),null)
  assert.equal(passengerUse(300,0,use),null)
})

test('The mounted form starts unpriced and can take another selected network length',()=>{
  const controls={},outputs={}
  const host={
    set innerHTML(markup){
      for(const [,key,attrs] of markup.matchAll(/<input [^>]*name="(\w+)"([^>]*)>/g)){
        const value=attrs.match(/value="(.+?)"/)?.[1]||''
        controls[key]={value,get valueAsNumber(){return this.value===''?NaN:+this.value}}
      }
      assert.ok(markup.includes('<select name="basis">'))
      controls.basis={value:'mile'}
      for(const [,key] of markup.matchAll(/data-(\w+)/g))outputs['[data-'+key+']']={}
    },
    elements:{namedItem:key=>controls[key]},
    querySelector(selector){return selector==='.bb-sheet'?this:outputs[selector]}
  }
  const setDistance=mountBenchmark(host,12)
  const text=key=>outputs['[data-'+key+']'].textContent
  assert.equal(controls.km.value,'12')
  assert.equal(text('road'),'Unpriced')
  assert.equal(text('route'),'Unpriced')
  for(const [key,input] of Object.entries(controls)){
    if(!['km','bores','basis'].includes(key))assert.equal(input.value,'')
  }
  for(const [key,value] of Object.entries(caseA))controls[key].value=String(value)
  host.oninput()
  assert.match(text('compare'),/Equal/)
  setDistance(4)
  assert.match(text('compare'),/4,000 below/)
  controls.systems.value=''
  host.oninput()
  assert.equal(text('route'),'Unpriced')
  assert.equal(text('ceiling'),'Unpriced')
})
