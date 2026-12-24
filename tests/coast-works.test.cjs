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
const {createTerminal,wholeBlock}=require('../public/reef-terminal-3d.js')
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

test('Whole blocks ride standing up, clear the 4.5 m tunnel wall and keep the Mallon shape',()=>{
 const {min,max,start}=reef.blockSizes,{diameter}=require('../public/reef-cast.js').reefCast
 // The slider stops at the biggest frame that fits. The full Mallon block does not.
 for(const size of [min,start,max])assert.ok(reef.airAround(size)>.04,size+' m fits')
 assert.ok(reef.airAround(diameter)<0);assert.ok(reef.airAround(start)>.1,'the first size has room to spare')
 // Check the drawn frame too, not only the sum.
 for(const size of [start,max]){
  const {group,resize}=wholeBlock(T);resize(size);group.position.y=reef.bedLevel+reef.cradle-reef.reefBlock(size).lowest
  let far=0,low=9;group.traverse(o=>{if(o.isMesh)points(o,p=>{far=Math.max(far,hypot(p.y,p.z));low=Math.min(low,p.y)})})
  assert.ok(far<reef.clearRadius-.03,size+' m frame reaches '+far);assert.ok(Math.abs(low-reef.bedLevel-reef.cradle)<.03)
 }
 const {group,resize}=wholeBlock(T);resize(diameter);group.updateMatrixWorld(true)
 const a=new T.Box3().setFromObject(group,true),b=new T.Box3().setFromObject(makeCast(T),true)
 for(const k of ['min','max'])for(const d of ['x','y','z'])assert.ok(Math.abs(a[k][d]-b[k][d])<.01,k+d)
 const {tonnes}=reef.reefBlock();assert.ok(tonnes>6&&tonnes<7);assert.ok(reef.reefBlock(max).tonnes<8)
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
 // Even the biggest load stays off the sand, and the blocks never touch.
 assert.ok(reef.terminalPlan('claytons',reef.blockSizes.max).draft<1);assert.ok(reef.blockSizes.max<reef.barge.pitch-.4)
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
   const seen=world.state.carry;if(seen&&seen.u>.16&&seen.u<.94){const p=world.at.block();assert.ok(hypot(p[0]-tip[0],p[2]-tip[2])<.12,berth+' load hangs from the hook at '+t)}
   const c=world.state.carry
   if(c&&c.u>.151&&c.u<.949){
    const p=world.at.block(),top=Math.max(0,sites.groundHeight('reef',p[0],p[2]))
    assert.ok(p[1]>top+.2,'load above the ground')
    if(berth==='point')assert.ok(!sites.within(bed,p[0],p[2]),'load over the ramp at '+t)
    // The whole block, not just its middle. Water counts, open ground does not.
    for(let a=0;a<8;a++){const x=p[0]+1.7*Math.cos(a*PI/4),z=p[2]+1.7*Math.sin(a*PI/4);assert.ok(sites.within(reef.closedArea,x,z)||!sites.isLand('reef',x,z)||sites.shoreAt('reef',x,z).d<.5,berth+' load outside the barrier at '+t)}
   }
  }
 }
})

