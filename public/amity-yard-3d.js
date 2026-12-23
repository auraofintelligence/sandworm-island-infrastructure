// The Amity yards in 3D. One builder serves 82 Claytons Road and Reserve South.
// It reads the same plan as the flat drawings, so moving a part in
// amity-yard.js moves it here too. Metres: x east, y up, z south. The yard
// level is y = 0. No drawing or picture stands in for a machine.
import {groundAt} from './amity-relief.js'
import {gap,distance} from './yard-geometry.js'
import {contains} from './yard-plans.js'
import {local} from './tunnel-plan.js'
import {createWashPlant,createSandLift} from './mallon-wash-plant.js'
import {createLoadout} from './mallon-loadout.js'
import {createWorker} from './mallon-crew.js'
import {makeCast} from './reef-cast.js'
import {garden} from './station-trees.js'
import {canopy} from './amity-trees.js'
import {indexes} from './yard-launcher.js'
import {createLift,liftSize,kit,ease,clamp} from './launch-lift.js'
import {castingPlant,laneEnd} from './segment-plant.js'
import {segmentRacks,segmentCarrier,ringWall,dock} from './lining-stacks.js'
import {trackWay,machineRadii} from './live-tbm.js'
import {sandTexture} from './section-sand.js'

const {PI,cos,sin,min,max,abs,hypot,ceil}=Math
// Diorama edges and the matching aerial photo, west, south, east, north.
export const blocks={
 claytons:{edge:[-116,-128,112,96],photo:['images/amity-claytons-site.jpg',153.4425,-27.4049,153.447,-27.4009]},
 reserve:{edge:[-104,-116,172,96],photo:['images/amity-reserve-site.jpg',153.436,-27.4075,153.443,-27.4]}
}
export const bore=2
// The hole is a little wider than the wall. Grout fills the gap.
const rimRadii=machineRadii.wide+.012
const base=-27,far=1e6
const colours={steel:0x36505d,dark:0x182a34,yellow:0xffb122,teal:0x12858a,silver:0xb9c9cb,concrete:0xb4b8ae,sand:0xe6c88f,raw:0xbd8a55,rubber:0x18252d,road:0x7d7667,water:0x2c8fa3,white:0xf4f5ea}

