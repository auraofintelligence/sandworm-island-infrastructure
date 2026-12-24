// A small reef loading terminal on the old boat ramp at Amity. This file is the
// plan and the sums. reef-terminal-3d.js draws it. The place itself is in
// ramp-site.js. Along the old ramp, r is metres from the lift towards the sea and o
// is metres to one side, north positive. y is above mean sea level.
// Nothing here has been engineered.
import {reefCast} from './reef-cast.js'
import {arrival,groundHeight} from './coast-sites.js'
import {clearRadius,bedLevel,roadDown} from './amity-size.js'
import {oldRamp,liftSpot,survey,besideRamp,lanePiles} from './ramp-site.js'

const {PI,cos,sin,tan,asin,atan,hypot,max,min,sqrt,abs}=Math
export const clamp=(x,a=0,b=1)=>max(a,min(b,x))
export const ease=x=>{const t=clamp(x);return t*t*(3-2*t)}
export const mix=(a,b,t)=>a+(b-a)*t
const density=2.4
export {clearRadius,bedLevel,oldRamp}

// --- One reef block, whole ----------------------------------------------------
// Each frame is cast in one piece and rides standing up through the 4.5 m
// tunnel. Sizes are across the base. The shape is the Mallon frame, scaled.
const [[lowY,lowR],[topY,topR]]=reefCast.rings,{tube,ribs,ribRadius}=reefCast
const ribLength=hypot(...ribs[0][1].map((v,i)=>v-ribs[0][0][i]))
const fullTonnes=density*(2*PI*PI*(lowR*(lowR*tube)**2+topR*(topR*tube)**2)+6*PI*ribRadius**2*ribLength)
export const blockSizes={min:2,max:3.4,step:.1,start:3.2}
export function reefBlock(size=blockSizes.start){
 const k=size/reefCast.diameter
 return {size,k,tonnes:fullTonnes*k**3,height:(topY+topR*tube-lowY+lowR*tube)*k,lowest:(lowY-lowR*tube)*k,top:(topY+topR*tube)*k,
  // From a block's foot to the underside of its top ring, where the claws hold it.
  ring:(topY-topR*tube-lowY+lowR*tube)*k}
}
// Air left around a frame standing on the carrier's cradle inside the tunnel.
export const cradle=.1
export function airAround(size){
 const {k}=reefBlock(size),floor=bedLevel+cradle,ring=(R,y)=>hypot(R*k,floor+(y-lowY+lowR*tube)*k)+R*tube*k
 return clearRadius-max(ring(lowR,lowY),ring(topR,topY))
}

// --- The site ------------------------------------------------------------------
const shaft={...liftSpot,inner:3.1,outer:3.35},level=-14,road=level-roadDown
// New concrete over the old ramp: same spot, same slope. It starts at the lift's
// rim and runs down past the lowest tide.
export const lidHalf=shaft.outer+.42
export const landing={width:5,kerb:.3,start:lidHalf,end:31,fall:1/8.6}
// A narrow electric barge that lands bow first. Its own gantry runs along the deck
// edges, so the shore needs no crane. s runs from the stern (-13) to the bow (13).
// `ahead` is how far the bow stops past the water's edge, `pick` is where the
// carrier parks, `rake` is where the bottom starts to rise towards the bow.
export const barge={length:26,beam:7,depth:1.8,slot:4.6,opening:4.5,pitch:3.85,nests:4,rake:4.2,chamfer:1.5,nose:3.6,flap:5.5,ahead:2.6,pick:9.6,gantry:5.3}
barge.nest=i=>-barge.length/2+barge.slot+1.8+i*barge.pitch
barge.well=-barge.length/2+barge.slot/2
// Two pairs of posts hold the barge. They sit inside its length from the lowest
// tide to an ordinary high one, so it can slide up and down with the water.
export const posts={at:[33.9,42.2],side:4.12,radius:.28,top:3.4}
// Light posts and rails rise out of the ground while the terminal works, so nobody
// walks in front of a carrier. The public ramp is well outside.
export const barrier=[[17,5],[-5.6,5],[-5.6,-5],[18,-5]].map(q=>oldRamp.at(...q))
export const closedArea=[...barrier,...[[70,-5.4],[70,5.4]].map(q=>oldRamp.at(...q))]
// A floating pontoon beside the public ramp, in that ramp's own metres.
export const pontoon={from:31.2,to:49.2,offset:-5.7,width:2.2,piles:[32.6,38,43.4,48],gangway:[23.4,-4.75]}
// Rocks a barge would touch. They move to the heap beside them.
export const clearLane=4.05
export const inTheWay=besideRamp.filter(q=>q.r>16&&q.r<36&&abs(q.o)<clearLane+q.size/2)
export const onBarge=(at,s,across=0)=>[at.x+cos(at.turn)*s-sin(at.turn)*across,at.z+sin(at.turn)*s+cos(at.turn)*across]
export const bargeRing=at=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>onBarge(at,a*barge.length/2,b*barge.beam/2))
// Where the barge goes after loading. This reef site is only an example.
export const reefSite={x:-116,z:-42,turn:2.5}

