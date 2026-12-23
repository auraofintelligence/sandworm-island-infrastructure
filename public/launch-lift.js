// A turning launch deck on a lift. Use it for any yard with more than one
// tunnel. All lengths in metres, Y up, tunnel headings in plan radians.
// The deck lowers the assembled machine, turns to a station and locks. The
// machine drives straight into the wall, so no curved dive is needed.
import {liveTBM,trackWay,machineRadii as body} from './live-tbm.js'
import {ringsBuilt,ringStroke,buildFace} from './lining-stacks.js'

const {PI,cos,sin,max,min,sqrt}=Math
// Model lengths of the working machine, in wall radii. The deck is balanced
// around the middle, so the cutter face sits `face` ahead of the pivot.
export const machineRadii={length:body.nose+body.length,face:(body.length-body.nose)/2,axis:1.24}
export const clamp=(x,a=0,b=1)=>max(a,min(b,x))
export const ease=x=>{const t=clamp(x);return t*t*(3-2*t)}
export function liftSize(bore=2){
 const r=bore/2,length=machineRadii.length*r
 return {bore,r,length,deck:length/2+1.3,shaft:length/2+1.7,collar:length/2+2.4,face:machineRadii.face*r}
}
// One replay, 0 to 1. The deck never turns or lowers while the machine moves.
export const steps=[
 ['Assemble','The crew assembles the machine on the deck at ground level.',0,.05],
 ['Lower','The whole deck goes down inside the lined shaft.',.05,.2],
 ['Aim','The deck turns to the chosen station and locks.',.2,.28],
 ['Launch','The machine drives off the deck. This part is sped up. The crane lowers two stacks of three wall segments to each carrier.',.28,.62],
 ['Build a ring','The machine has pushed forward one ring and stopped. Its arm lifts six segments off the carrier, one at a time, and bolts them into the next ring.',.62,1]
]
export const buildStep=4
export function liftPose(t){
 const part=i=>clamp((t-steps[i][2])/(steps[i][3]-steps[i][2]))
 return {down:ease(part(1)),aim:ease(part(2)),out:part(3),build:t>steps[buildStep][2]?part(buildStep):null,step:steps.findIndex(s=>t<s[3]||s[3]===1)}
}

// Repeated boxes and cylinders share two instanced meshes per group.
export function kit(T,group,material){
 const cube=new T.BoxGeometry(),tube=new T.CylinderGeometry(1,1,1,20),items=new Map([[cube,[]],[tube,[]]])
 const pose=new T.Object3D(),up=new T.Vector3(0,1,0)
 function put(geo,colour,x,y,z,w,h,d,turn){
  pose.position.set(x,y,z);pose.scale.set(w,h,d);pose.rotation.set(0,0,0)
  if(turn?.isQuaternion)pose.quaternion.copy(turn);else if(turn)pose.rotation.set(...turn)
  pose.updateMatrix();items.get(geo).push([pose.matrix.clone(),colour])
 }
 return {
  box:(c,x,y,z,w,h,d,turn)=>put(cube,c,x,y,z,w,h,d,turn),
  tube:(c,x,y,z,r,h,turn)=>put(tube,c,x,y,z,r,h,r,turn),
  rod(c,a,b,r){
   const from=new T.Vector3(...a),v=new T.Vector3(...b).sub(from),h=v.length()
   from.addScaledVector(v,.5)
   put(tube,c,from.x,from.y,from.z,r,h,r,new T.Quaternion().setFromUnitVectors(up,v.normalize()))
  },
  finish(){
   const colour=new T.Color(),out=[]
   for(const [geo,list] of items){
    if(!list.length)continue
    const m=new T.InstancedMesh(geo,material,list.length)
    list.forEach(([matrix,c],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,colour.set(c))})
    m.castShadow=m.receiveShadow=true;m.frustumCulled=false;group.add(m);out.push(m)
   }
   return out
  }
 }
}

