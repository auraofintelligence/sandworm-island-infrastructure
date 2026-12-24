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
 // People stand on dry ground, outside the fence that rises while it works.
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

// Luke asked for the real place on 24 December 2026, with the barge landing on the old
// ramp. The shore crane and both of its berths went, so these rules replaced theirs.
const {survey,oldRamp,publicRamp,lanePiles,rocks,besideRamp}=require('../public/ramp-site.js')
const tidesItWorks=[-1.02,-.72,-.4,0,.3,.5,.76]
test('The barge lands on the old ramp at every ordinary tide without touching the bottom',()=>{
 const plan=reef.terminalPlan(),{length:l,beam,rake,flap,chamfer,nose}=reef.barge,air=.1
 assert.equal(sites.tides.high,.76);assert.ok(plan.draft>.4&&plan.draft<.75)
 for(const tide of tidesItWorks){
  const bow=plan.moored(tide)-l/2;let rubble=0
  // The bottom is flat, then rises over the last few metres to the bow.
  for(let r=bow;r<bow+l;r+=.5)for(let o=-beam/2;o<=beam/2;o+=.5){
   if(Math.abs(o)>reef.mix(nose/2,beam/2,Math.min(1,(r-bow)/chamfer))+.01)continue
   const k=Math.min(1,(r-bow)/rake),bottom=tide+.15-(.15+plan.draft)*k-air,over=survey(...oldRamp.at(r,o))-bottom
   if(over>0){rubble+=over/4;assert.ok(over<.3&&o<=-3,'ground in the way at tide '+tide+', '+r.toFixed(1)+' m out, '+o)}
  }
  // At high tide, a few barrows of rubble along the south edge would have to go.
  assert.ok(rubble<.4,'only a little rubble to move')
  // Both pairs of posts stay beside the hull, whatever the tide.
  for(const r of reef.posts.at)assert.ok(r>bow+reef.barge.chamfer-.05&&r<bow+l,'post beside the hull at tide '+tide)
  // The flap's foot rests on the slab, above the water.
  const foot=bow-flap*Math.cos(reef.flapAngle(plan,bow,tide+reef.barge.depth-plan.draft));assert.ok(plan.slab(foot)>tide+.15&&foot>reef.landing.start+3)
 }
 assert.ok(reef.posts.side-reef.posts.radius-beam/2>.2);assert.ok(plan.edge(sites.tides.lowest)<reef.landing.end,'concrete reaches past the lowest tide')
 // Only the listed rocks are in the way.
 const stay=besideRamp.filter(q=>!reef.inTheWay.includes(q)&&q.r>17&&q.r<60);assert.ok(reef.inTheWay.length<=8)
 for(const q of stay)assert.ok(Math.abs(q.o)-q.size/2>beam/2+.3,'rock at '+q.r.toFixed(1))
 // The new concrete keeps the old slope and sits on the old ground.
 for(let r=6;r<=30;r+=2){const up=plan.slab(r)-survey(...oldRamp.at(r));assert.ok(up>.1&&up<.9,'slab '+up.toFixed(2)+' m up at '+r)}
 // A finished block passes through the slot, and blocks never touch on deck.
 const {diameter}=require('../public/reef-cast.js').reefCast;assert.ok(diameter<reef.barge.slot-.5&&diameter<reef.barge.opening-.5)
 assert.ok(reef.terminalPlan('claytons',reef.blockSizes.max).draft<.8);assert.ok(reef.blockSizes.max<reef.barge.pitch-.4)
})

test('The public ramp stays open: nothing new stands in it or in the water off it',()=>{
 const plan=reef.terminalPlan();assert.ok(plan.apart>12,'barge '+plan.apart+' m away')
 const clear=([x,z],text)=>{const [s,o]=publicRamp.locate(x,z);assert.ok(s<-1||Math.abs(o)>publicRamp.width/2+.1,text+' at '+[s,o].map(v=>v.toFixed(1)))}
 for(const q of reef.barrier)clear(q,'fence');for(const r of reef.posts.at)for(const s of [-1,1])clear(oldRamp.at(r,s*reef.posts.side),'post')
 for(let r=0;r<=70;r+=2)for(const o of [-3.5,3.5])clear(oldRamp.at(r,o),'way in')
 const {offset,width,from}=reef.pontoon;assert.ok(-offset-width/2>publicRamp.width/2+.1&&from>20)
 // The pontoon stands off the beach side, where the water is deep enough at mean tide.
 for(let s=from+3;s<reef.pontoon.to;s+=3)assert.ok(survey(...publicRamp.at(s,offset))<-.4)
})

