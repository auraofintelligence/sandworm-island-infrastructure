const {test}=require('node:test')
const assert=require('node:assert/strict')
const T=require('../public/three.min.js')
const {amityStudy}=require('../public/amity-network.js')
const {planYard,auditLayout,completeGround}=require('../public/amity-yard.js')
const {heading,gap,fits,roadGap,rectangle}=require('../public/yard-geometry.js')
const {contains}=require('../public/yard-plans.js')
const {groundAt}=require('../public/amity-relief.js')

const metres=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const coincident=(a,b)=>assert.ok(metres(a,b)<.01,'Expected a physical join between '+a+' and '+b)
const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2]
const edge=(p,box)=>roadGap(p,[...box.ring,box.ring[0]])
const ref=amityStudy(T,'claytons')
const example=planYard(ref,'point')

for(const [yard,street] of [['claytons','Claytons Road'],['reserve','Parking aisle']]){
 const study=yard==='claytons'?ref:amityStudy(T,yard)
 for(const arm of ['point','reef','toompany'])test(yard+' · '+arm+' centres the launch deck on the lift and returns spoil behind it',()=>{
  const p=yard==='claytons'&&arm==='point'?example:planYard(study,arm)
  // The deck turns, so the plant may line up with a different drive when the
  // first one would put the bucket elevator in front of another tunnel.
  const route=study.routes.find(t=>t.amity===p.feed)
  assert.equal(p.drive.bearing,heading(study.routes.find(t=>t.amity===arm),p.site.origin).bearing)
  const {site,parts,paths,lane,axis}=p
  assert.deepEqual(p.issues,[])
  assert.ok(p.options>0&&p.tested>=p.options)
  assert.deepEqual(auditLayout(site,route,p),[])
  // Measure the drawn guide bed independently of the reported angle. The
  // live trace owns the heading, never a stored number.
  const a=route.sample(0),b=route.sample(1)
  const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz)
  const entrance=[a.x-site.origin[0],a.z-site.origin[1]]
  const behind=d=>[entrance[0]-dx*d/len,entrance[1]-dz*d/len]
  assert.ok(Math.abs(axis.bearing-(Math.atan2(dx,-dz)*180/Math.PI+360)%360)<.001)
  coincident(axis.origin,entrance)
  const {pit,belt,table}=parts
  // The deck turns about its own centre, so the bed sits evenly on the lift.
  coincident(pit.centre,entrance)
  coincident(mid(pit.ring[1],pit.ring[2]),behind(-pit.length/2))
  coincident(mid(pit.ring[0],pit.ring[3]),behind(pit.length/2))
  coincident(paths.returns[0],behind(-pit.length/2))
  coincident(paths.returns.at(-1),behind(pit.length/2))
  coincident(paths.returns.at(-1),paths.lift[0])
  coincident(paths.lift.at(-1),behind(table.radius))
  coincident(paths.lift.at(-1),paths.belt[0])
  coincident(paths.belt[0],mid(belt.ring[1],belt.ring[2]))
  coincident(paths.belt.at(-1),mid(belt.ring[0],belt.ring[3]))
  coincident(paths.belt.at(-1),behind(table.radius+belt.length))
  assert.ok(edge(paths.belt.at(-1),parts.wash)<.01)
  for(const [id,from,to] of [['sorted','wash','bins'],['water','water','wash']]){
   assert.ok(edge(paths[id][0],parts[from])<.01)
   assert.ok(edge(paths[id].at(-1),parts[to])<.01)
  }
  assert.equal(site.access.road,street)
  assert.equal(site.access.approved,false)
  assert.ok(site.roads.some(r=>r.name===street&&roadGap(lane[0],r.path)<.1))
  coincident(lane.at(-1),parts.turn.centre)
  assert.ok(p.creek>0&&Number.isFinite(p.creek))
  assert.equal(p.elevation,groundAt(yard,...entrance))
  assert.ok(completeGround(p.stats)&&completeGround(p.ground))
  assert.ok(p.ground.count>p.stats.count)
 })
}

test('Compass bearings are clockwise from north on an east/south grid',()=>{
 for(const [x,z,degrees] of [[0,-1,0],[1,0,90],[0,1,180],[-1,0,270]]){
  const route={length:5,sample:i=>({x:4+i*x,z:3+i*z,d:14})}
  const axis=heading(route,[4,3])
  assert.equal(axis.bearing,degrees)
  assert.equal(axis.level,-14)
 }
})

test('An unsupported branch, missing or collapsed first metre never gets a default bearing',()=>{
 for(const key of ['sports','transfer','unknown']){
  const p=planYard(ref,key)
  assert.equal(p.options,0)
  assert.ok(p.issues.length)
 }
 for(const sample of [undefined,()=>null,()=>({x:5,z:7,d:14}),i=>({x:i,z:NaN,d:14})]){
  assert.equal(heading({length:12,sample},[5,7]),null)
 }
 // Any drive but the one the plant is lined up with.
 const other=ref.routes.find(t=>['point','toompany','reef'].includes(t.amity)&&t.amity!==example.feed)
 assert.ok(auditLayout(example.site,other,example).length,'An old pit must fail on a different heading')
})

