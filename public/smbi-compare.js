(() => {
  'use strict';
  const byId = name => document.getElementById('bay-' + name);
  const set = (name, value) => {byId(name).textContent = value};
  const form = byId('estimate'), repairs = byId('repairs');
  if (!form || !repairs) return;
  const dollars = new Intl.NumberFormat('en-AU', {style:'currency', currency:'AUD', minimumFractionDigits:0, maximumFractionDigits:2});
  const fmt = n => n.toLocaleString('en-AU', {maximumFractionDigits:3});
  const fractional = new Intl.NumberFormat('en-AU', {style:'currency', currency:'AUD'});
  const money = cents => (Math.round(cents) % 100 ? fractional : dollars).format(cents / 100);
  const lotField = byId('lots'), rateField = byId('rate'), loading = byId('load'), slider = byId('slider');
  const standard = 11507 * 6600000 * 14 / 10;
  const valid = field => field.validity.valid && field.value !== '' && Number.isFinite(field.valueAsNumber);
  function estimate() {
    const lots = lotField.valueAsNumber, rate = Math.round(rateField.valueAsNumber * 100);
    const load = loading.valueAsNumber, multiplier = 1 + load / 100;
    const base = lots * rate, extra = Math.round(base * Math.round(load * 10) / 1000);
    const total = base + extra, original = lots === 11507 && rate === 6600000 && load === 40;
    if (valid(loading)) {
      slider.max = Math.max(100, Math.ceil(load / 100) * 100);
      slider.value = load;
    }
    const hasNumbers = [lotField,rateField,loading].every(valid) && Number.isSafeInteger(base) && Number.isSafeInteger(total);
    byId('split').hidden = !hasNumbers;
    if (!hasNumbers) {
      set('mode', 'Check the inputs');
      set('total', '—');
      set('math', 'Use whole lots, a positive cost and a percentage of zero or more.');
      set('change', 'Enter costs to the cent and percentages to one decimal place.');
      return;
    }
    set('mode', original ? 'Rendalls’ starting figures · AUD' : 'Your comparison · AUD');
    set('total', money(total));
    set('math', fmt(lots) + (lots === 1 ? ' lot × ' : ' lots × ') + money(rate) + ' × ' + fmt(multiplier));
    const share = load / (100 + load) * 100;
    byId('split').style.setProperty('--bay-share', share + '%');
    set('share', fmt(Math.round(share * 10) / 10) + '%');
    set('base', money(base));
    set('extra', money(extra));
    set('each', money(total / lots) + ' per lot including ' + money(extra / lots) + ' extra');
    let delta = '';
    if (!original) {
      const direction = total > standard ? ' above' : ' below';
      delta = total === standard ? 'The total matches the paper. ' : money(Math.abs(total - standard)) + direction + ' the starting total. ';
    }
    set('change', delta + 'One percentage point changes the estimate by ' + money(base / 100) + '.');
  }
  function quote(method) {
    const fields = Array.from(repairs.querySelectorAll('[data-price="' + method + '"]'));
    if (!fields.every(valid)) return null;
    const sum = fields.reduce((total, field) => total + Math.round(field.valueAsNumber * 100), 0);
    return Number.isSafeInteger(sum) ? sum : null;
  }
  function compare() {
    const road = quote(0), robot = quote(1);
    set('road', road === null ? 'Awaiting quote' : money(road));
    set('robot', robot === null ? 'Awaiting quote' : money(robot));
    if (road === null || robot === null) {
      const invalid = Array.from(repairs.querySelectorAll('input')).some(field => field.validity.badInput || (field.value && !valid(field)));
      set('verdict', invalid ? 'Use zero or more, in dollars and cents.' : 'Complete both quotes to compare the cost of one repair.');
    } else if (road === robot) {
      set('verdict', 'Both ways cost the same for this repair.');
    } else {
      set('verdict', (road > robot ? 'Robot access' : 'Surface access') + ' costs ' + money(Math.abs(road - robot)) + ' less for this repair.');
    }
  }
  for (const [target, action] of [[form, estimate],[repairs, compare]]) {
    target.addEventListener('submit', e => e.preventDefault());
    target.addEventListener('reset', e => {
      e.preventDefault();
      for (const field of target.querySelectorAll('input')) field.value = field.defaultValue;
      action();
    });
    target.addEventListener('input', action);
    for (const field of target.querySelectorAll('fieldset[disabled],input[disabled]')) field.disabled = false;
  }
  slider.addEventListener('input', () => {loading.value = slider.value});
  byId('flat').addEventListener('click', () => {loading.value = '0'; estimate()});
  estimate();
  compare();
})();