// The small reef terminal at the Amity boat ramp, in 3D. The plan, sums and
// timing live in reef-terminal.js. Metres from Luke's pin, y above mean sea
// level. The photo is the real site. Everything standing on it is an idea.
import {coastGround} from './coast-ground.js'
import {coastTrees} from './coast-trees.js'
import {groundHeight,seabed} from './coast-sites.js'
import {plantBush} from './bush.js'
import {createShaft,createHoist,longCarrier,tunnelRun,bed,kit,ease,clamp} from './shaft-kit.js'
import {createWorker} from './mallon-crew.js'
import {reefCast,makeCast} from './reef-cast.js'
import {terminalPlan,pieces,loads,crane as spot,barge as hull,berths,lanePiles,barrier,onBarge,cranePose,hookTrip,parked,terminalPose,schedule,steps,seconds,mix} from './reef-terminal.js'

const {PI,cos,sin,max,min,hypot,atan2,abs,floor,round}=Math
const steel=0x36505d,dark=0x17262f,yellow=0xffb122,teal=0x12858a,silver=0xc3d0d1,concrete=0xb8bcb1,white=0xf1f3ec,orange=0xf0702c
const safeTip=10.4,link=1.15

// One geometry from several, all with position and normal.
function merge(T,list){
 const p=[],n=[],index=[]
 for(const g of list){const at=p.length/3;p.push(...g.attributes.position.array);n.push(...g.attributes.normal.array);if(g.index)index.push(...Array.from(g.index.array,i=>i+at));else for(let i=0;i<g.attributes.position.count;i++)index.push(at+i)}
 const out=new T.BufferGeometry();out.setAttribute('position',new T.Float32BufferAttribute(p,3));out.setAttribute('normal',new T.Float32BufferAttribute(n,3));out.setIndex(index);return out
}
// Each piece lies along X with its middle at the origin, ready for a carrier.
// `home` is where it belongs in the finished block.
export function blockPieces(T){
 const made=new Map(),up=new T.Vector3(0,1,0),along=new T.Vector3(1,0,0),concrete=new T.MeshStandardMaterial({color:reefCast.colour,roughness:.8,metalness:.04})
 return pieces.map(p=>{
  let geometry=made.get(p.kind),home={position:new T.Vector3(),turn:new T.Quaternion()}
  if(p.kind==='rib'){
   geometry||=new T.CylinderGeometry(p.depth/2,p.depth/2,p.length,20).rotateZ(PI/2)
   const a=new T.Vector3(...p.from),b=new T.Vector3(...p.to);home.position.copy(a).add(b).multiplyScalar(.5);home.turn.setFromUnitVectors(along,b.sub(a).normalize())
  }else{
   if(!geometry){
    const t=p.radius*reefCast.tube,cap=(a,s)=>new T.CircleGeometry(t,16).rotateX(s>0?-PI/2:PI/2).translate(p.radius,0,0).rotateZ(a)
    geometry=merge(T,[new T.TorusGeometry(p.radius,t,12,22,2*PI/3),cap(0,-1),cap(2*PI/3,1)]).rotateX(PI/2).rotateY(-PI/6).translate(0,0,-p.middle)
   }
   home.turn.setFromAxisAngle(up,PI/6-p.turn);home.position.set(0,0,p.middle).applyQuaternion(home.turn);home.position.y=p.level
  }
  made.set(p.kind,geometry)
  const mesh=new T.Mesh(geometry,concrete);mesh.castShadow=mesh.receiveShadow=true;mesh.name='Reef piece · '+p.kind
  return {mesh,home,piece:p}
 })
}