// Ground height with smooth steps between the 5 m survey cells.
export function smoothGround(yard,x,z){
 const s=5,i=Math.floor(x/s),j=Math.floor(z/s),u=x/s-i,v=z/s-j
 const h=[[0,0],[1,0],[0,1],[1,1]].map(([a,b])=>groundAt(yard,(i+a)*s,(j+b)*s))
 const known=h.filter(n=>n!==null)
 if(!known.length)return null
 const mean=known.reduce((a,b)=>a+b)/known.length,[a,b,c,d]=h.map(n=>n??mean)
 return (a*(1-u)+b*u)*(1-v)+(c*(1-u)+d*u)*v
}
export function createYard(T,plan,routes,{detail=1,trees=typeof document!=='undefined'}={}){
 const {site,parts,axis,side,lane,elevation}=plan,{yard}=site
 const {edge,photo}=blocks[yard],[x0,z0,x1,z1]=edge
 const scene=new T.Group(),clip=[new T.Plane(new T.Vector3(0,0,1),far)]
 scene.name='Amity yard 3D · '+yard
 const surface=new T.Group(),plant=new T.Group(),woods=new T.Group()
 surface.name='Ground';plant.name='Surface plant';woods.name='Canopy'
 scene.add(surface,plant,woods)
 const mat=(color,more={})=>new T.MeshStandardMaterial({color,roughness:.9,clippingPlanes:clip,...more})
 const {origin,angle}=axis
 const works=Object.entries(parts).filter(([k])=>k!=='pit').map(([,p])=>p.ring)
 const reach=p=>works.reduce((n,r)=>min(n,gap(r,[p,p],true,false)),Infinity)
 const roadside=p=>plan.road.reduce((n,r)=>min(n,gap(r.ring,[p,p],true,false)),Infinity)
 // Level the works and blend back to the surveyed ground over 9 m.
 const height=(x,z)=>{
  const raw=(smoothGround(yard,x,z)??elevation)-elevation
  return raw*ease(reach([x,z])/9)
 }
 // --- Ground --------------------------------------------------------------
 const [ox,oz]=origin,square=11,step=3
 const cuts=(a,b,o)=>{
  const list=[a,b,o-square,o+square]
  for(let v=o+square+step;v<b;v+=step)list.push(v)
  for(let v=o-square-step;v>a;v-=step)list.push(v)
  return [...new Set(list)].sort((p,q)=>p-q)
 }
 const xs=cuts(x0,x1,ox),zs=cuts(z0,z1,oz)
 const [,west,south,east,north]=photo
 const [px,pz]=local([west,north]).map((v,i)=>v-site.origin[i]),[qx,qz]=local([east,south]).map((v,i)=>v-site.origin[i])
 const uv=(x,z)=>[(x-px)/(qx-px),1-(z-pz)/(qz-pz)]
 const heights=zs.map(z=>xs.map(x=>height(x,z)))
 const land=new T.BufferGeometry(),p=[],t=[],index=[]
 zs.forEach((z,j)=>xs.forEach((x,i)=>{p.push(x,heights[j][i],z);t.push(...uv(x,z))}))
 for(let j=0;j<zs.length-1;j++)for(let i=0;i<xs.length-1;i++){
  const cx=(xs[i]+xs[i+1])/2,cz=(zs[j]+zs[j+1])/2
  if(abs(cx-ox)<square&&abs(cz-oz)<square)continue
  const k=j*xs.length+i
  index.push(k,k+xs.length,k+1,k+1,k+xs.length,k+xs.length+1)
 }
 land.setAttribute('position',new T.Float32BufferAttribute(p,3));land.setAttribute('uv',new T.Float32BufferAttribute(t,2))
 land.setIndex(index);land.computeVertexNormals()
 const skin=mat(0xffffff,{roughness:1}),ground=new T.Mesh(land,skin)
 ground.name='Surveyed ground';ground.receiveShadow=true;surface.add(ground)
 const size=liftSize(bore)
 // A level square with the shaft opening cut through it.
 const slab=new T.Shape([[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>new T.Vector2(a*square,b*square)))
 slab.holes.push(new T.Path().absarc(0,0,size.shaft,0,2*PI,true))
 // The bucket elevator stands in its own slot beside the lift.
 const slotTurn=-(angle+PI),slot={from:size.shaft-.3,to:size.shaft+4.4,half:1.5}
 const apron=new T.Mesh(new T.ShapeGeometry(slab,72),mat(0xc2ad84));apron.rotation.x=-PI/2
 apron.position.set(ox,0,oz);apron.receiveShadow=true;surface.add(apron)
 // Cleared ground around the works. The photo shows canopy here, so without
 // this the yard would sit on dark treetops.
 const cleared=[],tint=[],sandy=new T.Color(0xc9b388)
 zs.forEach((z,j)=>xs.forEach((x,i)=>{
  const a=1-ease((min(reach([x,z]),roadside([x,z])+4)-10)/6)
  cleared.push(x,heights[j][i]+.05,z);tint.push(sandy.r,sandy.g,sandy.b,a)
 }))
 const clearing=new T.BufferGeometry();clearing.setAttribute('position',new T.Float32BufferAttribute(cleared,3));clearing.setAttribute('color',new T.Float32BufferAttribute(tint,4))
 clearing.setIndex(index.filter((_,i)=>{const k=i-i%3;return [0,1,2].some(n=>tint[index[k+n]*4+3]>.01)}));clearing.computeVertexNormals()
 const bare=new T.Mesh(clearing,mat(0xffffff,{vertexColors:true,transparent:true,depthWrite:false,roughness:1}));bare.name='Cleared ground';bare.receiveShadow=true;surface.add(bare)
 // Earth sides, so the site reads as a solid block.
 const earth=[],shade=[],top=new T.Color(0xb89a68),deep=new T.Color(0x5c4a35)
 const wall=(a,b,ha,hb)=>{
  for(const [q,y] of [[a,ha],[a,base],[b,hb],[b,hb],[a,base],[b,base]]){
   earth.push(q[0],y,q[1]);const c=y===base?deep:top;shade.push(c.r,c.g,c.b)
  }
 }
 const last=zs.length-1,end=xs.length-1
 for(let i=0;i<end;i++){wall([xs[i],z1],[xs[i+1],z1],heights[last][i],heights[last][i+1]);wall([xs[i+1],z0],[xs[i],z0],heights[0][i+1],heights[0][i])}
 for(let j=0;j<last;j++){wall([x1,zs[j+1]],[x1,zs[j]],heights[j+1][end],heights[j][end]);wall([x0,zs[j]],[x0,zs[j+1]],heights[j][0],heights[j+1][0])}
 const sides=new T.BufferGeometry();sides.setAttribute('position',new T.Float32BufferAttribute(earth,3));sides.setAttribute('color',new T.Float32BufferAttribute(shade,3));sides.computeVertexNormals()
 surface.add(new T.Mesh(sides,mat(0xffffff,{vertexColors:true,side:T.DoubleSide})))
 // Flat strips that follow the ground: roads, creek and the lines below.
 function ribbon(path,width,colour,lift,more){
  const pts=[],pos=[],idx=[]
  for(let i=1;i<path.length;i++){
   const n=max(1,ceil(distance(path[i-1],path[i])/3))
   for(let k=i===1?0:1;k<=n;k++)pts.push([0,1].map(d=>path[i-1][d]+(path[i][d]-path[i-1][d])*k/n))
  }
  const inside=([x,z])=>x>=x0&&x<=x1&&z>=z0&&z<=z1
  pts.forEach((q,i)=>{
   const a=pts[max(0,i-1)],b=pts[min(pts.length-1,i+1)],l=distance(a,b)||1
   const nx=-(b[1]-a[1])/l*width/2,nz=(b[0]-a[0])/l*width/2
   for(const s of [-1,1]){const x=min(x1,max(x0,q[0]+s*nx)),z=min(z1,max(z0,q[1]+s*nz));pos.push(x,height(x,z)+lift,z)}
   if(i&&inside(q)&&inside(pts[i-1]))idx.push(2*i-2,2*i-1,2*i,2*i,2*i-1,2*i+1)
  })
  if(!idx.length)return null
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals()
  const m=new T.Mesh(g,mat(colour,{side:T.DoubleSide,...more}));m.receiveShadow=true;surface.add(m);return m
 }
 for(const w of site.water)if(w.name==='Wallum Creek'){const m=ribbon(w.path,7,colours.water,.16,{roughness:.25,metalness:.1});if(m)m.name='Wallum Creek'}
 const drive=ribbon(lane,6,colours.road,.09);if(drive)drive.name='Haul road'
 const disc=(centre,r,colour,y)=>{const m=new T.Mesh(new T.CircleGeometry(r,48),mat(colour));m.rotation.x=-PI/2;m.position.set(centre[0],y,centre[1]);m.receiveShadow=true;surface.add(m)}
 disc(parts.turn.centre,parts.turn.radius,colours.road,.1)
 // --- Lift and tunnels ------------------------------------------------------
 const depth=elevation-axis.level
 const targets=indexes(plan,routes)
 const drives=targets.map(({key,route,bearing})=>({key,route,colour:route.colour,angle:(bearing-90)*PI/180,bearing}))
 const lift=createLift(T,{bore,depth,drives,feed:angle,clip})
 lift.group.position.set(ox,0,oz);scene.add(lift.group)
 const run=d=>{
  // How far this heading runs before it arrives or leaves the block.
  const long=d.route.length;let n=20;while(n<Math.min(150,long-2)){const x=ox+cos(d.angle)*(n+2),z=oz+sin(d.angle)*(n+2);if(x<x0||x>x1||z<z0||z>z1)break;n+=2}
  return n
 }
 const r=bore/2
 for(const d of drives){
  d.length=run(d)
  // The tunnel's path marked on the ground, for people reading from above.
  const dash=[]
  for(let s=size.collar+1.5;s<d.length;s+=6)dash.push([[ox+cos(d.angle)*s,oz+sin(d.angle)*s],[ox+cos(d.angle)*min(d.length,s+3.6),oz+sin(d.angle)*min(d.length,s+3.6)]])
  d.marks=dash.map(q=>ribbon(q,1.5,d.colour,.24,{emissive:d.colour,emissiveIntensity:.45,roughness:.6})).filter(Boolean)
  const s=min(d.length-7,44),x=ox+cos(d.angle)*s,z=oz+sin(d.angle)*s
  d.end=[x,height(x,z)+3,z]
 }
 // One wall and one carrier serve whichever tunnel is cut open.
 const bored=new T.Group();bored.name='Open tunnel';bored.position.set(ox,-depth,oz);bored.visible=false;scene.add(bored)
 const travelOf=d=>min(38,d.length-20),furthest=Math.max(...drives.map(travelOf))+size.face
 const wall3d=ringWall(T,furthest-size.shaft,{r,clip}),carrier=segmentCarrier(T,{r})
 // Gantry rails and the carriers' slab, laid behind the machine.
 const way=trackWay(T,{r,from:size.shaft,to:furthest})
 wall3d.group.position.x=size.shaft;bored.add(wall3d.group,carrier.group,way.group)
 // --- Surface plant -----------------------------------------------------------
 const metal=mat(0xffffff,{roughness:.55,metalness:.2})
 const adopt=(group,shadow=true)=>{
  group.traverse(o=>{
   if(!o.isMesh)return
   for(const m of [].concat(o.material))m.clippingPlanes=clip
   if(shadow)o.castShadow=o.receiveShadow=true
  });return group
 }
 // Plant frame: +X runs away from the first drive, towards the wash plant.
 const frame=new T.Group();frame.position.set(ox,0,oz);frame.rotation.y=slotTurn;plant.add(frame)
 const steel=kit(T,frame,metal),{steel:grey,yellow,teal,silver,concrete,rubber,dark}=colours
 const updates=[]
 // Plan "across" is the frame's -Z.
 const across=v=>-v
 const pad=(along,over,l,w)=>steel.box(concrete,along,.06,across(over),l,.12,w)
 const conveyor=(a,b,width=.9)=>{
  const v=new T.Vector3(...b).sub(new T.Vector3(...a)),l=v.length(),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(1,0,0),v.clone().normalize())
  const mid=[0,1,2].map(i=>(a[i]+b[i])/2),flat=new T.Vector3(-v.z,0,v.x).normalize()
  steel.box(rubber,...mid,l,.12,width,q)
  for(const s of [-1,1])steel.box(yellow,mid[0]+flat.x*s*width/2,mid[1]+.03,mid[2]+flat.z*s*width/2,l,.3,.1,q)
  for(let i=0,n=max(1,Math.round(l/5));i<=n;i++){
   const x=a[0]+v.x*i/n,y=a[1]+v.y*i/n,z=a[2]+v.z*i/n
   if(y>.7)for(const s of [-1,1])steel.rod(grey,[x+flat.x*s*width*.75,.1,z+flat.z*s*width*.75],[x+flat.x*s*width*.4,y-.1,z+flat.z*s*width*.4],.07)
  }
  return {a,b,l}
 }
 const flows=[]
 // One bucket elevator raises sand from the ring belt to the wash feed.
 const rise=5.6-(lift.floor+.35)-19.8,buckets=createSandLift(T,{rise})
 buckets.group.position.set(size.shaft-.05,lift.floor+.35,0)
 frame.add(adopt(buckets.group));updates.push(buckets.update)
 const head=[size.shaft+4,5.5,0],mouth=parts.table.radius+plan.reach
 const deepSlot=-lift.floor,midSlot=(slot.from+slot.to)/2
 for(const z of [-1,1])steel.box(0x93a19f,midSlot,-deepSlot/2,z*(slot.half+.15),slot.to-slot.from,deepSlot,.3)
 steel.box(0x93a19f,slot.to+.15,-deepSlot/2,0,.3,deepSlot,2*slot.half+.6)
 steel.box(0x6f7d7c,midSlot,lift.floor+.1,0,slot.to-slot.from,.2,2*slot.half)
 for(let k=0;k<plan.lines;k++){
  const over=plan.lines===1?0:(k-.5)*15
  const wash=createWashPlant(T)
  wash.group.position.set(mouth+11,.12,across(over));frame.add(adopt(wash.group));updates.push(wash.update)
  flows.push(conveyor([head[0]-.2,head[1]-.35,across(over)*.04],[mouth+1.4,5.2,across(over)]))
  // Graded sand leaves the far end and rides over the bays.
  flows.push(conveyor([mouth+21.9,3.5,across(over)],[mouth+21.4,5.6,across(side*parts.bins.width/2+side*(parts.wash.width/2+2))]))
 }
 const washMid=mouth+11,binOver=side*(parts.wash.width/2+7)
 pad(washMid,0,parts.wash.length,parts.wash.width)
 flows.push(conveyor([mouth+21.4,5.5,across(binOver)],[washMid-parts.bins.length/2+1.5,5.5,across(binOver)]))
 pad(washMid,binOver,parts.bins.length,parts.bins.width)
 const heap=new T.ConeGeometry(1,1,28)
 for(let i=0;i<=plan.bays;i++)steel.box(concrete,washMid+(i-plan.bays/2)*5,1.1,across(binOver),.35,2.1,9.4)
 steel.box(concrete,washMid,1.1,across(binOver+side*4.6),parts.bins.length,2.1,.35)
 for(let i=0;i<plan.bays;i++){
  const m=new T.Mesh(heap,mat([0xf0d9a6,0xe2c284,0xeacf98,0xd8b377][i%4]))
  m.scale.set(2.15,2.6-.3*(i%3),3.4);m.position.set(washMid+(i-(plan.bays-1)/2)*5,m.scale.y/2+.12,across(binOver+side*.4));m.castShadow=m.receiveShadow=true;m.name='Sand bay';frame.add(m)
 }
 // Water recovery: a settling tank, a clean tank and return pipes.
 const wetOver=-side*(parts.wash.width/2+6)
 pad(washMid,wetOver,14,8)
 for(const [x,rad,h] of [[-3.4,3.1,3.6],[3.6,2.5,5.2]]){
  steel.tube(teal,washMid+x,h/2+.12,across(wetOver),rad,h);steel.tube(silver,washMid+x,h+.16,across(wetOver),rad+.06,.16)
  steel.tube(0x2f9db0,washMid+x,h+.22,across(wetOver),rad-.25,.08)
 }
 const wet=across(wetOver),edgeZ=across(-side*parts.wash.width/2)
 for(const x of [-1,.2])steel.rod(0x2f7fb0,[washMid+x,1.1,wet],[washMid+x,1.1,edgeZ],.16)
 // Segments are cast on site, stacked in threes and rolled out on a trolley.
 // The crane swaps them to the tunnel carrier. A ring is only ever built
 // inside the machine.
 const metres=routes.reduce((n,q)=>n+q.length,0),bench=side*(parts.table.radius+7)
 pad(0,bench,parts.assembly.length,parts.assembly.width)
 const factory=castingPlant(T,{bore,metres,banks:plan.banks,mirror:plan.banks===1&&plan.flip!==side})
 const laneStart=parts.table.radius+2,floorY=.17
 factory.group.position.set(0,floorY,across(side*(laneStart-laneEnd)));factory.group.rotation.y=side*PI/2
 frame.add(adopt(factory.group,false));for(const m of factory.finishes)m.clippingPlanes=clip
 // Graded sand rides from the bays to the mixer's feed belt.
 flows.push(conveyor([washMid-parts.bins.length/2,1.3,across(binOver+side*5.7)],[-9*plan.flip,3.8,across(side*(laneStart-laneEnd+11.2))]))
 // Spare stacks either side of the lane, within reach of the crane.
 const stacks=[]
 for(const s of [-1,1])for(let row=0;row<2;row++)for(let i=0;i<4;i++)stacks.push({x:s*(4.1+i*1.2),z:across(bench+side*(row*2-1)*1.25)})
 frame.add(segmentRacks(T,stacks,{r,clip,base:.12}))
 // The crane's legs stand behind its hook, so it can reach the middle of the
 // lift without touching the bucket elevator.
 const span=parts.table.radius+1.6,gantry=new T.Group(),reach3=across(side);gantry.name='Gantry crane'
 // The crane stays whole in the cutaway, so its load never hangs in mid air.
 const solidMetal=new T.MeshStandardMaterial({color:0xffffff,roughness:.55,metalness:.2})
 const crane=kit(T,gantry,solidMetal),legs=[2.5,7.6].map(v=>v*reach3)
 for(const s of [-1,1]){
  for(const z of legs){crane.rod(yellow,[s*span,.5,z],[s*(span-.4),9.4,z],.24);crane.tube(silver,s*span,.3,z,.3,.36,[0,0,PI/2])}
  crane.box(dark,s*span,.4,(legs[0]+legs[1])/2,.5,.6,6.2);crane.box(yellow,s*span,4.8,(legs[0]+legs[1])/2,.24,.24,5.2)
  crane.rod(yellow,[s*(span-.2),4.8,legs[0]],[s*(span-.4),9.3,legs[1]],.12)
  crane.box(yellow,s*(span-.4),9.6,reach3*3.2,.5,.7,8.8)
 }
 for(const w of [-.8,.8])crane.box(yellow,0,9.95,w,2*span-.6,.75,.34)
 crane.box(yellow,0,9.95,legs[1],2*span-.6,.5,.3)
 crane.box(teal,0,10.6,0,1.9,.8,2.2);crane.finish();frame.add(gantry)
 for(const s of [-1,1])steel.box(silver,s*span,.12,across(side*(parts.table.radius+3.5)),.16,.12,26)
 // Hook, ropes and the pair of stacks they carry.
 const hook=new T.Group(),cargo=segmentCarrier(T,{r,clip:[]}),ropes=new T.Group();hook.name='Crane hook'
 cargo.group.remove(cargo.group.children[0]);cargo.group.name='Stacks on the crane';hook.add(cargo.group)
 const beam=kit(T,hook,solidMetal),apex=.62*r
 beam.box(yellow,0,apex+.2,0,1.7*r,.16,.3);beam.box(dark,0,apex+.42,0,.5,.3,.36)
 for(const u of [-1,1])for(const w of [-1,1])beam.rod(silver,[u*.75*r,apex+.2,0],[u*.6*r,-.52*r,w*.42*r],.025)
 beam.finish()
 for(const u of [-.3,.3]){const m=new T.Mesh(new T.CylinderGeometry(.035,.035,1,6),solidMetal);m.position.set(u,0,0);ropes.add(m)}
 ropes.name='Crane ropes';gantry.add(hook,ropes)
 const pickAt=across(side*(laneStart-laneEnd+factory.pickup[0])),pickY=floorY+factory.pickup[1]+.555*r,yaw0=side*PI/2
 // Reef blocks cast on site, staged for collection.
 const rack=parts.rack,prototype=makeCast(T);prototype.updateMatrixWorld(true)
 const [rw,rh]=[rack.length,rack.width],nx=Math.floor(rw/4.6),nz=Math.floor(rh/4.6),poses=[],po=new T.Object3D()
 const bed=new T.Mesh(new T.BoxGeometry(rw,.16,rh),mat(concrete));bed.position.set(rack.centre[0],.08,rack.centre[1]);bed.receiveShadow=true;plant.add(bed)
 for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){po.position.set(rack.centre[0]+(i-(nx-1)/2)*4.6,-.25,rack.centre[1]+(j-(nz-1)/2)*4.6);po.rotation.y=i*.7+j;po.updateMatrix();poses.push(po.matrix.clone())}
 prototype.traverse(o=>{
  if(!o.isMesh)return
  const mesh=new T.InstancedMesh(o.geometry,o.material.clone(),poses.length);mesh.material.clippingPlanes=clip
  poses.forEach((m,i)=>mesh.setMatrixAt(i,m.clone().multiply(o.matrixWorld)));mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.name='Reef blocks';plant.add(mesh)
 })
 // A tipper waits on the turning circle and people give the scale.
 const {truck}=createLoadout(T,{length:9,lightweight:true}),[tx,tz]=parts.turn.centre,approach=Math.atan2(lane.at(-2)[1]-tz,lane.at(-2)[0]-tx)
 truck.position.set(tx+cos(approach)*2,.12,tz+sin(approach)*2);truck.rotation.y=-approach;plant.add(adopt(truck))
 const at=(along,over)=>[ox+cos(angle)*along-sin(angle)*over,oz+sin(angle)*along+cos(angle)*over]
 const people=[[-2.8,bench-side*3.4,0xff8127],[2.6,bench+side*2.4,0x218f85],[-parts.table.radius-2.2,-3.4,0xff8127]].map(([a,b,c],i)=>{
  const w=createWorker(T,c,i),[x,z]=at(a,b);w.root.position.set(x,.13,z);w.root.rotation.y=Math.atan2(ox-x,oz-z);w.pose({brief:i%2?.8:.2});plant.add(adopt(w.root));return w
 })
 // Existing buildings, kept clear of the works.
 for(const o of site.sensitive){
  if(!/Centre|building/.test(o.name)||!o.path.every(([x,z])=>x>x0&&x<x1&&z>z0&&z<z1))continue
  const ring=o.path.map(([x,z])=>new T.Vector2(x,-z)),c=o.path[0]
  const m=new T.Mesh(new T.ExtrudeGeometry(new T.Shape(ring),{depth:4,bevelEnabled:false}),mat(0xdfe4df));m.rotation.x=-PI/2;m.position.y=height(...c)-.3
  m.castShadow=m.receiveShadow=true;m.name=o.name;surface.add(m)
 }
 steel.finish()
 // Sand riding the open conveyors.
 const lumps=new T.InstancedMesh(new T.DodecahedronGeometry(.2,0),mat(colours.sand,{roughness:1}),flows.length*22)
 lumps.frustumCulled=false;lumps.name='Conveyed sand';frame.add(lumps)
 const lump=new T.Object3D()
 const carry=t=>{
  flows.forEach((f,k)=>{for(let i=0;i<22;i++){
   const q=(i/22+t*1.4/f.l)%1
   lump.position.set(...[0,1,2].map(d=>f.a[d]+(f.b[d]-f.a[d])*q));lump.position.y+=.16;lump.rotation.set(i,i*2,0);lump.updateMatrix();lumps.setMatrixAt(k*22+i,lump.matrix)
  }});lumps.instanceMatrix.needsUpdate=true
 }
 // --- Bush --------------------------------------------------------------------
 const open=canopy(yard).filter(q=>q[0]>x0+2&&q[0]<x1-2&&q[1]>z0+2&&q[1]<z1-2&&reach(q)>10&&roadside(q)>5)
 const order=open.map(q=>[q,reach(q)]).sort((a,b)=>a[1]-b[1]).map(([q])=>q)
 // Phones draw every second tree beyond the clearing, without its shadow.
 const near=trees?order.slice(0,Math.round(90*detail)):[],rest=order.slice(near.length).filter((_,i)=>detail>=1||i%2)
 const vary=(q,i)=>abs(sin(q[0]*12.9+q[1]*78.2+i))
 function plantRow(geometry,material,list,scale,shadow=true){
  const m=new T.InstancedMesh(geometry,material,list.length),o=new T.Object3D()
  list.forEach((q,i)=>{o.position.set(q[0],height(...q),q[1]);o.rotation.y=vary(q,1)*6.28;o.scale.setScalar(scale(q));o.updateMatrix();m.setMatrixAt(i,o.matrix)})
  m.castShadow=shadow;m.receiveShadow=true;m.frustumCulled=false;woods.add(m);return m
 }
 if(near.length)for(let k=0;k<3;k++){
  const group=new T.Group(),g=garden(T,group,4183+k*31);g.gum(0,0,10,k+2);g.finish()
  const list=near.filter((_,i)=>i%3===k)
  for(const m of group.children){m.material.clippingPlanes=clip;const row=plantRow(m.geometry,m.material,list,q=>.95+.55*vary(q,3),m.castShadow);row.name='Gum trees'}
 }
 // Further out, the same gum with fewer, larger leaf clusters.
 if(rest.length&&trees){
  const group=new T.Group(),g=garden(T,group,4183);g.gum(0,0,10,2);g.finish()
  const leaves=group.children.find(m=>m.name.startsWith('Gum leaves')),full=leaves.geometry,P=full.attributes.position,C=full.attributes.color,N=full.attributes.normal,U=full.attributes.uv
  const every=detail<1?9:6,out={p:[],c:[],n:[],u:[],i:[]}
  for(let k=0,n=0;k+4<P.count;k+=5*every,n++){
   const mid=[0,1,2,3].reduce((v,j)=>v.map((x,d)=>x+P.array[(k+j)*3+d]/4),[0,0,0]),grow=detail<1?2.5:2.1
   for(let j=0;j<5;j++){
    out.p.push(...[0,1,2].map(d=>mid[d]+(P.array[(k+j)*3+d]-mid[d])*grow));out.c.push(...[0,1,2].map(d=>C.array[(k+j)*3+d]))
    out.n.push(...[0,1,2].map(d=>N.array[(k+j)*3+d]));out.u.push(U.array[(k+j)*2],U.array[(k+j)*2+1])
   }
   for(let j=0;j<4;j++)out.i.push(n*5+j,n*5+(j+1)%4,n*5+4,n*5+(j+1)%4,n*5+j,n*5+4)
  }
  const light=new T.BufferGeometry()
  for(const [name,list,w] of [['position',out.p,3],['color',out.c,3],['normal',out.n,3],['uv',out.u,2]])light.setAttribute(name,new T.Float32BufferAttribute(list,w))
  light.setIndex(out.i);leaves.material.clippingPlanes=clip
  const m=plantRow(light,leaves.material,rest,q=>(detail<1?1.05:.85)+.5*vary(q,3),detail>=1),c=new T.Color()
  rest.forEach((q,i)=>m.setColorAt(i,c.set([0xffffff,0xe6ecd8,0xd9e6da,0xf3ecd2,0xd8dccb][i%5])));m.name='Bush'
  const trunk=new T.CylinderGeometry(.1,.2,7,5,1,true);trunk.translate(0,3.4,0)
  plantRow(trunk,mat(0xb9ad97),rest,q=>(detail<1?1.05:.85)+.5*vary(q,3),detail>=1).name='Trunks'
 }
 // --- Cutaway -------------------------------------------------------------------
 // A soil face on the drive line, notched for the shaft, slot and tunnel.
 const section=new T.Group();section.name='Cutaway';section.visible=false;section.position.set(ox,0,oz);scene.add(section)
 // The same sand as the machine cutaway, stretched over the full depth.
 const sand=trees?sandTexture(T):null,soil=new T.MeshBasicMaterial({map:sand,color:sand?0xf3ede9:0xc9a878,vertexColors:true,side:T.DoubleSide})
 const shadeAt=y=>.66+.34*clamp((y-base)/-base),deepness=-base
 const plug=new T.Mesh(new T.PlaneGeometry(1,1),soil)
 // Keep the sand in line when a block of ground is resized.
 const fillGround=(m,x,y,w,h,z)=>{
  m.scale.set(max(.01,w),max(.01,h),1);m.position.set(x,y,z)
  const uv=m.geometry.attributes.uv,tone=m.geometry.attributes.color||new T.BufferAttribute(new Float32Array(12),3)
  ;[[-1,1],[1,1],[-1,-1],[1,-1]].forEach(([a,b],i)=>{const u=x+a*w/2,v=y+b*h/2;uv.setXY(i,u/deepness,(v-base)/deepness);tone.setXYZ(i,shadeAt(v),shadeAt(v),shadeAt(v))})
  m.geometry.setAttribute('color',tone);uv.needsUpdate=tone.needsUpdate=true
 }
 const uncut=new T.Mesh(new T.PlaneGeometry(1,1),soil)
 uncut.name='Ground below the sinking deck'
 // Sand seen through the thin gap around the machine and wall.
 const hole=new T.Mesh(new T.CylinderGeometry(rimRadii*r,rimRadii*r,1,48,1,true).rotateZ(PI/2),new T.MeshBasicMaterial({color:0x6b4e2d,side:T.DoubleSide,clippingPlanes:clip}))
 hole.name='Bored hole';section.add(hole)
 const guide=new T.Mesh(new T.PlaneGeometry(1,.34),new T.MeshBasicMaterial({side:T.DoubleSide}))
 let face,cutDrive=null,facing=1
 function openCut(d){
  cutDrive=d;section.visible=true;section.rotation.y=-d.angle
  if(face){section.remove(face);face.geometry.dispose()}
  const c=cos(d.angle),s=sin(d.angle),a=size.shaft
  let back=-20;while(back>-150){const x=ox+c*(back-2),z=oz+s*(back-2);if(x<x0||x>x1||z<z0||z>z1)break;back-=2}
  const slotHere=abs(d.angle-angle)<.02,notch=slotHere?-slot.to:-a,rim=r*rimRadii
  const line=[];for(let u=back;u<=d.length;u+=2)if(u<notch-.2||u>a+.2)line.push([u,height(ox+c*u,oz+s*u)])
  const left=line.filter(q=>q[0]<0),right=line.filter(q=>q[0]>0)
  const shape=new T.Shape(),low=lift.floor
  const points=[[back,base],...left,[notch,0],[notch,low],[a,low],[a,-depth-rim],[d.length,-depth-rim],[d.length,base]]
  points.forEach(([u,y],i)=>i?shape.lineTo(u,y):shape.moveTo(u,y))
  const upper=new T.Shape(),over=[[a,-depth+rim],[a,0],...right,[d.length,right.at(-1)[1]],[d.length,-depth+rim]]
  over.forEach(([u,y],i)=>i?upper.lineTo(u,y):upper.moveTo(u,y))
  const g=new T.ShapeGeometry([shape,upper]),q=g.attributes.position,uv=g.attributes.uv,tone=[]
  for(let i=0;i<q.count;i++){const k=shadeAt(q.getY(i));tone.push(k,k,k);uv.setXY(i,q.getX(i)/deepness,(q.getY(i)-base)/deepness)}
  g.setAttribute('color',new T.Float32BufferAttribute(tone,3))
  face=new T.Mesh(g,soil);section.add(face,plug,guide,uncut)
  guide.material.color.set(d.colour)
  const n=new T.Vector3(sin(d.angle)*facing,0,-cos(d.angle)*facing)
  clip[0].setFromNormalAndCoplanarPoint(n,new T.Vector3(ox,0,oz))
 }
 function closeCut(){section.visible=false;cutDrive=null;clip[0].constant=far}
 function set({key=plan.arm,down=0,out=0,build=null,angle:aim,time=0,cut=false,towards=1}={}){
  const d=drives.find(q=>q.key===key)||drives[0],travel=travelOf(d)
  if(cut&&(cutDrive!==d||facing!==towards)){facing=towards;openCut(d)}
  if(!cut&&cutDrive)closeCut()
  lift.set({down,angle:aim??d.angle,out,reach:travel,build:null,time,active:out>0||cut?d.key:null,open:cut})
  const {face,reach:gone}=lift.at
  // Ground ahead of the cutter stays solid.
  const nose=max(size.shaft,face+machineRadii.nose*r+.01),left=d.length-nose
  plug.visible=guide.visible=section.visible&&left>.2
  fillGround(plug,nose+left/2,-depth,left,2*rimRadii*r,.03*facing)
  hole.scale.x=nose-size.shaft+.01;hole.position.set((nose+size.shaft)/2,-depth,0)
  guide.scale.x=left;guide.position.set(nose+left/2,-depth,.08*facing)
  // A self-sinking deck digs as it goes, so the ground beneath it is whole.
  const under=down*lift.bottom-2.5,solid=under-lift.floor
  uncut.visible=section.visible&&lift.sinking&&solid>.1
  fillGround(uncut,0,lift.floor+solid/2,2*size.shaft,solid,.03*facing)
  bored.visible=section.visible;bored.rotation.y=-d.angle
  wall3d.show(lift.at.rings);way.lay(face-machineRadii.bay*r-.02)
  // One round trip. Stacks go trolley, crane, carrier, machine. Everything is
  // read from the machine, so scrubbing back replays it. While it drives, two
  // trips go by at speed. Then one carrier waits as its six segments go in.
  const first=(size.length+.6)/max(1,gone/max(out,.001)),active=down===1&&out>first
  const during=build===null?0:clamp((build-.24)/.69)
  let beat=active?((out-first)/(1-first)*2)%1:0,sent=beat
  if(build!==null){
   sent=build<.24?build/.24*.78:build>.93?.8+(build-.93)/.07*.2:.78
   beat=build<.24?sent:min(1,.78+during*2)
  }
  // Swap the parked carrier for the machine's own while it unloads.
  const working=build!==null&&build>=.24&&build<=.93
  if(working||build>.93)lift.set({down,angle:aim??d.angle,out,reach:travel,build:during,time,active:d.key,open:cut})
  api.face=face;api.action=lift.at.op?.working?lift.at.op:null
  const part=(p,q)=>ease(clamp((beat-p)/(q-p))),held=active&&beat>=.12&&beat<.56
  const move=(p,q)=>ease(clamp((sent-p)/(q-p)))
  const dig=part(0,.1)*(1-part(.12,.22)),low=part(.36,.54)*(1-part(.58,.72)),away=part(.22,.36)*(1-part(.72,.92))
  carrier.group.visible=active&&!working;carrier.load.visible=active&&sent>=.56&&sent<.8
  carrier.group.position.x=(face-dock*r)*move(.58,.78)*(1-move(.82,1))
  const parked=ease(clamp(down*6)),z=active?pickAt*(1-away):pickAt*parked
  gantry.position.z=z
  const rest=6.4,deckY=-depth,y=active?rest+(pickY-rest)*dig+(deckY-rest)*low:rest
  hook.position.y=y;hook.rotation.y=active?yaw0+(PI-(d.angle-angle)-yaw0)*away:yaw0
  cargo.group.visible=held
  for(const m of ropes.children){const top=9.9,end=y+apex+.5;m.scale.y=max(.1,top-end);m.position.y=(top+end)/2}
  // The trolley goes back for two more stacks while the crane is busy.
  factory.update(time,{trolley:active?24*part(.24,.5)*(1-part(.56,.98)):0,loaded:active?beat<.12||beat>=.53:true})
  for(const q of drives){
   for(const m of q.marks)m.material.emissiveIntensity=q===d?.85:.3
  }
  for(const f of updates)f(time)
  carry(time)
 }
 const api={face:size.face,action:null,r}
 set()
 const [ex,ez]=at(-(size.shaft+2),0)
 return Object.assign(api,{scene,elevator:[ex,7.5,ez],at,height,ground:skin,photo:photo[0],set,lift,drives,depth,origin:[ox,0,oz],angle,side,
  works:{wash:at(-washMid,0),bins:at(-washMid,binOver),rack:rack.centre,bench:at(0,bench),cast:at(plan.banks===2?0:plan.flip*7,side*(parts.table.radius+33.5)),lane:at(0,side*(parts.table.radius+17))},counts:{near:near.length,far:rest.length},plan})
}
