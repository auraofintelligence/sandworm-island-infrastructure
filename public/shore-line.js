// The shore line: one tunnel behind the houses from Toompany to Amity Point,
// with covered caps along it. A cap opens only where the beach needs a pump.
// This file is the plan and the sums. shore-line-3d.js draws it.
// Metres from `origin`: x east, z south, y above mean sea level.
// Every size and place is a first guess to test, not a design.
import {lonLat} from './tunnel-plan.js'
import {origin,strip,shore,bushLine,roofs,relief,treeData} from './shore-data.js'

const {PI,hypot,max,min,round,floor,sqrt,exp,abs}=Math
export {origin,strip,shore,bushLine,roofs}
export const lineColour='#bdfa45',shoreName='Shore line with caps'
// Highest tide in metres to AHD, council plan page 43. Recent retreat, council study 2024.
export const highestTide=1.22,retreat=4,level=-14
const clamp=(x,a=0,b=1)=>max(a,min(b,x))

// --- The line ---------------------------------------------------------------------
// Luke drew it freehand on 24 December 2026. This is the same line as one smooth
// curve. The eastern half moved inland, because the drawing crossed some houses.
// To shift it, change these control points. The tests check houses and bends.
export const control=[[-613.4,96.9],[-421,111.2],[-229.7,87.3],[-46.2,35.2],[163.3,7.4],[483.4,5.6],[610.5,-262.4]]
const degree=3,knots=(()=>{const n=control.length-degree;return [...Array(degree).fill(0),...Array.from({length:n+1},(_,i)=>i/n),...Array(degree).fill(1)]})()
function spline(u){
 let k=degree;while(k<control.length-1&&u>=knots[k+1])k++
 const d=Array.from({length:degree+1},(_,j)=>control[j+k-degree].slice())
 for(let r=1;r<=degree;r++)for(let j=degree;j>=r;j--){
  const i=j+k-degree,a=(u-knots[i])/(knots[i+degree-r+1]-knots[i]||1);d[j]=d[j].map((v,q)=>(1-a)*d[j-1][q]+a*v)
 }
 return d[degree]
}
const measure=points=>{let s=0;return points.map((p,i)=>({x:p[0],z:p[1],s:i?s+=hypot(p[0]-points[i-1][0],p[1]-points[i-1][1]):0}))}
export const path=measure(Array.from({length:541},(_,i)=>spline(i/540)))
export const length=path.at(-1).s
function along(list,s){
 const last=list.length-1;let a=0,b=last;s=clamp(s,0,list[last].s)
 while(b-a>1){const m=(a+b)>>1;if(list[m].s<=s)a=m;else b=m}
 const p=list[a],q=list[b],t=(s-p.s)/(q.s-p.s||1),l=hypot(q.x-p.x,q.z-p.z)||1
 return {x:p.x+(q.x-p.x)*t,z:p.z+(q.z-p.z)*t,s,dx:(q.x-p.x)/l,dz:(q.z-p.z)/l}
}
export const lineAt=s=>along(path,s)
// Tightest bend, from three points at a time.
export const tightest=(()=>{
 let r=Infinity
 for(let i=6;i<path.length-6;i+=2){const [a,b,c]=[path[i-6],path[i],path[i+6]],A=hypot(b.x-c.x,b.z-c.z),B=hypot(a.x-c.x,a.z-c.z),C=hypot(a.x-b.x,a.z-b.z),area=abs((b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x));r=min(r,area<1e-6?Infinity:A*B*C/(2*area))}
 return r
})()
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
const south=strip.north+strip.height,east=strip.west+strip.width
const landRing=[[strip.west,south+400],...shore,[east+400,strip.north],[east+400,south+400]]
const bushRing=[[strip.west+37,south+400],...bushLine,[east+400,bushLine.at(-1)[1]],[east+400,south+400]]
export const isLand=(x,z)=>within(landRing,x,z)
export const inBush=(x,z)=>within(bushRing,x,z)
const bytes=text=>Uint8Array.from(atob(text),c=>c.charCodeAt(0)),heights=bytes(relief.data)
function survey(x,z){
 const u=clamp((x-strip.west)/relief.step,0,relief.cols-1.001),v=clamp((z-strip.north)/relief.step,0,relief.rows-1.001),i=floor(u),j=floor(v),f=u-i,g=v-j,h=(a,b)=>relief.low+heights[(j+b)*relief.cols+i+a]*relief.unit
 return (h(0,0)*(1-f)+h(1,0)*f)*(1-g)+(h(0,1)*(1-f)+h(1,1)*f)*g
}
// The laser survey is from 2022 and the beach has moved since, so the beach
// follows today's photo and the survey takes over behind the tree line.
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
export function houseGap(x,z,most=999){
 let best=most
 for(const {ring,cx,cz,wide} of blocks){
  if(hypot(cx-x,cz-z)-wide>=best)continue
  best=min(best,within(ring,x,z)?0:nearestOn(ring,x,z).d)
 }
 return best
}
export const lineToHouse=min(...path.filter((_,i)=>i%4===0).map(p=>houseGap(p.x,p.z)))

