'use strict'
// The reef terminal and the two sand pumps at Amity. These hold the rules
// that matter on site: things fit, reach, float and stay clear of the ramp.
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const T=require('../public/three.min.js')
const {pins,armLabels}=require('../public/amity-network.js')
const sites=require('../public/coast-sites.js')
const reef=require('../public/reef-terminal.js')
const pump=require('../public/sand-pump.js')
const {createTerminal,blockPieces}=require('../public/reef-terminal-3d.js')
const {createPump}=require('../public/sand-pump-3d.js')
const {makeCast}=require('../public/reef-cast.js')
const {terminalNotes,pumpNotes}=require('../public/coast-panel.js')
const {partnerModel,example}=require('../public/business-partner.js')
const {hypot,PI}=Math
const root=path.join(__dirname,'../public'),v=new T.Vector3()
const points=(mesh,visit)=>{mesh.updateWorldMatrix(true,false);const a=mesh.geometry.attributes.position;for(let i=0;i<a.count;i++)visit(v.fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld))}

test('Every station keeps Luke’s pin and name, and the lift stays close to it',()=>{
 for(const key of ['reef','toompany','point']){
  assert.deepEqual(sites.coastSites[key].pin,pins[key]);assert.equal(sites.coastSites[key].name,armLabels[key])
  for(const w of ['near','far'])assert.ok(fs.existsSync(path.join(root,sites.coastSites[key][w].file)))
 }
 assert.ok(reef.terminalPlan().fromPin<=10.01)
 // People stand on dry ground, outside the barrier.
 for(const w of createTerminal(T,{detail:.5}).parts.people){const {x,z}=w.root.position;assert.ok(sites.isLand('reef',x,z)&&!sites.within(reef.closedArea,x,z),'person at '+[x,z])}
 for(const key of pump.pumpSites)for(const w of createPump(T,key,{detail:.5}).parts.crew){const {x,z}=w.root.position;assert.ok(sites.isLand(key,x,z),key+' person at '+[x,z])}
 for(const key of pump.pumpSites)assert.deepEqual([pump.pumpPlan(key).shaft.x,pump.pumpPlan(key).shaft.z],[0,0])
})

test('The twelve pieces travel in order, fit the 2 m tunnel and rebuild the Mallon block',()=>{
 assert.deepEqual(reef.loads.flatMap(l=>l.pieces),[...Array(12).keys()])
 assert.ok(Math.max(...reef.loadTonnes)<3.5)
 const made=blockPieces(T),clear=reef.clearRadius
 for(const load of reef.loads){
  assert.equal(load.pieces.length,load.at.length)
  load.pieces.forEach((n,i)=>{const {mesh}=made[n];mesh.position.set(0,reef.bedLevel+load.at[i][1],load.at[i][0]);points(mesh,p=>{assert.ok(hypot(p.y,p.z)<clear-.1);assert.ok(p.y>reef.bedLevel-1e-3);assert.ok(Math.abs(p.x)<1.75)})})
 }
 const block=new T.Group();for(const {mesh,home} of made){mesh.position.copy(home.position);mesh.quaternion.copy(home.turn);block.add(mesh)}
 const a=new T.Box3().setFromObject(block,true),b=new T.Box3().setFromObject(makeCast(T),true)
 for(const k of ['min','max'])for(const d of ['x','y','z'])assert.ok(Math.abs(a[k][d]-b[k][d])<.06,k+d)
})

test('The barge floats clear of the rocks and the ramp, or fits between the guide piles',()=>{
 const plan=reef.terminalPlan(),{point,ramp}=reef.berths
 assert.ok(plan.draft>.4&&plan.draft<1.1)
 for(const [x,z] of reef.bargeRing(point)){
  assert.ok(!sites.isLand('reef',x,z));assert.ok(sites.shoreAt('reef',x,z).d>1.8)
  assert.ok(sites.seabed('reef',x,z)<-plan.draft-1.5)
  assert.ok(reef.lanePiles.flat().every(([a,b])=>hypot(x-a,z-b)>12))
 }
 const at=([x,z])=>{const dx=x-ramp.x,dz=z-ramp.z,c=Math.cos(ramp.turn),s=Math.sin(ramp.turn);return [dx*c+dz*s,-dx*s+dz*c]}
 for(const pile of reef.lanePiles.flat()){const [s,across]=at(pile);if(Math.abs(s)<reef.barge.length/2)assert.ok(Math.abs(across)>reef.barge.beam/2+.17+.1,'pile '+pile)}
 // A finished block passes through the slot with room to spare.
 const {diameter}=require('../public/reef-cast.js').reefCast
 assert.ok(diameter<reef.barge.slot-.5&&diameter<reef.barge.opening-.5)
})

