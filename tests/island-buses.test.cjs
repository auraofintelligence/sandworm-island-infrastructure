const test = require('node:test');
const assert = require('node:assert/strict');
const {busRuns} = require('../public/island-buses.js');

const first = r => r.out ? r.stops[0].at : r.beach;
const departures = (runs, route, out) => runs.filter(r => r.route === route && r.out === out);
const times = (runs, route, out) => departures(runs, route, out).map(first);

test('880 and 881 keep their through trip order and scheduled arrival times', () => {
  const runs = busRuns();
  assert.equal(runs.length, 40);
  assert.ok(runs.every((r, i) => r.planned === 1 && r.buses === 1 && !r.holiday &&
    (!i || first(runs[i-1]) <= first(r))));
  assert.deepEqual(times(runs, '880', true), [375,435,495,570,645,720,795,870,960,1050,1125,1185]);
  assert.deepEqual(times(runs, '880', false), [390,450,525,600,675,750,825,930,1005,1080,1140,1200]);
  assert.deepEqual(times(runs, '881', true), [495,570,720,795,870,960,1045]);
  assert.deepEqual(times(runs, '881', false), [395,455,530,605,680,755,830,1005,1085]);
  for (const [route, out, ports, offsets, end] of [
    ['880', true, ['junner', 'one'], [0, 7], 43],
    ['880', false, ['one', 'junner'], [33, 39], 0],
    ['881', true, ['one', 'junner'], [0, 6], 35],
    ['881', false, ['junner', 'one'], [29, 35], 0]
  ]) {
    for (const run of departures(runs, route, out)) {
      assert.deepEqual(run.stops, ports.map((port, i) => ({port, at: first(run) + offsets[i]})));
      assert.equal(run.beach, first(run) + end);
    }
  }
});

test('published busy-day extras include three trips starting at One Mile, even without spare vehicles', () => {
  const runs = busRuns({holiday: true, limit: 0});
  assert.deepEqual(runs.filter(r => !r.holiday), busRuns());
  const extras = runs.filter(r => r.holiday);
  assert.equal(extras.length, 10);
  assert.deepEqual(times(extras, '880', true), [440,500,570,645,720]);
  assert.deepEqual(times(extras, '880', false), [820,920,925,1000,1075]);
  const direct = extras.filter(r => r.stops.length === 1);
  assert.deepEqual(direct.map(r => r.stops[0]), [570,645,720].map(at => ({port:'one', at})));
  assert.deepEqual(direct.map(r => r.beach), [606,681,756]);
  assert.deepEqual(busRuns({christmas:true, holiday:true, extras:2}), []);
});

test('duplicates serve only requested peaks and fixed times, with no loss of base service if spares run out', () => {
  const runs = busRuns({extras: 2, limit: 0});
  const peak = runs.filter(r => r.planned === 3);
  assert.deepEqual(times(peak, '880', true), [435,495,570,645,720]);
  assert.deepEqual(times(peak, '880', false), [825,930,1005,1080]);
  assert.ok(runs.every(r => r.buses === 1 && (r.route !== '881' || r.planned === 1)));
  assert.deepEqual(runs.map(first), busRuns().map(first));
  const enough = busRuns({extras: 2, limit: 4});
  assert.ok(enough.every(r => r.buses === r.planned));
});

test('a spare must return to the correct end and cannot cover simultaneous departures', () => {
  const runs = busRuns({extras: 1, limit: 1});
  const filled = runs.filter(r => r.buses === 2);
  // 07:15 arrives at 07:58 and can only reach Junner again at 08:37.
  assert.deepEqual(times(filled, '880', true), [435,570,720]);
  assert.deepEqual(times(filled, '880', false), [825,930,1080]);
  const holiday = busRuns({extras: 1, limit: 1, holiday: true});
  const clash = departures(holiday, '880', true).filter(r => first(r) === 570);
  assert.deepEqual(clash.map(r => r.buses), [2,1]);
});

test('a single lost vehicle cannot cancel two overlapping departures, including Amity', () => {
  const opts = {holiday: true, lossStart: 495, lossEnd: 570};
  const losses = loss => busRuns({...opts, loss}).filter(r => r.buses < r.planned);
  assert.deepEqual(losses(1).map(first), [495]);
  assert.deepEqual(losses(2).map(r => r.route), ['880', '881', '881']);
  assert.deepEqual(losses(2).map(first), [495,495,530]);
  assert.deepEqual(losses(4).map(first), [495,495,500,525,530]);
  assert.ok(losses(8).every(r => r.buses === 0));
  assert.ok(busRuns({loss:1, lossStart:390, lossEnd:391})
    .filter(r => r.route === '880' && r.out).every(r => r.buses === 1));
});

test('fractional, negative and nonfinite fleet counts are rejected', () => {
  for (const config of [{limit:-1}, {loss:Infinity}, {extras:1.2}])
    assert.throws(() => busRuns(config), RangeError);
});
