// The Amity yards in 3D. One builder serves 82 Claytons Road and Reserve South.
// It reads the same plan as the flat drawings, so moving a part in
// amity-yard.js moves it here too. Metres: x east, y up, z south. The yard
// level is y = 0. No drawing or picture stands in for a machine.
import {groundAt} from './amity-relief.js'
import {gap,distance,roadGap} from './yard-geometry.js'
import {contains} from './yard-plans.js'
import {local} from './tunnel-plan.js'
import {createWashPlant,createSandLift} from './mallon-wash-plant.js'
import {createLoadout} from './mallon-loadout.js'
import {createWorker} from './mallon-crew.js'
import {makeCast} from './reef-cast.js'
import {plantBush} from './bush.js'
import {canopy} from './amity-trees.js'
import {indexes} from './yard-launcher.js'
import {createLift,liftSize,kit,ease,clamp} from './launch-lift.js'
import {neighbourPlan,createNeighbours} from './amity-neighbours.js'
import {castingPlant,laneEnd} from './segment-plant.js'
import {segmentRacks,segmentCarrier,ringWall,ringMetres,dock} from './lining-stacks.js'
import {trackWay,machineRadii} from './live-tbm.js'
import {bore} from './amity-yard.js'
import {sandTexture} from './section-sand.js'

