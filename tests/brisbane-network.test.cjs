const {test}=require('node:test')
const assert=require('node:assert/strict')
const {areas}=require('../public/brisbane-areas.js')
const {fleetCuts}=require('../public/brisbane-model.js')
const {network,point}=require('../public/brisbane-network.js')
const {stopFor}=require('../public/tour-scenes.js')

test('Brisbane uses distinct links and a single distance basis for maps and studies',()=>{
  const {places,edges,km}=network()
  assert.equal(places.size,124)
  assert.equal(edges.length,162)
  assert.equal(new Set(edges.map(({from,to})=>[from,to].sort().join('|'))).size,edges.length)
  for(const name of places){
    const [x,y]=point(areas[name])
    assert.ok(x>=0&&y>=0&&x<=2040&&y<=1860,name)
  }
  for(const {cut,length,layer} of edges){
    assert.ok(length>0&&fleetCuts.includes(cut))
    assert.equal(layer,cut>=4?1:cut>=1.8?2:3)
  }
  const grouped=[1,2,3].map(i=>network(i).km)
  assert.ok(Math.abs(km-grouped.reduce((a,b)=>a+b,0))<1e-8)
  assert.deepEqual([km,...grouped].map(n=>Math.round(n*1000)),[350765,113456,172086,65223])
})
test('Island futures link to each option and the public funding stop avoids guessed payouts',()=>{
  const products=stopFor('products')
  assert.deepEqual(products.views.map(v=>v.key),['erosion','land','oysters','fish','surf','wave','tide','tech','industry','paving','court'])
  for(const {key} of products.views)assert.equal(stopFor('#products/'+key),products)
  const tidal=products.views.find(v=>v.key==='tide')
  assert.equal(tidal.tag,'Amity · No Turbines')
  assert.doesNotMatch(JSON.stringify([products,stopFor('power')]).replace(tidal.tag,''),/turbine/i)
  assert.doesNotMatch(JSON.stringify(stopFor('fund')),/\$\d|\d+%|orders paid|island share/i)
})
