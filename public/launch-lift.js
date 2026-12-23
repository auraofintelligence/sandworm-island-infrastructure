// A turning launch deck on a lift. Use it for any yard with more than one
// tunnel. All lengths in metres, Y up, tunnel headings in plan radians.
// The deck lowers the assembled machine, turns to a station and locks. The
// machine drives straight into the wall, so no curved dive is needed.
import {liveTBM,trackWay,machineRadii as body} from './live-tbm.js'
import {ringsBuilt,ringStroke,buildFace} from './lining-stacks.js'
import {bridgeExtra} from './cutterhead-train.js'

const {PI,cos,sin,max,min,sqrt,asin,atan2,hypot,round,ceil}=Math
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
 ['Launch','The machine drives off the deck, sped up. Sand leaves along the roof belt, down a chute and up the bucket elevator. The crane sends in wall segments.',.28,.62],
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

const steel=0x36505d,dark=0x182a34,yellow=0xffb122,teal=0x12858a,silver=0xb9c9cb,concrete=0xaab0a8,orange=0xe2652d,rubber=0x14222a
// The machine's own belt ends this far behind the cutter, in wall radii.
const beltEnd=12.4+bridgeExtra
// `feed` is the first drive. The sand elevator stands opposite it. `hand` is the
// side of every tunnel that the sand comes down, +1 or -1 across the heading.
export function createLift(T,{bore=2,depth=17,drives=[],feed=0,clip=[],hand=1}={}){
 const size=liftSize(bore),{r,deck,shaft,collar}=size
 const group=new T.Group(),fixed=new T.Group(),platform=new T.Group(),turning=new T.Group(),machine=new T.Group(),cutter=new T.Group()
 group.name='Launch lift';platform.name='Lift deck';turning.name='Turning deck';machine.name='Tunnel machine';cutter.name='Self-sinking cutter'
 group.add(fixed,platform);platform.add(turning,cutter);turning.add(machine)
 const metal=new T.MeshStandardMaterial({roughness:.55,metalness:.22})
 const fixedMetal=new T.MeshStandardMaterial({roughness:.55,metalness:.22,clippingPlanes:clip})
 const axisUp=machineRadii.axis*r,bottom=-depth-axisUp,floor=bottom-2.4
 // Precast wall rings, with staggered joints. Vertex colours keep every
 // segment visible without a texture. One narrow gap runs the full height, so
 // sand can leave the shaft and the elevator can be seen and serviced.
 const wall=new T.Group();wall.name='Shaft wall';fixed.add(wall)
 const ringHeight=1.5,rings=ceil(-floor/ringHeight),count=2*round(PI*shaft/3.24),step=2*PI/count,gate=feed+PI,gap=step/2
 const shades=[0x9aa9a8,0x8a9a9a,0xa7b3b0,0x94a2a0].map(c=>new T.Color(c)),pose=new T.Object3D()
 const wallMaterial=new T.MeshStandardMaterial({roughness:.85,side:T.DoubleSide,clippingPlanes:clip})
 // Whole and half segments. `upTo` counts how many are built after each ring.
 const wallSets=[1,.5].map(k=>({k,list:[],upTo:[0]}))
 for(let j=0;j<rings;j++){
  for(let i=0;i<count;i++){
   // Even rings lose one segment at the gap. Odd rings lose two halves.
   const off=i+(j%2)/2
   if(j%2?i===0||i===count-1:i===0)continue
   wallSets[0].list.push([gate+off*step,j,(i*3+j)%4])
  }
  if(j%2)for(const s of [-1,1])wallSets[1].list.push([gate+s*step*.75,j,(j+(s>0?1:3))%4])
  for(const w of wallSets)w.upTo.push(w.list.length)
 }
 for(const w of wallSets){
  const wide=step*w.k-.012,m=w.mesh=new T.InstancedMesh(new T.CylinderGeometry(shaft,shaft,ringHeight-.05,4,1,true,PI/2-wide/2,wide),wallMaterial,w.list.length)
  w.list.forEach(([a,j,c],i)=>{pose.position.set(0,-(j+.5)*ringHeight,0);pose.rotation.set(0,-a,0);pose.updateMatrix();m.setMatrixAt(i,pose.matrix);m.setColorAt(i,shades[c])})
  m.frustumCulled=false;m.receiveShadow=true;wall.add(m)
 }
 const segments=wallSets[0].mesh
 // Grout fills the space behind the wall, so no daylight shows through the joints.
 const grout=new T.Mesh(new T.CylinderGeometry(shaft+.06,shaft+.06,1,120,1,true,PI/2-gate+gap,2*PI-2*gap),new T.MeshStandardMaterial({color:0x4a5557,roughness:1,side:T.DoubleSide,clippingPlanes:clip}))
 grout.name='Grout';grout.receiveShadow=true;wall.add(grout)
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
 // --- The way out for sand ----------------------------------------------------
 // Belt along the tunnel roof, a short cross belt at the mouth, a chute down past
 // the edge of the deck, a ring belt under it, then the one fixed elevator.
 // Nothing crosses the deck, so it can turn, rise or take segments while a tunnel
 // is being dug. These parts stay whole in a cutaway, like the deck.
 const wide=.14+.13*r,off=1.06*r+.4+wide,chuteAt=shaft-.2,lean=hand*asin(off/chuteAt)
 const ringAt=shaft-1,ringY=floor+.55,roof=.56*r-depth,cross=roof-.24*r,low=bottom-.72,inlet=[shaft+.35,floor-.42]
 const whole=new T.MeshStandardMaterial({roughness:.55,metalness:.22}),stone=new T.MeshStandardMaterial({color:0x6f7d7c,roughness:.95})
 const sight=new T.MeshStandardMaterial({color:0x9fd6e4,transparent:true,opacity:.22,depthWrite:false,roughness:.3,side:T.DoubleSide}),sightCut=sight.clone();sightCut.clippingPlanes=clip
 {
  // The floor stops at the gap, where the elevator's hole goes deeper.
  const round=new T.Shape(),from=gap*1.02
  for(let i=0;i<=72;i++){const a=from+i*(2*PI-2*from)/72;round[i?'lineTo':'moveTo'](cos(a)*shaft,sin(a)*shaft)}
  for(const s of [-1,1])round.lineTo(shaft-.34,s*sin(from)*shaft)
  const slab=new T.Mesh(new T.ExtrudeGeometry(round,{depth:.3,bevelEnabled:false,curveSegments:8}),stone);slab.rotation.set(PI/2,0,gate);slab.position.y=floor+.03;slab.receiveShadow=true;slab.name='Lift floor';fixed.add(slab)
  const belt=new T.Mesh(new T.RingGeometry(ringAt-.4,ringAt+.4,96),new T.MeshStandardMaterial({color:rubber,roughness:.9,side:T.DoubleSide}))
  belt.rotation.x=-PI/2;belt.position.y=ringY;belt.name='Ring belt';fixed.add(belt)
  const k=kit(T,fixed,whole),n=2*Math.round(ringAt*1.5)
  for(let i=0;i<n;i++){const a=i*2*PI/n;for(const s of [-1,1])k.box(yellow,cos(a)*(ringAt+s*.44),ringY-.01,sin(a)*(ringAt+s*.44),.06,.12,2*PI*(ringAt+s*.44)/n+.03,[0,-a,0]);if(i%2)k.box(steel,cos(a)*ringAt,(floor+ringY)/2,sin(a)*ringAt,.7,ringY-floor-.08,.12,[0,-a,0])}
  // A fixed blade turns the sand off the ring, down into the elevator's boot.
  const place=(u,v)=>[cos(gate)*u-sin(gate)*v,sin(gate)*u+cos(gate)*v],[bx,bz]=place(ringAt,0)
  k.box(orange,bx,ringY+.2,bz,1.25,.26,.07,[0,-gate-hand*PI/4,0])
  const from2=ringAt+.36,run=inlet[0]-from2,fall=ringY+.02-inlet[1],[cx,cz]=place((from2+inlet[0])/2,0),turn=new T.Quaternion().setFromEuler(new T.Euler(0,-gate,-atan2(fall,run),'YXZ'))
  k.box(steel,cx,(ringY+.02+inlet[1])/2,cz,hypot(run,fall),.07,1.1,turn)
  for(const s of [-1,1]){const [x,z]=place((from2+inlet[0])/2,s*.55);k.box(yellow,x,(ringY+.02+inlet[1])/2+.13,z,hypot(run,fall),.26,.06,turn)}
  k.finish()
 }
 // One chute stands beside every mouth. Its cross belt folds up out of the way
 // until the machine has gone through.
 for(const d of drives){
  const chute=d.chute=new T.Group();chute.name='Sand chute';chute.rotation.y=-(d.angle+lean);fixed.add(chute)
  const k=kit(T,chute,fixedMetal),top=cross+.5*r,h=top-low,mid=(top+low)/2
  for(const s of [-1,1])for(const x of [-.14,.14])k.box(yellow,chuteAt+x,mid,s*wide,.06,h,.06)
  for(let y=low+.4;y<top;y+=.9)for(const s of [-1,1])k.box(yellow,chuteAt,y,s*wide,.3,.05,.05)
  // Under the deck the chute kicks inwards, onto the ring belt.
  const dx=chuteAt-ringAt,dy=low-(ringY+.24),t=[0,0,atan2(dy,dx)]
  k.box(steel,chuteAt-dx/2+.05,low-dy/2-.04,0,hypot(dx,dy)+.15,.06,2*wide,t);for(const s of [-1,1])k.box(yellow,chuteAt-dx/2+.05,low-dy/2+.07,s*wide,hypot(dx,dy)+.15,.24,.05,t)
  const own=k.finish()
  for(const [w,x,z,turn] of [[.28,0,wide,0],[.28,0,-wide,0],[2*wide,.14,0,PI/2]]){const p=new T.Mesh(new T.PlaneGeometry(w,h),sight);p.position.set(chuteAt+x,mid,z);p.rotation.y=turn;p.renderOrder=3;chute.add(p);(d.panes||=[]).push(p)}
  // Hinged at the chute. Its free end lies under the end of the roof belt.
  const swing=d.swing=new T.Group(),arm=new T.Group(),length=off+.24*r,b=kit(T,swing,fixedMetal);arm.rotation.y=-d.angle;arm.name='Cross belt'
  swing.position.set(shaft-.42,cross,hand*off);b.box(rubber,0,0,-hand*length/2,.36,.06,length);for(const x of [-.2,.2])b.box(yellow,x,-.01,-hand*length/2,.05,.11,length)
  for(const z of [.04,length-.04])b.tube(silver,0,-.02,-hand*z,.075,.42,[0,0,PI/2]);b.box(teal,0,-.14,-hand*.35,.3,.16,.4)
  own.push(...b.finish());arm.add(swing);fixed.add(arm);d.own=own
 }
 // Before the tunnel belt is long enough, a side belt on the deck does the job.
 // It turns with the deck. Its spout drops into the chute once the deck locks.
 const sideTo=sqrt((deck-.75)**2-(off+wide)**2)-.15,sideFrom=.45-sideTo,sideTop=x=>.42+.7*(x-sideFrom)/(sideTo-sideFrom)
 const spout=new T.Group(),tailBelt=new T.Group();spout.name='Side belt spout';tailBelt.name='Tail belt'
 {
  const k=kit(T,turning,whole),l=sideTo-sideFrom,tilt=[0,0,atan2(.7,l)],y=sideTop((sideTo+sideFrom)/2)
  k.box(rubber,(sideTo+sideFrom)/2,y,hand*off,hypot(l,.7),.06,2*wide-.08,tilt);for(const s of [-1,1])k.box(yellow,(sideTo+sideFrom)/2,y-.01,hand*off+s*wide,hypot(l,.7),.12,.05,tilt)
  for(let i=0;i<=6;i++){const x=sideFrom+.2+i*(l-.4)/6;for(const s of [-1,1])k.box(steel,x,sideTop(x)/2-.02,hand*off+s*wide,.08,sideTop(x)-.02,.08)}
  k.finish()
  const reach=chuteAt*cos(lean)-.12-sideTo,drop=sideTop(sideTo)-.22,f=kit(T,spout,whole),long=hypot(reach,drop)
  f.box(steel,long/2,0,0,long,.05,2*wide-.1);for(const s of [-1,1])f.box(yellow,long/2,.1,s*(wide-.05),long,.22,.04);f.finish()
  spout.position.set(sideTo+.02,sideTop(sideTo)-.03,hand*off);spout.userData.down=-atan2(drop,reach);turning.add(spout)
  const t=kit(T,tailBelt,whole),far=off+.12;t.box(rubber,0,0,hand*far/2,.38,.06,far);for(const x of [-.21,.21])t.box(yellow,x,-.01,hand*far/2,.05,.11,far);for(const z of [.04,far-.04])t.tube(silver,0,-.02,hand*z,.075,.44,[0,0,PI/2]);t.finish()
  tailBelt.position.y=axisUp+.582*r-.3;turning.add(tailBelt)
 }
 const grains=new T.InstancedMesh(new T.DodecahedronGeometry(.12,0),new T.MeshStandardMaterial({color:0xffffff,roughness:.7}),600),wet=[0xbd8c58,0xa87849,0xc99a63].map(c=>new T.Color(c))
 for(let i=0;i<600;i++)grains.setColorAt(i,wet[(i*7)%3])
 grains.frustumCulled=false;grains.count=0;grains.name='Sand on its way out';fixed.add(grains)
 // The route for a machine whose face is `face` ahead of the middle, from the last
 // belt on the machine to the elevator. Metres from the middle of the shaft.
 function sandRoute(d,face,ringWay=hand){
  const c=cos(d.angle),s=sin(d.angle),at=(x,y,z)=>[c*x-s*z,y,s*x+c*z],a=d.angle+lean,round=(q,y,t=a)=>[cos(t)*q,y,sin(t)*q]
  const tail=face-beltEnd*r,path=[]
  if(tail>shaft+.1)path.push(at(shaft+.05,roof+.06,0),at(shaft-.4,cross+.09,0),at(shaft-.42,cross+.09,hand*(off-.12)))
  else{const y=bottom+tailBelt.position.y+.09,x=min(tail,sideTo-.1);path.push(at(tail,y+.2,0),at(tail,y,hand*.1),at(tail,y,hand*(off-.04)),at(x,bottom+sideTop(x)+.09,hand*off),at(sideTo,bottom+sideTop(sideTo)+.09,hand*off))}
  path.push(round(chuteAt,tail>shaft+.1?cross-.1:bottom+.2),round(chuteAt,low),round(ringAt,ringY+.1))
  // The ring belt can run either way round. One machine digs at a time.
  const turn=(((gate-a)*ringWay)%(2*PI)+2*PI)%(2*PI),n=max(2,ceil(turn/.1))
  for(let i=1;i<=n;i++)path.push(round(ringAt,ringY+.1,a+ringWay*turn*i/n))
  path.push(round(ringAt+.42,ringY+.08,gate),round(inlet[0]+.1,inlet[1]+.08,gate));return path
 }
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
 const half=size.length/2,bow=.415,skid=(machineRadii.axis-sqrt(body.wide**2-bow**2))*r
 for(const s of [-1,1]){
  table.box(yellow,0,.06,s*1.45*r,2*half,.05,.1)
  table.box(silver,0,skid-.03*r,s*bow*r,2*(deck-.75),.06*r,.11*r,[s*.41,0,0]);table.box(steel,0,skid*.5-.02*r,s*(bow+.03)*r,2*(deck-.75),skid-.06*r,.09*r)
  for(let i=-5;i<=5;i++)table.box(orange,i*half/6,skid*.4,s*(bow+.03)*r,.2*r,skid*.8,.2*r)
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
 function spread(path,time,speed=1.5,gapBy=.14){
  // Two grains side by side, a hand apart, all the way along the path.
  let i=0,left=(time*speed)%gapBy,n=0
  const back=[...path].reverse(),legs=[];for(let k=1;k<back.length;k++)legs.push([back[k-1],back[k],hypot(...back[k].map((v,j)=>v-back[k-1][j]))])
  // Counted from the elevator back, so grains hold their place as the machine moves on.
  left=gapBy-left
  for(const [p,q,l] of legs){
   while(left<l&&i<grains.instanceMatrix.count-1){
    const u=left/l,x=p[0]+(q[0]-p[0])*u,y=p[1]+(q[1]-p[1])*u,z=p[2]+(q[2]-p[2])*u,fx=(q[0]-p[0])/l,fz=(q[2]-p[2])/l
    for(const s of [-1,1]){
     const w=s*.13+.05*sin(n*7.1+s);pose.position.set(x-fz*w,y+.03*sin(n*3.7+s),z+fx*w);pose.rotation.set(n+s,n*2,0);pose.scale.setScalar(.85+.3*Math.abs(sin(n*5.3+s)));pose.updateMatrix();grains.setMatrixAt(i++,pose.matrix)
    }
    n++;left+=gapBy
   }
   left-=l
  }
  pose.scale.setScalar(1);grains.count=i;grains.instanceMatrix.needsUpdate=true
 }
 function set({down=0,angle=0,out=0,reach=38,build=null,time=0,active=null,open=false,mirror=1,ringWay=hand}={}){
  platform.position.y=down*bottom
  turning.rotation.y=-angle
  // Stop with a bay open, so the last thing the machine does is build a ring.
  const face=size.face+out*(buildFace(size.face+reach,shaft,r)-size.face)
  machine.position.x=face
  // The working machine has one open side. Turn it to whoever is looking.
  machine.scale.z=open?mirror:1
  Object.assign(at,{face,rings:ringsBuilt(face,shaft,r),reach:face-size.face,build})
  const {op,tool}=tbm.update({rings:at.rings,stroke:ringStroke(face,shaft,r),build,tunnel:face-shaft,seconds:build===null?time:0,spin:(face-size.face)*1.6/r,open})
  at.op=op;at.tool=tool
  way.lay(face-body.bay*r-.02)
  cutter.rotation.y=sinking&&down>0&&down<1?down*18:0
  const now=drives.find(d=>d.key===active),tail=face-beltEnd*r,joined=now&&down===1?ease((tail-shaft-.1)/(.9*r)):0
  for(const d of drives){
   d.hole.visible=d!==now
   d.swing.rotation.x=hand*PI/2*(1-(d===now?joined:0))
   for(const m of d.own)m.material=d===now&&open?whole:fixedMetal
   for(const m of d.panes)m.material=d===now&&open?sight:sightCut
  }
  // The tail belt slides in as the machine leaves. The spout lifts while the deck turns.
  const kept=clamp((sideTo+.45-tail)/.8);tailBelt.visible=kept>.02;tailBelt.position.x=tail;tailBelt.scale.z=max(.02,kept)
  spout.rotation.z=1.35+(spout.userData.down-1.35)*(down===1?ease(out*14):0)
  const digging=now&&down===1&&build===null&&face>shaft+.1*r&&(kept>.9||joined>.98)
  if(digging)spread(sandRoute(now,face,ringWay),time)
  else if(sinking&&down>.02&&down<1){
   // The elevator's hole is drilled first, so a sinking deck has somewhere to push its sand.
   const y=down*bottom-2.9,path=[],from=gate-hand*2.4
   for(let i=0;i<=24;i++){const a=from+hand*2.4*i/24;path.push([cos(a)*(shaft-.7),y,sin(a)*(shaft-.7)])}
   path.push([cos(gate)*(shaft+.45),y-.7,sin(gate)*(shaft+.45)],[cos(gate)*(inlet[0]+.1),inlet[1]+.1,sin(gate)*(inlet[0]+.1)]);spread(path,time)
  }else grains.count=0
  at.sand=digging?now.key:null
  // In the self-sinking version the wall is built as the deck goes down.
  const built=max(1,sinking?ceil(down*rings):rings)
  for(const w of wallSets)w.mesh.count=w.upTo[built]
  grout.scale.y=built*ringHeight;grout.position.y=-built*ringHeight/2
 }
 function setSinking(on){sinking=on;cutter.visible=on}
 set()
 // Where the sand goes, for labels, the elevator and checks.
 const sand={route:sandRoute,inlet,gap,gate,hand,lean,ringAt,ringY,chuteAt,cross,low,off,
  chute:d=>[cos(d.angle+lean)*chuteAt,cross+.5*r,sin(d.angle+lean)*chuteAt]}
 return {group,set,setSinking,size,at,bottom,floor,depth,racks,machine,platform,turning,sand,get sinking(){return sinking},wall:segments}
}
