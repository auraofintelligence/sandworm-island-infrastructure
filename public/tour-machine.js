// Short excerpts of the full simulations. Only the replay clock and camera
// belong to the tour. The path, moving equipment and loads use the originals.
const clips={
  dive:{title:'Sandworm diving from its launch cradle',seconds:28,preview:.43},
  rise:{title:'Sandworm climbing onto its receiving cradle',seconds:31,preview:.39},
  gravity:{title:'Six cranes lifting and lowering 24 gravity battery blocks',seconds:36,preview:.34}
}

function sectionPlayer(T,renderer,kind,[{createSection},{duration}]){
  const view={focus:'train',yaw:17,open:true,push:'tandem',zoom:1}
  const section=createSection(T,renderer)
  return (fraction,aspect)=>{
    // On a phone, follow the shield rather than shrinking the entire train.
    const width=Math.max(5.2,aspect*8.65)
    view.clip=aspect<1.64?{width,offset:.36*width,h:.1}:null
    const seconds=kind==='dive'?8+47*fraction:duration-62*(1-fraction)
    section.draw(seconds,view,aspect)
  }
}

function towerPlayer(T,renderer,canvas,turn,[{gravityTower},{bankCycle}]){
  const tower=gravityTower(T),cycle=bankCycle({},'tower')
  const {cycleSeconds}=cycle.command('cycle')
  const world=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,200)
  const centre=new T.Vector3(0,20.5,0)
  world.background=new T.Color(0xabcad3)
  world.add(tower.group,new T.HemisphereLight(0xdbeeff,0xbfc4cd,1.66))
  function sun(colour,intensity,x,y,z){
    const lamp=new T.DirectionalLight(colour,intensity)
    lamp.position.set(x,y,z)
    world.add(lamp)
    return lamp
  }
  const key=sun(0xfff4dc,2.28,-12,56,30)
  sun(0xc1eeff,2.06,12,19,-23)
  sun(0xa7dfff,.58,22,10,20)
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  key.castShadow=true
  key.target.position.copy(centre)
  world.add(key.target)
  key.shadow.mapSize.set(1024,1024)
  Object.assign(key.shadow.camera,{left:-33,right:33,top:33,bottom:-33,far:140})
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.normalBias=.035
  key.shadow.bias=-.0004
  const floor=new T.Mesh(new T.PlaneGeometry(200,200),new T.ShadowMaterial({opacity:.24}))
  floor.position.y=-.51
  floor.rotation.x=-Math.PI/2
  floor.receiveShadow=true
  world.add(floor)
  let previous=0,angle=.41,drag
  canvas.tabIndex=0
  canvas.style.touchAction='pan-y'
  canvas.style.cursor='grab'
  canvas.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return
    canvas.setPointerCapture(e.pointerId)
    drag=e.clientX
  }
  canvas.onpointermove=e=>{
    if(!e.isPrimary||drag===undefined)return
    angle-=(e.clientX-drag)*.009
    drag=e.clientX
    turn()
  }
  canvas.onlostpointercapture=()=>{drag=undefined}
  canvas.onkeydown=e=>{
    if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return
    e.preventDefault()
    angle+=e.key==='ArrowLeft'?-.15:.15
    turn()
  }
  return (fraction,aspect)=>{
    if(fraction<previous){
      cycle.command('cycle')
      previous=0
    }
    tower.update(cycle.advance((fraction-previous)*cycleSeconds))
    previous=fraction
    const h=Math.max(55,46/aspect)
    Object.assign(camera,{top:h/2,bottom:-h/2,left:-h*aspect/2,right:h*aspect/2})
    camera.updateProjectionMatrix()
    camera.position.setFromSphericalCoords(95,Math.PI/2-.32,angle+fraction*.68).add(centre)
    camera.lookAt(centre)
    renderer.render(world,camera)
  }
}

