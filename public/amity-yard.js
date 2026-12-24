import {layouts,reservePlan} from './amity-layout.js'
import {parcels} from './amity-map.js'
import {local} from './tunnel-plan.js'
import {area,contains} from './yard-plans.js'
import {distance,relative,heading,offset,rectangle,circle,gap,fits,roadGap,pathLength} from './yard-geometry.js'
import {surroundings} from './amity-surroundings.js'
import {groundStats,groundAt,reliefSource,reliefOrigins} from './amity-relief.js'

export const firstDrives=['point','toompany','reef']
// Trial dimensions, metres. A turning envelope reserves space for testing a
// vehicle. Its radius does not certify that any particular truck can turn.
// Amity uses the same 4.5 m machine as the rest of the island. It cuts 4.5 m and
// leaves a wall 4.34 m across the outside. The launch deck turns on a lift. Size
// it from the machine it carries: the working TBM is 13.12 wall radii long, so it
// needs a 30 m bed centred on the lift. Wash plants keep the Mallon footprint,
// 22 x 14 m.
export {cut,bore} from './amity-size.js'
const sites={
 claytons:{lot:'23SL3665',pit:30,width:8,wash:[22,14],creek:75,belt:6,turn:[58,-18],radius:10,gate:[14.2,-46.5],via:[],
  rack:[58,2],rackSize:[12,10],bays:2,lines:1,banks:1},
 reserve:{lot:'2SP251715',pit:30,width:8,wash:[22,29],creek:100,belt:9,turn:[52,-11.5],radius:10,gate:[122,1],via:[],
  rack:[30,-23],rackSize:[12,10],bays:4,lines:2,banks:1}
}
export function assessSite(yard){
 const spec=sites[yard],centre=layouts[yard].centre,origin=local(centre)
 const lot=parcels.filter(([id])=>id===spec.lot)
  .map(([,pts])=>pts.map(p=>relative(local(p),origin)))
  .find(ring=>contains(ring,[0,0]))
 const context=surroundings(yard,centre)
 const marked=yard==='reserve'?reservePlan.area.map(p=>relative(local(p),origin)):null
 return {yard,spec,origin,lot,area:marked,...context,lotArea:lot?area(lot):0,reliefSource,
  lotStats:lot?groundStats(yard,lot):null}
}
// Wall segments are cast, stacked and moved on site, the way Mallon does it.
// The casting block is 21 m deep. One mould bank is 21 m wide, two are 35 m.
// A trolley lane leads to the segment yard, where the lift's crane can reach.
export const casting={buffer:[23,12],lane:[4.2,9],depth:21,width:{1:21,2:35}}
function proposal(site,axis,side,reach,flip=1){
 const {spec,access}=site
 const {pit,width,wash,rack,rackSize,turn,radius,gate,via,lines,bays,banks}=spec
 const {origin,angle}=axis
 const at=(along,across=0)=>offset(origin,angle,along,across)
 const block=(id,along,across,len,wide)=>rectangle(id,at(along,across),angle,len,wide)
 const [washLength,washWidth]=wash
 const sweep=Math.ceil(Math.hypot(pit/2,width/2)+1)
 const centre=-sweep-reach-washLength/2
 const parts={
  pit:block('pit',0,0,pit,width),
  table:{id:'table',centre:origin,radius:sweep,ring:circle(origin,sweep,64)},
  belt:block('belt',-sweep-reach/2,0,reach,2),
  wash:block('wash',centre,0,washLength,washWidth),
  bins:block('bins',centre,side*(washWidth/2+7),bays*5,10),
  water:block('water',centre,-side*(washWidth/2+6),14,8),
  assembly:block('assembly',0,side*(sweep+8),...casting.buffer),
  lane:block('lane',0,side*(sweep+18.5),...casting.lane),
  cast:block('cast',banks===2?0:flip*7,side*(sweep+33.5),casting.width[banks],casting.depth),
  rack:rectangle('rack',rack,0,...rackSize),
  turn:{id:'turn',centre:turn,radius,ring:circle(turn,radius+3)}
 }
 const arrival=[access.point,...via,gate]
 const lane=[...arrival,turn]
 const road=lane.slice(0,-1).flatMap((p,i)=>{
  const q=lane[i+1],a=Math.atan2(q[1]-p[1],q[0]-p[0]),length=distance(p,q)
  return [rectangle('drive',offset(p,a,length/2),a,length,6),{id:'joint',ring:circle(q,3,16)}]
 })
 const paths={
  returns:[at(pit/2),at(-pit/2)],lift:[at(-pit/2),at(-sweep)],belt:[at(-sweep),at(-sweep-reach)],
  sorted:[at(centre,side*washWidth/2),at(centre,side*(washWidth/2+2))],
  water:[at(centre,-side*(washWidth/2+2)),at(centre,-side*washWidth/2)]
 }
 const links=['sorted','water'].map(k=>{
  const [a,b]=paths[k]
  return rectangle(k,offset(a,Math.atan2(b[1]-a[1],b[0]-a[0]),1),angle+Math.PI/2,2,1.2)
 })
 return {axis,parts,links,paths,lines,bays,banks,lane,road,side,flip}
}

