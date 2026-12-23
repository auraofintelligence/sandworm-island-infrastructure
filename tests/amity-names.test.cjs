'use strict'
// Station names come from Luke's December 2026 map. They are his to change.
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const T=require('../public/three.min.js')
const {armLabels,yardNames,amityStudy}=require('../public/amity-network.js')
const names={reef:'Amity Reef Loading Station',point:'Amity Point Erosion Control',toompany:'Toompany Erosion Control',sports:'Sandy Sports Amity'}

test('Every Amity station keeps the name on the original map',()=>{
  assert.equal(yardNames.claytons,'82 Claytons Road')
  for(const yard of ['claytons','reserve']){
    const {project}=amityStudy(T,yard)
    for(const [key,name] of Object.entries(names)){
      assert.equal(armLabels[key],name)
      assert.equal(project.lines.find(l=>l.amity===key).points.at(-1).name,name)
    }
  }
  assert.equal(amityStudy(T).project.lines.find(l=>l.amity==='reef').points[0].name,'82 Claytons Road')
})
test('Maps read the shared names instead of typing a shorter one',()=>{
  for(const file of ['amity-atlas','amity-panel','amity-map','amity-study','tour-straddie','tunnel-studio']){
    const js=fs.readFileSync('public/'+file+'.js','utf8')
    assert.doesNotMatch(js,/'(?:Reef loading|Toompany|82 Claytons|82 Claytons Rd|Trial yard|Reserve yard)'/,file)
  }
})
