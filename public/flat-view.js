// One way to move around a flat map drawn on a canvas. The map works out its own fit,
// then draws `k` times closer, moved `x` and `y` pixels from the middle.
//   Drag slides. Scroll or pinch zooms to the pointer. Double-click or double-tap goes
//   closer. Arrow keys, plus, minus and Home work too.
// The buttons are the ones every 3D scene has. See scene-controls.js.
// `least` below 1 lets people step back past the fit. `roam` is how many pictures past the
// edge they may slide.
import {zoomButtons} from './scene-controls.js'
const {min,max,hypot,exp}=Math
export function flatView(canvas,{changed=()=>{},least=1,most=12,roam=0,buttons=canvas.parentElement,active=()=>true}={}){
 let k=1,x=0,y=0,tapped=null,moved=0
 const points=new Map(),limit=(v,a)=>max(-a,min(a,v)),stop=new AbortController(),on=(t,f,o={})=>canvas.addEventListener(t,f,{signal:stop.signal,...o})
 const w=()=>canvas.clientWidth,h=()=>canvas.clientHeight
 const box=zoomButtons(buttons,f=>zoom(1/f),()=>home()),tip=document.createElement('span')
 tip.className='mapHint';tip.textContent=globalThis.matchMedia?.('(pointer: coarse)').matches?'Pinch to zoom':'Scroll to zoom';buttons.append(tip)
 // Never slide the map right out of its own frame.
 function keep(){const past=max(0,k-1)/2+roam*k;x=limit(x,w()*past);y=limit(y,h()*past);buttons.classList.toggle('y3Closer',k>1.02||k<.98||hypot(x,y)>24);changed()}
 // `px` and `py` are pixels from the middle of the picture.
 function zoom(f,px=0,py=0){const next=max(least,min(most,k*f)),d=next/k;x=px-(px-x)*d;y=py-(py-y)*d;k=next;keep()}
 function home(){k=1;x=y=0;keep()}
 const from=e=>{const b=canvas.getBoundingClientRect();return [e.clientX-b.left-b.width/2,e.clientY-b.top-b.height/2]}
 const middle=()=>{const [a,b=a]=points.values();return {x:(a[0]+b[0])/2,y:(a[1]+b[1])/2,d:hypot(a[0]-b[0],a[1]-b[1])}}
 on('pointerdown',e=>{if(!active()||points.size>1)return;canvas.setPointerCapture(e.pointerId);points.set(e.pointerId,from(e));if(points.size===1)moved=0})
 on('pointermove',e=>{
  if(!points.has(e.pointerId))return
  const was=middle();points.set(e.pointerId,from(e));const now=middle()
  moved+=hypot(now.x-was.x,now.y-was.y);x+=now.x-was.x;y+=now.y-was.y
  if(was.d>8&&now.d>8){moved+=99;zoom(now.d/was.d,now.x,now.y)}else keep()
 })
 const lift=e=>{
  if(!points.delete(e.pointerId)||e.type!=='pointerup'||e.pointerType==='mouse'||moved>14||points.size)return
  const at=from(e),now=performance.now()
  if(tapped&&now-tapped[2]<330&&hypot(at[0]-tapped[0],at[1]-tapped[1])<28){tapped=null;zoom(2.2,...at)}else tapped=[...at,now]
 }
 for(const t of ['pointerup','pointercancel','lostpointercapture'])on(t,lift)
 on('dblclick',e=>{if(active()&&e.pointerType!=='touch'){e.preventDefault();zoom(2.2,...from(e))}})
 on('wheel',e=>{if(!active())return;e.preventDefault();const lines=e.deltaMode===1?16:e.deltaMode===2?200:1;zoom(exp(-max(-.4,min(.4,e.deltaY*lines*(e.ctrlKey?.01:.0014)))),...from(e))},{passive:false})
 on('keydown',e=>{
  if(!active()||e.altKey||e.ctrlKey||e.metaKey)return
  const step={ArrowLeft:[50,0],ArrowRight:[-50,0],ArrowUp:[0,50],ArrowDown:[0,-50]}[e.key]
  if(step){x+=step[0];y+=step[1];keep()}
  else if(e.key==='+'||e.key==='=')zoom(1.4)
  else if(e.key==='-')zoom(1/1.4)
  else if(e.key==='Home')home()
  else return
  e.preventDefault()
 })
 canvas.style.touchAction='none'
 return {zoom,home,box,get k(){return k},get x(){return x},get y(){return y},dispose(){stop.abort();box.remove();tip.remove()}}
}