// This audit is also used by mutation tests. Reconstruct the heading from the
// live trace and verify the actual drawn footprints, independent of the score.
export function auditLayout(site,route,plan){
 const point=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)
 if(!point(site?.origin)||!site.access?.note||!point(site.access.point)||!site.evidence?.water||
   !site.evidence?.land||!site.evidence?.url||!completeGround(site.lotStats)||!plan?.axis||!point(plan.axis.origin)||
   ![site.roads,site.water,site.sensitive].every(list=>list?.length&&list.every(f=>f.path?.length&&f.path.every(point)))||
   !plan.lane?.every(point)||plan.lane.length<3||plan.road?.length!==2*(plan.lane.length-1)||plan.links?.length!==2||
   !['returns','lift','belt','sorted','water'].every(k=>plan.paths?.[k]?.length===2&&plan.paths[k].every(point))||
   !['pit','table','belt','wash','bins','assembly','lane','cast','water','rack','turn'].every(k=>point(plan.parts?.[k]?.centre))||
   ![...Object.values(plan.parts),...plan.road,...plan.links].every(p=>p?.ring?.length>=3&&p.ring.every(point)))return ['missing-geometry']
 const {lot,spec,roads,water,sensitive,access}=site
 const {parts,paths,lane,road,links}=plan
 const issues=[]
 const check=(ok,id)=>{if(!ok&&!issues.includes(id))issues.push(id)}
 const axis=heading(route,site.origin)
 const near=(a,b)=>distance(a,b)<.01
 check(firstDrives.includes(route?.amity)&&!!axis,'first-drive')
 if(!axis||!lot||!Object.keys(paths).length)return ['missing-geometry']
 const front=box=>offset(box.centre,box.angle,box.length/2)
 const back=box=>offset(box.centre,box.angle,-box.length/2)
 const {pit,table,belt,wash,bins,assembly,turn,rack}=parts
 check(near(plan.axis.origin,axis.origin)&&plan.axis.angle===axis.angle&&plan.axis.bearing===axis.bearing&&plan.axis.level===axis.level,'axis')
 const canonical=proposal(site,axis,plan.side,belt.length,plan.flip)
 const sameOutline=(a,b)=>a.ring.length===b.ring.length&&b.ring.every((p,i)=>near(a.ring[i],p))
 for(const [i,r] of [...road,...links].entries()){
  const expected=[...canonical.road,...canonical.links][i]
  check(expected&&r.width===expected.width&&r.length===expected.length&&sameOutline(r,expected),'corridor')
 }
 check(near(table.centre,axis.origin)&&table.radius>=Math.hypot(spec.pit/2,spec.width/2)+1&&
  pit.ring.every(p=>distance(p,axis.origin)<table.radius)&&fits(table.ring,pit.ring,.5),'sweep')
 for(const box of Object.values(parts)){
  const outline=box.radius?circle(box.centre,box.radius+(box===turn?3:0),box===turn?32:64):
   rectangle(box.id,box.centre,box.angle,box.length,box.width).ring
  check(outline.length===box.ring.length&&outline.every((p,i)=>near(p,box.ring[i])),'outline')
 }
 check(near(pit.centre,axis.origin)&&near(front(pit),offset(axis.origin,axis.angle,spec.pit/2))&&near(back(pit),offset(axis.origin,axis.angle,-spec.pit/2)),'entrance')
 check(near(paths.returns[0],front(pit))&&near(paths.returns[1],back(pit)),'lift')
 check(near(paths.lift[0],back(pit))&&near(paths.lift[1],offset(axis.origin,axis.angle,-table.radius))&&
  near(paths.belt[0],paths.lift[1])&&near(paths.belt[0],front(belt))&&near(paths.belt[1],back(belt))&&
  near(paths.belt[1],front(wash))&&near(back(belt),offset(front(belt),axis.angle,-belt.length)),'conveyor')
 for(const key of ['sorted','water']){
  const [a,b]=paths[key],box=key==='sorted'?bins:parts.water
  check(near(key==='sorted'?a:b,offset(wash.centre,axis.angle,0,plan.side*(key==='sorted'?1:-1)*spec.wash[1]/2))&&
   roadGap(key==='sorted'?b:a,[...box.ring,box.ring[0]])<.01&&Math.abs(distance(a,b)-2)<.01&&
   links.some(l=>l.id===key&&near(l.centre,[(a[0]+b[0])/2,(a[1]+b[1])/2])),'flow-'+key)
 }
 check(near(lane[0],access.point)&&roads.some(r=>r.name===access.road&&roadGap(lane[0],r.path)<.1)&&
   near(lane.at(-1),turn.centre)&&lane.every(p=>p.every(Number.isFinite)),'access')
 check(near(lane.at(-2),spec.gate)&&fits(lot,lane.slice(1),3,false)&&
  lane.length===spec.via.length+3&&spec.via.every((p,i)=>near(p,lane[i+1])),'gate')
 check(turn.radius>=spec.radius&&gap(turn.ring,rack.ring)<6,'loading')
 check(gap(table.ring,assembly.ring)<=3&&gap(assembly.ring,parts.lane.ring)<.01&&gap(parts.lane.ring,parts.cast.ring)<.01,'assembly')
 for(let i=1;i<lane.length;i++){
  check(near(back(road[2*i-2]),lane[i-1])&&near(front(road[2*i-2]),lane[i])&&near(road[2*i-1].ring[0],circle(lane[i],3,16)[0]),'road-shape')
 }
 const pads=Object.values(parts)
 for(const [i,pad] of pads.entries()){
  check(fits(lot,pad.ring,1),'parcel')
  for(const other of pads.slice(i+1)){
   if(pad===belt&&other===wash||pad===pit&&other===table||pad===table&&other===belt||pad===assembly&&other===parts.lane||pad===parts.lane&&other===parts.cast)continue
   check(gap(pad.ring,other.ring)>.5,'equipment')
  }
  if(pad!==turn)check(road.every(r=>gap(pad.ring,r.ring)>.5),'truck-clearance')
 }
 for(const link of links){
  check(fits(lot,link.ring,1),'parcel')
  check(pads.filter(p=>p!==wash&&p!==(link.id==='water'?parts.water:bins)).every(p=>gap(link.ring,p.ring)>.5),'link-clearance')
 }
 // The Claytons access leg crosses the road frontage. Keep all land beyond
 // the frontage marked as a proposal. Water and occupied land apply everywhere.
 const surfaces=[...pads,...links,...road]
 check(water.some(o=>o.name==='Wallum Creek'&&o.path.length>1)&&sensitive.length>0&&
  sensitive.every(o=>o.path.length>2)&&!access.approved&&near(site.origin,local(reliefOrigins[site.yard])),'context')
 // Plant keeps a design distance from the creek. This is a planning aim, not a
 // legal buffer. The truck track starts at the existing car park.
 for(const p of pads)for(const o of water)if(o.name==='Wallum Creek')check(gap(p.ring,o.path,true,false)>=spec.creek,'creek-gap')
 // Reserve South stays inside the area marked for it.
 if(site.yard==='reserve'){
  check(site.area?.length>2&&pads.every(p=>fits(site.area,p.ring,1))&&links.every(p=>fits(site.area,p.ring,1))&&fits(site.area,lane.slice(-2),3,false),'planned-area')
 }
 let creek=Infinity
 for(const p of surfaces){
  for(const o of water)creek=Math.min(creek,gap(p.ring,o.path,true,false))
  for(const o of sensitive)check(gap(p.ring,o.path)>.01,'neighbour')
 }
 check(creek>0&&Number.isFinite(creek),'waterway')
 return issues
}

