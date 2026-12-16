const {test}=require('node:test')
const assert=require('node:assert/strict')
const T=require('../public/three.min.js')
const {gravitySinker}=require('../public/gravity-sinker.js')
const {mountShaftStudy}=require('../public/smbi-shaft-rig.js')
const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-5,actual+' vs '+expected)

test('Changing travel preserves the cut fraction and aligns the lining, rock and hoist',()=>{
 const rig=gravitySinker(T)
 const get=name=>rig.group.getObjectByName(name)
 const ground=get('Section through ground')
 const m=new T.Matrix4()
 rig.update({fraction:.65})
 for(const depth of [10,17.25,35,60,100,20,8]){
   rig.setDepth(depth)
   const face=26-depth*.65
   close(get('Descending shield').position.y,face)
   close(ground.position.y+3*ground.scale.y,26-depth-3)
   close(ground.position.y+26*ground.scale.y,26)
   let y=26-depth-3
   for(const plug of get('Uncut core').children){
     if(!plug.visible)continue
     close(plug.position.y,y)
     y+=plug.scale.z
   }
   close(y,face)
   const bands=get('Shaft lining').children.filter(o=>o.visible).sort((a,b)=>b.position.y-a.position.y)
   assert.ok(bands.length<=61)
   y=26
   for(const band of bands){
     assert.ok(Math.abs(y-band.position.y-band.scale.z)<.012001)
     y=band.position.y
   }
   close(y,face+2.13)
   get('Suspension lines').getMatrixAt(0,m)
   close(m.elements[13]-m.elements[5]/2,face+2.54)
   close(m.elements[13]+m.elements[5]/2,30.84)
 }
})

test('Shaft study reports changes immediately and follows true depth while playing or paused',t=>{
 const mocks={
   document:{hidden:false,addEventListener(){}},window:{devicePixelRatio:1},
   ResizeObserver:class{observe(){}},requestAnimationFrame:()=>1,cancelAnimationFrame(){}
 }
 for(const [key,value] of Object.entries(mocks)){
   const old=global[key]
   global[key]=value
   t.after(()=>{if(old===undefined)delete global[key];else global[key]=old})
 }
 let camera,scene,progress
 class Renderer{
   shadowMap={}
   setPixelRatio(){}
   setSize(){}
   render(s,c){scene=s;camera=c}
 }
 const canvas={tabIndex:0,style:{},clientWidth:720,clientHeight:560,addEventListener(){}}
 const controls=['stand','cage','head'].map(camera=>({
   dataset:{camera},setAttribute(){},addEventListener(type,fn){this[type]=fn}
 }))
 const study=mountShaftStudy({...T,WebGLRenderer:Renderer},canvas,controls,s=>progress=s)
 const height=()=>camera.position.clone().addScaledVector(camera.getWorldDirection(new T.Vector3()),50).y
 const face=()=>scene.getObjectByName('Descending shield').position.y
 study.setFraction(.6)
 study.setDepth(45)
 assert.deepEqual(progress,{fraction:.6,playing:false,depthMetres:45})
 close(face(),26-45*.6)
 close(height(),17.6-12.5)
 controls[1].click()
 close(height(),face()+1.2)
 study.play()
 study.setDepth(100)
 assert.deepEqual(progress,{fraction:.6,playing:true,depthMetres:100})
 close(face(),26-60)
 close(height(),face()+1.2)
 study.pause()
 controls[2].click()
 close(height(),28.6)
 study.setDepth(12)
 controls[0].click()
 close(face(),26-12*.6)
 close(height(),21.6)
 assert.equal(progress.playing,false)
})
