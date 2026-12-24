// The small reef terminal at the Amity boat ramp, in 3D. The plan, sums and timing
// live in reef-terminal.js. The real place is drawn by ramp-today.js. What the idea
// adds is in ramp-upgrade.js and reef-barge.js. setMode('today') takes the idea away.
// Metres from Luke's pin, y above mean sea level.
import {coastGround} from './coast-ground.js'
import {coastTrees} from './coast-trees.js'
import {seabed} from './coast-sites.js'
import {plantBush} from './bush.js'
import {createShaft,createHoist,flatCarrier,tunnelRun,bed,roadDown,r as wall} from './shaft-kit.js'
import {createWorker} from './mallon-crew.js'
import {reefCast,makeCast} from './reef-cast.js'
import {rampToday} from './ramp-today.js'
import {rampUpgrade} from './ramp-upgrade.js'
import {reefBarge} from './reef-barge.js'
import {publicRamp} from './ramp-site.js'
import {terminalPlan,reefBlock,blockSizes,cradle,barge as hull,onBarge,oldRamp,reefSite,foot,flapAngle,roadHeight,terminalPose,steps,seconds,mix,ease,clamp} from './reef-terminal.js'

const {PI,cos,sin,max,hypot,atan2,abs}=Math
const yellow=0xffb122

// One geometry from several, all with position and normal.
function merge(T,list){
 const p=[],n=[],index=[]
 for(const g of list){const at=p.length/3;p.push(...g.attributes.position.array);n.push(...g.attributes.normal.array);if(g.index)index.push(...Array.from(g.index.array,i=>i+at));else for(let i=0;i<g.attributes.position.count;i++)index.push(at+i)}
 const out=new T.BufferGeometry();out.setAttribute('position',new T.Float32BufferAttribute(p,3));out.setAttribute('normal',new T.Float32BufferAttribute(n,3));out.setIndex(index);return out
}
// One precast frame. resize() takes the size across its base, in metres.
export function wholeBlock(T,name='Reef block'){
 const group=new T.Group(),cast=makeCast(T);group.name=name;group.add(cast);cast.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true})
 const resize=size=>cast.scale.setScalar(reefBlock(size).k);resize(blockSizes.start);return {group,resize}
}

