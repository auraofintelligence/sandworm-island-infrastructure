// The shore line: one tunnel behind the houses and the trees, from Toompany round
// Amity Point to the ocean side, with covered caps along it. A cap opens only
// where the beach needs a pump. This file is the plan and the sums.
// shore-line-3d.js draws it. Metres from `origin`: x east, z south, y above mean
// sea level. Every size and place is a first guess to test, not a design.
import {lonLat} from './tunnel-plan.js'
import {strip,shore,bushLine,roofs,relief,treeData} from './shore-data.js'
import {origin,control,path,length,lineAt,home,makeLine,spacing,pumpLimit,firstPumps,along,measure,shoreColour,shoreName,shoreDepth,gone} from './shore-route.js'

const {hypot,max,min,round,floor,sqrt,exp,abs}=Math
export {origin,control,path,length,lineAt,home,makeLine,spacing,pumpLimit,firstPumps,strip,shore,bushLine,roofs,shoreName,gone}
export const lineColour=shoreColour
// Highest tide in metres to AHD, council plan page 43.
export const highestTide=1.22,level=-shoreDepth
// Metres a year the trees have gone back since August 2022, on each side of the point.
export const pace={town:round(gone.town.mean/4.33*10)/10,ocean:round(gone.ocean.mean/4.33*10)/10}
const clamp=(x,a=0,b=1)=>max(a,min(b,x))

// --- The line ---------------------------------------------------------------------
// The curve itself is in shore-route.js, so flat maps can draw it too. `home` is
// Luke's line. Visitors can bend their own, so every sum here takes a line.
// Tightest bend in metres and where it is, from three points at a time.
export function bendOf({path}){
 let r=Infinity,s=0
 for(let i=6;i<path.length-6;i+=2){const [a,b,c]=[path[i-6],path[i],path[i+6]],A=hypot(b.x-c.x,b.z-c.z),B=hypot(a.x-c.x,a.z-c.z),C=hypot(a.x-b.x,a.z-b.z),area=abs((b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x)),k=area<1e-6?Infinity:A*B*C/(2*area);if(k<r){r=k;s=b.s}}
 return {r,s}
}
export const tightest=bendOf(home).r
// The studio stores a line as a few points and draws its own curve through them.
export const studioPoints=(count=9)=>Array.from({length:count},(_,i)=>{const {x,z}=lineAt(length*i/(count-1));return lonLat([origin[0]+x,origin[1]+z])})

