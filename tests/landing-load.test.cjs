const test = require('node:test')
const assert = require('node:assert/strict')
const {vessels, boatLimits, landingLoad} = require('../public/landing-load.js')

test('illustrations, passenger caps and car spaces match each ferry and the combined option', () => {
  assert.deepEqual(vessels.map(v => [v.id,v.seats,v.slots,v.tile]), [
    ['yalingbila',198,0,0], ['legacy',150,0,1], ['minjerribah',398,52,2],
    ['breeze',295,60,3], ['quandamooka',395,52,4], ['calypso',250,0,5], ['both',348,0,0]
  ])
  for (const {id,seats,slots} of vessels) assert.deepEqual(boatLimits[id], {seats,slots})
  assert.equal(boatLimits.both.seats, boatLimits.yalingbila.seats + boatLimits.legacy.seats)
  assert.match(vessels.find(v => v.id === 'legacy').note, /design/i)
  assert.match(vessels.find(v => v.id === 'calypso').note, /historical/i)
})

test('a full passenger ferry feeds one queue and unused buses stay visible', () => {
  assert.deepEqual(landingLoad(), {
    people:198, cars:0, maxCars:0, drivers:0, walkers:198, other:0,
    queue:198, boarded:150, waiting:48, needed:4, loads:[50,50,50]
  })
  const both = landingLoad({id:'both', cars:60, buses:8})
  assert.equal(both.cars, 0)
  assert.equal(both.needed, 7)
  assert.deepEqual(both.loads, [50,50,50,50,50,50,48,0])
  assert.deepEqual(landingLoad({id:'legacy', people:0}).loads, [0,0,0])
})

test('vehicle passengers count against the same passenger cap, before selecting bus users', () => {
  assert.deepEqual(landingLoad({id:'minjerribah', cars:80, busShare:50}), {
    people:398, cars:52, maxCars:52, drivers:156, walkers:242, other:121,
    queue:121, boarded:121, waiting:0, needed:3, loads:[50,50,21]
  })
  const run = landingLoad({id:'breeze', people:33, cars:50, occupants:8, busShare:50})
  assert.equal(run.maxCars, 4)
  assert.equal(run.drivers, 32)
  assert.equal(run.walkers, 1)
  assert.equal(run.queue, 1)
})

test('no public buses leaves all riders waiting, even if enough buses would normally be present', () => {
  const run = landingLoad({id:'legacy', buses:0})
  assert.equal(run.needed, 3)
  assert.equal(run.boarded, 0)
  assert.equal(run.waiting, 150)
  assert.deepEqual(run.loads, [])
  const noRiders = landingLoad({id:'calypso', busShare:0})
  assert.equal(noRiders.other, 250)
  assert.equal(noRiders.needed, 0)
})

test('limits apply to form values, anomalous inputs and unrecognised vessels', () => {
  const run = landingLoad({id:'breeze', people:400, cars:88, occupants:0, busShare:120, buses:20, seats:150})
  assert.equal(run.people, 295)
  assert.equal(run.drivers, 60)
  assert.deepEqual(run.loads, [120,115,0,0,0,0,0,0,0,0,0,0])
  assert.equal(landingLoad({people:-50}).people, 0)
  assert.equal(landingLoad({people:'9', busShare:'25', seats:0, buses:-2}).needed, 2)
  assert.deepEqual(landingLoad({people:NaN, seats:Infinity, buses:Infinity}), landingLoad())
  assert.throws(() => landingLoad({id:'constructor'}), RangeError)
})

test('people and seats balance for empty, partial and full decks at every listed landing', () => {
  for (const {id,seats:cap,slots} of vessels) {
    for (const people of [0,1,cap-1,cap]) for (const occupants of [1,3,8]) {
      for (const cars of [0,24,70]) for (const busShare of [0,33.5,100]) {
        const r = landingLoad({id,people,cars,occupants,busShare,buses:5,seats:43})
        assert.ok(r.cars <= slots && r.cars <= r.maxCars && r.drivers === r.cars * occupants)
        assert.equal(r.drivers + r.walkers, people)
        assert.equal(r.drivers + r.other + r.boarded + r.waiting, people)
        assert.equal(r.loads.reduce((sum,n) => sum+n,0), r.boarded)
        assert.ok(r.loads.every(n => Number.isInteger(n) && n >= 0 && n <= 43))
        assert.equal(r.needed, Math.ceil(r.queue/43))
      }
    }
  }
})