export function planYard(study,arm,site=assessSite(study.yard)){
 if(!site?.origin||!site?.access?.point||!site?.water?.length||!site?.roads?.length||!site?.sensitive?.length)
  return {site,arm,issues:['context'],options:0}
 const route=study.routes.find(t=>t.amity===arm),first=heading(route,site.origin)
 if(!firstDrives.includes(arm)||!first||!site.lot)return {site,arm,issues:['first-drive'],options:0}
 // Line the plant up with the first drive. The deck can turn to any tunnel, so
 // if that does not fit, or puts the crane right over a tunnel, keep the plant
 // where another drive suits it better.
 let plan
 for(const feed of [arm,...firstDrives.filter(k=>k!==arm)]){
  const lined=study.routes.find(t=>t.amity===feed)
  if(!heading(lined,site.origin))continue
  const next=layPlant(study,arm,feed,site,lined)
  next.drive=first
  const under=craneOver(study.routes,next.axis,next.side,site.origin)
  if(!plan||!next.issues.length&&(plan.issues.length||!under))plan=next
  if(!next.issues.length&&!under)break
 }
 return plan
}
// The crane stands to one side of the plant line. Is there a tunnel below it?
export const craneGap=16
export function craneOver(routes,axis,side,origin){
 return routes.some(r=>{
  const a=['point','toompany','reef','sports'].includes(r.amity)&&heading(r,origin)
  return a&&distance(a.origin,axis.origin)<=.01&&Math.abs(((a.bearing-axis.bearing-side*90)%360+540)%360-180)<craneGap
 })
}
// The bucket elevator stands opposite the drive the plant is lined up with. It
// goes down to tunnel level, so no other tunnel may start behind it.
export const elevatorGap=25
export function elevatorClear(routes,axis,origin){
 return routes.every(r=>{
  const a=['point','toompany','reef','sports'].includes(r.amity)&&heading(r,origin)
  return !a||distance(a.origin,axis.origin)>.01||Math.abs(((a.bearing-axis.bearing-180)%360+540)%360-180)>elevatorGap
 })
}
function layPlant(study,arm,feed,site,route){
 const axis=heading(route,site.origin),alternatives=[],clear=elevatorClear(study.routes,axis,site.origin)
 // Compare both hands of the plant at two surface transfer lengths. Prefer
 // valid plans, then shortest transfer, then less variation in ground height.
 for(const reach of [site.spec.belt,site.spec.belt+4])for(const side of [1,-1])for(const flip of site.spec.banks===2?[1]:[1,-1]){
  const plan=proposal(site,axis,side,reach,flip)
  const issues=auditLayout(site,route,plan)
  const footprint=[...Object.values(plan.parts),...plan.links,...plan.road]
  const creek=Math.min(...site.water.flatMap(o=>footprint.map(p=>gap(p.ring,o.path,true,false))))
  const plantCreek=Math.min(...site.water.filter(o=>o.name==='Wallum Creek').flatMap(o=>Object.values(plan.parts).map(p=>gap(p.ring,o.path,true,false))))
  const ground=groundStats(site.yard,footprint.map(p=>p.ring))
  if(!completeGround(ground))issues.push('terrain')
  if(!clear)issues.push('elevator')
  alternatives.push({...plan,footprint,issues,creek,plantCreek,reach,ground})
 }
 alternatives.sort((a,b)=>a.issues.length-b.issues.length||a.reach-b.reach||a.ground.range-b.ground.range||b.creek-a.creek)
 const best=alternatives[0]
 const stats=groundStats(site.yard,best.parts.table.ring)
 const elevation=groundAt(site.yard,...axis.origin)
 if(!completeGround(stats)||!Number.isFinite(elevation))best.issues.push('terrain')
 return {...best,site,arm,feed,stats,elevation,options:alternatives.filter(p=>!p.issues.length).length,
  route:study.routes.find(t=>t.amity===arm),roadMetres:pathLength(best.lane),tested:alternatives.length}
}

export function completeGround(stats){
 return stats?.coverage===1&&stats.count>=4&&Number.isFinite(stats.range)&&Number.isFinite(stats.slopePct)
}