export function terminalPlan(yard='claytons',size=blockSizes.start){
 const tunnel=arrival('reef',yard,[shaft.x,shaft.z])
 let ground=0,n=0
 for(let a=0;a<8;a++)for(const r of [1.5,4]){ground+=groundHeight('reef',shaft.x+cos(a*PI/4)*r,shaft.z+sin(a*PI/4)*r);n++}
 ground/=n
 const top=ground+.5,slab=r=>top-max(0,r-landing.start)*landing.fall,edge=tide=>landing.start+(top-tide)/landing.fall
 // Loaded barge: hull, gantry, batteries and thrusters, then four blocks.
 const light=barge.length*barge.beam*barge.depth*.14+19,tonnes=light+barge.nests*reefBlock(size).tonnes
 const water=(barge.length*barge.beam-barge.slot*barge.opening)*.92*1.025
 // Turn from the tunnel's heading to the old ramp's, the short way round.
 const turn=((oldRamp.turn-tunnel.angle)%PI+1.5*PI)%PI-.5*PI
 // The closest seawater at mean sea level, read off the survey.
 let sea=99;for(let a=0;a<72;a++)for(let r=4;r<sea;r+=.25)if(survey(shaft.x+cos(a*PI/36)*r,shaft.z+sin(a*PI/36)*r)<0){sea=r;break}
 const moored=tide=>edge(tide)+barge.ahead+barge.length/2,side={...Object.fromEntries(oldRamp.at(moored(.76)).map((v,i)=>[i?'z':'x',v])),turn:oldRamp.turn+PI}
 // From the barge's nearest corner to the posts beside the public ramp.
 const apart=min(...bargeRing(side).flatMap(([x,z])=>lanePiles[0].map(q=>hypot(q[0]-x,q[1]-z))))
 return {yard,shaft,barge,tunnel,level,road,ground,top,slab,edge,turn,travel:top-road,block:reefBlock(size),
  draft:tonnes/water,emptyDraft:light/water,tonnes,shorewards:sea,fromPin:hypot(shaft.x,shaft.z),
  // The middle of the barge when it is moored at one tide, in metres from the lift.
  moored,apart,concrete:landing.width*(landing.end-landing.start)}
}
// The flap hinges at the bow and rests on the slab. Its angle below level, for a
// hinge r metres out and y metres up.
export function flapAngle(plan,r,y){
 const lift=y-(plan.top-(r-landing.start)*landing.fall)
 return asin(clamp(lift/(barge.flap*sqrt(1+landing.fall**2)),-1,1))-atan(landing.fall)
}
// Height of the road r metres from the lift: its deck, the slab, the flap, then the
// barge. `bow` is {r,y,angle}, or nothing when no barge is there.
export function roadHeight(plan,r,bow){
 if(bow&&r>=bow.r)return bow.y
 if(bow&&r>bow.r-barge.flap*cos(bow.angle))return bow.y-(bow.r-r)*tan(bow.angle)
 return plan.slab(r)
}