// A folding crane on a low plinth. set() takes the joints from cranePose().
export function foldingCrane(T,{base=1.7}={}){
 const group=new T.Group(),turn=new T.Group(),main=new T.Group(),arm=new T.Group(),stages=[],metal=new T.MeshStandardMaterial({roughness:.5,metalness:.25})
 group.name='Loading crane';group.position.set(spot.x,base,spot.z);group.add(turn);turn.add(main,arm);main.position.y=spot.height
 const foot=kit(T,group,metal);foot.box(concrete,0,-.3,0,3,.6,3);foot.tube(dark,0,.06,0,.95,.14);foot.tube(silver,0,.17,0,.8,.1)
 for(let i=0;i<8;i++)foot.tube(silver,cos(i*PI/4)*.86,.16,sin(i*PI/4)*.86,.06,.12);foot.finish()
 const mast=kit(T,turn,metal);mast.tube(teal,0,1.3,0,.46,2.2);mast.box(teal,-.1,2.35,0,1.1,.7,.92);mast.box(dark,-.75,1.25,0,.55,1.3,1.15);mast.box(yellow,-.75,1.93,0,.6,.08,1.2)
 mast.rod(silver,[-.75,1.9,.35],[-.75,3.6,.35],.05);mast.tube(white,-.75,3.68,.35,.16,.22);mast.box(orange,.42,.6,0,.1,.5,.62);mast.finish()
 const boom=kit(T,main,metal),L=spot.main
 boom.box(teal,L*.5,0,0,L,.5,.42);boom.box(0x0d6a70,L*.5,-.3,0,L*.82,.14,.34);boom.box(yellow,L*.5,.27,0,L*.9,.05,.44);boom.tube(silver,0,0,0,.3,.66,[PI/2,0,0]);boom.tube(silver,L,0,0,.28,.62,[PI/2,0,0]);boom.finish()
 const root=kit(T,arm,metal),I=spot.inner
 root.box(yellow,I*.5,0,0,I,.42,.36);root.box(dark,I*.12,0,0,.5,.5,.46);root.box(0xd98f10,I*.5,-.24,0,I*.8,.08,.3);root.finish()
 for(let i=1;i<=3;i++){const g=new T.Group(),k=kit(T,g,metal),w=.35-.055*i;k.box(i%2?0xe8a01c:yellow,I*.5,0,0,I,w+.03,w);k.box(dark,I-.05,0,0,.12,w+.09,w+.07);k.finish();arm.add(g);stages.push(g)}
 // Rams that push the arms, drawn between fixed points.
 const rams=[.13,.11].map(r=>{const m=new T.Mesh(new T.CylinderGeometry(r,r,1,14),new T.MeshStandardMaterial({color:silver,metalness:.6,roughness:.25}));m.castShadow=true;turn.add(m);return m}),up=new T.Vector3(0,1,0),from=new T.Vector3(),v=new T.Vector3()
 const span=(m,a,b)=>{from.set(...a);v.set(...b).sub(from);const l=v.length();m.position.copy(from).addScaledVector(v,.5);m.scale.y=l;m.quaternion.setFromUnitVectors(up,v.normalize())}
 // The head: a short link, a rotator, a camera ring and the clamp.
 const head=new T.Group(),grip=kit(T,head,metal);head.name='Clamp';group.add(head)
 grip.rod(dark,[0,0,0],[0,-link+.42,0],.05);grip.tube(silver,0,-link+.36,0,.2,.2);grip.box(dark,0,-link+.2,0,.95,.14,.3);grip.box(orange,0,-link+.1,0,.8,.1,.36)
 for(const s of [-1,1]){grip.box(orange,s*.42,-link-.06,0,.1,.34,.3);grip.box(0x26e0c4,0,-link+.22,s*.17,.3,.05,.03)}
 grip.finish()
 const tip=new T.Vector3()
 function set({slew,lean,arm:a,extend},turnTo=0){
  turn.rotation.y=-slew;main.rotation.z=lean
  const ex=L*cos(lean),ey=spot.height+L*sin(lean);arm.position.set(ex,ey,0);arm.rotation.z=a
  const gone=(extend-I)/(spot.outer-I);stages.forEach((g,i)=>g.position.x=gone*(spot.outer-I)*(i+1)/3)
  span(rams[0],[.42,1.35,0],[L*.42*cos(lean)+.3*sin(lean),spot.height+L*.42*sin(lean)-.3*cos(lean),0])
  span(rams[1],[L*.62*cos(lean)-.32*sin(lean),spot.height+L*.62*sin(lean)+.32*cos(lean),0],[ex+I*.2*cos(a)-.28*sin(a),ey+I*.2*sin(a)+.28*cos(a),0])
  const r=ex+extend*cos(a);tip.set(cos(slew)*r,ey+extend*sin(a),sin(slew)*r);head.position.copy(tip);head.rotation.y=-turnTo
  return tip
 }
 group.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true})
 set(parked);return {group,set,base,head}
}

