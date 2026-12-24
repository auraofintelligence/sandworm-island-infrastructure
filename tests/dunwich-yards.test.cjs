'use strict'
// The concrete plant and the bus depot as they are today: the ground must agree with
// a second survey, nothing may drive through a wall, and guesses must say so.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const root=path.join(__dirname,'../public'),read=f=>fs.readFileSync(path.join(root,f),'utf8'),T=require('../public/three.min.js')
const load=()=>import('../public/town-sites.js'),{contains,area}=require('../public/yard-plans.js'),{local}=require('../public/tunnel-plan.js')

test('The ground agrees with a second survey, 15 cm out on average',async()=>{
 const {ground}=await load(),{height,west,east,north,south}=ground('plant'),grid=JSON.parse(read('yard-terrain.json')).industry;let n=0,off=0
 grid.metres.forEach((row,i)=>row.forEach((m,j)=>{const [x,z]=local([grid.lon[j],grid.lat[i]]);if(x<west+4||x>east-4||z<north+4||z>south-4)return;n++;off+=Math.abs(height(x,z)-m);assert.ok(Math.abs(height(x,z)-m)<.8,'at '+x.toFixed()+', '+z.toFixed()+': '+height(x,z).toFixed(1)+' and '+m)}))
 assert.ok(n>=9,'only '+n+' points to compare');assert.ok(off/n<.2,(off/n).toFixed(2)+' m out on average')
 const b=ground('bus');assert.ok(b.height(812,-1830)>4&&b.height(812,-1830)<5)
})
test('Lots match the mapped parcels, and each building stands on its own lot',async()=>{
 const {sites}=await load(),parcels=new Map(JSON.parse(read('depot-parcels.json')).features.map(f=>[f.properties.lotplan,f]))
 for(const [key,plan] of [['plant','137SL11490'],['bus','99SP128334']]){
  const f=parcels.get(plan),ring=f.geometry.coordinates[0].slice(0,-1).map(local),mine=sites[key].lots[0].ring
  assert.equal(mine.length,ring.length);mine.forEach((p,i)=>assert.ok(Math.hypot(p[0]-ring[i][0],p[1]-ring[i][1])<.12,key+' corner '+i));assert.equal(sites[key].lotArea,f.properties.areaM2)
  for(const b of sites[key].sheds){const mid=[0,1].map(d=>b.roof.reduce((s,p)=>s+p[d],0)/4);assert.equal(contains(mine,mid),!b.next,(b.name||'a shed')+' is on the wrong lot');assert.ok(area(b.roof)>5&&area(b.roof)<260)}
 }
})
test('Open ground adds up, and says whether the launch lift would fit',async()=>{
 const {openGround,sites}=await load(),{townNotes,liftAcross}=await import('../public/town-panel.js')
 const {liftSize}=await import('../public/launch-lift.js')
 assert.ok(Math.abs(liftAcross-2*liftSize(4.5).collar)<.05,'the lift is '+(2*liftSize(4.5).collar).toFixed(2)+' m across')
 for(const key of ['plant','bus']){const g=openGround(key);assert.ok(Math.abs(g.open+g.bush+g.built-g.lot)<1);assert.ok(Math.abs(g.lot-sites[key].lotArea)<20)}
 assert.ok(openGround('plant').circle.across<liftAcross&&openGround('bus').circle.across>liftAcross)
 assert.match(townNotes('plant'),/would not fit without moving something/);assert.match(townNotes('bus'),/only if the buses moved/)
 for(const key of ['plant','bus']){const n=townNotes(key);assert.match(n,/our guess/);assert.match(n,/would need the owner and the operator to agree/);assert.match(n,/2022 aerial photo/);assert.match(n,/CC BY-NC/)}
})
const box=(x,z,a,l,w)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[x+Math.cos(a)*i*l/2-Math.sin(a)*j*w/2,z+Math.sin(a)*i*l/2+Math.cos(a)*j*w/2])
const overlap=(a,b)=>{for(const [p,q] of [[a,b],[b,a]])for(let i=0;i<p.length;i++){const e=p[(i+1)%p.length],n=[e[1]-p[i][1],p[i][0]-e[0]],s=l=>{const d=l.map(v=>v[0]*n[0]+v[1]*n[1]);return [Math.min(...d),Math.max(...d)]},[a0,a1]=s(p),[b0,b1]=s(q);if(a1<=b0||b1<=a0)return false}return true}
test('Nothing drives through a building, a wall or another vehicle',async()=>{
 const {sites}=await load(),{createTown}=await import('../public/town-3d.js')
 for(const key of ['plant','bus']){
  const w=createTown(T,key,{detail:.5}),[ox,oz]=sites[key].centre,solid=[...sites[key].sheds.map(b=>[b.name||'a shed',b.roof]),...(sites[key].walls||[]).map(([a,b])=>['a bay wall',box((a[0]+b[0])/2,(a[1]+b[1])/2,Math.atan2(b[1]-a[1],b[0]-a[0]),Math.hypot(b[0]-a[0],b[1]-a[1]),.3)]),...(sites[key].old||[]).map(([x,z,a,l])=>['an old bus body',box(x,z,a,l,2.5)]),...sites[key].poles.map(([x,z])=>['a pole',box(x,z,0,.4,.4)]),
   ...['fence','fence2','back'].flatMap(f=>(sites[key][f]||[]).slice(1).map((b,i)=>{const a=sites[key][f][i];return ['the '+(f==='back'?'back ':'')+'fence',box((a[0]+b[0])/2,(a[1]+b[1])/2,Math.atan2(b[1]-a[1],b[0]-a[0]),Math.hypot(b[0]-a[0],b[1]-a[1]),.1)]}))]
  const fleet=[];w.scene.traverse(o=>{if(o.name==='Bus')fleet.push([o,2.5]);if(o.name==='Concrete truck'||o.name==='Wheel loader')fleet.push([o,2.5])})
  assert.ok(fleet.length>=5)
  const long=o=>o.name==='Bus'?sites.bus.buses[fleet.filter(f=>f[0].name==='Bus').findIndex(f=>f[0]===o)][3]:o.name==='Concrete truck'?8.4:6.4
  for(let t=0;t<=1;t+=.004){
   w.set({t,clock:t*60})
   const seen=fleet.filter(([o])=>o.visible).map(([o,wide])=>({name:o.name,ring:box(o.position.x+ox,o.position.z+oz,-o.rotation.y,long(o)-.4,wide-.2)}))
   for(const v of seen)for(const [name,ring] of solid)assert.ok(!overlap(v.ring,ring),v.name+' hits '+name+' at '+t.toFixed(3)+' near '+v.ring[0].map(n=>n.toFixed(1)))
   for(let i=0;i<seen.length;i++)for(let j=0;j<i;j++)assert.ok(!overlap(seen[i].ring,seen[j].ring),seen[i].name+' hits '+seen[j].name+' at '+t.toFixed(3)+' near '+seen[i].ring[0].map(n=>n.toFixed(1)))
  }
 }
})
test('Buses keep left on East Coast Road, both ways',async()=>{
 const {sites}=await load(),{createTown}=await import('../public/town-3d.js'),w=createTown(T,'bus',{detail:.5}),[ox,oz]=sites.bus.centre,road=sites.bus.road,fleet=[];w.scene.traverse(o=>{if(o.name==='Bus')fleet.push(o)})
 let out=0,back=0
 for(let t=.12;t<1;t+=.003){w.set({t});for(const b of fleet){
  const x=b.position.x+ox,z=b.position.z+oz;if(!b.visible||z<-1840||z>-1790||x>775)continue
  let best=[9e9];for(let i=1;i<road.length;i++){const [a,c]=[road[i-1],road[i]],dx=c[0]-a[0],dz=c[1]-a[1],l=Math.hypot(dx,dz),u=((x-a[0])*dx+(z-a[1])*dz)/l/l;if(u<0||u>1)continue;const side=((x-a[0])*dz-(z-a[1])*dx)/l;if(Math.abs(side)<Math.abs(best[0]))best=[side,dx/l,dz/l]}
  // `road` runs north-east. Points east of it count below zero, and left is the west side.
  const [side,dx,dz]=best,forward=Math.cos(-b.rotation.y)*dx+Math.sin(-b.rotation.y)*dz>0;assert.ok(forward?side>.8:side<-.8,'wrong side of the road at '+t.toFixed(3)+': '+side.toFixed(1));forward?back++:out++}}
 assert.ok(out>10&&back>10,out+' out, '+back+' back')
})
test('The sun stands where it stood in the photo',async()=>{
 const {sites}=await load(),{createTown}=await import('../public/town-3d.js')
 for(const key of ['plant','bus']){const {from}=createTown(T,key,{detail:.5}).sun,{bearing,slope}=sites[key].sun;assert.ok(Math.abs(Math.atan2(from[0],-from[2])*180/Math.PI-bearing)<.1);assert.ok(Math.abs(from[1]/Math.hypot(from[0],from[2])-slope)<.01)}
 assert.match(read('scene-player.js'),/from=world\?\.sun\?\.from/)
})
test('Both yards open in 3D first, with the flat plans one tab away',()=>{
 const html=read('tunnel-studio.html'),js=read('island-yards.js')
 assert.match(html,/data-layer="today"[^>]*>3D today</);assert.match(js,/if\(real\[key\]\)mode=layer\|\|'today'/);assert.match(js,/addEventListener\('close',closeToday\)/)
 const {scenes}=require('../public/journey-catalogue.js');for(const id of ['plant-today','bus-today'])assert.ok(scenes.some(s=>s.id===id))
 const credits=read('qsat-credits.txt');assert.match(credits,/images\/town\/plant-2022\.webp/)
})