const steel=0x36505d,dark=0x182a34,yellow=0xffb122,teal=0x12858a,silver=0xb9c9cb,concrete=0xaab0a8,orange=0xe2652d
export function createLift(T,{bore=2,depth=17,drives=[],feed=0,clip=[]}={}){
 const size=liftSize(bore),{r,deck,shaft,collar}=size
 const group=new T.Group(),fixed=new T.Group(),platform=new T.Group(),turning=new T.Group(),machine=new T.Group(),cutter=new T.Group()
 group.name='Launch lift';platform.name='Lift deck';turning.name='Turning deck';machine.name='Tunnel machine';cutter.name='Self-sinking cutter'
 group.add(fixed,platform);platform.add(turning,cutter);turning.add(machine)
 const metal=new T.MeshStandardMaterial({roughness:.55,metalness:.22})
 const fixedMetal=new T.MeshStandardMaterial({roughness:.55,metalness:.22,clippingPlanes:clip})
 const axisUp=machineRadii.axis*r,bottom=-depth-axisUp,floor=bottom-2.4
 // Precast wall rings, with staggered joints. Vertex colours keep every
 // segment visible without a texture.
 const wall=new T.Group();wall.name='Shaft wall';fixed.add(wall)
 const ringHeight=1.5,rings=Math.ceil(-floor/ringHeight),count=16
 const seg=new T.CylinderGeometry(shaft,shaft,ringHeight-.05,4,1,true,0,2*PI/count-.012)
 const shades=[0x9aa9a8,0x8a9a9a,0xa7b3b0,0x94a2a0].map(c=>new T.Color(c))
 const wallMaterial=new T.MeshStandardMaterial({roughness:.85,side:T.DoubleSide,clippingPlanes:clip})
 const segments=new T.InstancedMesh(seg,wallMaterial,rings*count),pose=new T.Object3D()
 for(let j=0;j<rings;j++)for(let i=0;i<count;i++){
  pose.position.set(0,-(j+.5)*ringHeight,0);pose.rotation.set(0,(i+(j%2)/2)*2*PI/count,0);pose.updateMatrix()
  segments.setMatrixAt(j*count+i,pose.matrix);segments.setColorAt(j*count+i,shades[(i*3+j)%4])
 }
 segments.frustumCulled=false;segments.receiveShadow=true;wall.add(segments)
 // Collar, handrail and gate at ground level.
 const top=kit(T,fixed,fixedMetal),posts=36
 const lip=new T.Mesh(new T.RingGeometry(shaft-.05,collar,72),new T.MeshStandardMaterial({color:concrete,roughness:.9,clippingPlanes:clip}))
 lip.rotation.x=-PI/2;lip.position.y=.14;lip.receiveShadow=true;fixed.add(lip)
 for(let i=0;i<72;i++){
  const a=i*2*PI/72
  top.box(i%2?yellow:dark,cos(a)*(shaft+.12),.17,sin(a)*(shaft+.12),.26,.06,2*PI*shaft/72+.01,[0,-a,0])
 }
 for(let i=0;i<posts;i++){
  const a=i*2*PI/posts,b=(i+1)*2*PI/posts,at=(q,y)=>[cos(q)*(collar-.2),y,sin(q)*(collar-.2)]
  if(Math.abs(((a-feed-PI+3*PI)%(2*PI))-PI)<.22)continue
  top.rod(yellow,at(a,.14),at(a,1.25),.045)
  if(Math.abs(((b-feed-PI+3*PI)%(2*PI))-PI)>=.22)for(const y of [.7,1.25])top.rod(yellow,at(a,y),at(b,y),.04)
 }
 // Four racks guide the deck. They stand clear of every tunnel mouth.
 const clear=a=>drives.every(d=>Math.abs(((a-d.angle+5*PI)%(2*PI))-PI)>.42)
 const racks=[0,1,2,3].map(i=>{let a=feed+PI/4+i*PI/2;for(let k=0;k<40&&!clear(a);k++)a+=.05*(k%2?k:-k);return a})
 for(const a of racks){
  const x=cos(a)*(shaft-.22),z=sin(a)*(shaft-.22)
  top.box(steel,x,floor/2+.6,z,.3,-floor+1.2,.46,[0,-a,0])
  for(let y=floor;y<.6;y+=.7)top.box(silver,cos(a)*(shaft-.4),y,sin(a)*(shaft-.4),.1,.3,.34,[0,-a,0])
 }
 // Tunnel mouths, coloured by station.
 for(const d of drives){
  const mouth=new T.Mesh(new T.TorusGeometry(r*1.06+.19,.17,10,40),new T.MeshStandardMaterial({color:d.colour,emissive:d.colour,emissiveIntensity:.35,clippingPlanes:clip}))
  mouth.position.set(cos(d.angle)*(shaft-.06),-depth,sin(d.angle)*(shaft-.06));mouth.rotation.y=PI/2-d.angle;fixed.add(mouth)
  const hole=new T.Mesh(new T.CircleGeometry(r*1.08,36),new T.MeshBasicMaterial({color:0x07141a,side:T.DoubleSide,clippingPlanes:clip}))
  hole.position.set(cos(d.angle)*(shaft-.08),-depth,sin(d.angle)*(shaft-.08));hole.rotation.y=PI/2-d.angle;hole.name='mouth';d.hole=hole;fixed.add(hole)
 }
 top.finish()
 // Sand leaves any tunnel, drops to this ring belt and rides around to the one
 // fixed elevator. The deck above stays free to turn.
 const base=new T.Mesh(new T.CircleGeometry(shaft,64),new T.MeshStandardMaterial({color:0x6f7d7c,roughness:.95,clippingPlanes:clip}))
 base.rotation.x=-PI/2;base.position.y=floor+.03;fixed.add(base)
 const beltRadius=shaft-1.35,ring=new T.Mesh(new T.RingGeometry(beltRadius-.45,beltRadius+.45,72),new T.MeshStandardMaterial({color:0x14222a,roughness:.9,side:T.DoubleSide,clippingPlanes:clip}))
 ring.rotation.x=-PI/2;ring.position.y=floor+.85;fixed.add(ring)
 const legs=kit(T,fixed,fixedMetal)
 for(let i=0;i<24;i++){const a=i*PI/12;legs.box(yellow,cos(a)*beltRadius,floor+.42,sin(a)*beltRadius,1,.84,.14,[0,-a,0])}
 legs.finish()
 const grains=new T.InstancedMesh(new T.DodecahedronGeometry(.17,0),new T.MeshStandardMaterial({color:0xd9b67c,roughness:1,clippingPlanes:clip}),90)
 grains.frustumCulled=false;grains.count=0;grains.name='Ring belt sand';fixed.add(grains)
 // The deck: a braced frame that rides the racks and a turning table on it.
 const frame=kit(T,platform,metal)
 frame.tube(dark,0,-.5,0,deck,.36);frame.tube(yellow,0,-.3,0,deck-.02,.07);frame.tube(steel,0,-.2,0,deck-.5,.16)
 for(let i=0;i<8;i++)frame.box(steel,0,-.85,0,2*deck-.8,.42,.3,[0,i*PI/8,0])
 for(const a of racks){
  frame.box(teal,cos(a)*(shaft-.75),.1,sin(a)*(shaft-.75),.7,1.9,1.15,[0,-a,0])
  frame.box(yellow,cos(a)*(shaft-.72),1.1,sin(a)*(shaft-.72),.74,.16,1.2,[0,-a,0])
  frame.tube(silver,cos(a)*(shaft-1.15),.25,sin(a)*(shaft-1.15),.22,.8,[PI/2,0,a])
 }
 frame.finish()
 const table=kit(T,turning,metal)
 table.tube(0x4d6773,0,-.04,0,deck-.55,.16)
 for(let i=0;i<72;i++){
  const a=i*2*PI/72,major=i%6===0,l=major?.75:.38
  table.box(major?0xffffff:0x9fb8bd,cos(a)*(deck-.75-l/2),.045,sin(a)*(deck-.75-l/2),l,.02,major?.13:.07,[0,-a,0])
 }
 // Two skids carry the shield. It slides along them into the tunnel, and the
 // gantry rails and carrier slab go down behind it.
 const half=size.length/2,lean=.415,skid=(machineRadii.axis-sqrt(body.wide**2-lean**2))*r
 for(const s of [-1,1]){
  table.box(yellow,0,.06,s*1.45*r,2*half,.05,.1)
  table.box(silver,0,skid-.03*r,s*lean*r,2*(deck-.75),.06*r,.11*r,[s*.41,0,0]);table.box(steel,0,skid*.5-.02*r,s*(lean+.03)*r,2*(deck-.75),skid-.06*r,.09*r)
  for(let i=-5;i<=5;i++)table.box(orange,i*half/6,skid*.4,s*(lean+.03)*r,.2*r,skid*.8,.2*r)
 }
 table.box(yellow,half+.35,.06,0,.5,.05,1.4)
 table.finish()
 // The working machine from the cutaway, scaled to this wall. +X is ahead.
 const tbm=liveTBM(T,{r});tbm.group.position.y=axisUp;machine.add(tbm.group)
 const way=trackWay(T,{r,feet:machineRadii.axis-.57,from:.6-sqrt(deck*deck-.5*r*r),to:shaft});turning.add(way.group);way.group.position.y=axisUp
 // Later idea: the deck carries its own cutter and builds the shaft on the way.
 const sink=kit(T,cutter,metal)
 sink.tube(steel,0,-1.5,0,shaft-.12,.9);sink.tube(orange,0,-1.02,0,shaft-.1,.12);sink.tube(dark,0,-2.1,0,shaft-.3,.4)
 for(let i=0;i<12;i++){
  const a=i*PI/6
  sink.box(teal,cos(a)*shaft*.5,-2.42,sin(a)*shaft*.5,shaft*.86,.34,.55,[0,-a,0])
  for(let k=1;k<=6;k++)sink.box(yellow,cos(a+.05)*shaft*(k+.3)/6.8,-2.68,sin(a+.05)*shaft*(k+.3)/6.8,.34,.32,.34,[0,-a,0])
 }
 sink.finish();cutter.visible=false
 let sinking=false
 const at={}
 function set({down=0,angle=0,out=0,reach=38,build=null,time=0,active=null,open=false}={}){
  platform.position.y=down*bottom
  turning.rotation.y=-angle
  // Stop with a bay open, so the last thing the machine does is build a ring.
  const face=size.face+out*(buildFace(size.face+reach,shaft,r)-size.face)
  machine.position.x=face
  Object.assign(at,{face,rings:ringsBuilt(face,shaft,r),reach:face-size.face,build})
  const {op,tool}=tbm.update({rings:at.rings,stroke:ringStroke(face,shaft,r),build,tunnel:face-shaft,seconds:build===null?time:0,spin:(face-size.face)*1.6/r,open})
  at.op=op;at.tool=tool
  way.lay(face-body.bay*r-.02)
  cutter.rotation.y=sinking&&down>0&&down<1?down*18:0
  for(const d of drives)d.hole.visible=d.key!==active
  // The short way round to the elevator, which sits opposite the first drive.
  const turn=((feed+PI-angle)%(2*PI)+3*PI)%(2*PI)-PI
  grains.count=out>0&&build===null?90:0
  for(let i=0;i<grains.count;i++){
   const a=angle+turn*((i/90+time*.09)%1),q=beltRadius+.26*sin(i*7.1)
   pose.position.set(cos(a)*q,floor+.95+.06*sin(i*3.7),sin(a)*q);pose.rotation.set(i,i*2,0);pose.updateMatrix()
   grains.setMatrixAt(i,pose.matrix)
  }
  grains.instanceMatrix.needsUpdate=true
  // In the self-sinking version the wall is built as the deck goes down.
  const built=sinking?Math.ceil(down*rings):rings
  segments.count=max(1,built)*count
 }
 function setSinking(on){sinking=on;cutter.visible=on}
 set()
 return {group,set,setSinking,size,at,bottom,floor,depth,racks,machine,platform,turning,get sinking(){return sinking},wall:segments}
}