// --- The ground --------------------------------------------------------------------
export function nearestOn(list,x,z){
 let best={d:Infinity,x:0,z:0,s:0},s=0
 for(let i=1;i<list.length;i++){
  const [a,b]=list[i-1],[c,d]=list[i],l=(c-a)**2+(d-b)**2,t=l?clamp(((x-a)*(c-a)+(z-b)*(d-b))/l):0,px=a+(c-a)*t,pz=b+(d-b)*t,q=hypot(x-px,z-pz)
  if(q<best.d)best={d:q,x:px,z:pz,s:s+sqrt(l)*t}
  s+=sqrt(l)
 }
 return best
}
function within(ring,x,z){
 let yes=false
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){const [a,b]=ring[i],[c,d]=ring[j];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)yes=!yes}
 return yes
}
const south=strip.north+strip.height
const ring=line=>[[line[0][0],south+400],...line,[line.at(-1)[0],south+400]],landRing=ring(shore),bushRing=ring(bushLine)
export const isLand=(x,z)=>within(landRing,x,z)
export const inBush=(x,z)=>within(bushRing,x,z)
const bytes=text=>Uint8Array.from(atob(text),c=>c.charCodeAt(0)),heights=bytes(relief.data)
function survey(x,z){
 const u=clamp((x-strip.west)/relief.step,0,relief.cols-1.001),v=clamp((z-strip.north)/relief.step,0,relief.rows-1.001),i=floor(u),j=floor(v),f=u-i,g=v-j,h=(a,b)=>relief.low+heights[(j+b)*relief.cols+i+a]*relief.unit
 return (h(0,0)*(1-f)+h(1,0)*f)*(1-g)+(h(0,1)*(1-f)+h(1,1)*f)*g
}
// The laser survey is from 2022 and the beach has moved since, so the beach
// follows today's shore and the survey takes over behind today's tree line.
export function ground(x,z){
 const {d}=nearestOn(shore,x,z)
 if(!isLand(x,z))return -.1-5*(1-exp(-d/45))
 const sand=.05+1.75*(1-exp(-d/16))
 if(!inBush(x,z))return sand
 const edge=nearestOn(bushLine,x,z).d
 return sand+(clamp(survey(x,z),1.3,9)-sand)*clamp(edge/2.2)
}
export const trees=(()=>{const b=bytes(treeData),v=new DataView(b.buffer),out=[];for(let i=0;i<b.length;i+=4)out.push([v.getInt16(i,true),v.getInt16(i+2,true)]);return out})()
// Distance to the nearest traced roof, up to `most`. Far roofs are skipped early.
const blocks=roofs.map(r=>{const cx=r.reduce((n,p)=>n+p[0],0)/r.length,cz=r.reduce((n,p)=>n+p[1],0)/r.length;return {ring:[...r,r[0]],cx,cz,wide:max(...r.map(p=>hypot(p[0]-cx,p[1]-cz)))}})
// Streets whose roofs are not all traced. Anywhere inside one counts as a house.
export const streets=[[[-700,168],[-668,172],[-600,205],[-596,310],[-400,308],[-390,335],[-290,335],[-285,312],[-60,300],[-30,318],[-30,430],[-700,430]],[[456,150],[602,150],[625,250],[625,330],[465,330],[456,240]]]
export function houseGap(x,z,most=999){
 let best=most;if(streets.some(r=>within(r,x,z)))return 0
 for(const {ring,cx,cz,wide} of blocks){
  if(hypot(cx-x,cz-z)-wide>=best)continue
  best=min(best,within(ring,x,z)?0:nearestOn(ring,x,z).d)
 }
 return best
}
// Closest house to a line, and closest it comes to the edge of the trees once it
// is clear of Toompany. Below zero is out on the beach.
export const houseOn=({path})=>path.reduce((best,p,i)=>{if(i%4)return best;const d=houseGap(p.x,p.z);return d<best.d?{d,s:p.s}:best},{d:Infinity,s:0})
export const treesOn=({path})=>path.reduce((best,p,i)=>{if(i%4||p.s<150)return best;const d=nearestOn(bushLine,p.x,p.z).d*(inBush(p.x,p.z)?1:-1);return d<best.d?{d,s:p.s}:best},{d:Infinity,s:0})
export const lineToHouse=houseOn(home).d

// Whose land is above the line, in metres along it. Queensland land parcels, read
// 24 December 2026. The map shows boundaries. It does not prove who owns what.
const parcels=[[140,'road'],[970,'state'],[1022,'road'],[1358,'state'],[1368,'road'],[Infinity,'state']]
export const landAt=s=>parcels.find(([end])=>s<end)[1]
export const landNames={state:'State land',road:'Public road'}

