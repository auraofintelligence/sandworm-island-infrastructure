// The shore line as a light sketch that any map can draw: its name, colour,
// curve, first set of pumps, a row of reef and how far the beach has moved.
// shore-line.js adds the ground, the houses and the sums for the 3D scene, and
// tests/shore-line.test.cjs checks that both agree.
// Metres from `origin`, which is in the plan metres of tunnel-plan.js.
const {hypot,max,min,PI}=Math
export const shoreName='Shore line with pumps',shoreColour='#bdfa45',pumpColour='#ff9b52',goneColour='#ff5d52',reefColour='#7fe3ff'
export const origin=[4260,-11800],shoreDepth=14
const clamp=(x,a=0,b=1)=>max(a,min(b,x))

// Luke drew it freehand on 24 December 2026, from Toompany to Amity Point. The
// same day he asked for more pumps along the ocean side, so it now carries on
// round the point. It is one smooth curve, behind the houses and well back from
// where the trees end now. To shift it, change these control points. The tests
// check houses, trees and bends.
export const control=[[-613.4,96.9],[-478.3,185.6],[-294.2,145.8],[-169.5,105.1],[-34.5,91.1],[143.8,5],[392.4,7.6],[512.7,-91.4],[649.6,-119.9],[780.3,-85.3],[883.2,4.6],[988.5,104.1],[1120.7,180.9],[1335,333]]
const degree=3
export const measure=points=>{let s=0;return points.map((p,i)=>({x:p[0],z:p[1],s:i?s+=hypot(p[0]-points[i-1][0],p[1]-points[i-1][1]):0}))}
export function along(list,s){
 const last=list.length-1;let a=0,b=last;s=clamp(s,0,list[last].s)
 while(b-a>1){const m=(a+b)>>1;if(list[m].s<=s)a=m;else b=m}
 const p=list[a],q=list[b],t=(s-p.s)/(q.s-p.s||1),l=hypot(q.x-p.x,q.z-p.z)||1
 return {x:p.x+(q.x-p.x)*t,z:p.z+(q.z-p.z)*t,s,dx:(q.x-p.x)/l,dz:(q.z-p.z)/l}
}
// One smooth curve from any list of points. It starts on the first and ends on the
// last. `grips` are the spots where each point pulls hardest. `pull` says how much
// every point has to do with that spot, and adds up to one.
export function makeLine(points){
 const n=points.length-degree,knots=[...Array(degree).fill(0),...Array.from({length:n+1},(_,i)=>i/n),...Array(degree).fill(1)]
 const spline=(u,list=points)=>{
  let k=degree;while(k<list.length-1&&u>=knots[k+1])k++
  const d=Array.from({length:degree+1},(_,j)=>[].concat(list[j+k-degree]))
  for(let r=1;r<=degree;r++)for(let j=degree;j>=r;j--){
   const i=j+k-degree,a=(u-knots[i])/(knots[i+degree-r+1]-knots[i]||1);d[j]=d[j].map((v,q)=>(1-a)*d[j-1][q]+a*v)
  }
  return d[degree]
 }
 const path=measure(Array.from({length:861},(_,i)=>spline(i/860))),length=path.at(-1).s
 const grips=points.map((_,i)=>{const u=(knots[i+1]+knots[i+2]+knots[i+3])/3,[x,z]=spline(u);return {x,z,u,pull:points.map((_,j)=>spline(u,points.map((_,k)=>k===j?1:0))[0])}})
 return {control:points,path,length,grips,lineAt:s=>along(path,s)}
}
export const home=makeLine(control)
// A line and moved pumps as a few numbers for a link, and back again. Anything that
// is not a sensible line is ignored, so a broken link opens Luke's.
export const lineCode=({control})=>control.map(p=>p.map(v=>Math.round(v)).join('.')).join('_')
export function readLine(text){
 const points=String(text||'').split('_').map(p=>p.split('.').map(Number))
 return points.length>3&&points.length<30&&points.every(p=>p.length===2&&p.every(Number.isFinite)&&p[0]>-690&&p[0]<1750&&p[1]>-440&&p[1]<420)?makeLine(points):null
}
export const movedCode=moved=>Object.entries(moved||{}).map(([n,share])=>n+'.'+Math.round(share*1e4)).join('_')
export function readMoved(text){
 const out={};for(const p of String(text||'').split('_')){const [n,share]=p.split('.').map(Number);if(n>0&&n<60&&Number.isInteger(n)&&share>0&&share<1e4)out[n]=share/1e4}
 return out
}
// How a visitor has set the line: metres between pumps, how many work, which one is
// picked, and what they moved. `line` is null while it is still Luke's.
export const spacing={min:60,max:300,step:20,start:100},pumpLimit=12,firstPumps=6
export function shoreSetting(params){
 const number=(key,low,high,start)=>{const v=Number(params?.get(key));return v>=low&&v<=high?v:start}
 return {gap:number('gap',spacing.min,spacing.max,spacing.start),pumps:number('working',1,pumpLimit,firstPumps),cap:0,line:readLine(params?.get('line')),moved:readMoved(params?.get('moved'))}
}
export function shoreLink({gap,pumps,line,moved}){
 const q=new URLSearchParams();if(gap!==spacing.start)q.set('gap',gap);if(pumps!==firstPumps)q.set('working',pumps);if(line)q.set('line',lineCode(line));const m=movedCode(moved);if(m)q.set('moved',m);return q
}
export const {path,length,lineAt}=home

