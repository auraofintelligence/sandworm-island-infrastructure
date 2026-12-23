'use strict'
// The three Amity views from the latest update must be reachable from every
// directory of site destinations: the shared Explore Sandworm menu (and its
// no-JavaScript list), the site map and the search-link directory that feeds
// the menu's "Go directly to" results and the command centre search.
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const {searchLinks, articleShortcuts} = require('../public/page-directory.js')

const root = path.join(__dirname, '../public')
const read = name => fs.readFileSync(path.join(root, name), 'utf8')
const decode = href => href.replaceAll('&amp;', '&')
const hrefs = html => [...html.matchAll(/<a\b[^>]*\shref="([^"]+)"/g)].map(m => decode(m[1]))

const amityViews = [
  ['Amity yard', 'tunnel-studio.html?view=amity&phase=yard'],
  ['Amity launch turntable', 'tunnel-studio.html?view=amity&phase=yard&inspect=table'],
  ['Amity coastal flows', 'tunnel-studio.html?view=amity&phase=coast']
]

const menuPages = fs.readdirSync(root).filter(f => f.endsWith('.html') && read(f).includes('id="site-menu"'))

test('The shared Explore Sandworm menu links the three Amity views on every page that has it', () => {
  assert.equal(menuPages.length, 24, 'Pages with the shared menu')
  for (const file of menuPages) {
    const source = read(file)
    const menu = source.match(/<dialog\b[^>]*id="site-menu"[^>]*>[\s\S]*?<\/dialog>/)[0]
    const maps = menu.match(/<h3>Maps and models<\/h3>([\s\S]*?)<\/div>/)[1]
    const listed = hrefs(maps)
    for (const [label, href] of amityViews) {
      assert.ok(listed.includes(href), file + ' menu is missing ' + label)
      assert.ok(maps.includes('>' + label + '</a>'), file + ' menu label ' + label)
    }
    const noscript = source.match(/<noscript><nav class="wrap basic-nav">([\s\S]*?)<\/nav>/)
    if (noscript) for (const [label, href] of amityViews) {
      assert.ok(hrefs(noscript[1]).includes(href), file + ' no-JavaScript list is missing ' + label)
    }
  }
})

test('The site map lists the three Amity views under Using sand locally', () => {
  const source = read('site-map.html')
  const sand = source.match(/<section class="mapChapter" id="sand">[\s\S]*?<\/section>/)[0]
  const tools = sand.slice(sand.indexOf('<h3>Tools and studies</h3>'))
  const listed = hrefs(tools)
  for (const [label, href] of amityViews) assert.ok(listed.includes(href), 'Site map is missing ' + label)
})

test('The search-link directory offers the three Amity views', () => {
  const listed = searchLinks.map(([href]) => href)
  for (const [label, href] of amityViews) assert.ok(listed.includes(href), 'searchLinks is missing ' + label)
  for (const [query, href] of [['amity yard', amityViews[0][1]], ['amity turntable', amityViews[1][1]], ['amity coastal', amityViews[2][1]]]) {
    assert.ok(articleShortcuts(query).some(([h]) => h === href), 'Menu search "' + query + '" does not offer ' + href)
  }
})