test('The carrier keeps its wheels on the road, and no load jumps, tips or swings over people',()=>{
 for(const yard of ['claytons','reserve']){
  const world=createTerminal(T,{yard,detail:.5}),{carrier,boat,hoist}=world.parts,plan=world.plan;let last=null
  // A turning load clears the lift's masts and brackets.
  assert.ok(2.74*Math.cos(plan.turn/2)-.5>reef.blockSizes.max/2,yard+' load clears the masts');assert.ok(Math.abs(plan.turn)<PI/2)
  for(let i=0;i<=9000;i++){
   const t=i/9000;world.set({t,clock:0});const s=world.state,p=world.at.block();if(!p){last=null;continue}
   if(last&&s.gone<.02&&s.load===last.load&&s.held===last.held)assert.ok(hypot(...p.map((q,d)=>q-last.p[d]))<.42,'jump at '+t);last={p,load:s.load,held:s.held}
   if(s.drive>.02&&s.drive<.98){
    // Both axles sit on the slab, the flap or the deck.
    const g=carrier.group;g.updateMatrixWorld(true)
    for(const x of [-1.24,1.24]){const w=g.localToWorld(v.set(x,-1.701,0)),[r]=oldRamp.locate(w.x,w.z),road=reef.roadHeight(plan,Math.max(0,r),world.bow);assert.ok(Math.abs(w.y-road)<.09,'wheels '+(w.y-road).toFixed(2)+' m off the road at '+t)}
    assert.ok(Math.abs(g.rotation.z)<.2,'tips too far');assert.ok(world.bow,'the flap is down')
   }
   if(p[1]>plan.ground){const out=!sites.within(reef.closedArea,p[0],p[2]);assert.ok(!out,'load outside the fence at '+t)}
   if(s.held!==null){const q=boat.group.worldToLocal(v.set(...p));assert.ok(Math.abs(q.z)<.02,'held over the middle of the deck');for(let n=0;n<s.done;n++)assert.ok(q.x>boat.nests[n]+3,'never over a standing block')}
  }
 }
})

test('Every block stands on the barge and the first one ends on the seabed',()=>{
 const world=createTerminal(T,{detail:.5}),{blocks,boat,carrier}=world.parts,block=blocks[0].group,box=()=>new T.Box3().setFromObject(block,true),[land,lift,load,leave,place]=reef.steps
 // Up the lift with its carrier, then on the deck with the other three.
 world.set({t:lift[2]+.06});assert.equal(world.state.load,0);assert.ok(hypot(block.position.x-carrier.group.position.x,block.position.z-carrier.group.position.z)<.01)
 world.set({t:leave[2]+.001});assert.equal(world.state.done,4);for(const {group:g} of blocks){assert.ok(g.visible);const low=new T.Box3().setFromObject(g,true).min.y-boat.group.position.y-boat.deck;assert.ok(low>.1&&low<.4,'on its stand')}
 world.set({t:1});const end=box();assert.ok(Math.abs(end.min.y-world.drop[1])<.4,'rests on the bed')
 for(let i=0;i<=60;i++){
  world.set({t:place[2]+(1-place[2])*i/60});const b=box(),deck=boat.group.position.y+boat.deck
  if(b.min.y>deck+.15||b.max.y<deck-3)continue
  const local=boat.group.worldToLocal(b.getCenter(new T.Vector3()))
  assert.ok(Math.abs(local.x-reef.barge.well)<.35,'over the slot')
 }
 // The claws reach under the top ring, close there and open wide enough to pass it.
 for(const size of [reef.blockSizes.min,reef.blockSizes.start,reef.blockSizes.max]){
  const b=reef.reefBlock(size),{rings,tube}=require('../public/reef-cast.js').reefCast,ring=rings[1][1]*(1+tube)*b.k,s=size/reef.blockSizes.start
  assert.ok(.7*s<ring-.03&&1.0*s>ring+.05,size+' m ring fits the claws')
 }
 // The size slider changes every block at once, and nothing sinks or floats.
 world.set({t:1});world.setBlock(reef.blockSizes.min);const small=box();assert.ok(small.max.x-small.min.x<reef.blockSizes.min+.05);assert.ok(Math.abs(small.min.y-world.drop[1])<.4)
})

test('Today shows the real place with nothing added, and heights come from the survey',()=>{
 const world=createTerminal(T,{detail:.5,mode:'today'}),{idea,today}=world.parts,{x,z}=reef.terminalPlan().shaft
 assert.equal(idea.visible,false);assert.equal(world.ground.cover.visible,true)
 // The ground is whole where the lift would go.
 world.scene.updateMatrixWorld(true)
 const down=new T.Raycaster(new T.Vector3(x,60,z),new T.Vector3(0,-1,0)),hit=down.intersectObject(world.ground.cover)[0];assert.ok(Math.abs(hit.point.y-survey(x,z))<.12)
 // Old parts leave with the upgrade and come back for today.
 const old=today.group.getObjectByName('Goes in the upgrade');assert.equal(old.visible,true);world.setMode('upgrade');assert.equal(old.visible,false);assert.equal(world.ground.cover.visible,false);assert.equal(idea.visible,true);world.setMode('today');assert.equal(old.visible,true)
 // Checked by hand against the state survey: the gravel, the old ramp and the channel.
 for(const [spot,least,most] of [[[-6,8],1.3,1.6],[oldRamp.at(20),-.4,0],[oldRamp.at(44),-9,-5],[publicRamp.at(10),1.55,1.8]]){const h=survey(...spot);assert.ok(h>least&&h<most,spot+' is '+h)}
 for(let s=1;s<38;s+=3)assert.ok(Math.abs(publicRamp.height(s)-survey(...publicRamp.at(s)))<.1,'public ramp '+s+' m down')
 assert.ok(rocks.length>250);for(const [a,b] of rocks){const [s,o]=publicRamp.locate(a,b);assert.ok(s<0||s>publicRamp.length||Math.abs(o)>publicRamp.width/2-.4,'no rock on the ramp')}
 for(const q of lanePiles.flat())assert.ok(survey(...q)<.6);assert.equal(sites.groundHeight('reef',12,20),survey(12,20))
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
  assert.match(a.html,/cast in one piece and rides standing up/);assert.match(a.html,/id="acBlock"/);assert.doesNotMatch(a.html,/twelve/);assert.match(a.html,/The public ramp stays open/);assert.match(a.html,/No crane on the point/);assert.match(a.html,/laser survey/);assert.match(a.html,/Quandamooka agreement/)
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
