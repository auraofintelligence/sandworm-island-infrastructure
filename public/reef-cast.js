// One shape for the Mallon casting racks, Amity plans and inspection view.
// Metres in the original rack frame. Ring radii run to the tube centrelines.
import {sceneControls} from './scene-controls.js'
const rings=[[.55,1.64],[2.78,.91]],tube=.135
const ribs=Array.from({length:6},(_,n)=>{
 const a=n*Math.PI/3
 return [[1.6*Math.cos(a),.56,1.6*Math.sin(a)],[.92*Math.cos(a+.22),2.74,.92*Math.sin(a+.22)]]
})
export const reefCast={rings,ribs,tube,ribRadius:.237,diameter:2*rings[0][1]*(1+tube),colour:0xe1d6c2}
export const ringGeometry=T=>new T.TorusGeometry(1,tube,6,24)

// Draw the same two rings and twisted ribs in plan. All dimensions scale
// with the pad, irrespective of the pitch of the staging bays.
export function drawCastSymbol(ctx,x,y){
 ctx.save()
 ctx.translate(x,y)
 ctx.strokeStyle='#f2e7d4'
 ctx.lineWidth=reefCast.ribRadius*2
 ctx.beginPath()
 for(const [a,b] of ribs){ctx.moveTo(a[0],a[2]);ctx.lineTo(b[0],b[2])}
 ctx.stroke()
 for(const [,r] of rings){
  ctx.lineWidth=2*r*tube
  ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.stroke()
 }
 ctx.restore()
}

export function makeCast(T){
 const block=new T.Group(),torus=ringGeometry(T),cylinder=new T.CylinderGeometry(1,1,1,20)
 const concrete=new T.MeshStandardMaterial({color:reefCast.colour,roughness:.77,metalness:.09})
 for(const [y,r] of rings){
  const mesh=new T.Mesh(torus,concrete)
  mesh.rotation.x=Math.PI/2;mesh.scale.setScalar(r);mesh.position.y=y
  block.add(mesh)
 }
 for(const [a,b] of ribs){
  const mesh=new T.Mesh(cylinder,concrete),v=new T.Vector3(...b).sub(new T.Vector3(...a))
  mesh.position.set(...a).addScaledVector(v,.5)
  mesh.scale.set(reefCast.ribRadius,v.length(),reefCast.ribRadius)
  mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize())
  block.add(mesh)
 }
 return block
}

