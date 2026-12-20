import {defaultCruise,checkSpeed} from './pod-speed.js'
import {tightestBend} from './tunnel-plan.js'

export const rideProfiles={
 gentle:{accel:.6,brake:.65,corner:.5},
 regular:{accel:1,brake:1,corner:1},
 brisk:{accel:1.25,brake:1.25,corner:1.1}
}
export const defaultRide={speed:defaultCruise,...rideProfiles.regular}
export const dwellSeconds=40,changeSeconds=180
export function rideKey(c){
 checkSpeed(c.speed)
 for(const k of ['accel','brake','corner']){
  if(!Number.isFinite(c[k])||c[k]<.4||c[k]>1.5)throw RangeError('Check '+k)
 }
 return [c.speed,c.accel,c.brake,c.corner].join('/')
}

// Bounds at the sampled points of one Studio section. All station markers
// are spline anchors, including the final point on a closed loop.
export function sectionShape(path,at,length){
 const nodes=path.filter(p=>p.at>=at-1e-6&&p.at<=at+length+1e-6)
 if(nodes.length<2||Math.abs(nodes.at(-1).at-nodes[0].at-length)>1e-5)throw Error('Missing station anchor')
 return nodes.map((p,i)=>({
  distance:p.at-at,
  radius:i===0||i===nodes.length-1?0:tightestBend({path:[nodes[i-1],p,nodes[i+1]]})
 }))
}

// v² = 2 a s from rest. Run forward for acceleration, backward for braking.
// Between samples solve for the speed where the two ramps meet, or cruise
// when the cap binds. Reversing the braking and acceleration rates gives
// the opposite direction over exactly the same geometry.
export function sectionMotion(nodes,settings=defaultRide,reverse=false){
 const c={...defaultRide,...settings}
 rideKey(c)
 if(nodes.length<2||nodes.some((p,i)=>!Number.isFinite(p.distance)||!(p.radius>=0)||(i>0&&p.distance<=nodes[i-1].distance)))throw RangeError('Invalid section geometry')
 const limit=c.speed/3.6
 const a=reverse?c.brake:c.accel,b=reverse?c.accel:c.brake
 const squared=nodes.map(p=>Math.min(limit*limit,c.corner*p.radius))
 squared[0]=squared[squared.length-1]=0
 for(let i=1;i<nodes.length;i++){
  const metres=nodes[i].distance-nodes[i-1].distance
  squared[i]=Math.min(squared[i],squared[i-1]+2*a*metres)
 }
 for(let i=nodes.length-2;i>=0;i--){
  const metres=nodes[i+1].distance-nodes[i].distance
  squared[i]=Math.min(squared[i],squared[i+1]+2*b*metres)
 }
 let seconds=0,peak=0,finalBrakingM=0
 for(let i=1;i<nodes.length;i++){
  const metres=nodes[i].distance-nodes[i-1].distance
  if(metres<=0)continue
  const u=squared[i-1],v=squared[i]
  const top=Math.min(limit,Math.sqrt((2*a*b*metres+b*u+a*v)/(a+b)))
  // Keep the last speed peak before a continuous stop. Skip samples
  // already on the braking ramp. In reverse the destination comes first.
  const onRamp=reverse?v>=u+2*a*metres:u>=v+2*b*metres
  if(!onRamp&&(!reverse||!finalBrakingM))finalBrakingM=top*top/(2*c.brake)
  const coast=Math.max(0,metres-(top*top-u)/(2*a)-(top*top-v)/(2*b))
  seconds+=(top-Math.sqrt(u))/a+(top-Math.sqrt(v))/b+coast/top
  peak=Math.max(peak,top)
 }
 // Five seconds of operating margin per hop, separate from platform dwell.
 return {seconds,peakKmh:Math.min(c.speed,peak*3.6),finalBrakingM,run:Math.ceil(seconds-1e-8)+5}
}
