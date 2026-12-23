import {comparison,pattern} from './mallon-production.js';

// One complete liner order per carrier. Use the same six arcs and nominal
// section as the yard trial. All 3D positions are in outer lining radii.
const trial=comparison();
export const radiusMetres=trial.outer/2;
export const ringWidth=2*trial.width/trial.outer,inner=trial.inner/trial.outer;
// Two stacks sit end to end on the carrier with a hand's width between them.
export const stackCentre=ringWidth/2+.014;
export const portal=8.15,tail=3.18,ringOffset=tail+ringWidth/2,dock=5.385;
const arcs=pattern({...trial,linerTrial:true});
export const pieces=[0,5,1,4,2,3].map((n,i)=>({
 ...arcs[n],angle:arcs[n].angle-(n>3?2*Math.PI:0),
 name:['Invert','Far lower wall','Near lower wall','Far upper wall','Near upper wall','Crown'][i],
 x:i<3?stackCentre:-stackCentre,r:.555-(2-i%3)*.14
}));
export const firstRing=48,start=60,trip=27,step=28,build=step*pieces.length;
export const cycle=trip*2+build,finish=start+2*cycle;
export const firstStop=portal+firstRing*ringWidth+tail;
const ease=u=>u<=0?0:u>=1?1:u*u*(3-2*u);
// Short acceleration ramps with a constant-speed middle. Absolute position
// makes scrubbing, reversing a seek and swapping cameras deterministic.
function journey(u){
 const a=.13;
 if(u<a)return u*u/(2*a*(1-a));
 if(u>1-a)return 1-journey(1-u);
 return (u-a/2)/(1-a)
}
export function operation(time){
 if(time<start||time>=finish)return null;
 const k=Math.floor((time-start)/cycle),t=time-start-k*cycle;
 const face=firstStop+k*ringWidth,ring=firstRing+k;
 const inbound=t<trip,outbound=t>=trip+build,working=!inbound&&!outbound;
 const u=(face-dock)*(working?1:journey((inbound?t:cycle-t)/trip));
 const elapsed=Math.min(build,Math.max(0,t-trip));
 const i=Math.min(5,Math.floor(elapsed/step)),phase=elapsed/step-i;
 const picked=phase>=.12,seated=phase>=.915;
 const placed=i+Number(seated),onboard=6-i-Number(picked);
 const action=inbound?'Delivering segments':outbound?'Returning empty':
   phase<.12?'Aligning pickup':phase<.18?'Lifting off the EV':phase<.28?'Overhead transfer':
   phase<.34?'Lowering to saddle':phase<.435?'Releasing lift':phase<.5?'Engaging pickup pin':
   phase<.61?'Drawing into shield':phase<.71?'Rotating':phase<.775?'Aligning locator pins':
   phase<.795?'Thrust shoe contact':phase<.85?'Pressing the joint':phase<.915?'Bolting':
   placed===6?'Ring closed':'Retracting';
 return {id:k+1,ring,face,u,inbound,outbound,working,i,phase,placed,onboard,action,
   inHand:picked&&!seated,elapsed,joint:jointState(phase)}
}
// Retract the two active thrust stations. The thrust model also clears
// any neighbouring shoulder that overhangs the placement path.
// Swing entirely ahead of the installed sectors before moving back onto the pins.
// The straight-sided closing piece can only slide in from there. The rams reach
// two ring lengths, which also leaves travel for digging while a ring is built.
export const axialGap=ringWidth+.028,shoeClearance=.048;
export function jointState(phase){
 const move=(a,b)=>ease((phase-a)/(b-a));
 const retract=move(.41,.59),radial=move(.71,.775),contact=move(.775,.795);
 const press=move(.795,.85),bolt=move(.85,.915);
 // From the old ring face towards the shield (+X).
 const extension=(ringWidth+axialGap+shoeClearance)*retract-shoeClearance*contact-axialGap*press;
 return {retract,radial,contact,press,bolt,extension}
}
// A short saddle separates EV unloading from the rotating erector. The
// overhead hoist must withdraw before the threaded pickup can enter.
export const saddle={x:-.66,r:.525,angle:0};
export function pickup(i,phase){
 const part=pieces[i],joint=jointState(phase);
 const move=(a,b)=>ease((phase-a)/(b-a));
 const park=-1.44,stack=ringOffset-dock+part.x;
 const hoist={
   angle:0,
   x:park+(stack-park)*move(0,.053)+(saddle.x-stack)*move(.18,.28)+(park-saddle.x)*move(.375,.435),
   r:.106+(part.r-.106)*move(.053,.12)+(.207-part.r)*move(.12,.18)
    +(saddle.r-.207)*move(.28,.34)+(.106-saddle.r)*move(.34,.375)
 };
 const x=saddle.x*(move(.435,.473)-move(.545,.61))+axialGap*(move(.545,.61)-joint.press);
 const r=.415+(saddle.r-.415)*move(.473,.5)+(.36-saddle.r)*move(.5,.545)
   +.295*move(.563,.61)+.345*joint.radial-.252*move(.915,.95)-.333*move(.985,1);
 const angle=part.angle*(move(.61,.71)-move(.95,.985));
 const segment=phase<.34?hoist:phase<.5?saddle:{x,r,angle};
 return {x,r,angle,hoist,segment}
}
// Stop feeding the short belt during erection. Old material clears the
// transfer drum and long belt. On restart a new front runs back to the portal.
export function beltMotion(t){
 const rate=1.65,drain=27;
 let seconds=t,empty=0,filled=Infinity;
 for(const k of [0,1]){
   const stop=start+k*cycle+trip,resume=stop+build+trip;
   if(t<stop)break;
   seconds-=Math.max(0,Math.min(t,resume)-stop-drain);
   empty=t<resume?(t-stop)*rate:0;
   filled=t<resume?Infinity:(t-resume)*rate
 }
 return {seconds,rate,empty,filled}
}