// A small, on-demand viewer. Defer GPU allocation until the yard is visible.
export function attachCast(canvas,T){
 let visible=false,frame=0,angle=.24,tilt=.42,renderer,scene,block,closer=1
 const camera=T&&new T.OrthographicCamera(),base=T&&new T.Vector3(0,1.5,0)
 const flat=canvas.getContext('2d')
 canvas.tabIndex=0
 canvas.style.touchAction='pan-y'
 canvas.style.cursor='grab'
 canvas.style.background='radial-gradient(ellipse at 45% 45%,#204b50,#071e27)'
 if(!canvas.hasAttribute('aria-label'))canvas.setAttribute('aria-label','Cast reef block. Drag or use the arrow keys to rotate.')
 function setup(){
  // Keep the visible canvas available for a software projection if creation
  // of a WebGL context fails or the browser reclaims one while hidden.
  renderer=null
  if(!T)return
  try{
   const surface=document.createElement('canvas')
   const context=surface.getContext('webgl2',{antialias:true,alpha:true})
   if(!context)return
   renderer=new T.WebGLRenderer({canvas:surface,context,alpha:true,antialias:true})
  }catch{return}
  scene=new T.Scene()
  block=makeCast(T)
  const sun=new T.DirectionalLight(0xffdfa9,2.5),rim=new T.DirectionalLight(0x8beee7,1.6)
  sun.position.set(-4,6,3);rim.position.set(3,2,-4)
  const grid=new T.GridHelper(12,12,0x499693,0x499693)
  grid.material.transparent=true;grid.material.opacity=.25;grid.position.y=.35
  scene.add(block,grid,sun,rim,new T.HemisphereLight(0xfff2d8,0x599da7,1.2))
 }
 // Sort short pieces back to front so the near ribs cross in front of the rings.
 function diagram(w,h){
  const s=Math.min(w,h)/4.5,c=Math.cos(angle),t=Math.sin(angle),pieces=[]
  const u=Math.cos(tilt),v=Math.sin(tilt)
  const point=([x,y,z])=>[x*c+z*t,(1.5-y)*u+(z*c-x*t)*v,(y-1.5)*v+(z*c-x*t)*u]
  function segments(n,at,r){
   let a=point(at(0))
   for(let i=1;i<=n;i++){
    const b=point(at(i/n))
    pieces.push({a,b,r,depth:(a[2]+b[2])/2})
    a=b
   }
  }
  for(const [y,r] of rings){
   segments(32,f=>[r*Math.cos(f*Math.PI*2),y,r*Math.sin(f*Math.PI*2)],tube*r)
  }
  for(const [a,b] of ribs)segments(10,f=>a.map((x,i)=>x+(b[i]-x)*f),reefCast.ribRadius)
  flat.save()
  flat.setTransform(s,0,0,s,w/2,h/2)
  flat.lineCap='round'
  for(const {a,b,r,depth} of pieces.sort((a,b)=>a.depth-b.depth)){
   const light=62+depth*12
   flat.strokeStyle='hsl(38 42% '+light+'%)';flat.lineWidth=2*r
   flat.beginPath();flat.moveTo(a[0],a[1]);flat.lineTo(b[0],b[1]);flat.stroke()
  }
  flat.restore()
 }
 function paint(){
  frame=0
  const ratio=Math.min(window.devicePixelRatio||1,2)
  const w=Math.round(canvas.clientWidth*ratio),h=Math.round(canvas.clientHeight*ratio)
  if(!visible||document.hidden||!w||!h)return
  if(renderer===undefined)setup()
  if(canvas.width!==w||canvas.height!==h){
   canvas.width=w;canvas.height=h
  }else flat.clearRect(0,0,w,h)
  if(!renderer||renderer.getContext().isContextLost())return diagram(w,h)
  if(renderer.domElement.width!==w||renderer.domElement.height!==h)renderer.setSize(w,h,false)
  const half=2.25*Math.max(1,h/w)*closer
  camera.left=-half*w/h;camera.right=-camera.left;camera.top=half;camera.bottom=-half
  const aim=base.clone().add(controls.offset)
  camera.position.set(0,8*Math.sin(tilt),8*Math.cos(tilt)).add(aim)
  camera.lookAt(aim);camera.updateProjectionMatrix()
  block.rotation.y=angle
  renderer.render(scene,camera)
  flat.drawImage(renderer.domElement,0,0)
 }
 function queue(){if(visible&&!frame&&!document.hidden)frame=requestAnimationFrame(paint)}
 function turn(dx,dy){angle+=dx;tilt=Math.max(.04,Math.min(1.52,tilt+dy));queue()}
 const watch=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;queue()})
 const resize=new ResizeObserver(queue)
 watch.observe(canvas);resize.observe(canvas)
 document.addEventListener('visibilitychange',queue)
 const controls=T&&sceneControls(T,canvas,{camera,base,root:()=>scene,page:true,
  scale:k=>{const next=Math.max(.12,Math.min(1.4,closer*k)),done=next/closer;closer=next;return done},
  turn:(dx,dy)=>turn(dx*.015,dy*.012),unit:()=>(camera.top-camera.bottom)/canvas.clientHeight,
  changed:queue,home:()=>{closer=1;controls.reset();queue()}})
 return ()=>{
  watch.disconnect();resize.disconnect();cancelAnimationFrame(frame)
  document.removeEventListener('visibilitychange',queue)
  controls?.dispose()
  scene?.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
  renderer?.dispose()
 }
}
