'use strict'
// When the Explore Sandworm menu search is open, a "Go directly to" result
// must not repeat a destination that the menu groups already show. The
// command centre search still uses the same search-link directory.
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const http = require('node:http')
const {spawn, spawnSync} = require('node:child_process')
const {searchLinks} = require('../public/page-directory.js')

const root = path.join(__dirname, '../public')
const chrome = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser']
  .find(name => spawnSync(name, ['--version'], {stdio: 'ignore'}).status === 0)

const types = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml'}

function serve() {
  const server = http.createServer((req, res) => {
    let file = decodeURIComponent(new URL(req.url, 'http://x').pathname).slice(1) || 'index.html'
    if (!path.extname(file)) file += '.html'
    const full = path.join(root, file)
    if (!full.startsWith(root) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) { res.writeHead(404); res.end(); return }
    res.writeHead(200, {'content-type': types[path.extname(full)] || 'application/octet-stream'})
    fs.createReadStream(full).pipe(res)
  })
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server)))
}

async function connect(port) {
  let list
  for (let i = 0; i < 80; i++) {
    try { list = await (await fetch('http://127.0.0.1:' + port + '/json')).json(); if (list.some(t => t.type === 'page')) break } catch {}
    await new Promise(r => setTimeout(r, 250))
  }
  const ws = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl)
  await new Promise(r => ws.addEventListener('open', r))
  let id = 0
  const pending = new Map()
  ws.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id) } })
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({id: i, method, params})) })
  const evaluate = async expression => {
    const r = await send('Runtime.evaluate', {expression, returnByValue: true, awaitPromise: true})
    if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.text)
    return r.result?.result?.value
  }
  return {send, evaluate, close: () => ws.close()}
}

// Visible menu links after typing a search, split into "Go directly to" and the menu groups.
const visibleLinks = `(() => {
  const vis = [...document.querySelectorAll('#site-menu nav a')].filter(a => !a.hidden && !a.closest('div[hidden]'))
  const isDirect = a => a.parentElement.querySelector('h3')?.textContent === 'Go directly to'
  const item = a => [a.textContent.trim(), a.getAttribute('href')]
  return {direct: vis.filter(isDirect).map(item), groups: vis.filter(a => !isDirect(a)).map(item)}
})()`

const typeSearch = query => `(() => { const s = document.querySelector('#site-menu input'); s.value = ${JSON.stringify(query)}; s.dispatchEvent(new Event('input')); })()`

test('Menu search does not repeat a destination that the menu groups already list', {timeout: 120000}, async t => {
  assert.ok(chrome, 'A Chrome or Chromium browser is needed to open the menu')
  assert.equal(typeof WebSocket, 'function', 'Run with a Node version that has WebSocket')
  const server = await serve()
  const base = 'http://127.0.0.1:' + server.address().port + '/'
  const port = 9400 + Math.floor(Math.random() * 400)
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'sandworm-menu-'))
  const browser = spawn(chrome, ['--headless=new', '--no-sandbox', '--disable-gpu', '--remote-debugging-port=' + port,
    '--user-data-dir=' + profile, 'about:blank'], {stdio: 'ignore'})
  t.after(async () => {
    const exited = new Promise(r => browser.exitCode !== null ? r() : browser.once('exit', r))
    browser.kill()
    await exited
    server.close()
    // Chrome can still be writing here. A leftover temporary folder is not a fault in the site.
    try { fs.rmSync(profile, {recursive: true, force: true, maxRetries: 10, retryDelay: 200}) } catch {}
  })
  const page = await connect(port)
  t.after(() => page.close())
  await page.send('Page.enable')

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
