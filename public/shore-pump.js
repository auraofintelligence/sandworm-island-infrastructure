// One pump on the shore line as a site of its own, so the full pump scene runs at
// every one of them. It is made from the plan each time, so a pump or a line that
// someone moves brings its ground, pipe, sums and animation along. Metres from the
// lid: x east, z south. sand-pump-3d.js draws it with the shore line's own survey.
import {strip,shore,bushLine,roofs,trees,ground,beachAt,shoreName} from './shore-line.js'

const {max,min,round,floor,abs,atan2,cos,PI}=Math
// The redrawn photo at 25 cm a pixel, in squares 128 m across. Only squares near
// the shore exist.
export const square=128
export const squares=new Set('8-1 9-1 10-1 11-1 12-1 5-2 6-2 7-2 8-2 9-2 10-2 11-2 12-2 13-2 14-2 0-3 1-3 2-3 3-3 4-3 5-3 6-3 7-3 8-3 9-3 10-3 11-3 12-3 13-3 14-3 15-3 0-4 1-4 2-4 3-4 4-4 5-4 6-4 7-4 8-4 9-4 10-4 11-4 12-4 13-4 14-4 15-4 16-4 0-5 1-5 2-5 3-5 4-5 5-5 6-5 7-5 8-5 12-5 13-5 14-5 15-5 16-5 17-5 0-6 1-6 2-6 3-6 4-6 5-6 13-6 14-6 15-6 16-6 17-6 18-6 0-7 1-7 14-7 15-7 16-7 17-7 18-7'.split(' '))
const folder='images/coast-works/',shape=.825
// Colour of the open water every 200 m from 600 m west of the origin, off the photo.
const sea=[0x273933,0x47685a,0x5a796a,0x5e7c6d,0x657f6e,0x6c8672,0x668270,0x5b796a,0x547465,0x5b7d6e,0x5a7d6f,0x5c8073]
const wrap=a=>a-2*PI*round(a/(2*PI))

// A window on the photo, `width` metres across, slid until it is inside the strip.
function pane(x,z,width){
 const height=width*shape;x=max(strip.west+width/2,min(strip.west+strip.width-width/2,x));z=max(strip.north+height/2,min(strip.north+strip.height-height/2,z))
 return {x,z,width,height,west:x-width/2,north:z-height/2}
}
export const squaresIn=w=>{const out=[];for(let j=floor((w.north-strip.north)/square);j<=floor((w.north+w.height-strip.north-.01)/square);j++)for(let i=floor((w.west-strip.west)/square);i<=floor((w.west+w.width-strip.west-.01)/square);i++)if(squares.has(i+'-'+j))out.push([i,j]);return out}
const picture=url=>new Promise((done,fail)=>{const m=new Image();m.onload=()=>done(m);m.onerror=fail;m.src=url})
// The close photo, put together from its squares. The small whole photo goes under
// them, so a missing square is only softer. A little grain hides the soft pixels.
async function closeUp(w,small){
 const scale=min(7,1500/w.width),c=document.createElement('canvas'),g=c.getContext('2d');c.width=round(w.width*scale);c.height=round(w.height*scale);g.imageSmoothingQuality='high'
 const [under,...tops]=await Promise.all([picture(small),...squaresIn(w).map(async([i,j])=>[await picture(folder+'shore/'+i+'-'+j+'.webp'),i,j])].map(p=>p.catch(()=>null)))
 if(under)g.drawImage(under,(strip.west-w.west)*scale,(strip.north-w.north)*scale,strip.width*scale,strip.height*scale)
 for(const t of tops)if(t){const [m,i,j]=t;g.drawImage(m,(strip.west+i*square-w.west)*scale,(strip.north+j*square-w.north)*scale,square*scale+.6,square*scale+.6)}
 const n=192,noise=document.createElement('canvas'),k=noise.getContext('2d');noise.width=noise.height=n
 const grain=k.createImageData(n,n);for(let i=0;i<n*n;i++){const v=Math.random()<.5?0:255;grain.data.set([v,v,v,Math.random()*20],i*4)}k.putImageData(grain,0,0)
 g.fillStyle=g.createPattern(noise,'repeat');g.fillRect(0,0,c.width,c.height);return c
}

const made=new WeakMap()
export function pumpSite(plan,n){
 if(!made.has(plan))made.set(plan,new Map());const all=made.get(plan);if(all.has(n))return all.get(n)
 const cap=plan.caps[n-1];if(!cap)throw Error('No pump '+n+' on the shore line')
 const {x:X,z:Z,outlet:o}=cap,{line}=plan,local=([x,z])=>[x-X,z-Z],move=w=>({...w,x:w.x-X,z:w.z-Z,west:w.west-X,north:w.north-Z})
 const out=local([o.x,o.z]),width=max(150,abs(out[0])+56,(abs(out[1])+56)/shape),near=pane(X+out[0]*.56,Z+out[1]*.56,width),far=pane(X+out[0]*.6,Z+out[1]*.6,width+210)
 const whole={west:strip.west-X,north:strip.north-Z,width:strip.width,height:strip.height},small=folder+'shore-strip-small.jpg'
 const inside=(w,x,z,m=0)=>x>w.west+m&&x<w.west+w.width-m&&z>w.north+m&&z<w.north+w.height-m
 // The tunnel runs straight through. Loads come from the ocean side and carriers
 // leave towards Toompany. The cutaway opens the half that faces away from the pipe.
 const ahead=atan2(cap.dz,cap.dx),seaward=atan2(out[1],out[0]),open=cos(ahead-seaward)<=0?ahead:ahead+PI
 const drift=[];for(let s=o.s+2;s>8&&o.s-s<250;s-=13){const p=beachAt(s),x=p.x-p.dz*4,z=p.z+p.dx*4;if(!inside(far,x,z,14))break;drift.push(local([x,z]))}
 const site={
  key:'pump-'+n,name:'Pump '+n,n,cap,plan,X,Z,through:{from:ahead,to:ahead+PI},outlet:out,
  // A heading as the tunnel arrives, like arrival() gives for the two stations.
  tunnel:{angle:open+PI},look:seaward+wrap(open-seaward)/2,
  survey:(x,z)=>ground(x+X,z+Z),water:sea[max(0,min(sea.length-1,round((X+out[0]+600)/200)))],
  near:{...move(near),file:()=>closeUp(near,small)},far:{...move(far),file:small,photo:whole},
  shore:[['beach',shore.map(local)]],bush:bushLine.map(local),land:[[shore.at(-1)[0]-X,830-Z],[shore[0][0]-X,830-Z]],
  roofs:roofs.filter(r=>r.every(([x,z])=>inside(far,x,z,3))).map(r=>r.map(local)),
  trees:trees.filter(([x,z])=>inside(far,x,z,2)).map(local),drift,
  // The line on the map, for as far as this scene shows it.
  route:line.path.filter((p,i)=>i%4===0&&inside(far,p.x,p.z,3)).map(p=>[p.x-X,p.z-Z,p.s-cap.s]),
  // Pumps close enough to be in the picture.
  nearby:plan.caps.filter(c=>c.n!==n&&inside(far,c.x,c.z,18)).map(c=>({n:c.n,pump:c.pump,x:c.x-X,z:c.z-Z,y:c.y})),
  line:shoreName
 }
 all.set(n,site);return site
}