// --- The replay ------------------------------------------------------------------
export const seconds=100
export const steps=[
 ['Land','The barge noses up to the old ramp, well clear of the public one. Two pairs of posts hold it, and it slides up and down the slope with the tide.',0,.1],
 ['Lift','An electric carrier brings a whole reef block along the 4.5 m tunnel. The lift brings it up and turns it to face the old ramp.',.1,.22],
 ['Load','The carrier drives down the ramp and over the bow flap. The barge’s own gantry lifts the block off and stands it in place. Four trips fill the barge.',.22,.76],
 ['Leave','The lift goes down, the lid shuts and the barge backs out. The point goes back to everyone.',.76,.88],
 ['Place','At a surveyed and approved reef site, the gantry lowers each block through a slot in the deck.',.88,1]
]
// Loading, in beats. The first block goes slowly enough to follow, then the
// replay speeds up. The farthest stand fills first, so no block passes over another.
const beats={down:[3.4,2.4,1.9,1.6],take:[2,1.5,1.2,1],stow:[3.4,2.6,2.2,2],next:[4.2,3.2,2.8]}
const plan=[];{
 let at=0
 for(let n=0;n<barge.nests;n++)for(const what of ['down','take','stow','next']){const long=beats[what][n];if(long){plan.push({what,n,from:at,to:at+long});at+=long}}
 plan.total=at
}
export const schedule=plan
// Heights of a block's foot above the barge's deck: on the carrier, on the move, on
// its stand, and where the empty claws wait.
export const foot={carrier:roadDown+bedLevel+cradle,carry:1.25,stand:.24,wait:1.95}
// What everything is doing at one moment. t runs from 0 to 1. `load` is the block on
// the carrier, `held` hangs from the gantry and `done` is how many stand on deck.
export function terminalPose(t){
 const step=max(0,steps.findIndex(s=>t<s[3]||s[3]===1)),u=clamp((t-steps[step][2])/(steps[step][3]-steps[step][2])),go=(a,b)=>ease((u-a)/(b-a))
 const s={step,u,tide:mix(-.15,.3,ease(t/steps[2][3])),sail:0,flap:1,fence:1,lid:1,lift:1,turn:1,gone:0,drive:0,load:null,held:null,grip:0,along:barge.pick,foot:foot.wait,done:0,lower:0}
 if(step===0)Object.assign(s,{sail:.42*(1-go(0,.72)),flap:go(.7,.95),fence:go(.72,1),lid:0,lift:0,turn:0,gone:1,load:0})
 if(step===1)Object.assign(s,{lid:go(0,.28),gone:1-go(0,.3),lift:go(.3,.8),turn:go(.82,1),load:0})
 if(step===2){
  const beat=u*plan.total,now=plan.find(e=>beat<e.to)||plan.at(-1),{what,n}=now,v=clamp((beat-now.from)/(now.to-now.from)),at=(a,b)=>ease((v-a)/(b-a))
  s.beat={...now,v};s.done=n
  if(what==='down')Object.assign(s,{drive:at(0,1),load:n})
  if(what==='take')Object.assign(s,{drive:1,foot:v<.55?mix(foot.wait,foot.carrier,at(0,.38)):mix(foot.carrier,foot.carry,at(.62,1)),grip:at(.4,.55),[v<.55?'load':'held']:n})
  if(what==='stow'){
   Object.assign(s,{drive:1-at(0,.78),along:mix(barge.pick,barge.nest(n),at(0,.52)),foot:v<.82?mix(foot.carry,foot.stand,at(.5,.74)):mix(foot.stand,foot.wait,at(.86,1)),grip:1-at(.76,.84)})
   if(v<.78)s.held=n;else s.done=n+1
  }
  if(what==='next')Object.assign(s,{done:n+1,along:mix(barge.nest(n),barge.pick,at(0,.5)),turn:v<.5?1-at(0,.1):at(.9,1),lift:v<.5?1-at(.1,.3):at(.7,.9),gone:v<.5?at(.3,.5):1-at(.5,.7),load:v<.5?null:n+1})
 }
 if(step===3)Object.assign(s,{done:barge.nests,turn:1-go(0,.08),lift:1-go(.08,.3),lid:1-go(.28,.45),fence:1-go(.42,.58),flap:1-go(0,.22),sail:go(.24,1),along:mix(barge.nest(barge.nests-1),barge.nest(0),go(.2,.7)),foot:mix(foot.wait,foot.stand,go(.74,.92)),grip:go(.93,1)})
 if(step===4)Object.assign(s,{done:barge.nests,turn:0,lift:0,lid:0,fence:0,flap:0,sail:1,lower:u,along:mix(barge.nest(0),barge.well,go(.1,.24)),foot:mix(foot.stand,foot.carry,go(0,.1)),grip:1-go(.84,.9)})
 return s
}
