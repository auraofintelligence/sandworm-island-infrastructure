'use strict'
// When the Explore Sandworm menu search is open, a "Go directly to" result
// must not repeat a destination that the menu groups already show. The
// command centre search still uses the same search-link directory.
const test = require('node:test')
const assert = require('node:assert/strict')
const {openBrowser} = require('./browser.cjs')
const {searchLinks} = require('../public/page-directory.js')

// Visible menu links after typing a search, split into "Go directly to" and the menu groups.
const visibleLinks = `(() => {
  const vis = [...document.querySelectorAll('#site-menu nav a')].filter(a => !a.hidden && !a.closest('div[hidden]'))
  const isDirect = a => a.parentElement.querySelector('h3')?.textContent === 'Go directly to'
  const item = a => [a.textContent.trim(), a.getAttribute('href')]
  return {direct: vis.filter(isDirect).map(item), groups: vis.filter(a => !isDirect(a)).map(item)}
})()`

const typeSearch = query => `(() => { const s = document.querySelector('#site-menu input'); s.value = ${JSON.stringify(query)}; s.dispatchEvent(new Event('input')); })()`

test('Menu search does not repeat a destination that the menu groups already list', {timeout: 120000}, async t => {
  const {page, base} = await openBrowser(t)

  const queries = new Set(['amity', 'turntable', 'coastal', 'yard', 'idea', 'claytons', 'erosion'])
  for (const [, name, , terms] of searchLinks) for (const w of (name + ' ' + terms).toLowerCase().split(/[^a-z0-9]+/)) if (w.length > 2) queries.add(w)

  for (const file of ['index.html', 'spoil.html', 'workforce.html']) {
    await page.send('Page.navigate', {url: base + file})
    await new Promise(r => setTimeout(r, 2000))
    await page.evaluate("document.querySelector('.open-menu').click()")
    await new Promise(r => setTimeout(r, 500))
    for (const query of queries) {
      await page.evaluate(typeSearch(query))
      const {direct, groups} = await page.evaluate(visibleLinks)
      const listed = new Set(groups.map(([, href]) => href))
      const repeated = direct.filter(([, href]) => listed.has(href)).map(([label, href]) => label + ' (' + href + ')')
      assert.deepEqual(repeated, [], file + ' search "' + query + '" repeats menu destinations under Go directly to')
      if (file === 'index.html' && query === 'amity') {
        for (const href of ['tunnel-studio.html?view=amity&phase=yard', 'tunnel-studio.html?view=amity&phase=yard&inspect=table', 'tunnel-studio.html?view=amity&phase=coast', 'tunnel-studio.html?view=amity&phase=terminal', 'tunnel-studio.html?view=amity&phase=pumps']) {
          const count = [...direct, ...groups].filter(([, h]) => h === href).length
          assert.equal(count, 1, 'index.html search "amity" should show ' + href + ' once')
        }
      }
    }
    // A direct result stays when the groups do not show that destination.
    if (file === 'index.html') {
      await page.evaluate(typeSearch('mulgumpin'))
      const {direct} = await page.evaluate(visibleLinks)
      assert.ok(direct.some(([, href]) => href === 'tunnel-studio.html?view=moreton'), 'Direct results that are not in the menu groups stay available')
    }
  }
})

test('The search-link directory keeps the Amity views for the command centre search', () => {
  const listed = searchLinks.map(([href]) => href)
  for (const href of ['tunnel-studio.html?view=amity&phase=yard', 'tunnel-studio.html?view=amity&phase=yard&inspect=table', 'tunnel-studio.html?view=amity&phase=coast', 'tunnel-studio.html?view=amity&phase=terminal', 'tunnel-studio.html?view=amity&phase=pumps']) {
    assert.ok(listed.includes(href), 'searchLinks is missing ' + href)
  }
})
