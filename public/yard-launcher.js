import {heading,offset,relative,distance} from './yard-geometry.js'
import {r} from './amity-size.js'

// The working machine is 13.12 wall radii long, about 28 m at Amity.
export const machine=13.12*r

export const wrap=a=>(a%360+360)%360
export const turn=(a,b)=>wrap(b-a+180)-180
export const direction=bearing=>(bearing-90)*Math.PI/180
export const degrees=angle=>wrap(angle).toFixed(1)+'°'

// Only a line attached to the table centre can be indexed. A transfer
// between two remote stations never becomes a drive out of this pit.
export function indexes(plan,routes){
 if(!plan.axis)return []
 return routes.flatMap(route=>{
  if(!['reef','point','toompany','sports'].includes(route.amity))return []
  const axis=heading(route,plan.site.origin)
  return axis&&distance(axis.origin,plan.axis.origin)<.01&&axis.level===plan.axis.level?
   [{key:route.amity,bearing:axis.bearing,route}]:[]
 })
}
export function launchFrame(plan,rotation,progress=0,target=null){
 if(plan.issues.length||!Number.isFinite(rotation)||!(progress>=0&&progress<=1))return null
 const {axis,site,parts}=plan
 if(target&&Math.abs(turn(rotation,target.bearing))>1e-6)return null
 const angle=direction(rotation)
 const advance=progress*(parts.table.radius+10)
 const path=metres=>{
  if(target&&metres>0){
   const {x,z}=target.route.sample(metres)
   return relative([x,z],site.origin)
  }
  return offset(axis.origin,angle,metres)
 }
 // The machine starts centred on the deck, so it can turn on its own length.
 const front=machine/2
 const tail=path(front+advance-machine),nose=path(front+advance)
 const rear=offset(axis.origin,angle,-site.spec.pit/2)
 const lift=offset(axis.origin,angle,-parts.table.radius)
 const arc=turn(rotation,axis.bearing)
 const ring=Array.from({length:Math.ceil(Math.abs(arc)/5)+1},(_,i)=>
  offset(axis.origin,direction(rotation+arc*i/(Math.ceil(Math.abs(arc)/5)||1)),-parts.table.radius))
 return {nose,tail,rear,lift,ring,angle,advance,front,arcMetres:Math.abs(arc)*Math.PI/180*parts.table.radius}
}

export function launcher(redraw){
 let id,context
 const slider=document.getElementById('acBearing'),readout=document.getElementById('acAngle')
 const play=document.getElementById('acLaunch'),note=document.getElementById('acLauncherNote')
 const choices=document.getElementById('acTargets')
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 function stop(){
  cancelAnimationFrame(id);id=0
  play.textContent='Test launch'
 }
 function update(){
  const {bearing,target,plan,progress}=context
  readout.textContent=degrees(bearing)
  slider.value=wrap(bearing)
  slider.setAttribute('aria-valuetext',degrees(bearing)+' clockwise from north')
  for(const b of choices.children)b.setAttribute('aria-pressed',b.dataset.index===target?.key)
  const f=launchFrame(plan,bearing,progress,target)
  if(f)note.textContent=(target?'Locked to '+context.names[target.key]+'. ':'Free bearing. No tunnel has been added. ')+
   (progress>0?f.advance.toFixed(1)+' m from centre · animation only.':f.arcMetres.toFixed(1)+' m around the ring to the fixed belt.')
  redraw(context)
 }
 function snap(target){
  stop()
  const start=context.bearing,delta=turn(start,target.bearing)
  const startAt=performance.now(),duration=reduced.matches?0:Math.abs(delta)*5
  context.progress=0;context.target=null
  function step(now){
   const t=duration?Math.min(1,Math.max(0,(now-startAt)/duration)):1
   context.bearing=wrap(start+delta*t*t*(3-2*t))
   if(t<1)id=requestAnimationFrame(step)
   else{context.bearing=target.bearing;context.target=target;id=0}
   update()
  }
  step(startAt)
 }
 slider.oninput=()=>{
  stop();context.bearing=slider.valueAsNumber;context.target=null;context.progress=0;update()
 }
 play.onclick=()=>{
  if(id){stop();return}
  if(context.progress===1){context.progress=0;update();return}
  const start=performance.now(),from=context.progress
  play.textContent='Pause'
  function step(now){
   context.progress=reduced.matches?1:Math.min(1,from+Math.max(0,now-start)/4200)
   if(context.progress<1)id=requestAnimationFrame(step)
   else{stop();play.textContent='Reset launch'}
   update()
  }
  id=requestAnimationFrame(step)
 }
 return {stop,bind(plan,routes,names,view){
  stop()
  const targets=indexes(plan,routes)
  const target=targets.find(t=>t.key===plan.arm)
  const blocked=!!plan.issues.length||!target
  context={plan,targets,target,bearing:target?.bearing??0,progress:0,names,view}
  choices.replaceChildren(...targets.map(t=>{
   const b=document.createElement('button')
   b.type='button';b.dataset.index=t.key;b.disabled=blocked
   b.textContent=names[t.key]+' · '+degrees(t.bearing)
   b.onclick=()=>snap(t)
   return b
  }))
  slider.disabled=play.disabled=blocked
  if(blocked)note.textContent='Launch held. Review the site checks below.'
  update()
 },view(key){context.view=key;redraw(context)}}
}
