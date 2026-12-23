const test=require('node:test')
const assert=require('node:assert/strict')
const {pumpSites,pumpViews,pumpAnnotations,pumpStory}=require('../public/amity-pumps.js')
const frames=require('../public/images/amity-coast/frames.json')

// Approximate feature centres and tolerances measured on the local Queensland
// aerial images. Recheck against the operator's plan if replacing a photo.
const features={
 spit:{intake:[661,826,6],house:[818,749,8],jets:[969,742,20],outlet:[859,396,10]},
 tweed:{intake:[1086,767,6],house:[1180,835,8],jets:[1267,813,18],outlet:[1052,525,10]}
}

for(const site of Object.keys(features)){
 test(site+' intake, pump house, jet array and outlet register with the aerial landmarks',()=>{
  const [west,south,east,north,width,height]=frames[site]
  const [cx,cy,dx,dy]=pumpViews[site]
  const pins=[]
  pumpAnnotations(site,()=>{},(...pin)=>pins.push(pin))
  for(const [role,[x,y,tolerance]] of Object.entries(features[site])){
   const [label,lon,lat]=pumpSites[site][role]
   assert.ok(pins.some(([name,a,b])=>name===label&&a===lon&&b===lat),role)
   assert.ok(Math.abs(cx-lon)<dx/2&&Math.abs(cy-lat)<dy/2,label+' outside initial view')
   const offset=Math.hypot(width*(lon-west)/(east-west)-x,height*(north-lat)/(north-south)-y)
   assert.ok(offset<=tolerance,label+' misses the landmark by '+offset.toFixed(1)+' pixels')
  }
 })
 test(site+' maps only the possible drift beyond the outlet, never an inferred pipeline',()=>{
  const paths=[]
  const [,lon,lat]=pumpSites[site].outlet
  pumpAnnotations(site,(path,kind)=>paths.push({path,kind}),()=>{})
  assert.equal(paths.length,1)
  const [{path,kind}]=paths
  assert.equal(kind,undefined)
  assert.ok(Math.hypot(path[0][0]-lon,path[0][1]-lat)<.002)
  assert.ok(path.every(([,y])=>y>pumpSites[site].intake[2]))
  assert.match(pumpStory(site),/approximate/)
  assert.match(pumpStory(site),/possible drift/)
 })
}

test('The Tweed pumping plant and Snapper Rocks East discharge are distinct',()=>{
 assert.match(pumpSites.tweed.house[0],/Letitia/)
 assert.match(pumpSites.tweed.outlet[0],/Snapper.*outlet/i)
 assert.match(pumpStory('tweed'),/Snapper Rocks East is the main outlet/)
 assert.match(pumpStory('tweed'),/tweedsandbypass\.nsw\.gov\.au/)
 assert.match(pumpStory('spit'),/gcwa\.qld\.gov\.au/)
 assert.equal(pumpStory('amity'),'')
})