// --- How far the beach has moved ------------------------------------------------------
// The water's edge in August 2022 and in November to December 2026, from
// Sentinel-2 satellite passes at 10 m. shore-measure.md says how to repeat it.
export const waterThen=[[-649,73],[-617,46],[-575,22],[-535,4],[-482,-13],[-412,-19],[-215,-13],[-136,-20],[12,-50],[98,-82],[148,-93],[288,-144],[341,-169],[381,-200],[400,-222],[427,-270],[439,-271],[475,-260],[496,-270],[520,-294],[530,-309],[538,-375],[546,-395],[563,-404],[598,-403],[658,-393],[779,-361],[812,-348],[910,-336],[971,-315],[1024,-282],[1127,-202],[1191,-162],[1276,-78],[1333,-2],[1439,122],[1532,251]]
export const waterNow=[[-644,79],[-571,52],[-501,38],[-368,19],[-278,13],[-118,-10],[8,-37],[41,-49],[93,-81],[139,-92],[245,-130],[321,-146],[369,-161],[490,-238],[528,-256],[614,-284],[688,-299],[718,-300],[772,-291],[839,-256],[908,-202],[976,-134],[1027,-103],[1065,-90],[1081,-80],[1145,-25],[1221,54],[1430,202],[1521,260]]
// Hectares gone and metres lost along the 2.6 km measured. `most` and `mean` are
// how far the trees have gone back.
export const gone={from:'August 2022',to:'December 2026',beach:{town:3,ocean:12},trees:{town:3.2,ocean:3.7},town:{most:56,mean:24},ocean:{most:55,mean:35,water:107}}

// --- A row of reef, 170 m off today's water's edge --------------------------------------
export const reefRow=[[[644,-461],[719,-464],[791,-446]],[[847,-423],[889,-424],[950,-380]],[[996,-342],[1052,-292],[1113,-248]],[[1167,-224],[1226,-179],[1281,-128]],[[1320,-83],[1383,-42],[1444,2]],[[1493,37],[1552,82],[1613,126]]]