test('The crane reaches every nest and keeps every load behind the barrier or over the water',()=>{
 const plan=reef.terminalPlan()
 for(const far of Object.values(plan.reach))assert.ok(far<reef.craneLimit-.8)
 const world=createTerminal(T,{detail:.5}),bed=[[-9,18],[26,13],[28,24],[-7,31]],ends=[reef.barrier[0],reef.barrier.at(-1)]
 for(const [x,z] of ends)assert.ok(sites.shoreAt('reef',x,z).d<1.6,'the barrier meets the water')
 for(const berth of ['point','ramp']){
  world.setBerth(berth);let last=null
  for(let i=0;i<=6000;i++){
   const t=i/6000;world.set({t,clock:0});const tip=world.at.tip()
   if(last)assert.ok(hypot(...tip.map((q,d)=>q-last[d]))<1.9,berth+' crane jumps at '+t);last=tip
   const seen=world.state.carry;if(seen&&seen.u>.16&&seen.u<.94){const p=world.at.piece();assert.ok(hypot(p[0]-tip[0],p[2]-tip[2])<.12,berth+' load hangs from the hook at '+t)}
   const c=world.state.carry
   if(c&&c.u>.151&&c.u<.949){
    const p=world.at.piece(),top=Math.max(0,sites.groundHeight('reef',p[0],p[2]))
    assert.ok(p[1]>top+.2,'load above the ground')
    if(berth==='point')assert.ok(!sites.within(bed,p[0],p[2]),'load over the ramp at '+t)
    // The whole piece, not just its middle. Water counts, open ground does not.
    for(let a=0;a<8;a++){const x=p[0]+1.7*Math.cos(a*PI/4),z=p[2]+1.7*Math.sin(a*PI/4);assert.ok(sites.within(reef.closedArea,x,z)||!sites.isLand('reef',x,z)||sites.shoreAt('reef',x,z).d<.5,berth+' load outside the barrier at '+t)}
   }
  }
 }
})

test('The finished block starts in a nest and ends on the seabed, clear of the hull',()=>{
 const world=createTerminal(T,{detail:.5}),block=world.parts.boat.group.getObjectByName('Finished block 1'),box=()=>new T.Box3().setFromObject(block,true)
 world.set({t:.5});assert.ok(box().min.y>world.parts.boat.deck)
 world.set({t:1});const end=box();assert.ok(Math.abs(end.min.y-world.drop[1])<.4,'rests on the bed')
 for(let i=0;i<=60;i++){
  world.set({t:.87+.13*i/60});const b=box(),deck=world.parts.boat.group.position.y+world.parts.boat.deck
  if(b.min.y>deck+.15||b.max.y<deck-3)continue
  const local=world.parts.boat.group.worldToLocal(b.getCenter(new T.Vector3()))
  assert.ok(Math.abs(local.x-(-reef.barge.length/2+reef.barge.slot/2))<.35,'over the slot')
 }
})

test('The pumps keep sand moving, reach the beach and state the tree line honestly',()=>{
 for(const key of pump.pumpSites){
  const p=pump.pumpPlan(key),{run}=p
  assert.ok(run.speed>Math.sqrt(2*9.81*run.pipe*1.65));assert.ok(run.sand>60&&run.sand<100);assert.ok(run.power>20&&run.power<60)
  assert.ok(sites.isLand(key,p.outlet.x,p.outlet.z)&&!sites.inBush(key,p.outlet.x,p.outlet.z))
  assert.ok(p.beach>.4&&p.beach<1.2);assert.ok(pump.skipRadius(p)<pump.clearRadius-.1)
  assert.ok(p.setback.bush>10&&p.setback.bush<60);assert.ok(Math.abs(p.hours*365*run.sand-pump.lostEachYear)<1)
  // The pump waits for the incoming tide.
  for(let t=0;t<=1;t+=.01){const s=pump.pumpPose(t);if(s.pumping&&t<.9)assert.ok(pump.tideAt(t+.02)>=s.tide-1e-9)}
 }
 assert.throws(()=>pump.pumpPlan('reef'))
})

