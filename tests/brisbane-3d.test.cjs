const {test}=require('node:test')
const assert=require('node:assert/strict')
const T=require('../public/three.min.js')
const {section}=require('../public/brisbane-links.js')
const {buildPodTunnel,movePod,releasePods}=require('../public/brisbane-3d.js')

function close(a,b){
  assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b)
}
function model(options){
  const data=section(options),root=new T.Group()
  const study=buildPodTunnel(T,root,data)
  root.updateMatrixWorld()
  return {root,data,...study}
}
const bounds=obj=>new T.Box3().setFromObject(obj,true)

test('Two capsules pass on fixed full-length guides with a clear gap between them',()=>{
  const {root,train,end,data}=model({cut:3,lanes:2})
  assert.equal(train.length,2)
  const tread=data.p+.78*data.mount
  for(const z of [-2.35,0,2.35]){
    for(const car of train)movePod(car,car.side*z)
    root.updateMatrixWorld()
    const [left,right]=train.map(car=>bounds(car.pod))
    close(right.min.x-left.max.x,data.gap)
    for(const [i,car] of train.entries()){
      assert.equal(car.wheels.length,6)
      close(car.pod.position.z,car.side*z)
      const guides=car.pod.parent.children.filter(o=>o!==car.pod)
      assert.deepEqual(guides.map(g=>g.name),['Bottom guide','Side guide','Top guide'])
      for(const [j,guide] of guides.entries()){
        const face=guide.getObjectByName('Running face')
        close(face.position.x-face.scale.x/2,tread)
        close(bounds(face).min.z,-end);close(bounds(face).max.z,end)
        const {nx,ny}=data.contacts[i][j]
        for(const k of [0,1]){
          const wheel=car.wheels[2*j+k],pt=wheel.getWorldPosition(new T.Vector3())
          close(pt.x,nx*(tread-car.wheelRadius))
          close(pt.y,ny*(tread-car.wheelRadius))
          close(pt.z,car.side*z+(2*k-1)*car.truckZ)
          close(wheel.rotation.y*car.wheelRadius,car.side*z)
        }
      }
    }
  }
  releasePods(root)
})

test('Each bag is held behind the seat, within the shell and visible through its own window',()=>{
  const {root,train,data}=model()
  assert.deepEqual(train.map(c=>c.load.name),['Cabin case','Grocery tote'])
  for(const {pod,load,side} of train){
    const box=bounds(load),seat=bounds(pod.getObjectByName('Seat'))
    assert.ok(side===1?box.max.z<seat.min.z:box.min.z>seat.max.z)
    for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y]){
      assert.ok(x*side>=data.f+data.skin)
      assert.ok(Math.hypot(x,y)<data.p-data.skin)
    }
    const shelf=bounds(pod.getObjectByName('Luggage support'))
    close(shelf.max.y,box.min.y)
    assert.ok(!bounds(pod.getObjectByName('Footrest')).intersectsBox(seat))
    const pos=load.getWorldPosition(new T.Vector3())
    const ray=new T.Raycaster(new T.Vector3(side*3,.23,pos.z),new T.Vector3(-side,0,0))
    const [pane,cargo]=ray.intersectObject(pod,true)
    assert.equal(pane.object.name,'Side glazing')
    assert.ok(pane.object.material.transparent)
    assert.equal(cargo.object.parent,load)
  }
  releasePods(root)
})

test('A tight fit trial never miniaturises the chair or bag to force a fit',()=>{
  for(const options of [{cut:1.8},{cut:3,width:.45}]){
    const {root,train}=model(options)
    for(const car of train){
      assert.ok(!car.pod.getObjectByName('Seat'))
      assert.ok(!car.load)
    }
    releasePods(root)
  }
})
