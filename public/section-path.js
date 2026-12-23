// Side elevation in head radii. The straight middle represents the intervening
// loop. Distances, slopes, articulation and replay time are visual assumptions.
import {start,trip,cycle,finish,firstStop,ringWidth,beltMotion} from './section-cycle.js';
import {breaks,bridgeExtra} from './cutterhead-train.js';
const axis=1.24,arc=7,grade=.32,r=arc/grade,ramp=11;
const sin=Math.sin(grade),cos=Math.cos(grade);
const run=2*r*sin+ramp*cos,drop=2*r*(1-cos)+ramp*sin;
const dive=2*arc+ramp;
export const returnAt=77,landing=2*run+returnAt-2*dive;
export const stages=[
 {key:'assembly',title:'Assembled',time:0,s:-.8,copy:'The shield sits on its launch cradle. The transfer bridge links it to three gantries carrying hydraulics, pumps and power.'},
 {key:'launch',title:'Launch',time:32,s:15,copy:'The shield dives first. Each coupled gantry follows the curve while the last part of the train is still above ground.'},
 {key:'drive',title:'Underground',time:start,s:firstStop-ringWidth,copy:'The cutter turns as the train advances. Rings stay in place behind the shield. Spoil moves back along the machine belt to the suspended tunnel belt.'},
 {key:'return',title:'Breakthrough',time:finish+38,s:72.4,copy:'The cutter breaks the surface first. The rear gantries are still underground as the shield approaches the receiving cradle.'},
 {key:'cradle',title:'On the cradle',time:finish+54,s:80.2,copy:'The front of the machine is now over both saddles. The red hydraulic cylinders sit either side of the shield. The trailing equipment is still climbing out.'},
 {key:'recovery',title:'Recovered',time:finish+78,s:90,copy:'The receiving cradle carries the shield clear. The gantries follow onto the apron, leaving the lined opening behind.'}
];
export const duration=stages.at(-1).time;
function down(s){
 if(s<=0)return {x:s,y:axis,angle:0};
 if(s<arc){
   const a=s/r;
   return {x:r*Math.sin(a),y:axis-r*(1-Math.cos(a)),angle:-a}
 }
 if(s<arc+ramp)return {x:r*sin+(s-arc)*cos,y:axis-r*(1-cos)-(s-arc)*sin,angle:-grade};
 const a=(dive-s)/r;
 return {x:run-r*Math.sin(a),y:axis-drop+r*(1-Math.cos(a)),angle:-a}
}
export function track(s){
 if(s<dive)return down(s);
 if(s<=returnAt-dive)return {x:run+s-dive,y:axis-drop,angle:0};
 const p=down(returnAt-s);
 return {x:landing-p.x,y:p.y,angle:-p.angle}
}
// Two full ring cycles interrupt the time-lapse. Hold the face until the
// carrier clears the one-lane approach. Stop smoothly at each handover.
const keys=[...stages.slice(0,3),
 {time:start+trip,s:firstStop},{time:start+cycle,s:firstStop},
 {time:start+cycle+trip,s:firstStop+ringWidth},{time:finish,s:firstStop+ringWidth},
 ...stages.slice(3)];
function speed(k){
 if(k===0||k===keys.length-1)return 0;
 const a=keys[k-1],b=keys[k],c=keys[k+1];
 const v=(b.s-a.s)/(b.time-a.time),w=(c.s-b.s)/(c.time-b.time);
 return v*w?2*v*w/(v+w):0
}
export function atTime(t){
 const time=Math.max(0,Math.min(duration,t));
 const i=Math.max(0,keys.findIndex((v,i)=>i>0&&time<=v.time)-1);
 const a=keys[i],b=keys[i+1],dt=b.time-a.time,u=(time-a.time)/dt;
 const s=a.s+(b.s-a.s)*u*u*(3-2*u)+dt*u*(1-u)*((1-u)*speed(i)-u*speed(i+1));
 const stage=s<.05?0:s<27?1:s<67?2:s<79.96?3:s<88.9?4:5;
 return {s,time,stage}
}
// Two joints, one rigid body. Orient on the chord instead of bending the mesh.
export function joint(s,front,back){
 const a=track(s-front),b=track(s-back);
 return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,angle:Math.atan2(a.y-b.y,a.x-b.x)}
}

// Height of the ground line above the bottom of the cutter disc, measured
// in its own plane. The shield is a rigid chord, not tangent to the ramp.
export function faceDepth(s){
 const p=joint(s,0,breaks[1]);
 const centre=p.y+breaks[1]/2*Math.sin(p.angle);
 return 1-centre/Math.cos(p.angle)
}

// Find the first touch once on the descending part of the replay. A seek
// can then reconstruct the leading parcel without accumulating frame deltas.
export const firstContact=(()=>{
 let lo=0,hi=start;
 for(let i=0;i<40;i++){
   const mid=(hi+lo)/2;
   if(faceDepth(atTime(mid).s)>0)hi=mid;else lo=mid
 }
 return hi
})();

// The screw in cutterhead-train rises from (0.97, -0.386) to (4.519, 0.674) plus the bridge extension.
// Assume the same compressed transport speed through the chamber and screw
// as on the belt. sectionBelts measures fill from the top of that screw.
const feedLength=Math.hypot(.97,.386)+Math.hypot(4.519+bridgeExtra-.97,.674+.386);
const firstDischarge=firstContact+feedLength/beltMotion(firstContact).rate;
const dischargeAt=atTime(firstDischarge).s;
export function spoilMotion(time,s=atTime(time).s){
 const belt=beltMotion(time);
 if(time<start){
   // The clods move in world space. Include how far the mouth of the
   // screw has advanced since the first parcel passed through it.
   belt.filled=Math.max(0,(time-firstDischarge)*belt.rate+s-dischargeAt)
 }
 return belt
}
