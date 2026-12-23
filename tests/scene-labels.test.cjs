'use strict'
// Labels in 3D scenes, the six cards on the home page and the way the Amity
// Point pipe runs. Luke found all three wrong on the live site.
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {seatLabels}=require('../public/scene-labels.js')
const {routes}=require('../public/reading-routes.js')
const {stops}=require('../public/tour-scenes.js')
const sites=require('../public/coast-sites.js')
const pump=require('../public/sand-pump.js')
const root=path.join(__dirname,'../public'),read=f=>fs.readFileSync(path.join(root,f),'utf8')
const near=(box,x,y)=>Math.hypot(x-Math.max(box[0],Math.min(box[2],x)),y-Math.max(box[1],Math.min(box[3],y)))
const meet=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1]

test('A label never covers its own part, another label, a button or the edge',()=>{
 let seed=7;const random=()=>(seed=(seed*16807)%2147483647)/2147483647
 for(const [w,h] of [[358,560],[558,890],[1100,900],[2400,1200]])for(let round=0;round<60;round++){
  const items=Array.from({length:3+Math.floor(random()*11)},()=>({x:random()*w,y:random()*h,keep:8+random()*60,w:50+random()*150,h:26,from:random()>.7?'side':undefined}))
  for(const p of items)if(random()>.5)p.seat=[p.x+(random()-.5)*160,p.y-random()*120]
  const zoom=[w-50,h*.4,w-8,h*.6],area={w,h,top:50,low:110,blocked:[zoom]},seats=seatLabels(items,area)
  assert.equal(seats.length,items.length)
  seats.forEach((s,i)=>{
   if(!s)return
   const {box}=s,p=items[i]
   assert.ok(near(box,p.x,p.y)>=p.keep,'covers its own part');assert.ok(!meet(box,zoom),'behind the zoom buttons')
   assert.ok(box[0]>=4.9&&box[1]>=50&&box[3]<=h-110,'outside the picture')
   seats.forEach((q,j)=>{if(q&&j>i)assert.ok(!meet(box,q.box),'two labels meet')})
  })
 }
})

test('A label uses the spot the scene suggests, keeps its seat and steers round machines',()=>{
 const area={w:800,h:600},one={x:400,y:300,keep:20,w:90,h:26},free=seatLabels([one],area)[0]
 assert.ok(free.box[3]<300,'above by default')
 const asked=seatLabels([{...one,seat:[430,230]}],area)[0];assert.ok(Math.abs((asked.box[0]+asked.box[2])/2-430)<.1)
 const beside=seatLabels([{...one,from:'side'}],area)[0];assert.ok(beside.box[0]>400||beside.box[2]<400)
 const crane={x:400,y:250,keep:34},round=seatLabels([one],{...area,avoid:[crane]})[0];assert.ok(near(round.box,crane.x,crane.y)>=crane.keep,'covers the crane')
 // The seat it had last time wins a close call, so labels do not flicker.
 assert.equal(seatLabels([{...one,last:1}],area)[0].seat,1)
 assert.equal(seatLabels([one],{...area,blocked:[[0,0,800,600]]})[0],null)
})

test('Both 3D viewers share one label system',()=>{
 for(const f of ['scene-player.js','amity-yard-view.js']){const s=read(f);assert.ok(s.includes("from './scene-labels.js'")&&s.includes('labels.place('),f);assert.doesNotMatch(s,/translate\('/,f+' places labels by hand')}
})

test('Home page cards open the island journey, not the site map',()=>{
 const names=stops.map(s=>s.id),nav=read('index.html').match(/<nav class="mapCards"[\s\S]*?<\/nav>/)[0]
 assert.equal(routes.length,6);assert.equal(new Set(routes.map(r=>r.stop)).size,6)
 for(const r of routes){assert.ok(names.includes(r.stop),r.title+' opens a stop that does not exist');assert.ok(nav.includes('href="island-tour.html#'+r.stop+'"'),r.title)}
 assert.doesNotMatch(nav,/site-map/)
 // They come in the same order as the journey, so people keep moving forward.
 const order=['ferry','bay','build','sand','energy','community'].map(id=>names.indexOf(routes.find(r=>r.id===id).stop));assert.deepEqual(order,[...order].sort((a,b)=>a-b))
})

test('The Amity Point pipe runs west from the pin to the sheltered side',()=>{
 for(const yard of ['claytons','reserve']){
  const {outlet,shaft}=pump.pumpPlan('point',yard);assert.deepEqual([shaft.x,shaft.z],[0,0])
  // Luke drew it 210 m west and 26 m north of the pin, to the edge of the wash.
  const drawn=Math.atan2(-26,-210),turn=Math.abs(Math.atan2(Math.sin(outlet.angle-drawn),Math.cos(outlet.angle-drawn)));assert.ok(turn<.05)
  assert.ok(outlet.length>170&&outlet.length<215);assert.ok(sites.shoreAt('point',outlet.x,outlet.z).d<16)
 }
 // The sand then goes south and west, along dry sand or shallow water.
 const {drift}=sites.coastSites.point
 drift.forEach(([x,z],i)=>{if(i)assert.ok(x<drift[i-1][0]&&z>drift[i-1][1]);assert.ok(sites.shoreAt('point',x,z).d<12)})
})
