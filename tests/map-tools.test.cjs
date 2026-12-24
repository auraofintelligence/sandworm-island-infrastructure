'use strict'
// Luke, 24 December 2026: "all the maps and scenes could use that kind of tidy up."
// scene-tools.test.cjs covers the Amity player. This covers every other map and scene:
// the picture has most of a phone, no menu sits on it, and full screen is all picture.
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {openBrowser}=require('./browser.cjs')
const folder=path.join(__dirname,'../public'),read=f=>fs.readFileSync(path.join(folder,f),'utf8')

// Every script a page can reach, whether it loads now or on a click.
function reach(html){
 const seen=new Set(),queue=[...html.matchAll(/<script[^>]*type="module"[^>]*src="([\w.-]+)"/g)].map(m=>m[1])
 while(queue.length){const f=queue.pop();if(seen.has(f)||!fs.existsSync(path.join(folder,f)))continue;seen.add(f);for(const m of read(f).matchAll(/(?:from\s*|import\s*\(?\s*)'\.\/([\w.-]+\.js)'/g))queue.push(m[1])}
 return seen
}
test('Every page with a map or a scene loads the shared switches and their styles',()=>{
 let pages=0
 for(const file of fs.readdirSync(folder).filter(f=>f.endsWith('.html'))){
  const html=read(file),scripts=reach(html);if(!scripts.has('scene-tools.js')&&!/class="[^"]*\bmapBox\b/.test(html))continue
  pages++;assert.ok(scripts.has('scene-tools.js'),file+' has a map box and no switches');assert.match(html,/href="scene-tools\.css"/,file+' needs scene-tools.css')
 }
 assert.ok(pages>=18,pages+' pages')
})

// page, its picture, and the names a visitor can switch off, where they are page elements
const maps=[['tunnel-studio.html','#ground'],['mallon-yard.html?view=site','#scene','#stage .y3Name'],['gumpi-stations.html?site=one','#stage canvas'],['smbi-subway.html','#plan'],
 ['island-tour.html#straddie','.ts-map','.ts-labels text'],['island-tour.html#bay','.bay-atlas svg','.bay-choice'],['tbm-section.html?stage=launch','#canvas','.pin'],['gravity-battery.html','#tower'],['cutterheads.html?view=transport','#heads']]
const look=(sel,names)=>`(()=>{
 const c=[...document.querySelectorAll(${JSON.stringify(sel)})].find(e=>e.getClientRects().length);if(!c)return null
 const r=c.getBoundingClientRect(),on=e=>{const q=e.getBoundingClientRect(),s=getComputedStyle(e);return q.width>0&&q.height>0&&s.visibility!=='hidden'&&Math.min(q.right,r.right)-Math.max(q.left,r.left)>4&&Math.min(q.bottom,r.bottom)-Math.max(q.top,r.top)>4}
 return {share:Math.min(innerHeight,r.bottom)/innerHeight-Math.max(0,r.top)/innerHeight,wide:r.width/innerWidth,full:!!c.closest('.y3Full'),
  over:[...document.querySelectorAll('.y3Tools,.mapTools,.mapBar,.y3Pick,.toolbar,#legs,aside')].filter(on).map(e=>e.className||e.id||e.tagName),
  names:${names?`[...document.querySelectorAll(${JSON.stringify(names)})].filter(on).length`:'null'}}
})()`
const pause=ms=>new Promise(r=>setTimeout(r,ms))
test('On a phone every other map and scene stays clear, and full screen is all picture',{timeout:300000},async t=>{
 const {page,base}=await openBrowser(t,{gpu:true})
 await page.send('Emulation.setDeviceMetricsOverride',{width:390,height:664,deviceScaleFactor:1,mobile:true});await page.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]})
 const press=async name=>{await page.evaluate("[...document.querySelectorAll('[data-tool="+name+"]')].find(b=>b.offsetParent)?.click()");await pause(900)}
 for(const [url,sel,names] of maps){
  await page.send('Page.navigate',{url:'about:blank'});await page.send('Page.navigate',{url:base+url})
  let seen;for(let i=0;i<60;i++){await pause(500);seen=await page.evaluate(look(sel,names));if(seen?.share>0&&seen.names!==0&&await page.evaluate("!!document.querySelector('.y3Tools')"))break}
  await pause(1500);seen=await page.evaluate(look(sel,names));assert.ok(seen,url+' has its picture')
  assert.ok(seen.share>.52,url+': the picture has '+Math.round(seen.share*100)+'% of the screen');assert.deepEqual(seen.over,[],url+': menus on the picture')
  if(names){assert.ok(seen.names>0,url+' names something');await press('names');assert.equal((await page.evaluate(look(sel,names))).names,0,url+': names switched off');await press('names')}
  await press('full');await pause(600);seen=await page.evaluate(look(sel,names));assert.ok(seen.full&&seen.wide>.99&&seen.share>.9,url+': full screen fills '+Math.round(seen.share*100)+'%')
  await press('full');seen=await page.evaluate(look(sel,names));assert.ok(!seen.full&&seen.share<.9,url+': the button leads back')
 }
})
