'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const T=require('../public/three.min.js')
const {hubStudies,hubsFor,hubButtons,hubNotes,caution}=require('../public/amity-hubs.js')

test('82 Claytons Road and Reserve South each reach every station, alone or together',()=>{
  const [a,b]=hubStudies(T)
  assert.deepEqual([a.yard,b.yard],['claytons','reserve'])
  const ends=s=>s.routes.map(r=>[r.amity,r.path.at(-1).x.toFixed(2),r.path.at(-1).z.toFixed(2)])
  assert.deepEqual(ends(a),ends(b))
  assert.equal(a.routes.length,4)
  assert.notDeepEqual(a.routes[0].path[0],b.routes[0].path[0])
  assert.deepEqual(hubsFor('both'),['claytons','reserve'])
  assert.deepEqual(hubsFor('reserve'),['reserve'])
  assert.equal(hubButtons('both').split('<button').length,4)
})
test('Every map with the choice says who owns the land and that nothing is agreed',()=>{
  assert.match(hubNotes.claytons,/Anglican Diocese owns/)
  assert.match(hubNotes.reserve,/public land/)
  assert.match(caution,/guesswork[\s\S]*No owner, council or agency has agreed/)
  for(const f of ['amity-panel','tunnel-studio','tour-straddie']){
    const js=fs.readFileSync('public/'+f+'.js','utf8')
    assert.ok(js.includes('hubNotes')&&js.includes('caution'),f)
  }
})
