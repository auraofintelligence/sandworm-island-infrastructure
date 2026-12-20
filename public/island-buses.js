// North Stradbroke Island Bus Service, effective 1 Dec 2025, pp 3–4.
// https://www.stradbrokebus.com.au/s/251201-880-881.pdf
// Local minutes from midnight. Each row represents a through trip, so a rider
// boarding at the first landing consumes a seat at the second landing too.
const daily = [
  ['880', true,  [375, 435, 495, 570, 645, 720, 795, 870, 960, 1050, 1125, 1185]],
  ['880', false, [390, 450, 525, 600, 675, 750, 825, 930, 1005, 1080, 1140, 1200]],
  ['881', true,  [495, 570, 720, 795, 870, 960, 1045]],
  ['881', false, [395, 455, 530, 605, 680, 755, 830, 1005, 1085]]
];
// Timetable code A. Saturdays, Sundays, public holidays and school holidays.
// Three of the additional morning services start at One Mile.
const supplements = [
  ['880', true,  [440, 500]],
  ['880', true,  [570, 645, 720], true],
  ['880', false, [820, 920, 925, 1000, 1075]]
];

function trip(route, out, time, oneOnly, holiday) {
  const stop = (port, offset) => ({port, at: time + offset});
  let stops, beach;
  if (route === '881') {
    stops = out ? [stop('one', 0), stop('junner', 6)] : [stop('junner', 29), stop('one', 35)];
    beach = time + (out ? 35 : 0);
  } else if (oneOnly) {
    stops = [stop('one', 0)];
    beach = time + 36;
  } else {
    stops = out ? [stop('junner', 0), stop('one', 7)] : [stop('one', 33), stop('junner', 39)];
    beach = time + (out ? 43 : 0);
  }
  return {route, out, stops, beach, buses: 1, planned: 1, holiday};
}

const first = run => run.out ? run.stops[0].at : run.beach;

// Optimistic empty running at timetable speeds. Point Lookout to Amity via
// the turnoff. No added break, turnaround or driver constraints.
const minutes = {
  junner: {junner: 0, one: 7, point: 43, amity: 29},
  one:    {junner: 6, one: 0, point: 36, amity: 35},
  point:  {junner: 39, one: 33, point: 0, amity: 31},
  amity:  {junner: 29, one: 35, point: 31, amity: 0}
};

// Vehicles may be staged anywhere before their first duty. Thereafter they
// can only serve a trip if they can physically reach its first stop in time.
function allocate(pool, run, wanted) {
  if (!wanted) return 0;
  const coast = run.route === '880' ? 'point' : 'amity';
  const origin = run.out ? run.stops[0].port : coast;
  const end = run.out ? {port: coast, at: run.beach} : run.stops.at(-1);
  let count = 0;
  for (const group of pool) {
    if (!group.count || (group.port && group.at + minutes[group.port][origin] > first(run))) continue;
    const used = Math.min(wanted - count, group.count);
    group.count -= used;
    count += used;
    if (count === wanted) break;
  }
  if (count) pool.push({...end, count});
  return count;
}

/**
 * A recurring timetable, with one scheduled bus per departure as a baseline.
 * The actual fleet roster and duplicate counts are unknown. On Christmas Day
 * the operator refers riders to a date-specific timetable. [] means unsupported.
 * Only the optional 880 duplicates use the additional vehicle pool. Dispatch
 * in time order, daily trips first on ties. A breakdown removes up to 'loss'
 * vehicle duties across both routes at departures in [lossStart, lossEnd).
 * A missed duty occupies the lost vehicle for that trip and repositioning.
 * This models vehicle-equivalent losses, not named buses or mid-trip rescues.
 */
export function busRuns({holiday = false, extras = 0, loss = 0, lossStart = 0, lossEnd = 0,
                         limit = 8, christmas = false} = {}) {
  if (christmas) return [];
  if (![extras, loss, limit].every(n => Number.isSafeInteger(n) && n >= 0))
    throw new RangeError('Bus counts must be non-negative whole numbers.');
  const runs = [];
  for (const rows of holiday ? [daily, supplements] : [daily]) {
    for (const [route, out, times, oneOnly] of rows) {
      for (const time of times) runs.push(trip(route, out, time, oneOnly, rows === supplements));
    }
  }
  const assign = busDispatcher({limit, loss, lossStart, lossEnd});
  runs.sort((a, b) => first(a) - first(b));
  for (const run of runs) {
    const start = first(run);
    const peak = run.out ? start >= 420 && start <= 720 : start >= 780 && start <= 1080;
    assign(run, run.route === '880' && peak ? extras : 0);
  }
  return runs;
}

// Reuse the same fleet constraints when dispatching from actual queues.
// Call once per run, in first-stop order. Never reserve spare buses twice.
export function busDispatcher({limit, loss, lossStart = 0, lossEnd = 0}) {
  const spares = [{count: limit}], unavailable = [{count: loss}];
  return (run, extras) => {
    run.planned = 1 + extras;
    run.buses = 1 + allocate(spares, run, extras);
    if (first(run) >= lossStart && first(run) < lossEnd) {
      run.buses -= allocate(unavailable, run, run.buses);
    }
  };
}
