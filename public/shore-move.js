// Moving a pump along the shore line, or bending the line itself. The rules sit here
// so tests can check them without a screen. createDraft draws the line while it
// moves. The full scene is built again once the visitor has finished. Metres from
// the shore line's origin: x east, z south.
import {home,makeLine,capPlan,bendOf,houseOn,treesOn,nearestPumps,strip,ground,pointAlong,lineColour} from './shore-line.js'
import {pumpPlan} from './sand-pump.js'
import {pumpSite} from './shore-pump.js'

const {max,min,round,exp}=Math
// First guesses. Closer than this to a house, or a tighter bend, and the page says so.
// The line cannot leave the trees at all, or run off the photo.
export const limits={house:20,bend:250,trees:15,above:.5}
const inside=({control})=>control.every(([x,z])=>x>strip.west+15&&x<strip.west+strip.width-15&&z>strip.north+45&&z<strip.north+strip.height-12)
const fits=line=>inside(line)&&treesOn(line).d>=limits.trees
// How much the points around a grip come along with it, in metres of line. Moving one
// point alone would put a kink in the tunnel.
const reach=260

// The line with one grip dragged to a new spot. If that is too far out, it stops
// where the trees do. The first grip is Toompany, which stays where it is.
export function bendLine(line,i,x,z){
 const g=line.grips[i];if(!g||!i)return line
 const share=line.grips.map((q,j)=>j?exp(-(((pointAlong(line,q.x,q.z)-pointAlong(line,g.x,g.z))/reach)**2)):0),sum=share.reduce((n,w,j)=>n+w*g.pull[j],0)
 const at=k=>makeLine(line.control.map((p,j)=>[p[0]+(x-g.x)*k*share[j]/sum,p[1]+(z-g.z)*k*share[j]/sum])),whole=at(1)
 if(fits(whole))return whole
 let low=0,high=1;for(let n=0;n<7;n++){const mid=(low+high)/2;if(fits(at(mid)))low=mid;else high=mid}
 return low?at(low):line
}
// How far along the line a pump lands when it is dragged to a spot, as a share of
// the length. It stops short of the pumps either side.
export function slidePump(plan,n,x,z){
 const {line,caps}=plan,s=pointAlong(line,x,z),low=(caps[n-2]?.s??-nearestPumps+14)+nearestPumps,high=(caps[n]?.s??line.length+nearestPumps-14)-nearestPumps
 return max(low,min(high,s))/line.length
}
// What a visitor needs to know about a line, with the spots that need another look.
export function lineReport(plan){
 const {line}=plan,house=houseOn(line),bend=bendOf(line),trees=treesOn(line),low=plan.lowest,faults=[],spot=(s,text)=>{const p=line.lineAt(s);faults.push({x:p.x,z:p.z,text})}
 if(house.d<limits.house)spot(house.s,house.d<1?'Runs under a house':'Only '+round(house.d)+' m from a house')
 if(bend.r<limits.bend)spot(bend.s,'Tight bend, '+round(bend.r)+' m')
 if(low.above<limits.above)spot(low.s,'Pump '+low.n+' is too low')
 return {length:line.length,house,bend,trees,faults,own:line!==home}
}
export function pumpReport(plan,n){
 const cap=plan.caps[n-1],{motor}=pumpPlan(pumpSite(plan,n));return {cap,pipe:cap.outlet.length,motor,house:cap.house,trees:cap.edge,above:cap.above}
}

export function createDraft(T){
 const group=new T.Group();group.name='The line while it moves';group.visible=false
 const skin=(color,opacity=1)=>new T.MeshBasicMaterial({color,transparent:true,opacity,depthTest:false,depthWrite:false}),dark=skin(0x06222b,.8),green=skin(lineColour),orange=skin(0xff9b52),red=skin(0xff5d52)
 class Along extends T.Curve{constructor(points){super();this.spots=points}getPoint(u,out=new T.Vector3()){const k=max(0,min(1,u))*(this.spots.length-1),i=min(this.spots.length-2,Math.floor(k)),[a,b]=[this.spots[i],this.spots[i+1]],f=k-i;return out.set(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f)}}
 const lift=(x,z)=>max(0,ground(x,z))+1.5,made=[]
 const tube=(points,r,material,order,n)=>{const m=new T.Mesh(new T.TubeGeometry(new Along(points),n,r,6),material);m.renderOrder=order;m.frustumCulled=false;group.add(m);made.push(m)}
 // `plan` can leave out the pipes while a finger is still moving.
 function show(line,caps=[],faults=[]){
  for(const m of made){group.remove(m);m.geometry.dispose()}made.length=0
  const path=Array.from({length:160},(_,i)=>{const p=line.lineAt(line.length*i/159);return [p.x,lift(p.x,p.z),p.z]})
  tube(path,3.6,dark,20,200);tube(path,2.3,green,21,200)
  for(const c of caps){const o=c.outlet,at=k=>{const x=c.x+(o.x-c.x)*k,z=c.z+(o.z-c.z)*k;return [x,lift(x,z),z]};tube([at(0),at(1)],c.pump?2.6:1.4,dark,20,1);tube([at(0),at(1)],c.pump?1.6:.6,orange,21,1)}
  for(const f of faults){const m=new T.Mesh(new T.TorusGeometry(20,2.4,6,40).rotateX(Math.PI/2),red);m.position.set(f.x,lift(f.x,f.z),f.z);m.renderOrder=22;m.frustumCulled=false;group.add(m);made.push(m)}
 }
 return {group,show,lift}
}