// A narrow electric barge with four nests, a rolling gantry and a stern slot.
export function reefBarge(T,{draft=.7}={}){
 const group=new T.Group(),{length:l,beam:b,depth:d,slot,opening}=hull,deck=d-draft;group.name='Reef barge'
 const outline=(k=0)=>{const w=b/2-k,o=opening/2+k,s=new T.Shape();[[-l/2+k,-w],[l/2-2.2,-w],[l/2-k,-w+1.7],[l/2-k,w-1.7],[l/2-2.2,w],[-l/2+k,w],[-l/2+k,o],[-l/2+slot+k,o],[-l/2+slot+k,-o],[-l/2+k,-o]].forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));return s}
 const layer=(k,from,to,color)=>{const m=new T.Mesh(new T.ExtrudeGeometry(outline(k),{depth:to-from,bevelEnabled:false}).rotateX(-PI/2),new T.MeshStandardMaterial({color,roughness:.6,metalness:.12}));m.position.y=from;m.castShadow=m.receiveShadow=true;group.add(m);return m}
 layer(.16,-draft,-draft+.35,0x5a2a28);layer(.04,-draft+.35,-.02,0x6d302b);layer(0,-.02,deck-.12,teal);layer(-.06,deck-.12,deck,0x2b3f49)
 const metal=new T.MeshStandardMaterial({roughness:.55,metalness:.25}),k=kit(T,group,metal)
 const plate=(x,z,w,h)=>k.box(0x51656d,x,deck+.012,z,w,.02,h)
 plate(2.2,0,l-4.9,b-.5);for(const s of [-1,1])plate(-l/2+slot/2,s*(b/4+opening/4),slot-.3,(b-opening)/2-.25)
 for(const s of [-1,1]){
  k.box(silver,-1.4,deck+.07,s*(b/2-.36),l-3.4,.1,.09);k.box(yellow,-1,deck+.03,s*(b/2-.12),l-4.4,.06,.12)
  for(const x of [-l/2+.8,-3,4.5,l/2-3])k.tube(dark,x,deck+.2,s*(b/2-.62),.11,.36)
  for(const x of [-l/2+.9,l/2-3.4]){k.tube(dark,x,-draft-.2,s*(b/2-.75),.24,.5);k.tube(silver,x,-draft-.5,s*(b/2-.75),.4,.24)}
 }
 // Batteries, solar lids and the mast sit at the bow.
 const bow=l/2-2.5;for(const s of [-1,1]){k.box(white,bow,deck+.5,s*1.35,2.3,.96,1.7);k.box(0x1d3a5c,bow,deck+1.01,s*1.35,2.15,.05,1.55);for(let i=-2;i<=2;i++)k.box(silver,bow+i*.42,deck+1.04,s*1.35,.02,.02,1.55)}
 k.rod(silver,[bow+1.55,deck,0],[bow+1.55,deck+4.6,0],.08);k.box(white,bow+1.55,deck+4.1,0,.2,.12,1.7);k.tube(white,bow+1.55,deck+4.75,0,.26,.3);k.tube(0x26e0c4,bow+1.55,deck+4.96,0,.08,.14);k.box(0xff4a3a,bow+1.55,deck+3.7,.35,.14,.16,.14);k.box(0x35e07a,bow+1.55,deck+3.7,-.35,.14,.16,.14)
 // Nests hold the pieces still while a block goes together.
 const nests=Array.from({length:hull.nests},(_,i)=>hull.nest(i))
 for(const x of nests)for(let i=0;i<6;i++){
  const a=i*PI/3+PI/6,r=1.98;k.box(orange,x+cos(a)*r,deck+.12,sin(a)*r,.34,.24,.3,[0,-a,0]);k.rod(orange,[x+cos(a)*(r+.05),deck+.1,sin(a)*(r+.05)],[x+cos(a)*(r-.02),deck+.95,sin(a)*(r-.02)],.06)
 }
 k.finish()
 if(typeof document!=='undefined'){
  const c=document.createElement('canvas');c.width=1024;c.height=128;const g=c.getContext('2d');g.font='bold 74px Arial';g.fillStyle='#ffffff';g.textAlign='center';g.fillText('SANDWORM · REEF BARGE',512,90)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  for(const s of [-1,1]){const m=new T.Mesh(new T.PlaneGeometry(7.4,.86),new T.MeshBasicMaterial({map,transparent:true}));m.position.set(2,deck*.45,s*(b/2+.012));if(s<0)m.rotation.y=PI;group.add(m)}
 }
 // The gantry rolls on the deck edge, so a block only ever moves along the middle.
 const gantry=new T.Group(),g=kit(T,gantry,metal),high=4.75;gantry.name='Deck gantry';gantry.position.y=deck+.12;group.add(gantry)
 for(const s of [-1,1]){const z=s*(b/2-.36);for(const x of [-.85,.85]){g.rod(yellow,[x,.2,z],[x*.55,high,z],.12);g.tube(dark,x,.16,z,.17,.16,[PI/2,0,0])}g.box(yellow,0,.4,z,2.1,.2,.2)}
 for(const x of [-.42,.42])g.box(yellow,x,high+.1,0,.22,.42,b-.5);g.box(teal,0,high+.45,0,1.2,.5,1.2);g.finish()
 const hook=new T.Group(),h=kit(T,hook,metal);hook.name='Gantry hook';h.box(dark,0,0,0,1.5,.14,1.5);for(const x of [-.6,.6])for(const z of [-.6,.6])h.box(orange,x,-.16,z,.12,.34,.12);h.finish();gantry.add(hook)
 const ropes=[-.4,.4].map(x=>{const m=new T.Mesh(new T.CylinderGeometry(.03,.03,1,6),metal);m.position.x=x;gantry.add(m);return m})
 function setGantry(s,drop){gantry.position.x=s;hook.position.y=high-.5-drop;for(const m of ropes){const y=(high+.2+hook.position.y)/2;m.position.y=y;m.scale.y=max(.05,high+.2-hook.position.y)}}
 group.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});setGantry(-l/2+2.3,.2)
 return {group,deck,draft,nests,gantry,setGantry,hook,high}
}

