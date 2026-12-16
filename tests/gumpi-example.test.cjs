const test = require('node:test');
const assert = require('node:assert/strict');
const { defaults, calculate } = require('../public/gumpi-example.js');
const { packages } = require('../public/gumpi-model.js');

test('the example covers every package and leaves its inputs untouched', () => {
  const input = defaults();
  assert.deepEqual(input.rows.map(r => r.id), packages.map(p => p.id));
  const result = calculate(input);
  assert.deepEqual(input, defaults());
  result.rows[0].people = 100;
  assert.deepEqual(input, defaults());
  input.rows[0].people = 101;
  assert.notEqual(input.rows[0].people, defaults().rows[0].people);
});

test('monthly hours and costs reconcile without adding resident labour twice', () => {
  const result = calculate(defaults());
  const sum = (rows, field) => rows.reduce((n, row) => n + row[field], 0);
  assert.equal(result.months.length, 18);
  assert.deepEqual(result.months[10], { people: 50, local: 26 });
  assert.equal(result.peak, 50);
  assert.equal(result.peakMonth, 11);
  assert.equal(result.paid, sum(result.months, 'people') * 150);
  assert.equal(result.resident, sum(result.months, 'local') * 150);
  assert.equal(result.localCost, result.resident * 75);
  for (const key of ['paid', 'resident', 'labour', 'other']) assert.equal(result[key], sum(result.rows, key));
  assert.equal(result.total, sum(result.rows, 'cost'));
  assert.equal(result.total, result.labour + result.other);
  assert.equal(result.total, 35227500);
  assert.equal(result.remaining, 5772500);
});

test('editable dates include both endpoints and negative balances stay visible', () => {
  const input = defaults();
  Object.assign(input, { prior: 42000000, rate: 25.5, hours: 12 });
  for (const row of input.rows) Object.assign(row, { start: 36, end: 36, people: 0, local: 0, other: 0 });
  Object.assign(input.rows[0], { people: 2, local: 1, other: 100 });
  const r = calculate(input);
  assert.equal(r.months.length, 36);
  assert.equal(r.peakMonth, 36);
  assert.deepEqual(r.months[0], { people: 0, local: 0 });
  assert.equal(r.paid, 24);
  assert.equal(r.localCost, 306);
  assert.equal(r.total, 712);
  assert.equal(r.remaining, -1000712);
});

test('reject missing, unknown or duplicate packages and invalid inputs', () => {
  for (const patch of [
    { rate: NaN }, { rate: 10001 }, { rate: -1 }, { hours: 0 }, { hours: 745 },
    { hours: '150' }, { prior: -1 }, { prior: 1e9 + 1 }, { rows: defaults().rows.slice(1) }
  ]) assert.throws(() => calculate({ ...defaults(), ...patch }), Error);
  for (const patch of [
    { id: 'access' }, { id: undefined }, { id: 'unknown' }, { role: ' ' }, { role: 123 },
    { role: '<img>' }, { start: 0 }, { start: 6, end: 5 }, { start: 1.5 }, { end: 37 },
    { people: 10001 }, { people: 5.5 }, { local: 9 }, { local: 4.5 }, { local: -1 },
    { other: -1 }, { other: 1e9 + 1 }, { other: Infinity }
  ]) {
    const input = defaults();
    Object.assign(input.rows[0], patch);
    assert.throws(() => calculate(input), Error);
  }
});
