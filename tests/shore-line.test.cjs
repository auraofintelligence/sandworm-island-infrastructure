'use strict'
// The green shore line: one tunnel behind the houses, with caps and pumps, on
// the shore as a satellite saw it at the end of 2026.
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const T=require('../public/three.min.js')
const line=require('../public/shore-line.js')
const route=require('../public/shore-route.js')
const data=require('../public/shore-data.js')
const {pins}=require('../public/amity-network.js')
const {local}=require('../public/tunnel-plan.js')
const {shoreNotes,...panel}=require('../public/shore-panel.js')
const read=name=>fs.readFileSync(path.join(__dirname,'../public',name),'utf8')
const {capPlan,spacing,pumpLimit,nearestOn,houseGap,isLand,inBush,ground}=line
const everySetting=[60,100,180,300].flatMap(gap=>[1,6,12].map(pumps=>capPlan(gap,pumps)))
const sceneSpot=pin=>{const [x,z]=local(pin);return [x-route.origin[0],z-route.origin[1]]}

test('The flat maps draw the same caps and pumps as the 3D plan',()=>{
 const {caps}=capPlan()
 assert.equal(route.mapCaps.length,caps.length)
 caps.forEach((c,i)=>{assert.ok(Math.abs(route.mapCaps[i].s-c.s)<.1);assert.equal(route.mapCaps[i].pump,c.pump)})
 assert.deepEqual(route.mapPumps.map(c=>c.pump),[1,2,3,4,5,6])
 // Pump 1 is on the ocean side, because waves carry the sand towards Toompany.
 assert.ok(route.mapPumps[0].x>route.mapPumps.at(-1).x+1000)
})

test('The line starts at Toompany and keeps clear of homes, trees and tight bends',()=>{
 const [x,z]=sceneSpot(pins.toompany),start=line.lineAt(0)
 assert.ok(Math.hypot(start.x-x,start.z-z)<2)
 assert.ok(line.length>2000&&line.length<2300)
 assert.ok(line.lineToHouse>20,'nearest traced house '+line.lineToHouse)
 assert.ok(line.tightest>250,'tightest bend '+line.tightest)
 for(let s=150;s<line.length;s+=25){const p=line.lineAt(s);assert.ok(inBush(p.x,p.z),'under the trees at '+s);assert.ok(nearestOn(line.bushLine,p.x,p.z).d>55,'room to move at '+s)}
})

test('Every cap stands on dry ground and its pipe ends on the beach, whatever the sliders say',()=>{
 for(const plan of everySetting){
  assert.equal(plan.caps.filter(c=>c.pump).length,plan.pumps)
  for(const c of plan.caps){
   assert.ok(isLand(c.x,c.z)&&inBush(c.x,c.z))
   assert.ok(c.above>.5,'cap '+c.n+' is '+c.above+' m above the highest tide')
   assert.ok(houseGap(c.x,c.z)>20)
   const o=c.outlet;assert.ok(isLand(o.x,o.z)&&!inBush(o.x,o.z),'outlet '+c.n+' of '+plan.count);assert.ok(o.gap>5);assert.ok(o.length<200)
   assert.ok(['state','road'].includes(c.land))
  }
 }
 assert.ok(everySetting.every(p=>p.pumps<=pumpLimit&&p.pumps<=p.count))
})

test('Pumps share the shore from the ocean side to Toompany with no gaps',()=>{
 for(const {live,fed} of everySetting){
  live.forEach((c,i)=>{assert.equal(c.pump,i+1);assert.ok(c.from>c.to);if(live[i+1])assert.equal(c.to,live[i+1].from)})
  assert.ok(fed>1100)
 }
 assert.ok(capPlan().fed>2200)
})

test('The lost beach on the maps adds up to what the page says',()=>{
 const ring=[...route.waterThen,...route.waterNow.slice().reverse()]
 let area=0;ring.forEach(([x,z],i)=>{const [u,v]=ring[(i+1)%ring.length];area+=x*v-u*z})
 const hectares=Math.abs(area)/2e4,said=route.gone.beach.town+route.gone.beach.ocean
 assert.ok(Math.abs(hectares-said)<2,hectares.toFixed(1)+' ha drawn, '+said+' ha said')
 // The trees moved about as far as the page says, and never seaward by much.
 const back=data.bushLine.filter(([x])=>x>-600&&x<1330).map(([x,z])=>nearestOn(data.was.bushLine,x,z).d)
 assert.ok(Math.abs(Math.max(...back)-route.gone.town.most)<10,'most '+Math.max(...back))
 // Nothing on the maps shows a shore the scene does not have.
 // The first 90 m at Toompany follow the traced photo, so allow a little more there.
 for(const [x,z] of route.waterNow){const {d}=nearestOn(data.shore,x,z);assert.ok(d<(x<-560?16:6),x+','+z+' is '+d.toFixed(1)+' m off')}
 for(const [x,z] of route.reefRow.flat())assert.ok(!isLand(x,z)&&nearestOn(data.shore,x,z).d>120)
})