export function createTerminal(T,{yard='claytons',detail=1,mode='upgrade',size=blockSizes.start}={}){
 const plan=terminalPlan(yard,size),{shaft,ground:pad,top,road,tunnel}=plan,scene=new T.Group();scene.name='Reef terminal 3D'
 const landward=tunnel.angle+PI
 const ground=coastGround(T,'reef',{shaft,level:pad,round:shaft.outer,detail,look:-PI/2,landward,seaward:oldRamp.turn});scene.add(ground.group)
 const trees=new T.Group();trees.name='Trees';scene.add(trees)
 plantBush(T,trees,coastTrees('reef').filter(([x,z])=>hypot(x-shaft.x,z-shaft.z)>8),{near:([x,z])=>hypot(x-4,z+4),height:ground.height,clip:ground.clip,detail,full:70,draw:typeof document!=='undefined',size:.86})
 trees.traverse(o=>{if(o.isMesh)Object.assign(o.material,ground.cutting)})
 const today=rampToday(T,ground,{detail});scene.add(today.group)
 // Everything from here to the reef is the idea, so it can all be switched off.
 const idea=new T.Group();idea.name='The idea';scene.add(idea)
 const upgrade=rampUpgrade(T,ground,plan);idea.add(upgrade.group)
 // --- Below ground --------------------------------------------------------------
 const mouth={angle:landward,y:plan.level,r:1.03*wall,colour:0xfa4357},pit=road-1.1
 // The lid's leaves stand either side of the old ramp, so the way out stays open.
 const lining=createShaft(T,{...shaft,ground:pad,bottom:pit,mouths:[mouth],hinge:oldRamp.turn,cutting:ground.cutting});lining.group.position.set(shaft.x,0,shaft.z);idea.add(lining.group)
 // The lift's masts sit halfway between both ways out, clear of a turning load.
 const hoist=createHoist(T,{inner:shaft.inner,top,road,across:tunnel.angle+plan.turn/2+PI/2,cutting:ground.cutting,turns:true});hoist.group.position.set(shaft.x,0,shaft.z);idea.add(hoist.group)
 const run=tunnelRun(T,{from:shaft.outer-.1,length:50,cutting:ground.cutting});run.position.set(shaft.x,plan.level,shaft.z);run.rotation.y=-landward;run.visible=false;idea.add(run)
 const carrier=flatCarrier(T,4);idea.add(carrier.group)
 // A steel ring on the bed holds the frame's foot, so it cannot slide.
 const holder=new T.Mesh(new T.TorusGeometry(1,.034,8,44).rotateX(PI/2),new T.MeshStandardMaterial({color:yellow,roughness:.5,metalness:.3}));holder.position.y=bed+cradle/2;carrier.cargo.add(holder)
 // --- People ----------------------------------------------------------------------
 const [px,pz]=publicRamp.at(12,5.4),people=[[3.6,9.6,0xff8127,-2.9],[px,pz,0x2b7fb0,2.9],[11.6,33.5,0x9c4fb0,2.6]].map(([x,z,c,a],i)=>{const w=createWorker(T,c,i),y=ground.height(x,z);w.root.position.set(x,max(0,y)+.02,z);w.root.rotation.y=a;w.pose({brief:i?.2:.8});scene.add(w.root);w.root.traverse(o=>{if(o.isMesh){o.castShadow=true;for(const m of [].concat(o.material))Object.assign(m,ground.cutting)}});return w})
 // --- Barge and blocks --------------------------------------------------------
 const boat=reefBarge(T,{draft:plan.draft});idea.add(boat.group);boat.group.add(ground.foam(boat.outline,.75,.6))
 let block=reefBlock(size)
 const blocks=Array.from({length:hull.nests},(_,i)=>{const b=wholeBlock(T,'Reef block '+(i+1));idea.add(b.group);return b})
 // --- The reef --------------------------------------------------------------------
 const [dropX,dropZ]=onBarge(reefSite,hull.well),floorY=seabed('reef',dropX,dropZ)
 const reef=new T.Group(),model=makeCast(T);reef.name='Placed reef blocks';idea.add(reef)
 const around=[[4.8,.6],[-4.9,1.2],[1.6,5],[-3.4,5.6],[6.6,5.2],[.2,-5.1],[-5.8,-4.2],[5.5,-4.4],[10.2,1.2],[-10,2.6]],put=new T.Object3D()
 model.updateMatrixWorld(true)
 const settled=[];model.traverse(o=>{
  if(!o.isMesh)return
  const m=new T.InstancedMesh(o.geometry,o.material,around.length),c=new T.Color();around.forEach((_,i)=>m.setColorAt(i,c.set([0xd6c3a6,0xb7b58f,0xc99c86,0xa9b7a0][i%4])))
  m.frustumCulled=false;m.castShadow=m.receiveShadow=true;reef.add(m);settled.push([m,o.matrixWorld.clone()])
 })
 // Blocks, the ring on the carrier, the claws and the reef all take one size.
 function resize(){
  for(const b of blocks)b.resize(block.size)
  boat.resize(block.size);holder.scale.set(reefCast.rings[0][1]*block.k,1,reefCast.rings[0][1]*block.k)
  around.forEach(([x,z],i)=>{const px=dropX+x,pz=dropZ+z;put.position.set(px,seabed('reef',px,pz)-block.lowest-.12,pz);put.scale.setScalar(block.k);put.rotation.set(0,i*1.3,0);put.updateMatrix();for(const [m,own] of settled)m.setMatrixAt(i,put.matrix.clone().multiply(own))})
  for(const [m] of settled)m.instanceMatrix.needsUpdate=true
 }
 const fish=new T.InstancedMesh(merge(T,[new T.SphereGeometry(.16,10,7).scale(1.7,.8,.42),new T.ConeGeometry(.13,.22,4).rotateZ(-PI/2).scale(1,1,.3).translate(-.34,0,0)]),new T.MeshStandardMaterial({roughness:.5}),46),fo=new T.Object3D(),fc=new T.Color()
 for(let i=0;i<46;i++)fish.setColorAt(i,fc.set([0xffd166,0x9fd3e8,0xf2f5ef,0xf59a6b][i%4]));fish.frustumCulled=false;fish.name='Fish';idea.add(fish)
 // --- Poses -----------------------------------------------------------------------
 let place=mode,shown=null,latest={},bow
 // The barge backs straight off the ramp, then swings round for the reef site.
 const facing=oldRamp.turn+PI,away=r=>{const [x,z]=oldRamp.at(r);return new T.Vector3(x,0,z)}
 const start=plan.moored(terminalPose(0).tide),route=new T.CatmullRomCurve3([away(start),away(start+14),away(start+32),new T.Vector3(-97,0,-14),new T.Vector3(-110,0,-29),new T.Vector3(reefSite.x,0,reefSite.z)])
 const clean=a=>((a+PI)%(2*PI)+2*PI)%(2*PI)-PI,swing=clean(reefSite.turn-facing),spot=new T.Vector3()
 function bargeAt(s){
  // Close in, the tide sets where the bow rests. Further out, the route does.
  const r=plan.moored(s.tide),[mx,mz]=oldRamp.at(r);route.getPointAt(clamp(s.sail),spot);const near=1-ease(s.sail/.3),[sx,sz]=oldRamp.at(start)
  return {x:spot.x+(mx-sx)*near,z:spot.z+(mz-sz)*near,turn:facing+swing*ease((s.sail-.34)/.6),r}
 }
 const v=new T.Vector3(),onDeck=(along,lift)=>boat.group.localToWorld(v.set(along,boat.deck+lift-block.lowest,0))
 function setMode(next){
  place=next;const on=next!=='today';idea.visible=on;ground.cover.visible=!on;today.clear(on);set(latest)
 }
 function set(now={}){
  latest=now;const {t=0,clock=0,cut=false}=now,working=place!=='today'
  const s=terminalPose(working?t:0),swell=.05*sin(clock*1.1),tide=working?s.tide:.05;api.state=s
  if(shown===null||abs(tide-shown)>.004){shown=tide;ground.setTide(tide)}
  ground.ripple(clock);today.boat.position.y=tide+.03+swell
  if(cut!==ground.section.visible){if(cut)ground.openCut({bottom:pit,bore:{y:plan.level,r:1.05*wall},wall:{inner:shaft.inner,top,slab:.5,tunnel:.89*wall}});else ground.closeCut();run.visible=cut}
  if(!working)return
  // --- Barge: each block pushes it a few centimetres deeper ---
  const aboard=s.done+(s.held===null?0:1),b=bargeAt(s),rise=(plan.draft-plan.emptyDraft)*(1-aboard/hull.nests);api.tide=tide
  boat.group.position.set(b.x,tide+swell*.6+rise,b.z);boat.group.rotation.set(0,-b.turn,0);boat.group.updateMatrixWorld(true)
  const hinge=b.r-hull.length/2,hingeY=boat.group.position.y+boat.deck,moored=s.sail<.004;bow=moored&&s.flap>.98?{r:hinge,y:hingeY,angle:flapAngle(plan,hinge,hingeY)}:null
  boat.set({along:s.along,lift:s.foot,grip:s.grip,down:s.flap,angle:flapAngle(plan,hinge,hingeY)})
  // Each post has a line to the cleat on its own side: bow pair, then stern pair.
  upgrade.set({tide,swell,up:s.fence,tie:moored?[3,2,1,0].map(i=>boat.group.localToWorld(new T.Vector3(...boat.cleats[i])).toArray()):null})
  // --- Lift, lid and carrier ---
  lining.setLid(s.lid);const deckY=hoist.set(s.lift);hoist.table.rotation.y=-(tunnel.angle-(tunnel.angle+plan.turn/2)+plan.turn*s.turn)
  const g=carrier.group,out=s.drive*(hinge+hull.length/2-hull.pick)
  if(out>.001){
   // Two axles follow the road, so the carrier tips with the slab and the flap.
   const base=1.24,h=roadHeight(plan,out+base,bow),l=roadHeight(plan,max(0,out-base),bow),[x,z]=oldRamp.at(out);g.position.set(x,(h+l)/2+roadDown*cos(atan2(h-l,2*base)),z);g.rotation.set(0,-oldRamp.turn,atan2(h-l,2*base))
  }else{
   // Between loads the next carrier waits closer, so the swap stays easy to follow.
   const far=s.gone*(s.step===2?30:44),a=tunnel.angle+plan.turn*s.turn;g.position.set(shaft.x+cos(landward)*far,deckY+roadDown,shaft.z+sin(landward)*far);g.rotation.set(0,-a,0)
  }
  g.updateMatrixWorld(true)
  // --- Blocks: on the carrier, on the claws, or standing on the barge ---
  const taken=s.step===4||s.step===3&&s.grip>.99
  blocks.forEach(({group:q},i)=>{
   q.visible=true
   if(i===s.load){g.localToWorld(q.position.set(0,bed+cradle-block.lowest,0));q.quaternion.copy(g.quaternion);return}
   q.quaternion.copy(boat.group.quaternion)
   if(i===s.held){q.position.copy(onDeck(s.along,s.foot));return}
   if(i<s.done){q.position.copy(onDeck(boat.nests[i],foot.stand));return}
   q.visible=false
  })
  if(taken){
   // The first block goes down through the slot. The claws let go on the seabed.
   const drop=s.step===4?ease((s.lower-.26)/.56):0,full=boat.group.position.y+boat.deck+s.foot-(floorY-.1),back=s.step===4?ease((s.lower-.9)/.1):0
   blocks[0].group.position.copy(onDeck(s.along,s.foot-full*drop));boat.set({along:s.along,lift:mix(s.foot-full*drop,foot.wait,back),grip:s.grip,down:0})
  }
  // Fish keep moving around the placed blocks.
  for(let i=0;i<fish.count;i++){const a=i*2.4+clock*(.16+.02*(i%5)),r=2.5+(i%9)*1.15;fo.position.set(dropX+cos(a)*r,floorY+1+(i%7)*.55+.2*sin(clock+i),dropZ+sin(a)*r);fo.rotation.set(0,-a-PI/2,0);fo.scale.setScalar(.8+(i%4)*.25);fo.updateMatrix();fish.setMatrixAt(i,fo.matrix)}
  fish.instanceMatrix.needsUpdate=true
 }
 const api={scene,plan,ground,set,state:null,tide:0,steps,seconds,setMode,
  get mode(){return place},get bow(){return bow},
  parts:{lining,hoist,carrier,boat,blocks,run,reef,people,upgrade,today,idea},drop:[dropX,floorY,dropZ],
  at:{block:()=>{const s=api.state,i=s.held??s.load;return i===null||place==='today'?null:blocks[i].group.position.toArray()},carrier:()=>carrier.group.position.toArray(),barge:()=>boat.group.position.toArray()},
  photos:ground.photos,get block(){return block},
  // Try another size of frame. Everything that touches it follows.
  setBlock(next){block=reefBlock(next);resize();set(latest)}}
 resize();setMode(mode);return api
}
