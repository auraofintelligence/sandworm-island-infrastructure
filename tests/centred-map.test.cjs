'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {islandMap,refreshDraft,yardVariant,centralPoint}=require('../public/mallon-route.js')
const {straddieStart}=require('../public/straddie-start.js')
const {local}=require('../public/tunnel-plan.js')
const line=(map,name)=>map.lines.find(l=>l.name===name)

test('The public map runs through Centred Mallon North, with both branches meeting there',()=>{
  const map=islandMap()
  assert.equal(yardVariant(line(map,'Dunwich')),'central')
  for(const name of ['Dunwich','Bummiera line','Airport line']){
    const stop=line(map,name).points.find(p=>p.name==='Mallon Street North')
    const [x,z]=local([stop.lon,stop.lat])
    assert.ok(Math.hypot(x-centralPoint[0],z-centralPoint[1])<.01,name)
    assert.ok(!line(map,name).points.some(p=>p.name.includes('Park & Ride')),name)
  }
  assert.equal(map.lines.length,straddieStart().lines.length)
})
test('An untouched older draft moves to the current map and an edited one is left alone',()=>{
  assert.deepEqual(refreshDraft(straddieStart()).lines,islandMap().lines)
  const edited=straddieStart()
  line(edited,'Airport line').points[1].lon+=.0001
  assert.equal(refreshDraft(edited),edited)
})
test('Public maps ask for the current map instead of the archived V11 lines',()=>{
  for(const file of ['tour-straddie','command-centre'])assert.doesNotMatch(fs.readFileSync('public/'+file+'.js','utf8'),/straddieStart/,file)
  assert.match(fs.readFileSync('public/tunnel-studio.js','utf8'),/function startingMap\(\)\{const data=islandMap\(\)/)
})
