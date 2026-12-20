import {layout} from './island-growth.js'
import {defaultRide,sectionShape,sectionMotion} from './ride-motion.js'

const marginPerSection=5

// Clear-track comparison on the chosen route. Only a line change or a
// reversal brings the pod to rest. No boarding time or traffic reservations.
export function expressRide(path,c={}){
 if(!Array.isArray(path))throw RangeError('Expected a pod route')
 const {lines}=layout([],c)
 let seconds=0,peakKmh=0
 for(let start=0;start<path.length;){
  const {line,dir}=path[start],l=lines[line]
  if(!l||![-1,1].includes(dir))throw RangeError('Invalid pod line or direction')
  let end=start,length=0,first
  while(end<path.length&&path[end].line===line&&path[end].dir===dir){
   const {from,to}=path[end]
   const i=l.stops.indexOf(dir===1?from:to),next=dir===1?to:from
   if(i<0||i>=l.distances.length||l.stops[(i+1)%l.stops.length]!==next||
      (end>0&&path[end-1].to!==from))throw RangeError('Disconnected pod route')
   if(start===end||dir===-1)first=i
   length+=l.distances[i]
   end++
  }
  const at=l.distances.slice(0,first).reduce((a,b)=>a+b,0)
  // Carry the full-resolution trace over the loop seam once. Recompute
  // the bend at every bypassed station instead of using its stop speed.
  let trace=l.fullPath
  if(l.loop&&at+length>l.length+1e-6){
   trace=trace.concat(trace.slice(1).map(p=>({...p,at:p.at+l.length})))
  }
  const leg=sectionMotion(sectionShape(trace,at,length),c,dir===-1)
  seconds+=leg.seconds
  peakKmh=Math.max(peakKmh,leg.peakKmh)
  start=end
 }
 // Retain the operating margin for every section traversed.
 return {seconds,peakKmh,run:Math.ceil(seconds-1e-8)+marginPerSection*path.length}
}

// layout([],c) shares the same graph for each rideKey. Cache both directions
// separately because acceleration and braking can differ.
const expressCache=new WeakMap()
export function fastestExpress(from,to,c={}){
 const graph=layout([],c),{stops,lines}=graph
 if(!Number.isInteger(from)||!Number.isInteger(to)||!stops[from]||!stops[to]||from===to)return null
 if(!expressCache.has(graph)){
  const adj=stops.map(()=>[])
  for(const l of lines)l.distances.forEach((metres,i)=>{
   const a=l.stops[i],b=l.stops[(i+1)%l.stops.length]
   adj[a].push({line:l.id,dir:1,from:a,to:b,metres})
   adj[b].push({line:l.id,dir:-1,from:b,to:a,metres})
  })
  expressCache.set(graph,{adj,trips:new Map()})
 }
 const {adj,trips}=expressCache.get(graph),key=from*stops.length+to
 if(trips.has(key))return trips.get(key)
 // Time each simple path as a whole. Prune only when even cruising at
 // the speed limit the entire way would take longer than the best route.
 const path=[],seen=new Set(),limit=(c.speed??defaultRide.speed)/3.6
 let best=null
 function visit(stop,metres){
  if(best&&metres/limit+marginPerSection*path.length>best.run+1e-8)return
  if(stop===to){
   const ride=expressRide(path,c)
   if(!best||ride.seconds+marginPerSection*path.length<best.seconds+marginPerSection*best.path.length){
    best={path:path.slice(),metres,...ride}
   }
   return
  }
  seen.add(stop)
  for(const edge of adj[stop]){
   if(seen.has(edge.to))continue
   path.push(edge)
   visit(edge.to,metres+edge.metres)
   path.pop()
  }
  seen.delete(stop)
 }
 visit(from,0)
 trips.set(key,best)
 return best
}
