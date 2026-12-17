'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const source = name => fs.readFileSync(path.join(__dirname, '..', 'public', name), 'utf8');
const query = '?studio=1&length=3328.648371&diameter=4.5&yield=50';

// The receiver listens to the same bubbling input events as the existing calculators.
function open(page, search = query, caseLinks = []) {
  const elements = {}, buttons = [], links = [];
  function node(tag) {
    const item = Object.assign(new EventTarget(), {
      style: {}, validity: {valid: true}, value: '', setAttribute() {}, focus() {}, append() {}, before() {},
      querySelector(selector) { return selector.includes('dug') ? elements.dug :
        selector.includes('reuse') ? elements.reuse : node(); }
    });
    Object.defineProperty(item, 'valueAsNumber', {get: () => Number(item.value)});
    if (tag === 'button') buttons.push(item);
    if (tag === 'a') links.push(item);
    return item;
  }
  const html = source(page + '.html');
  assert.match(html, /<script defer src="material-transfer.js"><\/script>/);
  for (const [, id] of html.matchAll(/\bid="([^"]+)"/g)) elements[id] = node();
  if (page === 'gumpi-costs') {
    elements['panel-services'] = node();
    elements['services-qty'] = node();
  }
  if (page === 'gumpi-access') {
    elements.build = node();
    elements.dug = node();
    elements.reuse = node();
  }
  if (page === 'spoil') {
    assert.match(html, /id="length"[^>]*step="any"/);
    for (const id of ['length', 'diameter', 'yield', 'density', 'advance', 'piece', 'local-use', 'value', 'process']) {
      elements[id].addEventListener('input', () => elements['material-form'].dispatchEvent(new Event('input')));
    }
  }
  const document = {
    createElement: node, getElementById: id => elements[id],
    querySelectorAll: selector => selector === '.case-nav a' ? caseLinks : [],
    querySelector: selector => selector === '[data-build]' ? elements.build : null
  };
  const context = {document, URLSearchParams, location: {search}, Event};
  if (page === 'spoil') vm.runInNewContext(source('site.js'), context);
  vm.runInNewContext(source('material-transfer.js'), context);
  return {elements, buttons, links};
}

test('Imported geometry updates volumes, downstream links and independent assumptions', () => {
  const {elements: e, buttons, links} = open('spoil');
  const gross = Math.PI * 4.5 ** 2 / 4 * 3328.648371;
  const display = n => n.toLocaleString('en-AU', {maximumFractionDigits: 1});
  assert.equal(e.length.value, '3328.648371');
  assert.equal(e['gross-vol'].textContent, display(gross) + ' m³');
  assert.equal(e['use-vol'].textContent, display(gross / 2) + ' m³');
  assert.equal(e['rest-vol'].textContent, e['use-vol'].textContent);
  assert.equal(buttons[0].hidden, true);
  assert.equal(e.density.value, '');
  e.density.value = '1.5';
  e.density.dispatchEvent(new Event('input'));
  assert.ok(e['throughput-out'].textContent.includes(display(gross * 0.75) + ' tonnes'));
  assert.equal(e['gravity-mass'].value, '');
  buttons[0].dispatchEvent(new Event('click'));
  assert.equal(Number(e['gravity-mass'].value), gross * 0.75);
  assert.equal(e['gravity-height'].value, '');
  e.advance.value = '20';
  e.piece.value = '2';
  e.value.value = '10';
  e.process.value = '100';
  e.yield.value = '0';
  e.yield.dispatchEvent(new Event('input'));
  assert.match(e['throughput-out'].textContent, /0 m³.*\n0 tonnes.*\n0 raw-material/);
  assert.match(e['material-out'].textContent, /-\$100/);
  assert.equal(links[0].href, 'gumpi-access.html' + query.replace('yield=50', 'yield=0') + '#station-prices');
  assert.ok(links[1].href.endsWith('yield=0#panel-services'));
});

