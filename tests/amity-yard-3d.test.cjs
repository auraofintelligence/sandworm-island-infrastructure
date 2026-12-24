'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const T=require('../public/three.min.js')
const {amityStudy}=require('../public/amity-network.js')
const {planYard,firstDrives}=require('../public/amity-yard.js')
const {createYard}=require('../public/amity-yard-3d.js')
const {createLift,liftSize,liftPose,steps,machineRadii}=require('../public/launch-lift.js')
const {contains}=require('../public/yard-plans.js')
const {gap}=require('../public/yard-geometry.js')

const box=o=>{o.updateWorldMatrix(true,true);return new T.Box3().setFromObject(o)}
// The same, for the parts on show, measured along the axes of another group.
const shown=(o,inside)=>{
 o.updateWorldMatrix(true,true)
 const back=inside?.matrixWorld.clone().invert(),b=new T.Box3(),v=new T.Vector3(),m=new T.Matrix4()
 o.traverseVisible(q=>{
  if(!q.isMesh)return
  const p=q.geometry.attributes.position
  for(let i=0;i<(q.isInstancedMesh?q.count:1);i++){
   if(q.isInstancedMesh)q.getMatrixAt(i,m);else m.identity()
   m.premultiply(q.matrixWorld);if(back)m.premultiply(back)
   for(let k=0;k<p.count;k++)b.expandByPoint(v.fromBufferAttribute(p,k).applyMatrix4(m))
  }
 });return b
}
const build=(yard,arm='point')=>{
 const study=amityStudy(T,yard),plan=planYard(study,arm)
 assert.deepEqual(plan.issues,[],yard+' '+arm)
 return {study,plan,yard3d:createYard(T,plan,study.routes)}
}
const made=Object.fromEntries(['claytons','reserve'].map(y=>[y,build(y)]))