function release(world){
  const resources=new Set()
  world?.traverse(node=>{
    if(node.isInstancedMesh)resources.add(node)
    if(node.geometry)resources.add(node.geometry)
    if(node.shadow)resources.add(node.shadow)
    if(!node.material)return
    for(const material of [].concat(node.material)){
      resources.add(material)
      for(const value of Object.values(material))if(value?.isTexture)resources.add(value)
    }
  })
  for(const item of resources)item.dispose?.()
}

export async function machine(container,kind,signal){
  if(signal?.aborted)return
  if(!Object.hasOwn(clips,kind))throw RangeError('Unknown tour animation')
  const clip=clips[kind],tower=kind==='gravity'
  // Readers can skip ahead while the modules download. Don't create a
  // WebGL context or build the scene until this chapter is still current.
  const modules=await Promise.all(tower?
    [import('./gravity-tower.js'),import('./gravity-dispatch.js')]:
    [import('./section-scene.js?v=launch2'),import('./section-path.js?v=launch2')])
  if(signal?.aborted)return
  if(!window.THREE&&document.readyState==='loading'){
    await new Promise(resolve=>document.addEventListener('DOMContentLoaded',resolve,{once:true}))
  }
  if(signal?.aborted)return
  const T=window.THREE
  if(!T)throw Error('Three.js unavailable')
  const canvas=document.createElement('canvas'),button=document.createElement('button')
  canvas.style.cssText='display:block;width:100%;height:100%'
  canvas.setAttribute('role','img')
  canvas.setAttribute('aria-label',clip.title+(tower?'. Drag or use the left and right arrow keys to rotate.':''))
  button.type='button'
  button.className='scene-control'
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)')
  let preview=motion.matches,playing=!preview,elapsed=0,last,frame,aspect,draw,observer,world,renderer
  function paint(){
    draw(preview?clip.preview:elapsed/clip.seconds,aspect)
  }
  function resize(){
    const w=container.clientWidth||640,h=container.clientHeight||360
    aspect=w/h
    renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1,Math.sqrt(2000000/(w*h))))
    renderer.setSize(w,h,false)
    paint()
  }
  function animate(now){
    if(last!==undefined)elapsed=Math.min(clip.seconds,elapsed+Math.min(.15,(now-last)/1000))
    last=now
    paint()
    if(elapsed<clip.seconds)frame=requestAnimationFrame(animate)
    else{
      playing=false
      sync()
    }
  }
  function sync(){
    cancelAnimationFrame(frame)
    last=undefined
    const action=playing?'Pause':elapsed===clip.seconds?'Replay':'Play'
    button.textContent=action
    button.setAttribute('aria-label',action+' '+clip.title)
    if(playing&&!document.hidden)frame=requestAnimationFrame(animate)
  }
  function reduce(){
    if(motion.matches){
      playing=false
      sync()
    }
  }
  function dispose(){
    signal?.removeEventListener('abort',dispose)
    cancelAnimationFrame(frame)
    observer?.disconnect()
    document.removeEventListener('visibilitychange',sync)
    motion.removeEventListener('change',reduce)
    canvas.remove()
    button.remove()
    release(world)
    renderer?.dispose()
    renderer?.forceContextLoss()
  }
  try{
    renderer=new T.WebGLRenderer({canvas,antialias:true})
    // The section owns its scene. Capture it at render time so we can free
    // shared geometries and textures whenever the reader changes chapters.
    const target={
      clippingPlanes:[],shadowMap:renderer.shadowMap,
      render(scene,camera){
        world=scene
        renderer.clippingPlanes=this.clippingPlanes
        renderer.render(scene,camera)
      }
    }
    draw=tower?towerPlayer(T,target,canvas,paint,modules):sectionPlayer(T,target,kind,modules)
    resize()
    container.append(canvas,button)
    observer=new ResizeObserver(resize)
    observer.observe(container)
    button.onclick=()=>{
      if(elapsed===clip.seconds)elapsed=0
      preview=false
      playing=!playing
      sync()
    }
    document.addEventListener('visibilitychange',sync)
    motion.addEventListener('change',reduce)
    signal?.addEventListener('abort',dispose,{once:true})
    sync()
  }catch(error){
    dispose()
    throw error
  }
}
