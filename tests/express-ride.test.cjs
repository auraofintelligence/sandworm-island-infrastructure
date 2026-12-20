const {test}=require('node:test')
const assert=require('node:assert/strict')
const {expressRide,fastestExpress}=require('../public/express-ride.js')
const {directRide}=require('../public/pod-dispatch.js')
const {layout}=require('../public/island-growth.js')
const {sectionMotion,sectionShape}=require('../public/ride-motion.js')
const active=[0,1,2,3,4,5,6,7]
const c={speed:120,accel:.6,brake:1.4,corner:.5}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' vs '+b)

test('each individual island section agrees with dispatch in both directions',()=>{
 for(const line of layout([],c).lines){
  for(const [i,metres] of line.distances.entries()){
   const a=line.stops[i],b=line.stops[(i+1)%line.stops.length]
   for(const [from,to,dir] of [[a,b,1],[b,a,-1]]){
    const base=line.timing[dir===1?0:1][i]
    const ride=expressRide([{line:line.id,dir,from,to,metres}],c)
    near(ride.seconds,base.seconds)
    near(ride.peakKmh,base.peakKmh)
    assert.equal(ride.run,base.run)
   }
  }
 }
})

test('Lookout Ridge uses the continuous sampled curve and respects the corner limit',()=>{
 const line=layout([],c).lines[6]
 const path=directRide([6],50,18,c).path
 const ride=expressRide(path,c)
 const continuous=sectionMotion(sectionShape(line.fullPath,0,line.length),c)
 near(ride.seconds,continuous.seconds)
 near(ride.peakKmh,continuous.peakKmh)
 assert.ok(ride.peakKmh<c.speed)
 assert.ok(ride.seconds>expressRide(path,{...c,corner:1.5}).seconds)
 assert.ok(ride.run<path.at(-1).exit)
 assert.equal(ride.run,Math.ceil(ride.seconds)+5*path.length)
})

test('the Dunwich loop seam is a bypass in either direction',()=>{
 const forward=directRide([0],5,1,c).path
 const backward=directRide([0],1,5,c).path
 assert.deepEqual(forward.map(e=>e.to),[0,1])
 const ride=expressRide(forward,c)
 const reverse=expressRide(backward,{...c,accel:c.brake,brake:c.accel})
 near(ride.seconds,reverse.seconds)
 near(ride.peakKmh,reverse.peakKmh)
 assert.ok(ride.seconds<forward.reduce((s,e)=>s+expressRide([e],c).seconds,0))
})

test('changing lines forces a stop, with no added platform or transfer time',()=>{
 const path=directRide([0,4],2,27,c).path
 assert.deepEqual(path.map(e=>e.line),[0,4])
 const [a,b]=path.map(e=>expressRide([e],c))
 const ride=expressRide(path,c)
 near(ride.seconds,a.seconds+b.seconds)
 near(ride.peakKmh,Math.max(a.peakKmh,b.peakKmh))
 assert.equal(ride.run,Math.ceil(a.seconds+b.seconds)+10)
})

test('One Mile to Gorge Walk compares the same route against a fifteen-minute target',()=>{
 const settings={speed:100}
 const trip=directRide(active,0,18,settings)
 const ride=expressRide(trip.path,settings)
 assert.ok(ride.run<900)
 assert.ok(trip.arrival>900)
 assert.ok(ride.peakKmh<=settings.speed)
})

test('an empty trip takes no time and invalid settings or unconnected edges fail',()=>{
 assert.deepEqual(expressRide([]),{seconds:0,peakKmh:0,run:0})
 const path=directRide([0],5,1).path
 assert.throws(()=>expressRide(path,{speed:0}),RangeError)
 assert.throws(()=>expressRide([path[0],path[0]]),RangeError)
 assert.throws(()=>expressRide([{...path[0],to:3}]),RangeError)
})

test('raising the speed limit never slows the fastest express on the three benchmark routes',()=>{
 for(const [from,to] of [[4,7],[4,18],[7,18]]){
  let previous=Infinity
  for(const speed of [80,90,100,110,120]){
   const trip=fastestExpress(from,to,{speed})
   assert.ok(trip.run<=previous,from+' to '+to+' at '+speed+' km/h')
   previous=trip.run
   assert.equal(trip.path[0].from,from)
   assert.equal(trip.path.at(-1).to,to)
   assert.equal(new Set([from,...trip.path.map(e=>e.to)]).size,trip.path.length+1)
   assert.equal(trip.run,expressRide(trip.path,{speed}).run)
   near(trip.metres,trip.path.reduce((m,e)=>m+e.metres,0))
   assert.ok(trip.peakKmh<=speed)
  }
 }
})

test('Amity to Point Lookout can keep its through run when stopping pods take a different route',()=>{
 const settings={speed:110}
 const stopPath=directRide(active,7,18,settings).path
 const trip=fastestExpress(7,18,settings)
 assert.ok(trip.path.every(e=>e.line===1))
 assert.ok(trip.run<expressRide(stopPath,settings).run)
 assert.equal(trip.run+40,531)
})

test('express results share a ride profile cache while respecting changes to motion and endpoints',()=>{
 const trip=fastestExpress(4,18,c)
 assert.equal(fastestExpress(4,18,{...c,seats:1}),trip)
 assert.notEqual(fastestExpress(18,4,c),trip)
 assert.notEqual(fastestExpress(4,18,{...c,corner:1.4}).seconds,trip.seconds)
 for(const [from,to] of [[4,4],[0,60],[-1,5],[2.5,3]])assert.equal(fastestExpress(from,to,c),null)
 assert.throws(()=>fastestExpress(4,18,{speed:121}),RangeError)
})
