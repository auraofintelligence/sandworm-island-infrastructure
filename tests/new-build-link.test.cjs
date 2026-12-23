'use strict'
// The featured build must lead every sequence. Placements read one record.
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {newBuild,buildCard,buildDate}=require('../public/new-build.js')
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
  const menus=fs.readdirSync(root).filter(f=>f.endsWith('.html')).map(read).filter(s=>s.includes('id="site-menu"'))
  assert.ok(menus.length>20)
  for(const s of menus){
    const menu=s.match(/<dialog id="site-menu"[\s\S]*?<\/dialog>/)[0]
    assert.equal(menu.split('class="menuBuild"').length,2)
    assert.ok(menu.indexOf('menuBuild')<menu.indexOf('type="search"'))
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
  assert.match(read('tour-straddie.js'),/amityStudy\(window\.THREE\)\.routes/)
  assert.match(read('tunnel-studio.js'),/const amityReference=amityStudy\(T\)\.routes/)
  assert.ok(read('tunnel-studio.html').includes('id="amityPin"'))
})
