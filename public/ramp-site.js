// The Amity boat ramp as it stands today, and the old ramp Luke picked for the
// barge. Metres from his reef pin: x east, z south, y above mean sea level.
// Heights come from the state's laser survey in ramp-ground.js. Positions were
// traced from the 2022 aerial photo, where one pixel is 10 cm, so treat each one
// as good to about 30 cm. docs/amity-ramp.md says how each part was read.
import {near,far,rocks} from './ramp-ground.js'

const {PI,cos,sin,min,max,abs,floor,atan2}=Math
const clamp=(x,a=0,b=1)=>max(a,min(b,x))
const reader=g=>{
 const raw=Uint8Array.from(atob(g.data),c=>c.charCodeAt(0)),v=new Int16Array(raw.buffer)
 const east=g.west+(g.cols-1)*g.step,south=g.north+(g.rows-1)*g.step
 return {east,south,in:(x,z)=>min(x-g.west,east-x,z-g.north,south-z),at(x,z){
  const a=clamp((x-g.west)/g.step,0,g.cols-1.001),b=clamp((z-g.north)/g.step,0,g.rows-1.001),i=floor(a),j=floor(b),p=a-i,q=b-j,k=j*g.cols+i
  return ((v[k]*(1-p)+v[k+1]*p)*(1-q)+(v[k+g.cols]*(1-p)+v[k+g.cols+1]*p)*q)/100
 }}
}
const close=reader(near),wide=reader(far)
// The ground or the seabed at any spot. The close survey fades into the wide one.
export function survey(x,z){
 const k=clamp(close.in(x,z)/5);return k>=1?close.at(x,z):k<=0?wide.at(x,z):close.at(x,z)*k+wide.at(x,z)*(1-k)
}
export {rocks}

// --- The public boat ramp -------------------------------------------------------
// It runs level from the car park, then falls 1 in 9 into the water.
export const publicRamp=(()=>{
 const top=[25,19.55],turn=(180-10)*PI/180,ux=cos(turn),uz=sin(turn),width=8.6,level=1.68,flat=20.8,fall=.112,length=38.6
 const at=(s,o=0)=>[top[0]+ux*s-uz*o,top[1]+uz*s+ux*o],height=s=>level-max(0,s-flat)*fall
 return {top,turn,ux,uz,width,level,flat,fall,length,at,height,
  // Metres down the ramp and metres to one side, for any spot on the ground.
  locate:(x,z)=>[(x-top[0])*ux+(z-top[1])*uz,-(x-top[0])*uz+(z-top[1])*ux],
  joints:[13.8,20.8,30.1],planks:[21.8,30]}
})()
// The ramp is drawn as its own surface, so the ground under it sits a little lower.
export const underRamp=(x,z)=>{const [s,o]=publicRamp.locate(x,z);return s>-.2&&s<publicRamp.length-.4&&abs(o)<publicRamp.width/2-.25?.16:0}
// Two rows of posts keep boats straight.
export const lanePiles=[[[-20.8,23],[-17.7,22.5],[-14.7,22],[-11.7,21.5],[-8.7,21],[-5.8,20.3]],[[-19,31.5],[-16,31],[-13.2,30.7],[-10.2,30],[-7.3,29.7],[-4.4,29.2]]]

// --- The point ------------------------------------------------------------------
// Old concrete edge along the south side, about a metre above the water.
export const oldWall=[[-28.4,18.4],[-22.4,18.3],[-17.5,17.4],[-14.6,17],[-11.6,17.3],[-9.4,17.9],[-6.6,18.4]]
// Fat dark bollards stand each side of the old ramp, about 80 cm across with a pale
// top. A rope or chain seems to join the northern four.
export const bollards=[[-20.4,2.2],[-18.6,2.4],[-15.9,3.1],[-14.1,3.4],[-24.1,6.9],[-21.6,7.8]]
export const roped=bollards.slice(0,4)
export const tyres=[[-12.6,15.4],[-12,15.1],[-12.8,16.1],[-11.9,16.7]]
// Broken slabs from older work, a few centimetres proud of the gravel.
export const slabs=[[[-15.1,-2.3],[-12,-2.6],[-11.2,-1.2],[-12.6,1.2],[-14.8,1.6]],[[-19.1,-.5],[-16.4,-.6],[-15.6,.6],[-17.2,1.4],[-18.9,1.2]],[[-9.4,-7.9],[-6.1,-8.4],[-5.4,-6.9],[-6.6,-5],[-9,-4.6]],[[-12.8,4.4],[-7.2,4.6],[-7.1,10],[-12.4,10.2]]]
// A row of flat blocks set into the gravel.
export const kerbStones=Array.from({length:6},(_,i)=>[-6.15,5+i*.93])
// Lights and power. Heights come from their shadows.
export const poles=[{x:11.6,z:5.3,tall:8.5,light:true},{x:36.9,z:-18.1,tall:11},{x:48.2,z:-58.6,tall:11}]
export const tables=[[39.5,32.4,.05],[42.4,40.4,.4],[10.6,-31.2,.1]]
// The swimming enclosure and the jetty.
export const net=[[19,44],[11,43],[4,42.6],[-3,42],[-10,41.7],[-18,41],[-23,44.5],[-27,48],[-27.6,55],[-28.4,61],[-29,67],[-22,68.6],[-14,70.2],[-6,71.8],[2,73.5],[10,75.2]]
export const jetty={from:[23,98],to:[-49,80.5],end:[-49.5,77,5.4,11],deck:2.35}
// Rock groyne beside the jetty, drawn from its shape in the survey.
export const groyne=[[4.5,79],[9,80.6],[14,82],[18.5,84.6],[21.5,88.5],[22.5,94]]

// Every rock in here is placed one by one, so no made-up ones are added.
export const mapped=(x,z)=>x>-62&&z>-49&&z<34||x>2&&x<25&&z>76&&z<97

// --- The old ramp ---------------------------------------------------------------
// Where the lift comes up. The barge backs off the old ramp straight ahead of it.
export const liftSpot={x:-6,z:8}
export const oldRamp=(()=>{
 const turn=-170*PI/180,ux=cos(turn),uz=sin(turn)
 return {turn,ux,uz,at:(r,o=0)=>[liftSpot.x+ux*r-uz*o,liftSpot.z+uz*r+ux*o],locate:(x,z)=>[(x-liftSpot.x)*ux+(z-liftSpot.z)*uz,-(x-liftSpot.x)*uz+(z-liftSpot.z)*ux]}
})()
// How steep it is now: the best straight line through the survey, from the
// bollards to four metres past the low water mark.
export const oldFall=(()=>{
 let n=0,a=0,b=0,c=0,d=0;for(let r=10;r<=29;r++){const y=survey(...oldRamp.at(r));n++;a+=r;b+=y;c+=r*r;d+=r*y}
 return -(n*d-a*b)/(n*c-a*a)
})()
// The rocks beside the old ramp, as metres along it (r), metres to one side (o,
// north is positive) and size. The gap is what a boat would have between them.
export const besideRamp=rocks.map(([x,z,size],i)=>{const [r,o]=oldRamp.locate(x,z);return {i,r,o,size}}).filter(k=>k.r>14&&k.r<36&&abs(k.o)<16)
export function gapBetween(from=21,to=35){
 const near=side=>min(...besideRamp.filter(k=>k.r>from&&k.r<to&&k.o*side>0).map(k=>abs(k.o)-k.size/2))
 return {north:near(1),south:near(-1)}
}
export const seaward=atan2(oldRamp.uz,oldRamp.ux)
