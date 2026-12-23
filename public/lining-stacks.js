// Tunnel wall segments, the way Mallon handles them. A ring is never whole
// until it is built inside the machine: two narrow and four wide segments,
// kept in stacks of three on racks and sent in as two stacks on one electric
// carrier. The six shapes and the ring length come from mallon-production.js,
// the same record the lining factory uses. A ring is 1.5 m long in the 4.1 m
// main tunnel. Smaller bores keep the same proportions.
// Lengths are in metres once multiplied by r, the outside radius of the wall.
import {comparison,pattern} from './mallon-production.js'
import {unloadOrder} from './mallon-stacks.js'
import {tail,dock} from './section-cycle.js'
import {linerKit} from './mallon-liners.js'
import {createEV,roadTop} from './section-ev.js'

const {PI,sin,cos,floor,ceil,max,min}=Math
export {roadTop,dock}
const full=comparison(),ringWidth=2*full.width/full.outer,inner=full.inner/full.outer
const arcs=pattern({...full,linerTrial:true}),apart=ringWidth/2+.014
// Loading order, bottom of the front stack first. Two stacks of three.
const pieces=unloadOrder({pieces:6}).map((n,i)=>({...arcs[n],name:'Segment '+(i+1),x:i<3?apart:-apart,r:.555-(2-i%3)*.14}))
export const perRing=pieces.length,perStack=3
export const ringMetres=r=>ringWidth*r
// Finished rings behind a cutter face at `nose`, in a tunnel that starts at
// `from`. The machine pushes one ring length, then stops with that bay open
// and builds the next ring in it. ringStroke is how far the push has got, 0 to 1.
const pushes=(nose,from,r)=>(nose-tail*r-from)/ringMetres(r)
export const ringsBuilt=(nose,from,r)=>max(0,ceil(pushes(nose,from,r)-1e-6)-1)
export const ringStroke=(nose,from,r)=>min(1,max(0,pushes(nose,from,r)-ringsBuilt(nose,from,r)))
// The last face position, no further than `limit`, with a bay open and ready.
export const buildFace=(limit,from,r)=>from+(tail+max(1,floor(pushes(limit,from,r)+1e-6))*ringWidth)*r

