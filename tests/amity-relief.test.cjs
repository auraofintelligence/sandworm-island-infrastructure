const {test}=require('node:test')
const assert=require('node:assert/strict')
const {groundAt,groundStats,reliefOrigins,reliefSource}=require('../public/amity-relief.js')
const {layouts}=require('../public/amity-layout.js')
const {parcels}=require('../public/amity-map.js')
const {local}=require('../public/tunnel-plan.js')
const rectangle=(west,north,east,south)=>[[west,north],[east,north],[east,south],[west,south]]
const offset=(yard,ll)=>local(ll).map((v,i)=>v-local(reliefOrigins[yard])[i])

test('The terrain stays registered to the map, including split reserve parcels',()=>{
 for(const yard of ['claytons','reserve']){
  assert.deepEqual(layouts[yard].centre,reliefOrigins[yard],
   'If the pit moves, transform the local geometry to the fixed DEM origin before sampling')
 }
 const pieces=parcels.filter(([id])=>id==='2SP251715')
 assert.ok(pieces.length>1)
 for(const [id,ring] of parcels){
  const yard=id==='23SL3665'?'claytons':'reserve'
  const stats=groundStats(yard,ring.map(ll=>offset(yard,ll)))
  assert.equal(stats.coverage,1)
  assert.ok(stats.count>0&&stats.range>0&&stats.min<=stats.mean&&stats.mean<=stats.max)
 }
})

// A fixed spot on the reserve, whatever happens to the yard.
const spot=offset('reserve',[153.439653,-27.404654])

test('The GA extract agrees with spot levels and east/south orientation at Amity',()=>{
 // Independently checked GA service pixels, in metres rounded to 0.1.
 assert.equal(reliefSource.spacing,5)
 assert.ok(Math.abs(groundAt('claytons',0,0)-3.4)<.1)
 assert.ok(Math.abs(groundAt('reserve',...spot)-2)<.1)
 // Same geographic pixel approached from both local reference frames.
 const [x,z]=offset('reserve',reliefOrigins.claytons)
 assert.equal(groundAt('reserve',x,z),groundAt('claytons',0,0))
 // East of Claytons and south of the lot the ground rises rapidly. Flipping
 // either local axis should break this comparison.
 assert.ok(groundAt('claytons',80,100)>20)
 assert.ok(groundAt('claytons',80,-100)<5&&groundAt('claytons',-80,100)<5)
})

test('A local hollow is visible even when the average slope appears gentle',()=>{
 // Fixed reference rectangles are samples of terrain, not the working pads.
 const north=groundStats('claytons',rectangle(-45,-30,45,30))
 const south=groundStats('reserve',rectangle(spot[0]-90,spot[1]-60,spot[0]+90,spot[1]+60))
 assert.ok(north.slopePct>1&&north.slopePct<1.5)
 assert.ok(north.downhillDeg>290&&north.downhillDeg<315)
 assert.ok(south.slopePct>1.7&&south.slopePct<2.2)
 assert.ok(south.downhillDeg>170&&south.downhillDeg<190)
 assert.ok(south.range>3.5&&south.range<4)
 assert.ok(south.count>north.count)
})

test('Equipment footprints omit the ground between them and never count overlaps twice',()=>{
 const a=rectangle(-50,-50,10,10),b=rectangle(-10,-50,50,10),c=rectangle(-50,25,50,40)
 const joined=groundStats('reserve',rectangle(-50,-50,50,10))
 const extra=groundStats('reserve',c)
 const overlap=groundStats('reserve',[a,b,a.slice().reverse()])
 assert.deepEqual(overlap,joined)
 const both=groundStats('reserve',[a,b,c])
 assert.equal(both.count,joined.count+extra.count)
 assert.ok(Math.abs(both.mean*both.count-joined.mean*joined.count-extra.mean*extra.count)<1e-8)
})

test('Incomplete, insufficient and invalid terrain cannot establish a level site',()=>{
 assert.equal(groundAt('claytons',500,0),null)
 assert.equal(groundAt('reserve',NaN,1),null)
 const missing=groundStats('claytons',rectangle(300,0,360,50))
 assert.equal(missing.coverage,0)
 assert.equal(missing.range,null)
 assert.equal(missing.slopePct,null)
 const partial=groundStats('claytons',rectangle(180,-50,300,50))
 assert.ok(partial.coverage>0&&partial.coverage<1)
 assert.equal(partial.downhillDeg,null)
 assert.equal(partial.slopePct,null)
 const narrow=groundStats('claytons',rectangle(-50,-2,50,2))
 assert.equal(narrow.slopePct,null)
 assert.throws(()=>groundStats('reserve',[[1,2],[2,3],[3,NaN]]))
 assert.throws(()=>groundStats('claytons',[]))
 assert.throws(()=>groundStats('unknown',rectangle(1,2,3,4)))
})
