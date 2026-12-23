const test=require('node:test')
const assert=require('node:assert/strict')
const {layouts,clubSize,clubPlace,reservePlan}=require('../public/amity-layout.js')
const {parcels}=require('../public/amity-map.js')
const {local}=require('../public/tunnel-plan.js')
const {contains}=require('../public/yard-plans.js')

test('Claytons launch is at the area centroid of the mapped Lot 23 SL3665',()=>{
 const ring=parcels.find(([lot])=>lot==='23SL3665')[1].map(local)
 const [x,y]=local(layouts.claytons.centre)
 // The signed first moment about the centroid must vanish on both axes.
 let total=0,mx=0,my=0
 for(let i=1;i<ring.length;i++){
  const [a,b]=ring[i-1],[c,d]=ring[i]
  const weight=(a-x)*(d-y)-(c-x)*(b-y)
  total+=weight
  mx+=weight*(a+c-2*x)/3
  my+=weight*(b+d-2*y)/3
 }
 assert.ok(Math.hypot(mx,my)/Math.abs(total)<.01)
})

// Clip the parcel segment against each axis of the pad. Checking just the
// corners would miss an indentation or a strip of land between two pieces.
function touchesPad(a,b,half){
 let first=0,last=1
 for(const axis of [0,1]){
  const step=b[axis]-a[axis]
  if(!step){
   if(Math.abs(a[axis])>half[axis])return false
   continue
  }
  const lo=(-half[axis]-a[axis])/step,hi=(half[axis]-a[axis])/step
  first=Math.max(first,Math.min(lo,hi))
  last=Math.min(last,Math.max(lo,hi))
 }
 return first<=last
}
for(const [key,lot,size] of [['claytons','23SL3665',{width:90,height:60}],['reserve','2SP251715',{width:90,height:60}]]){
 test(key+' original study extent stays wholly inside one mapped parcel polygon',()=>{
  const {centre}=layouts[key],half=[size.width/2,size.height/2]
  const [x,y]=local(centre)
  const polygons=parcels.filter(([id])=>lot===id)
   .map(([,points])=>points.map(local).map(([u,v])=>[u-x,v-y]))
  const ring=polygons.find(p=>contains(p,[0,0]))
  assert.ok(ring)
  assert.deepEqual(ring[0],ring.at(-1))
  for(let i=1;i<ring.length;i++)assert.equal(touchesPad(ring[i-1],ring[i],half),false)
 })
}

test('Reserve South and the later club stay inside the area Luke marked, away from the creek side',()=>{
 const T=require('../public/three.min.js')
 const {amityStudy}=require('../public/amity-network.js')
 const {planYard,assessSite,firstDrives}=require('../public/amity-yard.js')
 const {rectangle,fits,gap,relative}=require('../public/yard-geometry.js')
 const site=assessSite('reserve'),creek=site.water.find(w=>w.name==='Wallum Creek').path
 const here=p=>relative(local(p),site.origin),area=reservePlan.area.map(here),limit=reservePlan.creekSide.map(here)
 assert.ok(contains(area,[0,0]))
 const study=amityStudy(T,'reserve')
 for(const arm of firstDrives){
  const p=planYard(study,arm)
  assert.deepEqual(p.issues,[],arm)
  for(const part of Object.values(p.parts)){
   assert.ok(fits(area,part.ring,1),arm+' '+part.id+' leaves the marked area')
   assert.ok(gap(part.ring,creek,true,false)>=100,arm+' '+part.id+' is too close to the creek')
   assert.ok(gap(part.ring,limit,true,false)>10,arm+' '+part.id+' is near the creek side')
  }
  for(const r of p.road)assert.ok(gap(r.ring,creek,true,false)>=45&&gap(r.ring,limit,true,false)>0,'truck track')
 }
 const club=rectangle('club',here(clubPlace.centre),clubPlace.angle,clubSize.width,clubSize.height)
 assert.ok(fits(area,club.ring,0),'club leaves the marked area')
})
test('A yard moved back towards the creek is refused',()=>{
 const {assessSite,planYard}=require('../public/amity-yard.js')
 const {amityStudy}=require('../public/amity-network.js')
 const site=assessSite('reserve')
 const p=planYard(amityStudy(require('../public/three.min.js'),'reserve'),'point',{...site,spec:{...site.spec,turn:[70,10],rack:[70,35]}})
 assert.ok(p.issues.includes('planned-area')||p.issues.includes('creek-gap'),p.issues.join())
})
