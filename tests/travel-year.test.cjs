const test = require('node:test')
const assert = require('node:assert/strict')
const {travelYear} = require('../public/travel-year.js')
const {travelCalendar} = require('../public/travel-calendar.js')

const sum = (rows, value) => rows.reduce((n, row) => n + value(row), 0)
const normal = travelYear()

test('a financial year includes July arrivals and prior stays but no warm-up days in its totals', () => {
  const {days, totals} = normal
  const schedule = travelCalendar()
  assert.equal(days.length, 365)
  assert.equal(days[0].date, '2025-07-01')
  assert.ok(days[0].open > 2200)
  assert.equal(days.at(-1).date, '2026-06-30')
  for (const [i,d] of days.entries()) {
    const c = schedule[i]
    assert.equal(d.day, i+1)
    assert.equal(d.date, c.date)
    assert.equal(d.weekday, c.weekday)
    assert.equal(d.dayVisits, c.footDay + 3*c.carDay)
    assert.equal(d.staying, c.footStay + 3*c.carStay)
    if (i) {
      assert.equal(d.open, days[i-1].close)
      assert.equal(d.openCars, days[i-1].closeCars)
      assert.deepEqual(d.incoming, days[i-1].mainland)
      assert.deepEqual(d.outgoing, days[i-1].island)
    }
    assert.equal(d.close, d.open + d.in.people - d.out.people)
    assert.equal(d.closeCars, d.openCars + d.in.cars - d.out.cars)
  }
  assert.equal(totals.visits, 420000)
  assert.equal(totals.day, 160860)
  assert.equal(totals.overnight, 259140)
  assert.equal(totals.nights, 881076)
  assert.equal(totals.visitorNights, sum(days,d => d.visitorNights))
  assert.equal(totals.boardings, sum(days,d => sum(d.runs,r => r.boarded)))
  assert.equal(totals.commuterLegs, sum(days,d => d.commute.legs))
})

test('the historical 2018 comparison charges the ferry return once per visit and uses raw dollars', () => {
  const {totals} = travelYear({visits:375000, dayShare:100/3, nights:3.7})
  assert.equal(totals.visits, 375000)
  assert.equal(totals.day, 125000)
  assert.equal(totals.overnight, 250000)
  assert.equal(totals.nights, 925000)
  assert.equal(totals.travel, 43250000)
  assert.equal(totals.other, 130850000)
  assert.equal(totals.spend, 174100000)
  assert.equal(totals.travel + totals.other, totals.spend)
})

test('an afternoon ferry failure strands both groups and reduces the next morning’s available residents', () => {
  const residents = 200
  const {days,totals} = travelYear({residents, incident:'2025-07-15', loss:'junner', hour:13, duration:8})
  const schedule = travelCalendar()
  const incident = days.findIndex(d => d.date === '2025-07-15')
  const fault = days[incident], next = days[incident+1]
  assert.ok(fault.ferries.some(f => f.cancelled))
  assert.ok(fault.commute.away > 0 && fault.commute.workers > 0)
  assert.equal(next.commute.outward, residents - fault.commute.away)
  assert.ok(next.commute.missed > fault.commute.missed)
  assert.equal(next.commute.away + next.commute.workers, 0)

  // Rebuild resident absences and visiting workers from the actual manifests.
  // Only a first leg consumes a new daily commute. A late return belongs to
  // its original request even if it boards on the following day.
  let away = 0, workers = 0, visitors = days[0].open - residents
  let missed = 0, legs = 0
  for (const [i,d] of days.entries()) {
    const residentOut = sum(d.ferries, f => f.out.returnHome)
    const residentHome = sum(d.ferries, f => f.in.returnHome)
    const workerIn = sum(d.ferries, f => f.in.commuting - f.in.returnHome)
    const workerHome = sum(d.ferries, f => f.out.commuting - f.out.returnHome)
    const visitorIn = sum(d.ferries, f => f.in.people - f.in.commuting)
    const visitorOut = sum(d.ferries, f => f.out.people - f.out.commuting)
    const c = d.commute
    assert.ok(residentOut <= residents - away)
    assert.equal(residentOut + workerIn + c.missed, schedule[i].commutes)
    assert.equal(c.legs, residentOut + residentHome + workerIn + workerHome)
    away += residentOut - residentHome
    workers += workerIn - workerHome
    visitors += visitorIn - visitorOut
    assert.ok(away >= 0 && workers >= 0 && visitors >= d.closeCars * 3)
    assert.equal(c.away, away)
    assert.equal(c.workers, workers)
    assert.equal(d.visitorNights, visitors)
    assert.equal(d.close, residents - away + workers + visitors)
    missed += c.missed
    legs += c.legs
  }
  assert.ok(missed > 0)
  assert.equal(totals.commuterLegs, legs)
  assert.equal(legs + away + workers, 2 * (288000 - missed))
})

test('out-of-range resident shares cannot move people between the two commuter groups', () => {
  for (const residentShare of [-1,101,NaN])
    assert.throws(() => travelYear({residentShare}), RangeError)
})
