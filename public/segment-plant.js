// Casts and moves the wall segments for a small yard, using Mallon's own mixer,
// moulds, gantry, roller beds and trolley from mallon-equipment.js. The same
// schedule runs it, so what moves is a real sequence and not decoration.
// Local metres: the trolley leaves along -X. The casting block spans x 13 to 34.
import {linerOrder,design,createRun,advance,comparison} from './mallon-production.js'
import {linerKit} from './mallon-liners.js'
import {equipment} from './mallon-equipment.js'
import {entry} from './mallon-loading.js'

export const laneEnd=-8,castFrom=13,castTo=34
// Stock is full and dispatch opens at this minute, so every part is busy.
const opens=2000,minutesPerSecond=2.6
export function castingOrder(bore,metres,banks=1){
 const full=comparison(),k=bore/full.outer
 return {...linerOrder({metres,lead:20},full.width),bays:banks,reserve:3*banks,diameter:bore*1.037,outer:bore,inner:full.inner*k,width:full.width*k,enableAt:opens}
}
// Steady output while the moulds are full. Untested, so say \"could\".
export function castingRate(bore,banks=1){
 const d={...castingOrder(bore,1200,banks),enableAt:0},run=createRun(d);advance(run,1440*2)
 const from=run.shipped;advance(run,1440*5)
 const rings=Math.round((run.shipped-from)/3)
 return {rings,metres:rings*run.plan.width,sets:run.plan.beds*banks,cure:d.cureHours}
}
export function castingPlant(T,{bore=2,metres=1200,banks=1,mirror=false}={}){
 const group=new T.Group(),d=castingOrder(bore,metres,banks)
 group.name='Segment casting plant';if(mirror)group.scale.z=-1
 let run,tick
 const fresh=()=>{run=createRun(d);advance(run,opens-2)}
 fresh()
 tick=equipment(T,group,false,linerKit(T,d,run.plan),d,run.plan,undefined,{casting:true,mirror})
 // clock in seconds. trolley is how far the front saddle stands from the lane end.
 function update(clock=0,{trolley=0,loaded=true}={}){
  const minute=opens+4+clock*minutesPerSecond
  if(minute<run.t)fresh()
  advance(run,minute);tick(run)
  tick.dispatch(entry+trolley,0,0,0,-trolley,0,loaded)
 }
 update()
 // Where the crane finds the middle of the two stacks, and how high they sit.
 return {group,update,finishes:tick.finishes,order:d,plan:run.plan,pickup:[entry+tick.saddle/2,tick.deck+.085,0]}
}
