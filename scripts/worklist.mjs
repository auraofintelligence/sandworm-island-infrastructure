// node scripts/worklist.mjs          update WORKLIST.md
// node scripts/worklist.mjs --check  fail if it is out of date or untrue
// Skills hold the current rules. system/places.json records which version each
// place has caught up with. Anything behind goes on the worklist.
import {existsSync,readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {dirname,join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'

export const home=resolve(dirname(fileURLToPath(import.meta.url)),'..')
const read=(root,file)=>readFileSync(join(root,file),'utf8').replaceAll('\r\n','\n')
export const maxLines=50

export function readSkills(root=home){
 const base='.agents/skills'
 return readdirSync(join(root,base)).sort().map(dir=>{
  const file=base+'/'+dir+'/SKILL.md',text=read(root,file),head=text.match(/^---\n([\s\S]*?)\n---/)?.[1]??''
  const get=key=>head.match(new RegExp('^'+key+': *(.*)$','m'))?.[1].trim()??''
  const list=key=>get(key).split(',').map(s=>s.trim()).filter(Boolean)
  const version=Number(get('version')),change=text.match(new RegExp('^- '+version+': (.*)$','m'))?.[1]??''
  return {name:get('name'),dir,file,version,applies:list('applies'),proof:list('proof'),minLines:Number(get('min-lines'))||0,description:get('description'),change,lines:text.trim().split('\n').length}
 })
}
const imports=/(?:import|export)\s*(?:[\w*{}\s,$]+?\s*from\s*)?['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g
export function reach(root,files){
 const seen=new Set(),queue=[...files]
 while(queue.length){
  const file=queue.pop()
  if(seen.has(file)||!existsSync(join(root,file)))continue
  seen.add(file)
  for(const [,a,b] of read(root,file).matchAll(imports)){
   const url=(a??b).split(/[?#]/)[0]
   if(url.startsWith('.'))queue.push(join(dirname(file),url).replaceAll('\\','/'))
  }
 }
 return seen
}
export function due(place,skills){
 return skills.filter(s=>s.applies.some(k=>place.kind.includes(k))&&(place.lines??1)>=s.minLines&&(place.skills[s.name]??0)<s.version)
}
export function audit({root=home,skills=readSkills(root),parts=JSON.parse(read(root,'system/parts.json')),system=JSON.parse(read(root,'system/places.json')),scenes=[]}={}){
 const problems=[],old=[],names=new Map(skills.map(s=>[s.name,s])),byPart=new Map(parts.map(p=>[p.id,p]))
 const say=text=>problems.push(text)
 for(const s of skills){
  if(s.name!==s.dir)say(s.file+' is named '+s.name)
  if(!Number.isInteger(s.version)||s.version<1)say(s.name+' needs a whole version number')
  if(!s.change)say(s.name+' has no Changes line for version '+s.version)
  if(s.lines>maxLines)say(s.name+' is '+s.lines+' lines. Keep skills under '+maxLines+'.')
  for(const id of s.proof)if(!byPart.has(id))say(s.name+' asks for an unknown part, '+id)
 }
 for(const p of parts){
  if(!existsSync(join(root,p.file))){say(p.name+' is missing: '+p.file);continue}
  const text=read(root,p.file)
  for(const make of p.make.split(',').map(x=>x.trim()).filter(Boolean))if(!new RegExp('export (?:async )?(?:function|const|let|class) '+make+'\\b').test(text))say(p.file+' no longer exports '+make)
  if(!names.has(p.skill))say(p.name+' points to an unknown skill, '+p.skill)
 }
 const listed=new Set(),ids=new Set()
 for(const place of system.places){
  if(ids.has(place.id))say(place.id+' is listed twice');ids.add(place.id)
  for(const id of place.scenes){if(listed.has(id))say('Scene '+id+' is listed twice');listed.add(id)}
  for(const file of place.files)if(!existsSync(join(root,file)))say(place.name+' points to a missing file, '+file)
  const used=reach(root,place.files)
  for(const [name,version] of Object.entries(place.skills)){
   const s=names.get(name)
   if(!s){say(place.name+' claims an unknown skill, '+name);continue}
   if(version>s.version)say(place.name+' claims '+name+' '+version+' but it is only at '+s.version)
   // A number alone proves nothing. The place must load the parts.
   for(const id of s.proof)if(byPart.has(id)&&!used.has(byPart.get(id).file)&&place.skills[name]===s.version)say(place.name+' claims '+name+' but never loads '+byPart.get(id).name+' ('+byPart.get(id).file+')')
  }
 }
 for(const s of scenes)if(!listed.has(s))say('Scene '+s+' is not in system/places.json. Add it to a place.')
 for(const id of listed)if(scenes.length&&!scenes.includes(id))say('system/places.json lists a scene that no longer exists, '+id)
 for(const r of system.retired)for(const file of readdirSync(join(root,'public')).filter(f=>f.endsWith('.js')&&f!=='three.min.js')){
  const path='public/'+file
  if(!r.allowed.includes(path)&&new RegExp('\\b'+r.use+'\\b').test(read(root,path)))old.push({file:path,...r})
 }
 return {problems,old,skills,parts,places:system.places}
}
export function tagged(root=home){
 const tags=new Map()
 for(const f of readdirSync(join(root,'public')).filter(f=>/\.(?:js|html)$/.test(f)&&f!=='three.min.js'))for(const [,file,tag] of read(root,'public/'+f).matchAll(/['"](?:\.\/)?([\w-]+\.(?:js|css))(?:\?v=([\w.-]+))?['"]/g))(tags.get(file)??tags.set(file,new Set()).get(file)).add(tag??'')
 return [...tags].filter(([,t])=>t.size>1).map(([f])=>f).sort()
}
export function render({skills,parts,old,places},mixed){
 const out=['# Worklist','','Made by `node scripts/worklist.mjs`. Do not edit by hand.','Pick one line, do one place, then follow [add-or-change-a-part](.agents/skills/add-or-change-a-part/SKILL.md).','']
 const kinds=[['yard','Yards'],['station','Stations'],['map','Maps'],['animation','Animations and 3D scenes']]
 const done=new Set(),current=[]
 for(const [kind,title] of kinds){
  const rows=[]
  for(const p of places){
   if(done.has(p.id)||!p.kind.includes(kind))continue
   done.add(p.id)
   const need=due(p,skills)
   if(!need.length&&!p.todo?.length){current.push(p.name);continue}
   rows.push('- [ ] **'+p.name+'**',...(p.todo??[]).map(t=>'  - '+t),...need.map(s=>'  - '+s.name+' '+(p.skills[s.name]??0)+' → '+s.version+': '+s.change))
  }
  if(rows.length)out.push('## '+title,'',...rows,'')
 }
 out.push('## Old parts still in use','')
 if(old.length)out.push(...old.map(o=>'- [ ] `'+o.file+'` uses `'+o.use+'`. Use `'+o.instead+'`. '+o.why+'.'))
 if(mixed.length)out.push('- [ ] '+mixed.length+' files load under more than one `?v=` tag, so phones fetch them twice. Remove the tags: '+mixed.map(f=>'`'+f+'`').join(', ')+'.')
 if(!old.length&&!mixed.length)out.push('None.')
 out.push('','## Up to date','',...current.map(n=>'- '+n),'','## Skills','','| Skill | Version | Use it when |','| --- | --- | --- |',...skills.map(s=>'| ['+s.name+']('+s.file+') | '+s.version+' | '+s.description+' |'),'','## Parts','','| Part | File | Make it with |','| --- | --- | --- |',...parts.map(p=>'| '+p.name+' | `'+p.file+'` | '+(p.make?'`'+p.make+'`':'–')+' |'),'')
 return out.join('\n')
}
export async function movingScenes(root=home){
 const {scenes,sceneTypes}=await import(new URL('file://'+join(root,'public/journey-catalogue.js')))
 return scenes.filter(s=>sceneTypes(s).some(k=>k==='3D'||k==='Animation')).map(s=>s.id)
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const result=audit({scenes:await movingScenes()}),text=render(result,tagged()),file=join(home,'WORKLIST.md'),check=process.argv.includes('--check')
 const stale=!existsSync(file)||readFileSync(file,'utf8').replaceAll('\r\n','\n')!==text
 if(check&&stale)result.problems.push('WORKLIST.md is out of date. Run node scripts/worklist.mjs')
 if(!check)writeFileSync(file,text)
 for(const p of result.problems)console.error('✗ '+p)
 const open=result.places.filter(p=>due(p,result.skills).length||p.todo?.length).length
 console.log(open+' of '+result.places.length+' places have work waiting. '+(result.problems.length?result.problems.length+' problems.':'Records are true.'))
 process.exitCode=result.problems.length?1:0
}
