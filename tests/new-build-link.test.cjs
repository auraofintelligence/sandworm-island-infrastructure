'use strict'
// The featured build must lead every sequence. Placements read one record.
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {newBuild,buildCard,buildDate,buildMenu,buildParts}=require('../public/new-build.js')
const {stops,stopFor}=require('../public/tour-scenes.js')
const {scenes}=require('../public/journey-catalogue.js')
const {journeys}=require('../public/reading-routes.js')
const root=path.join(__dirname,'../public')
const read=name=>fs.readFileSync(path.join(root,name),'utf8')

test('One record supplies the home page, site map and every menu',()=>{
  const home=read('index.html'),map=read('site-map.html')
  assert.ok(home.includes(buildCard(newBuild,{place:'onHome',lazy:false})))
  assert.ok(home.indexOf('class="newBuild')<home.indexOf('<h1>'))
  assert.ok(map.includes(buildCard(newBuild,{place:'onMap',lazy:false})))
  assert.ok(map.indexOf('class="newBuild')<map.indexOf('class="mapCards"'))
  // The reef terminal and sand pumps sit right after the featured card.
  for(const page of [home,map])assert.ok(page.includes('</a>'+buildParts()))
  for(const p of newBuild.parts){
    assert.ok(fs.existsSync(path.join(root,p.image)))
    const phase=new URL(p.href,'https://example.test').searchParams.get('phase')
    assert.ok(read('tunnel-studio.html').includes('data-phase-view="'+phase+'"'),phase)
  }
  const menus=fs.readdirSync(root).filter(f=>f.endsWith('.html')).map(read).filter(s=>s.includes('id="site-menu"'))
  assert.ok(menus.length>20)
  for(const s of menus){
    const menu=s.match(/<dialog id="site-menu"[\s\S]*?<\/dialog>/)[0]
    assert.equal(menu.split('class="menuBuild"').length,2)
    assert.ok(menu.indexOf('menuBuild')<menu.indexOf('type="search"'))
    // The parts are one tap away, without searching.
    assert.equal(menu.split(buildMenu()).length,2);assert.ok(menu.indexOf('menuParts')<menu.indexOf('type="search"'))
    assert.ok(menu.includes(newBuild.title+' '+newBuild.version)&&menu.includes(buildDate(newBuild)))
    assert.ok(s.includes('new-build.css'))
  }
  assert.ok(fs.existsSync(path.join(root,newBuild.image)))
  assert.match(read('qsat-credits.txt'),/amity-erosion-control\.webp[\s\S]*CC BY-NC-SA/)
})

test('The journey, scene catalogue and guided sequence all start with the build',()=>{
  assert.equal(stops[0].id,newBuild.stop)
  assert.equal(scenes[0].id,newBuild.scene)
  assert.equal(journeys[0].ids[0],newBuild.scene)
  assert.equal(stopFor('#straddie/amity').id,'straddie')
})

test('The erosion lines appear on the journey map and in Studio without joining the passenger count',()=>{
  const {straddieStart}=require('../public/straddie-start.js')
  assert.ok(!straddieStart().lines.some(l=>l.amity))
  assert.match(read('tour-straddie.js'),/hubStudies\(window\.THREE\)/)
  assert.match(read('tunnel-studio.js'),/const amityReference=hubStudies\(T\)/)
  assert.ok(read('tunnel-studio.html').includes('id="amityPin"'))
})
