// A small reef loading terminal at the Amity boat ramp. This file is the plan
// and the sums. reef-terminal-3d.js draws it. Metres from Luke's pin: x east,
// z south, y above mean sea level. Nothing here has been engineered.
import {reefCast} from './reef-cast.js'
import {coastSites,arrival,groundHeight,isLand,nearestOn,shoreLine} from './coast-sites.js'
import {clearRadius,bedLevel,roadDown} from './amity-size.js'

const {PI,cos,sin,acos,hypot,atan2,max,min,sqrt,ceil,abs}=Math
export const clamp=(x,a=0,b=1)=>max(a,min(b,x))
export const ease=x=>{const t=clamp(x);return t*t*(3-2*t)}
export const mix=(a,b,t)=>a+(b-a)*t
const density=2.4
export {clearRadius,bedLevel}

// --- One reef block, whole ----------------------------------------------------
// Each frame is cast in one piece and rides standing up through the 4.5 m
// tunnel. Sizes are across the base. The shape is the Mallon frame, scaled.
const [[lowY,lowR],[topY,topR]]=reefCast.rings,{tube,ribs,ribRadius}=reefCast
const ribLength=hypot(...ribs[0][1].map((v,i)=>v-ribs[0][0][i]))
const fullTonnes=density*(2*PI*PI*(lowR*(lowR*tube)**2+topR*(topR*tube)**2)+6*PI*ribRadius**2*ribLength)
export const blockSizes={min:2,max:3.4,step:.1,start:3.2}
export function reefBlock(size=blockSizes.start){
 const k=size/reefCast.diameter
 return {size,k,tonnes:fullTonnes*k**3,height:(topY+topR*tube-lowY+lowR*tube)*k,lowest:(lowY-lowR*tube)*k,top:(topY+topR*tube)*k}
}
// Air left around a frame standing on the carrier's cradle inside the tunnel.
export const cradle=.1
export function airAround(size){
 const {k}=reefBlock(size),floor=bedLevel+cradle,ring=(R,y)=>hypot(R*k,floor+(y-lowY+lowR*tube)*k)+R*tube*k
 return clearRadius-max(ring(lowR,lowY),ring(topR,topY))
}

// --- The site ------------------------------------------------------------------
const shaft={x:-6,z:8,inner:3.1,outer:3.35},level=-14,road=level-roadDown
export const crane={x:-20,z:10,height:3.1,main:7.6,inner:6.6,outer:20.6}
// A narrow barge fits between the ramp's guide piles. Blocks stand in one row
// down the middle, so lifting them never tips it.
export const barge={length:26,beam:7,depth:1.8,slot:4.6,opening:4.5,pitch:4.2,nests:4}
barge.nest=i=>-barge.length/2+barge.slot+2.75+i*barge.pitch
// `turn` is where the bow points. s runs from the stern to the bow.
export const berths={
 point:{name:'Off the point',x:-41.5,z:2,turn:PI/2,path:[[-41.5,2],[-53,-1],[-74,-16],[-98,-34],[-116,-42]],turns:[PI/2,PI/2,1.9,2.3,2.5]},
 ramp:{name:'At the ramp',x:-19.8,z:27,turn:-.16,path:[[-19.8,27],[-45,31.2],[-66,22],[-94,-14],[-116,-42]],turns:[-.16,-.16,.5,1.6,2.5]}
}
export const lanePiles=[[[-20.8,23],[-17.7,22.5],[-14.7,22],[-11.7,21.5],[-8.7,21],[-5.8,20.3]],[[-19,31.5],[-16,31],[-13.2,30.7],[-10.2,30],[-7.3,29.7],[-4.4,29.2]]]
// A barrier closes the end of the point while the crane works. Both ends meet
// the water, so nobody can walk under a load. It goes when the crane parks.
export const barrier=[[-30.4,-1.4],[-21,-.6],[-12,-.8],[-7,-3.4],[-1.2,-2.4],[1.6,5],[2.2,13.4],[-7.9,17.2],[-14,16.7],[-22,17.9],[-27,18.2]]
export const closedArea=[...barrier,[-46,18.2],[-46,-1.4]]
export const onBarge=(at,s,across=0)=>[at.x+cos(at.turn)*s-sin(at.turn)*across,at.z+sin(at.turn)*s+cos(at.turn)*across]
export const bargeRing=at=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>onBarge(at,a*barge.length/2,b*barge.beam/2))

export function terminalPlan(yard='claytons',size=blockSizes.start){
 const site=coastSites.reef,tunnel=arrival('reef',yard,[shaft.x,shaft.z])
 let ground=0,n=0
 for(let a=0;a<8;a++)for(const r of [1.5,4]){ground+=groundHeight('reef',shaft.x+cos(a*PI/4)*r,shaft.z+sin(a*PI/4)*r);n++}
 ground/=n
 const top=ground+.5
 const reach=Object.fromEntries(Object.entries(berths).map(([k,b])=>[k,max(...Array.from({length:barge.nests},(_,i)=>{const [x,z]=onBarge(b,barge.nest(i));return hypot(x-crane.x,z-crane.z)}))]))
 // Loaded barge: hull, gantry, batteries and thrusters, then four blocks.
 const light=barge.length*barge.beam*barge.depth*.14+19,tonnes=light+barge.nests*reefBlock(size).tonnes
 const water=(barge.length*barge.beam-barge.slot*barge.opening)*.92*1.025
 return {site,yard,shaft,crane,barge,berths,tunnel,level,road,ground,top,travel:top-road,reach,block:reefBlock(size),
  draft:tonnes/water,emptyDraft:light/water,tonnes,
  shorewards:nearestOn(shoreLine('reef'),shaft.x,shaft.z).d,fromPin:hypot(shaft.x,shaft.z)}
}

