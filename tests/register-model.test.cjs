const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {catalogue,threshold,batches,affected,changes}=require('../public/register-model.js')
const {stops,stopFor}=require('../public/tour-scenes.js')
const {sand,markets}=require('../public/tour-stories.js')

test('The register resolves both sides of a review and every scene dependency',()=>{
  for(const [id,p] of catalogue){
    assert.ok(!p.brief.startsWith('Add the purpose'),id)
    for(const peer of p.related)assert.ok(catalogue.get(peer)?.related.has(id),id+' and '+peer)
  }
  for(const scene of stops){
    for(const key of [scene.href.split('.')[0],...scene.related,'island-tour']){
      assert.ok(catalogue.get(key)?.scenes.some(s=>s.id===scene.id),scene.id+' via '+key)
    }
  }
  assert.ok(affected(['smbi-builder']).includes('island-tour'))
  assert.ok(!affected(['smbi-builder','island-tour']).includes('island-tour'))
})
test('The Brisbane production study links the public story and machine, staffing and funding reviews',()=>{
  const id='brisbane-2032',scene=stopFor('#brisbane')
  assert.equal(scene?.href,id+'.html#network')
  assert.ok(catalogue.get(id).scenes.some(s=>s.id===scene.id))
  const review=affected([id])
  for(const peer of ['island-tour','mallon-yard','tbm-section','workforce','business'])assert.ok(review.includes(peer),peer)
})
test('Small releases accumulate distinct pages, then the next review starts clean',()=>{
  const history=[['spoil'],['smbi-builder','gravity-battery'],['smbi'],['smbi']].map((pages,i)=>({pages,at:String(4-i)}))
  const {events,pending}=batches(history,3)
  assert.deepEqual(events.map(e=>e.system),[false,true,false,false])
  assert.deepEqual(pending,['spoil'])
  assert.equal(batches(history,1).events.every(e=>e.system),true)
  assert.deepEqual(changes('smbi',history,'2'),['smbi-builder'])
  assert.deepEqual(changes('smbi',history,'3'),[])
  for(const n of [0,-1,NaN,2.2,'n/a',catalogue.size+1])assert.equal(threshold(n),3)
  assert.equal(threshold('5'),5)
})
test('Journey covers the network, owner impact and shared costs before maintenance',()=>{
  const order=['bay','land','shared','service'].map(id=>stops.indexOf(stopFor(id)))
  // The order matters, not the count before it: Amity gained a second stop.
  assert.ok(order[0]>0);assert.deepEqual(order.map(i=>i-order[0]),[0,1,2,3])
  for(const id of ['bay/passengers','land/equity','shared/future','service/scan','crew/plan','power/network','site/north','export/inspect','export/training','products/court'])assert.ok(stopFor(id),id)
  assert.equal(sand.reduce((s,row)=>s+row[1],0),100)
  assert.deepEqual(stopFor('fund').views.map(v=>v.key),['ferry','bay','export'])
  assert.equal(stopFor('fund/export').views[2].link[1],'business.html#machine-cost')
  assert.equal(stopFor('fund/export').views[2].example[1],'business.html#partner')
})
test('Each international location has a shareable real area and distinct illustration',()=>{
  assert.equal(new Set(markets.map(m=>m.photo)).size,4)
  for(const m of markets){
    assert.equal(stopFor('export/'+m.id),stopFor('export'))
    assert.ok(m.area&&m.alt&&m.question)
    assert.ok(fs.readFileSync(path.join(__dirname,'../public',m.photo)).toString('ascii',8,12)==='WEBP')
  }
  assert.equal(stopFor('export/unknown'),undefined)
})
