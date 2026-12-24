import {gravityRig} from './gravity-rig.js'
import {sceneControls} from './scene-controls.js'
import {sceneTools} from './scene-tools.js'

export function mountRig(T,canvas,controls,bank=null){
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
 renderer.setPixelRatio(Math.min(2,devicePixelRatio))
 const camera=new T.OrthographicCamera(-1,1,1,-1,.1,200)
 const scene=new T.Scene()
 let rig=bank||gravityRig(T)
 scene.add(rig.group)
 scene.add(new T.HemisphereLight(0xdbeeff,0xbfc4cd,1.66))
 function sun(colour,strength,x,y,z){
   const lamp=new T.DirectionalLight(colour,strength)
   lamp.position.set(x,y,z)
   scene.add(lamp)
   return lamp
 }
 const key=sun(0xfff4dc,2.28,-10,36,23)
 sun(0xc1eeff,2.06,12,19,-23)
 sun(0xa7dfff,.58,22,10,20)
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFSoftShadowMap
 key.castShadow=true
 key.target.position.y=14
 scene.add(key.target)
 key.shadow.mapSize.set(1024,1024)
 Object.assign(key.shadow.camera,{left:-17,right:17,top:17,bottom:-17,near:.1,far:80})
 if(bank)Object.assign(key.shadow.camera,{left:-24,right:24,top:24,bottom:-24})
 key.shadow.normalBias=.035
 key.shadow.bias=-.0004
 const floor=new T.Mesh(new T.PlaneGeometry(100,100),new T.ShadowMaterial({opacity:.24}))
 if(bank)floor.position.y=-.51
 floor.rotation.x=-Math.PI/2
 floor.receiveShadow=true
 scene.add(floor)
 // Target centres follow the mechanism, including the moving load.
 // Each view has a centre, minimum height, yaw, pitch and minimum width.
 const framing={
   hoist:{
     stand:[0,14.6,0,36,.38,.16,24],cage:[-2.6,3.1,0,11,.34,.12,12],
     head:[-1.5,27.2,0,12,.51,.32,13],drive:[4.55,2.1,1.6,11,.74,.35,12]
   },
   bank:{
     stand:[0,17.5,0,46,.44,.29,40],cage:[0,0,0,14,.39,.23,13],
     head:[0,30,0,25,.48,.55,42],drive:[0,17.5,0,45,1.42,.2,28]
   },
   tower:{
     stand:[0,20.5,0,55,.41,.32,46],cage:[0,0,0,14,.53,.20,14],
     head:[0,37,0,37,.42,.66,47],drive:[0,11,0,44,.22,1.4,46]
   },
   shaft:{
     stand:[0,11.7,-.8,40,.23,.16,44],cage:[0,0,0,13,.26,.12,12],
     head:[0,27.4,-1.2,15,.16,.39,40],drive:[0,-2,0,12,.12,.1,40]
   }
 }
 let layout=bank?'bank':'hoist',views=framing[layout]
 let lane=0,view='stand',yaw,pitch,zoom=1,drag,dirty=true,last=null
 const base=new T.Vector3()
 let controls3d
 function choose(name){
   view=name
   ;[yaw,pitch]=views[name].slice(4,6)
   zoom=1
   controls3d?.reset()
   dirty=true
   for(const b of controls)b.setAttribute('aria-pressed',b.dataset.camera===name)
 }
 for(const b of controls)b.onclick=()=>choose(b.dataset.camera)
 if(bank)document.getElementById('lanes').onclick=e=>{
   const b=e.target.closest('button')
   if(!b)return
   lane=Number(b.dataset.lane)
   choose('cage')
 }
 choose(view)
 sceneTools(canvas.parentElement,{canvas,about:'Gravity battery',from:controls[0].parentElement,changed:()=>{dirty=true}}).naming(false)
 const size=new ResizeObserver(()=>{
   renderer.setSize(Math.max(1,canvas.clientWidth),Math.max(1,canvas.clientHeight),false)
   dirty=true
 })
 size.observe(canvas)
 const clamp=(n,min,max)=>Math.min(max,Math.max(min,n))
 function move(dx,dy,scale=1){
   yaw-=dx
   pitch=clamp(pitch+dy,.01,1.45)
   zoom=clamp(zoom*scale,.52,5)
   dirty=true
 }
 controls3d=sceneControls(T,canvas,{camera,base,root:()=>scene,
   scale:k=>{const next=clamp(zoom/k,.52,20),done=zoom/next;zoom=next;return done},
   turn:(dx,dy)=>move(dx*.009,dy*.009),unit:()=>(camera.top-camera.bottom)/Math.max(1,canvas.clientHeight),
   changed:()=>{dirty=true},home:()=>choose(view)})
 function render(state){
   if(!dirty&&last===state)return
   last=state
   dirty=false
   rig.update(state)
   const [x,y,z,span,,,width]=views[view]
   const centre=new T.Vector3(x,y,z)
   let bearing=yaw
   if(view==='cage'){
     if(bank){
       const {hook,fraction}=state.lanes[lane]
       if(layout==='tower'){
         const angle=lane*Math.PI/3,r=11.5+hook.z
         centre.set(r*Math.sin(angle),hook.y,r*Math.cos(angle))
         bearing+=angle
       }else if(layout==='shaft')centre.set((lane-2.5)*5.2,2.29+20*fraction,0)
       else centre.set((lane-2.5)*3.8,hook.y,hook.z)
     }else centre.y+=20*state.fraction
   }
   if(bank)for(const b of document.getElementById('lanes').children)b.setAttribute('aria-pressed',view==='cage'&&Number(b.dataset.lane)===lane)
   base.copy(centre);if(controls3d)centre.add(controls3d.offset)
   const aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight)
   const h=Math.max(span,width/aspect)/zoom
   Object.assign(camera,{top:h/2,bottom:-h/2,left:-h*aspect/2,right:h*aspect/2})
   camera.updateProjectionMatrix()
   camera.position.setFromSphericalCoords(95,Math.PI/2-pitch,bearing).add(centre)
   camera.lookAt(centre)
   renderer.render(scene,camera)
 }
 render.switchRig=(next,name)=>{
   scene.remove(rig.group)
   layout=name
   views=framing[name]
   rig=next
   scene.add(rig.group)
   const underground=name==='shaft'
   floor.visible=!underground
   const extent=name==='tower'?33:26
   key.position.set(-12,name==='tower'?56:44,30)
   key.target.position.y=views.stand[1]
   Object.assign(key.shadow.camera,{left:-extent,right:extent,top:extent,bottom:-extent,far:140})
   key.shadow.camera.updateProjectionMatrix()
   lane=0
   choose('stand')
 }
 return render
}