test('Local reuse counts only purchases displaced, capped by usable dry tonnes', () => {
  const {elements: e} = open('spoil');
  const change = (id, amount) => {
    e[id].value = String(amount);
    e[id].dispatchEvent(new Event('input'));
    return e['material-out'].textContent;
  };
  change('density', 1.6);
  change('value', 12.50);
  assert.match(change('process', 100), /Enter dry density/);
  assert.match(change('local-use', 0), /0 dry tonnes.*-\$100/);
  assert.match(change('local-use', 20), /20 dry tonnes.*\$150/);
  change('diameter', 2);
  change('length', 10);
  // Half of 10π cubic metres at 1.6 t/m³, evaluated before rounding.
  assert.match(change('local-use', 100), /25.1 dry tonnes.*\$214/);
  assert.match(change('local-use', ''), /Enter dry density/);
});

test('Recovered sand stays local and equipment exports remain separate', () => {
  const page = source('spoil.html');
  assert.match(page, /entirely underground/);
  assert.match(page, /surface mining, material exports and mining for profit/);
  assert.doesNotMatch(page + source('business.html') + source('mallon-tour.js'),
    /sale price per usable tonne|saleable sand|buyer trial|count sales only when/i);
  assert.match(source('business.html'), /TBM exports/);
});

test('Bad links leave the form untouched and cannot supply unrelated assumptions', () => {
  assert.equal(open('spoil',query.replace('yield=50','yield=99')).elements.yield.value,'99');
  assert.equal(open('spoil',query.replace('4.5','4.2672')).elements.diameter.value,'4.2672');
  assert.equal(open('spoil',query+'&dryDensity=1.6').elements.density.value,'1.6');
  assert.equal(open('spoil',query+'&dryDensity=-2').elements.density.value,'');
  assert.equal(open('spoil',query+'&dryDensity=1.5&dryDensity=1.6').elements.density.value,'');
  for (const search of ['', query + '&length=100', query.replace('4.5', '4.51111'), query.replace('4.5', '7'),
      query.replace('3328.648371', 'Infinity'), query.replace('3328.648371', '0'), query.replace('50', '46.5'),
      query.replace('50', ''), query.replace('50', '105')]) {
    const {elements, links} = open('spoil', search);
    assert.equal(elements.length.value, '');
    assert.equal(links.length, 0);
  }
  assert.equal(open('spoil', query + '&process=11').elements.process.value, '');
});

test('Case navigation keeps only valid studio inputs on links to other calculators', () => {
  const targets = ['gumpi-access.html?lot=north#capacity', 'spoil.html#material-form',
    'gumpi-access.html', 'gumpi-evidence.html', '#parts', 'gumpi-stations.html?site=junner&view=train'];
  const links = targets.map(href => Object.assign(new URL(href, 'https://example.org/gumpi-costs.html'),
    {getAttribute: () => href}));
  const initial = links.map(link => link.href);
  open('gumpi-costs', query + '&yield=60', links);
  assert.deepEqual(links.map(link => link.href), initial);
  open('gumpi-costs', query + '&income=123', links);
  assert.equal(links[0].search, '?lot=north&' + query.slice(1));
  assert.equal(links[0].hash, '#capacity');
  assert.equal(links[1].search, query);
  assert.equal(links[1].hash, '#material-form');
  assert.equal(links[2].search, query);
  assert.deepEqual(links.slice(3).map(link => link.href), initial.slice(3));
});

test('Station volumes and service length are opt-in and never overwrite user entries', () => {
  const {elements: station, buttons} = open('gumpi-access');
  assert.equal(station.dug.value, '');
  buttons[0].dispatchEvent(new Event('click'));
  assert.equal(Number(station.dug.value), Math.PI * 4.5 ** 2 / 4 * 3328.648371);
  assert.equal(Number(station.reuse.value), Number(station.dug.value) / 2);
  const costs = open('gumpi-costs');
  const qty = costs.elements['services-qty'];
  assert.equal(qty.value, '');
  costs.buttons[0].dispatchEvent(new Event('click'));
  assert.equal(qty.value, '3328.648371');
  qty.value = '200';
  costs.buttons[0].dispatchEvent(new Event('click'));
  assert.equal(qty.value, '200');
});
