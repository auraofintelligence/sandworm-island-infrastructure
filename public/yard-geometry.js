// Plan geometry in Studio metres, east and south. A single connected land
// polygon is deliberately passed in, never a bounding box or a union of lots.
import {contains} from './yard-plans.js'

export const distance=([x,y],[a,b])=>Math.hypot(x-a,y-b)
export const shift=([x,y],[u,v])=>[x+u,y+v]
export const relative=([x,y],[u,v])=>[x-u,y-v]
export const pathLength=path=>path.slice(1).reduce((n,p,i)=>n+distance(p,path[i]),0)
export function heading(route,centre){
 if(!(route?.length>=1)||typeof route.sample!=='function'||!Array.isArray(centre))return null
 const p=route.sample(0),q=route.sample(1)
 if(!p||!q||![p.x,p.z,q.x,q.z].every(Number.isFinite))return null
 const origin=relative([p.x,p.z],centre)
 const a=Math.atan2(q.z-p.z,q.x-p.x)
 if(![...origin,a,p.d].every(Number.isFinite)||Math.hypot(q.x-p.x,q.z-p.z)<.001)return null
 return {origin,angle:a,bearing:(a*180/Math.PI+450)%360,level:-p.d}
}
export function offset([x,z],angle,forward,side=0){
 const c=Math.cos(angle),s=Math.sin(angle)
 return [x+c*forward-s*side,z+s*forward+c*side]
}
export function rectangle(id,centre,angle,length,width){
 const at=(x,z)=>offset(centre,angle,x*length/2,z*width/2)
 return {id,centre,angle,length,width,ring:[at(-1,-1),at(1,-1),at(1,1),at(-1,1)]}
}
export function pointGap(p,a,b){
 const [x,z]=relative(p,a),[u,v]=relative(b,a)
 const k=Math.min(1,Math.max(0,(x*u+z*v)/(u*u+v*v||1)))
 return Math.hypot(x-k*u,z-k*v)
}
export const roadGap=(p,line)=>line.slice(1).reduce((n,q,i)=>Math.min(n,pointGap(p,line[i],q)),Infinity)
function cross(a,b,p){
 return (b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])
}
function segmentGap(a,b,c,d){
 if(cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0)return 0
 return Math.min(pointGap(a,c,d),pointGap(b,c,d),pointGap(c,a,b),pointGap(d,a,b))
}
export function gap(a,b,closedA=true,closedB=true){
 if(closedA&&contains(a,b[0])||closedB&&contains(b,a[0]))return 0
 let best=Infinity
 for(let i=closedA?0:1;i<a.length;i++){
  for(let j=closedB?0:1;j<b.length;j++){
   best=Math.min(best,segmentGap(a[(i+a.length-1)%a.length],a[i],b[(j+b.length-1)%b.length],b[j]))
   if(best===0)return 0
  }
 }
 return best
}
// Check each edge, including any recess between two in-bounds corners.
export function fits(ring,shape,margin=0,closed=true){
 if(!ring?.length||!shape.length||!shape.every(p=>p.every(Number.isFinite)&&contains(ring,p)))return false
 const perimeter=closed?[...shape,shape[0]]:shape
 return gap([...ring,ring[0]],perimeter,false,false)>margin
}
export function circle(centre,radius,n=32){
 // Circumscribe the tested keep-clear envelope, including between vertices.
 return Array.from({length:n},(_,i)=>offset(centre,i*2*Math.PI/n,radius/Math.cos(Math.PI/n)))
}
