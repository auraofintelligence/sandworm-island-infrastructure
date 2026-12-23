// What already stands beside a possible yard, so people can find their own
// place in the model. Building outlines come from OpenStreetMap and the
// Queensland aerial photo. Heights, colours and small details are illustrative.
// Metres from the survey origin of the yard: x east, z south.
import {local} from './tunnel-plan.js'
import {reliefOrigins} from './amity-relief.js'
import {contains} from './yard-plans.js'
import {roadGap} from './yard-geometry.js'
import {kit} from './launch-lift.js'

const {PI,cos,sin,min,max,abs,hypot,atan2,round,floor}=Math
// `at` is one corner. `turn` is the heading of the first side.
const reserve={
 club:{name:'Amity Community Club',at:[145,-93],turn:.2137,size:[28.5,33.5]},
 sheds:{name:'Club sheds',at:[125.5,-161.5],turn:-.5236,size:[10.4,21]},
 store:{at:[131.4,-42.4],turn:.2137,size:[3,4.6]},
 parking:{name:'Car park',at:[138,-50.5],turn:.2225,size:[42,21.5]},
 path:[[21,-214],[27,-207],[35,-204.5],[52,-204.5],[66,-202],[80,-196],[95,-190],[110,-183],[118,-179],[127,-177],[134,-174],[138,-167],[138,-161],[147,-144],[143,-133],[140.5,-126],[139,-115],[136,-103],[135,-96],[139,-92.5],[146,-91]],
 field:{name:'Cricket field',pitch:[[85.4,-132.6],[78.9,-110.6]]}
}
const all={reserve}
// The yard may stand anywhere on the survey, so shift everything once.
export function neighbourPlan(site){
 const has=all[site.yard];if(!has)return null
 const home=local(reliefOrigins[site.yard]).map((v,i)=>v-site.origin[i]),move=([x,z])=>[x+home[0],z+home[1]]
 const box=b=>{const at=move(b.at),place=(u,v)=>[at[0]+cos(b.turn)*u-sin(b.turn)*v,at[1]+sin(b.turn)*u+cos(b.turn)*v],[w,l]=b.size;return {...b,at,place,ring:[place(0,0),place(w,0),place(w,l),place(0,l)],middle:place(w/2,l/2)}}
 const field=site.sensitive.find(s=>s.name==='Playing field').path
 const plan={club:box(has.club),sheds:box(has.sheds),store:box(has.store),parking:box(has.parking),path:has.path.map(move),field:{...has.field,ring:field,pitch:has.field.pitch.map(move)}}
 plan.field.middle=[0,1].map(i=>(plan.field.pitch[0][i]+plan.field.pitch[1][i])/2)
 // Metres of open ground around anything here. Nothing may be planted closer.
 plan.clear=p=>{
  let n=roadGap(p,plan.path)-1.6
  for(const ring of [plan.club.ring,plan.sheds.ring,plan.store.ring,plan.parking.ring,plan.field.ring])n=min(n,contains(ring,p)?0:roadGap(p,[...ring,ring[0]]))
  return n
 }
 const rings=[plan.club.ring,plan.sheds.ring,plan.parking.ring,plan.field.ring].flat(),xs=rings.map(p=>p[0]),zs=rings.map(p=>p[1])
 plan.bounds=[min(...xs)-3,min(...zs)-3,max(...xs)+3,max(...zs)+3]
 return plan
}
// `overlay` lays a painted sheet over the ground. `ribbon` lays a strip.
export function createNeighbours(T,plan,{group,height,mat,ribbon,overlay,detail=1}){
 const labels=[],drawn=typeof document!=='undefined',metal=mat(0xffffff,{roughness:.7,metalness:.05})
 const ground=b=>{let low=9,high=-9;for(const p of [...b.ring,b.middle]){const h=height(...p);low=min(low,h);high=max(high,h)}return {low,high}}
 function stand(b,name){
  const g=new T.Group(),{low,high}=ground(b);g.name=name;g.position.set(b.at[0],high+.15,b.at[1]);g.rotation.y=-b.turn;group.add(g)
  return {g,k:kit(T,g,metal),down:high-low+.6}
 }
 // A building from its end-on outline, pushed along its length.
 const mass=(g,points,from,length,colour)=>{const s=new T.Shape();points.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));const m=new T.Mesh(new T.ExtrudeGeometry(s,{depth:length,bevelEnabled:false}),mat(colour,{roughness:.85}));m.position.z=from;m.castShadow=m.receiveShadow=true;g.add(m);return m}
 const slope=(k,colour,[x0,y0],[x1,y1],z0,z1,thick=.14)=>k.box(colour,(x0+x1)/2,(y0+y1)/2+thick/2,(z0+z1)/2,hypot(x1-x0,y1-y0),thick,z1-z0,[0,0,atan2(y1-y0,x1-x0)])
 function sign(g,text,w,h,x,y,z,turn){
  if(!drawn)return
  const c=document.createElement('canvas');c.width=1024;c.height=round(1024*h/w);const q=c.getContext('2d');q.fillStyle='#0d5c63';q.fillRect(0,0,c.width,c.height);q.fillStyle='#fff';q.textAlign='center';q.textBaseline='middle';q.font='bold '+round(c.height*.58)+'px Arial';q.fillText(text,512,c.height*.54,980)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;const m=new T.Mesh(new T.PlaneGeometry(w,h),mat(0xffffff,{map}));m.position.set(x,y,z);m.rotation.y=turn;g.add(m)
 }
 const glass=0x29424e,cream=0xe9e4d6,white=0xf4f6f4,panel=0x17263f,trim=0x3d6f72
 // --- The club -------------------------------------------------------------
 {
  const {g,k,down}=stand(plan.club,plan.club.name)
  mass(g,[[0,-down],[16.5,-down],[16.5,5.2],[12.3,7.3],[0,4.3]],0,29.5,cream);mass(g,[[16.5,-down],[28.5,-down],[28.5,3.4],[16.5,4.4]],2.5,28.5,0xdfdacb)
  slope(k,white,[-.7,4.15],[12.3,7.32],-.6,30.1);slope(k,0xe4e8e6,[12.3,7.32],[17,5.05],-.6,30.1);slope(k,white,[16.5,4.45],[29.1,3.42],2,31.4)
  // Solar panels on the lower roof, in the rows seen from the air.
  const lie=atan2(3.42-4.45,12.6),roof=x=>4.45+(x-16.5)*(3.42-4.45)/12.6+.24
  for(const [x,w,from,n] of [[18.9,2,4,11],[22.6,1.7,9,10],[25,1.7,9.6,10]])for(let i=0;i<n;i++)k.box(panel,x,roof(x),from+i*1.95,w,.05,1.8,[0,0,lie])
  for(let i=0;i<6;i++){k.box(glass,-.03,2.05,2.9+i*4.4,.08,1.5,2.9);k.box(trim,-.05,2.9,2.9+i*4.4,.12,.12,3.1)}
  k.box(0x20363f,-.04,1.15,26.9,.1,2.3,2.2)
  for(let i=0;i<3;i++)k.box(glass,3.4+i*4.6,2.05,29.53,3,1.5,.08);for(let i=0;i<2;i++)k.box(glass,19.6+i*5,1.9,31.03,2.8,1.3,.08)
  for(let i=0;i<4;i++)k.box(glass,28.53,1.85,6+i*6.4,.08,1.2,2.4)
  // Covered entries on the car park side and the back.
  k.box(0xc9cec9,4,3.05,31.6,8.2,.14,4);for(const x of [.3,4,7.7])k.box(trim,x,1.45,33.3,.14,3,.14);k.box(0xb9b2a0,4,-.02,31.6,8,.1,3.8)
  k.box(0xd3d8d6,30.4,2.9,17.5,3.8,.12,5);for(const z of [15.2,19.8])k.box(trim,32.1,1.4,z,.12,2.9,.12)
  k.finish();sign(g,'AMITY COMMUNITY CLUB',11,.95,-.12,3.55,13.5,-PI/2);sign(g,'AMITY COMMUNITY CLUB',9,.8,8.2,3.7,29.62,0)
  const p=plan.club.place(12,15);labels.push({name:plan.club.name,at:[p[0],height(...p)+9.4,p[1]],close:58,tilt:.95})
 }
 // --- Cricket club sheds -----------------------------------------------------
 {
  const {g,k,down}=stand(plan.sheds,plan.sheds.name),roof=0x9dbcab
  mass(g,[[0,-down],[10.4,-down],[10.4,2.9],[5.2,3.95],[0,2.9]],0,21,0xd9d5c7);slope(k,roof,[-2.2,2.5],[5.2,3.98],-.5,21.5);slope(k,0x8fb09e,[5.2,3.98],[11,2.8],-.5,21.5)
  for(let i=0;i<4;i++){k.box(0xeef0ea,-.03,1.25,3+i*5,.08,2.5,3.6);for(let j=1;j<6;j++)k.box(0xc6cbc4,-.08,j*.42,3+i*5,.03,.03,3.6)}
  for(const z of [.1,7,14,20.9])k.box(trim,-2,1.1,z,.12,2.6,.12);k.box(0xb9b2a0,-1.1,-.05,10.5,2.2,.12,21)
  k.finish();const p=plan.sheds.place(5,10);labels.push({name:plan.sheds.name,at:[p[0],height(...p)+5.6,p[1]],close:40,tilt:.95})
 }
 {const {g,k,down}=stand(plan.store,'Store');k.box(0xe6e9e5,1.5,1.2-down/2,2.3,2.8,2.6+down,4.4);k.box(0xd2d8d5,1.5,2.6,2.3,3.4,.14,5);k.finish()}
 // --- Painted ground: grass, boundary, pitch, car park -------------------------
 const [x0,z0,x1,z1]=plan.bounds,scale=detail<1?5:9,[a,b]=plan.field.pitch,along=[b[0]-a[0],b[1]-a[1]],long=hypot(...along),dir=along.map(v=>v/long),[mx,mz]=plan.field.middle
 overlay(plan.bounds,(q,w,h)=>{
  const trace=(ring,grow=1)=>{q.beginPath();const cx=ring.reduce((n,p)=>n+p[0],0)/ring.length,cz=ring.reduce((n,p)=>n+p[1],0)/ring.length;for(const [x,z] of ring)q.lineTo(cx+(x-cx)*grow-x0,cz+(z-cz)*grow-z0);q.closePath()}
  q.scale(w/(x1-x0),h/(z1-z0));q.lineJoin=q.lineCap='round'
  // Mown strips run the same way as the pitch.
  q.save();trace(plan.field.ring);q.clip();q.globalAlpha=.84;q.translate(mx-x0,mz-z0);q.rotate(atan2(dir[1],dir[0])-PI/2)
  for(let i=-14;i<14;i++){q.fillStyle=i%2?'#6f9f4e':'#81b35c';q.fillRect(i*6.5,-100,6.6,200)}
  q.restore();q.save();q.globalAlpha=1;trace(plan.field.ring,.945);q.strokeStyle='#fbfbf2';q.lineWidth=.55;q.stroke();q.restore()
  q.save();q.translate(mx-x0,mz-z0);q.rotate(atan2(dir[1],dir[0])-PI/2);q.fillStyle='#8fc77c';q.fillRect(-1.7,-long/2-.6,3.4,long+1.2);q.fillStyle='#fff'
  for(const s of [-1,1]){const y=s*10.06;q.fillRect(-1.35,y-.06,2.7,.12);q.fillRect(-1.85,y-s*1.22-.06,3.7,.12);for(const v of [-1.35,1.25])q.fillRect(v,min(y,y-s*1.22),.1,1.22)}
  q.restore()
  const [c,d]=plan.parking.at;q.save();q.translate(c-x0,d-z0);q.rotate(plan.parking.turn);const [pw,pl]=plan.parking.size;q.fillStyle='#6b6f70';q.fillRect(0,0,pw,pl);q.fillStyle='#f4f4ee'
  for(let i=0;i<=13;i++)for(const y of [.8,pl-5.8])q.fillRect(3+i*2.8,y,.12,5);q.restore()
 },{scale,name:'Cricket field and car park'})
 ribbon(plan.path,2.6,0xd9d7cf,.13,{roughness:.9}).name='Walking path'
 // Stumps stand at each end of the pitch.
 const small=kit(T,group,metal)
 for(const s of [-1,1])for(const v of [-.11,0,.11]){const x=mx+dir[0]*s*10.06-dir[1]*v,z=mz+dir[1]*s*10.06+dir[0]*v;small.tube(0xf2e2b8,x,height(x,z)+.4,z,.03,.76)}
 // A few parked cars. Their number is only a guess.
 for(const [i,row,c] of [[1,0,0xd8dcdc],[2,0,0x2f5d8a],[4,0,0xffffff],[7,0,0x8a2f2f],[8,0,0x3a4148],[3,1,0xe7e2d2],[6,1,0x5a7a68]]){
  const [x,z]=plan.parking.place(4.4+i*2.8,row?plan.parking.size[1]-3.2:3.2),y=height(x,z)+.1,t=-plan.parking.turn-PI/2,turn=[0,t,0]
  small.box(c,x,y+.62,z,4.3,.62,1.78,turn);small.box(0x1c2a31,x,y+1.15,z,2.3,.52,1.6,turn);small.box(c,x,y+1.44,z,2,.07,1.5,turn)
  for(const u of [-1.35,1.35])for(const v of [-.86,.86])small.tube(0x14181a,x+cos(t)*u+sin(t)*v,y+.32,z-sin(t)*u+cos(t)*v,.32,.2,[PI/2,0,t])
 }
 small.finish()
 labels.push({name:plan.field.name,at:[mx,height(mx,mz)+2.4,mz],close:70})
 {const [x,z]=plan.parking.place(24,15);labels.push({name:plan.parking.name,at:[x,height(x,z)+2.6,z],close:50,tilt:1.1})}
 return labels
}
