import {gravitySinker,shaftDepth} from './gravity-sinker.js'

// Display time only. Progress is independent of the site log and production model.
const replayMs=30000
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n))
const views={
  stand:{y:17.6,z:-.4,height:33,width:18,yaw:.18,pitch:.14},
  cage:{y:27.2,z:0,height:4.8,width:3.85,yaw:.26,pitch:.11},
  head:{y:28.6,z:-.5,height:8,width:15.8,yaw:.26,pitch:.33}
}

export function mountShaftStudy(T,canvas,cameras,onProgress){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
  const rig=gravitySinker(T),scene=new T.Scene()
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,110)
  const target=new T.Vector3(),pan=new T.Vector3(),delta=new T.Vector3()
  scene.add(rig.group,new T.HemisphereLight(0xdcecff,0xb6b5b2,1.73))
  function light(colour,strength,x,y,z){
    const lamp=new T.DirectionalLight(colour,strength)
    lamp.position.set(x,y,z)
    lamp.target.position.y=17
    scene.add(lamp,lamp.target)
    return lamp
  }
  const key=light(0xfff2de,2.34,-8,36,22)
  light(0xb2e6ff,1.5,7,23,-14)
  light(0xcae7ff,.86,9,13,18)
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  key.castShadow=true
  key.shadow.mapSize.set(1024,1024)
  Object.assign(key.shadow.camera,{left:-12,right:12,top:17,bottom:-17,near:.1,far:82})
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.normalBias=.012
  key.shadow.bias=-.00025

  let fraction=0,playing=false,startTime=0,frame=0,depthMetres=20
  let view=views.stand,yaw=view.yaw,pitch=view.pitch,zoom=1
  let width=0,height=0
  // Keep the collar and machine legible in long overview sections. Detailed
  // cameras always use true metres, including the depth of the cutting face.
  const overviewDepth=()=>Math.min(60,depthMetres)
  const span=()=>view===views.stand?overviewDepth()+13:view.height
  function draw(){
    rig.setDepth(view===views.stand?overviewDepth():depthMetres)
    if(!width||!height)return
    const aspect=width/height
    const top=Math.max(span(),view.width/aspect)/(2*zoom)
    Object.assign(camera,{top,bottom:-top,right:top*aspect,left:-top*aspect})
    camera.updateProjectionMatrix()
    const y=view===views.cage?view.y-depthMetres*fraction:
      view===views.stand?view.y+(20-overviewDepth())/2:view.y
    target.set(0,y,view.z).add(pan)
    key.position.y=y+19
    key.target.position.y=y
    const extent=view===views.stand?Math.max(17,span()/2):11
    if(key.shadow.camera.top!==extent){
      Object.assign(key.shadow.camera,{top:extent,bottom:-extent,far:2*extent+55})
      key.shadow.camera.updateProjectionMatrix()
    }
    camera.position.setFromSphericalCoords(50,Math.PI/2-pitch,yaw).add(target)
    camera.lookAt(target)
    renderer.render(scene,camera)
  }
  function resize(){
    width=canvas.clientWidth
    height=canvas.clientHeight
    if(!width||!height)return
    renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1))
    renderer.setSize(width,height,false)
    draw()
  }
  const observer=new ResizeObserver(resize)
  observer.observe(canvas)
  function choose(next){
    if(!next)return
    view=next
    yaw=view.yaw
    pitch=view.pitch
    zoom=1
    pan.set(0,0,0)
    for(const button of cameras)button.setAttribute('aria-pressed',views[button.dataset.camera]===view)
    draw()
  }
  for(const button of cameras)button.addEventListener('click',()=>choose(views[button.dataset.camera]))
  function move(dx,dy,panning=false){
    if(panning){
      const scale=2*camera.top/Math.max(height,1)
      delta.set(-dx*scale,dy*scale,0).applyQuaternion(camera.quaternion)
      pan.add(delta).clampLength(0,span()*.65)
    }else{
      yaw-=dx*.008
      pitch=clamp(pitch+dy*.008,-1.36,1.48)
    }
    draw()
  }
  const pointers=new Map()
  const distance=()=>{
    const [a,b]=pointers.values()
    return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))
  }
  canvas.style.touchAction='none'
  if(canvas.tabIndex<0)canvas.tabIndex=0
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0||pointers.size>=2)return
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  })
  canvas.addEventListener('pointermove',e=>{
    const prev=pointers.get(e.pointerId)
    if(!prev)return
    const span=pointers.size===2?distance():0
    const dx=e.clientX-prev.x,dy=e.clientY-prev.y
    prev.x=e.clientX
    prev.y=e.clientY
    if(span){
      zoom=clamp(zoom*distance()/span,.55,7)
      move(dx/2,dy/2,true)
    }else move(dx,dy,e.shiftKey)
  })
  for(const type of ['pointerup','pointercancel','lostpointercapture']){
    canvas.addEventListener(type,e=>pointers.delete(e.pointerId))
  }
  canvas.addEventListener('dblclick',()=>choose(view))
  canvas.addEventListener('wheel',e=>{
    e.preventDefault()
    zoom=clamp(zoom*Math.exp(clamp(-e.deltaY*(e.deltaMode ? .03 : .001),-.35,.35)),.55,7)
    draw()
  },{passive:false})
  canvas.addEventListener('keydown',e=>{
    const arrows={ArrowLeft:[-14,0],ArrowRight:[14,0],ArrowUp:[0,14],ArrowDown:[0,-14]}
    if(Object.hasOwn(arrows,e.key))move(...arrows[e.key],e.shiftKey)
    else if(e.key==='Home')choose(view)
    else if(['-','+','='].includes(e.key)){
      zoom=clamp(zoom*(e.key==='-'?1/1.16:1.16),.55,7)
      draw()
    }else return
    e.preventDefault()
  })

  function notify(){
    rig.update({fraction,mode:playing?'sink':'hold'})
    draw()
    onProgress({fraction,playing,depthMetres})
  }
  function tick(now){
    frame=0
    if(!playing||document.hidden)return
    fraction=clamp((now-startTime)/replayMs,fraction,1)
    if(fraction===1)playing=false
    notify()
    if(playing&&!frame)frame=requestAnimationFrame(tick)
  }
  function schedule(){
    if(frame)cancelAnimationFrame(frame)
    frame=0
    if(playing&&!document.hidden){
      startTime=performance.now()-fraction*replayMs
      frame=requestAnimationFrame(tick)
    }
  }
  document.addEventListener('visibilitychange',schedule)
  function setDepth(value){
    depthMetres=shaftDepth(value)
    notify()
  }
  function setFraction(value){
    fraction=clamp(Number(value)||0,0,1)
    playing=false
    schedule()
    notify()
  }
  function play(){
    if(playing)return
    if(fraction===1)fraction=0
    playing=true
    schedule()
    notify()
  }
  function pause(){
    playing=false
    schedule()
    notify()
  }
  choose(views.stand)
  resize()
  notify()
  return {setFraction,setDepth,play,pause}
}
