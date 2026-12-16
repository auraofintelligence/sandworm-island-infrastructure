/* Hypothetical terminal exercise only. All money in AUD.
   Other covers materials, plant, outside consultants and risk allowances.
   Each position works the same hours in every month of its inclusive span. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GumpiExample = factory();
})(typeof window === 'object' ? window : globalThis, function () {
  'use strict';

  const sample = [
    ['design', 'Surveyors and cultural advisers', 1, 5, 8, 4, 1250000],
    ['access', 'Barge crew and freight handlers', 2, 17, 5, 4, 1500000],
    ['marine', 'Pile crews and marine welders', 4, 12, 15, 5, 8400000],
    ['hall', 'Carpenters and concrete crews', 6, 14, 12, 7, 4800000],
    ['kits', 'Joiners and shopfitters', 13, 16, 6, 4, 850000],
    ['paths', 'Plant operators and paving crews', 10, 16, 8, 5, 2700000],
    ['services', 'Drainage crews and pipe fitters', 4, 9, 6, 3, 1450000],
    ['power', 'Electricians and solar installers', 11, 16, 6, 3, 2350000],
    ['shore', 'Revegetation and shoreline crews', 14, 18, 6, 5, 900000],
    ['workshop', 'Machinists and apprentices', 2, 10, 5, 4, 1050000],
    ['digital', 'Systems technicians and trainers', 15, 18, 4, 3, 450000],
    ['delivery', 'Site managers and inspectors', 1, 18, 4, 2, 1900000]
  ];

  function defaults() {
    const rows = sample.map(([id, role, start, end, people, local, other]) =>
      ({ id, role, start, end, people, local, other }));
    return { rate: 75, hours: 150, prior: 0, rows };
  }

  function check(value, label, min, max, whole = false) {
    if (!Number.isFinite(value) || value < min || value > max || (whole && !Number.isInteger(value))) {
      throw new Error(label + ' must be ' + (whole ? 'a whole number ' : '') + 'between ' + min + ' and ' + max + '.');
    }
  }

  function calculate(input) {
    if (!Array.isArray(input?.rows) || input.rows.length !== sample.length) {
      throw new Error('Include all 12 work packages exactly once.');
    }
    const { rate, hours, prior } = input;
    check(rate, 'Hourly rate', 0, 10000);
    check(hours, 'Monthly hours per person', 1, 744);
    check(prior, 'Prior costs', 0, 1e9);

    const missing = new Set(sample.map(row => row[0]));
    const months = [];
    let paid = 0, resident = 0, other = 0;
    const rows = input.rows.map(row => {
      if (!missing.delete(row?.id)) throw new Error('Use each listed work package exactly once.');
      const { id, role, start, end, people, local } = row;
      if (typeof role !== 'string' || !role.trim() || role.length > 100 || /[<>\u0000-\u001f]/.test(role)) {
        throw new Error('Enter a short job label for ' + id + ' in plain text.');
      }
      check(start, role + ' start month', 1, 36, true);
      check(end, role + ' end month', 1, 36, true);
      if (end < start) throw new Error(role + ' must end in or after its start month.');
      check(people, role + ' positions', 0, 10000, true);
      check(local, role + ' resident positions', 0, people, true);
      check(row.other, role + ' other costs', 0, 1e9);

      while (months.length < end) months.push({ people: 0, local: 0 });
      for (let i = start - 1; i < end; i++) {
        months[i].people += people;
        months[i].local += local;
      }
      const perPerson = (end - start + 1) * hours;
      const labour = people * perPerson * rate;
      paid += people * perPerson;
      resident += local * perPerson;
      other += row.other;
      return { ...row, paid: people * perPerson, resident: local * perPerson, labour, cost: labour + row.other };
    });

    const peak = Math.max(...months.map(month => month.people));
    const peakMonth = months.findIndex(month => month.people === peak) + 1;
    const labour = paid * rate;
    const total = labour + other;
    return { rows, months, peak, peakMonth, paid, resident, labour, localCost: resident * rate,
      other, total, remaining: 41000000 - prior - total };
  }

  return { defaults, calculate };
});