function shoreline(T,ground){
 // What people already use: guide piles, the swimming net, the jetty and boats.
 const group=new T.Group(),k=kit(T,group,ground.mat(0xffffff,{roughness:.7}));group.name='Boat ramp and beach'
 for(const row of lanePiles)for(const [x,z] of row){const y=seabed('reef',x,z);k.tube(0x7a6a55,x,(y+1.9)/2,z,.17,1.9-y+.4);k.tube(white,x,2,z,.19,.18)}
 const net=[[19,44],[11,43],[4,42.6],[-3,42],[-10,41.7],[-18,41],[-23,44.5],[-27,48],[-27.6,55],[-28.4,61],[-29,67],[-22,68.6],[-14,70.2],[-6,71.8],[2,73.5],[10,75.2]]
 net.forEach(([x,z],i)=>{const y=min(1.2,groundHeight('reef',x,z));k.tube(0x6b5b48,x,(y+1.7)/2,z,.13,1.7-y+.3);if(i){const [a,b]=net[i-1];k.rod(0x9aa7a4,[a,1.15,b],[x,1.15,z],.03);k.rod(0x9aa7a4,[a,.3,b],[x,.3,z],.025)}})
 const [jx,jz]=[23,98],[kx,kz]=[-49,80.5],jl=hypot(kx-jx,kz-jz),ja=-atan2(kz-jz,kx-jx);k.box(0xb7b6ac,(jx+kx)/2,2.35,(jz+kz)/2,jl,.22,2.1,[0,ja,0]);k.box(0xb7b6ac,-49.5,2.35,77,5.4,.24,11)
 for(let i=0;i<=11;i++)for(const s of [-1,1]){const x=jx+(kx-jx)*i/11+s*.25,z=jz+(kz-jz)*i/11+s*.95,y=groundHeight('reef',x,z);k.tube(0x7a6a55,x,(y+2.3)/2,z,.14,2.3-y+.5)}
 for(const s of [-1,1])k.rod(silver,[jx,3.4,jz+s],[kx,3.4,kz+s],.035)
 // A little foam at every post, so it reads as standing in water.
 const posts=[...lanePiles.flat(),...net,...Array.from({length:12},(_,i)=>[-1,1].map(s=>[jx+(kx-jx)*i/11+s*.25,jz+(kz-jz)*i/11+s*.95])).flat()].filter(([x,z])=>seabed('reef',x,z)<-.15),loop=Array.from({length:10},(_,i)=>[cos(i*PI/5)*.19,sin(i*PI/5)*.19]),ringed=ground.foam(loop,.34,.5),wash=new T.InstancedMesh(ringed.geometry,ringed.material,posts.length),spotOn=new T.Object3D()
 posts.forEach(([x,z],i)=>{spotOn.position.set(x,.03,z);spotOn.updateMatrix();wash.setMatrixAt(i,spotOn.matrix)});wash.renderOrder=4;wash.frustumCulled=false;wash.name='Foam';ground.afloat.add(wash)
 // A ute backs a tinny down the ramp while the terminal works.
 const ute=new T.Group(),u=kit(T,ute,ground.mat(0xffffff,{roughness:.45,metalness:.2}));ute.name='Ute and trailer'
 u.box(white,0,.78,0,4.9,.62,1.8);u.box(white,.35,1.36,0,2.0,.66,1.62);u.box(0x1b2b34,.35,1.4,0,2.06,.44,1.5);u.box(0x26343d,-1.65,1.14,0,1.5,.12,1.6);for(const x of [-1.5,1.5])for(const s of [-1,1])u.tube(0x15191c,x,.4,s*.84,.4,.26,[PI/2,0,0])
 u.box(0x9aa7a4,-4.9,.55,0,4.4,.08,.16);for(const s of [-1,1]){u.box(0x9aa7a4,-5.2,.6,s*.62,3.4,.08,.08);u.tube(0x15191c,-5.6,.36,s*.86,.34,.2,[PI/2,0,0])}
 const tinny=(kk,x,y,z,c)=>{kk.box(c,x,y,z,3.7,.5,1.36);kk.box(c,x+1.95,y+.06,z,.5,.4,.9);kk.box(0xe8eee9,x,y+.22,z,3.3,.1,1.1);kk.box(0x5f6f73,x-.4,y+.32,z,.3,.12,1.1);kk.box(0x20272b,x-2,y+.35,z,.3,.75,.36)}
 tinny(u,-5.4,.98,0,0x9fb7bd);u.finish();const slope=.115;ute.position.set(13.2,groundHeight('reef',13.2,21.8)+.05,21.8);ute.rotation.set(0,.16,0);ute.rotateZ(slope*.55);group.add(ute)
 const boat=new T.Group(),bk=kit(T,boat,ground.mat(0xffffff,{roughness:.5}));tinny(bk,0,.2,0,0x3b7fa0);bk.finish();boat.add(ground.foam([[-1.9,-.7],[1.9,-.7],[2.3,0],[1.9,.7],[-1.9,.7]],.35,.45));boat.position.set(-27,0,36.5);boat.rotation.y=2.9;group.add(boat)
 k.finish();return {group,ute,boat}
}

