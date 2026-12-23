const {test}=require('node:test')
const assert=require('node:assert/strict')
const T=require('../public/three.min.js')
const {amityStudy,moveAmityPoint}=require('../public/amity-network.js')
const {layouts}=require('../public/amity-layout.js')
const {straddieStart}=require('../public/straddie-start.js')
const {trace,local,nearest}=require('../public/tunnel-plan.js')
const {network}=require('../public/island-dispatch.js')

// Coordinates from the shared V11 sketch, independently of Studio's presets.
const sketch={
 reef:[[153.4376077329323,-27.400825092143506]],
 point:[[153.45575121806473,-27.393505784791046],[153.45338133559287,-27.38952043449749]],
 toompany:[[153.44097190532776,-27.39275155826722]],
 sports:[[153.4388745967123,-27.404551347341645]]
}
// Without the Flinders junction the drive goes straight to the station.
const direct={...sketch,point:sketch.point.slice(1)}
const pin=p=>[p.lon,p.lat]
const near=(a,b)=>assert.ok(Math.abs(a-b)<.001,`Expected ${a} within a millimetre of ${b}`)
const loopOf=lines=>lines.find(l=>l.name==='Flinders loop')
const armOf=(lines,id)=>lines.find(l=>l.amity===id)
const gap=(route,p)=>nearest(route.path,(x,z)=>[x,z],...local(pin(p))).distance

for(const yard of ['claytons','reserve']){
 test(yard+' keeps the drawn destinations and drives straight to each one',()=>{
  const {project,routes,metres}=amityStudy(T,yard)
  assert.deepEqual(routes.map(r=>r.amity),Object.keys(sketch))
  assert.equal(project.lines[project.active].amity,'point')
  assert.equal(project.dig.all,false)
  for(const route of routes){
   const line=armOf(project.lines,route.amity)
   assert.equal(line.loop,false)
   assert.deepEqual(line.points.map(pin),[layouts[yard].centre,...direct[line.amity]])
   assert.ok(line.points.every(p=>p.depth===14))
   near(route.length,trace(T,line).length)
  }
  assert.deepEqual(routes.map(r=>Math.round(r.length)),yard==='claytons'?[743,1719,1194,606]:[414,2149,1288,52])
  near(metres,routes.reduce((n,r)=>n+r.length,0))
  const baseline=straddieStart()
  assert.equal(baseline.lines.length,9)
  const sports=armOf(project.lines,'sports').points.at(-1)
  assert.equal(sports.name,'Sandy Sports Amity')
  loopOf(baseline.lines).points.push(sports)
  assert.deepEqual(project.lines.filter(l=>!l.amity),baseline.lines)
  assert.ok(!loopOf(straddieStart().lines).points.some(p=>p.name===sports.name))
 })
 test(yard+' transfer follows the nearest curve and counts only the connecting passage once',()=>{
  const separate=amityStudy(T,yard)
  for(const tie of ['bend','campground']){
   const {routes,project,metres,loop}=amityStudy(T,yard,tie)
   const link=armOf(routes,'transfer')
   const [material,flinders]=link.points
   const branch=armOf(routes,tie==='bend'?'point':'reef')
   assert.deepEqual(loopOf(project.lines),loopOf(separate.project.lines))
   near(gap(loop,flinders),0)
   near(gap(branch,material),0)
   if(tie==='bend'){
    assert.deepEqual(pin(material),sketch.point[0])
    near(link.length,gap(loop,material))
   }else{
    assert.equal(flinders.name,'Amity Point · Campground')
    assert.deepEqual(pin(flinders),[153.43840613715554,-27.40125195314776])
    near(link.length,gap(branch,flinders))
   }
   assert.ok(link.length>0)
   const detour=tie==='bend'?branch.length-armOf(separate.routes,'point').length:0
   assert.ok(tie!=='bend'||detour>0)
   near(metres,separate.metres+detour+link.length)
  }
 })
}

function dispatchLine(line){
 const route=trace(T,line)
 return {...route,amity:line.amity,points:route.anchors.map((a,i)=>({...a,name:line.points[i].name}))}
}
test('Material arms cannot create passenger stops, shortcuts or beach access',()=>{
 const {lines}=amityStudy(T,'reserve','campground').project
 const traces=lines.map(dispatchLine)
 const passenger=network(traces.filter(t=>!t.amity))
 const freight=traces.filter(t=>t.amity)
 // Even a material terminal directly on a beach reference must be ignored.
 const {x,z}=passenger.access[0].refs[0]
 Object.assign(freight[0].points.at(-1),{x,z})
 const combined=network(traces)
 assert.equal(combined.markers,passenger.markers)
 assert.equal(combined.blocks.length,passenger.blocks.length)
 assert.ok(combined.blocks.every(b=>!b.line.amity))
 assert.deepEqual(combined.access,passenger.access)
 assert.deepEqual(combined.stops.map(s=>[s.name,s.distance]),passenger.stops.map(s=>[s.name,s.distance]))
 assert.equal(combined.stops.filter(s=>s.name==='Sandy Sports Amity').length,1)
 assert.equal(network(freight).markers,0)
})

