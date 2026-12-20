const {test} = require('node:test')
const assert = require('node:assert/strict')
const {
  defaultRide, rideProfiles, rideKey, sectionShape, sectionMotion, dwellSeconds, changeSeconds
} = require('../public/ride-motion.js')

const node = (distance,radius=Infinity) => ({distance,radius})
const straight = length => [node(0,0),node(length,0)]
const near = (actual,expected) => assert.ok(Math.abs(actual-expected)<1e-8, actual+' versus '+expected)

test('a 36 km/h ceiling needs 50 m to reach and 50 m to brake at 1 m/s²', () => {
  // At 25 m the peak is 5 m/s. At 1 km, cruise lasts 90 seconds.
  for (const [metres,seconds,peak,run] of [
    [25,10,18,15], [100,20,36,25], [101,20.1,36,26], [1000,110,36,115]
  ]) {
    const ride = sectionMotion(straight(metres), {speed:36,accel:1,brake:1})
    near(ride.seconds,seconds)
    near(ride.peakKmh,peak)
    assert.equal(ride.run,run)
  }
  // The five-second margin is once per hop. No platform waits are included.
  const many = [0,2,17,50,330,550,730,951,999,1000].map(m => node(m))
  assert.equal(sectionMotion(many,{speed:36}).run,115)
  assert.equal(dwellSeconds,40)
  assert.equal(changeSeconds,180)
})

test('asymmetric acceleration and braking need different ramp lengths in either direction', () => {
  const settings = {speed:36,accel:0.5,brake:1}
  // 100 m to accelerate over 20 s, 50 m to stop over 10 s.
  for (const reverse of [false,true]) {
    const short = sectionMotion(straight(37.5),settings,reverse)
    near(short.peakKmh,18)
    near(short.seconds,15)
    const long = sectionMotion(straight(1000),settings,reverse)
    near(long.seconds,20+85+10)
    near(long.peakKmh,36)
  }
  // A bend near one end breaks symmetry. Reversing the coordinate system
  // must reproduce the independently computed reverse-direction journey.
  const forward = [node(0,0),node(15,9),node(100,0)]
  const mirrored = [node(0,0),node(85,9),node(100,0)]
  const reverse = sectionMotion(forward,settings,true)
  const mirror = sectionMotion(mirrored,settings)
  near(reverse.seconds,mirror.seconds)
  near(reverse.peakKmh,mirror.peakKmh)
  assert.ok(Math.abs(reverse.seconds-sectionMotion(forward,settings).seconds)>0.1)
})

test('station anchors bound the requested section and the middle radius comes from the sampled geometry', () => {
  // 30–40–50 right triangle. Its circumradius is half the hypotenuse.
  const path = [
    {at:0,x:-10,z:0}, {at:10,x:0,z:0}, {at:40,x:30,z:0},
    {at:80,x:30,z:40}, {at:90,x:30,z:50}
  ]
  assert.deepEqual(sectionShape(path,10,70),[node(0,0),node(30,25),node(70,0)])
  assert.deepEqual(sectionShape(path,0,40),[node(0,0),node(10),node(40,0)])
  assert.throws(() => sectionShape(path,11,69), /anchor/i)
  assert.throws(() => sectionShape(path,10,65), /anchor/i)
})

test('a 25 m bend constrains the sampled speed to 5 m/s at 1 m/s² lateral acceleration', () => {
  const shape = [node(0,0),node(100,25),node(200,0)]
  const trip = sectionMotion(shape,{speed:36,corner:1})
  // On each side of the bend: 50 m accelerating, 12.5 m coasting and
  // 37.5 m slowing, or the same sequence in reverse.
  near(trip.seconds,2*(10+1.25+5))
  near(trip.peakKmh,36)
  assert.equal(trip.run,38)
  near(sectionMotion(straight(200),{speed:36}).seconds,30)
  near(sectionMotion(shape,{speed:18}).seconds,sectionMotion(straight(200),{speed:18}).seconds)
  near(sectionMotion([node(0,0),node(100,0),node(200,0)],{speed:36}).seconds,40)
})

test('higher speed limits can shorten trips but cannot remove the short-hop limit', () => {
  const shape = [node(0,0),node(80,24),node(170),node(700,60),node(1340,0)]
  for (const reverse of [false,true]) {
    for (const settings of Object.values(rideProfiles)) {
      let previous = Infinity
      for (const speed of [1,10,20,36,50,80,100,120]) {
        const x = sectionMotion(shape,{...settings,speed},reverse)
        assert.ok(x.seconds <= previous+1e-8 && x.seconds >= 1340/(speed/3.6))
        assert.ok(x.peakKmh > 0 && x.peakKmh <= speed)
        previous = x.seconds
      }
    }
  }
  const times = ['gentle','regular','brisk'].map(key => sectionMotion(shape,rideProfiles[key]).seconds)
  assert.ok(times[0] > times[1] && times[1] > times[2])
  near(sectionMotion(straight(100),{speed:120}).seconds,20)
  near(sectionMotion(straight(100),{speed:100}).peakKmh,36)
})

test('every motion setting affects the cache key and invalid numbers fail before a journey is timed', () => {
  const keys = new Set([rideKey(defaultRide)])
  for (const key of ['speed','accel','brake','corner']) {
    const [min,max] = key==='speed' ? [1,120] : [0.4,1.5]
    for (const value of [min,max]) keys.add(rideKey({...defaultRide,[key]:value}))
    for (const value of [NaN,Infinity,-Infinity,min-0.01,max+0.01,null,'1']) {
      assert.throws(() => sectionMotion(straight(100),{[key]:value}),RangeError)
    }
  }
  assert.equal(keys.size,9)
})
