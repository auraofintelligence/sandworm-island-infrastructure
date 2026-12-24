import {cut} from './amity-size.js'
import {layouts} from './amity-layout.js'
import {islandMap} from './mallon-route.js'
import {trace,local,lonLat,nearest,inStudy} from './tunnel-plan.js'
import {concept} from './tunnel-concept.js'

// The shared V11 sketch, December 2026. Only the guessed yard origin changes.
// Each arm starts at the yard. Never join the coast points in series.
export const amityName='Amity erosion control'
const sportsPin=[153.4388745967123,-27.404551347341645]
const bend=[153.45575121806473,-27.393505784791046]
export const pins={
 reef:[153.4376077329323,-27.400825092143506],
 point:[153.45338133559287,-27.38952043449749],
 toompany:[153.44097190532776,-27.39275155826722],
 sports:sportsPin
}
// Luke's station names, exactly as drawn on the December 2026 map. Show these
// in full on every map, list and button. tests/amity-names.test.cjs checks them.
export const armLabels={reef:'Amity Reef Loading Station',point:'Amity Point Erosion Control',toompany:'Toompany Erosion Control',sports:'Sandy Sports Amity',transfer:'Flinders link'}
// Short line titles for saved files, which limit the length of a line name.
const lineTitles={reef:'Reef loading',point:'Amity Point',toompany:'Toompany',sports:'Sandy Sports',transfer:'Flinders link'}
export const armTitle=line=>line.name==='Amity · '+lineTitles[line.amity]?armLabels[line.amity]:line.name.replace(/^Amity · /,'')||armLabels[line.amity]
export const yardNames={claytons:'82 Claytons Road',reserve:'Reserve South'}
export const tieNames={separate:'Separate network',bend:'Flinders bend',campground:'Campground'}
const station=([lon,lat],name='',depth=14)=>({lon,lat,depth,name})
const xy=p=>local([p.lon,p.lat])
const arm=(amity,colour,points)=>({name:'Amity · '+lineTitles[amity],amity,colour,loop:false,points})
function projectedStop(T,line,anchor,name){
 const {point}=nearest(trace(T,line).path,(x,z)=>[x,z],...xy(anchor))
 return point&&station(lonLat([point.x,point.z]),name,Math.round(point.d))
}
function link(T,loop,arms,tie){
 const east=tie==='bend'
 const anchor=east?arms[1].points[1]:loop.points.find(p=>p.name==='Amity Point · Campground')
 const pair=east?[{...anchor,name:'Amity Point bend'},projectedStop(T,loop,anchor,'Flinders transfer')]:
  [projectedStop(T,arms[0],anchor,'Reef branch transfer'),{...anchor}]
 // A short transfer passage between the two curves. Inserting a control
 // into the passenger spline itself would also reshape adjacent segments.
 return arm('transfer','#fff1ab',pair)
}
export function amityStudy(T,yard='claytons',tie='separate'){
 if(!Object.hasOwn(layouts,yard)||!Object.hasOwn(tieNames,tie))throw Error('Unknown Amity option')
 const project=islandMap(),loop=project.lines.find(l=>l.name==='Flinders loop')
 const stop=station(sportsPin,armLabels.sports)
 loop.points.push(stop)
 const hub=()=>station(layouts[yard].centre,yardNames[yard])
 const arms=[
  arm('reef','#fa4357',[hub(),station(pins.reef,armLabels.reef)]),
  // A straight drive to the station. The bend belongs to one option only: a
  // junction with the Flinders loop.
  arm('point','#9088ff',[hub(),...(tie==='bend'?[station(bend)]:[]),station(pins.point,armLabels.point)]),
  arm('toompany','#dec294',[hub(),station(pins.toompany,armLabels.toompany)]),
  arm('sports','#46ebc9',[hub(),{...stop}])
 ]
 if(tie!=='separate')arms.push(link(T,loop,arms,tie))
 project.active=project.lines.length+1
 project.lines.push(...arms)
 project.title='Amity · '+yardNames[yard]+' · '+tieNames[tie]
 // A trial for the active material arm only. Passenger bores are outside this estimate.
 project.dig={...project.dig,diameter:cut,all:false}
 const routes=arms.map(a=>({...a,...trace(T,a)}))
 const metres=routes.reduce((sum,t)=>sum+t.length,0)
 return {yard,tie,project:concept(project),routes,metres,loop:trace(T,loop)}
}

const same=(a,b)=>a&&b&&a.lon===b.lon&&a.lat===b.lat
// Both passages run from the material line to Flinders. The fixed end is
// the bend on one option and the campground on the other. Only follow a
// projected end that was still at its original projection before the drag.
function transferDrag(T,lines,loop,moving){
 const link=lines.find(l=>l.amity==='transfer')
 if(!link||link.points.length<2)return
 const first=link.points[0],last=link.points.at(-1)
 const bend=lines.find(l=>l.amity==='point')?.points.slice(1,-1).find(p=>same(p,first))
 const anchor=bend||loop?.points.find(p=>p.name==='Amity Point · Campground'&&same(p,last))
 if(!anchor)return
 const target=bend?loop:lines.find(l=>l.amity==='reef')
 const end=bend?last:first
 if(moving.has(anchor))moving.add(bend?first:last)
 if(!T||!target||target.points.length<2)return
 if(!moving.has(anchor)&&!target.points.some(p=>moving.has(p)))return
 if(same(end,projectedStop(T,target,anchor,end.name)))return {target,anchor,end}
}

export function moveAmityPoint(lines,line,point,change,T){
 const loop=lines.find(l=>l.name==='Flinders loop')
 const sport=lines.find(l=>l.amity==='sports')?.points.at(-1)
 const sportsStop=loop?.points.find(p=>p.name==='Sandy Sports Amity')
 const moving=new Set([point])
 if((point===sport||point===sportsStop)&&same(sport,sportsStop)){
  moving.add(sport).add(sportsStop)
 }
 if(line.amity&&line.amity!=='transfer'&&line.points[0]===point){
  for(const l of lines)if(l.amity&&l.amity!=='transfer'&&same(l.points[0],point))moving.add(l.points[0])
 }
 // Editing a transfer directly deliberately detaches the moved endpoint.
 const pair=line.amity!=='transfer'&&transferDrag(T,lines,loop,moving)
 for(const p of moving)Object.assign(p,change)
 if(pair){
  const {target,anchor,end}=pair
  const next=projectedStop(T,target,anchor,end.name)
  if(next&&inStudy(next.lon,next.lat)){
   end.lon=next.lon
   end.lat=next.lat
   if(!end.levelSet)end.depth=next.depth
  }
 }
}
