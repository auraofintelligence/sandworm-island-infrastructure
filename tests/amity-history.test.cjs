'use strict'
// Amity through time: the traced lines must give the counts on the page, guesses
// must say so, every year needs its original, and the 3D must follow the slider.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const root=path.join(__dirname,'../public'),read=f=>fs.readFileSync(path.join(root,f),'utf8')
const load=()=>import('../public/amity-history.js'),three=()=>require('../public/three.min.js')

test('The outlines give the hectares and lots on the page',async()=>{
 const {frame,years,fieldOf,counts,lots,rings,inside}=await load(),n=461,step=frame.size/(n-1),first=fieldOf(1886,n)
 assert.equal(lots.length,103)
 for(const y of years){
  const f=y===1886?first:fieldOf(y,n);let gone=0,grown=0
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=frame.west+i*step,z=frame.north+j*step,k=j*n+i;if(x<362&&z<796){if(first[k]>0&&f[k]<=0)gone++;if(first[k]<=0&&f[k]>0)grown++}}
  const ha=c=>c*step*step/1e4
  assert.ok(Math.abs(ha(gone)-counts[y].gone)<.35,y+' lost '+ha(gone).toFixed(1)+' against '+counts[y].gone)
  assert.ok(Math.abs(ha(grown)-counts[y].grown)<.35,y+' grew '+ha(grown).toFixed(1))
  // Share of each lot still on land, from a grid of points inside it.
  const list=rings(y);let all=0
  for(const [,,q] of lots){const p=[];for(let i=0;i<q.length;i+=2)p.push([q[i],q[i+1]]);const xs=p.map(v=>v[0]),zs=p.map(v=>v[1]);let land=0,total=0
   for(let a=.5;a<60;a++)for(let b=.5;b<60;b++){const x=Math.min(...xs)+(Math.max(...xs)-Math.min(...xs))*a/60,z=Math.min(...zs)+(Math.max(...zs)-Math.min(...zs))*b/60;if(inside([p],x,z)){total++;if(inside(list,x,z))land++}}
   if(land/total<.005)all++}
  assert.ok(Math.abs(all-counts[y].lots)<=1,y+' has '+all+' lots completely under water, not '+counts[y].lots)
 }
})
test('Newer lots come from the sheet that first draws them',async()=>{
 const {later,roads,isLand}=await load()
 assert.equal(later.length,224);assert.equal(later.filter(l=>l[0]===2).length,154)
 for(const [when,q] of later){assert.ok(when===2||when===3);assert.ok(q.length>=6&&q.length%2===0)
  let x=0,z=0;for(let i=0;i<q.length;i+=2){x+=q[i]/q.length;z+=q[i+1]/q.length}assert.ok(isLand(when===2?1953:1979,x,z),'a lot pegged out at sea at '+x+', '+z)}
 assert.ok(roads.every(r=>r.length>1))
})
test('The old point agrees with the surveyor’s own note of 350 yards',async()=>{
 const {pointBack}=await import('../public/history-panel.js')
 assert.ok(Math.abs(pointBack(1953)-pointBack(1886)-350*.9144)<12)
 assert.ok(pointBack(2026)>pointBack(1953))
})
test('Every year has its original, a source and an honest line about how good it is',async()=>{
 const {stops,steps,originals,sources}=await load(),credits=read('qsat-credits.txt')
 assert.deepEqual(stops.map(s=>s.year),[1886,1936,1953,1979,1994,2002,2008,2015,2019,2022,2026])
 steps.forEach((s,i)=>{assert.equal(s[2],i?steps[i-1][3]:0);assert.ok(s[1].length<150,s[0]+' caption is too long for a phone')});assert.equal(steps.at(-1)[3],1)
 for(const s of stops){
  const o=originals[s.sheet];assert.ok(o&&o.credit&&o.corners.length===4,s.year+' needs an original')
  const file=path.join(root,o.file);assert.ok(fs.existsSync(file),o.file);assert.ok(fs.statSync(file).size<9e5,o.file+' is too big')
  assert.ok(credits.includes(path.basename(o.file,'.webp').replace(/^photo-.*/,'photo-1994')),o.file+' needs its terms in the credits')
  assert.ok(s.line&&s.when)
 }
 // Part surveys say which part is a guess.
 for(const y of [1886,1936,1979])assert.match(stops.find(s=>s.year===y).line,/our guess/)
 const known=(y,x,z)=>stops.find(s=>s.year===y).known(x,z)
 assert.ok(!known(1936,-300,-150)&&known(1936,-1200,1200));assert.ok(!known(1979,-300,-150)&&known(1979,-930,800));assert.ok(!known(1886,-1300,1200)&&known(1886,-454,-300))
 for(const u of Object.values(sources))assert.match(u,/^https:\/\//)
})
test('Places nobody has pinned down say so',async()=>{
 const {places,stops}=await load(),view=read('history-view.js')
 for(const key of ['track','pilot','basin'])assert.equal(places.find(p=>p.key===key).about,true,key)
 assert.match(view,/about here/)
 for(const p of places)assert.ok(p.source&&p.from&&p.text.length<240)
 assert.match(read('history-panel.js'),/Quandamooka/)
 assert.equal(stops.filter(s=>s.mark).length,6)
})
test('The 3D follows the slider: land goes under, houses arrive, old jetties leave',async()=>{
 const {createHistory}=await import('../public/history-3d.js'),{stops,trees}=await load(),T=three()
 const w=createHistory(T,{detail:.5}),at=y=>w.set({t:stops.find(s=>s.year===y).at})
 at(1886);assert.ok(w.heightAt(-420,-200)>.5,'the old point is dry in 1886');assert.ok(w.heightAt(-1130,900)>.5)
 assert.ok(w.towns.every(m=>!m.visible));assert.equal(w.works.filter(g=>g.visible).length,0)
 at(1936);assert.ok(w.works.find(g=>g.name==='Jetty, 1936').visible)
 at(1953);assert.ok(w.heightAt(-420,-200)<0,'gone by 1953');assert.ok(!w.works.find(g=>g.name==='Jetty, 1936').visible)
 at(2026);assert.ok(w.towns.every(m=>m.visible));assert.ok(w.heightAt(-420,-200)<-.5);assert.ok(w.works.find(g=>g.name==='Today’s jetty').visible)
 // No tree stands in the sea, in any year.
 const m=new T.Matrix4(),p=new T.Vector3(),s=new T.Vector3(),q=new T.Quaternion(),bush=w.scene.getObjectByName('Bush')
 for(const y of [1953,1994,2026]){at(y);let wet=0;for(let i=0;i<w.plants.length;i++){bush.getMatrixAt(i,m);m.decompose(p,q,s);if(s.x>.1&&w.heightAt(w.plants[i].x,w.plants[i].z)<0)wet++}assert.equal(wet,0,y+' has trees in the water')}
 assert.ok(trees.length>7000)
 // The races ran on a salt flat, so the track is clear of trees.
 const {onTrack}=await import('../public/history-3d.js');assert.ok(w.plants.every(p=>onTrack(p.x,p.z)>1.2))
 let n=0;w.scene.traverse(o=>{if(o.isMesh)n++});assert.ok(n<60,'keep it to a few draws, not '+n)
 w.dispose()
})
test('Maps and 3D share one player, one slider and one camera',()=>{
 const view=read('history-view.js'),player=read('scene-player.js'),controls=read('scene-controls.js')
 assert.match(view,/import \{scenePlayer\} from '\.\/scene-player\.js'/);assert.match(view,/map:'Original map',land:'3D'/)
 assert.match(player,/data-stop/);assert.match(player,/pans:\(\)=>!!world\?\.flat/);assert.match(controls,/if\(sliding\|\|pans\(\)\)slide/)
 assert.match(read('tunnel-studio.html'),/data-phase-view="history"/)
 // Without WebGL the originals still open.
 assert.match(read('coast-panel.js'),/flatOriginals/)
})
test('Hectares come with something people can picture',async()=>{
 const {fields,historyNotes}=await import('../public/history-panel.js'),{stops}=await load(),link=()=>''
 // 116 by 68 metres with the in-goal areas, rounded to the nearest five fields.
 assert.deepEqual([24.7,32.2,37.9].map(fields),[30,40,50])
 assert.match(historyNotes(stops[0],{link}).size,/100 by 100 metres/);assert.doesNotMatch(historyNotes(stops[0],{link}).size,/fields/)
 assert.match(historyNotes(stops.at(-1),{link}).size,/about 50 fields of old Amity/)
})
