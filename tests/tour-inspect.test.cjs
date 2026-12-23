const {test}=require('node:test')
const assert=require('node:assert/strict')
const T=require('../public/three.min.js')
const {parkedTBM}=require('../public/garden-machine.js')
const {inspectionMachine,display,composition,views}=require('../public/tour-inspect.js')

const box=o=>new T.Box3().setFromObject(o)
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,a+' versus '+b)

test('The export display preserves the yard exhibit in metres and rotates the whole stage together',()=>{
  const stage=inspectionMachine(T),reference=parkedTBM(T,'tandem')
  assert.equal(stage.children.length,1)
  const displayed=stage.children[0]
  function parts(obj){
    const meshes=[]
    obj.traverse(part=>{
      if(!part.isMesh)return
      meshes.push([part.name,part.count,part.geometry.attributes.position.count,part.matrix.toArray()])
    })
    return meshes
  }
  assert.deepEqual(displayed.scale.toArray(),reference.scale.toArray())
  assert.deepEqual(parts(displayed),parts(reference))
  assert.equal(displayed.getObjectByName('Thrust rings').count,24)
  for(const name of ['Cutterhead · rollerCross','Fixed pressure sensors','Thrust rings','Thrust sleeves',
    'Thrust pistons','Thrust shoes','Rotary erector','Overhead transfer frame','Hydraulic gantry',
    'Pumps','Power gantry','Short machine belt','Display bed']){
    const before=box(reference.getObjectByName(name)),after=box(displayed.getObjectByName(name))
    for(const corner of ['min','max']){
      near(after[corner].x,before[corner].z/reference.scale.x)
      near(after[corner].y,stage.position.y+before[corner].y/reference.scale.y)
      near(after[corner].z,stage.position.z-before[corner==='min'?'max':'min'].x/reference.scale.x)
    }
  }
})

test('The removable cover stops at the shield and the original bed rests on the slab',()=>{
  const world=new T.Group()
  // The texture artists only need a drawing surface. Use real geometry
  // and projection for the mechanical checks without a WebGL context.
  const doc=global.document
  const ctx={fillText(){},fillRect(){},createLinearGradient(){return {addColorStop(){}}}}
  global.document={createElement:()=>({getContext:()=>ctx})}
  let skin
  try{skin=display(T,world)}
  finally{if(doc===undefined)delete global.document;else global.document=doc}
  world.updateMatrixWorld(true)
  const pick=name=>world.getObjectByName(name)
  near(box(pick('Display bed')).min.y,box(pick('Inspection slab')).max.y)
  const face=pick('Cutterhead · rollerCross').getWorldPosition(new T.Vector3()).z
  near(box(skin).max.z,face-.237)
  near(box(skin).min.z,face-2.18)
  assert.ok(box(skin).min.z>box(pick('Thrust shoes')).max.z)
  assert.ok(box(skin).max.z<box(pick('Cutterhead · rollerCross')).min.z)
  assert.equal(skin.getObjectByName('Shield'),undefined)
  // No external lugs, hose runs or bolt heads outside the cutter circle.
  const point=new T.Vector3()
  skin.traverse(part=>{
    if(!part.isMesh)return
    const vertices=part.geometry.attributes.position
    for(let i=0;i<vertices.count;i++){
      point.fromBufferAttribute(vertices,i).applyMatrix4(part.matrixWorld)
      assert.ok(Math.hypot(point.x,point.y-1)<=1.000001)
    }
  })
})

test('The open camera angles reveal the actual drive, rollers and ram stages',()=>{
  const stage=inspectionMachine(T),ray=new T.Raycaster()
  for(const [name,parts] of [
    ['Open shield',['Shield','Fixed pressure sensors','Hydraulic thrust legs']],
    ['Thrust',['Thrust rings','Thrust sleeves','Thrust pistons','Thrust shoes','Rotary erector']]
  ]){
    const index=views.findIndex(view=>view.name===name)
    const {open,yaw,pitch}=views[index]
    assert.equal(open,true)
    const {aim,distance}=composition(T,index,yaw,pitch,1,360,360)
    const camera=new T.PerspectiveCamera(32,1,.045,120)
    camera.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
      .multiplyScalar(distance).add(aim)
    camera.lookAt(aim);camera.updateMatrixWorld()
    const visible=new Set()
    for(let x=-.7;x<.7;x+=.07)for(let y=-.7;y<.7;y+=.07){
      ray.setFromCamera(new T.Vector2(x,y),camera)
      let part=ray.intersectObject(stage,true)[0]?.object
      while(part&&!part.name)part=part.parent
      if(part)visible.add(part.name)
    }
    for(const part of parts)assert.ok(visible.has(part),name+' should show '+part)
  }
})