test('A concave boundary can cut a pad or haul lane even if every vertex is inside',()=>{
 const lot=[[0,0],[24,0],[24,22],[14,22],[14,7],[10,7],[10,22],[0,22]]
 const cross=rectangle('pad',[12,15],0,16,4).ring
 assert.ok(cross.every(p=>contains(lot,p)))
 assert.equal(fits(lot,cross,1),false)
 assert.equal(fits(lot,[[3,15],[21,15]],1,false),false)
 assert.equal(fits(lot,[[3,3],[21,3]],1,false),true)
 assert.equal(fits(lot,[[3,3],[21,3]],3,false),false)
 assert.equal(gap(cross,[[12,9],[12,19]],true,false),0)
})

test('Missing terrain samples or unresolved gradients never count as a level pad',()=>{
 const valid=example.stats
 assert.ok(completeGround(valid))
 for(const bad of [null,{...valid,coverage:.99},{...valid,count:0},{...valid,slopePct:null},{...valid,range:NaN}]){
  assert.ok(!completeGround(bad))
 }
})

test('The option search stops if site evidence is missing, before placing plant',()=>{
 for(const field of ['access','water','lotStats','lot']){
  const site=structuredClone(example.site)
  delete site[field]
  const result=planYard(ref,'point',site)
  assert.equal(result.options,0,field)
  assert.ok(result.issues.length,field)
 }
})

// Change one design fact at a time. Clone the input separately from the
// drawn plan so an accidental alias cannot move both sides of a check.
function mutate(edit){
 const {site,route,...drawn}=example
 const p=structuredClone(drawn),s=structuredClone(site)
 edit(p,s)
 return auditLayout(s,route,p)
}
const defects={
 'changed displayed heading':p=>p.axis.angle+=Math.PI/6,
 'depth inconsistent with the tunnel':p=>p.axis.level-=2,
 'reversed pit':p=>p.parts.pit.angle+=Math.PI,
 'missing spoil path':p=>delete p.paths.returns,
 'reversed spoil path':p=>p.paths.returns.reverse(),
 'missing lifting path':p=>delete p.paths.lift,
 'lift starting inside the pit':p=>p.paths.lift[0]=p.parts.pit.centre,
 'reversed lifting path':p=>p.paths.lift.reverse(),
 'belt disconnected from lift':p=>p.paths.belt[0]=[0,0],
 'belt running into the pit':p=>p.paths.belt.reverse(),
 'missing sand feed':p=>delete p.paths.sorted,
 'sand feed arriving at the wrong end':p=>p.paths.sorted[1]=p.parts.bins.ring[2],
 'water drawn from the wrong end':p=>p.paths.water[0]=p.parts.water.ring[2],
 'missing feeder footprints':p=>p.links=[],
 'feeder outline shifted off its route':p=>p.links[0].ring=p.links[0].ring.map(([x,z])=>[x+.3,z]),
 'no road connection':(p,s)=>s.roads=[],
 'no access assessment':(p,s)=>delete s.access,
 'unsupported access approval':(p,s)=>s.access.approved=true,
 'disconnected road tie':p=>p.lane[0]=[0,0],
 'gate through the pit':p=>p.lane[p.lane.length-2]=[0,0],
 'missing haul corridor':p=>p.road=[],
 'haul lane drawn only as a junction':p=>p.road[0].ring=structuredClone(p.road[1].ring),
 'haul lane with no width':p=>p.road[0].width=0,
 'junction with one vertex outside the lot':p=>p.road[1].ring[1]=[500,500],
 'missing turning area':p=>delete p.parts.turn,
 'truck path across the racks':p=>p.road[0]=structuredClone(p.parts.rack),
 'overlapping equipment':p=>p.parts.rack.ring=structuredClone(p.parts.bins.ring),
 'equipment outside the site':p=>p.parts.rack=rectangle('rack',[500,500],0,12,10),
 'waterway through the yard':(p,s)=>s.water.push({name:'test creek',path:[[-130,0],[130,0]]}),
 'occupied land over the entrance':(p,s)=>s.sensitive.push({name:'test field',path:rectangle('field',[0,0],0,18,18).ring}),
 'missing water evidence':(p,s)=>s.water=[],
 'missing neighbourhood assessment':(p,s)=>s.sensitive=[],
 'missing ground evidence':(p,s)=>delete s.lotStats,
 'missing provenance':(p,s)=>delete s.evidence,
 'unregistered topography':(p,s)=>s.origin=null
}
for(const [defect,edit] of Object.entries(defects))test('Audit rejects '+defect,()=>{
 assert.ok(mutate(edit).length,defect+' passed without a warning')
})

test('Every turntable position points at its own station from both yards',()=>{
 const {indexes}=require('../public/yard-launcher.js')
 for(const yard of ['claytons','reserve']){
  const study=amityStudy(T,yard),stops=indexes(planYard(study,'point'),study.routes)
  assert.equal(stops.length,4,yard)
  for(const {bearing,route} of stops){
   const a=route.sample(0),b=route.path.at(-1)
   const aim=(Math.atan2(b.x-a.x,a.z-b.z)*180/Math.PI+360)%360
   assert.ok(Math.abs(((bearing-aim+540)%360)-180)<.1,yard+' '+route.amity+' '+bearing+' vs '+aim)
  }
 }
 const [a,b]=['claytons','reserve'].map(y=>planYard(amityStudy(T,y),'point').axis.bearing)
 assert.ok(Math.abs(a-b)>5,'The reserve must not reuse the Claytons heading')
})
