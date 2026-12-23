'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const load=()=>import('../scripts/worklist.mjs')

test('The records are true: parts exist, scenes are listed and claims load their parts',async()=>{
 const {audit,movingScenes}=await load()
 assert.deepEqual(audit({scenes:await movingScenes()}).problems,[])
})
test('A new skill version puts every place it applies to on the worklist',async()=>{
 const {audit,readSkills,due,render}=await load()
 const skills=readSkills().map(s=>s.name==='launch-lift'?{...s,version:s.version+1,change:'Trial rule'}:s)
 const result=audit({skills}),waiting=result.places.filter(p=>due(p,skills).some(s=>s.name==='launch-lift')).map(p=>p.id)
 assert.ok(waiting.includes('amity-claytons')&&waiting.includes('amity-reserve')&&waiting.includes('mallon-north'))
 assert.ok(!waiting.includes('mallon-south'),'one tunnel does not need the lift')
 const now=readSkills().find(s=>s.name==='launch-lift').version
 assert.match(render(result,[]),new RegExp('launch-lift '+now+' → '+(now+1)+': Trial rule'))
})
test('A place cannot claim a skill without loading the part, and a new 3D scene must be listed',async()=>{
 const {audit,readSkills}=await load()
 const system=JSON.parse(fs.readFileSync('system/places.json','utf8'))
 system.places.find(p=>p.id==='flinders-hq').skills['launch-lift']=readSkills().find(s=>s.name==='launch-lift').version
 const {problems}=audit({system,scenes:[...system.places.flatMap(p=>p.scenes),'brand-new-yard']})
 assert.ok(problems.some(p=>/Flinders HQ yard claims launch-lift but never loads Turning launch lift/.test(p)))
 assert.ok(problems.some(p=>/brand-new-yard/.test(p)))
})
test('Skills stay short enough for a small agent and mention 3D for yards',async()=>{
 const {readSkills,maxLines}=await load()
 for(const s of readSkills()){assert.ok(s.lines<=maxLines,s.name);assert.ok(s.description.length<=260,s.name)}
 assert.match(fs.readFileSync('.agents/skills/yards-3d/SKILL.md','utf8'),/The yard itself is a 3D scene/)
 assert.ok(fs.readFileSync('AGENTS.md','utf8').split('\n').length<=45)
})