test('Every scene opens and closes its cutaway from either yard, with a real hole for the shaft',()=>{
 for(const yard of ['claytons','reserve'])for(const make of [()=>createTerminal(T,{yard,detail:.5}),...pump.pumpSites.map(k=>()=>createPump(T,k,{yard,detail:.5}))]){
  const world=make(),{ground,plan}=world,{x,z,inner}=plan.shaft
  for(const cut of [true,false,true])for(const t of [0,.1,.3,.5,.7,.95])world.set({t,clock:t*60,cut})
  assert.equal(ground.section.visible,true);assert.ok(ground.wedge>PI*.55&&ground.wedge<PI*1.45)
  const far=new T.Vector3(x+Math.cos(ground.facing)*8,0,z+Math.sin(ground.facing)*8),behind=new T.Vector3(x-Math.cos(ground.facing)*8,0,z-Math.sin(ground.facing)*8)
  assert.ok(ground.clip.every(p=>p.distanceToPoint(far)<0),'near side goes');assert.ok(ground.clip.some(p=>p.distanceToPoint(behind)>0),'far side stays')
  const down=new T.Raycaster(new T.Vector3(x,60,z),new T.Vector3(0,-1,0))
  assert.equal(down.intersectObjects(ground.group.children.filter(o=>/ground/i.test(o.name)||o.geometry?.type==='ShapeGeometry'),false).length,0,'open shaft')
  assert.ok(inner>2)
 }
})

test('The notes carry the numbers, the risks, the owners and the rules to change',()=>{
 for(const yard of ['claytons','reserve']){
  const a=terminalNotes(yard),b=pumpNotes(T,'toompany',yard),c=pumpNotes(T,'point',yard)
  assert.match(a.html,/twelve pieces/);assert.match(a.html,/Boats wait while it loads/);assert.match(a.html,/Quandamooka agreement/)
  // The photo is from 2022 and the beach has moved since. Counting years from the
  // photo's tree line gave a false answer, so the page says where the trees are now.
  for(const n of [b,c]){assert.match(n.html,/75,000 m³/);assert.match(n.html,/The beach has moved/);assert.match(n.html,/data-go-shore/);assert.match(n.html,/did not recommend adding sand/)}
  for(const n of [a,b,c]){assert.match(n.html,/Which rules would need a yes/);assert.match(n.html,/5 February 2027/);assert.doesNotMatch(n.html,/undefined|NaN/)}
 }
 const page=fs.readFileSync(path.join(root,'tunnel-studio.html'),'utf8')
 for(const s of ['data-phase-view="terminal"','data-phase-view="pumps"','$105 a cubic metre','emergency work only','engage/have-your-say'])assert.ok(page.includes(s),s)
})

test('Partner money lowers what everyone at home puts in, and the parts still add up',()=>{
 const r=partnerModel(example),sum=o=>o.partner+o.government+o.investors
 assert.ok(Math.abs(sum(r.alone)-example.cost)<1e-9&&Math.abs(sum(r.shared)-example.cost)<1e-9)
 assert.ok(r.shared.government<r.alone.government&&r.shared.investors<r.alone.investors);assert.equal(r.alone.partner,0)
 assert.equal(partnerModel({...example,income:0}).years,null)
 assert.deepEqual(partnerModel({...example,partner:0}).shared,partnerModel(example).alone)
 const page=fs.readFileSync(path.join(root,'business.html'),'utf8')
 assert.ok(page.includes('id="partner"')&&page.includes('no partner has agreed to anything')&&page.includes('not financial or legal advice'))
})