function shapes(T){
 const kit=linerKit(T,{inner:2*inner,outer:2},{width:ringWidth,thickness:1-inner}),made=new Map()
 const get=p=>{
  if(!made.has(p.type))made.set(p.type,kit.make(p,true,false).rotateY(-PI/2).translate(0,1,0))
  return made.get(p.type)
 }
 return {kit,get}
}
function instances(T,geometry,material,matrices,name){
 const m=new T.InstancedMesh(geometry,material,matrices.length)
 matrices.forEach((q,i)=>m.setMatrixAt(i,q));m.name=name
 m.castShadow=m.receiveShadow=true;m.frustumCulled=false
 return m
}
// Places are [{x,z,turn}] on the ground. Each one is a rack with one stack of
// three. Odd places hold the lower half of a ring, even places the upper half.
export function segmentRacks(T,places,{r=1,clip=[],base=0}={}){
 const group=new T.Group(),{kit,get}=shapes(T),sets=new Map(),o=new T.Object3D(),frame=new T.Object3D()
 group.name='Wall segment racks'
 const concrete=kit.material();concrete.clippingPlanes=clip
 const steel=new T.MeshStandardMaterial({color:0xffffff,roughness:.6,metalness:.2,clippingPlanes:clip})
 const bars=[],packers=[],cube=new T.BoxGeometry(),span=sin(33.75*PI/180)
 const put=(list,colour,x,y,z,w,h,d)=>{o.position.set(x,y,z);o.rotation.set(0,0,0);o.scale.set(w,h,d);o.updateMatrix();list.push([frame.matrix.clone().multiply(o.matrix),colour])}
 places.forEach(({x,z,turn=0},k)=>{
  frame.position.set(x,base,z);frame.rotation.y=turn;frame.updateMatrix()
  const h=.34*r
  put(bars,0x116683,0,.14*r,0,(ringWidth+.12)*r,.16*r,2*span*r+.1*r)
  for(const s of [-1,1])put(bars,0x345262,0,.25*r,s*.42*span*r,(ringWidth+.06)*r,.2*r,.1*r)
  for(let j=0;j<perStack;j++){
   const p=pieces[(k%2)*perStack+j],y=h+j*.14*r
   o.position.set(0,y,0);o.rotation.set(0,0,0);o.scale.setScalar(r);o.updateMatrix()
   const geo=get(p);if(!sets.has(geo))sets.set(geo,[]);sets.get(geo).push(frame.matrix.clone().multiply(o.matrix))
   if(j)for(const s of [-1,1])put(packers,0x182630,0,y-.004*r,s*.21*r,.3*r,.03*r,.05*r)
  }
 })
 for(const [geo,list] of sets)group.add(instances(T,geo,concrete,list,'Wall segments'))
 for(const [list,name] of [[bars,'Segment racks'],[packers,'Stack separators']]){
  if(!list.length)continue
  const m=instances(T,cube,steel,list.map(q=>q[0]),name),c=new T.Color();list.forEach(([,v],i)=>m.setColorAt(i,c.set(v)));group.add(m)
 }
 return group
}
// The built wall, ring by ring along +X from x = 0. Joints step half a segment
// from one ring to the next. show(n) keeps the first n finished rings.
export function ringWall(T,length,{r=1,clip=[]}={}){
 const group=new T.Group(),count=max(1,floor(length/ringMetres(r))),half=ringWidth/2-.006,N=7
 group.name='Tunnel wall'
 const arc=p=>{
  const pos=[],at=(a,q,x)=>[x,-cos(a)*q,sin(a)*q],h=p.half-.006,quad=(a,b,c,d)=>pos.push(...a,...b,...c,...c,...d,...a)
  for(let i=0;i<N;i++){
   const a=h*(2*i/N-1),b=h*(2*(i+1)/N-1)
   quad(at(a,inner,-half),at(b,inner,-half),at(b,inner,half),at(a,inner,half))
   quad(at(a,1,half),at(b,1,half),at(b,1,-half),at(a,1,-half))
   for(const x of [-half,half])quad(at(a,inner,x),at(b,inner,x),at(b,1,x),at(a,1,x))
  }
  for(const e of [-h,h])quad(at(e,inner,-half),at(e,inner,half),at(e,1,half),at(e,1,-half))
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();return g
 }
 const material=new T.MeshStandardMaterial({color:0xffffff,roughness:.86,side:T.DoubleSide,clippingPlanes:clip})
 const kinds=['A','B'].map(type=>pieces.filter(p=>p.type===type)),o=new T.Object3D(),c=new T.Color(),tones=[0xd8dcd6,0xc9cfca,0xe2e3dc]
 const sets=kinds.map(list=>{
  const m=new T.InstancedMesh(arc(list[0]),material,count*list.length)
  for(let i=0;i<count;i++)list.forEach((p,j)=>{
   o.position.set((i+.5)*ringMetres(r),0,0);o.rotation.set(-(p.angle+(i%2?PI/perRing:0)),0,0);o.scale.setScalar(r);o.updateMatrix()
   m.setMatrixAt(i*list.length+j,o.matrix);m.setColorAt(i*list.length+j,c.set(tones[(i+j)%3]))
  })
  m.name='Ring segments · '+list[0].type;m.castShadow=m.receiveShadow=true;m.frustumCulled=false;group.add(m)
  return {m,n:list.length}
 })
 const show=n=>{const k=max(0,min(count,n));for(const s of sets){s.m.count=k*s.n;s.m.visible=k>0}return k}
 return {group,count,show}
}
// One electric carrier with its two stacks of three. Origin on the bore axis,
// nose along +X.
export function segmentCarrier(T,{r=1,id=1,clip=[]}={}){
 const group=new T.Group(),{group:car}=createEV(T,id),load=new T.Group(),{kit,get}=shapes(T),material=kit.material()
 group.name='Segment carrier';load.name='Two stacks of three'
 for(const p of pieces){const m=new T.Mesh(get(p),material);m.position.set(p.x,-p.r,0);m.castShadow=true;m.name=p.name;load.add(m)}
 group.add(car,load);group.scale.setScalar(r)
 if(clip.length)group.traverse(o=>{if(o.isMesh)for(const m of [].concat(o.material))m.clippingPlanes=clip})
 return {group,load}
}