export function createTerminal(T,{yard='claytons',detail=1,berth='point'}={}){
 const plan=terminalPlan(yard),{shaft,ground:pad,top,road,tunnel}=plan,scene=new T.Group();scene.name='Reef terminal 3D'
 const landward=tunnel.angle+PI,seaward=atan2(-12.6-shaft.z,-41.5-shaft.x)
 const ground=coastGround(T,'reef',{shaft,level:pad,round:shaft.outer,detail,look:-PI/2,landward,seaward});scene.add(ground.group)
 const trees=new T.Group();trees.name='Trees';scene.add(trees)
 const spots=[...coastTrees('reef')].filter(([x,z])=>hypot(x-shaft.x,z-shaft.z)>8)
 plantBush(T,trees,spots,{near:([x,z])=>hypot(x-4,z+4),height:ground.height,clip:ground.clip,detail,full:70,draw:typeof document!=='undefined',size:.86})
 trees.traverse(o=>{if(o.isMesh)Object.assign(o.material,ground.cutting)})
 // --- Below ground --------------------------------------------------------------
 const mouth={angle:landward,y:plan.level,r:1.03,colour:0xfa4357},pit=road-.95
 const lining=createShaft(T,{...shaft,ground:pad,bottom:pit,mouths:[mouth],hinge:landward,cutting:ground.cutting});lining.group.position.set(shaft.x,0,shaft.z);scene.add(lining.group)
 const hoist=createHoist(T,{inner:shaft.inner,top,road,across:landward+PI/2,cutting:ground.cutting});hoist.group.position.set(shaft.x,0,shaft.z);scene.add(hoist.group)
 const run=tunnelRun(T,{from:shaft.outer-.1,length:46,cutting:ground.cutting});run.position.set(shaft.x,plan.level,shaft.z);run.rotation.y=-landward;run.visible=false;scene.add(run)
 const carrier=longCarrier(T,4);carrier.group.rotation.y=-tunnel.angle;scene.add(carrier.group)
 // --- On the point --------------------------------------------------------------
 const base=groundHeight('reef',spot.x,spot.z)+.45,crane=foldingCrane(T,{base});scene.add(crane.group)
 const shore=shoreline(T,ground);scene.add(shore.group)
 // Barriers go up only while the crane works, then the point is public again.
 const fence=new T.Group(),fk=kit(T,fence,new T.MeshStandardMaterial({roughness:.7})),line=barrier;fence.name='Loading barrier'
 for(let i=0;i<line.length-1;i++){const [a,b]=[line[i],line[i+1]],n=max(1,round(hypot(b[0]-a[0],b[1]-a[1])/3.2));for(let j=0;j<n;j++){const p=q=>{const x=a[0]+(b[0]-a[0])*q,z=a[1]+(b[1]-a[1])*q;return [x,max(.2,groundHeight('reef',x,z)),z]},u=p(j/n),w=p((j+1)/n);fk.tube(orange,u[0],u[1]+.55,u[2],.06,1.1);for(const h of [.45,.95])fk.rod(j%2?orange:white,[u[0],u[1]+h,u[2]],[w[0],w[1]+h,w[2]],.045)}}
 fk.finish();scene.add(fence)
 const people=[[5,9.4,0xff8127,-2.2],[9.5,16.6,0x2b7fb0,2.6],[8.6,26.8,0x9c4fb0,1.2]].map(([x,z,c,a],i)=>{const w=createWorker(T,c,i),y=ground.height(x,z);w.root.position.set(x,max(0,y)+.02,z);w.root.rotation.y=a;w.pose({brief:i?.2:.8});scene.add(w.root);w.root.traverse(o=>{if(o.isMesh){o.castShadow=true;for(const m of [].concat(o.material))Object.assign(m,ground.cutting)}});return w})
 // --- Barge and blocks --------------------------------------------------------
 const boat=reefBarge(T,{draft:plan.draft});scene.add(boat.group)
 {const l=hull.length/2,w=hull.beam/2;boat.group.add(ground.foam([[-l,-w],[l-2.2,-w],[l,-w+1.7],[l,w-1.7],[l-2.2,w],[-l,w]],.75,.6))}
 const lowest=reefCast.rings[0][0]-reefCast.rings[0][1]*reefCast.tube,sit=boat.deck+.24-lowest
 const ready=hull.nests-1,done=Array.from({length:ready},(_,i)=>{const b=makeCast(T);b.position.set(boat.nests[i],sit,0);b.rotation.y=i*.35;b.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});b.name='Finished block '+(i+1);boat.group.add(b);return b})
 const kitOf=blockPieces(T),loose=new T.Group();loose.name='Block in twelve pieces';scene.add(loose);for(const p of kitOf)loose.add(p.mesh)
 // --- The reef --------------------------------------------------------------------
 const last={...berths.point.path.at(-1)},goal={x:last[0],z:last[1],turn:berths.point.turns.at(-1)},[dropX,dropZ]=onBarge(goal,-hull.length/2+hull.slot/2),floorY=seabed('reef',dropX,dropZ)
 const reef=new T.Group(),model=makeCast(T);reef.name='Placed reef blocks';scene.add(reef)
 const around=[[4.8,.6],[-4.9,1.2],[1.6,5],[-3.4,5.6],[6.6,5.2],[.2,-5.1],[-5.8,-4.2],[5.5,-4.4],[10.2,1.2],[-10,2.6]],put=new T.Object3D()
 model.updateMatrixWorld(true);model.traverse(o=>{if(!o.isMesh)return;const m=new T.InstancedMesh(o.geometry,o.material,around.length),c=new T.Color();around.forEach(([x,z],i)=>{const px=dropX+x,pz=dropZ+z;put.position.set(px,seabed('reef',px,pz)-lowest-.12,pz);put.rotation.set(0,i*1.3,0);put.updateMatrix();m.setMatrixAt(i,put.matrix.clone().multiply(o.matrixWorld));m.setColorAt(i,c.set([0xd6c3a6,0xb7b58f,0xc99c86,0xa9b7a0][i%4]))});m.frustumCulled=false;m.castShadow=m.receiveShadow=true;reef.add(m)})
 const fish=new T.InstancedMesh(merge(T,[new T.SphereGeometry(.16,10,7).scale(1.7,.8,.42),new T.ConeGeometry(.13,.22,4).rotateZ(-PI/2).scale(1,1,.3).translate(-.34,0,0)]),new T.MeshStandardMaterial({roughness:.5}),46),fo=new T.Object3D(),fc=new T.Color()
 for(let i=0;i<46;i++)fish.setColorAt(i,fc.set([0xffd166,0x9fd3e8,0xf2f5ef,0xf59a6b][i%4]));fish.frustumCulled=false;fish.name='Fish';scene.add(fish)
 // --- Poses -----------------------------------------------------------------------
 let place=berth,shown=null,carrying=null
 const q=new T.Quaternion(),q2=new T.Quaternion(),v=new T.Vector3(),heading=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-tunnel.angle)
 const bargeAt=sail=>{
  const {path,turns}=berths[place],lens=path.slice(1).map((p,i)=>hypot(p[0]-path[i][0],p[1]-path[i][1])),total=lens.reduce((a,b)=>a+b);let w=sail*total,i=0
  while(i<lens.length-1&&w>lens[i])w-=lens[i++]
  const t=lens[i]?w/lens[i]:0;return {x:mix(path[i][0],path[i+1][0],t),z:mix(path[i][1],path[i+1][1],t),turn:mix(turns[i],turns[i+1],t)}
 }
 const slotAt=(load,j,deckY,out)=>{const [z,h]=loads[load].at[j];return out.set(0,bed+h,z).applyQuaternion(heading).add(v.set(shaft.x,deckY+.784,shaft.z))}
 const over=piece=>piece.height/2+link+.08
 const swing=(a,b,way)=>{let d=(b-a)%(2*PI);if(way<0&&d>0)d-=2*PI;if(way>0&&d<0)d+=2*PI;return d}
 const from=new T.Vector3(),to=new T.Vector3(),work=new T.Vector3()
 const nestPose=(p,out,turn)=>{out.copy(p.home.position);out.x+=boat.nests[ready];out.y+=sit;boat.group.localToWorld(out);turn.copy(boat.group.quaternion).multiply(p.home.turn)}
 const lie=new T.Quaternion()
 // Hook height, slew and reach for one trip. u runs 0 to 1.
 function trip(a,b,u,loaded){
  const west=place==='point'?-1:1,{x,z,h}=hookTrip([a.x,a.z],[b.x,b.z],loaded?west:-west,loaded?clamp((u-.24)/.56):clamp((u-.1)/.9))
  return [x,z,h]
 }
 const aim=(x,y,z)=>cranePose(x,y,z,base)
 const rest=()=>{slotAt(0,0,top,from);return aim(from.x,safeTip,from.z)}
 const blend=(a,b,t)=>{const way=swing(a.slew,b.slew,1);return {slew:a.slew+way*t,lean:mix(a.lean,b.lean,ease(clamp(t/.5))),arm:mix(a.arm,b.arm,ease(clamp((t-.12)/.75))),extend:mix(a.extend,b.extend,ease(clamp((t-.5)/.5)))}}
 function set({t=0,clock=0,cut=false}={}){
  const s=terminalPose(t),swell=.05*sin(clock*1.1);api.state=s
  const tide=.04+.08*sin(t*5);if(shown===null||abs(tide-shown)>.004){shown=tide;ground.setTide(tide)}
  ground.ripple(clock);if(cut!==ground.section.visible){if(cut)ground.openCut({bottom:pit,bore:{y:plan.level,r:1.05},wall:{inner:shaft.inner,top,slab:.5,tunnel:.89}});else ground.closeCut();run.visible=cut}
  // Lift, lid and carrier.
  lining.setLid(s.lid);const deckY=hoist.set(s.lift);let away=0,load=s.load
  if(s.step===0)away=1-ease(s.arrive)
  else if(s.swap!==null){
   const u=s.swap;hoist.set(u<.25?1-ease(u/.25):u<.75?0:ease((u-.75)/.25));away=u<.25||u>.75?0:u<.5?ease((u-.25)/.25):1-ease((u-.5)/.25);load=u<.5?schedule.find(e=>e.what==='swap'&&e.load===s.load+1||e.what==='swap'&&e.load===s.load)?.load-1:s.load
  }
  const deckNow=s.swap!==null?hoist.deck.position.y:deckY,far=away*40
  carrier.group.position.set(shaft.x+cos(landward)*far,deckNow+.784,shaft.z+sin(landward)*far)
  // Barge.
  const b=bargeAt(s.sail);boat.group.position.set(b.x,tide+swell,b.z);boat.group.rotation.set(0,-b.turn,0);boat.group.updateMatrixWorld(true)
  shore.boat.position.y=tide+.03+swell;if(place==='ramp')shore.boat.position.set(-52,tide+.03,46);else shore.boat.position.set(-27,tide+.03,36.5)
  shore.ute.visible=place==='point'||s.step===0||s.step===4
  // Pieces: waiting on the carrier, in the clamp, or home in the nest.
  const held=s.carry&&s.carry.u>.15&&s.carry.u<.95?s.carry.piece:null;let next=0
  kitOf.forEach((p,i)=>{
   const m=p.mesh,on=loads[load]?.pieces.indexOf(i)??-1;m.visible=true
   if(i<s.done||s.carry&&s.carry.piece===i&&s.carry.u>=.95){nestPose(p,m.position,m.quaternion);return}
   if(i===held)return
   if(on<0||s.swap!==null&&s.swap<.5){m.visible=false;return}
   const [z,h]=loads[load].at[on];m.position.set(0,bed+h,z).applyQuaternion(heading).add(carrier.group.position);m.quaternion.copy(heading)
  })
  // Crane.
  let pose
  if(s.carry){
   const {u,piece,slot}=s.carry,p=kitOf[piece];slotAt(s.carry.load,slot,top,from);nestPose(p,to,q2)
   const [x,z,h]=trip(from,to,u,true),lift=over(p.piece),pick=from.y+lift,set=to.y+lift
   // Down to the piece, grip, up, across, down into the nest, let go.
   const y=u<.16?mix(safeTip,pick,ease(u/.13)):u<.76?mix(pick,safeTip,ease(clamp((u-.17)/.13))):mix(safeTip,set,ease(clamp((u-.76)/.17)))
   pose=aim(x,y,z);q.copy(heading).slerp(q2,h)
   if(held!==null){p.mesh.position.set(x,y-lift,z);p.mesh.quaternion.copy(q)}
   carrying=p.piece
  }else if(s.back){
   const e=schedule.indexOf(schedule.find(k=>k.what==='back'&&k.from===s.back.from)),was=schedule[e-1],soon=schedule.slice(e+1).find(k=>k.what==='carry')
   nestPose(kitOf[was.piece],from,q2);if(soon)slotAt(soon.load,soon.slot,top,to);else slotAt(0,0,top,to)
   const [x,z]=trip(from,to,s.back.u,false);pose=aim(x,mix(from.y+over(kitOf[was.piece].piece),safeTip,ease(clamp(s.back.u/.34))),z)
  }else if(s.swap!==null){
   const was=schedule.find(k=>k.what==='carry'&&k.n===s.done-1),soon=schedule.find(k=>k.what==='carry'&&k.n===s.done);nestPose(kitOf[was.piece],from,q2);slotAt(soon.load,soon.slot,top,to)
   const go=clamp(s.swap/.75),[x,z]=trip(from,to,go,false);pose=aim(x,mix(from.y+over(kitOf[was.piece].piece),safeTip,ease(clamp(go/.34))),z)
  }else pose=blend(parked,rest(),s.crane)
  crane.set(pose,tunnel.angle);fence.visible=s.step>=1&&s.step<=2||s.step===3&&s.crane>.05
  // Gantry: waits over the slot, then lifts the nearest block and lowers it.
  const stand=-hull.length/2+hull.slot/2,first=boat.nests[0],hang=boat.high-.62,blockTop=sit+reefCast.rings[1][0]+.16-boat.deck-.12
  const block=done[0];block.position.set(first,sit,0);let along=stand,drop=hang-hang+.15
  if(s.step===3){along=mix(stand,first,ease(clamp((s.sail-.35)/.3)));drop=mix(.15,boat.high-.5-blockTop,ease(clamp((s.sail-.66)/.25)))}
  if(s.step===4){
   const u=s.lower,up=ease(clamp(u/.1)),roll=ease(clamp((u-.1)/.16)),down=ease(clamp((u-.28)/.55)),free=clamp((u-.86)/.1)
   const rise=.5*up,full=boat.group.position.y+sit-(floorY-lowest-.1)+rise-.36
   along=mix(first,stand,roll);const y=sit+rise-full*down*1
   block.position.set(along,y,0);drop=boat.high-.5-blockTop-rise+full*down-1.6*full*0*free;if(free>0)drop=mix(drop,.3,ease(free))
  }
  boat.setGantry(along,drop)
  // Fish keep moving around the placed blocks.
  for(let i=0;i<fish.count;i++){const a=i*2.4+clock*(.16+.02*(i%5)),r=2.5+(i%9)*1.15;fo.position.set(dropX+cos(a)*r,floorY+1.2+(i%7)*.75+.2*sin(clock+i),dropZ+sin(a)*r);fo.rotation.set(0,-a-PI/2,0);fo.scale.setScalar(.8+(i%4)*.25);fo.updateMatrix();fish.setMatrixAt(i,fo.matrix)}
  fish.instanceMatrix.needsUpdate=true
 }
 const api={scene,plan,ground,set,state:null,steps,seconds,
  get berth(){return place},setBerth(next){place=next},
  parts:{lining,hoist,carrier,crane,boat,pieces:kitOf,run,fence,reef,people},drop:[dropX,floorY,dropZ],goal,
  at:{piece:()=>api.state?.carry?kitOf[api.state.carry.piece].mesh.position.toArray():null,carrier:()=>carrier.group.position.toArray(),barge:()=>boat.group.position.toArray(),tip:()=>crane.head.getWorldPosition(work).toArray()},
  carrying:()=>carrying,photos:ground.photos}
 set();return api
}
