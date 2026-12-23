'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const T=require('../public/three.min.js')
const {zoomAbout,pickPoint,sceneControls}=require('../public/scene-controls.js')

const look=(camera,centre,range,yaw=.6,pitch=.5)=>{
 camera.position.set(Math.cos(yaw)*Math.cos(pitch),Math.sin(pitch),Math.sin(yaw)*Math.cos(pitch)).multiplyScalar(range).add(centre)
 camera.lookAt(centre);camera.updateMatrixWorld()
}
test('Zooming keeps the spot under the pointer where it is on screen',()=>{
 const camera=new T.PerspectiveCamera(32,1.5,.1,900),centre=new T.Vector3(4,1,-3),spot=new T.Vector3(16,2,9);let range=80
 look(camera,centre,range);const before=spot.clone().project(camera)
 for(const k of [.7,.7,.4,1.6]){zoomAbout(centre,spot,k);range*=k;look(camera,centre,range);const now=spot.clone().project(camera);assert.ok(Math.hypot(now.x-before.x,now.y-before.y)<1e-9)}
 assert.ok(centre.distanceTo(spot)<10,'the view moves towards the spot')
})
test('Picking ignores hidden parts and halves that are cut away',()=>{
 const camera=new T.PerspectiveCamera(30,1,.1,100),centre=new T.Vector3(),root=new T.Group();look(camera,centre,20,Math.PI/2,0)
 const box=(z,clip=[])=>{const m=new T.Mesh(new T.BoxGeometry(4,4,1),new T.MeshBasicMaterial({clippingPlanes:clip}));m.position.z=z;root.add(m);return m}
 const front=box(6),cut=box(3,[new T.Plane(new T.Vector3(0,0,-1),0)]);box(-4);root.updateMatrixWorld(true)
 const at=()=>pickPoint(T,camera,root,centre,0,0).z
 assert.ok(Math.abs(at()-6.5)<1e-6);front.visible=false;assert.ok(Math.abs(at()+3.5)<1e-6,'the cut half is skipped');cut.visible=false
 root.clear();assert.ok(Math.abs(at())<1e-6,'empty space uses the depth of the current centre')
 // A wedge cut takes away only what both planes agree on.
 const wedge=box(3,[new T.Plane(new T.Vector3(0,0,-1),0),new T.Plane(new T.Vector3(1,0,0),1)]);root.updateMatrixWorld(true)
 assert.ok(Math.abs(at())<1e-6,'one plane is enough to cut by default');wedge.material.clipIntersection=true
 assert.ok(Math.abs(at()-3.5)<1e-6,'a wedge keeps what either plane keeps')
})
function rig(more={}){
 const events={},canvas={style:{},clientHeight:600,addEventListener(t,f){(events[t]??=[]).push(f)},setPointerCapture(){},focus(){},getBoundingClientRect(){return {left:0,top:0,width:900,height:600}}}
 const camera=new T.PerspectiveCamera(32,1.5,.1,900),centre=new T.Vector3(),state={range:40,turned:[0,0],drawn:0,home:0}
 const refresh=()=>look(camera,centre,state.range);refresh()
 const controls=sceneControls(T,canvas,{camera,centre,root:()=>null,scale:k=>{state.range*=k;return k},turn:(x,y)=>{state.turned[0]+=x;state.turned[1]+=y},unit:()=>.05,changed:()=>{state.drawn++;refresh()},home:()=>{state.home++},...more})
 const fire=(t,e)=>events[t].forEach(f=>f({preventDefault(){e.stopped=true},pointerId:1,button:0,pointerType:'mouse',...e}))
 return {fire,state,centre,controls,canvas}
}
test('One finger turns, two fingers slide and pinch, and right-drag slides',()=>{
 const {fire,state,centre}=rig()
 fire('pointerdown',{clientX:100,clientY:100});fire('pointermove',{clientX:130,clientY:90});fire('pointerup',{clientX:130,clientY:90})
 assert.deepEqual(state.turned,[30,-10]);assert.equal(centre.length(),0)
 fire('pointerdown',{clientX:100,clientY:100,button:2});fire('pointermove',{clientX:140,clientY:100});fire('pointerup',{clientX:140,clientY:100})
 assert.deepEqual(state.turned,[30,-10]);assert.ok(Math.abs(centre.length()-2)<1e-9)
 const touch=(t,id,x,y)=>fire(t,{pointerId:id,pointerType:'touch',clientX:x,clientY:y})
 touch('pointerdown',1,300,300);touch('pointerdown',2,500,300);touch('pointermove',2,700,300);assert.ok(Math.abs(state.range-20)<1e-9,'twice as far apart is twice as close')
 assert.deepEqual(state.turned,[30,-10])
})
test('Small models in a long page let the page scroll until they are clicked',()=>{
 global.document={activeElement:null}
 const a=rig({page:true}),e={deltaY:-200,clientX:450,clientY:300,deltaMode:0};a.fire('wheel',e)
 assert.equal(a.state.range,40);assert.equal(e.stopped,undefined);assert.equal(a.canvas.style.touchAction,'pan-y')
 global.document.activeElement=a.canvas;a.fire('wheel',e);assert.ok(a.state.range<40&&e.stopped)
 delete global.document
})
test('Every 3D scene a visitor can turn uses the shared controls',()=>{
 const own=['section-inspect.js','tunnel-studio.js','smbi-builder.js','smbi-subway.js','station-map.js','amity-coast.js','gumpi-360.js','tour-machine.js']
 for(const f of fs.readdirSync('public').filter(f=>f.endsWith('.js')&&f!=='three.min.js'&&f!=='scene-controls.js')){
  const text=fs.readFileSync('public/'+f,'utf8')
  if(!/new T\.(?:Perspective|Orthographic)Camera/.test(text)||own.includes(f))continue
  if(/onpointermove|'pointermove'/.test(text))assert.match(text,/sceneControls\(/,f+' has its own orbit code. Use public/scene-controls.js.')
 }
})
