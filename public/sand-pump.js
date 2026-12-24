// A small sand pump under an Amity shaft: at Toompany, at Amity Point or at any
// pump on the shore line. This file is the plan and the sums. sand-pump-3d.js draws it.
// Metres from Luke's pin: x east, z south, y above mean sea level.
// Every size is a first guess to test, not a design.
import {siteOf,arrival,groundHeight,setback,shoreAt} from './coast-sites.js'
import {clearRadius,bedLevel,roadDown,r as wallRadius} from './amity-size.js'

const {PI,cos,sin,hypot,sqrt,max,min,atan2}=Math
export const clamp=(x,a=0,b=1)=>max(a,min(b,x))
export const ease=x=>{const t=clamp(x);return t*t*(3-2*t)}
export const pumpSites=['toompany','point']
// Council's 2024 northern reach study: sand lost on outgoing tides each year.
export const lostEachYear=75000,retreat=4
const level=-14,road=level-roadDown,shaft={x:0,z:0,inner:3.1,outer:3.35}
// The pipe comes out on the upper beach, so the next high tide and the waves
// can reach the sand. At Toompany it carries on in line with the 82 Claytons
// Road tunnel. At Amity Point it turns west to the sheltered side, where Luke
// drew it. The front of the point faces the surf, so sand would not stay there.
const outlets={toompany:[-10.6,-32.3],point:[-189,-23]}

// --- Moving sand in water --------------------------------------------------------
// 0.2 mm sand in seawater, 15% sand by volume. That is about 31% by weight, the
// same as the Gold Coast bypass on a normal day. Too slow and the sand settles and
// blocks the pipe, so it runs 15% above Durand's limit. Friction is Durand's too.
// docs/sand-pump.md checks these sums against the Gold Coast and Tweed pumps.
export const seawater=1025
export function slurry({pipe=.2,solids=.15,grain=2650,size=.0002,sink=.023,length=70,lift=16,efficiency=.6,bends=5,friction=.015,speed}={}){
 const heavier=grain/seawater-1,settle=sqrt(2*9.81*pipe*heavier);speed??=settle*1.15
 const area=PI*pipe*pipe/4,flow=speed*area*3600,density=seawater*(1-solids)+grain*solids,bed=flow*solids/.6
 const drag=4/3*9.81*size*heavier/sink**2,rest=speed*speed*sqrt(drag)/(9.81*pipe*heavier),push=speed*speed/19.62
 // Metres of slurry lost for each metre of pipe.
 const slope=friction/pipe*push*(1+82*solids*rest**-1.5)*seawater/density,head=lift+slope*length+bends*push
 return {pipe,speed,settle,flow,density,sand:bed,share:solids*grain/density,lift,head,power:density*9.81*flow/3600*head/efficiency/1000}
}
// The pump the scenes draw: one heavy 8/6 slurry pump, 8 inches in and 6 out. The
// maker's chart puts this flow and head between the 6/4 and the 8/6. The bigger one
// turns slower, so sand wears it out less. Its weight leaves out the motor.
export const pumpModel={name:'8/6',long:1.32,tonnes:1.5}
const motors=[30,37,45,55,75,90,110,132]
// The next standard motor with at least a quarter more power than the pump needs.
export const motorFor=power=>motors.find(m=>m>=power*1.25)??max(...motors)
// `key` is a station, or a site from shore-pump.js, which brings its own tunnel.
export function pumpPlan(key,yard='claytons'){
 const site=siteOf(key);if(!site?.through&&!pumpSites.includes(key))throw Error('No pump at '+key)
 const tunnel=site.tunnel||arrival(key,yard),[x,z]=site.outlet||outlets[key],length=hypot(x,z),angle=atan2(z,x)
 const ground=groundHeight(key,0,0),floor=road-5.1,beach=groundHeight(key,x,z)
 // Sand drops through the road grid into the pit. The pump sits at its foot.
 const pit={top:road-.25,bottom:road-3.7,wide:2.5,narrow:.34},throat=pit.bottom-.5
 const volume=PI*(pit.top-pit.bottom)/3*(pit.wide**2+pit.wide*pit.narrow+pit.narrow**2)
 const run=slurry({length:length+(ground-throat),lift:beach+.6-(pit.top-1)})
 // Seawater comes from slotted pipes buried under the wet sand.
 const c=cos(angle),s=sin(angle),out=length+(key==='point'?14:7),well=[c*out,-3.6,s*out]
 // The skip fills the carrier's bed, 3.5 m long. It takes about 10 cubic metres.
 const skip={length:3.5,width:1.02*wallRadius,height:.72*wallRadius},load=skip.length*skip.width*skip.height*.82
 return {site,key,yard,turns:key==='point',through:site.through||null,shaft,tunnel,level,road,ground,floor,pit,throat,volume,skip,load,
  outlet:{x,z,y:beach+.45,length,angle},beach,well,run,setback:setback(key),shore:shoreAt(key,x,z).d,
  hours:lostEachYear/365/run.sand,loads:run.sand/load,perCubic:run.power*1.1/run.sand,motor:motorFor(run.power)}
}
// Box of sand in the tunnel: the corner furthest from the middle must clear.
export const skipRadius=({skip},bed=bedLevel)=>hypot(skip.width/2,max(-bed,bed+skip.height))
export {clearRadius}

// --- The replay --------------------------------------------------------------------
export const seconds=70
export const steps=[
 ['Haul','While the tide runs out, electric carriers bring clean sand along the tunnel and drop it through the road into a funnel.',0,.22],
 ['Mix','Seawater from pipes buried under the beach turns the sand into a slurry.',.22,.36],
 ['Pump','The tide turns. The pump at the foot of the funnel pushes the slurry up the shaft and along a buried pipe to the beach.',.36,.56],
 ['Spread','The incoming tide and the waves pick up the sand and carry it along the shore.',.56,.88],
 ['Check','Survey the beach and seabed. If the sand does not stay where it helps, stop and change the plan.',.88,1]
]
export const trips=2
// Sea level through the replay. It falls to low water, then comes in.
export const tideAt=t=>t<.33?.42-.92*ease(t/.33):-.5+1.12*ease((t-.33)/.62)
export function pumpPose(t){
 const step=max(0,steps.findIndex(s=>t<s[3]||s[3]===1)),part=i=>clamp((t-steps[i][2])/(steps[i][3]-steps[i][2]))
 const haul=part(0)*trips,trip=min(trips-1,Math.floor(haul)),u=haul>=trips?1:haul-trip
 const pumping=t>=steps[2][2]&&t<steps[4][2]+.02
 // Each trip: in with a full skip, drop the load, out again for the next.
 const along=u<.42?1-ease(u/.42):u<.62?0:ease((u-.62)/.38),dropped=clamp((u-.44)/.16)
 const filled=min(trips,trip+dropped),used=clamp((t-steps[2][2]-.03)/(steps[4][2]-steps[2][2]-.05))
 return {step,trip,u,along:step?1:along,dropped:step?1:dropped,level:filled/trips*(1-.94*used),
  water:ease(part(1)*1.6)*(t<steps[4][2]+.05?1:0),pumping,primed:clamp((t-steps[2][2])/.05),
  spread:ease(clamp((t-steps[2][2]-.07)/.46)),fan:ease(clamp((t-steps[2][2]-.05)/.2)),tide:tideAt(t),rising:t>.33&&t<.95,check:part(4)}
}
