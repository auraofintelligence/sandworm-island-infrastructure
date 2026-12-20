const test = require('node:test')
const assert = require('node:assert/strict')
const {ferryRuns, crossingMinutes} = require('../public/island-ferries.js')

const passenger = (runs, port) => runs.filter(run => !run.vehicle && run.port === port)
const cars = runs => runs.filter(run => run.vehicle)
const totals = (runs, key) => runs.reduce((sum, run) => sum + run[key], 0)

test('Cleveland departures become island arrivals, with operator-specific return times', () => {
  const runs = ferryRuns()
  const junner = passenger(runs, 'junner')
  const one = passenger(runs, 'one')
  assert.deepEqual(junner.map(run => run.arrive), [310,370,430,490,565,640,715,790,865,955,1045,1120,1180])
  assert.deepEqual(one.map(run => run.arrive), [305,365,425,485,560,635,710,785,860,950,1025,1100,1175])
  assert.deepEqual(one.map(run => run.depart), [315,375,435,495,570,645,720,795,870,975,1050,1125,1185])
  assert.deepEqual(junner.map(run => run.depart), one.map(run => run.depart))
  assert.equal(totals(junner, 'seats'), 13 * 198)
  assert.equal(totals(one, 'seats'), 13 * 150)
  assert.equal(totals([...junner,...one], 'slots'), 0)
  assert.ok(runs.every(run => !run.extra && !run.cancelled))
})

test('Base vehicle roster alternates vessels, with distinct deck and passenger limits', () => {
  const runs = cars(ferryRuns())
  assert.deepEqual(runs.map(run => run.arrive), [410,470,530,620,680,770,830,890,980,1040])
  assert.deepEqual(runs.map(run => run.depart), [420,480,540,630,690,780,840,900,990,1050])
  for (const [i, run] of runs.entries()) {
    assert.equal(run.port, 'junner')
    assert.deepEqual([run.ship, run.slots, run.seats], i%2 ? ['Sea Breeze',60,295] : ['Minjerribah',52,398])
  }
  assert.equal(totals(runs, 'slots'), 560)
  assert.equal(totals(runs, 'seats'), 3465)
})

test('Late services vary by weekday, public holiday and summer school holidays', () => {
  for (let weekday=0; weekday<7; weekday++) {
    const runs = ferryRuns({weekday})
    assert.equal(passenger(runs, 'junner').at(-1).depart, weekday>=4 ? 1245 : 1185)
    assert.equal(passenger(runs, 'one').at(-1).depart, weekday>=3 ? 1260 : 1185)
  }
  for (const options of [{holiday:true}, {summer:true}]) {
    assert.equal(passenger(ferryRuns(options), 'one').at(-1).depart, 1260)
    assert.equal(passenger(ferryRuns(options), 'junner').length, 13)
  }
  const christmas = ferryRuns({christmas:true, weekday:4, holiday:true, summer:true})
  const junner = passenger(christmas, 'junner')
  assert.deepEqual([junner.length, junner[0].arrive, junner.at(-1).depart], [12,370,1185])
  assert.deepEqual(cars(christmas), cars(ferryRuns()))
  assert.equal(passenger(christmas, 'one').length, 0)
})

test('Added round trips respect crossing and turnaround times on each reserve vessel', () => {
  for (const count of [0,1,2,3,4,5]) {
    const runs = ferryRuns({extraJunner:count, extraOne:count, extraCar:count})
    const added = runs.filter(run => run.extra)
    assert.equal(added.length, Math.min(count,4)*3)
    assert.equal(totals(cars(added), 'slots'), Math.min(count,4)*52)
    assert.equal(totals(cars(added), 'seats'), Math.min(count,4)*395)
    assert.deepEqual(runs.filter(run => !run.extra), ferryRuns())
    const nextAvailable = new Map()
    for (const [i, run] of runs.entries()) {
      if (i) assert.ok(runs[i-1].arrive <= run.arrive)
      const crossing = crossingMinutes(run)
      assert.equal(crossing, run.vehicle ? 50 : run.port === 'one' ? 20 : 25)
      if (run.extra && run.port === 'one') assert.equal(run.depart - run.arrive, 10)
      const turn = run.vehicle ? 10 : 5
      assert.ok(run.depart >= run.arrive + turn)
      assert.ok(run.arrive - crossing >= (nextAvailable.get(run.ship) || 0))
      nextAvailable.set(run.ship, run.depart + crossing + turn)
    }
  }
})

test('A breakdown withdraws whole pairs on the selected service only and preserves nominal capacity', () => {
  const options = {extraJunner:2, extraOne:2, extraCar:2}
  for (const [loss, ship] of [['junner','Yalingbila'], ['one','Stradbroke Flyer'],
    ['minjerribah','Minjerribah'], ['breeze','Sea Breeze'], ['extra',null]]) {
    const runs = ferryRuns({...options, loss, lossStart:0, lossEnd:1440})
    assert.deepEqual(runs, ferryRuns(options).map(run => ({...run, cancelled: ship ? run.ship===ship : run.extra})))
  }
  const cancelled = lossStart => ferryRuns({loss:'minjerribah', lossStart, lossEnd:lossStart+1})
    .filter(run => run.cancelled).map(run => run.depart)
  assert.deepEqual(cancelled(359), [])
  assert.deepEqual(cancelled(360), [420])
  assert.deepEqual(cancelled(420), [420])
  assert.deepEqual(cancelled(421), [])
})

test('Scenario inputs adjust passenger and vehicle space independently without affecting the next run', () => {
  const runs = ferryRuns({mSlots:0, sbSlots:40, flyer:175, yalingbila:190, extraJunner:1, extraOne:1})
  assert.equal(cars(runs).length, 10)
  assert.equal(totals(cars(runs), 'slots'), 200)
  assert.equal(totals(passenger(runs, 'one'), 'seats'), 14 * 175)
  assert.equal(totals(passenger(runs, 'junner'), 'seats'), 14 * 190)
  assert.equal(totals(cars(ferryRuns()), 'slots'), 560)
})
