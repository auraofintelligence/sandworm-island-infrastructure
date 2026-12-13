/* Sandworm | Gumpi.
   All money in AUD. Blank means unknown. Keep rates and allowances on the same
   price date and tax basis. No default crew, wage, cost or funding assumption.
   A verification flag records a reviewer's attestation and a source reference.
   It is not independent verification by this calculator. */
(function (root, factory) {
  'use strict';
  const model = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = model;
  if (root) root.GumpiModel = model;
})(typeof window === 'undefined' ? null : window, function () {
  'use strict';

  const packages = [
    ['design', 'Survey, Country and design', 'ha',
      'Map land and seabed once. Reconcile levels with tide records. Include design, paid cultural work, approvals and specialist studies in the scope.',
      'Survey, marine design and cultural mapping', 'Reusable survey, design rights and change record'],
    ['access', 'Temporary access and freight', 'month',
      'Use the construction sequence to count months of temporary passenger and barge access. Cost shared freight once from manifests. Put mobilisation in fixed costs.',
      'Marine logistics and accessible operations', 'Temporary routes, handling equipment and freight records'],
    ['marine', 'Pontoon, berths and gangway', 'berth metre',
      'Measure usable berth edges against vessel movements and tidal range. Price piles, shelter, gangway, shore connection and marine assurance using a separate take-off.',
      'Marine fabrication and inspection', 'Serviceable berth assemblies, inspection rights and spares'],
    ['hall', 'Passenger hall and public amenities', 'm²',
      'Measure enclosed and sheltered floor area once. Price frame, floor, roof and amenities. Count the tenancy kits and power generation separately.',
      'Modular fabrication and assembly', 'Recoverable frame, public facilities and lifting plan'],
    ['kits', 'Quick-fit tenancy bays', 'bay',
      'Count bays in the chosen layout. Use a weighted take-off for different sizes. Split assembly wages from materials. Charge reusable tooling here or to the workshop once.',
      'Robotic handling, fit-out and inspection', 'Identified parts, refit instructions and recovery rights'],
    ['paths', 'Barge lanes, parking and paths', 'm²',
      'Measure each surface once including accessible paths, bus space, drainage and vehicle queues. Include paving removals and reinstatement once.',
      'Civil works and modular paving', 'Recoverable path sections and accessible public routes'],
    ['services', 'Sandworm service access', 'route metre',
      'Use surveyed routes, ground conditions and installed lengths. Include shafts, crossings, lining, spoil, water control, service connections and the future tie-in.',
      'Ground investigation and robotic inspection', 'Maintainable service runs, access records and machine rights'],
    ['power', 'Canopy power and storage', 'kW',
      'Size generation from roof area, measured demand and solar yield. Itemise storage in kWh, inverters, connections, controls and testing in the supporting quote.',
      'Electrical integration and energy monitoring', 'Metered generation, storage, spares and service rights'],
    ['shore', 'Foreshore and habitat', 'm²',
      'Measure restoration areas outside the paved works. Include habitat protection, nesting provision, planting, monitoring and access to the shore.',
      'Shoreline monitoring and habitat care', 'Restored ground and a dated shoreline record'],
    ['workshop', 'Island production tooling', 'workstation',
      'List machines, moulds, jigs, calibration and stock by workstation. Include only the terminal share. Reconcile any tooling already charged to parts.',
      'Toolmaking, machining and materials testing', 'Tool register, local repair rights and production capacity'],
    ['digital', 'Aura, information and training', 'site',
      'Count equipped sites. Price shared software rights, data handover, training places, offline service and independent testing once across the sites.',
      'Local computing, teaching and model maintenance', 'Editable model, local information systems and trained operators'],
    ['delivery', 'Delivery, assurance and risk', 'month',
      'Use actual management months. Put insurance, completion tests and a costed risk register in fixed costs. Remove risks already in quotes. Show evidence for any zero.',
      'Project controls, commissioning and handover', 'Acceptance records, warranties and funded handover']
  ].map(([id, name, unit, basis, skill, asset]) => ({id, name, unit, basis, skill, asset}));

  function field(id, label, unit, help, group, options) {
    return {id, label, unit, help, group, ...options};
  }
  const packageField = (...args) => field(...args.slice(0,4), 'Work package', args[4]);
  const fields = [
    packageField('qty', 'Measured quantity', 'units', 'Use the measurement shown for this package. Attach the take-off and drawing revision.'),
    packageField('hours', 'Paid hours per unit', 'h/unit', 'Sum paid crew hours across preparation, delivery and checks. Divide by accepted units. Include fixed labour here.'),
    packageField('rate', 'Employment cost per hour', '$/h', 'Use the crew-weighted wage and employment costs. Keep margin and supplier invoices separate.'),
    packageField('inputs', 'Delivered inputs per unit', '$/unit', 'Materials, plant, outside services and freight per unit. Remove costs already counted in other packages.'),
    packageField('fixed', 'Fixed costs and margin', '$', 'Other package costs, overhead and producer earnings. Charge each item once.'),
    packageField('local', 'Resident share of hours', '%', 'Divide paid island resident hours by total crew hours. Verify against the roster.', {max:100})
  ];
  const fundingFields = [
    field('commitment', 'Funding commitment', '$', 'Use the dated funding agreement and confirm eligible works.', 'Funding'),
    field('spent', 'Already spent or committed', '$', 'Deduct study costs and earlier commitments outside the remaining estimate.', 'Funding'),
    field('other', 'Other owner costs', '$', 'Allow for remaining client costs outside the packages. Check for overlap with prior commitments.', 'Funding')
  ];
  const componentFields = [
    field('kg', 'Feedstock per attempt', 'kg', 'Weigh the material consumed per attempt, including process waste.', 'Manufacture'),
    field('priceKg', 'Delivered feedstock', '$/kg', 'Include processing, binders and transport. Use the weighted price of the mix.', 'Manufacture'),
    field('minutes', 'Robot time per attempt', 'min', 'Time the occupied machine cycle, including handling and allocated downtime.', 'Manufacture'),
    field('machineRate', 'Robot cost per hour', '$/h', 'Include energy, maintenance and capital recovery. Exclude labour and separate tooling.', 'Manufacture'),
    field('peopleMinutes', 'Crew time per attempt', 'min', 'Add the minutes spent by each worker, including quality checks.', 'Manufacture'),
    field('labourRate', 'Loaded employment cost', '$/h', 'Use actual blended crew rates, including employment costs.', 'Manufacture'),
    field('consumables', 'Other costs per attempt', '$', 'Include wear items, net waste handling and any overhead outside the machine and crew rates.', 'Manufacture'),
    field('rejectPct', 'Rejected attempts', '%', 'Use a measured reject rate below 100%. Record output that passes inspection.', 'Manufacture', {max:100, exclusiveMax:true}),
    field('tooling', 'Batch tooling and setup', '$', 'Charge non-recurring setup, jigs and moulds once over the confirmed run.', 'Manufacture'),
    field('batch', 'Accepted parts per run', 'parts', 'Use the committed number of accepted parts, greater than zero.', 'Manufacture', {integer:true,min:1}),
    field('parts', 'Installed parts per bay', 'parts', 'Count one repeatable type of part. Include other items in assembly costs.', 'Opening', {integer:true}),
    field('assembly', 'Other opening costs', '$', 'Include installation, other parts, freight, approvals and margin for one finished bay.', 'Opening'),
    field('fixedOpening', 'Conventional opening', '$', 'Quote an equivalent bay with the same fixtures and performance.', 'Opening'),
    field('reused', 'Parts reused in the next layout', 'parts', 'Count parts accepted for reuse. The balance is made again.', 'Refit', {integer:true}),
    field('recovery', 'Recovery cost', '$', 'Include removal, sorting, cleaning, inspection, repair and disposal for the bay.', 'Refit'),
    field('refit', 'Other rebuild costs', '$', 'Include design, freight, reassembly, new fittings, approvals and margin. Replacement parts are added separately.', 'Refit'),
    field('fixedRefit', 'Conventional refit', '$', 'Quote removal, waste, rebuilding and approvals for the same new use, before lost trade.', 'Refit'),
    field('days', 'Quick-fit closure', 'days', 'Use lost trading time during retrieval and reassembly.', 'Refit'),
    field('fixedDays', 'Conventional closure', 'days', 'Use the equivalent trading time lost for a conventional change.', 'Refit'),
    field('dailyLoss', 'Lost contribution per trading day', '$/day', 'Use sales forgone less avoidable costs. Keep the same basis for both layouts.', 'Refit'),
    field('changes', 'Full changes of use', 'refits', 'Enter a scenario count. No lease interval is assumed.', 'Refit', {integer:true})
  ];

  // Parse the raw field before conversion. Number('') would incorrectly price an unknown at zero.
  function value(raw, spec) {
    if (typeof raw === 'string') {
      raw = raw.trim();
      if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(raw)) return null;
      raw = Number(raw);
    }
    if (!Number.isFinite(raw) || raw < (spec.min ?? 0) || raw > (spec.max ?? Number.MAX_SAFE_INTEGER)) return null;
    if ((spec.exclusiveMax && raw === spec.max) || (spec.integer && !Number.isSafeInteger(raw))) return null;
    return raw;
  }
  function read(data, specs) {
    return Object.fromEntries(specs.map(spec => [spec.id, value(data?.[spec.id], spec)]));
  }
  const missingKeys = input => Object.keys(input).filter(k => input[k] === null);
  const signed = input => input?.verified === true && typeof input.source === 'string' && input.source.trim().length > 0;
  const safe = n => Number.isFinite(n) && Math.abs(n) <= Number.MAX_SAFE_INTEGER ? n : null;
  const money = n => n !== null && safe(n * 100) !== null ? Math.round(n * 100) / 100 : null;
  const all = (...args) => args.every(Number.isFinite);
  function sum(xs) {
    return xs.length && xs.every(Number.isFinite) ? safe(xs.reduce((n,x) => n + x, 0)) : null;
  }

  function bid(entries = {}, funding = {}) {
    const rows = packages.map(pkg => {
      const raw = entries?.[pkg.id];
      const input = read(raw, fields);
      const {qty, hours:h, rate, inputs, fixed, local} = input;
      const hours = all(qty, h) ? safe(qty*h) : null;
      const cost = all(hours, rate, qty, inputs, fixed) ? money(hours*rate + qty*inputs + fixed) : null;
      const localHours = all(hours, local) ? safe(hours*local/100) : null;
      const missing = missingKeys(input);
      const verified = !missing.length && all(cost, hours, localHours) && signed(raw);
      return {id:pkg.id, cost, hours, localHours, missing, verified};
    });
    const budget = read(funding, fundingFields);
    const missingFunding = missingKeys(budget);
    const available = missingFunding.length ? null : money(budget.commitment - budget.spent - budget.other);
    const costs = rows.map(row => row.cost).filter(Number.isFinite);
    const subtotal = money(sum(costs));
    const hours = sum(rows.map(row => row.hours));
    const localHours = sum(rows.map(row => row.localHours));
    const complete = rows.every(row => !row.missing.length && row.cost !== null) && all(hours,localHours,subtotal,available);
    const verified = complete && rows.every(row => row.verified) && signed(funding);
    const gap = verified ? money(available-subtotal) : null;
    return {rows, subtotal, priced:costs.length, count:rows.length, hours, localHours, complete, verified, gap, available, missingFunding};
  }

  // One repeatable component type per bay. Expected attempts can be fractional.
  // Use unrounded piece costs for the whole bay. Compare like-for-like changes at
  // constant prices. Foregone trading contribution is distinct from builder costs.
  function component(raw = {}) {
    const x = read(raw, componentFields);
    if (all(x.reused,x.parts) && x.reused > x.parts) x.reused = null;
    const missing = missingKeys(x);
    const attempts = all(x.batch,x.rejectPct) ? safe(x.batch/(1-x.rejectPct/100)) : null;
    const robotHours = all(attempts,x.minutes) ? safe(attempts*x.minutes/60) : null;
    const perAttempt = all(x.kg,x.priceKg,x.minutes,x.machineRate,x.peopleMinutes,x.labourRate,x.consumables)
      ? safe(x.kg*x.priceKg + x.minutes*x.machineRate/60 + x.peopleMinutes*x.labourRate/60 + x.consumables) : null;
    const acceptedCost = all(perAttempt,attempts,x.tooling,x.batch) ? safe((perAttempt*attempts+x.tooling)/x.batch) : null;
    const opening = all(acceptedCost,x.parts,x.assembly) ? money(acceptedCost*x.parts+x.assembly) : null;
    const conventionalOpening = money(x.fixedOpening);
    const cashChangeover = all(x.parts,x.reused,x.recovery,x.refit) && (x.parts===x.reused || acceptedCost!==null)
      ? money((x.parts===x.reused ? 0 : (x.parts-x.reused)*acceptedCost)+x.recovery+x.refit) : null;
    const conventionalCashChangeover = money(x.fixedRefit);
    const changeover = all(cashChangeover,x.days,x.dailyLoss) ? money(cashChangeover+x.days*x.dailyLoss) : null;
    const conventionalChangeover = all(conventionalCashChangeover,x.fixedDays,x.dailyLoss)
      ? money(conventionalCashChangeover+x.fixedDays*x.dailyLoss) : null;
    const daysSaved = all(x.days,x.fixedDays) ? x.fixedDays-x.days : null;
    const advantage = all(conventionalOpening,opening) ? money(conventionalOpening-opening) : null;
    const gain = all(conventionalChangeover,changeover) ? money(conventionalChangeover-changeover) : null;
    let breakEven = null;
    if (advantage !== null && advantage >= 0) breakEven = 0;
    else if (all(advantage,gain) && gain > 0) breakEven = Math.ceil(-Math.round(advantage*100)/Math.round(gain*100));
    const net = x.changes === 0 ? advantage : all(advantage,gain,x.changes) ? money(advantage+x.changes*gain) : null;
    return {acceptedCost, attempts, robotHours, opening, conventionalOpening, changeover, conventionalChangeover,
      cashChangeover, conventionalCashChangeover, breakEven, net, daysSaved, missing};
  }

  return {packages, fields, fundingFields, componentFields, bid, component};
});