// --- Crane ---------------------------------------------------------------------
// Two arms and a telescope. Given a hook point, work out every joint.
export const craneLimit=crane.main*cos(.64)+crane.outer
export function cranePose(x,y,z,base){
 const dx=x-crane.x,dz=z-crane.z,out=hypot(dx,dz),up=y-(base+crane.height)
 let lean=mix(1.08,.64,clamp((out-10)/15))
 // Close in, the telescope is shut and the first arm stands up to fold the hook back.
 if(hypot(out-crane.main*cos(lean),up-crane.main*sin(lean))<crane.inner){
  const d=hypot(out,up);lean=atan2(up,out)+acos(clamp((crane.main**2+d*d-crane.inner**2)/(2*crane.main*d),-1,1))
 }
 const ex=crane.main*cos(lean),ey=crane.main*sin(lean)
 return {slew:atan2(dz,dx),out,lean,arm:atan2(up-ey,out-ex),extend:clamp(hypot(out-ex,up-ey),crane.inner,crane.outer)}
}
// One trip of the hook between two points on the ground. It pulls in, turns
// close to the crane, then reaches out, so a load stays behind the barrier.
export const tuck=7.5
export function hookTrip(a,b,way,s){
 const polar=([x,z])=>[atan2(z-crane.z,x-crane.x),hypot(x-crane.x,z-crane.z)],[ta,ra]=polar(a),[tb,rb]=polar(b)
 let turn=(tb-ta)%(2*PI);if(way<0&&turn>0)turn-=2*PI;if(way>0&&turn<0)turn+=2*PI
 const h=ease(clamp((s-.14)/.72)),r=mix(mix(ra,min(ra,rb,tuck),ease(clamp(s/.36))),rb,ease(clamp((s-.62)/.38))),angle=ta+turn*h
 return {x:crane.x+cos(angle)*r,z:crane.z+sin(angle)*r,h,r}
}
export const parked={slew:PI*.97,lean:1.5,arm:-1.42,extend:crane.inner}

// --- The replay ------------------------------------------------------------------
export const seconds=88
export const steps=[
 ['Arrive','An electric carrier brings a whole reef block along the 4.5 m tunnel, about 17 m below the gravel.',0,.07],
 ['Lift','The lid opens. The carrier drives onto the lift and rides up with the block.',.07,.15],
 ['Load','The crane finds the block by camera, lifts it in one piece and stands it on the barge. The lift goes back for the next one. Nobody stands under a load.',.15,.74],
 ['Leave','The lid shuts, the crane folds down and the barge pulls out. The point goes back to everyone.',.74,.87],
 ['Place','At a surveyed and approved reef site, the barge lowers each block through a slot in its deck.',.87,1]
]
// Loading, in beats. The first block goes slowly enough to follow, then the
// replay speeds up. The lift fetches the next one while the crane returns.
const over=[3.6,2.4,1.9,1.6],away=[2,1.6,1.4,.9]
const plan=[];{
 let at=0
 for(let n=0;n<barge.nests;n++){
  plan.push({what:'carry',n,from:at,to:at+over[n]});at+=over[n]
  plan.push({what:n<barge.nests-1?'swap':'back',n,from:at,to:at+away[n]});at+=away[n]
 }
 plan.total=at
}
export const schedule=plan
// What everything is doing at one moment. t runs from 0 to 1. `load` is the
// block on the carrier, `done` is how many stand on the barge.
export function terminalPose(t){
 const step=max(0,steps.findIndex(s=>t<s[3]||s[3]===1)),part=i=>clamp((t-steps[i][2])/(steps[i][3]-steps[i][2]))
 const state={step,arrive:part(0),lid:0,lift:0,load:0,done:0,carry:null,back:null,crane:0,sail:0,lower:0,swap:null}
 const up=part(1)
 state.lid=ease(clamp(up/.35));state.lift=ease(clamp((up-.3)/.7));state.crane=ease(clamp((up-.4)/.6))
 if(t>=steps[2][2]){
  const beat=part(2)*plan.total,now=plan.find(e=>beat<e.to)||plan.at(-1),u=clamp((beat-now.from)/(now.to-now.from))
  state.load=now.n;state.done=plan.filter(e=>e.what==='carry'&&beat>=e.to).length
  if(now.what==='carry')state.carry={...now,u}
  else{
   state.back={...now,u}
   if(now.what==='swap'){state.swap=u;state.lift=u<.5?1-ease(u*2):ease(u*2-1);state.load=u<.5?null:now.n+1}
   else state.load=null
  }
 }
 if(t>=steps[3][2]){
  const p=part(3)
  Object.assign(state,{carry:null,back:null,swap:null,load:null,done:barge.nests,lift:1-ease(p/.35),lid:1-ease((p-.3)/.25),crane:1-ease(p/.4),sail:ease((p-.25)/.75)})
 }
 if(t>=steps[4][2])state.lower=part(4)
 return state
}
