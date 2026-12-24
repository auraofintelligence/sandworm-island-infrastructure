'use strict'
// Luke, 24 December 2026: on a phone the menus covered the map, and his mum asked
// what the colours meant. "Not all menu, no visible map." These keep it that way for
// every 3D scene: the picture comes first, names and the key switch on and off, and
// full screen hides the menus.
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {openBrowser}=require('./browser.cjs')
const {seatLabels}=require('../public/scene-labels.js')
const {keyRow}=require('../public/scene-tools.js')
const {keyFor,stops,lineColours}=require('../public/amity-history.js')
const read=f=>fs.readFileSync(path.join(__dirname,'../public',f),'utf8')

test('Both 3D viewers share one set of tools, so a fix reaches every scene',()=>{
 for(const file of ['scene-player.js','amity-yard-view.js']){
  const text=read(file);assert.match(text,/from '\.\/scene-tools\.js'/,file);assert.match(text,/tools\.names/,file);assert.match(text,/tools\.blocked\(\)/,file)
 }
})
test('The key names every colour on show, for each year, on the maps and in 3D',()=>{
 const at=(year,more)=>{const step=stops.findIndex(s=>s.year===year);return keyFor({now:step,step},more)}
 for(const {year} of stops)for(const map of [false,true])for(const lines of [false,true])for(const row of at(year,{map,lines})){
  assert.ok(row.years||row.text&&/^#[0-9a-f]{6}$/i.test(row.colour),year+' '+JSON.stringify(row));assert.match(keyRow(row),/^<li/)
 }
 // The plan of 1953 has inks of its own: blue 1886, green 1936, brown 1953, pink lost.
 assert.deepEqual(at(1953,{map:true}).map(r=>r.text),['High tide, 1886','High tide, 1936','High tide, 1953','Land lost by 1953'])
 const now=at(2026,{lines:true}),row=now.find(r=>r.years);assert.ok(row.years.length>=6);for(const [c,y] of row.years)assert.equal(c,lineColours[y])
 assert.ok(now.some(r=>/sea since 1886/.test(r.text)));assert.ok(!at(2026,{lines:false}).some(r=>r.years),'one shoreline when the rest are off')
})
test('A phone shows a few names, and never drops a number people tap',()=>{
 const items=Array.from({length:14},(_,i)=>({x:60+i*70,y:300+(i%3)*90,keep:10,w:i%2?120:30,h:26,tiny:!(i%2)}))
 const seats=seatLabels(items,{w:1100,h:700,most:3}),few=seats.filter((s,i)=>s&&!items[i].tiny).length;assert.equal(few,3)
 assert.ok(seats.filter((s,i)=>s&&items[i].tiny).length>=5)
})

// What a visitor sees: how much of the screen is map, and what sits on top of it.
const look=`(()=>{
 const host=document.querySelector('.y3Screen .yard3d')||[...document.querySelectorAll('.yard3d')].find(e=>e.offsetParent),c=host.querySelector('canvas').getBoundingClientRect()
 const top=Math.max(0,c.top),bottom=Math.min(innerHeight,c.bottom),shown=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return s.display!=='none'&&s.visibility!=='hidden'&&r.width>0&&r.top<bottom-1&&r.bottom>top+1&&r.left<c.right&&r.right>c.left}
 return {share:(bottom-top)/innerHeight,wide:c.width/innerWidth,
  over:[...host.querySelectorAll('.y3Views,.y3Row,.y3Stops,.y3Step,.y3Pick,.y3Tools,.y3Credit')].filter(shown).map(e=>e.className),
  names:[...host.querySelectorAll('.y3Pins button')].filter(shown).length,key:shown(host.querySelector('.y3Key')),
  study:document.querySelector('#amityStudy').open,full:!!document.querySelector('.y3Screen')}
})()`
const pause=ms=>new Promise(r=>setTimeout(r,ms))
test('On a phone the map fills most of the screen and nothing covers it',{timeout:180000},async t=>{
 const {page,base}=await openBrowser(t,{gpu:true})
 const open=async(query,width,height)=>{
  await page.send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:true});await page.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]})
  await page.send('Page.navigate',{url:base+'tunnel-studio.html?view=amity&'+query})
  for(let i=0;i<90;i++){await pause(500);if(await page.evaluate("!!document.querySelector('.yard3d .y3Tools')&&[...document.querySelectorAll('.yard3d .y3Wait')].every(e=>e.hidden)"))break}
  await pause(1200);return page.evaluate(look)
 }
 // The studio behind this window has switches of its own now, so press the ones on top.
 const press=async name=>{await page.evaluate("[...([...document.querySelectorAll('dialog[open]')].pop()||document).querySelectorAll('[data-tool="+name+"]')].find(b=>b.offsetParent).click()");await pause(900);return page.evaluate(look)}
 // An iPhone shows about 390 by 664 once its own bars are counted.
 let seen=await open('phase=history&year=2026',390,664);if(!seen)return t.skip('No 3D here')
 assert.ok(seen.share>.55,'the map has '+Math.round(seen.share*100)+'% of the screen');assert.deepEqual(seen.over,[]);assert.ok(seen.names>0&&seen.names<=4,seen.names+' names');assert.ok(seen.key)
 assert.equal((await press('names')).names,0);assert.equal((await press('key')).key,false);await press('key');assert.ok((await press('names')).names>0)
 // Full screen is the map, one slim bar and the switches. A tap leaves only the map.
 seen=await press('full');assert.ok(seen.full&&seen.share>.99&&seen.wide>.99);assert.deepEqual(seen.over.sort(),['y3Credit','y3Row','y3Tools'])
 const at={x:200,y:300};for(const type of ['mousePressed','mouseReleased'])await page.send('Input.dispatchMouseEvent',{type,...at,button:'left',clickCount:1});await pause(900)
 seen=await page.evaluate(look);assert.deepEqual(seen.over,['y3Tools'],'only the way out is left')
 for(const type of ['keyDown','keyUp'])await page.send('Input.dispatchKeyEvent',{type,key:'Escape',code:'Escape',windowsVirtualKeyCode:27});await pause(900)
 seen=await page.evaluate(look);assert.ok(!seen.full&&seen.study,'Escape leaves full screen and keeps the window open')
 // The shore line, then a phone on its side.
 seen=await open('phase=shore',390,664);assert.ok(seen.share>.55);assert.deepEqual(seen.over,[]);assert.ok(seen.key)
 seen=await open('phase=history&year=1953',844,390);assert.ok(seen.share>.6&&seen.wide>.95,'sideways, the map keeps the full width')
})
