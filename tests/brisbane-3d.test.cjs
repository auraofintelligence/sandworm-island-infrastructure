const {test}=require('node:test')
const assert=require('node:assert/strict')
const T=require('../public/three.min.js')
const {section,seatMockup}=require('../public/brisbane-links.js')
const {buildPodTunnel,movePod,releasePods,lookInside}=require('../public/brisbane-3d.js')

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

test('The cabin equipment stays inside real-size sections on either track',()=>{
  for(const options of [{},{cut:1.8,lanes:1,width:.56,height:1,offset:65},{cut:4.5,lanes:1}]){
    const {root,train,data,nose}=model(options)
    for(const {side,interior} of train){
      const chair=interior.getObjectByName('Seat'),size=bounds(chair).getSize(new T.Vector3())
      close(size.x,seatMockup.width)
      close(size.y,seatMockup.top-seatMockup.bottom)
      for(const name of ['Headrest','Armrest','Passenger controls','Lap buckle','Grab handle','Luggage tray']){
        assert.ok(interior.getObjectByName(name),name)
      }
      if(data.cut===3){
        const floor=bounds(interior.getObjectByName('Cabin floor'))
        close(floor.max.y,bounds(interior.getObjectByName('Seat pedestal')).min.y)
        close(floor.max.y,bounds(interior.getObjectByName('Luggage support')).min.y)
        assert.ok(interior.getObjectByName('Ceiling light'))
        assert.ok(interior.getObjectByName('Floor light'))
      }
      const v=new T.Vector3()
      interior.traverse(part=>{
        if(!part.isMesh)return
        const vertices=part.geometry.attributes.position
        for(let i=0;i<vertices.count;i++){
          v.fromBufferAttribute(vertices,i).applyMatrix4(part.matrixWorld)
          assert.ok(v.x*side>=data.f+data.skin-1e-6)
          assert.ok(Math.hypot(v.x,v.y)<=data.p-data.skin+1e-6)
          assert.ok(Math.abs(v.z)<=nose+1e-6)
        }
      })
    }
    releasePods(root)
  }
})

test('Cabin camera follows a moving seat and stays inside each pod',()=>{
  const camera=new T.PerspectiveCamera(32,1,.025,65)
  for(const options of [{},{cut:1.8,lanes:1,width:.56,height:1}]){
    const {root,train,data,nose}=model(options)
    for(const car of train)for(const z of [-2.35,2.35]){
      movePod(car,z)
      for(const turn of [-.52,0,.28])for(const pitch of [-.36,0,.3]){
        lookInside(T,camera,car,.75,turn,pitch)
        const v=camera.position
        assert.ok(v.x*car.side>data.f+data.skin)
        assert.ok(Math.hypot(v.x,v.y)<data.p-data.skin)
        assert.ok(Math.abs(v.z-z)<=nose)
        const seat=car.interior.getObjectByName('Seat').getWorldPosition(new T.Vector3())
        seat.y+=.02
        assert.ok(camera.getWorldDirection(new T.Vector3()).dot(seat.sub(v).normalize())>.999)
      }
    }
    releasePods(root)
  }
})

test('All passenger and dedicated cargo layouts fit both enclosed cars at their stated bore diameters',()=>{
  const {layouts}=require('../public/tour-pods.js')
  const expected={
    solo:[3,1,2,'Cabin case','Grocery tote'],
    work:[3,1,3,'Toolbox','Hard hat','Cordless drill','Family daypack'],
    easy:[3.3,1,2,'Standing grip','Folded walker'],
    family:[4.5,4,2,'Family daypack','Grocery tote','Cabin case'],
    wheelchair:[4.5,0,2,'Wheelchair','Support rail','Wheelchair tie-down'],
    camp:[4.5,2,2,'Camping pack','Tent and sleeping rolls'],
    goods:[4.5,0,3,'Secured parcel crates'],
    chilled:[4.5,0,0,'Chilled cabinet'],
    frozen:[4.5,0,0,'Freezer chest'],
    waste:[4.5,0,0,'Sealed waste bin','Spill tray']
  }
  assert.deepEqual(layouts.map(l=>l.id).sort(),Object.keys(expected).sort())
  for(const spec of layouts){
    const data=section(spec),root=new T.Group()
    const {train,nose}=buildPodTunnel(T,root,data,spec.id)
    const [cut,seats,shelves,...items]=expected[spec.id]
    assert.equal(data.cut,cut)
    assert.ok(data.fits)
    root.updateMatrixWorld()
    for(const car of train){
      const {interior,side}=car
      assert.ok(car.hasFloor)
      const all=name=>interior.getObjectsByProperty('name',name)
      const chairs=all('Seat')
      if(spec.carrier)close(bounds(car.pod).getSize(new T.Vector3()).z,3)
      assert.equal(all('Camping pack').length,spec.id==='camp'?4:0)
      assert.equal(all('Sealed waste bin').length,spec.id==='waste'?2:0)
      assert.equal(all('Chilled cabinet').length,spec.id==='chilled'?1:0)
      assert.equal(all('Freezer chest').length,spec.id==='frozen'?1:0)
      assert.equal(chairs.length,seats)
      assert.equal(all('Shelf').length,shelves)
      assert.equal(all('Wheelchair tie-down').length,spec.id==='wheelchair'?4:0)
      if(side===1)for(const item of items)assert.ok(all(item).length,item)
      const rack=bounds(interior.getObjectByName('Rear shelves'))
      const floor=bounds(interior.getObjectByName('Cabin floor'))
      close(rack.min.y,floor.max.y)
      const occupants=[...chairs,...all('Wheelchair'),...all('Folded walker')].map(bounds)
      for(const [i,box] of occupants.entries()){
        if(i<seats)close(box.max.x-box.min.x,seatMockup.width)
        else close(box.min.y,floor.max.y)
        assert.ok(!box.intersectsBox(rack),spec.id+' clears shelves')
        for(const other of occupants.slice(i+1))assert.ok(!box.intersectsBox(other),spec.id+' positions')
      }
      const p=new T.Vector3()
      interior.traverse(o=>{
        if(!o.isMesh)return
        const vertices=o.geometry.attributes.position
        for(let i=0;i<vertices.count;i++){
          p.fromBufferAttribute(vertices,i).applyMatrix4(o.matrixWorld)
          if(p.x*side<car.door-1e-6||Math.hypot(p.x,p.y)>car.inner+1e-6||Math.abs(p.z)>nose+1e-6){
            assert.fail(spec.id+' '+o.name+' outside shell '+p.toArray())
          }
        }
      })
      const camera=new T.PerspectiveCamera(32,1,.025,65)
      lookInside(T,camera,car,.9)
      const eye=camera.position
      assert.ok(eye.x*side>car.door&&Math.hypot(eye.x,eye.y)<car.inner&&Math.abs(eye.z)<nose)
    }
    releasePods(root)
  }
})
