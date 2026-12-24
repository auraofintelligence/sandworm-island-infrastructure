const test=require('node:test')
const assert=require('node:assert/strict')
const {moretonPlaces:places}=require('../public/moreton-places.js')
const {moretonCoast:coast}=require('../public/moreton-coast.js')
const {inStudy}=require('../public/tunnel-plan.js')
const {initial,concept,maxLines,maxHandles}=require('../public/tunnel-concept.js')
const {files,packet,match}=require('../public/permits.js')
const {straddieStart}=require('../public/straddie-start.js')
const {initialLine,islandKey,islandDraft,moretonOptions,onMoretonMap}=require('../public/island-draft.js')
test('Moreton uses the current island network without adding a crossing, overwriting the draft or losing Adder Rock',()=>{
 const original=straddieStart(),query=new URLSearchParams('view=moreton')
 const edited=structuredClone(original)
 edited.lines[0].points[0].depth=26
 edited.lines[2].name='My adjusted route'
 const saved=JSON.stringify(edited)
 const storage={getItem:key=>key===islandKey?saved:null}
 for(const project of [original,islandDraft(storage)]){
   const before=structuredClone(project)
   const active=initialLine(project,query)
   assert.equal(active,project.active)
   assert.equal(project.lines.length,9)
   assert.equal(project.lines[8].name,'Adder Rock link')
   for(const [i,line] of project.lines.entries()){
     const choice=moretonOptions(project.lines,i)
     assert.equal(choice.canStart,true)
     assert.equal(choice.canAdd,false,line.name)
   }
   assert.deepEqual(project,before)
 }
 assert.deepEqual(islandDraft(storage),edited)
 assert.ok(places.every(onMoretonMap))
})
test('Start a separate line once, reuse its empty slot and respect the size limits',()=>{
 const {lines}=straddieStart()
 const option=moretonOptions(lines,0)
 assert.equal(option.empty,-1)
 assert.equal(option.name,'Mulgumpin')
 lines.push({name:option.name,loop:false,colour:'#de9543',points:[]})
 assert.equal(moretonOptions(lines,0).empty,9)
 assert.equal(moretonOptions(lines,9).canStart,false)
 assert.equal(moretonOptions(lines,9).canAdd,true)
 lines[9].points.push({name:'Bulwer',lon:153.370,lat:-27.079,depth:14})
 assert.equal(moretonOptions(lines,9).name,'Mulgumpin 2')
 lines[9].name='My coast route'
 assert.equal(moretonOptions(lines,9).canAdd,true)
 lines.push({...lines[9],name:'Mulgumpin 2',points:[]},{...lines[9],name:'Spare line',points:[]})
 assert.equal(moretonOptions(lines,0).empty,10)
 assert.equal(moretonOptions(lines,0).canStart,true)
 // Fill every slot. The old limit of 12 lines was a guess, and Luke asked for more.
 lines[10].name='Spare 2'
 while(lines.length<maxLines)lines.push({...lines[9],name:'Line '+lines.length,points:[]})
 assert.equal(moretonOptions(lines,0).canStart,false)
 const full=Array.from({length:maxHandles/250},()=>({...lines[9],points:Array(250).fill(lines[9].points[0])}))
 assert.equal(moretonOptions(full,0).canAdd,false)
 assert.equal(moretonOptions(full,0).canStart,false)
})
test('Mulgumpin selects no stops by default and saves every named place',()=>{
 const p=initial({points:[],loop:false})
 p.lines[0].name='Mulgumpin'
 p.dig.diameter=4.5
 assert.equal(concept(p).lines[0].points.length,0)
 assert.equal(new Set(places.map(x=>x.name)).size,places.length)
 for(const g of ['Tourism','Residential','Camping','Fishing','Landmarks'])assert.ok(places.some(x=>x.group===g))
 for(const {lon,lat,name,source} of places){
   assert.ok(inStudy(lon,lat)&&new URL(source).protocol==='https:',name)
   p.lines[0].points.push({lon,lat,name,depth:14})
 }
 assert.deepEqual(concept(JSON.parse(JSON.stringify(p))).lines[0].points,p.lines[0].points)
 assert.deepEqual(coast[0],coast.at(-1))
 assert.ok(coast.every(([x,y])=>inStudy(x,y)))
})
test('Rights review queue preserves unverified status and exact local records',()=>{
 const rows=files.flatMap(([file,level])=>require('../public/'+file).map(r=>({...r,level})))
 assert.equal(new Set(rows.map(r=>r.url)).size,rows.length)
 assert.ok(rows.every(r=>new URL(r.url).protocol==='https:'))
 assert.ok(match(rows,3,'','','ILUA').length>=3)
 assert.ok(packet(rows).sources.every(r=>!r.verified&&!r.reviewer&&!r.version))
 assert.deepEqual(packet(rows),require('../audits/sandworm-legal-sources.json'))
})
