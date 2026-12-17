'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const {scenes} = require('../public/journey-catalogue.js')
const {frameTarget} = require('../public/journey.js')
const {searchLinks} = require('../public/page-directory.js')
const {stops,stopFor} = require('../public/tour-scenes.js')
const {packages} = require('../public/gumpi-model.js')

const root = path.join(__dirname,'../public')
const read = name => fs.readFileSync(path.join(root,name),'utf8')
const html = new Map(fs.readdirSync(root).filter(f=>f.endsWith('.html')).map(f=>[f,read(f)]))
const origin = 'https://sandworm.test/'
const url = href => new URL(href,origin)

test('Every Sandworm mark goes home, including the player and the technical tools',()=>{
  for(const [file,source] of html){
    const links = [...source.matchAll(/<a\b[^>]*>\s*<img\b[^>]*src="sandworm-mark-full\.png"[^>]*>/g)]
    assert.equal(links.length,1,file)
    assert.match(links[0][0],/aria-label="Sandworm home"/,file)
    const href = links[0][0].match(/href="([^"]+)"/)[1]
    assert.equal(href,file==='index.html'?'#top':'index.html',file)
    // A visitor can follow the mark before the parent frame's load handler runs.
    if(file!=='index.html')assert.match(links[0][0],/target="_top"/,file)
  }
  assert.match(html.get('index.html'),/href="command-centre\.html">Command centre<\/a>/)
  assert.match(read('journey.js'),/href="index.html" aria-label="Sandworm home"[^>]*><img/)
  assert.match(read('journey.js'),/href="#journey"[^>]*>Explore<\/a>/)
  assert.doesNotMatch(html.get('island-tour.html'),/href="#home">Home</)
})

test('The player leaves for Home, keeps in-page anchors, and recognises both URL forms',t=>{
  const before = Object.getOwnPropertyDescriptor(globalThis,'location')
  Object.defineProperty(globalThis,'location',{value:url('command-centre#scene/ferry'),configurable:true})
  t.after(()=>{if(before)Object.defineProperty(globalThis,'location',before);else delete globalThis.location})
  const ferry = scenes.find(s=>s.id==='ferry')
  for(const current of ['gumpi','gumpi.html']){
    const from = url(current)
    for(const home of ['','index.html']){
      assert.deepEqual(frameTarget(url(home),from,ferry),{page:url(home).href})
    }
    assert.equal(frameTarget(url(current+'#offer'),from,ferry),null)
    assert.deepEqual(frameTarget(url('smbi-services?view=ride'),from,ferry),{scene:'#scene/trolley'})
    assert.equal(frameTarget(new URL('https://example.org/'),from,ferry),null)
  }
  assert.deepEqual(frameTarget(url('gumpi.html#offer'),url('gumpi'),ferry),{anchor:'#offer'})
})

test('Contextual links wait for the viewer, while the home link is immediately usable',()=>{
  const vm = require('node:vm')
  for(const name of ['mallon-yard','tbm-control','tbm-section','cutterheads','tunnel-studio','gumpi-stations']){
    const head = html.get(name+'.html').split('</head>')[0]
    assert.match(head,/<script src="model-navigation\.js"><\/script>/,name)
  }
  let rule,ready
  const document = {
    head:{append(node){rule=node}},
    createElement(){return {remove(){rule=null}}},
    addEventListener(name,fn){assert.equal(name,'DOMContentLoaded');ready=fn}
  }
  vm.runInNewContext(read('model-navigation.js'),{document})
  assert.match(rule.textContent,/mallon-yard\.html/)
  assert.doesNotMatch(rule.textContent,/index\.html/)
  ready()
  assert.equal(rule,null)
})

test('Internal links, local assets, tour choices, search shortcuts and scene targets resolve',()=>{
  const ids = new Map()
  for(const [file,source] of html){
    const all = [...source.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1])
    ids.set(file,new Set(all))
    assert.equal(ids.get(file).size,all.length,'Ambiguous anchor in '+file)
  }
  // The budget workbench generates one panel per work package at runtime.
  for(const id of ['funding',...packages.map(p=>p.id)])ids.get('gumpi-costs.html').add('panel-'+id)
  function check(file,href){
    if(!href)return
    const dest = new URL(href.replaceAll('&amp;','&'),url(file))
    if(dest.origin!==url(file).origin)return
    let local = decodeURIComponent(dest.pathname.slice(1))||'index.html'
    if(!path.extname(local))local+='.html'
    const context = file+' → '+href
    assert.ok(fs.existsSync(path.join(root,local)),context)
    if(!dest.hash||!ids.has(local))return
    if(local==='island-tour.html'&&stopFor(dest.hash))return
    if(local==='command-centre.html'&&dest.hash.startsWith('#scene/')){
      assert.ok(scenes.some(s=>s.id===dest.hash.slice(7)),context)
      return
    }
    assert.ok(ids.get(local).has(decodeURIComponent(dest.hash.slice(1))),context)
  }
  for(const [file,source] of html){
    for(const match of source.matchAll(/<(?:a|link|script|img|video|audio|source|iframe)\b[^>]*?\s(?:href|src)=["']([^"']+)["']/gi)){
      check(file,match[1])
    }
  }
  for(const scene of scenes)check('command-centre.html',scene.href)
  for(const [href] of searchLinks)check('index.html',href)
  for(const stop of stops){
    check('island-tour.html',stop.href)
    for(const view of stop.views){
      check('island-tour.html',view.link?.[1])
      if(view.action?.includes('.html'))check('island-tour.html',view.action)
    }
  }
})
