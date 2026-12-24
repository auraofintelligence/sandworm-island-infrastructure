'use strict'
// How much sand a tunnel gives, uses and can carry. One size sits behind every
// Amity view, so these also check that the pages agree with each other.
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const T=require('../public/three.min.js')
const {cut,bore,clearRadius}=require('../public/amity-size.js')
const {comparison}=require('../public/mallon-production.js')
const {islandMap}=require('../public/mallon-route.js')
const {trace}=require('../public/tunnel-plan.js')
const {amityStudy}=require('../public/amity-network.js')
const {pumpPlan,lostEachYear}=require('../public/sand-pump.js')
const sand=require('../public/sand-budget.js')
const {boreFacts,tidy}=require('../public/bore-control.js')
const read=file=>fs.readFileSync(path.join(__dirname,'../public',file),'utf8')
const near=(a,b,by)=>assert.ok(Math.abs(a-b)<=by,a+' is not within '+by+' of '+b)

test('Amity digs with the same machine as the rest of the island',()=>{
 // The main machine cuts 14 ft and leaves a wall 13.5 ft across. Same shape here.
 assert.equal(cut,4.5);near(bore/cut,13.5/14,.002);near(clearRadius*2/bore,comparison().inner/comparison().outer,1e-9)
 for(const yard of ['claytons','reserve'])for(const t of amityStudy(T,yard).routes)assert.equal(t.diameter??cut,cut,t.amity)
 // A shipping container's corners need a circle 3.56 m across.
 assert.ok(clearRadius*2>3.56+.2)
})

test('Sand in equals sand out: walls, washed fines and what is left for the beach',()=>{
 for(let size=sand.bores.min;size<=sand.bores.max+1e-9;size+=sand.bores.step){
  const m=sand.perMetre(size),b=sand.budget(size,1000)
  near(m.dug,Math.PI*size*size/4,1e-9);near(m.walls+m.washed+m.left,m.dug,1e-9)
  assert.ok(m.left>0&&m.left<m.dug&&m.walls<m.concrete*1.2)
  near(b.left,m.left*1000,1e-6);near(b.months/12*lostEachYear,b.left,1e-6)
 }
 const five=sand.perMetre(cut).left/sand.perMetre(2).left
 assert.ok(five>4.8&&five<5.3,'about five times the sand of a 2 m tunnel')
})

test('The slider carries the same load as the drawn pump, and the island total matches the map',()=>{
 near(sand.skipLoad(cut),pumpPlan('toompany').load,.05)
 near(sand.islandMetres,islandMap().lines.reduce((n,l)=>n+trace(T,l).length,0),700)
 for(const show of ['dig','carry'])for(const size of [sand.bores.min,2,3.2,cut])for(const metres of [[4262],[4262,3891]]){
  const {facts,text}=boreFacts(size,{metres,show});assert.doesNotMatch(facts+text,/undefined|NaN|Infinity/);assert.match(facts,/m³/)
 }
 assert.match(boreFacts(cut,{metres:[4262]}).text,/1\.6 million m³/);assert.equal(tidy(52741),'52,700');assert.equal(tidy(1614727),'1.6 million')
})

test('One size is shared, stays inside its limits and tells every view',()=>{
 const seen=[],off=sand.onBore(size=>seen.push(size))
 sand.setBore(2);sand.setBore(2);sand.setBore(99);sand.setBore(-1);off();sand.setBore(3)
 assert.deepEqual(seen,[2,sand.bores.max,sand.bores.min]);assert.equal(sand.boreNow(),3);sand.setBore(sand.bores.start)
 const drawing=sand.boreSketch(cut);assert.match(drawing,/role="img"/);assert.doesNotMatch(drawing,/NaN/)
 // The routes and the pumps both show it.
 assert.match(read('tunnel-studio.html'),/id="acRouteBore"/);assert.match(read('coast-panel.js'),/id=\\?"acPumpBore/)
})
