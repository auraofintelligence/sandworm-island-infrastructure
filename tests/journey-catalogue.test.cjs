const {test}=require('node:test')
const assert=require('node:assert/strict')
const path=require('node:path')
const fs=require('node:fs')
const {scenes,sceneTypes}=require('../public/journey-catalogue.js')
const file=name=>path.join(__dirname,'../public',name)
const targets=scenes.map(s=>new URL(s.href,'https://example.test/'))

test('Journey branches reach every scene and leave a path to the funding tracker',()=>{
 const byId=new Map(scenes.map(s=>[s.id,s]))
 assert.equal(byId.size,scenes.length)
 // The newest part of the featured build leads. That was the sand drift map until
 // Amity through time went in on 24 December 2026.
 assert.equal(scenes[0].id,'amity-history')
 assert.equal(byId.get('tracker').href,'business.html#tracker')
 for(const s of scenes){
   assert.ok(s.next.length>=2&&s.next.length<=3,s.id)
   assert.equal(new Set(s.next).size,s.next.length)
   for(const id of s.next)assert.ok(byId.has(id)&&s.id!==id,s.id+' to '+id)
 }
 const visited=new Set(['ferry'])
 for(const id of visited)for(const choice of byId.get(id).next)visited.add(choice)
 assert.equal(visited.size,scenes.length)
 const finishes=new Set(['tracker'])
 for(const id of finishes)for(const s of scenes)if(s.next.includes(id))finishes.add(s.id)
 assert.equal(finishes.size,scenes.length)
})

test('Journey links point to distinct local pages and modes with valid anchors and images',()=>{
 assert.equal(new Set(targets.map(url=>url.href)).size,targets.length)
 for(const [i,s] of scenes.entries()){
   const url=targets[i]
   assert.equal(url.origin,'https://example.test')
   const html=fs.readFileSync(file(url.pathname),'utf8')
   if(url.hash)assert.ok(html.includes('id="'+url.hash.slice(1)+'"'),s.href)
   if(s.image)assert.ok(fs.existsSync(file(s.image)),s.image)
   assert.ok(s.description.length<=105,s.title)
 }
})

test('All yard camera buttons have deep links, with the liner trial enabled for stock',()=>{
 const html=fs.readFileSync(file('mallon-yard.html'),'utf8')
 const yard=targets.filter(url=>url.pathname==='/mallon-yard.html')
 const views=Array.from(html.matchAll(/<button data-view="([^"]+)"/g),m=>m[1])
 assert.ok(views.length>=14)
 for(const view of views)assert.ok(yard.some(url=>url.searchParams.get('view')===view),view)
 assert.ok(yard.some(url=>url.searchParams.get('view')==='stock'&&url.searchParams.get('study')==='liners'))
})

test('The ferry and factory both lead into the campus, command office and shift change',()=>{
 const byId=new Map(scenes.map(s=>[s.id,s]))
 for(const entry of ['ferry','factory'])assert.ok(byId.get(entry).next.includes('growth'))
 assert.ok(byId.get('growth').next.includes('office'))
 assert.ok(byId.get('office').next.includes('handover'))
 assert.equal(byId.get('growth').href,'mallon-yard.html?view=growth')
 assert.equal(byId.get('office').href,'mallon-yard.html?view=office')
 assert.equal(byId.get('handover').href,'mallon-yard.html?view=office&room=handover')
})

test('Mallon station links open their own yard and both yard views offer direct comparison',()=>{
 const byId=new Map(scenes.map(s=>[s.id,s]))
 for(const [site,yard,other] of [['north','yard','yard-south'],['south','yard-south','yard']]){
   assert.ok(byId.get('mallon-'+site).next.includes(yard))
   assert.ok(byId.get(yard).next.includes(other))
   const url=new URL(byId.get(yard).href,'https://example.test/')
   assert.equal(url.pathname,'/mallon-yard.html')
   assert.equal(url.searchParams.get('view'),'site')
   assert.equal(url.searchParams.get('site')||'north',site)
 }
})

test('The assembly shed leads directly into launch, with a separate inspection bench',()=>{
 const byId=new Map(scenes.map(s=>[s.id,s]))
 for(const id of ['shed','launch','modules'])assert.equal(byId.get(id).href,'mallon-yard.html?view='+id)
 assert.equal(byId.get('shed').next[0],'launch')
 assert.ok(byId.get('shed').next.includes('modules'))
 assert.ok(byId.get('modules').next.includes('shed'))
})

test('Both first tunnel routes keep the chosen yard through the loaded trolley ride',()=>{
 const byId=new Map(scenes.map(s=>[s.id,s]))
 for(const site of ['north','south']){
   const suffix=site==='south'?'-south':''
   const yard=byId.get('yard'+suffix),entry=byId.get('entry'+suffix),ride=byId.get('ride-'+site)
   assert.equal(yard.next[0],entry.id)
   assert.equal(entry.next[0],ride.id)
   assert.ok(entry.next.includes(site==='north'?'entry-south':'entry'))
   assert.ok(byId.get('loading').next.includes(ride.id))
   for(const [scene,view,step] of [[entry,'entry',null],[ride,'loading','entry']]){
     const url=new URL(scene.href,'https://example.test/')
     assert.equal(url.pathname,'/mallon-yard.html')
     assert.equal(url.searchParams.get('site')||'north',site)
     assert.equal(url.searchParams.get('view'),view)
     assert.equal(url.searchParams.get('step'),step)
     assert.ok(sceneTypes(scene).includes('3D'))
   }
   assert.ok(sceneTypes(ride).includes('Animation'))
 }
})
