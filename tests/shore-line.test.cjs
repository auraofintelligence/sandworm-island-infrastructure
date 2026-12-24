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
 assert.equal(parts.shafts.length,plan.count);assert.equal(parts.pipes.length,4)
 const drawn=new Set();world.scene.traverse(o=>drawn.add(o.name))
 for(const name of ['Ground and sea','Bush','House','Beach gone since 2022','Row of reef','Tunnel wall','Cut sand'])assert.ok(drawn.has(name),name)
 for(const [t,step] of [[.05,0],[.3,1],[.55,2],[.8,3],[.95,4]]){world.set({t,clock:t*world.seconds,view:'line'});assert.equal(world.state.step,step)}
 world.set({t:.55,clock:35,view:'ocean'});assert.ok(parts.bars.every(b=>b.m.visible));assert.ok(parts.marks.visible)
 world.set({t:.55,clock:35,view:'cap',cut:true});assert.ok(parts.section.visible&&!parts.ghost.visible&&!parts.marks.visible)
 for(const c of plan.live)assert.ok(Math.abs(world.height(c.x,c.z)-c.y)<.05,'lids sit on the ground')
})

// Luke asked for the funnel instead of a pump on a trolley. A trolley blocks the
// tunnel, and the carriers would have nowhere to drop their sand.
test('Every cap has a funnel and pumps under the road, and nothing parks in the tunnel',async()=>{
 const {createShore}=await import('../public/shore-line-3d.js'),{pumpPlan}=await import('../public/sand-pump.js')
 const {pit,road,floor}=pumpPlan('toompany'),world=createShore(T,{gap:200,pumps:4,detail:.5}),{parts,plan}=world,cap=plan.live[1],shut=plan.caps.find(c=>!c.pump&&!world.next.includes(c)),names=group=>{const all=new Set();group.traverse(o=>all.add(o.name));return all}
 let now=cap;world.focus=()=>now
 // Over ten seconds, carriers stop at a cap in use, drop their sand and move on.
 const spots=[],levels=[];let fell=0
 for(let i=0;i<=240;i++){
  world.set({t:.4,clock:20+i*.05,cut:true,view:'cap'});const room=parts.rooms.get(cap.n),[a,b]=parts.carts.map(c=>c.group.position)
  assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>4.5,'carriers never touch');fell+=room.grains.visible;levels.push(room.surface);spots.push([a.x,a.z])
 }
 assert.ok(fell>20&&fell<200);assert.ok(levels.every(y=>y>pit.bottom&&y<pit.top));assert.ok(Math.max(...levels)-Math.min(...levels)>.3)
 assert.ok(spots.some(([x,z])=>Math.hypot(x-cap.x,z-cap.z)<.1)&&spots.some(([x,z])=>Math.hypot(x-cap.x,z-cap.z)>20),'nothing parks')
 for(const name of ['Funnel','Pump','Spare pump','Seawater pipe'])assert.ok(names(parts.rooms.get(cap.n).group).has(name),name)
 // Both pumps sit below the road.
 for(const {g} of parts.rooms.get(cap.n).pumps){const box=new T.Box3().setFromObject(g,true);assert.ok(box.max.y<road-1&&box.min.y>floor-.05)}
 // A shut cap has the same room, but carriers roll over it and its pump rests.
 now=shut;for(let i=0;i<=240;i++){world.set({t:.4,clock:20+i*.05,cut:true,view:'cap'});assert.ok(!parts.rooms.get(shut.n).grains.visible)}
 assert.ok(names(parts.rooms.get(shut.n).group).has('Funnel'))
 // When the beach changes, the next cap takes over.
 now=world.next[1];let moved=0;for(let i=0;i<=240;i++){world.set({t:.87,clock:20+i*.05,cut:true,view:'cap'});moved+=parts.rooms.get(now.n).grains.visible}
 assert.ok(moved>20);world.set({t:.4,clock:20,view:'line'});for(const r of parts.rooms.values())assert.equal(r.group.visible,false)
 assert.doesNotMatch(read('shore-line-3d.js')+read('shore-line.js')+read('shore-panel.js')+read('coast-view.js'),/on a carrier'|rides along the tunnel|parks under/)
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
test('Every pump has one name and one number, on every map and in every note',async()=>{
 const {shoreNotes}=await import('../public/shore-panel.js'),plan=capPlan(),tools={link:()=>'',sources:{},rules:()=>''}
 // Until 24 December 2026 working pumps were counted 1 to 6 from the ocean side while
 // the lids were counted 1 to 20 from Toompany, so "Pump 5" stood at spot 6.
 assert.deepEqual(plan.caps.map(c=>c.n),plan.caps.map((_,i)=>i+1));assert.ok(plan.caps.every((c,i,a)=>!i||c.s>a[i-1].s))
 for(const c of plan.caps){const text=Object.values(shoreNotes(plan,c,tools)).join(' ').replace(/<[^>]*>/g,' ');assert.doesNotMatch(text,/\bcaps?\b/i);for(const [,n] of text.matchAll(/Pump (\d+)/g))assert.equal(+n,plan.lowest.n)}
 const view=read('coast-view.js');assert.match(view,/live\.map\(c=>\(\{text:'Pump '\+c\.n/);assert.doesNotMatch(view,/'Cap '|Open cap|Open a cap/)
 for(const file of ['amity-atlas.js','tunnel-studio.js'])assert.match(read(file),/mapPumps[\s\S]{0,60}'Pump '\+c\.n/)
 for(const file of ['tunnel-studio.html','amity-panel.js','tour-scenes.js','updates.html'])assert.doesNotMatch(read(file),/with caps|the caps|covered caps|[Tt]ap a cap/)
})

// Luke asked on 24 December 2026 for the full animation at every pump, and for it to
// follow when someone moves a pump or the line.
test('Every pump on the line opens the full pump scene, with the tunnel running through',async()=>{
 const {createPump}=await import('../public/sand-pump-3d.js'),{pumpPlan}=await import('../public/sand-pump.js'),{pumpSite,squares}=await import('../public/shore-pump.js'),plan=capPlan()
 for(const c of plan.caps){
  const site=pumpSite(plan,c.n),p=pumpPlan(site);assert.ok(Math.abs(p.outlet.length-c.outlet.length)<.01);assert.ok(p.beach>.4&&p.beach<1.2&&p.motor>=p.run.power*1.25,'pump '+c.n)
  for(const w of [site.near,site.far])for(const [x,z] of [[0,0],site.outlet])assert.ok(x>w.west+8&&x<w.west+w.width-8&&z>w.north+8&&z<w.north+w.height-8,'pump '+c.n+' is in its picture')
 }
 for(const s of squares)assert.ok(fs.existsSync(path.join(__dirname,'../public/images/coast-works/shore',s+'.webp')),s)
 for(const n of [1,10,16]){
  const world=createPump(T,pumpSite(plan,n),{detail:.5}),at=t=>{world.set({t,clock:t*60,cut:true});const p=world.parts.carrier.position;return [p.x,p.z]},[a,b]=[at(.02),at(.09)]
  // Loads come in one way and the empty carrier drives on out the other.
  assert.ok(a[0]*b[0]+a[1]*b[1]<0,'carriers roll through pump '+n);world.set({t:.5,cut:false})
 }
})
test('Moved pumps keep their order, a bent line stays behind the trees, and links bring both back',async()=>{
 const {bendLine,slidePump,limits}=await import('../public/shore-move.js'),{home}=line,plan=capPlan(),past=plan.caps[9]
 const {caps}=capPlan(100,6,{moved:{6:slidePump(plan,6,past.x,past.z)}});assert.ok(caps[5].moved&&caps[5].s>plan.caps[5].s&&caps[5].s<=caps[6].s-line.nearestPumps+1)
 assert.equal(bendLine(home,0,0,0),home)
 for(let i=1;i<home.grips.length;i++){const g=home.grips[i];assert.ok(line.treesOn(bendLine(home,i,g.x,g.z-400)).d>=limits.trees-.01,'grip '+i);const q=bendLine(home,i,g.x-6,g.z+8).grips[i];assert.ok(Math.hypot(q.x-g.x+6,q.z-g.z-8)<.5,'grip '+i+' stays under the finger')}
 assert.ok(Math.abs(route.readLine(route.lineCode(home)).length-home.length)<2);for(const bad of ['','junk','1.2_3.4'])assert.equal(route.readLine(bad),null)
 assert.deepEqual(route.readMoved(route.movedCode({6:.2931})),{6:.2931})
})
