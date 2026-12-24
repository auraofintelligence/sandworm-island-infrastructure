'use strict'
// A real browser for the few tests that need one: a small local server for the site
// and a Chrome window driven over its debugging port. `gpu` draws 3D in software.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const http = require('node:http')
const {spawn, spawnSync} = require('node:child_process')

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

// Opens a page and tidies everything up when the test ends.
async function openBrowser(t, {gpu = false} = {}) {
  assert.ok(chrome, 'A Chrome or Chromium browser is needed for this test')
  assert.equal(typeof WebSocket, 'function', 'Run with a Node version that has WebSocket')
  const server = await serve()
  const port = 9400 + Math.floor(Math.random() * 400)
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'sandworm-'))
  const drawing = gpu ? ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : ['--disable-gpu']
  const browser = spawn(chrome, ['--headless=new', '--no-sandbox', ...drawing, '--remote-debugging-port=' + port,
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
  return {page, base: 'http://127.0.0.1:' + server.address().port + '/'}
}
module.exports = {openBrowser}