// --- Caps ----------------------------------------------------------------------------
// The outlet sits on the upper beach. Its pipe keeps clear of every house.
const beachLine=measure(shore),wet=beachLine.at(-1).s
function outletFor(x,z){
 let best=null
 const near=nearestOn(shore,x,z).s
 for(let k=-18;k<=18;k++){
  const s=near+k*11;if(s<25||s>wet-6)continue
  const w=along(beachLine,s),edge=nearestOn(bushLine,w.x,w.z),b=min(.6,13/(edge.d||1)),ox=w.x+(edge.x-w.x)*b,oz=w.z+(edge.z-w.z)*b,long=hypot(ox-x,oz-z)
  if(best&&long>=best.cost)continue
  let tight=40;for(let i=1;i<=24&&tight>0;i++)tight=houseGap(x+(ox-x)*i/24,z+(oz-z)*i/24,tight)
  const cost=long+max(0,7-tight)*45
  if(!best||cost<best.cost)best={cost,x:ox,z:oz,s,length:long,gap:tight}
 }
 return best
}
const spotOn=(line,s)=>{const p=line.lineAt(s);return {...p,y:ground(p.x,p.z),house:houseGap(p.x,p.z)}}
// A cap can slide a few metres along the line for higher ground or more room.
function settle(line,s,slide){
 let best=null
 for(let k=-3;k<=3;k++){
  const p=spotOn(line,s+k*slide/3),score=min(p.y,3.4)*1.6-max(0,20-p.house)*.5-abs(k)*.12
  if(!best||score>best.score)best={...p,score}
 }
 return best
}
// The shore turns the corner off this spot, so pumps past it feed the ocean side.
const corner=(({x,z})=>nearestOn(shore,x,z).s)(lineAt(1270)),sideOf=(x,z)=>nearestOn(shore,x,z).s<corner?'town':'ocean'
function capAt(line,p){
 const edge=nearestOn(bushLine,p.x,p.z).d*(inBush(p.x,p.z)?1:-1),side=sideOf(p.x,p.z)
 return {...p,land:line===home?landAt(p.s):null,edge,side,years:round(max(0,edge)/pace[side]),above:p.y-highestTide,outlet:outletFor(p.x,p.z)}
}
const kept=new WeakMap()
function capsOf(line,count){
 if(!kept.has(line))kept.set(line,new Map())
 const made=kept.get(line),step=line.length/(count+1)
 if(!made.has(count))made.set(count,Array.from({length:count},(_,i)=>capAt(line,settle(line,step*(i+1),min(18,step*.18)))))
 return made.get(count)
}
// Pumps never pass each other, so each keeps its number.
export const nearestPumps=25
// `moved` holds pumps a visitor has shifted: {number: share of the way along}.
export function capPlan(gap=spacing.start,pumps=firstPumps,{line,moved}={}){
 line||=home;const {length}=line,count=max(1,round(length/gap)-1),step=length/(count+1);pumps=clamp(round(pumps),1,min(pumpLimit,count))
 const caps=capsOf(line,count).map((c,i)=>({n:i+1,...c,pump:0,from:0,to:0,moved:false}))
 for(const [n,share] of Object.entries(moved||{}))if(caps[n-1])Object.assign(caps[n-1],capAt(line,spotOn(line,share*length)),{moved:true})
 // Waves push sand west along this shore, so each pump sits at the eastern end
 // of the beach it feeds. Pump 1 is the one nearest Amity Point.
 for(let i=0;i<pumps;i++){
  const want=length*(1-(i+.4)/pumps),free=caps.filter(c=>!c.pump);free.sort((a,b)=>abs(a.s-want)-abs(b.s-want))[0].pump=i+1
 }
 const live=caps.filter(c=>c.pump).sort((a,b)=>b.outlet.s-a.outlet.s);live.forEach((c,i)=>{c.pump=i+1;c.from=c.outlet.s;c.to=live[i+1]?live[i+1].outlet.s:12})
 const fed=live[0].from-live.at(-1).to
 return {line,count,step,pumps,caps,live,fed,lowest:caps.reduce((a,b)=>b.above<a.above?b:a),shaft:max(...caps.map(c=>c.y))-level}
}
// Metres along a line to the spot closest to a point.
export const pointAlong=({path},x,z)=>path.reduce((best,p)=>{const d=(p.x-x)**2+(p.z-z)**2;return d<best.d?{d,s:p.s}:best},{d:Infinity,s:0}).s
export const beachAt=s=>along(beachLine,s)
// The beach each pump feeds, as a run of points on the wet sand from east to west.
export function feed(cap,gap=6){
 const n=max(2,round((cap.from-cap.to)/gap)),out=[]
 for(let i=0;i<=n;i++){const p=beachAt(cap.from-(cap.from-cap.to)*i/n);out.push([p.x-p.dz*5,p.z+p.dx*5])}
 return out
}

// --- The replay ------------------------------------------------------------------------
export const seconds=64
export const steps=[
 ['Haul','Sand carriers run along the tunnel, behind the houses and the trees. They drop their sand through the road into a funnel.',0,.24],
 ['Pump','The tide turns. The pumps in use send sand and seawater to their own bit of beach.',.24,.44],
 ['Spread','Waves carry the new sand along the shore towards Toompany, so each pump feeds the beach beyond it.',.44,.7],
 ['Switch','The beach changes. Carriers drop their sand at the next pump along, and it takes over.',.7,.88],
 ['Check','A drone surveys the whole shore. The survey says which pump to run next.',.88,1]
]
const ease=x=>{const t=clamp(x);return t*t*(3-2*t)}
export function shorePose(t){
 const step=max(0,steps.findIndex(s=>t<s[3]||s[3]===1)),part=i=>clamp((t-steps[i][2])/(steps[i][3]-steps[i][2]))
 return {step,haul:part(0),pumping:t>=steps[1][2]&&t<steps[3][2]||t>steps[3][2]+.12&&t<steps[4][2],flow:ease(part(1)*2.4),spread:ease(clamp((t-.3)/.38)),move:ease(clamp((part(3)-.12)/.6)),again:ease(clamp((part(3)-.72)/.28)),check:part(4)}
}
