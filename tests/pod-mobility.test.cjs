const test=require('node:test')
const assert=require('node:assert/strict')
const T=require('../public/three.min.js')
const {wheelchair,walker}=require('../public/pod-mobility.js')
const bounds=o=>new T.Box3().setFromObject(o,true)
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} versus ${b}`)

test('Full-size mobility aids stay in their own floor envelopes on both tracks',()=>{
  for(const side of [-1,1])for(const [make,x,y,z] of [
    [wheelchair,.36,1.12,.575],[walker,.255,1.05,.125]
  ]){
    const parent=new T.Group()
    parent.scale.set(side,1,side)
    const aid=make(T,parent)
    assert.equal(parent.children[0],aid)
    assert.ok(aid.isGroup)
    parent.updateMatrixWorld()
    const {min,max}=bounds(aid)
    near(min.y,0)
    assert.ok(max.y<=y&&max.y>y*.85)
    near(-min.x,max.x)
    assert.ok(max.x<=x&&max.x>x*.95)
    assert.ok(Math.max(-min.z,max.z)<=z&&max.z-min.z>z*1.7)
    for(const mesh of aid.children){
      const g=mesh.geometry
      assert.equal(g.attributes.color.count,g.attributes.position.count)
      assert.equal(g.attributes.normal.count,g.attributes.position.count)
      assert.ok(g.index.array.every(i=>i<g.attributes.position.count))
      assert.ok(g.attributes.position.array.every(Number.isFinite))
    }
  }
})

test('The parked wheelchair has push rims outside its tyres, with both sets of wheels on the deck',()=>{
  const aid=wheelchair(T,new T.Group())
  const part=name=>bounds(aid.getObjectByName(name))
  near(part('Rear tyres').min.y,0)
  near(part('Front castors').min.y,0)
  assert.ok(part('Push rims').max.x>part('Rear tyres').max.x)
  assert.ok(part('Wheel locks').intersectsBox(part('Rear tyres')))
  assert.ok(part('Brake levers').intersectsBox(part('Wheel locks')))
  assert.ok(part('Footplates').min.z>part('Front castors').max.z)
  assert.ok(part('Footplates').min.y>0)
  assert.ok(part('Push handles').max.z<part('Backrest').min.z)
  assert.ok(part('Armrests').min.y>part('Seat cushion').max.y)
})

test('A folded walker stands on its wheels and feet and the strap encircles both pairs of legs',()=>{
  const aid=walker(T,new T.Group())
  const part=name=>bounds(aid.getObjectByName(name))
  near(part('Walker wheels').min.y,0)
  near(part('Rubber feet').min.y,0)
  const belt=part('Retaining strap')
  assert.ok(belt.intersectsBox(part('Strap buckle')))
  assert.ok(belt.min.z<part('Walker frame').min.z&&belt.max.z>part('Walker frame').max.z)
  assert.ok(belt.max.y<part('Walker grips').min.y)
})
