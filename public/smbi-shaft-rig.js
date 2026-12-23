import {gravitySinker,shaftDepth} from './gravity-sinker.js'
import {sceneControls} from './scene-controls.js'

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
  const target=new T.Vector3(),aim=new T.Vector3()
  let controls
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
    target.set(0,y,view.z)
    aim.copy(target);if(controls)aim.add(controls.offset)
    key.position.y=y+19
    key.target.position.y=y
    const extent=view===views.stand?Math.max(17,span()/2):11
    if(key.shadow.camera.top!==extent){
      Object.assign(key.shadow.camera,{top:extent,bottom:-extent,far:2*extent+55})
      key.shadow.camera.updateProjectionMatrix()
    }
    camera.position.setFromSphericalCoords(50,Math.PI/2-pitch,yaw).add(aim)
    camera.lookAt(aim)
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
    controls?.reset()
    for(const button of cameras)button.setAttribute('aria-pressed',views[button.dataset.camera]===view)
    draw()
  }
  for(const button of cameras)button.addEventListener('click',()=>choose(views[button.dataset.camera]))
  canvas.style.touchAction='none'
  if(canvas.tabIndex<0)canvas.tabIndex=0
  controls=sceneControls(T,canvas,{camera,base:target,root:()=>scene,
    scale:k=>{const next=clamp(zoom/k,.55,24),done=zoom/next;zoom=next;return done},
    turn:(dx,dy)=>{yaw-=dx*.008;pitch=clamp(pitch+dy*.008,-1.36,1.48);draw()},
    unit:()=>2*camera.top/Math.max(height,1),changed:draw,home:()=>choose(view)})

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
