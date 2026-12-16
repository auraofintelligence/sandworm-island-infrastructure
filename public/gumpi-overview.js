'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const example = window.GumpiExample;
  const packages = window.GumpiModel.packages;
  const fmt = n => n.toLocaleString('en-AU', {maximumFractionDigits:2});
  const cash = n => '$' + fmt(n);
  const put = (id, text) => $(id).textContent = text;
  function append(parent, tag, text = '') {
    const node = document.createElement(tag);
    node.textContent = text;
    parent.append(node);
    return node;
  }

  const columns = [
    ['start', 'Start month', 1, 36], ['end', 'End month', 1, 36],
    ['people', 'Crew', 0, 10000], ['local', 'Residents', 0, 10000],
    ['paid', 'Paid hours'], ['labour', 'Labour'], ['other', 'Other costs ($)', 0, 1e9], ['cost', 'Total']
  ];
  const controls = new Map();
  for (const {id, name} of packages) {
    const tr = append($('eg-rows'), 'tr');
    tr.id = 'crew-' + id;
    const head = append(tr, 'th');
    head.scope = 'row';
    append(head, 'a', name).href = '#panel-' + id;
    const row = {role: append(head, 'small')};
    for (const [key, label, min, max] of columns) {
      const cell = append(tr, 'td');
      cell.dataset.label = label;
      if (min === undefined) row[key] = cell;
      else {
        const input = append(cell, 'input');
        Object.assign(input, {type:'number', id:'eg-' + id + '-' + key, min, max, required:true,
          inputMode:key === 'other' ? 'decimal' : 'numeric', step:key === 'other' ? 'any' : '1'});
        input.setAttribute('aria-label', label + ' · ' + name);
        row[key] = input;
      }
    }
    controls.set(id, row);
  }
  const costBands = ['Labour', 'Other costs', 'Prior and owner costs', 'Unallocated'].map(name => {
    const bar = append($('eg-bar'), 'span');
    const line = append($('cost-key'), 'div');
    return {bar, title: append(line, 'dt', name), value: append(line, 'dd')};
  });
  const common = ['rate', 'hours', 'prior'];
  function read() {
    const data = {rows: []};
    for (const key of common) data[key] = $('eg-' + key).valueAsNumber;
    for (const [id, row] of controls) {
      const item = {id, role:row.role.textContent};
      for (const [key, , min] of columns) {
        if (min !== undefined) item[key] = row[key].valueAsNumber;
      }
      data.rows.push(item);
    }
    return data;
  }
  function chart({months, peak, peakMonth}) {
    put('eg-peak', fmt(peak));
    put('eg-peak-label', months.length + (months.length === 1 ? ' month' : ' months'));
    put('eg-peak-local', peak ? fmt(months[peakMonth-1].local) + ' residents in month ' + peakMonth : 'No positions');
    const bars = $('eg-months');
    bars.replaceChildren();
    $('eg-month-labels').replaceChildren();
    const describe = i => put('month-readout', 'M' + (i+1) + ' · ' + months[i].local + ' local / ' + months[i].people + ' total');
    const step = Math.ceil(months.length / 10);
    months.forEach(({people, local}, i) => {
      const n = i+1;
      const bar = append(bars, 'button');
      bar.type = 'button';
      bar.title = 'Month ' + n + ' · ' + local + ' residents, ' + people + ' total positions';
      bar.setAttribute('aria-label', bar.title);
      bar.onfocus = bar.onmouseenter = bar.onclick = () => describe(i);
      for (const value of [people - local, local]) append(bar, 'span').style.height = 100 * value / (peak || 1) + '%';
      append($('eg-month-labels'), 'span', n === 1 || n % step === 0 ? n : '');
    });
    describe(peakMonth - 1);
  }
  function render() {
    const input = read();
    for (const [, row] of controls) {
      row.local.max = row.people.value || 10000;
      row.end.min = row.start.value || 1;
    }
    let result;
    try {
      result = example.calculate(input);
    } catch (err) {
      $('example-results').style.visibility = 'hidden';
      $('example-warning').hidden = false;
      put('example-warning', err.message);
      put('eg-summary', err.message);
      for (const [, row] of controls) for (const key of ['paid','labour','cost']) row[key].textContent = '—';
      for (const key of ['paid','labour','other','total']) put('sum-' + key, '—');
      return;
    }
    $('example-results').style.visibility = '';
    $('example-warning').hidden = true;
    const {total, remaining, paid, labour, other, resident, localCost} = result;
    put('eg-total', cash(total));
    put('eg-share', fmt(total / 410000) + '%');
    $('cost-key').classList.toggle('over', remaining < 0);
    costBands[3].title.textContent = remaining < 0 ? 'Over commitment' : 'Unallocated in example';
    [labour, other, input.prior, remaining].forEach((value, i) => {
      costBands[i].value.textContent = cash(Math.abs(value));
      costBands[i].bar.style.flex = Math.max(0, value) + ' 1 0%';
    });
    chart(result);
    put('eg-summary', fmt(paid) + ' paid hours · ' + fmt(resident) + ' resident hours · ' + cash(localCost) + ' resident employment cost');
    for (const item of result.rows) {
      const row = controls.get(item.id);
      row.paid.textContent = fmt(item.paid);
      row.labour.textContent = cash(item.labour);
      row.cost.textContent = cash(item.cost);
    }
    put('sum-paid', fmt(paid));
    put('sum-labour', cash(labour));
    put('sum-other', cash(other));
    put('sum-total', cash(total));
  }
  function restore(data) {
    example.calculate(data);
    for (const key of common) $('eg-' + key).value = data[key];
    for (const item of data.rows) {
      const row = controls.get(item.id);
      row.role.textContent = item.role;
      for (const [key, , min] of columns) if (min !== undefined) row[key].value = item[key];
    }
    render();
  }
  $('example').addEventListener('input', render);
  $('restore-example').onclick = () => {
    restore(example.defaults());
    document.dispatchEvent(new Event('examplereset'));
  };
  restore(example.defaults());
  window.costExample = {restore, result: () => example.calculate(read()), read() {
    const data = read();
    example.calculate(data);
    return data;
  }};
})();
