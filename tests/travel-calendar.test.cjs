const test = require('node:test')
const assert = require('node:assert/strict')
const {travelCalendar} = require('../public/travel-calendar.js')

const fields = ['footDay','footStay','carDay','carStay','commutes']
const sum = (days, field) => days.reduce((total, day) => total + day[field], 0)
const months = days => [...new Set(days.map(d => d.date.slice(0,7)))]
  .map(key => days.filter(d => d.date.startsWith(key)))

test('the Queensland financial year has 365 consecutive dates and Monday-based weekdays', () => {
  const days = travelCalendar()
  assert.equal(days.length, 365)
  assert.equal(days[0].date, '2025-07-01')
  assert.equal(days.at(-1).date, '2026-06-30')
  for (const [i,d] of days.entries()) {
    assert.equal(Date.parse(d.date), Date.parse('2025-07-01') + i * 86400000)
    assert.equal(d.weekday, (i+1)%7)
  }
  assert.deepEqual(days.filter(d => d.peakWeek).map(d => d.date), [
    '2025-12-26','2025-12-27','2025-12-28','2025-12-29','2025-12-30','2025-12-31','2026-01-01'
  ])
})

test('school breaks and full Redland public holidays are independent', () => {
  const days = travelCalendar()
  const changes = days.filter((d,i) => d.calendar !== days[i-1]?.calendar).map(d => [d.date, d.calendar])
  assert.deepEqual(changes, [
    ['2025-07-01','school'], ['2025-07-14','ordinary'], ['2025-09-20','school'],
    ['2025-10-07','ordinary'], ['2025-12-13','summer'], ['2026-01-27','ordinary'],
    ['2026-04-03','school'], ['2026-04-20','ordinary'], ['2026-06-27','school']
  ])
  assert.deepEqual(days.filter(d => d.holiday).map(d => d.date), [
    '2025-08-11','2025-10-06','2025-12-25','2025-12-26','2026-01-01','2026-01-26',
    '2026-04-03','2026-04-04','2026-04-05','2026-04-06','2026-04-25','2026-05-04'
  ])
})

test('annual totals preserve visitor headcount and duration group, even for incomplete car loads', () => {
  for (const {visits=420000,dayShare=38.3,occupants=3,commutes=288000,waterShare=260/4.2} of [
    {}, {visits:0,commutes:0}, {visits:1,occupants:8,waterShare:0}, {visits:15,occupants:8,dayShare:50,waterShare:0},
    {visits:8503,commutes:27,occupants:1,waterShare:100,dayShare:0},
    {visits:32000,commutes:10000,occupants:4,waterShare:0,dayShare:100}
  ]) {
    const days = travelCalendar({visits,dayShare,occupants,commutes,waterShare})
    for (const d of days) for (const k of fields) assert.ok(Number.isSafeInteger(d[k]) && d[k] >= 0)
    const day = Math.round(visits * dayShare / 100)
    assert.equal(sum(days,'footDay') + occupants * sum(days,'carDay'), day)
    assert.equal(sum(days,'footStay') + occupants * sum(days,'carStay'), visits-day)
    assert.equal(sum(days,'commutes'), commutes)
    const cap = Math.floor(day/occupants) + Math.floor((visits-day)/occupants)
    assert.equal(sum(days,'carDay') + sum(days,'carStay'),
      Math.min(cap, Math.round(visits * (100-waterShare) / 100 / occupants)))
  }
})

test('monthly demand preserves each independent UQ Figure 7 profile', () => {
  const day = [10,9,12,13,14,17,15,11,11,12,10,13]
  const stay = [18,15,21,22,24,28,26,18,18,21,18,23]
  const work = [28,29,33,30,31,30,32,28,29,31,30,30]
  const total = a => a.reduce((s,n) => s+n,0)
  const visits = (total(day) + total(stay)) * 2
  const byMonth = months(travelCalendar({
    visits, dayShare:total(day)*200/visits, waterShare:50, occupants:1, commutes:total(work)
  }))
  for (const [key,weights] of [['footDay',day],['footStay',stay],['carDay',day],['carStay',stay],['commutes',work]])
    assert.deepEqual(byMonth.map(m => sum(m,key)), weights)
})

test('weekends, Easter and summer concentrate visits without creating extra trips', () => {
  const flat = travelCalendar({peak:1}), busy = travelCalendar({peak:4})
  const profiles = days => months(days).map(m => fields.map(key => sum(m,key)))
  assert.deepEqual(profiles(busy), profiles(flat))
  const on = date => busy.find(d => d.date === date)
  assert.ok(on('2025-08-16').footDay > on('2025-08-15').footDay)
  assert.ok(on('2025-08-15').footStay > on('2025-08-14').footStay)
  assert.ok(on('2025-08-16').commutes < on('2025-08-15').commutes)
  assert.ok(on('2025-12-30').footDay > on('2025-12-23').footDay)
  assert.ok(on('2026-04-06').footDay > on('2026-04-13').footDay)
  assert.ok(sum(busy.filter(d => d.peakWeek),'carStay') > sum(flat.filter(d => d.peakWeek),'carStay'))
})

test('reject incoherent counts and out-of-range calendar settings', () => {
  for (const opts of [{visits:-1},{visits:1.5},{commutes:NaN},{occupants:0},{occupants:9},
    {dayShare:101},{waterShare:-0.1},{peak:0},{peak:4.01},{peak:Infinity}])
    assert.throws(() => travelCalendar(opts), RangeError)
})
