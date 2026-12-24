// One way to move around every 3D scene on the site. Give it the scene's own
// camera state and it handles mouse, touch, pen and keyboard.
//   Drag turns. Scroll or pinch zooms to whatever is under the pointer.
//   Two fingers, right-drag or shift-drag slide the view.
//   Double-click or double-tap flies to that spot. Home puts the view back.
// A scene needs a point it looks at (`centre`) and a size it can scale: a
// camera distance, or the height of an orthographic frame.
const {hypot,abs,exp,max,min,sign}=Math
const limit=(v,a,b)=>max(a,min(b,v))
const calm=()=>globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches

// Zoom about a point. It stays put on screen, for both kinds of camera.
export function zoomAbout(centre,point,k){centre.sub(point).multiplyScalar(k).add(point);return centre}
// Only what a person can see counts: no hidden parts, no cut-away halves.
const seen=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true}
// Some scenes cut a wedge: there a point stays if any one plane keeps it.
export const kept=hit=>[].concat(hit.object.material).every(m=>{
 const planes=m.clippingPlanes||[],inside=p=>p.distanceToPoint(hit.point)>=-1e-4
 return !planes.length||(m.clipIntersection?planes.some(inside):planes.every(inside))
})
export function pickPoint(T,camera,root,centre,x,y,skip=()=>false){
 const ray=new T.Raycaster();ray.setFromCamera({x,y},camera)
 const list=[];root?.traverseVisible(o=>{if(o.isMesh&&!skip(o)&&(!o.isInstancedMesh||o.count)&&o.material.opacity!==0)list.push(o)})
 for(const o of list)if(o.isInstancedMesh)o.computeBoundingSphere()
 const hit=ray.intersectObjects(list,false).find(h=>seen(h.object)&&kept(h))
 if(hit)return hit.point.clone()
 // Open sky: use the depth of the point the scene already looks at.
 const away=camera.getWorldDirection(new T.Vector3()),plane=new T.Plane().setFromNormalAndCoplanarPoint(away,centre)
 return ray.ray.intersectPlane(plane,new T.Vector3())||centre.clone()
}
// The same three buttons on every scene and flat map: closer, further, start again.
export function zoomButtons(host,zoom,home){
 const box=document.createElement('div');box.className='sceneZoom'
 box.style.cssText='position:absolute;right:9px;top:50%;transform:translateY(-50%);z-index:4;display:grid;gap:6px'
 box.setAttribute('role','group');box.setAttribute('aria-label','Zoom')
 for(const [text,name,go] of [['+','Zoom in',()=>zoom(.7)],['−','Zoom out',()=>zoom(1/.7)],['⟲','Reset view',home]]){
  const b=document.createElement('button');b.type='button';b.textContent=text;b.title=name;b.setAttribute('aria-label',name)
  b.style.cssText='width:42px;height:42px;min-height:42px;padding:0;border:1px solid #9fd8cf77;border-radius:12px;background:#0b2a35e6;color:#fff;font:700 21px/1 system-ui;cursor:pointer';b.onclick=go;box.append(b)
 }
 host.append(box);return box
}
// options: camera, centre, root(), scale(k) → the factor really applied,
// turn(dx,dy) in pixels, unit() → scene length of one pixel at the centre,
// changed(), home(), and optionally start(), active(), skip(mesh), keys: false,
// pans() → true while the scene is a flat map, so a plain drag slides it,
// buttons (a host element) and read(), which copies the scene's state into `centre`.
// A scene that works out its own middle each frame passes that as `base` instead
// of `centre`, adds `controls.offset` to it, and calls controls.reset() for a new view.
// `page: true` suits a small model in a long page: the page still scrolls.
export function sceneControls(T,canvas,options){
 const {camera,base,root,scale,turn,unit,home,start=()=>{},active=()=>true,pans=()=>false,skip,buttons,keys=true,page=false}=options
 const offset=new T.Vector3(),centre=options.centre||new T.Vector3()
 const read=()=>{if(base)centre.copy(base).add(offset);else options.read?.()}
 const changed=()=>{if(base)offset.copy(centre).sub(base);options.changed()}
 const points=new Map(),abort=new AbortController(),on=(t,f,o={})=>canvas.addEventListener(t,f,{signal:abort.signal,...o})
 let anchor=null,anchorAt=[0,0,0],flight=0,moved=0,tapped=null,sliding=false
 const ndc=(x,y)=>{const b=canvas.getBoundingClientRect();return [(x-b.left)/b.width*2-1,1-(y-b.top)/b.height*2]}
 // Keep one anchor through a run of wheel steps, so the view does not hop.
 function under(x,y,now=performance.now()){
  if(!anchor||now-anchorAt[2]>350||hypot(x-anchorAt[0],y-anchorAt[1])>8)anchor=pickPoint(T,camera,root(),centre,...ndc(x,y),skip)
  anchorAt=[x,y,now];return anchor
 }
 const stop=()=>{if(flight)cancelAnimationFrame(flight);flight=0}
 const touch=()=>{stop();start()}
 function zoom(k,x,y){
  read()
  const point=x===undefined?centre.clone():under(x,y),done=scale(k)
  zoomAbout(centre,point,done);changed();return done
 }
 function slide(dx,dy){
  read()
  const u=unit(),e=camera.matrixWorld.elements
  for(const [i,a] of ['x','y','z'].entries())centre[a]+=(-dx*e[i]+dy*e[4+i])*u
  anchor=null;changed()
 }
 // Glide until a point is in the middle, `k` times closer or further.
 function fly(point,k=.45){
  touch();read();anchor=null
  const from=centre.clone(),to=point.clone();let gone=1,began=0
  const at=t=>{const e=t*t*(3-2*t),want=k**e;gone*=scale(want/gone);centre.lerpVectors(from,to,e);changed()}
  if(calm()){at(1);return}
  const step=now=>{began||=now;const t=min(1,(now-began)/420);at(t);flight=t<1?requestAnimationFrame(step):0}
  flight=requestAnimationFrame(step)
 }
 const spot=(x,y)=>{read();fly(pickPoint(T,camera,root(),centre,...ndc(x,y),skip))}
 const middle=()=>{const [a,b]=points.values();return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:hypot(a.x-b.x,a.y-b.y)}}
 on('pointerdown',e=>{
  if(!active()||points.size>1)return
  touch();canvas.focus?.({preventScroll:true});canvas.setPointerCapture(e.pointerId);points.set(e.pointerId,{x:e.clientX,y:e.clientY})
  sliding=e.button===1||e.button===2||e.shiftKey||e.ctrlKey||e.metaKey;anchor=null
  if(points.size===1)moved=0
 })
 on('pointermove',e=>{
  const old=points.get(e.pointerId);if(!old||!active())return
  const dx=e.clientX-old.x,dy=e.clientY-old.y
  if(points.size===2){
   const was=middle();old.x=e.clientX;old.y=e.clientY;const now=middle()
   moved+=99;slide(now.x-was.x,now.y-was.y)
   if(was.d>8&&now.d>8){camera.updateMatrixWorld();anchor=anchor||null;zoom(was.d/now.d,now.x,now.y)}
   return
  }
  old.x=e.clientX;old.y=e.clientY;moved+=abs(dx)+abs(dy)
  if(sliding||pans())slide(dx,dy);else turn(dx,dy)
 })
 const lift=e=>{
  if(!points.delete(e.pointerId))return
  anchor=null
  if(e.type!=='pointerup'||e.pointerType==='mouse'||moved>14||points.size)return
  const now=performance.now()
  if(tapped&&now-tapped[2]<330&&hypot(e.clientX-tapped[0],e.clientY-tapped[1])<28){tapped=null;spot(e.clientX,e.clientY)}
  else tapped=[e.clientX,e.clientY,now]
 }
 for(const t of ['pointerup','pointercancel','lostpointercapture'])on(t,lift)
 on('dblclick',e=>{if(active()&&e.pointerType!=='touch'){e.preventDefault();if(!flight)spot(e.clientX,e.clientY)}})
 on('contextmenu',e=>{if(active())e.preventDefault()})
 on('wheel',e=>{
  // Small models inside a long page leave scrolling alone until they are clicked.
  if(!active()||page&&!e.ctrlKey&&document.activeElement!==canvas)return
  e.preventDefault();touch()
  const lines=e.deltaMode===1?16:e.deltaMode===2?200:1
  // A trackpad pinch arrives as a wheel with ctrl held, in smaller steps.
  zoom(exp(limit(e.deltaY*lines*(e.ctrlKey?.01:.0014),-.4,.4)),e.clientX,e.clientY)
 },{passive:false})
 if(keys)on('keydown',e=>{
  if(!active()||e.altKey||e.ctrlKey||e.metaKey)return
  const step={ArrowLeft:[1,0],ArrowRight:[-1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key]
  if(step){touch();if(e.shiftKey||pans())slide(step[0]*40,step[1]*40);else turn(step[0]*14,step[1]*-12)}
  else if(e.key==='+'||e.key==='='){touch();zoom(.8)}
  else if(e.key==='-'){touch();zoom(1.25)}
  else if(e.key==='Home'){touch();home()}
  else return
  e.preventDefault()
 })
 if(buttons)zoomButtons(buttons,k=>{touch();zoom(k)},()=>{touch();home()})
 canvas.style.touchAction=page?'pan-y':'none'
 return {zoom,slide,fly,spot,stop,offset,reset(){stop();offset.set(0,0,0)},get flying(){return !!flight},dispose(){stop();abort.abort()}}
}
// Keep the zoom buttons in the part of the picture that other panels leave free.
export function seatZoom(host,{top=0,low=0}={}){
 const box=host.querySelector('.sceneZoom');if(!box)return
 const h=host.clientHeight,y=Math.round(top+(h-top-low)/2)+'px';if(box.style.top!==y)box.style.top=y
 box.style.gridTemplateColumns=h-top-low<150?'repeat(3,auto)':''
}
export const hint=()=>globalThis.matchMedia?.('(pointer: coarse)').matches?'Drag to turn · Pinch to zoom · Two fingers to slide · Double-tap to go closer':'Drag to turn · Scroll to zoom · Right-drag to slide · Double-click to go closer'
