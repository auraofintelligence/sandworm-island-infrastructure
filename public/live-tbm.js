// The working tunnel machine, the same one the TBM cutaway runs: open shield,
// rams, turning erector, hoist, screw, belts and gantries. Use it in any yard
// or tunnel with straight drives. Do not use a parked copy for a machine that
// has to work. Origin on the bore axis at the cutter face, nose along +X.
// One unit is the outside radius of the wall, and `r` turns that into metres.
import {buildHead} from './cutterhead-model.js'
import {train,breaks,overcut} from './cutterhead-train.js'
import {sectionLining} from './section-lining.js'
import {sectionBelts} from './section-belts.js'
import {roadSection,roadTop} from './section-ev.js'
import {track} from './section-path.js'
import {firstRing,firstStop,ringWidth,tail,dock,start,trip,build as buildTime,operation} from './section-cycle.js'

const {PI,max,min,floor}=Math
// Radii: teeth ahead of the face, whole length behind it, back of the open bay.
export const machineRadii={nose:.15,length:breaks.at(-1),bay:tail+ringWidth,skin:tail+ringWidth+.16,wide:overcut}
export const railTop=-.57
// The cutaway's straight section. Nothing here bends, so its track is level.
const level=u=>({x:u,y:0,angle:0})

export function liveTBM(T,{r=1,pattern='rollerCross'}={}){
 const group=new T.Group();group.name='Tunnel machine';group.scale.setScalar(r)
 const head=buildHead(T,pattern),body=train(T,head,{articulated:true,wide:overcut,skirt:machineRadii.skin})
 // The train is drawn with its face at z = 6.31, y = 1 and its cut side on +X.
 const holder=new T.Group();holder.add(body);body.position.set(0,-1,-6.31);holder.rotation.y=PI/2;holder.scale.x=-1;group.add(holder)
 // Near half of the shield and tail skin. On for a closed machine.
 const cover=new T.Group();cover.name='Shield cover';group.add(cover)
 for(const [from,to,colour] of [[.155,.37,0xa1a8ab],[.37,.41,0x3f4a51],[.41,1.32,0xe3e7e5],[1.32,1.34,0x72808b],[1.34,2.18,0xe6eae7],[2.18,2.2,0x72808b],[2.2,machineRadii.skin,0xdfe4e1]]){
  const m=new T.Mesh(new T.CylinderGeometry(overcut*.993,overcut*.993,to-from,64,1,true,-PI/2,PI),new T.MeshStandardMaterial({color:colour,roughness:.5,metalness:.26,side:T.DoubleSide}))
  m.rotation.z=-PI/2;m.position.x=-(from+to)/2;cover.add(m)
 }
 if(typeof document!=='undefined'){
  const c=document.createElement('canvas');c.width=800;c.height=150;const g=c.getContext('2d')
  g.font='bold 94px Arial';g.fillStyle='#163037';g.textAlign='center';g.fillText('SANDWORM',400,111)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  const badge=new T.Mesh(new T.PlaneGeometry(1.6,.3),new T.MeshBasicMaterial({map,transparent:true}));badge.position.set(-1.75,0,overcut+.004);cover.add(badge)
 }
 const lining=sectionLining(T,'tandem'),belts=sectionBelts(T,level,{portals:false})
 const shift=new T.Group();shift.add(lining.group);group.add(shift,belts.group)
 const get=n=>lining.group.getObjectByName(n),lane=get('Delivery lane'),prior=get('Previous ring')
 const inside=['Rotary erector','Hydraulic thrust legs','Thrust sleeves','Thrust pistons','Thrust rings','Thrust shoes','Ram collars'].map(get)
 // Lamps for the open views. Their number never changes, so opening a cut
 // does not make the browser rebuild every material.
 const lamps=[[-2.9,.39,.69],[-6.6,.39,.69]].map(p=>{const l=new T.PointLight(0xffe3b2,0,2.6*r,1.8);l.position.set(...p);group.add(l);return l})
 group.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true})
 // rings: finished rings behind the machine. stroke: how far this push has
 // got. build: null while driving, or 0 to 1 through one ring. tunnel: length
 // of finished tunnel behind the face, in metres.
 function update({rings=0,stroke=1,build=null,tunnel=0,seconds=0,spin=0,open=false}={}){
  const op=build===null?null:operation(start+trip+min(1,max(0,build))*buildTime)
  const s=op?op.face:firstStop-ringWidth*(1-stroke)
  const tool=lining.update(s,op,rings||op?firstRing-1:0),at=track(s)
  shift.position.set(-at.x,-at.y,0)
  prior.visible=false;lane.visible=!!op?.working
  if(!op)lane.position.set(at.x-dock,at.y,0)
  const u=tunnel/r;belts.group.position.x=-u;belts.update(u,seconds)
  head.rotation.z=-spin
  // The skin hides the arm and rams, so a closed machine skips drawing them.
  cover.visible=!open;for(const o of inside)o.visible=open
  for(const l of lamps)l.intensity=open?1.5*r*r:0
  return {op,tool}
 }
 update()
 return {group,head,update,breaks}
}

// Rails for the gantries and the slab for the carriers, laid behind the
// shield. `feet` is how far the rails stand above what they rest on.
export function trackWay(T,{r=1,feet=.086,from=-1,to=1,pitch=1.1,material}={}){
 const group=new T.Group();group.name='Carrier road'
 const mat=(color,metalness=.3)=>material?material(color):new T.MeshStandardMaterial({color,roughness:.6,metalness})
 const box=new T.BoxGeometry(),parts=[],add=(g,m,y,z,h,d)=>{const o=new T.Mesh(g,m);o.position.set(0,y*r,z*r);o.scale.set(1,h*r,d*r);o.castShadow=o.receiveShadow=true;group.add(o);parts.push(o)}
 const bright=mat(0xbccacf),web=mat(0x536371)
 for(const z of [-.6,.6]){add(box,bright,railTop-.009,z,.018,.083);add(box,web,railTop-.046,z,.058,.05)}
 add(roadSection(T),mat(0xa6a49c,.02),0,0,1,1)
 const count=floor((to-from)/(pitch*r))+1,post=new T.InstancedMesh(box,web,max(1,count*4)),o=new T.Object3D()
 let n=0
 for(let i=0;i<count;i++)for(const z of [-.6,.6]){
  const x=from+(i+.5)*pitch*r,top=railTop-.075,low=railTop-feet
  o.position.set(x,(top+low)/2*r,z*r);o.scale.set(.12*r,max(.004,top-low)*r,.1*r);o.updateMatrix();post.setMatrixAt(n++,o.matrix)
  // The slab stands on short stools where nothing else holds it up.
  o.position.set(x,(roadTop-.079+low)/2*r,z/2*r);o.scale.set(.3*r,max(.004,roadTop-.079-low)*r,.12*r);o.updateMatrix();post.setMatrixAt(n++,o.matrix)
 }
 post.castShadow=true;post.frustumCulled=false;group.add(post)
 return {group,lay(end){
  const stop=min(to,end),length=stop-from;group.visible=length>.05
  for(const p of parts){p.scale.x=max(.01,length);p.position.x=from+length/2}
  post.count=4*max(0,min(count,floor(length/(pitch*r)+.5)))
  return stop
 }}
}
