const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {scenes,sceneTypes}=require('../public/journey-catalogue.js')
const {pages,articleShortcuts}=require('../public/page-directory.js')
const {stopFor}=require('../public/tour-scenes.js')
const {makeSearch}=require('../public/journey.js')

test('Every current HTML page is accounted for by the directory or the 404 fallback',()=>{
 const files=fs.readdirSync(path.join(__dirname,'../public')).filter(f=>f.endsWith('.html')&&f!=='possibilities.html')
 assert.deepEqual([...pages.map(p=>p.href),'404.html'].sort(),files.sort())
})
test('The 404 page links back to all three entry points from a nested missing URL',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../public/404.html'),'utf8')
 const base=new URL(html.match(/<base href="([^"]+)"/)[1],'https://sandworm.test/missing/nested/page')
 const nav=html.match(/<nav\b[^>]*>([\s\S]*?)<\/nav>/)[1]
 const links=Array.from(nav.matchAll(/href="([^"]+)"/g),m=>new URL(m[1],base).href)
 assert.deepEqual(links,['https://sandworm.test/index.html','https://sandworm.test/command-centre.html','https://sandworm.test/site-map.html'])
})
test('Both filters include moving 3D installations and exclude the flat conveyor diagram',()=>{
 const ids=type=>scenes.filter(s=>sceneTypes(s).includes(type)).map(s=>s.id)
 for(const type of ['3D','Animation']){
   for(const id of ['growth','office','handover','shed','launch','boarding','loading','cutaway','lining','face','shafts','gravity','tower','cranes'])assert.ok(ids(type).includes(id),id)
   assert.ok(!ids(type).includes('belt'))
 }
 assert.ok(ids('3D').includes('modules'))
 for(const s of scenes)assert.ok(sceneTypes(s).includes(s.kind),s.id)
})
test('Global search finds each scene, combines aliases and keeps separate tools',t=>{
 const before=Object.getOwnPropertyDescriptor(globalThis,'location')
 Object.defineProperty(globalThis,'location',{value:new URL('https://example.test/command-centre.html#pages'),configurable:true})
 t.after(()=>{if(before)Object.defineProperty(globalThis,'location',before);else delete globalThis.location})
 const find=makeSearch({workshop:['Workshop',null,null,null,null,null,[
   ['yard','Factory shortcut','Trial site','mallon-yard?view=yard&study=liners'],
   ['book','Community time','Volunteers','gumpi-industry.html#time']
 ]]},[['book','C-hours','Community time','gumpi-industry.html#time']])
 for(const s of scenes)assert.equal(find(s.title)[0][3],'#scene/'+s.id,s.title)
 assert.equal(find('factory shortcut')[0][3],'#scene/factory')
 assert.ok(find('Mallon South campus').some(r=>r[3]==='#scene/yard-south'))
 assert.equal(find('community time').length,1)
 assert.equal(find('C-hours volunteers')[0][3],'gumpi-industry.html#time')
 assert.ok(find('patient capital').some(r=>r[3]==='#scene/forecast'))
 assert.ok(find('wealth fund').some(r=>r[3]==='#scene/fund'))
 for(const query of ['Brisbane 2032','4.5m TBM production','1 m continuous manufacture','four metre boring machines']){
   assert.equal(find(query)[0]?.[3],'brisbane-2032.html',query)
 }
 assert.equal(find('???').length,0)
})
test('Brisbane has one technical entry and a separate public tour link',()=>{
 const read=file=>fs.readFileSync(path.join(__dirname,'../public',file),'utf8')
 const entry=pages.find(p=>p.href==='brisbane-2032.html')
 assert.equal(entry.title,'Brisbane 2032')
 assert.equal(entry.group,'Machines and construction')
 const workshop=read('command-centre.js').split('workshop:[')[1].split('const extra=')[0]
 assert.ok(workshop.includes("'brisbane-2032.html'"))
 for(const source of [workshop,read('site.js')])assert.ok(source.includes("'island-tour.html#brisbane'"))
})
test('Article and command centre searches point to the same specific yard, map or onboarding section',t=>{
 const before=Object.getOwnPropertyDescriptor(globalThis,'location')
 Object.defineProperty(globalThis,'location',{value:new URL('https://example.test/command-centre#pages'),configurable:true})
 t.after(()=>{if(before)Object.defineProperty(globalThis,'location',before);else delete globalThis.location})
 const find=makeSearch({},[['book','Time and C-hours','Community time','gumpi-industry.html#time']])
 const yards='tunnel-studio.html?start=straddie&service=yards'
 function target(q,expected){
   const hit=find(q)[0]?.[3]
   const scene=scenes.find(s=>'#scene/'+s.id===hit)
   assert.equal(scene?.href||hit,expected,'Command centre · '+q)
   assert.equal(articleShortcuts(q)[0]?.[0],expected,'Article menu · '+q)
 }
 assert.deepEqual(articleShortcuts(''),[])
 // Until 24 December 2026 both of these had to come back empty, because the menu
 // knew 29 of the 96 scenes. It now knows them all, so a scene may answer. What
 // still matters: Dunwich loop never leads to the Flinders loop.
 assert.equal(articleShortcuts('Dunwich loop')[0][0],'gumpi-access.html#loop-map')
 assert.ok(!articleShortcuts('Dunwich loop').some(([href])=>href.includes('straddie/line-2')))
 assert.ok(!articleShortcuts('Island journey').some(([href])=>href.includes('#straddie/line-')))
 target('Industry Court',yards+'&yard=depot')
 target('Bus depot',yards+'&yard=bus')
 target('Flinders HQ',yards)
 target('Mallon North','mallon-yard.html?view=site')
 target('Mallon South','mallon-yard.html?site=south&view=site')
 target('Mallon North wash','mallon-yard.html?view=wash')
 const lineNames=['Dunwich','Flinders loop','Bummiera line','Airport line','North link','Main Beach','Lookout Ridge','Four Beaches','Adder Rock link']
 for(const [i,name] of lineNames.entries()){
   const route='straddie/'+(i===8?'adder-link':'line-'+(i+1))
   assert.equal(stopFor(route)?.id,'straddie')
   if(i<8)target('Line '+(i+1),'island-tour.html#'+route)
   if(i)target(name,'island-tour.html#'+route)
 }
 target('Rainbow Crescent South','island-tour.html#straddie/line-4')
 for(const q of ['Ready SET','readysetco-op','join','employment','paid training','mentor','volunteering','compliance'])
   target(q,'workforce.html#get-involved')
 assert.match(fs.readFileSync(path.join(__dirname,'../public/workforce.html'),'utf8'),/id="get-involved"/)
 assert.equal(find('C hours')[0][3],'gumpi-industry.html#time')
 assert.equal(find('Missing Middle')[0][3],'sensorium.html')
 assert.equal(find('emergency')[0][3],'resilience.html')
})
test('Every scene can be found from the menu on any page, by its own name',()=>{
 const lost=scenes.filter(s=>!articleShortcuts(s.title).some(([href])=>href===s.href))
 assert.deepEqual(lost.map(s=>s.title),[])
 // Plain words people would try, and where they should land first.
 for(const [q,want] of [['heights','layer=heights'],['elevation','layer=heights'],['flat ground','layer=heights'],['funnel','phase=shore'],['tunnel size','view=amity'],['cement','yard=depot'],['bus depot','yard=bus'],['old maps','phase=history'],['reef blocks','phase=casts']])
  assert.ok(articleShortcuts(q)[0]?.[0].includes(want),q+' leads to '+articleShortcuts(q)[0]?.[0])
})