test('The Amity Point pin is at the edge of the beach now, and the page says so',()=>{
 const [x,z]=sceneSpot(pins.point)
 assert.ok(nearestOn(data.bushLine,x,z).d<15);assert.ok(nearestOn(data.was.bushLine,x,z).d>25)
 assert.match(read('coast-panel.js'),/The beach has already reached this lid/)
 assert.match(read('shore-panel.js'),/pin is now at the edge of the beach/)
})

test('The notes hold real numbers and sources at both ends of the sliders',()=>{
 const tools={link:(url,text)=>'<a href="'+url+'">'+text+'</a>',sources:{satellite:'https://sat',study:'https://study'},rules:items=>items.join('')}
 for(const plan of everySetting)for(const cap of [plan.caps[0],plan.live[0]]){
  const text=Object.values(shoreNotes(plan,cap,tools)).join(' ')
  assert.doesNotMatch(text,/undefined|NaN|Infinity/);assert.match(text,/https:\/\/sat/);assert.match(text,/https:\/\/study/);assert.match(text,/Nothing here has been engineered or approved/)
 }
 assert.deepEqual(panel.refill,[900000,1500000])
 // One load every five minutes through the 4.5 m tunnel.
 assert.ok(panel.carried>1400&&panel.carried<1460)
})

test('The 3D shore holds every cap, pump and pipe, and the story runs from haul to check',async()=>{
 const {createShore}=await import('../public/shore-line-3d.js')
 const world=createShore(T,{gap:200,pumps:4,detail:.5}),{parts,plan}=world
 assert.equal(parts.shafts.length,plan.count);assert.equal(parts.pipes.length,4);assert.equal(parts.pumps.length,4)
 const drawn=new Set();world.scene.traverse(o=>drawn.add(o.name))
 for(const name of ['Ground and sea','Bush','House','Beach gone since 2022','Row of reef','Tunnel wall','Cut sand'])assert.ok(drawn.has(name),name)
 for(const [t,step] of [[.05,0],[.3,1],[.55,2],[.8,3],[.95,4]]){world.set({t,clock:t*world.seconds,view:'line'});assert.equal(world.state.step,step)}
 world.set({t:.55,clock:35,view:'ocean'});assert.ok(parts.bars.every(b=>b.m.visible));assert.ok(parts.marks.visible)
 world.set({t:.55,clock:35,view:'cap',cut:true});assert.ok(parts.section.visible&&!parts.ghost.visible&&!parts.marks.visible)
 // Lids sit on the ground, and the pumps park in the tunnel below them.
 for(const c of plan.live)assert.ok(Math.abs(world.height(c.x,c.z)-c.y)<.05)
 world.set({t:.3,clock:20,cut:true,view:'cap'});parts.pumps.forEach((m,i)=>assert.ok(Math.hypot(m.position.x-plan.live[i].x,m.position.z-plan.live[i].z)<.5&&m.position.y===line.level))
})

test('Every Amity map draws the green line, and no total counts it',()=>{
 for(const file of ['amity-atlas.js','tunnel-studio.js','command-centre.js'])assert.match(read(file),/drawShore\(ctx,/,file)
 assert.match(read('tour-straddie.js'),/shoreMarkup\(/)
 const {amityStudy}=require('../public/amity-network.js')
 assert.ok(!amityStudy(T).routes.some(r=>r.amity==='shore'))
 assert.match(read('tunnel-studio.html'),/data-phase-view="shore"/)
 assert.match(read('qsat-credits.txt'),/shore-strip\.jpg[\s\S]*modified Copernicus Sentinel data 2022 and 2026/)
})

test('The ground in the scene is low at the beach and rises behind the trees',()=>{
 const p=line.lineAt(1328);assert.ok(ground(p.x,p.z)>3)
 for(const [x,z] of data.shore.slice(8,-8))assert.ok(Math.abs(ground(x,z))<.4)
})