test('The lift is sized from the real machine, which turns on it without touching the wall',()=>{
 for(const bore of [2,4.5]){
  const size=liftSize(bore)
  assert.ok(Math.abs(size.length-machineRadii.length*bore/2)<1e-9)
  const lift=createLift(T,{bore,depth:17})
  const {min,max}=shown(lift.machine)
  const reach=Math.max(...[[min.x,min.z],[max.x,min.z],[min.x,max.z],[max.x,max.z]].map(([x,z])=>Math.hypot(x,z)))
  assert.ok(reach<size.shaft-.2,'bore '+bore+' reaches '+reach.toFixed(2)+' inside '+size.shaft)
 }
})
test('The deck lowers, then turns, then launches, never two at once',()=>{
 assert.equal(steps.length,5)
 for(let t=0;t<=1;t+=.005){
  const {down,aim,out,build}=liftPose(t)
  if(build!==null)assert.equal(out,1)
  if(aim>0)assert.equal(down,1)
  if(out>0)assert.equal(aim,1)
 }
 assert.deepEqual([liftPose(0).down,liftPose(1).out,liftPose(0).build,liftPose(1).build],[0,1,null,1])
})
for(const [yard,{study,plan,yard3d}] of Object.entries(made)){
 test(yard+' · every station gets its own tunnel, aimed at the station on the map',()=>{
  assert.deepEqual(yard3d.drives.map(d=>d.key).sort(),['point','reef','sports','toompany'])
  for(const d of yard3d.drives){
   const route=study.routes.find(r=>r.amity===d.key),a=route.path[0],b=route.path.at(-1)
   const aim=Math.atan2(b.z-a.z,b.x-a.x)
   assert.ok(Math.abs(Math.atan2(Math.sin(d.angle-aim),Math.cos(d.angle-aim)))<.002,d.key)
   yard3d.set({key:d.key,down:1,out:1})
   const m=box(yard3d.lift.machine),c=m.getCenter(new T.Vector3()),[ox,,oz]=yard3d.origin
   const x=c.x-ox,z=c.z-oz,along=x*Math.cos(d.angle)+z*Math.sin(d.angle),off=Math.abs(-x*Math.sin(d.angle)+z*Math.cos(d.angle))
   // The machine is a little lopsided, in proportion to its size.
   assert.ok(along>20&&off<.6*yard3d.lift.size.r,d.key+' machine is '+off.toFixed(2)+' m off its tunnel')
   assert.ok(Math.abs(c.y+yard3d.depth)<1.2,d.key+' machine is not at tunnel level')
  }
  yard3d.set()
 })
 test(yard+' · the 3D plant stands on the planned pads and inside the lot',()=>{
  yard3d.set()
  const plants=[];yard3d.scene.traverse(o=>{if(o.name==='Sand washing and grading plant')plants.push(o)})
  assert.equal(plants.length,plan.lines)
  for(const p of plants){
   const c=box(p).getCenter(new T.Vector3())
   assert.ok(contains(plan.parts.wash.ring,[c.x,c.z])&&contains(plan.site.lot,[c.x,c.z]),'wash plant off its pad')
  }
  for(const name of ['Turning deck','Tunnel machine','Shaft wall','Sand bucket elevator','Gantry crane','Mallon tipper','Reef blocks','Wall segment racks','Segment carrier','Surveyed ground','Cleared ground','Wallum Creek','Haul road'])
   assert.ok(yard3d.scene.getObjectByName(name),name+' is missing')
  const lift=box(yard3d.scene.getObjectByName('Sand bucket elevator'))
  assert.ok(lift.min.y<yard3d.lift.bottom&&lift.max.y>5,'the elevator must join the tunnel level to the wash feed')
 })
 test(yard+' · trees stay clear of the works and the ground follows the survey',()=>{
  const {canopy}=require('../public/amity-trees.js')
  assert.ok(canopy(yard).length>500)
  assert.ok(yard3d.counts.near+yard3d.counts.far>300)
  assert.equal(yard3d.height(...plan.axis.origin),0)
  const p=yard3d.scene.getObjectByName('Surveyed ground').geometry.attributes.position
  let low=9,high=-9;for(let i=0;i<p.count;i++){low=Math.min(low,p.getY(i));high=Math.max(high,p.getY(i))}
  assert.ok(high-low>1,'flat ground')
 })
 test(yard+' · the cutaway follows the chosen tunnel and opens again',()=>{
  for(const d of yard3d.drives){
   yard3d.set({key:d.key,cut:true,down:1})
   const s=yard3d.scene.getObjectByName('Cutaway')
   assert.ok(s.visible&&Math.abs(s.rotation.y+d.angle)<1e-9,d.key)
  }
  yard3d.set({cut:false});assert.equal(yard3d.scene.getObjectByName('Cutaway').visible,false)
 })
}
test('Wall segments wait in stacks of three and only become rings behind the machine',()=>{
 const {perRing,perStack,ringsBuilt,ringMetres,segmentRacks}=require('../public/lining-stacks.js')
 assert.deepEqual([perRing,perStack],[6,3])
 const count=g=>{let n=0;g.traverse(o=>{if(o.name==='Wall segments')n+=o.count});return n}
 assert.equal(count(segmentRacks(T,[{x:0,z:0},{x:2,z:0}])),6)
 for(const {yard3d} of Object.values(made)){
  assert.equal(count(yard3d.scene)%6,0,'whole sets only')
  // Nothing in the yard may look like a finished ring standing on the ground.
  yard3d.scene.traverse(o=>assert.ok(!/lining rings/i.test(o.name),o.name))
  const wall=yard3d.scene.getObjectByName('Tunnel wall'),open=yard3d.scene.getObjectByName('Open tunnel')
  const shown=()=>wall.children.reduce((n,m)=>n+m.count*(m.visible?1:0),0)
  yard3d.set({down:1,cut:true,out:0});assert.equal(shown(),0)
  yard3d.set({down:1,cut:true,out:.5});const half=shown()
  yard3d.set({down:1,cut:true,out:1});assert.ok(half>0&&shown()>half&&half%6===0&&open.visible)
  yard3d.set({cut:false});assert.equal(open.visible,false)
 }
 // The newest ring always sits behind the shield, never beside the cutter.
 for(const nose of [15,22.4,40])assert.ok(8+ringsBuilt(nose,8,1)*ringMetres(1)<=nose-2.8)
})
test('Each yard casts its own segments and moves them by trolley, crane and carrier',()=>{
 for(const [yard,{plan,yard3d}] of Object.entries(made)){
  const find=n=>yard3d.scene.getObjectByName(n),at=n=>{const o=find(n);o.updateWorldMatrix(true,true);return new T.Box3().setFromObject(o).getCenter(new T.Vector3())}
  for(const n of ['Segment casting plant','Tunnel trolley','Crane hook','Segment carrier','Carrier road'])assert.ok(find(n),yard+' '+n)
  const c=at('Factory EV apron');assert.ok(contains(plan.site.lot,[c.x,c.z]))
  // One delivery is followed from the trolley to the machine, once and slowly.
  const crane=find('Stacks on the crane'),route=find('Carrier route'),load=route.getObjectByName('Two stacks of three'),seen=[]
  for(let i=0;i<=300;i++){
   const {down,out,build}=liftPose(.28+i/300*.5)
   yard3d.set({key:'point',down,out,build,cut:true,time:i/10})
   const state=crane.visible?'crane':yard3d.action?'machine':load.visible&&out>.3?'carrier':'other'
   if(seen.at(-1)!==state)seen.push(state)
   assert.ok(!(crane.visible&&load.visible&&out>.3),'the same stacks cannot be in two places')
  }
  assert.deepEqual(seen.filter(s=>s!=='other'),['crane','carrier','machine'],yard+' '+seen)
  yard3d.set()
 }
})
test('The crane stands still beside the shaft. Only its hook moves, and never in a rush',()=>{
 for(const [yard,{yard3d}] of Object.entries(made)){
  const crane=yard3d.scene.getObjectByName('Gantry crane'),trolley=yard3d.scene.getObjectByName('Crane trolley'),hook=yard3d.scene.getObjectByName('Crane hook'),frame=crane.parent
  yard3d.set();assert.ok(Math.abs(trolley.position.z)<.01,'the hook starts over the middle of the lift')
  const tower=shown(yard3d.scene.getObjectByName('Sand bucket elevator'),frame);let last=null,far=0
  for(let i=0;i<=720;i++){
   const pose=liftPose(i/720);yard3d.set({key:'point',down:pose.down,out:pose.out,build:pose.build,time:i/10,cut:true})
   assert.deepEqual([crane.position.x,crane.position.y,crane.position.z],[0,0,0],yard+' the crane moved')
   const now=[trolley.position.z,hook.position.y];far=Math.max(far,Math.abs(now[0]))
   // The replay lasts 72 seconds, so one step here is a tenth of a second.
   if(last)assert.ok(Math.abs(now[0]-last[0])<.45&&Math.abs(now[1]-last[1])<.85,yard+' hook jumps at '+(i/720).toFixed(3))
   last=now
  }
  assert.ok(far>13,'it reaches the trolley lane')
  for(const [x,z] of yard3d.feet){const p=frame.worldToLocal(new T.Vector3(x,1,z));assert.ok(tower.distanceToPoint(p)>1&&Math.hypot(p.x,p.z)>yard3d.lift.size.collar+1,yard+' foot is too close')}
  yard3d.set()
 }
})
// Is a point on the ground inside the wedge that a cutaway takes out?
const missing=(yard3d,d,[x,z])=>{
 const {way,width}=yard3d.cutOf(d),a=Math.atan2(z-yard3d.origin[2],x-yard3d.origin[0]),turn=(((a-d.angle)*way)%(2*Math.PI)+2*Math.PI)%(2*Math.PI);return turn<width
}
test('Every cutaway leaves solid ground under the crane and shows the sand elevator',()=>{
 const onPiles=[]
 for(const yard of ['claytons','reserve'])for(const arm of firstDrives){
  const {yard3d}=arm==='point'?made[yard]:build(yard,arm),size=yard3d.lift.size
  for(const d of yard3d.drives){
   const {width,yaw}=yard3d.cutOf(d),name=[yard,arm,d.key].join(' ')
   assert.ok(width>1.6&&width<=Math.PI+1e-9,name+' opens '+width.toFixed(2))
   // Beside or under the crane there may be no clear side. Its piles hold it there.
   if(yard3d.cutOf(d).piles)onPiles.push(name)
   else for(const f of yard3d.feet)assert.ok(!missing(yard3d,d,f),name+' crane foot hangs in the air')
   const back=yard3d.at(-(size.shaft+2),0),aligned=Math.abs(Math.sin((d.angle-yard3d.angle)/2))<.015
   assert.ok(aligned||!missing(yard3d,d,back),name+' elevator is cut away')
   // The camera looks into the wedge, and either across at the elevator or square on to it.
   assert.ok(missing(yard3d,d,[yard3d.origin[0]+Math.cos(yaw)*50,yard3d.origin[2]+Math.sin(yaw)*50]),name+' camera is behind the soil')
   assert.ok(aligned||yard3d.cutOf(d).piles||Math.cos(yaw-yard3d.angle)>.3,name+' elevator is out of sight')
  }
 }
 // Never with the usual first drives, and rarely at all.
 assert.ok(onPiles.length<=2&&!onPiles.some(n=>/^\w+ point/.test(n)),onPiles.join(', '))
})
test('Sand has a way out at every moment, from the machine to the bucket elevator',()=>{
 for(const [yard,{yard3d}] of Object.entries(made)){
  const {lift}=yard3d,{size,sand,bottom}=lift,tower=yard3d.scene.getObjectByName('Sand bucket elevator')
  for(const d of yard3d.drives)for(let i=0;i<=60;i++){
   const out=.06+i/60*.94;yard3d.set({key:d.key,down:1,out,cut:true,time:i})
   const face=lift.at.face,path=sand.route(d,face,yard3d.cutOf(d).ringWay),name=yard+' '+d.key+' at '+out.toFixed(2)
   for(let k=1;k<path.length;k++){
    const [p,q]=[path[k-1],path[k]],l=Math.hypot(...p.map((v,j)=>v-q[j])),steps=Math.ceil(l/.1)
    for(let n=0;n<=steps;n++){
     const [x,y,z]=p.map((v,j)=>v+(q[j]-v)*n/steps),r=Math.hypot(x,z)
     assert.ok(!(r<size.deck&&y<bottom+.05&&y>bottom-.7)&&!(r<size.deck-.4&&y<bottom&&y>bottom-1.07),name+' sand goes through the deck')
     assert.ok(r<size.shaft+1.2,name+' sand is outside the shaft')
    }
    // It only climbs on a belt. The roof belt to the elevator is downhill or level.
    if(face-13*size.r>size.shaft+.1)assert.ok(q[1]<=p[1]+.01,name+' sand runs uphill')
   }
   const feed=tower.localToWorld(new T.Vector3(.11,3.31,0)).sub(new T.Vector3(...yard3d.origin)),end=path.at(-1)
   assert.ok(Math.hypot(end[0]-feed.x,end[1]-feed.y,end[2]-feed.z)<.45,name+' misses the elevator')
  }
  // The belts empty while a ring goes in, and nothing moves before the machine digs.
  const grains=yard3d.scene.getObjectByName('Sand on its way out')
  yard3d.set({key:'point',down:1,out:.7,cut:true});assert.ok(grains.count>200,'no sand on show')
  yard3d.set({key:'point',down:1,out:1,build:.5,cut:true});assert.equal(grains.count,0);yard3d.set({cut:true});assert.equal(grains.count,0)
  assert.ok(yard3d.scene.getObjectByName('Cross belt')&&yard3d.scene.getObjectByName('Tail belt')&&yard3d.scene.getObjectByName('Ring belt'));yard3d.set()
 }
})
test('People can find their own place: streets, the gate, the club, the field and the sheds',()=>{
 const {claytons,reserve}=made,{canopy}=require('../public/amity-trees.js'),{neighbourPlan}=require('../public/amity-neighbours.js'),{blocks}=require('../public/amity-yard-3d.js')
 for(const [y,road] of [[claytons,'Claytons Road'],[reserve,'Wallum Creek Drive']]){
  assert.ok(y.yard3d.streets.some(s=>s.name===road),road+' has no label');assert.ok(y.yard3d.scene.getObjectByName(road),road+' is not drawn');assert.ok(y.yard3d.scene.getObjectByName('Site gate'))
 }
 assert.deepEqual(reserve.yard3d.places.map(p=>p.name).sort(),['Amity Community Club','Car park','Club sheds','Cricket field'])
 for(const n of ['Amity Community Club','Club sheds','Cricket field and car park','Walking path'])assert.ok(reserve.yard3d.scene.getObjectByName(n),n+' is not drawn')
 const next=neighbourPlan(reserve.plan.site),[x0,z0,x1,z1]=blocks.reserve.edge
 for(const p of [...next.club.ring,...next.sheds.ring,...next.field.ring,...next.parking.ring])assert.ok(p[0]>x0+3&&p[0]<x1-3&&p[1]>z0+3&&p[1]<z1-3,'a neighbour hangs off the block')
 // The works never touch them, and the pitch is a real pitch on the real field.
 for(const part of Object.values(reserve.plan.parts))for(const p of part.ring)assert.ok(next.clear(p)>10,part.id+' is too close')
 const [a,b]=next.field.pitch;assert.ok(Math.abs(Math.hypot(a[0]-b[0],a[1]-b[1])-22.5)<1.5&&[a,b].every(p=>contains(next.field.ring,p)))
 const planted=canopy('reserve').filter(q=>next.clear(q)<=0);assert.ok(planted.length<12,planted.length+' mapped trees stand on the field or roofs')
})
test('The future deck cuts its own shaft and the wall grows behind it',()=>{
 const {lift}=made.claytons.yard3d
 lift.setSinking(true)
 const at=[.1,.5,1].map(down=>{lift.set({down});return lift.wall.count})
 assert.ok(at[0]<at[1]&&at[1]<at[2]);assert.ok(lift.group.getObjectByName('Self-sinking cutter').visible)
 lift.setSinking(false);lift.set()
})
test('Reserve South has its own layout, not a copy of 82 Claytons Road',()=>{
 const [a,b]=['claytons','reserve'].map(y=>made[y].plan)
 assert.notEqual(a.lines,b.lines);assert.notEqual(a.bays,b.bays)
 assert.ok(Math.abs(a.axis.bearing-b.axis.bearing)>5)
 assert.notEqual(made.claytons.yard3d.photo,made.reserve.yard3d.photo)
})
test('The other first drives build in 3D too',()=>{
 for(const yard of ['claytons','reserve'])for(const arm of firstDrives.slice(1))assert.equal(build(yard,arm).yard3d.drives.length,4)
})
test('3D is the first view of a yard in the study and the journey',()=>{
 const panel=fs.readFileSync('public/amity-panel.js','utf8'),html=fs.readFileSync('public/tunnel-studio.html','utf8')
 assert.match(panel,/\?inspect:'3d'/);assert.ok(html.indexOf('data-yard-view="3d"')<html.indexOf('data-yard-view="ground"'))
 assert.match(fs.readFileSync('public/tour-scenes.js','utf8'),/live\('3D yard','amity-yard'/)
})
test('The bucket elevator never stands in front of a tunnel, whichever drive goes first',()=>{
 for(const yard of ['claytons','reserve'])for(const option of [undefined,'bend'])for(const arm of firstDrives){
  const study=amityStudy(T,yard,option),plan=planYard(study,arm)
  assert.deepEqual(plan.issues,[],[yard,option,arm].join(' '))
  const {indexes}=require('../public/yard-launcher.js'),elevator=plan.axis.bearing+180
  for(const d of indexes(plan,study.routes)){
   const apart=Math.abs(((d.bearing-elevator)%360+540)%360-180)
   assert.ok(apart>25,[yard,option,arm,d.key,apart.toFixed(0)].join(' '))
  }
 }
})
test('The machine in the yard is the working one, with a true cutter size and a tail skin',()=>{
 const {liveTBM,machineRadii:live}=require('../public/live-tbm.js'),{ringWidth,tail}=require('../public/section-cycle.js')
 const tbm=liveTBM(T,{r:1}),face=tbm.group.getObjectByName('Cutterhead · rollerCross')
 // 14 ft cutter against a 13.5 ft wall. The skin covers the open bay and laps the last ring.
 assert.ok(Math.abs(shown(face).max.y-14/13.5)<.01)
 assert.ok(live.skin>tail+ringWidth+.1)
 for(const {yard3d} of Object.values(made)){
  assert.ok(yard3d.scene.getObjectByName('Shield cover').visible,'closed on the deck')
  const seen=[]
  for(let i=0;i<=400;i++){
   yard3d.set({key:'point',down:1,out:1,build:i/400,cut:true,time:i})
   const a=yard3d.action;if(a&&seen.at(-1)!==a.placed)seen.push(a.placed)
  }
  assert.deepEqual(seen,[0,1,2,3,4,5,6],'six segments, one at a time')
  yard3d.set()
 }
})
