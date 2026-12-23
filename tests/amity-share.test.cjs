const test=require('node:test')
const assert=require('node:assert/strict')
const {inflateSync}=require('node:zlib')
const {refreshDraft}=require('../public/mallon-route.js')
const {straddieStart}=require('../public/straddie-start.js')
const {concept,encode,decode,lineCount,maxLines,maxHandles}=require('../public/tunnel-concept.js')
const {shareHash,readHash}=require('../public/tunnel-links.js')
const {islandDraft,islandKey,moretonOptions}=require('../public/island-draft.js')

const arms=['reef','point','toompany','sports','transfer']
const line=name=>({name,colour:'#9088ff',loop:false,points:[]})
function study(){
 const project=straddieStart()
 for(const amity of arms)project.lines.push({...line('My '+amity),amity,points:[
   {lon:153.44485,lat:-27.4029,depth:14,name:'Yard'},
   {lon:153.44,lat:-27.395,depth:17,name:'Hand-off',levelSet:true}
 ]})
 project.active=project.lines.length-1
 return project
}

test('Unmarked island drawings keep four-field line tuples in both share formats',async()=>{
 const project=straddieStart()
 assert.equal(lineCount(project.lines),project.lines.length)
 const token=encode(project),hash=await shareHash(project)
 const plain=JSON.parse(Buffer.from(token,'base64url').toString())
 const compressed=JSON.parse(inflateSync(Buffer.from(hash.slice(2),'base64url')).toString().split('\n')[0])
 for(const rows of [plain.at(-1),compressed.at(-1)])assert.ok(rows.every(row=>row.length===4))
 assert.deepEqual(decode(token),project)
 assert.deepEqual(await readHash(hash),project)
})

test('Five Amity arms share one slot and keep station edits, levels and the active arm on save',async()=>{
 const project=study()
 const {lines}=project
 assert.equal(lineCount(lines),10)
 assert.equal(moretonOptions(lines,0).canStart,true)
 lines.push(line('Mulgumpin'),line('Other line'))
 lines.at(-2).points.push({lon:153.37,lat:-27.079,depth:14,name:'Bulwer'})
 assert.equal(lineCount(lines),maxLines)
 assert.equal(moretonOptions(lines,0).canStart,false)
 const local='1234567890abcdef'
 const store={getItem:key=>[islandKey,'sandworm.snapshot.'+local].includes(key)?JSON.stringify(project):null}
 for(const copy of [concept(project),islandDraft(store),await readHash('local='+local,store),
   await readHash('route='+encode(project)),await readHash(await shareHash(project))]){
   // Studio moves an untouched Dunwich approach to the present concept on opening.
   assert.deepEqual(copy,copy.lines[0].points.some(p=>p.name==='Mallon Street North')?refreshDraft(project):project)
 }
})

test('Only distinct, recognised Amity arms can share a slot',()=>{
 const project=study()
 for(const bad of ['reef','unknown','',false,null,['point']]){
   const copy=structuredClone(project)
   copy.lines.at(-1).amity=bad
   assert.throws(()=>concept(copy),/Invalid Tunnel Studio concept/)
 }
 project.lines.splice(9,4,line('A'),line('B'),line('C'))
 project.active=0
 assert.equal(lineCount(project.lines),13)
 assert.throws(()=>concept(project))
 delete project.lines.at(-1).amity
 assert.throws(()=>concept(project))
})

test('The per-line and total point limits still apply to Amity',()=>{
 const project=study()
 const line=project.lines.at(-1)
 line.points=Array(251).fill(line.points[0])
 assert.throws(()=>concept(project))
 project.lines=project.lines.slice(-3)
 project.active=2
 for(const arm of project.lines)arm.points=Array(maxHandles/3).fill(arm.points[0])
 assert.doesNotThrow(()=>concept(project))
 line.points.push(line.points[0])
 assert.throws(()=>concept(project))
})
