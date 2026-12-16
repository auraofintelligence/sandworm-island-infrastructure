const {test}=require('node:test')
const assert=require('node:assert/strict')
const T=require('../public/three.min.js')
const {northSite,spine}=require('../public/mallon-layout.js')
const {mallonRoute,mallonDatum,mallonReserve}=require('../public/mallon-route.js')
const {campusLayout,fitsRect,overlapsRect}=require('../public/mallon-campus.js')
const {saddlePitch}=require('../public/mallon-loading.js')
const {createLaunch}=require('../public/mallon-launch.js')
const {rear,entryPlan,trolley,buildEntry}=require('../public/mallon-entry.js')

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b)
const samePose=(a,b)=>{near(a.x,b.x);near(a.z,b.z);near(a.angle,b.angle)}
const up=new T.Vector3(0,1,0)
// Use Three's transforms independently of the entry layout maths. The
// dispatch origin is the first saddle, while the track follows the centre.
function world(frame,x=0,z=0,angle=0){
  const p=new T.Vector3(x,0,z).applyAxisAngle(up,frame.angle)
  return {x:frame.x+p.x,z:frame.z+p.z,angle:frame.angle+angle}
}
const origin={x:0,z:0,angle:0}
const vehicle={width:4.6,depth:2.52}
const half=vehicle.width/2

for(const [option,max] of [['original',22],['shared-north',16],['north',14],['both',22],['south',22]]){
  const route=mallonRoute(T,undefined,option)
  const datum=mallonDatum(T,route)
  const pad=rear(datum,false)
  const planFor=bays=>entryPlan(northSite,pad,bays,option)

  test('Mallon North ('+option+') follows the first drive and fits the mapped boundary',()=>{
    const [reserve]=mallonReserve(T,route)
    samePose(pad,{x:datum.x,z:datum.z,angle:datum.turn})
    const reference=planFor(1)
    assert.ok(reference)
    for(let n=1;n<=northSite.maxBays;n++){
      const plan=planFor(n)
      if(n>max){
        assert.equal(plan,null,'oversize plant accepted at '+n+' banks')
        continue
      }
      assert.ok(plan,n+' banks')
      const {hub,shop,mill,bed,site,lanes}=plan
      samePose(hub,reference.hub)
      samePose(shop,reference.shop)
      samePose(bed,reserve)
      samePose(world(bed,bed.width/2),pad)
      samePose(world(mill,-mill.width/2),world(hub,-8))
      samePose(world(shop,-21,-6),world(pad,plan.door))
      assert.deepEqual([bed.width,bed.depth],[reserve.w,reserve.d])
      assert.equal(mill.width,spine(n).width)
      near(site.plantYaw,hub.angle)
      near(site.shopYaw,shop.angle)
      near(hub.x+site.dx,shop.x)
      near(hub.z+site.dz,shop.z)
      const structures=[mill,shop,bed]
      for(const [i,a] of structures.entries()){
        assert.ok(fitsRect(northSite,a))
        assert.ok(!structures.slice(i+1).some(b=>overlapsRect(a,b)))
      }
      assert.ok(lanes.length&&lanes.every(lane=>fitsRect(northSite,lane)))
    }
    assert.equal(entryPlan(northSite,{...pad,x:pad.x+500},1,option),null)
  })

  test('Mallon North ('+option+') trolley centre passes the −8 m gate, turns and enters the launch in line',()=>{
    const plan=planFor(5)
    const {hub,straight,length}=plan
    for(const width of [.9144,1.524,2]){
      const pitch=saddlePitch({width})
      const start=-8-2.34-pitch/2
      const pose=s=>trolley(plan,s,pitch)
      samePose(pose(start).local,{...origin,x:2.34})
      samePose(pose(0).local,{...origin,x:-8-pitch/2})
      samePose(pose(0).world,world(hub,-8))
      samePose(pose(straight).world,world(hub,-8-straight))
      samePose(pose(length).world,pad)
      samePose(pose(length+3.2).world,world(pad,-3.2))
      near(pose(length).local.angle,Math.PI/2)
      // Both saddles stay on one rigid chassis even while straddling a
      // transition. Test the exact joins too, including the replay handoff.
      const samples=[start,0,straight,length,length+3.2]
      for(let s=start;s<length+3.2;s+=.08)samples.push(s)
      for(const s of samples){
        const {world:centre,local}=pose(s)
        const front=world(hub,local.x,local.z,local.angle)
        samePose(world(front,pitch/2),centre)
        samePose(world(front,pitch),world(centre,pitch/2))
        const q=pose(s+1e-6).world
        near((q.x-centre.x)*1e6,-Math.cos(centre.angle))
        near((q.z-centre.z)*1e6,Math.sin(centre.angle))
        assert.ok(q.angle>=centre.angle-1e-9&&q.angle-centre.angle<1e-6)
      }
    }
  })

  test('Mallon North ('+option+') keeps the loaded trolley clear of the plant, parts shop and portal edges',()=>{
    for(const n of [1,max]){
      const plan=planFor(n)
      const {hub,mill,bed,site,shop,length}=plan
      const campus=campusLayout(hub.x,hub.z,n,site,[bed],northSite)
      // The paved apron shares the road. Check the fabrication tent itself
      // with an allowance for its projecting door trim and column feet.
      const obstacles=[
        {...world(shop,0,-6),width:42.5,depth:18.5},
        ...campus.occupied.slice(2),...campus.solar,...campus.roads,...campus.zones,
        ...campus.trees.map(([x,z,r])=>({x,z,width:2*r,depth:2*r}))
      ]
      // The two sides of the factory hood have 1.57 m clear half-width.
      for(const side of [-1,1]){
        obstacles.push({...world(hub,-2.8,side*1.64),width:10.32,depth:.14})
        // Keep the open gable and the liner racks clear while the front
        // corners of the turning chassis enter the shed ahead of the centre.
        obstacles.push({...world(pad,-3.5,side*4.5),width:7,depth:3})
      }
      for(let s=-11;s<=length+3.2;s+=.05){
        const car={...trolley(plan,s,2.14).world,...vehicle}
        assert.ok(fitsRect(northSite,car))
        assert.ok(!obstacles.some(a=>overlapsRect(a,car)),'vehicle at '+s)
        if(s>=half)assert.ok(!overlapsRect(car,mill))
        if(s<length-2.75)assert.ok(!overlapsRect(car,bed))
        if(s<0||s>length)continue
        const road={...car,width:.05,depth:4.6}
        assert.ok(fitsRect(northSite,road))
        assert.ok(!obstacles.some(a=>overlapsRect(a,road)),'road at '+s)
        if(s>.03)assert.ok(!overlapsRect(road,mill))
        if(s<length-.03)assert.ok(!overlapsRect(road,bed))
      }
    }
  })
}

