import {profile} from './station-profile.js';
import {highCube,sweptFit} from './station-sweep.js';
const loaded=highCube.body+profile.carrier;
// Metres. Increasing stationing heads towards Sandy Screen. The two ends
// are local continuation tangents, not a completed route to either stop.
export const junner=Object.freeze({
 x:62,z:-34,half:45,radius:150,transition:24,tail:36,
 diameter:4.30,spacing:4.50,railDrop:loaded/2,edge:1.36,pivots:8.6
});
const {x,z,half,radius:R,transition:L,tail}=junner;
export const routeFit=sweptFit({width:highCube.width,height:loaded,radius:junner.diameter/2},R,junner.pivots,junner.railDrop);
const turn=R*Math.PI/2+L;
export const extent=half+turn+tail;
// Integral of heading along a transition with curvature increasing from
// zero to 1/R. Use the reflected transition on the way out of the curve.
function spiral(s){
 let u=0,v=0;
 for(let i=0;i<=16;i++){
   const t=s*i/16,angle=t*t/(2*L*R),w=(i===0||i===16?1:i%2?4:2)*s/48;
   u+=w*Math.sin(angle);v+=w*Math.cos(angle)
 }
 return [u,v]
}
const [u,v]=spiral(L),theta=L/(2*R);
const cx=u+R*Math.cos(theta),cz=v-R*Math.sin(theta),end=cx+cz;
function arm(s){
 if(s<=0)return [0,s];
 if(s>=turn)return [end+s-turn,end];
 if(s<L)return spiral(s);
 if(s>turn-L){const [a,b]=spiral(turn-s);return [end-b,end-a]}
 const angle=(s-L/2)/R;
 return [cx-R*Math.cos(angle),cz+R*Math.sin(angle)]
}
export function railAt(m){
 const [a,b]=arm(Math.abs(m)-half);
 return [x+a,z-(m<0?-1:1)*(half+b)]
}
export const alignment=[];
const n=Math.ceil(extent);
for(let i=-n;i<=n;i++)alignment.push(railAt(i*extent/n));

// Solve for two pivots separated by a rigid chord, not equal arc length.
export function carrierAt(m,span=junner.pivots){
 let h=span/2;
 for(let i=0;i<4;i++){
   const [a,b]=railAt(m-h),[c,d]=railAt(m+h);
   h*=span/Math.hypot(c-a,d-b)
 }
 const rear=railAt(m-h),front=railAt(m+h);
 const [a,b]=rear,[c,d]=front;
 const dx=(c-a)/span,dz=(d-b)/span;
 return {rear,front,at:(along,side=0)=>[(a+c)/2+dx*along-dz*side,(b+d)/2+dz*along+dx*side]}
}
// Closest horizontal section of the bore to each point of the moving box.
// Project onto the local tangent and refine against the exact transitions.
export function gapAt(m,pose=carrierAt(m)){
 let widest=0;
 for(let i=-8;i<=8;i++)for(const side of [-1,1]){
   const s=routeFit.length*i/16,[a,b]=pose.at(s,side*routeFit.width/2);
   let station=m+s;
   for(let k=0;k<3;k++){
     const [cx,cz]=railAt(station),[tx,tz]=railAt(station+.01),[ux,uz]=railAt(station-.01);
     station+=((a-cx)*(tx-ux)+(b-cz)*(tz-uz))/.02
   }
   const [px,pz]=railAt(station);
   widest=Math.max(widest,Math.hypot(a-px,b-pz))
 }
 return routeFit.radius-Math.hypot(widest,Math.max(routeFit.railDrop,routeFit.height-routeFit.railDrop))
}
// The government plan is rotated relative to the aerial. Approximate
// registration at the Junner St roundabout. No vertical survey implied.
const bearing=26*Math.PI/180,co=Math.cos(bearing),si=Math.sin(bearing);
export function toGeo(a,b){
 const X=a-(836-480)/3.2,Z=b-(965-1161)/3.2;
 return [153.40208+(si*X+co*Z)/(111195.08*Math.cos(27.5*Math.PI/180)),-27.502435+(co*X-si*Z)/111195.08]
}