// --- For flat maps -----------------------------------------------------------------
// The same spots in the metres every island map uses.
const plan=({x,z})=>({x:origin[0]+x,z:origin[1]+z,d:shoreDepth}),flat=([x,z])=>({x:origin[0]+x,z:origin[1]+z,d:0})
export const shorePath=Array.from({length:145},(_,i)=>plan(lineAt(length*i/144)))
// [metres along the line, order of working]. 0 is a pump that is shut for now. On
// screen a pump goes by its place along the line, `n`, never by this order.
const first=[[84.2,0],[222.3,6],[300.5,0],[408.7,0],[510.8,0],[613,5],[721.2,0],[835.3,0],[919.5,4],[1003.7,0],[1105.8,0],[1208,0],[1328.1,3],[1412.3,0],[1532.5,0],[1634.6,2],[1718.8,0],[1839,0],[1941.1,0],[2043.3,1]]
export const mapCaps=first.map(([s,pump],i)=>({n:i+1,s,pump,...plan(lineAt(s))}))
export const mapPumps=mapCaps.filter(c=>c.pump).sort((a,b)=>a.pump-b.pump)
const goneRing=[...waterThen,...waterNow.slice().reverse()].map(flat),reefs=reefRow.map(r=>r.map(flat)),edgeNow=waterNow.map(flat)
export const goneSpot=flat([1010,-205]),reefSpot=flat([1226,-179])
// `at` turns one of those spots into a place on the canvas. `beach` tints what
// has gone since 2022 and `reef` adds the row of blocks.
export function drawShore(ctx,at,{width=3.2,edge='#061925',caps=true,beach=true,reef=true}={}){
 const run=(list,close)=>{ctx.beginPath();for(const p of list)ctx.lineTo(...at(p));if(close)ctx.closePath()}
 ctx.save();ctx.setLineDash([]);ctx.lineCap=ctx.lineJoin='round'
 if(beach){run(goneRing,true);ctx.globalAlpha=.42;ctx.fillStyle=goneColour;ctx.fill();ctx.globalAlpha=1;run(edgeNow);ctx.lineWidth=1.6;ctx.strokeStyle=goneColour;ctx.stroke()}
 if(reef)for(const r of reefs){run(r);ctx.lineWidth=width+3.4;ctx.strokeStyle=edge;ctx.stroke();ctx.setLineDash([1.5,width+2.6]);ctx.lineWidth=width+1;ctx.strokeStyle=reefColour;ctx.stroke();ctx.setLineDash([])}
 run(shorePath);ctx.lineWidth=width+3;ctx.strokeStyle=edge;ctx.stroke();ctx.lineWidth=width;ctx.strokeStyle=shoreColour;ctx.stroke()
 if(caps)for(const c of [...mapCaps.filter(c=>!c.pump),...mapPumps]){
  const r=c.pump?width*.9+2.6:width*.35+1.6
  ctx.beginPath();ctx.arc(...at(c),r,0,2*PI);ctx.fillStyle=c.pump?pumpColour:'#fff';ctx.fill();ctx.lineWidth=2;ctx.strokeStyle=edge;ctx.stroke()
 }
 ctx.restore()
}
// The same drawing for an SVG map. Styles sit inline, so page rules for other
// lines and dots leave these alone.
export function shoreMarkup(at,{caps=true}={}){
 const n=v=>v.toFixed(1),points=list=>list.map(p=>at(p).map(n).join()).join(' '),line=points(shorePath)
 return '<g class="ts-shore" style="--ts-ink:'+shoreColour+'">'+(caps?'<polygon points="'+points(goneRing)+'" style="fill:'+goneColour+';fill-opacity:.42;stroke:none"/>'+reefs.map(r=>'<polyline points="'+points(r)+'" style="fill:none;stroke:'+reefColour+';stroke-width:4;stroke-linecap:round;stroke-dasharray:1.5 6"/>').join(''):'')+
  '<polyline class="ts-edge" points="'+line+'"/><polyline class="ts-line" points="'+line+'"/>'+
  (caps?[...mapCaps.filter(c=>!c.pump),...mapPumps].map(c=>{const [x,y]=at(c);return '<circle cx="'+n(x)+'" cy="'+n(y)+'" r="'+(c.pump?5.5:3)+'" style="fill:'+(c.pump?pumpColour:'#fff')+';stroke:#061925;stroke-width:2"/>'}).join(''):'')+'</g>'
}