test('Dragging a yard or the sports stop keeps only attached copies together',()=>{
 const {lines}=amityStudy(T).project
 const reef=armOf(lines,'reef'),point=armOf(lines,'point'),sports=armOf(lines,'sports')
 const loop=loopOf(lines),stop=loop.points.at(-1),end=sports.points.at(-1)
 reef.points[0].lon+=.001
 const detached=pin(reef.points[0])
 moveAmityPoint(lines,point,point.points[0],{lon:153.4448,lat:-27.403})
 for(const arm of [point,sports,armOf(lines,'toompany')])assert.deepEqual(pin(arm.points[0]),[153.4448,-27.403])
 assert.deepEqual(pin(reef.points[0]),detached)
 moveAmityPoint(lines,sports,end,{lon:153.439})
 assert.equal(stop.lon,153.439)
 moveAmityPoint(lines,loop,stop,{lat:-27.405})
 assert.equal(end.lat,-27.405)
 end.lon+=.001
 moveAmityPoint(lines,loop,stop,{lat:-27.404})
 assert.equal(end.lat,-27.405)
 moveAmityPoint(lines,reef,reef.points.at(-1),{lon:153.438})
 assert.equal(reef.points.at(-1).lon,153.438)
 assert.deepEqual(pin(reef.points[0]),detached)
})

for(const tie of ['bend','campground']){
 test(tie+' drag keeps the passage on both curves in material-to-Flinders order',()=>{
  const {lines}=amityStudy(T,'claytons',tie).project
  const loop=loopOf(lines),reef=armOf(lines,'reef'),point=armOf(lines,'point')
  const link=armOf(lines,'transfer'),east=tie==='bend'
  const source=east?point:loop,target=east?loop:reef
  const anchor=east?point.points[1]:loop.points.find(p=>p.name==='Amity Point · Campground')
  const attached=link.points[east?0:1],projected=link.points[east?1:0]
  const before=pin(projected)
  projected.levelSet=true
  projected.depth=27
  moveAmityPoint(lines,source,anchor,{lon:anchor.lon+.0004},T)
  assert.deepEqual(pin(attached),pin(anchor))
  assert.notDeepEqual(pin(projected),before)
  near(gap(trace(T,target),projected),0)
  assert.equal(projected.depth,27)
  const midway=pin(projected)
  // Move Brig & Gore on Flinders, or the shared yard via another arm.
  const driver=east?loop:point
  const control=east?loop.points.find(p=>p.name==='Brig & Gore'):point.points[0]
  moveAmityPoint(lines,driver,control,{lat:control.lat+.0004},T)
  assert.notDeepEqual(pin(projected),midway)
  near(gap(trace(T,target),projected),0)
  assert.deepEqual(pin(attached),pin(anchor))

  moveAmityPoint(lines,link,projected,{lat:projected.lat-.001},T)
  const manual=pin(projected)
  moveAmityPoint(lines,source,anchor,{lon:anchor.lon+.0002},T)
  assert.deepEqual(pin(projected),manual)
  assert.deepEqual(pin(attached),pin(anchor))
  moveAmityPoint(lines,link,attached,{lon:attached.lon+.0008},T)
  const edited=structuredClone(link.points)
  moveAmityPoint(lines,source,anchor,{lat:anchor.lat+.0002},T)
  assert.deepEqual(link.points,edited)
 })
}

test('Moving remaining yard pins after point and arm deletions does not recreate lost links',()=>{
 const {lines}=amityStudy(T,'reserve','campground').project
 const sports=armOf(lines,'sports'),reef=armOf(lines,'reef'),link=armOf(lines,'transfer')
 const stop=loopOf(lines).points.at(-1),original=pin(stop)
 sports.points.pop()
 reef.points.length=0
 moveAmityPoint(lines,sports,sports.points[0],{lon:153.4398},T)
 assert.equal(armOf(lines,'point').points[0].lon,153.4398)
 assert.deepEqual(pin(stop),original)
 lines.splice(lines.indexOf(reef),1)
 const campground=loopOf(lines).points[0]
 moveAmityPoint(lines,loopOf(lines),campground,{lat:-27.4013},T)
 assert.deepEqual(pin(link.points.at(-1)),pin(campground))
 link.points.pop()
 const remaining=structuredClone(link.points)
 moveAmityPoint(lines,loopOf(lines),campground,{lat:-27.4012},T)
 assert.deepEqual(link.points,remaining)
})
