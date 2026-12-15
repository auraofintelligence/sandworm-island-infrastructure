// Import the circular bore scenario and optional dry density. Prices stay local.
(() => {
  'use strict';
  const query = new URLSearchParams(location.search);
  if (query.get('studio') !== '1') return;
  const byId = id => document.getElementById(id);
  const form = byId('material-form');
  const station = document.querySelector('[data-build]');
  const services = byId('panel-services');
  const target = form?.querySelector('.calc-intro') || station || services?.querySelector('.cost-grid');
  if (!target) return;

  const note = document.createElement('div');
  note.className = 'note';
  target.before(note);
  function read(key) {
    const values = query.getAll(key);
    return values.length === 1 && /^\d+(?:\.\d+)?$/.test(values[0]) ? Number(values[0]) : NaN;
  }
  const length = read('length'), diameter = read('diameter'), share = read('yield');
  if (query.getAll('studio').length !== 1 || !(length >= 1 && length <= 1e6 &&
      diameter >= 1 && diameter <= 6 && +diameter.toFixed(4) === diameter &&
      share >= 0 && share <= 100 && Number.isInteger(share))) {
    note.textContent = 'The tunnel link has missing or invalid dimensions or usable share. No values were imported.';
    return;
  }

  // Only carry the validated route inputs to other calculators. Keep local jumps on this page.
  const scenario = new URLSearchParams({studio: '1', length, diameter, yield: share});
  const linksToCarry = [...document.querySelectorAll('.case-nav a'), ...document.querySelectorAll('#site-menu a')];
  for (const link of linksToCarry) {
    const href = link.getAttribute('href');
    if (/^(?:gumpi-access|gumpi-costs|spoil)\.html(?:[?#]|$)/.test(href)) {
      const params = new URLSearchParams(link.search);
      for (const [key, value] of scenario) params.set(key, value);
      link.search = params;
    }
  }

  const format = n => n.toLocaleString('en-AU', {maximumFractionDigits: 2});
  const refresh = field => field.dispatchEvent(new Event('input', {bubbles: true}));
  const volume = (l, d) => Math.PI * d * d / 4 * l;
  function offer(parent, label, entries) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    const status = document.createElement('span');
    status.setAttribute('role', 'status');
    parent.append(' ', button, status);
    button.addEventListener('click', () => {
      const pairs = entries();
      if (pairs.some(([field]) => field.value !== '' || field.validity.badInput)) {
        status.textContent = ' Clear the destination fields first to replace their values.';
        return;
      }
      for (const [field, value] of pairs) field.value = String(value);
      refresh(pairs[0][0]);
      status.textContent = ' Copied. You can edit the figures below.';
      pairs[0][0].focus();
    });
    return button;
  }

  if (station) {
    const gross = volume(length, diameter), usable = gross * share / 100;
    note.textContent = 'Tunnel scenario · ' + format(gross) + ' m³ excavated, ' + format(usable) +
      ' m³ potentially usable. Apply only if this route is in the station scope. This assumes all usable material is reused on site. Adjust the reuse figure to match your plan.';
    const field = key => station.querySelector('[data-measure="' + key + '"] input:last-of-type');
    offer(note, 'Use volumes in the Sandworm column', () => [[field('dug'), gross], [field('reuse'), usable]]);
    return;
  }
  if (services) {
    note.textContent = 'Tunnel scenario · ' + format(length) + ' m. Use only the service access length in the terminal package. Exclude passenger tunnels and other unrelated sections.';
    offer(note, 'Use route length as a starting quantity', () => [[byId('services-qty'), length]]);
    return;
  }

  note.textContent = 'Imported from the tunnel editor. Edit the dimensions and potential usable share below to try another scenario. Changes here leave the route unchanged.';
  byId('length').value = String(length);
  byId('diameter').value = String(diameter);
  byId('yield').value = String(share);
  const density = read('dryDensity');
  if (!byId('density').value && density >= 0.1 && density <= 10 && Number.isInteger(density * 10)) {
    byId('density').value = String(density);
  }
  const links = document.createElement('p');
  const compare = document.createElement('a'), price = document.createElement('a');
  compare.textContent = 'Compare station material use';
  price.textContent = 'Price service access';
  links.append(compare, ' · ', price);
  form.append(links);

  const gravity = document.createElement('div');
  gravity.className = 'note';
  byId('gravity-form').querySelector('.calc-inputs').before(gravity);
  const hint = document.createElement('span');
  gravity.append(hint);
  const mass = () => volume(byId('length').valueAsNumber, byId('diameter').valueAsNumber) *
    byId('yield').valueAsNumber / 100 * byId('density').valueAsNumber;
  const copy = offer(gravity, 'Try this mass', () => [[byId('gravity-mass'), mass()]]);
  copy.className = 'cta';
  form.addEventListener('input', () => {
    const valid = id => byId(id).value !== '' && byId(id).validity.valid;
    const ready = ['length', 'diameter', 'yield'].every(valid);
    links.hidden = !ready;
    if (ready) {
      const search = new URLSearchParams({studio: '1', length: String(byId('length').valueAsNumber),
        diameter: byId('diameter').value, yield: byId('yield').value});
      compare.href = 'gumpi-access.html?' + search + '#station-prices';
      price.href = 'gumpi-costs.html?' + search + '#panel-services';
    }
    copy.hidden = !ready || !valid('density');
    hint.textContent = copy.hidden ? 'Enter a valid length and density in the material calculator to try the usable mass here.' :
      'Usable mass equivalent · ' + format(mass()) + ' tonnes. Try it as a hypothetical weight and enter the vertical lift separately.';
  });
  refresh(byId('length'));
})();