test('Every block rides up, stands on the barge and the first one ends on the seabed',()=>{
 const world=createTerminal(T,{detail:.5}),{blocks,boat,carrier}=world.parts,block=blocks[0].group,box=()=>new T.Box3().setFromObject(block,true)
 // Up the lift with its carrier, then on the deck with the other three.
 world.set({t:.11});assert.equal(world.state.load,0);assert.ok(hypot(block.position.x-carrier.group.position.x,block.position.z-carrier.group.position.z)<.01)
 world.set({t:.735});for(const {group:g} of blocks){assert.ok(g.visible);assert.ok(new T.Box3().setFromObject(g,true).min.y>boat.group.position.y+boat.deck-.05)}
 world.set({t:.5});assert.ok(box().min.y>boat.group.position.y+boat.deck-.05)
 world.set({t:1});const end=box();assert.ok(Math.abs(end.min.y-world.drop[1])<.4,'rests on the bed')
 for(let i=0;i<=60;i++){
  world.set({t:.87+.13*i/60});const b=box(),deck=world.parts.boat.group.position.y+world.parts.boat.deck
  if(b.min.y>deck+.15||b.max.y<deck-3)continue
  const local=world.parts.boat.group.worldToLocal(b.getCenter(new T.Vector3()))
  assert.ok(Math.abs(local.x-(-reef.barge.length/2+reef.barge.slot/2))<.35,'over the slot')
 }
 // The size slider changes every block at once, and nothing sinks or floats.
 world.set({t:1});world.setBlock(reef.blockSizes.min);const small=box();assert.ok(small.max.x-small.min.x<reef.blockSizes.min+.05);assert.ok(Math.abs(small.min.y-world.drop[1])<.4)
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

// docs/sand-pump.md has the sources. These hold the sums to real pumps.
test('The slurry sums match the Gold Coast and Tweed pumps, and pick a pump that exists',()=>{
 const pipe=.38,area=PI*pipe*pipe/4,coast=(flow,solids)=>pump.slurry({pipe,solids,size:.00023,sink:.03,grain:2670,length:1430,lift:8,friction:.013,efficiency:.72,speed:flow/3600/area})
 const flat=coast(1760,.205),normal=coast(1420,.148)
 assert.ok(Math.abs(flat.share-.4)<.01&&Math.abs(normal.share-.31)<.01,'sand by weight')
 assert.ok(Math.abs(flat.sand/585-1)<.08&&Math.abs(normal.sand/335-1)<.08,'sand an hour')
 assert.ok(Math.abs(flat.power/710-1)<.12,'a 710 kW motor')
 // Tweed: 395 litres a second at 63 m of head takes 473 kW.
 const tweed=1250*9.81*.395*63/473000;assert.ok(tweed>.6&&tweed<.72)
 for(const key of pump.pumpSites){
  const {run,motor}=pump.pumpPlan(key)
  assert.ok(run.speed>run.settle*1.1,'sand keeps moving');assert.ok(run.flow>162&&run.flow<828&&run.head>12&&run.head<56,'inside the makers’ range for a 6/4 or an 8/6')
  assert.ok(motor>=run.power*1.25&&motor<=110)
 }
 for(const s of ['710 kW','1,318 mm','1,510 kg'])assert.ok(fs.readFileSync(path.join(root,'../docs/sand-pump.md'),'utf8').includes(s),s)
})

test('The funnel, both pumps and the pipe fit in the shaft without touching',()=>{
 const {createPumpRoom,risePath,pumpSize}=require('../public/pump-room.js'),{pit,road,floor,shaft}=pump.pumpPlan('toompany')
 assert.ok(Math.abs(pumpSize.long-pump.pumpModel.long)<.01)
 for(const away of [1,-1]){
  const room=createPumpRoom(T,{inner:shaft.inner,road,pit,floor,away}),cone=y=>pit.narrow+(pit.wide-pit.narrow)*(y-pit.bottom)/(pit.top-pit.bottom)
  for(const {g} of room.pumps){
   let far=0,low=9;g.updateMatrixWorld(true)
   g.traverse(o=>{if(!o.isInstancedMesh)return;const m=new T.Matrix4(),a=o.geometry.attributes.position;for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);m.premultiply(o.matrixWorld);for(let j=0;j<a.count;j++){v.fromBufferAttribute(a,j).applyMatrix4(m);far=Math.max(far,hypot(v.x,v.z));low=Math.min(low,v.y);if(v.y>pit.bottom)assert.ok(hypot(v.x,v.z)>cone(v.y)+.02,'a pump touches the funnel')}}})
   assert.ok(far<shaft.inner-.05,'pump reaches '+far);assert.ok(low>floor-.01)
  }
  // The pipe climbs under the funnel's slope and up the wall, whichever way it leaves.
  for(let k=0;k<8;k++){
   const curve=new T.CatmullRomCurve3(risePath({inner:shaft.inner,floor,away,bearing:k*PI/4}).map(p=>new T.Vector3(...p)),false,'centripetal')
   for(const p of curve.getSpacedPoints(80)){const r=hypot(p.x,p.z);assert.ok(r<shaft.inner-.13,'pipe leaves the shaft');if(p.y>pit.bottom)assert.ok(r>cone(p.y)+.13,'pipe cuts the funnel at bearing '+k*45)}
  }
 }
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
  assert.match(a.html,/cast in one piece and rides standing up/);assert.match(a.html,/id="acBlock"/);assert.doesNotMatch(a.html,/twelve/);assert.match(a.html,/Boats wait while it loads/);assert.match(a.html,/Quandamooka agreement/)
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
test('Guide lines fade out up close, so they never cover the real pipe',async()=>{
 const T=require('../public/three.min.js'),{createPump}=await import('../public/sand-pump-3d.js')
 for(const key of ['toompany','point']){
  const w=createPump(T,key,{detail:.4}),{outlet}=w.plan,ghost=w.scene.getObjectByName('Seen through the ground'),camera=new T.PerspectiveCamera()
  const shown=d=>{camera.position.set(outlet.x,outlet.y+d,outlet.z);return Math.max(...ghost.children.map(m=>{m.onBeforeRender(null,null,camera);return m.material.opacity}).slice(-2))}
  assert.equal(shown(25),0,key);assert.ok(shown(120)>.9,key)
  // The pipe itself is there instead: buried at one end, out of the sand at the other.
  const pipe=w.scene.getObjectByName('Pipe at the beach'),box=new T.Box3().setFromObject(pipe);assert.ok(pipe.visible)
  assert.ok(box.min.y<w.plan.beach-.8&&box.max.y>w.plan.beach+.3,key+' pipe runs '+box.min.y.toFixed(1)+' to '+box.max.y.toFixed(1)+' beside a beach at '+w.plan.beach.toFixed(1))
 }
})
