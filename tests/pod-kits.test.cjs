const {test}=require('node:test')
const assert=require('node:assert/strict')
const T=require('../public/three.min.js')
const {toolbox,workGear,daypack}=require('../public/pod-kits.js')

const bounds=o=>new T.Box3().setFromObject(o,true)
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b)

test('Shelf loads are full-sized, centred and seated on the deck in both pod orientations',()=>{
  for(const [build,minHeight] of [[toolbox,.29],[workGear,.27],[daypack,.36]]){
    const shelf=new T.Group(),load=build(T,shelf)
    assert.ok(load.isGroup)
    assert.equal(load.parent,shelf)
    assert.ok(load.children.length<=3)
    for(const side of [-1,1]){
      shelf.scale.set(side,1,side)
      shelf.updateMatrixWorld()
      const {min,max}=bounds(load)
      close(min.y,0)
      close(min.x,-max.x)
      close(min.z,-max.z)
      assert.ok(max.x<=.215 && max.z<=.183 && max.y<=.38)
      assert.ok(max.y>=minHeight)
    }
  }
})

test('The drill and hard hat have separate places on the same shelf',()=>{
  const gear=workGear(T,new T.Group())
  const hat=bounds(gear.getObjectByName('Hard hat'))
  const drill=bounds(gear.getObjectByName('Cordless drill'))
  close(hat.min.y,0)
  close(drill.min.y,0)
  assert.ok(hat.max.x<drill.min.x)
})

test('The two sides of each kit have finite vertex colours and normals',()=>{
  for(const build of [toolbox,workGear,daypack]){
    const load=build(T,new T.Group())
    for(const obj of load.children){
      const {position,color,normal}=obj.geometry.attributes
      assert.ok(obj.material.vertexColors)
      assert.equal(position.count,normal.count)
      assert.equal(position.count,color.count)
      for(const attr of [position,color,normal])assert.ok(attr.array.every(Number.isFinite))
      assert.ok(obj.geometry.index.array.every(i=>i<position.count))
    }
  }
})
