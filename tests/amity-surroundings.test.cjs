const test=require('node:test')
const assert=require('node:assert/strict')
const {surroundings}=require('../public/amity-surroundings.js')
const {local,lonLat}=require('../public/tunnel-plan.js')
const {contains}=require('../public/yard-plans.js')

// Reference points external to the design. A future change to a pit location
// should cause a re-projection, not a change to the real-world map features.
const claytons=[153.4447505310742,-27.402950639740936]
const reserve=[153.439653,-27.404654]
const same=([x,z],[u,v])=>x===u&&z===v

test('Amity streets, watercourses, protected uses and tie-ins stay geographically fixed when a launch moves',()=>{
 for(const [yard,origin] of [['claytons',claytons],['reserve',reserve]]){
  const [x,z]=local(origin),shifted=lonLat([x+38,z-42])
  const a=surroundings(yard,origin),b=surroundings(yard,shifted)
  const stable=([u,v],[j,k])=>assert.ok(Math.hypot(u-j-38,v-k+42)<.02)
  stable(a.access.point,b.access.point)
  for(const kind of ['roads','water','sensitive']){
   for(const [i,feature] of a[kind].entries()){
    assert.ok(feature.ways.length>0&&feature.path.length>1)
    if(kind==='sensitive')assert.deepEqual(feature.path[0],feature.path.at(-1))
    feature.path.forEach((p,j)=>stable(p,b[kind][i].path[j]))
   }
  }
 }
})

test('Both provisional gates reach a mapped road and the reserve connection traces back to Claytons Road outside the hall',()=>{
 for(const [yard,origin] of [['claytons',claytons],['reserve',reserve]]){
  const {access,roads,sensitive}=surroundings(yard,origin)
  const lane=roads.find(f=>f.name===access.road)
  const main=roads.find(f=>f.name==='Claytons Road')
  assert.equal(access.approved,false)
  assert.ok(lane.path.some(p=>same(p,access.point)))
  for(const site of sensitive)assert.equal(contains(site.path,access.point),false,site.name)
  if(yard==='reserve'){
   // The track leaves the car park, which joins the drive, which joins the street.
   const drive=roads.find(f=>f.name==='Wallum Creek Drive')
   assert.ok(drive.path.some(p=>same(p,lane.path[0])))
   assert.ok(main.path.some(p=>same(p,drive.path[0])))
   const hall=sensitive.find(s=>s.name==='Amity Point Community Centre')
   assert.ok(access.point[1]>Math.max(...hall.path.map(p=>p[1])))
   assert.ok(roads.find(r=>r.name==='Parking aisle').path.some(p=>same(p,access.point)))
   assert.ok(lane.path.slice(0,-1).some(p=>same(p,lane.path.at(-1))))
  }else{
   assert.equal(lane,main)
   assert.ok(access.point[1]<0)
  }
 }
})

test('Wallum Creek is north of the Claytons frontage and wraps east and south of the reserve study area',()=>{
 const creek=yard=>surroundings(yard,yard==='reserve'?reserve:claytons).water.find(f=>f.name==='Wallum Creek').path
 const east=creek('claytons'),west=creek('reserve')
 assert.ok(east.some(([x,z])=>Math.abs(x)<100&&z< -100&&z> -150))
 assert.ok(west.some(([x,z])=>x>90&&x<125&&Math.abs(z)<25))
 assert.ok(west.some(([x,z])=>Math.abs(x)<50&&z>85&&z<120))
 assert.throws(()=>surroundings('unknown',reserve))
 assert.throws(()=>surroundings('reserve',[NaN,0]))
})
