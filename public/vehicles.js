// Everyday vehicles for any yard: concrete truck, wheel loader, bus and a few
// parked ones. Metres. The front points along +x, the wheels stand on y = 0 and
// the left side is -z. Each returns {group, ...}, with set() where parts move.
import {kit} from './box-kit.js'

const {PI,cos,sin,max,min}=Math
const dark=0x1a2328,rubber=0x15191b,glass=0x22333d,steel=0x59656b,grey=0x9aa3a5,lamp=0xffe9b0,red=0xb93a32
const metal=T=>new T.MeshStandardMaterial({roughness:.55,metalness:.12})
// A pair of wheels on one axle. `twin` doubles them up at the back.
function axle(k,x,r,half,wide,twin){
 for(const s of [-1,1]){
  k.tube(rubber,x,r,s*(half-wide/2),r,wide,[PI/2,0,0]);k.tube(grey,x,r,s*(half+.01),r*.5,.05,[PI/2,0,0])
  if(twin)k.tube(rubber,x,r,s*(half-wide*1.7),r,wide,[PI/2,0,0])
 }
}
// A barrel that turns on a sloping axis, with a painted spiral so you can see it go.
export function agitator(T,{colour=0xf1f1ec,drum=0xf4f4f0}={}){
 const group=new T.Group(),k=kit(T,group,metal(T));group.name='Concrete truck'
 k.box(dark,-.2,.98,0,8.2,.24,.9);for(const x of [3.05,1.75])axle(k,x,.52,1.22,.32);for(const x of [-2.15,-3.45])axle(k,x,.52,1.22,.3,true)
 // Cab over the front axles.
 k.box(colour,3.2,1.62,0,1.95,.9,2.4);k.box(colour,3.05,2.5,0,1.65,.95,2.3);k.box(colour,2.98,3.02,0,1.5,.1,2.2)
 k.box(glass,3.93,2.45,0,.1,.78,2.06,[0,0,.12]);for(const s of [-1,1]){k.box(glass,3.25,2.42,s*1.16,.95,.66,.04);k.box(dark,3.98,2.35,s*1.36,.12,.55,.22)}
 k.box(dark,4.2,.72,0,.18,.42,2.4);for(const s of [-1,1]){k.box(lamp,4.3,.95,s*.92,.06,.2,.36);k.box(red,-4.3,1.05,s*.95,.05,.16,.3)}
 k.box(steel,1.75,1.95,0,.5,1.5,2.1);k.tube(0xdfe4e4,1.32,2.3,0,.42,1.9,[PI/2,0,0])
 // Frame, feed funnel, chute and steps at the back.
 for(const s of [-1,1]){k.box(steel,.7,1.65,s*.62,.16,1.1,.12);k.box(steel,-3.35,2,s*.78,.16,1.9,.12);k.box(dark,-2.8,1.18,s*1.05,3.1,.06,.42)}
 k.box(steel,-3.35,2.95,0,.16,.12,1.7);k.box(grey,-3.98,3.42,0,.9,.5,1.1,[0,0,-.25]);k.box(grey,-4.35,2.35,0,.5,.95,.7,[0,0,.3]);k.box(grey,-4.75,1.62,.1,1.15,.12,.5,[0,0,.42]);k.box(steel,-3.7,1.9,1.12,.08,2.1,.4)
 k.finish()
 const barrel=new T.Group(),turn=new T.Group();barrel.position.set(-1.35,2.42,0);barrel.rotation.z=-.2;barrel.add(turn);group.add(barrel)
 const shape=[[2.35,.0],[2.35,.62],[1.75,1.02],[.75,1.2],[-.35,1.2],[-1.35,.98],[-2.45,.58],[-2.6,.62],[-2.6,.46]].map(([y,r])=>new T.Vector2(r,y))
 const skin=new T.Mesh(new T.LatheGeometry(shape,26),new T.MeshStandardMaterial({color:drum,roughness:.5,side:T.DoubleSide}));skin.rotation.z=-PI/2;skin.castShadow=skin.receiveShadow=true;turn.add(skin)
 const band=kit(T,turn,metal(T)),wide=x=>x>1.75?1.02-(x-1.75)*.67:x>.75?1.2-(x-.75)*.18:x>-.35?1.2:x>-1.35?1.2+(x+.35)*.22:.98+(x+1.35)*.36
 for(let i=0;i<54;i++){const u=i/53,x=2+(-4.2)*u,a=u*2.4*2*PI,r=wide(x)+.012;band.box(0x4b8f8a,x,cos(a)*r,sin(a)*r,.13,.05,.34,[a,0,0])}
 band.finish()
 return {group,long:8.6,set({spin=0}={}){turn.rotation.x=spin}}
}
// Wheel loader. lift: 0 bucket on the ground, 1 up high. tip: 0 level, 1 emptied.
export function wheelLoader(T,{colour=0xe3a92f}={}){
 const group=new T.Group(),k=kit(T,group,metal(T));group.name='Wheel loader'
 for(const x of [1.45,-1.5])axle(k,x,.78,1.28,.58)
 k.box(colour,-1.75,1.55,0,2.5,1.05,1.5);k.box(colour,-2.95,1.35,0,.35,1.2,1.7);k.box(dark,-1.7,2.12,0,1.9,.12,1.1);k.tube(dark,-1.2,2.5,.45,.08,.8)
 k.box(dark,.1,1.15,0,1.1,.5,.9);k.box(colour,1.3,1.35,0,1,.75,1);k.box(colour,-.15,1.7,0,1.5,.5,1.5)
 k.box(glass,-.1,2.45,0,1.35,1.05,1.36);for(const x of [-.72,.52])for(const s of [-.66,.66])k.box(dark,x,2.45,s,.1,1.1,.1);k.box(colour,-.1,3.05,0,1.6,.12,1.56)
 for(const s of [-1,1])k.box(lamp,.6,3.18,s*.5,.12,.14,.2);k.finish()
 const arm=new T.Group(),bucket=new T.Group();arm.position.set(1.15,1.75,0);bucket.position.set(2.2,0,0);group.add(arm);arm.add(bucket)
 const a=kit(T,arm,metal(T));for(const s of [-.5,.5])a.box(colour,1.1,0,s,2.3,.26,.14);a.box(colour,1.2,.02,0,.2,.2,1.1);a.rod(grey,[.1,.35,0],[1.9,.45,0],.07);a.finish()
 const b=kit(T,bucket,metal(T));b.box(0x6f6a5c,.1,.3,0,.1,1.1,2.7);b.box(0x6f6a5c,.62,-.24,0,1.15,.1,2.7);b.box(0x6f6a5c,.42,.82,0,.7,.08,2.7,[0,0,.35]);for(const s of [-1.35,1.35])b.box(0x6f6a5c,.5,.28,s,1,1.05,.07);b.finish()
 const load=new T.Mesh(new T.SphereGeometry(1,14,8,0,2*PI,0,PI/2),new T.MeshStandardMaterial({color:0xd9b779,roughness:1}));load.scale.set(.55,.62,1.25);load.position.set(.62,-.15,0);load.castShadow=true;bucket.add(load)
 const world={group,long:7.4,set({lift=0,tip=0,full=false}={}){arm.rotation.z=-.62+lift*1.2;bucket.rotation.z=.62-lift*1.2+.1*lift-tip*1.15;load.visible=full&&tip<.6}}
 world.set();return world
}
export function bus(T,{long=12.5,colour=0xf4f6f5,trim=0x1f7f86,old=false}={}){
 const group=new T.Group(),k=kit(T,group,metal(T)),h=long/2,paint=old?0xd8d9d2:colour;group.name=old?'Old bus body':'Bus'
 k.box(paint,0,1.02,0,long,1.05,2.48);k.box(paint,0,2.78,0,long,.42,2.48);k.box(paint,0,3.02,0,long-.3,.1,2.3)
 k.box(old?0x4a5557:glass,-.05,2.06,0,long-.16,1.06,2.42)
 for(let i=1;i<7;i++)for(const s of [-1,1])k.box(paint,-h+i*long/7,2.06,s*1.225,.1,1.06,.03)
 if(old){for(const [x,w] of [[-h*.55,1.3],[h*.1,.9],[h*.6,1.5]])k.box(0x8c4f34,x,3.09,.3,w,.04,1.1);k.box(0x6f746f,0,.3,0,long*.94,.5,1.9);k.finish();return {group,long}}
 k.box(glass,h+.005,1.95,0,.06,1.55,2.3);k.box(dark,h+.02,2.95,0,.06,.3,1.9);k.box(0xffc24a,h+.05,2.95,0,.02,.2,1.5);k.box(glass,-h-.005,2.1,0,.05,.8,1.9)
 k.box(trim,0,.78,0,long+.02,.16,2.51);k.box(dark,h+.03,.62,0,.08,.3,2.4)
 for(const s of [-1,1]){k.box(lamp,h+.08,.95,s*.95,.04,.2,.36);k.box(red,-h-.03,1.1,s*1.02,.04,.42,.16);k.box(dark,h+.18,2.2,s*1.36,.16,.5,.16);k.rod(dark,[h-.05,2.7,s*1.2],[h+.18,2.5,s*1.36],.03)}
 // Doors on the left, where passengers get on in Australia.
 for(const x of [h-1.05,.6]){k.box(glass,x,1.42,-1.245,1.15,2.1,.03);k.box(paint,x,1.42,-1.262,.06,2.1,.02)}
 axle(k,h-2.75,.48,1.25,.3);axle(k,-h+3.3,.48,1.25,.28,true);k.box(dark,h-2.75,.62,0,1.3,.55,2.44);k.box(dark,-h+3.3,.62,0,1.35,.55,2.44)
 k.box(0xdfe5e5,-1,3.2,0,2.6,.26,1.7);k.box(0x8b9698,-1,3.34,0,2.2,.03,1.3);k.finish()
 return {group,long}
}
export function parkedThing(T,kind,colour){
 const group=new T.Group(),k=kit(T,group,metal(T));group.name=kind
 if(kind==='ute'){
  k.box(colour,0,.82,0,5,.5,1.8);k.box(colour,.35,1.28,0,2.1,.5,1.66);k.box(glass,.35,1.36,0,2.16,.36,1.6);k.box(colour,.3,1.62,0,1.7,.08,1.5);k.box(0x3a4247,-1.65,1.12,0,1.5,.1,1.5);axle(k,1.6,.36,.9,.24);axle(k,-1.55,.36,.9,.24);k.box(lamp,2.51,.85,0,.03,.14,1.5)
 }else if(kind==='caravan'){
  k.box(colour,0,1.62,0,5.4,2.1,2.4);k.box(0xdfe2df,0,2.7,0,5.2,.12,2.3);for(const s of [-1,1])for(const x of [-1.5,1.4])k.box(glass,x,1.85,s*1.21,1.2,.6,.03);k.box(0x33807f,0,1.05,0,5.42,.1,2.42);axle(k,-.3,.36,1.15,.24);k.box(dark,3.2,.5,0,1.2,.1,.1)
 }else if(kind==='backhoe'){
  axle(k,1.35,.45,1.05,.34);axle(k,-1.1,.72,1.1,.5);k.box(colour,.9,1.25,0,2.2,.7,1);k.box(glass,-.75,2.1,0,1.4,1.2,1.35);k.box(colour,-.75,2.75,0,1.7,.1,1.5);k.box(0x6f6a5c,2.75,.55,0,.8,.7,2.1);for(const s of [-.7,.7])k.rod(colour,[.8,1.5,s],[2.6,.7,s],.09)
  k.rod(colour,[-1.7,1,0],[-2.6,2.7,0],.14);k.rod(colour,[-2.6,2.7,0],[-3.4,1.2,0],.12);k.box(0x6f6a5c,-3.45,.9,0,.5,.5,.6)
 }
 k.finish();return {group,long:5}
}
// Follow a path by distance. `points` are [x,z]. Heading is the way the front points.
export function drivePath(T,points,{reverse=false}={}){
 const line=new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,0,z)),false,'centripetal'),long=line.getLength(),n=max(40,Math.ceil(long*1.5)),spots=line.getSpacedPoints(n)
 const at=s=>{const u=min(1,max(0,s/long))*n,i=min(n-1,Math.floor(u)),f=u-i,a=spots[i],b=spots[i+1];return [a.x+(b.x-a.x)*f,a.z+(b.z-a.z)*f]}
 return {long,at(s){
  const [x,z]=at(s),[ax,az]=at(max(0,s-2)),[bx,bz]=at(min(long,s+2)),turn=Math.atan2(bz-az,bx-ax)
  return {x,z,turn:reverse?turn+PI:turn}
 }}
}
