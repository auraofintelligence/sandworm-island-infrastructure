// The electric reef barge in 3D. It lands bow first, loads itself with its own
// gantry and lowers blocks through a slot in its deck. Sizes are in
// reef-terminal.js. Metres: x runs from the stern to the bow, y is up from the
// water when the barge is fully loaded.
import {barge as hull,blockSizes,foot,reefBlock,ease,mix,clamp} from './reef-terminal.js'
import {kit} from './box-kit.js'

const {PI,cos,sin,max}=Math
const steel=0x36505d,dark=0x17262f,yellow=0xffb122,teal=0x12858a,silver=0xc3d0d1,white=0xf1f3ec,orange=0xf0702c
// A thin tube or ram that runs between two moving points.
export function strut(T,parent,radius,color,more={}){
 const m=new T.Mesh(new T.CylinderGeometry(radius,radius,1,10),new T.MeshStandardMaterial({color,roughness:.4,metalness:.4,...more})),up=new T.Vector3(0,1,0),a=new T.Vector3(),v=new T.Vector3()
 m.castShadow=true;m.frustumCulled=false;parent.add(m)
 return {mesh:m,set(from,to){a.set(...from);v.set(...to).sub(a);const l=v.length()||.001;m.position.copy(a).addScaledVector(v,.5);m.scale.y=l;m.quaternion.setFromUnitVectors(up,v.divideScalar(l))}}
}
// Three claws reach down outside a block's top ring and close under it. y = 0 is
// that underside. A camera on the hub finds the ring. set() takes 0 open, 1 closed.
export function liftingFrame(T,metal=new T.MeshStandardMaterial({roughness:.5,metalness:.25})){
 const group=new T.Group(),sized=new T.Group(),claws=[];group.name='Lifting frame';group.add(sized);sized.position.y=0
 const k=kit(T,sized,metal);k.tube(dark,0,.72,0,.4,.16);k.tube(silver,0,.86,0,.3,.14);k.box(0x26e0c4,0,.66,.38,.3,.08,.05)
 for(let i=0;i<3;i++){const a=i*2*PI/3;k.rod(orange,[0,.72,0],[cos(a)*.52,.64,sin(a)*.52],.1)}k.finish()
 for(let i=0;i<3;i++){
  const holder=new T.Group(),claw=new T.Group();holder.rotation.y=-i*2*PI/3;claw.position.set(.5,.64,0);holder.add(claw);sized.add(holder)
  const c=kit(T,claw,metal);c.rod(orange,[0,0,0],[.5,-.1,0],.085);c.rod(orange,[.5,-.06,0],[.5,-.75,0],.075);c.rod(orange,[.52,-.75,0],[.2,-.77,0],.065);c.tube(dark,0,0,0,.13,.24,[PI/2,0,0]);c.finish();claws.push(claw)
 }
 // The spreader bar stays one size, whatever the block.
 const bar=kit(T,group,metal);bar.box(yellow,0,1.02,0,1.3,.16,.34);for(const x of [-.4,.4])bar.tube(dark,x,1.12,0,.13,.2,[PI/2,0,0]);bar.finish()
 return {group,top:1.1,set(k){for(const c of claws)c.rotation.z=mix(.5,0,k)},resize(size){const s=size/blockSizes.start;sized.scale.set(s,1,s)}}
}
export function reefBarge(T,{draft=.6}={}){
 const group=new T.Group(),{length:l,beam:b,depth:d,slot,opening,rake,chamfer,nose,flap:reach}=hull,deck=d-draft,w=b/2,bow=l/2,start=bow-rake;group.name='Reef barge'
 // --- Hull: a plain box with a slot at the stern, then a bow that rises to land ---
 const paint=color=>new T.MeshStandardMaterial({color,roughness:.6,metalness:.12}),own=m=>{m.castShadow=m.receiveShadow=true;group.add(m);return m}
 const plan=new T.Shape();[[-bow,-w],[start,-w],[start,w],[-bow,w],[-bow,opening/2],[-bow+slot,opening/2],[-bow+slot,-opening/2],[-bow,-opening/2]].forEach(([x,y],i)=>i?plan.lineTo(x,y):plan.moveTo(x,y))
 const half=x=>x<bow-chamfer?w:mix(w,nose/2,(x-bow+chamfer)/chamfer),keel=x=>mix(-draft,.15,clamp((x-start)/rake))
 const layer=(from,to,color)=>{
  const skin=paint(color),m=own(new T.Mesh(new T.ExtrudeGeometry(plan,{depth:to-from,bevelEnabled:false}).rotateX(-PI/2),skin));m.position.y=from
  const p=[],ix=[],n=12,quad=(a,b,c,e)=>{const i=p.length/3;p.push(...a,...b,...c,...e);ix.push(i,i+1,i+2,i,i+2,i+3)},xs=[...Array.from({length:n},(_,i)=>start+(rake-chamfer)*i/(n-1)),bow],low=x=>Math.min(to,max(from,keel(x)))
  for(let i=1;i<xs.length;i++){
   const [a,c]=[xs[i-1],xs[i]],[ha,hc]=[half(a),half(c)],[la,lc]=[low(a),low(c)]
   quad([a,to,-ha],[a,to,ha],[c,to,hc],[c,to,-hc]);quad([a,la,ha],[a,la,-ha],[c,lc,-hc],[c,lc,hc]);quad([a,to,ha],[a,la,ha],[c,lc,hc],[c,to,hc]);quad([c,to,-hc],[c,lc,-hc],[a,la,-ha],[a,to,-ha])
  }
  const h=nose/2;quad([bow,to,h],[bow,low(bow),h],[bow,low(bow),-h],[bow,to,-h])
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();own(new T.Mesh(g,skin)).name='Bow'
 }
 layer(-draft,-.02,0x6d302b);layer(-.02,deck-.12,teal);layer(deck-.12,deck,0x2b3f49)
 // --- Deck ------------------------------------------------------------------------
 const metal=new T.MeshStandardMaterial({roughness:.55,metalness:.25}),k=kit(T,group,metal),rail=w-.36
 k.box(0x51656d,(start-bow+slot)/2,deck+.012,0,bow+start-slot-.3,.02,b-.5);k.box(0x51656d,bow-rake/2-.55,deck+.012,0,rake-1.2,.02,b-1.1)
 for(const s of [-1,1]){
  k.box(0x51656d,-bow+slot/2,deck+.012,s*(w/2+opening/4),slot-.3,.02,(b-opening)/2-.25)
  // Rails for the gantry, a wheel path for the carrier, then fenders and thrusters.
  k.box(silver,-.35,deck+.07,s*rail,l-3,.1,.09);k.box(yellow,-.7,deck+.03,s*(w-.12),l-2.4,.06,.12);k.box(0xa6a49c,(bow+6.95)/2,deck+.03,s*.7,bow-6.95,.03,.52)
  k.box(0x15191c,-1,deck-.42,s*(w+.07),l-4.5,.34,.14);for(const x of [-bow+.9,start-.6]){k.tube(dark,x,-draft-.2,s*(w-.75),.24,.5);k.tube(silver,x,-draft-.5,s*(w-.75),.4,.24)}
  for(const x of [-8.6,7.6]){k.tube(dark,x,deck+.17,s*(w-.1),.09,.3);k.box(dark,x,deck+.3,s*(w-.1),.42,.09,.12)}
  // Batteries sit low along both sides, under solar lids.
  for(const x of [-3.2,1.5]){k.box(white,x,deck+.46,s*2.44,3.6,.86,.74);k.box(0x1d3a5c,x,deck+.915,s*2.44,3.46,.05,.66);for(let i=-3;i<=3;i++)k.box(silver,x+i*.49,deck+.944,s*2.44,.02,.015,.66)}
  k.rod(yellow,[bow-1.25,deck,s*2.05],[bow-1.25,deck+1.15,s*2.05],.1)
 }
 for(let i=0;i<9;i++)k.box(i%2?dark:yellow,bow-.09,deck+.02,-1.6+i*.4,.16,.03,.4)
 // Lights, cameras and position receivers go on a mast behind the gantry's last stop.
 const mast=[-bow+.42,w-.42];k.rod(silver,[mast[0],deck,mast[1]],[mast[0],deck+6.4,mast[1]],.08);k.box(white,mast[0],deck+5.9,mast[1],.2,.12,1.3);k.tube(white,mast[0],deck+6.55,mast[1],.24,.3);k.tube(0x26e0c4,mast[0],deck+6.76,mast[1],.08,.14);k.box(0xff4a3a,mast[0],deck+5.5,mast[1]+.3,.14,.16,.14);k.box(0x35e07a,mast[0],deck+5.5,mast[1]-.3,.14,.16,.14)
 // Each stand holds one block still on the way out.
 const nests=Array.from({length:hull.nests},(_,i)=>hull.nest(i))
 for(const x of nests)for(let i=0;i<6;i++){
  const a=i*PI/3+PI/6,r=blockSizes.start/2+.12;k.box(orange,x+cos(a)*r,deck+.12,sin(a)*r,.34,.24,.3,[0,-a,0]);k.rod(orange,[x+cos(a)*(r+.05),deck+.1,sin(a)*(r+.05)],[x+cos(a)*(r-.02),deck+.95,sin(a)*(r-.02)],.06)
 }
 k.finish()
 if(typeof document!=='undefined'){
  const c=document.createElement('canvas');c.width=1024;c.height=128;const g=c.getContext('2d');g.font='bold 74px Arial';g.fillStyle='#ffffff';g.textAlign='center';g.fillText('SANDWORM · REEF BARGE',512,90)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  for(const s of [-1,1]){const m=new T.Mesh(new T.PlaneGeometry(6.2,.72),new T.MeshBasicMaterial({map,transparent:true}));m.position.set(-2,deck*.3,s*(w+.012));if(s<0)m.rotation.y=PI;group.add(m)}
 }
 // --- Bow flap ------------------------------------------------------------------------
 const flap=new T.Group(),f=kit(T,flap,metal),wide=nose-.2;flap.name='Bow flap';flap.position.set(bow+.02,deck-.02,0);group.add(flap)
 f.box(0x51656d,reach/2,-.06,0,reach,.12,wide);f.box(dark,reach/2,-.17,0,reach-.4,.12,wide-.5);for(const s of [-1,1]){f.box(yellow,reach/2,.08,s*(wide/2-.06),reach,.2,.1);f.box(0xa6a49c,reach/2,.01,s*.7,reach,.02,.52)}
 for(let i=1;i<11;i++)f.box(0x8a979a,i*reach/11,.024,0,.05,.03,wide-.3);f.tube(dark,0,-.05,0,.13,wide,[PI/2,0,0]);f.tube(0x15191c,reach,-.08,0,.1,wide,[PI/2,0,0]);f.finish()
 const rams=[-1,1].map(s=>[s,strut(T,group,.055,silver)])
 // --- The gantry rolls on the deck edges, so a block only moves along the middle ------
 const gantry=new T.Group(),g=kit(T,gantry,metal),high=hull.gantry;gantry.name='Deck gantry';gantry.position.y=deck+.12;group.add(gantry)
 for(const s of [-1,1]){const z=s*rail;for(const x of [-.85,.85]){g.rod(yellow,[x,.2,z],[x*.55,high,z],.12);g.tube(dark,x,.16,z,.17,.16,[PI/2,0,0])}g.box(yellow,0,.4,z,2.1,.2,.2);g.box(steel,0,2.6,z,1.35,.14,.14)}
 for(const x of [-.42,.42])g.box(yellow,x,high+.1,0,.22,.42,b-.5);g.box(teal,0,high+.45,0,1.2,.5,1.2);g.finish()
 const frame=liftingFrame(T,metal);gantry.add(frame.group)
 const ropes=[-.4,.4].map(x=>[x,strut(T,gantry,.03,silver)])
 let block=reefBlock()
 // `along` is metres from the middle of the barge, `lift` is how high a held block's
 // foot is above the deck, and `down` is 1 when the flap is on the ramp.
 function set({along=hull.pick,lift=foot.wait,grip=0,down=0,angle=0}={}){
  gantry.position.x=along;const y=lift+block.ring-.12;frame.group.position.y=y;frame.set(grip);for(const [x,r] of ropes)r.set([x,high-.1,0],[x,Math.min(high-.15,y+frame.top),0])
  const tilt=mix(1.36,-angle,ease(down));flap.rotation.z=tilt;for(const [s,r] of rams)r.set([bow-1.25,deck+1.08,s*2.05],[bow+2.1*cos(tilt),deck+2.1*sin(tilt)+.05,s*(wide/2+.02)])
 }
 group.traverse(o=>{if(o.isMesh&&!o.material.transparent)o.castShadow=o.receiveShadow=true});set()
 return {group,deck,draft,nests,gantry,frame,flap,set,high,cleats:[-8.6,7.6].flatMap(x=>[-1,1].map(s=>[x,deck+.3,s*(w-.1)])),
  outline:[[-bow,-w],[bow-chamfer,-w],[bow-.8,-half(bow-.8)],[bow-.8,half(bow-.8)],[bow-chamfer,w],[-bow,w]],
  resize(size){block=reefBlock(size);frame.resize(size)}}
}