// --- Caps ----------------------------------------------------------------------------
export const spacing={min:60,max:300,step:20,start:100},pumpLimit=6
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
// A cap can slide a few metres along the line for higher ground or more room.
function settle(s,slide){
 let best=null
 for(let k=-3;k<=3;k++){
  const p=lineAt(s+k*slide/3),y=ground(p.x,p.z),house=houseGap(p.x,p.z),score=min(y,3.4)*1.6-max(0,20-house)*.5-abs(k)*.12
  if(!best||score>best.score)best={...p,y,house,score}
 }
 return best
}
const cache=new Map()
export function capPlan(gap=spacing.start,pumps=3){
 const count=max(1,round(length/gap)-1),step=length/(count+1);pumps=clamp(round(pumps),1,min(pumpLimit,count))
 if(!cache.has(count))cache.set(count,Array.from({length:count},(_,i)=>{
  const p=settle(step*(i+1),min(18,step*.18)),bush=nearestOn(bushLine,p.x,p.z)
  return {n:i+1,...p,edge:bush.d,years:round(bush.d/retreat),above:p.y-highestTide,outlet:outletFor(p.x,p.z)}
 }))
 const caps=cache.get(count).map(c=>({...c,pump:0,from:0,to:0}))
 // Waves push sand west along this shore, so each pump sits at the eastern end
 // of the beach it feeds. Pump 1 is the one nearest Amity Point.
 for(let i=0;i<pumps;i++){
  const want=length*(1-(i+.4)/pumps),free=caps.filter(c=>!c.pump);free.sort((a,b)=>abs(a.s-want)-abs(b.s-want))[0].pump=i+1
 }
 const live=caps.filter(c=>c.pump).sort((a,b)=>b.outlet.s-a.outlet.s);live.forEach((c,i)=>{c.pump=i+1;c.from=c.outlet.s;c.to=live[i+1]?live[i+1].outlet.s:12})
 const fed=live[0].from-live.at(-1).to
 return {count,step,pumps,caps,live,fed,lowest:caps.reduce((a,b)=>b.above<a.above?b:a),shaft:max(...caps.map(c=>c.y))-level}
}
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
 ['Haul','Sand carriers run along the tunnel behind the houses. Most caps stay shut and covered.',0,.24],
 ['Pump','The tide turns. The caps in use send sand and seawater to their own bit of beach.',.24,.44],
 ['Spread','Waves push the new sand west, so each pump feeds the beach on its western side.',.44,.7],
 ['Move','The beach changes. A pump rides along the tunnel to the next cap and starts again.',.7,.88],
 ['Check','A drone surveys the whole shore. The survey says which cap to open next.',.88,1]
]
const ease=x=>{const t=clamp(x);return t*t*(3-2*t)}
export function shorePose(t){
 const step=max(0,steps.findIndex(s=>t<s[3]||s[3]===1)),part=i=>clamp((t-steps[i][2])/(steps[i][3]-steps[i][2]))
 return {step,haul:part(0),pumping:t>=steps[1][2]&&t<steps[3][2]||t>steps[3][2]+.12&&t<steps[4][2],flow:ease(part(1)*2.4),spread:ease(clamp((t-.3)/.38)),move:ease(clamp((part(3)-.12)/.6)),again:ease(clamp((part(3)-.72)/.28)),check:part(4)}
}