test('North running surface supports the tyre paths from the factory apron through the temporary deck',()=>{
  const route=mallonRoute(T,undefined,'north')
  const plan=entryPlan(northSite,rear(mallonDatum(T,route),false),5,'north')
  const {root,bridge,finish}=buildEntry(T,new T.Group(),plan)
  assert.equal(bridge.visible,false)
  bridge.visible=true
  finish('asphalt')
  root.updateMatrixWorld(true)
  const surfaces=root.children.filter(o=>o.isMesh&&o.visible)
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0))
  const pitch=saddlePitch({width:2})
  for(let s=0;s<=plan.length+3.2;s+=.24){
    const {world:centre}=trolley(plan,s,pitch)
    for(const axle of [-.752,-.248,.248,.752])for(const z of [-.84,.84]){
      if(s+1e-5<axle*pitch)continue // axle still on the factory floor
      const wheel=world(centre,axle*pitch,z)
      ray.ray.origin.set(wheel.x,2,wheel.z)
      const [hit]=ray.intersectObjects(surfaces,false)
      assert.ok(hit,'unsupported wheel at '+s)
      near(hit.point.y,.36+.173)
    }
  }
})

test('The launch rollers withdraw clear of the whole temporary deck before the trolley enters',()=>{
  const route=mallonRoute(T,undefined,'original')
  const plan=entryPlan(northSite,rear(mallonDatum(T,route),false),5,'original')
  const {bridge}=buildEntry(T,new T.Group(),plan)
  // Both meshes share launch coordinates. Raise a box from the deck to
  // cover the load. Check triangles because the two side curtains are
  // batched into a single mesh whose bounds span the entire opening.
  const passage=new T.Box3().setFromBufferAttribute(bridge.geometry.attributes.position)
  passage.max.y+=3.3
  const launch=createLaunch(T,{width:2})
  function collisions(progress){
    launch.update(progress)
    launch.group.updateMatrixWorld(true)
    const found=new Set(),triangle=new T.Triangle()
    launch.group.traverseVisible(mesh=>{
      if(!mesh.isMesh)return
      const g=mesh.geometry,idx=g.index,vertices=g.attributes.position
      g.computeBoundingBox()
      for(let i=0;i<(mesh.isInstancedMesh?mesh.count:1);i++){
        const m=new T.Matrix4()
        if(mesh.isInstancedMesh)mesh.getMatrixAt(i,m)
        m.premultiply(mesh.matrixWorld)
        if(!passage.intersectsBox(g.boundingBox.clone().applyMatrix4(m)))continue
        const place=(v,k)=>v.fromBufferAttribute(vertices,idx?idx.getX(k):k).applyMatrix4(m)
        for(let k=0;k<(idx?.count??vertices.count);k+=3){
          place(triangle.a,k);place(triangle.b,k+1);place(triangle.c,k+2)
          if(passage.intersectsTriangle(triangle)){
            found.add(mesh.name||mesh.parent.name)
            break
          }
        }
      }
    })
    return [...found]
  }
  assert.ok(collisions(0).length)
  assert.deepEqual(collisions(1),[])
})