const {PI,cos,sin,min,max,abs,hypot,ceil}=Math
// Diorama edges and the matching aerial photo, west, south, east, north.
export const blocks={
 claytons:{edge:[-116,-128,112,96],photo:['images/amity-claytons-site.jpg',153.4425,-27.4049,153.447,-27.4009]},
 // Wide enough to take in the community club, the cricket field and its sheds.
 reserve:{edge:[-104,-205,222,96],photo:['images/amity-reserve-site.jpg',153.436,-27.4075,153.443,-27.4]}
}
// The hole is a little wider than the wall. Grout fills the gap.
const rimRadii=machineRadii.wide+.012
const base=-44,far=1e6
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
 // Two planes, so a cutaway can take out a wedge and leave the rest standing.
 const scene=new T.Group(),clip=[0,1].map(()=>new T.Plane(new T.Vector3(0,0,1),far))
 scene.name='Amity yard 3D · '+yard
 const surface=new T.Group(),plant=new T.Group(),woods=new T.Group()
 surface.name='Ground';plant.name='Surface plant';woods.name='Canopy'
 scene.add(surface,plant,woods)
 const mat=(color,more={})=>new T.MeshStandardMaterial({color,roughness:.9,clippingPlanes:clip,...more})
 const {origin,angle}=axis
 const works=Object.entries(parts).filter(([k])=>k!=='pit').map(([,p])=>p.ring)
 const reach=p=>works.reduce((n,r)=>min(n,gap(r,[p,p],true,false)),Infinity)
 const roadside=p=>plan.road.reduce((n,r)=>min(n,gap(r.ring,[p,p],true,false)),Infinity)
 // Real streets from OpenStreetMap. Widths are typical sizes, not a survey.
 const streets=site.roads.map(r=>({...r,named:/Road|Drive|Close/.test(r.name),width:/Road|Drive|Close/.test(r.name)?6.4:/aisle/i.test(r.name)?5.2:4}))
 const verge=p=>streets.reduce((n,r)=>min(n,roadGap(p,r.path)-r.width/2),Infinity)
 const next=neighbourPlan(site),beside=p=>next?next.clear(p):Infinity
 // Level the works and blend back to the surveyed ground over 9 m.
 const height=(x,z)=>{
  const raw=(smoothGround(yard,x,z)??elevation)-elevation
  return raw*ease(reach([x,z])/9)
 }
 // --- Ground --------------------------------------------------------------
 const [ox,oz]=origin,square=ceil(liftSize(bore).collar+2),step=3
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
 const slotTurn=-(angle+PI),slot={from:size.shaft-.12,to:size.shaft+4.7,half:1.5}
 const apron=new T.Mesh(new T.ShapeGeometry(slab,72),mat(0xc2ad84));apron.rotation.x=-PI/2
 apron.position.set(ox,0,oz);apron.receiveShadow=true;surface.add(apron)
 // Cleared ground around the works. The photo shows canopy here, so without
 // this the yard would sit on dark treetops.
 const cleared=[],tint=[],sandy=new T.Color(0xc9b388)
 zs.forEach((z,j)=>xs.forEach((x,i)=>{
  const a=1-ease((min(reach([x,z]),roadside([x,z])+4,verge([x,z])+7,beside([x,z])+8)-10)/6)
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
 // `dash` paints a broken line: how many steps on, out of how many.
 function ribbon(path,width,colour,lift,more,dash){
  const pts=[],pos=[],idx=[]
  for(let i=1;i<path.length;i++){
   const n=max(1,ceil(distance(path[i-1],path[i])/(dash?1.5:3)))
   for(let k=i===1?0:1;k<=n;k++)pts.push([0,1].map(d=>path[i-1][d]+(path[i][d]-path[i-1][d])*k/n))
  }
  const inside=([x,z])=>x>=x0&&x<=x1&&z>=z0&&z<=z1
  pts.forEach((q,i)=>{
   const a=pts[max(0,i-1)],b=pts[min(pts.length-1,i+1)],l=distance(a,b)||1
   const nx=-(b[1]-a[1])/l*width/2,nz=(b[0]-a[0])/l*width/2
   for(const s of [-1,1]){const x=min(x1,max(x0,q[0]+s*nx)),z=min(z1,max(z0,q[1]+s*nz));pos.push(x,height(x,z)+lift,z)}
   if(i&&inside(q)&&inside(pts[i-1])&&(!dash||i%dash[1]<dash[0]))idx.push(2*i-2,2*i-1,2*i,2*i,2*i-1,2*i+1)
  })
  if(!idx.length)return null
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals()
  const m=new T.Mesh(g,mat(colour,{side:T.DoubleSide,...more}));m.receiveShadow=true;surface.add(m);return m
 }
 // A painted sheet that shares the ground's own corners, so nothing pokes through.
 function overlay([a,b,c,d],draw,{scale=8,name}={}){
  const [i0,i1]=[a,c].map((v,k)=>k?xs.findIndex(x=>x>=v):xs.findLastIndex(x=>x<=v)),[j0,j1]=[b,d].map((v,k)=>k?zs.findIndex(z=>z>=v):zs.findLastIndex(z=>z<=v)),wide=i1-i0+1,pos=[],uv=[],idx=[]
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){pos.push(xs[i],heights[j][i]+.07,zs[j]);uv.push((xs[i]-a)/(c-a),1-(zs[j]-b)/(d-b))}
  for(let j=0;j<j1-j0;j++)for(let i=0;i<wide-1;i++){const k=j*wide+i;idx.push(k,k+wide,k+1,k+1,k+wide,k+wide+1)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
  let map=null
  if(typeof document!=='undefined'){const e=document.createElement('canvas');e.width=Math.round((c-a)*scale);e.height=Math.round((d-b)*scale);draw(e.getContext('2d'),e.width,e.height);map=new T.CanvasTexture(e);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8}
  const m=new T.Mesh(g,mat(0xffffff,{map,transparent:true,depthWrite:false,roughness:1}));m.name=name;m.receiveShadow=true;m.renderOrder=1;surface.add(m);return m
 }
 for(const w of site.water)if(w.name==='Wallum Creek'){const m=ribbon(w.path,7,colours.water,.16,{roughness:.25,metalness:.1});if(m)m.name='Wallum Creek'}
 const drive=ribbon(lane,6,colours.road,.09);if(drive)drive.name='Haul road'
 for(const s of streets){
  const edge=ribbon(s.path,s.width+3,0xb7a37d,.07);if(!edge)continue
  edge.name='Verge';ribbon(s.path,s.width,0x4b5053,.15,{roughness:.95}).name=s.name
  if(s.named)ribbon(s.path,.16,0xf3f1e6,.19,{},[2,7]).name='Centre line'
 }
 // Where the site meets the street: open gates and a sign on the haul road.
 const gate=lane.at(-2),from=lane.at(-3),inward=Math.atan2(gate[1]-from[1],gate[0]-from[0]),entry=new T.Group();entry.name='Site gate'
 entry.position.set(gate[0],height(...gate),gate[1]);entry.rotation.y=-inward;surface.add(entry)
 {
  const k=kit(T,entry,mat(0xffffff,{roughness:.6,metalness:.2}))
  for(const s of [-1,1]){
   k.box(colours.yellow,0,.95,s*3.7,.2,1.9,.2)
   // Each leaf stands open, back along the track.
   for(const y of [.25,.8,1.35])k.box(colours.silver,1.75,y,s*3.7,3.3,.06,.06)
   for(let i=0;i<=6;i++)k.box(colours.silver,.15+i*.53,.8,s*3.7,.05,1.2,.05)
  }
  k.box(colours.teal,-.1,1.5,-5.1,.12,1.3,2);k.box(colours.white,-.17,1.62,-5.1,.03,.5,1.6);for(const z of [-5.9,-4.3])k.box(colours.steel,0,.75,z,.1,1.5,.1);k.finish()
 }
 // Where each street name goes: the entrance for the site's own road, or else
 // the point on the street nearest the works.
 const labels=streets.filter(s=>s.named).map(s=>{
  const spots=[];for(let i=1;i<s.path.length;i++){const [a,b]=[s.path[i-1],s.path[i]],n=max(1,ceil(distance(a,b)/4));for(let k=0;k<=n;k++)spots.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n])}
  const near=spots.filter(([x,z])=>x>x0+6&&x<x1-6&&z>z0+6&&z<z1-6).sort((a,b)=>distance(a,gate)-distance(b,gate))[0]
  return near&&{name:s.name,at:[near[0],height(...near)+1.2,near[1]]}
 }).filter(Boolean)
 const disc=(centre,r,colour,y)=>{const m=new T.Mesh(new T.CircleGeometry(r,48),mat(colour));m.rotation.x=-PI/2;m.position.set(centre[0],y,centre[1]);m.receiveShadow=true;surface.add(m)}
 disc(parts.turn.centre,parts.turn.radius,colours.road,.1)
 // --- Lift and tunnels ------------------------------------------------------
 const depth=elevation-axis.level
 const targets=indexes(plan,routes)
 const drives=targets.map(({key,route,bearing})=>({key,route,colour:route.colour,angle:(bearing-90)*PI/180,bearing}))
 // Sand comes down on the side away from the segment lane.
 const lift=createLift(T,{bore,depth,drives,feed:angle,clip,hand:-side})
 lift.group.position.set(ox,0,oz);scene.add(lift.group)
 const toEdge=a=>{const c=cos(a),s=sin(a);return min(c>0?(x1-ox)/c:c<0?(x0-ox)/c:1e9,s>0?(z1-oz)/s:s<0?(z0-oz)/s:1e9)-.02}
 const run=d=>{
  // How far this heading runs before it arrives or leaves the block.
  const long=d.route.length;let n=20;while(n<Math.min(150,long-2)){const x=ox+cos(d.angle)*(n+2),z=oz+sin(d.angle)*(n+2);if(x<x0||x>x1||z<z0||z>z1)break;n+=2}
  return n
 }
 const r=bore/2
 for(const d of drives){
  d.length=run(d)
  const shown=min(d.route.length,toEdge(d.angle)-1)
  // The tunnel's path marked on the ground, for people reading from above.
  const dash=[]
  for(let s=size.collar+1.5;s<shown;s+=6)dash.push([[ox+cos(d.angle)*s,oz+sin(d.angle)*s],[ox+cos(d.angle)*min(shown,s+3.6),oz+sin(d.angle)*min(shown,s+3.6)]])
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
 wall3d.group.position.x=size.shaft;bored.add(wall3d.group,way.group)
 // The carrier shows in every view. In the open ones it is under the ground anyway.
 const rails=new T.Group();rails.name='Carrier route';rails.position.copy(bored.position);rails.add(carrier.group);scene.add(rails)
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
 // It stands in a hole drilled before the shaft, so sand always has a way up.
 const {inlet}=lift.sand,boot=inlet[1]-3.4,upAt=inlet[0]-.11,rise=5.6-boot-19.8,buckets=createSandLift(T,{rise,open:true})
 buckets.group.position.set(upAt,boot,0)
 frame.add(adopt(buckets.group));updates.push(buckets.update)
 const head=[upAt+4.05,5.5,0],mouth=parts.table.radius+plan.reach
 const deepSlot=.25-boot,midSlot=(slot.from+slot.to)/2
 for(const z of [-1,1])steel.box(0x93a19f,midSlot,-deepSlot/2,z*(slot.half+.15),slot.to-slot.from,deepSlot,.3)
 steel.box(0x93a19f,slot.to+.15,-deepSlot/2,0,.3,deepSlot,2*slot.half+.6)
 steel.box(0x6f7d7c,midSlot,boot-.12,0,slot.to-slot.from,.2,2*slot.half)
 // Beams brace the open side of the hole against the shaft wall.
 for(let y=-1.5;y>lift.floor+3;y-=3)steel.box(0x93a19f,slot.from+.32,y,0,.4,.34,2*slot.half+.5)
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
 const metres=routes.reduce((n,q)=>n+q.length,0),bench=side*(parts.table.radius+8)
 pad(0,bench,parts.assembly.length,parts.assembly.width)
 const factory=castingPlant(T,{bore,metres,banks:plan.banks,mirror:plan.banks===1&&plan.flip!==side})
 const laneStart=parts.table.radius+2,floorY=.17
 factory.group.position.set(0,floorY,across(side*(laneStart-laneEnd)));factory.group.rotation.y=side*PI/2
 frame.add(adopt(factory.group,false));for(const m of factory.finishes)m.clippingPlanes=clip
 // Graded sand rides from the bays to the mixer's feed belt.
 flows.push(conveyor([washMid-parts.bins.length/2,1.3,across(binOver+side*5.7)],[-9*plan.flip,3.8,across(side*(laneStart-laneEnd+11.2))]))
 // Spare stacks either side of the lane, within reach of the crane.
 const stacks=[]
 const apartBy=ringMetres(r)+.35
 for(const s of [-1,1])for(let row=0;row<2;row++)for(let i=0;i<4;i++)stacks.push({x:s*(3.9+apartBy*(i+.5)),z:across(bench+side*(row*2-1)*1.75)})
 frame.add(segmentRacks(T,stacks,{r,clip,base:.12}))
 // The crane stands still beside the shaft, over the end of the trolley lane. Only
 // its hook moves, out along the boom and back. Its feet never leave solid ground,
 // so it stays whole in the cutaway and its load never hangs in mid air.
 const solidMetal=new T.MeshStandardMaterial({color:0xffffff,roughness:.55,metalness:.2})
 const gantry=new T.Group(),crane=kit(T,gantry,solidMetal),z=v=>across(side*v);gantry.name='Gantry crane'
 // Everything past the shaft's edge moves out with the size of the hole.
 const rim=parts.table.radius,foot={x:3.1,near:rim+2.6,far:rim+9.6},high=12.5,boom=high+.62,mast=rim+4,tail=rim+11.6,tip=-2.2
 for(const s of [-1,1]){
  for(const v of [foot.near,foot.far]){
   crane.box(dark,s*foot.x,.28,z(v),.8,.36,.9);crane.rod(yellow,[s*foot.x,.4,z(v)],[s*2.25,high,z(v)],.21)
   // Piles carry the crane beside the open shaft. They only show in a cutaway.
   crane.tube(0x93a19f,s*foot.x,-6.6,z(v),.36,13)
  }
  crane.box(yellow,s*2.52,4.9,z((foot.near+foot.far)/2),.2,.24,foot.far-foot.near);crane.rod(yellow,[s*2.52,4.9,z(foot.near)],[s*2.25,high,z(foot.far)],.1);crane.rod(yellow,[s*foot.x,.5,z(foot.far)],[s*2.52,4.9,z(foot.near)],.1)
  crane.box(yellow,s*2.25,high,z((foot.near+foot.far)/2),.36,.42,foot.far-foot.near+.4)
  crane.box(yellow,s*.78,boom,z((tip+tail)/2),.34,.86,tail-tip+.5)
  // Ties from a short mast hold up the long arm of the boom.
  crane.rod(yellow,[s*2.25,high,z(foot.near)],[s*.4,high+5.4,z(mast)],.16);for(const v of [1.6,rim*.5])crane.rod(silver,[s*.4,high+5.3,z(mast)],[s*.78,boom+.42,z(v)],.06);crane.rod(silver,[s*.4,high+5.3,z(mast)],[s*.78,boom+.42,z(tail-1)],.06)
 }
 for(const v of [foot.near,foot.far])crane.box(yellow,0,high,z(v),4.8,.5,.36);for(const v of [tip,rim*.28,rim*.58,rim*.86,tail])crane.box(yellow,0,boom,z(v),1.8,.4,.3)
 crane.box(yellow,0,high+5.35,z(mast),1.1,.24,.26);crane.box(0x93a19f,0,boom-.4,z(tail-1.1),1.25,1.8,2.2);crane.box(0xff5a3c,0,boom+.56,z(tip),.3,.26,.3);crane.finish();frame.add(gantry)
 // Hook, ropes and the pair of stacks they carry, all under one trolley.
 const runner=new T.Group(),hook=new T.Group(),cargo=segmentCarrier(T,{r,clip:[]}),ropes=new T.Group();hook.name='Crane hook';runner.name='Crane trolley'
 const cart=kit(T,runner,solidMetal);cart.box(teal,0,boom+.72,0,2.1,.46,1.7);cart.box(dark,0,boom+1.05,.1,1.1,.4,.9);for(const s of [-1,1])for(const v of [-.6,.6])cart.tube(silver,s*.78,boom+.46,v,.16,.2,[0,0,PI/2]);cart.finish()
 cargo.group.remove(cargo.group.children[0]);cargo.group.name='Stacks on the crane';hook.add(cargo.group)
 const beam=kit(T,hook,solidMetal),apex=.62*r
 beam.box(yellow,0,apex+.2,0,1.7*r,.16,.3);beam.box(dark,0,apex+.42,0,.5,.3,.36)
 for(const u of [-1,1])for(const w of [-1,1])beam.rod(silver,[u*.75*r,apex+.2,0],[u*.6*r,-.52*r,w*.42*r],.025)
 beam.finish()
 for(const u of [-.3,.3]){const m=new T.Mesh(new T.CylinderGeometry(.035,.035,1,6),solidMetal);m.position.set(u,0,0);ropes.add(m)}
 ropes.name='Crane ropes';runner.add(hook,ropes);gantry.add(runner)
 const pickAt=z(laneStart-laneEnd+factory.pickup[0]),pickY=floorY+factory.pickup[1]+.555*r,yaw0=side*PI/2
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
 const people=[[-4.6,bench-side*4.4,0xff8127],[2.6,bench+side*2.4,0x218f85],[-parts.table.radius-2.2,-3.4,0xff8127]].map(([a,b,c],i)=>{
  const w=createWorker(T,c,i),[x,z]=at(a,b);w.root.position.set(x,.13,z);w.root.rotation.y=Math.atan2(ox-x,oz-z);w.pose({brief:i%2?.8:.2});plant.add(adopt(w.root));return w
 })
 // The club, field and sheds next door, so people can find where they are.
 const places=next?createNeighbours(T,next,{group:surface,height,mat,ribbon,overlay,detail}):[]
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
 const open=canopy(yard).filter(q=>q[0]>x0+2&&q[0]<x1-2&&q[1]>z0+2&&q[1]<z1-2&&reach(q)>10&&roadside(q)>5&&verge(q)>4.4&&beside(q)>2.6)
 const bush=plantBush(T,woods,open,{near:reach,height,clip,detail,draw:trees})
 // --- Cutaway -------------------------------------------------------------------
 // A wedge comes out of the ground. One face runs down the middle of the chosen
 // tunnel. The wedge opens towards ground with nothing on it, so the crane, the
 // segment lane and the sand elevator always keep something to stand on.
 const section=new T.Group(),returnFace=new T.Group();section.name='Cutaway';returnFace.name='Cutaway return face'
 for(const g of [section,returnFace]){g.visible=false;g.position.set(ox,0,oz);scene.add(g)}
 const held=[[angle+side*PI/2,Math.atan2(foot.x+1.2,foot.near)],[angle+PI,Math.atan2(slot.half+.75,slot.from)]],round=a=>((a%(2*PI))+2*PI)%(2*PI)
 function cutOf(d){
  const room=way=>min(PI,...held.map(([a,half],i)=>{
   const away=round((a-d.angle)*way)
   // The first drive points straight away from the elevator, so cut through both.
   if(i&&abs(away-PI)<.03)return PI
   return min(away,2*PI-away)<half?0:away-half
  }))
  // Prefer the wedge that also looks across the shaft at the sand elevator.
  const open=way=>{
   const width=room(way),straight=width===PI&&abs(Math.sin((d.angle-angle)/2))<.015
   let yaw=d.angle+way*min(PI/2,width*.62)
   // Lean towards the elevator, but never so far that the tunnel is seen end on.
   if(!straight){const lean=Math.atan2(sin(angle-yaw),cos(angle-yaw)),most=way*lean>0?max(0,width-.45-abs(yaw-d.angle)):max(0,abs(yaw-d.angle)-1);yaw+=Math.sign(lean)*min(abs(lean)*.7,most,.5)}
   return {way,width,yaw,score:width<1.6?width:2+(straight?2:max(0,cos(yaw-angle)))+width/9}
  }
  let best=[open(-side),open(side)].sort((p,q)=>q.score-p.score)[0]
  // Right under the crane there is no clear side. Its piles hold it up there.
  if(best.width<1.6)best={way:-side,width:PI,yaw:d.angle-side*PI/2,piles:true}
  // Sand takes the open way round the ring belt, unless that is nearly a full lap.
  const chute=d.angle+lift.sand.lean,lap=round((lift.sand.gate-chute)*best.way),ringWay=lap<5.05?best.way:-best.way
  return {...best,far:d.angle+best.way*best.width,ringWay,ring:lap<5.05?best.yaw:chute+ringWay*(2*PI-lap)/2}
 }
 // The same sand as the machine cutaway, stretched over the full depth.
 const sand=trees?sandTexture(T):null;if(sand)sand.wrapT=T.MirroredRepeatWrapping
 const soil=new T.MeshBasicMaterial({map:sand,color:sand?0xf3ede9:0xc9a878,vertexColors:true,side:T.DoubleSide})
 const layers=27,shadeAt=y=>.62+.38*clamp((y+layers)/layers)
 const block=()=>new T.Mesh(new T.PlaneGeometry(1,1),soil),plug=block(),uncut=[block(),block()]
 // Keep the sand in line when a block of ground is resized.
 const fillGround=(m,x,y,w,h,z)=>{
  m.scale.set(max(.01,w),max(.01,h),1);m.position.set(x,y,z)
  const uv=m.geometry.attributes.uv,tone=m.geometry.attributes.color||new T.BufferAttribute(new Float32Array(12),3)
  ;[[-1,1],[1,1],[-1,-1],[1,-1]].forEach(([a,b],i)=>{const u=x+a*w/2,v=y+b*h/2;uv.setXY(i,u/layers,(v+layers)/layers);tone.setXYZ(i,shadeAt(v),shadeAt(v),shadeAt(v))})
  m.geometry.setAttribute('color',tone);uv.needsUpdate=tone.needsUpdate=true
 }
 for(const m of uncut)m.name='Ground below the sinking deck'
 // Sand seen through the thin gap around the machine and wall.
 const hole=new T.Mesh(new T.CylinderGeometry(rimRadii*r,rimRadii*r,1,48,1,true).rotateZ(PI/2),new T.MeshBasicMaterial({color:0x6b4e2d,side:T.DoubleSide,clippingPlanes:clip}))
 hole.name='Bored hole';section.add(hole)
 const guide=new T.Mesh(new T.PlaneGeometry(1,.34),new T.MeshBasicMaterial({side:T.DoubleSide}))
 section.add(plug,guide,uncut[0]);returnFace.add(uncut[1])
 const faces=[null,null];let cutDrive=null,cut=null
 function draw(group,k,outlines){
  if(faces[k]){group.remove(faces[k]);faces[k].geometry.dispose()}
  const g=new T.ShapeGeometry(outlines.map(points=>{const shape=new T.Shape();points.forEach(([u,y],i)=>i?shape.lineTo(u,y):shape.moveTo(u,y));return shape})),q=g.attributes.position,uv=g.attributes.uv,tone=[]
  for(let i=0;i<q.count;i++){const v=shadeAt(q.getY(i));tone.push(v,v,v);uv.setXY(i,q.getX(i)/layers,(q.getY(i)+layers)/layers)}
  g.setAttribute('color',new T.Float32BufferAttribute(tone,3));faces[k]=new T.Mesh(g,soil);group.add(faces[k])
 }
 function openCut(d){
  cutDrive=d;cut=cutOf(d);section.visible=returnFace.visible=true;section.rotation.y=-d.angle;returnFace.rotation.y=-cut.far
  const a=size.shaft,low=lift.floor-.27,rim=r*rimRadii,ground=(t,from,to)=>{const line=[];for(let u=from;u<to;u+=2)line.push([u,height(ox+cos(t)*u,oz+sin(t)*u)]);line.push([to,height(ox+cos(t)*to,oz+sin(t)*to)]);return line}
  // Down the tunnel: solid below it, solid above it, solid past its end.
  const edge=toEdge(d.angle),end=min(d.length,edge),shapes=[[[0,base],[0,low],[a,low],[a,-depth-rim],[end,-depth-rim],[end,base]],[[a,-depth+rim],[a,0],...ground(d.angle,a+.2,end),[end,-depth+rim]]]
  if(edge-end>.3)shapes.push([[end,base],...ground(d.angle,end,edge),[edge,base]])
  draw(section,0,shapes)
  // The other face, notched where it meets the elevator's hole.
  const far=toEdge(cut.far),notch=abs(round(cut.far-angle)-PI)<.03?[[slot.from,low],[slot.from,boot-.2],[slot.to,boot-.2],[slot.to,0]]:[[a,low],[a,0]]
  draw(returnFace,1,[[[0,base],[0,low],...notch,...ground(cut.far,notch.at(-1)[0]+.2,far),[far,base]]])
  guide.material.color.set(d.colour)
  const [p,q]=cut.way>0?[d.angle,cut.far]:[cut.far,d.angle],o=new T.Vector3(ox,0,oz)
  clip[0].setFromNormalAndCoplanarPoint(new T.Vector3(sin(p),0,-cos(p)),o);clip[1].setFromNormalAndCoplanarPoint(new T.Vector3(-sin(q),0,cos(q)),o)
 }
 function closeCut(){section.visible=returnFace.visible=false;cutDrive=null;for(const c of clip)c.constant=far}
 function set({key=plan.arm,down=0,out=0,build=null,angle:aim,time=0,cut:opened=false}={}){
  const d=drives.find(q=>q.key===key)||drives[0],travel=travelOf(d)
  if(opened&&cutDrive!==d)openCut(d)
  if(!opened&&cutDrive)closeCut()
  const facing=cut?.way||1
  const shown={down,angle:aim??d.angle,out,reach:travel,time,active:out>0||opened?d.key:null,open:opened,mirror:facing,ringWay:cut?.ringWay}
  lift.set({...shown,build:null})
  const {face,reach:gone}=lift.at
  // Ground ahead of the cutter stays solid.
  const nose=max(size.shaft,face+machineRadii.nose*r+.01),left=d.length-nose
  plug.visible=guide.visible=section.visible&&left>.2
  fillGround(plug,nose+left/2,-depth,left,2*rimRadii*r,.03*facing)
  hole.scale.x=nose-size.shaft+.01;hole.position.set((nose+size.shaft)/2,-depth,0)
  guide.scale.x=left;guide.position.set(nose+left/2,-depth,.08*facing)
  // A self-sinking deck digs as it goes, so the ground beneath it is whole.
  const under=down*lift.bottom-2.5,solid=under-lift.floor
  for(const [i,m] of uncut.entries()){m.visible=section.visible&&lift.sinking&&solid>.1;fillGround(m,size.shaft/2,lift.floor+solid/2,size.shaft,solid,.03*facing*(i?-1:1))}
  bored.visible=section.visible;bored.rotation.y=rails.rotation.y=-d.angle
  wall3d.show(lift.at.rings);way.lay(face-machineRadii.bay*r-.02)
  // One delivery, slow enough to follow. Stacks go trolley, crane, carrier, machine.
  // The carrier starts inside the machine, comes back empty for its load, then waits
  // at the machine as the six segments go in. Scrubbing back replays all of it.
  const active=down===1&&out>.1,during=build===null?0:clamp((build-.24)/.69)
  let sent=active?.56*(out-.1)/.9:0,beat=sent
  if(build!==null){
   sent=build<.24?.56+.22*build/.24:build>.93?.8+(build-.93)/.07*.2:.78
   // The hook lets go, climbs clear, then rolls home at its own pace.
   beat=min(1,.56+build/.93*.44)
  }
  // Swap the parked carrier for the machine's own while it unloads.
  const working=build!==null&&build>=.24&&build<=.93
  if(working||build>.93)lift.set({...shown,build:during,active:d.key})
  api.face=face;api.action=lift.at.op?.working?lift.at.op:null
  const part=(p,q)=>ease(clamp((beat-p)/(q-p))),held=active&&beat>=.09&&beat<.56
  const move=(p,q)=>ease(clamp((sent-p)/(q-p)))
  const dig=part(0,.08)*(1-part(.1,.18)),low=part(.4,.55)*(1-part(.56,.72)),away=part(.17,.42)*(1-part(.72,.94))
  carrier.group.visible=!working;carrier.load.visible=out<.25||sent>=.56&&sent<.8
  // Before the launch it rides down and turns with the deck.
  const ride=(face-dock*r)*(build===null?1-ease((out-.42)/.4):move(.62,.78)*(1-move(.82,1))),swing=(aim??d.angle)-d.angle
  carrier.group.position.set(cos(swing)*ride,lift.bottom*(down-1),sin(swing)*ride);carrier.group.rotation.y=-swing
  runner.position.z=active?pickAt*(1-away):pickAt*down
  const rest=7.4,deckY=-depth,y=active?rest+(pickY-rest)*dig+(deckY-rest)*low:rest
  hook.position.y=y;hook.rotation.y=active?yaw0+(PI-(d.angle-angle)-yaw0)*away:yaw0
  cargo.group.visible=held
  for(const m of ropes.children){const top=boom+.5,end=y+apex+.5;m.scale.y=max(.1,top-end);m.position.y=(top+end)/2}
  // The trolley goes back for two more stacks while the crane is busy.
  factory.update(time,{trolley:active?24*part(.24,.5)*(1-part(.56,.98)):0,loaded:active?beat<.09||beat>=.53:true})
  for(const q of drives){
   for(const m of q.marks)m.material.emissiveIntensity=q===d?.85:.3
  }
  for(const f of updates)f(time)
  carry(time)
 }
 const api={face:size.face,action:null,r}
 // Everything that is cut loses only the wedge between the two planes.
 scene.traverse(o=>{for(const m of [].concat(o.material||[]))if(m.clippingPlanes===clip)m.clipIntersection=true})
 set()
 const world=([x,y,z])=>[ox+x,y,oz+z],feet=[-1,1].flatMap(s=>[foot.near,foot.far].map(v=>at(-s*foot.x,side*v)))
 const [ex,ez]=at(-(size.shaft+2),0)
 // Things a label must not cover: the crane and every tank, silo and mixer.
 const tanks=[],spin=new T.Matrix4(),box=new T.Box3(),wide=new T.Vector3(),middle=new T.Vector3()
 scene.updateMatrixWorld(true);scene.traverse(o=>{
  if(!o.isMesh||!/Cylinder/.test(o.geometry.type)||o.count>600)return
  o.geometry.computeBoundingBox()
  for(let i=0;i<(o.isInstancedMesh?o.count:1);i++){
   if(o.isInstancedMesh)o.getMatrixAt(i,spin);else spin.identity()
   box.copy(o.geometry.boundingBox).applyMatrix4(spin.premultiply(o.matrixWorld)).getSize(wide);box.getCenter(middle)
   if(wide.x>2.6&&wide.x<11&&abs(wide.x-wide.z)<.6&&middle.y>.8&&wide.y>.8)tanks.push([middle.toArray(),wide.x*.4])
  }
 })
 const [cx,cz]=at(0,side*(foot.near+foot.far)/2),keepClear=[[[cx,5,cz],3],[[cx,high,cz],3],...[.2,.6,1].map(k=>k*rim).map(v=>[[at(0,side*v)[0],boom,at(0,side*v)[1]],1.2]),...tanks]
 return Object.assign(api,{scene,cutOf,feet,places,avoid:view=>view==='tunnel'?[]:view==='cut'||view==='sand'?keepClear.slice(0,5):keepClear,crane:[at(0,side*mast)[0],high+5.6,at(0,side*mast)[1]],
  // Corners of what stands next door, for framing the picture.
  neighbours:next?[next.club.ring,next.sheds.ring,next.field.ring,next.parking.ring].flat():[],
  elevator:[ex,7.5,ez],
  // Where the sand is, for labels: the chute, the ring belt on the open side and the deck.
  sandAt:d=>{const c=cutOf(d),s=lift.sand;return {chute:world(s.chute(d)),ring:world([cos(c.ring)*s.ringAt,s.ringY,sin(c.ring)*s.ringAt]),boot:at(-(s.inlet[0]+1.4),0)}},streets:labels,gate:[gate[0],height(...gate)+2.2,gate[1]],door:site.access.point,at,height,ground:skin,photo:photo[0],set,lift,drives,depth,origin:[ox,0,oz],angle,side,
  works:{wash:at(-washMid,0),bins:at(-washMid,binOver),rack:rack.centre,bench:at(0,bench),cast:at(plan.banks===2?0:plan.flip*7,side*(parts.table.radius+33.5)),lane:at(0,side*(parts.table.radius+17))},counts:{near:bush.near.length,far:bush.rest.length},plan})
}
