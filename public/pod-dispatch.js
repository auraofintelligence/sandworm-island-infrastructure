import {layout} from './island-growth.js'
import {defaultRide} from './ride-motion.js'

export const callDefaults={...defaultRide,share:60,local:18,wait:15,battery:24,power:720,seats:8,track:'twin',interval:30,consumption:.35}
const boarding=40,unloading=40,efficiency=.9
const cached=new WeakMap()

// Keep the static graph separate from today's reservations. Both directions
// have their own guideway. Bounds also rule out impossible empty pickups.
function network(active,c){
 const graph=layout(active,c)
 if(cached.has(graph))return cached.get(graph)
 const {stops,lines}=graph,n=stops.length
 const adj=stops.map(()=>[]),edges=[]
 const matrix=()=>stops.map((_,i)=>Float64Array.from(stops,(_,j)=>i===j?0:Infinity))
 const time=matrix(),distance=matrix()
 for(const id of [...new Set(active)].sort()){
  const l=lines[id]
  if(!l)throw RangeError('Line')
  l.distances.forEach((metres,i)=>{
   const a=l.stops[i],b=l.stops[(i+1)%l.stops.length]
   for(const [from,to,dir] of [[a,b,1],[b,a,-1]]){
    const {run,peakKmh}=l.timing[dir===1?0:1][i]
    const edge={id:edges.length,line:id,dir,from,to,run,peakKmh,metres}
    edges.push(edge)
    adj[from].push(edge)
    time[from][to]=Math.min(time[from][to],run)
    distance[from][to]=Math.min(distance[from][to],metres)
   }
  })
 }
 for(const bounds of [time,distance]){
  for(let k=0;k<n;k++)for(let i=0;i<n;i++){
   const x=bounds[i][k]
   if(!Number.isFinite(x))continue
   for(let j=0;j<n;j++){
    const alt=x+bounds[k][j]
    if(alt<bounds[i][j])bounds[i][j]=alt
   }
  }
 }
 const result={stops,lines,adj,edges,time,distance}
 cached.set(graph,result)
 return result
}

function position(list,value){
 let lo=0,hi=list.length
 while(lo<hi){
  const mid=(lo+hi)>>1
  if(list[mid]<value)lo=mid+1
  else hi=mid
 }
 return lo
}
function gap(list,t,separation){
 if(!list.length||list.at(-1)+separation<=t)return t
 for(let i=position(list,t-separation+1);i<list.length&&list[i]<t+separation;i++)t=list[i]+separation
 return t
}

// Earliest arrival on the booked network. Keep shorter alternatives when
// the remaining battery would make a faster detour infeasible.
function planner(g,track,interval=30){
 const slots=g.edges.map(()=>[])
 // Even and odd edge IDs are the two directions of one section.
 // The passing-bay case reserves the entire section plus clearance.
 const shared=track==='bays'
 const block=e=>slots[shared?e.id&~1:e.id]
 function opening(edge,time){
  const list=block(edge)
  if(!shared)return gap(list,time,interval)
  let lo=0,hi=list.length
  while(lo<hi){
   const mid=(lo+hi)>>1
   if(list[mid].exit+10<=time)lo=mid+1
   else hi=mid
  }
  for(let i=lo;i<list.length&&list[i].enter<time+edge.run+10;i++)time=list[i].exit+10
  return time
 }
 function path(from,to,start,budget=Infinity,by=Infinity,latest=Infinity){
  if(g.distance[from][to]>budget+1e-6||!Number.isFinite(g.time[from][to])||start+g.time[from][to]>by)return null
  const labels=[],pending=[{id:from,at:start,m:0,score:start}]
  labels[from]=pending.slice()
  while(pending.length){
   let best=0
   for(let i=1;i<pending.length;i++)if(pending[i].score<pending[best].score)best=i
   const u=pending[best]
   pending[best]=pending[pending.length-1]
   pending.pop()
   if(u.skip)continue
   if(u.id===to){
    const path=[]
    let peak=0
    for(let p=u;p.edge;p=p.prev){
     const e=p.edge
     path.push({...e,enter:p.at-e.run,exit:p.at})
     peak=Math.max(peak,e.peakKmh)
    }
    path.reverse()
    return {path,arrival:u.at,metres:u.m,leave:path[0]?.enter??start,peak}
   }
   for(const edge of g.adj[u.id]){
    const id=edge.to, m=u.m+edge.metres
    if(m+g.distance[id][to]>budget+1e-6)continue
    const enter=opening(edge,u.at)
    if(!u.edge&&enter>latest)continue
    const at=enter+edge.run,score=at+g.time[id][to]
    if(score>by)continue
    const list=labels[id]??=[]
    let reject=false
    for(const p of list){
     if(p.at<=at&&p.m<=m){reject=true;break}
     if(p.at>=at&&p.m>=m)p.skip=true
    }
    if(reject)continue
    const next={id,m,at,score,edge,prev:u}
    list.push(next)
    pending.push(next)
   }
  }
  return null
 }
 function book(trip){
  for(const e of trip.path){
   const list=block(e)
   if(shared){
    let i=list.length
    while(i&&list[i-1].enter>e.enter)i--
    list.splice(i,0,e)
   }else list.splice(position(list,e.enter),0,e.enter)
  }
 }
 return {path,book}
}

export function directRide(active,from,to,options={}){
 const g=network(active,{...callDefaults,...options})
 if(!g.stops[from]||!g.stops[to]||from===to)return null
 return planner(g).path(from,to,0)
}

// Only people asking at the same minute for the same destination with the
// same deadline and trip type may share. Never wait to fill a pod.
function combine(requests,g){
 const groups=new Map()
 for(const r of requests){
  if(!Number.isSafeInteger(r.n)||r.n<0||r.n>1e6||!Number.isInteger(r.from)||!Number.isInteger(r.to)||!g.stops[r.from]||!g.stops[r.to]||r.from===r.to||
   !Number.isFinite(r.at)||!Number.isFinite(r.by)||r.at<0||r.at>=1440||r.by<0||r.by>1440||!['local','commuter','visitor'].includes(r.kind))throw RangeError('Pod request')
  if(!r.n)continue
  const key=[r.at,r.by,r.from,r.to,r.kind,r.probe].join('/')
  if(!groups.has(key))groups.set(key,{...r,n:0})
  groups.get(key).n+=r.n
 }
 return [...groups.values()].sort((a,b)=>a.at-b.at||a.by-b.by)
}

export function dispatchPods(active,requests,options={}){
 const c={...callDefaults,...options}
 if(!Number.isInteger(c.seats)||c.seats<1||c.seats>8||![c.wait,c.power,c.battery].every(v=>Number.isFinite(v)&&v>=0)||
  c.power>5000||c.wait>120||c.battery>100)throw RangeError('Pod settings')
 if(!['twin','bays'].includes(c.track))throw RangeError('Guideway')
 if(!Number.isInteger(c.interval)||c.interval<1||c.interval>180||!Number.isFinite(c.consumption)||c.consumption<=0||c.consumption>2)throw RangeError('Vehicle settings')
 const whPerMetre=c.consumption
 const g=network(active,c),plan=planner(g,c.track,c.interval)
 const zero=()=>g.stops.map(()=>0)
 const staged=zero(),on=zero(),off=zero(),parked=g.stops.map(()=>[])
 const stats=new Map(active.map(id=>[id,{id,name:g.lines[id].name,riders:0,loaded:0,empty:0}]))
 const lines=[...stats.values()]
 const supply=c.power*lines.length
 const plugs=supply?Math.max(1,Math.floor(supply/30)):0
 const chargers=Array.from({length:plugs},()=>[])
 // An earlier call can arrive later. Backfill idle gaps between reserved
 // charges without moving a promise already made to another pod.
 function charge(at,duration){
  let startCharge=Infinity,selected,index
  for(const slots of chargers){
   let start=at,i=slots.length
   while(i&&slots[i-1].end>at)i--
   while(i<slots.length&&slots[i].start<start+duration)start=slots[i++].end
   if(start<startCharge){
    startCharge=start
    selected=slots
    index=i
    if(start===at)break
   }
  }
  const ready=startCharge+duration
  selected.splice(index,0,{start:startCharge,end:ready})
  return {startCharge,ready}
 }
 const kw=plugs?Math.min(30,supply/plugs):0
 const range=c.battery*1000/whPerMetre
 const rides=[],servedBy={local:0,visitor:0,commuter:0}
 let asked=0,served=0,missing=0,late=0,limited=0,pods=0,delay=0,emptyMetres=0,loadedMetres=0,longest=0
 for(const r of combine(requests,g)){
  const {from,to}=r,at=Math.round(r.at*60),by=Math.round(r.by*60)
  asked+=r.n
  const shortest=g.distance[from][to]
  if(!Number.isFinite(shortest)){missing+=r.n;continue}
  if(!kw||shortest>range+1e-6){limited+=r.n;continue}
  const latest=at+c.wait*60+boarding
  for(let left=r.n;left>0;){
   // Test the quickest possible staged start first. An empty approach
   // cannot beat this bound even if a spare pod were available.
   const first=plan.path(from,to,at+boarding,range,by,latest)
   if(!first){late+=left;break}
   let choice=null
   const candidates=[]
   for(let id=0;id<parked.length;id++){
    const pod=parked[id][0]
    if(!pod||g.distance[id][from]+shortest>range+1e-6)continue
    const start=Math.max(at,pod.ready),bound=start+g.time[id][from]
    if(bound+boarding<=latest&&bound+boarding+g.time[from][to]<=by)candidates.push({pod,id,start,bound})
   }
   candidates.sort((a,b)=>a.bound-b.bound||g.distance[a.id][from]-g.distance[b.id][from])
   for(const candidate of candidates){
    const {id,pod,start,bound}=candidate
    if(choice&&bound>=choice.pickup.arrival)break
    const pickup=plan.path(id,from,start,range-shortest,latest-boarding)
    if(!pickup)continue
    const trip=pickup.arrival===at&&pickup.metres===0?first:plan.path(from,to,pickup.arrival+boarding,range-pickup.metres,by,latest)
    if(trip&&(!choice||pickup.arrival<choice.pickup.arrival))choice={id,pod,pickup,trip}
   }
   // Fleet sizing, not a live supply of new vehicles. Record the initial
   // parking position of every additional pod needed to replay this day.
   if(!choice){
    staged[from]++
    choice={id:from,pod:{id:++pods},pickup:{path:[],metres:0,arrival:at},trip:first}
   }else parked[choice.id].shift()
   const {pod,pickup,trip}=choice,n=Math.min(left,c.seats)
   plan.book(pickup)
   plan.book(trip)
   const energy=(pickup.metres+trip.metres)*whPerMetre/1000/efficiency
   const {startCharge,ready}=charge(trip.arrival+unloading,Math.ceil(energy/kw*3600))
   pod.ready=ready
   const list=parked[to]
   let i=list.length
   while(i&&list[i-1].ready>ready)i--
   list.splice(i,0,pod)
   rides.push({probe:!!r.probe,pod:pod.id,from,to,n,at,ready,startCharge,emptyPath:pickup.path,emptyMetres:pickup.metres,...trip})
   for(const id of new Set(trip.path.map(e=>e.line))){
    stats.get(id).riders+=n
    stats.get(id).loaded++
   }
   for(const id of new Set(pickup.path.map(e=>e.line)))stats.get(id).empty++
   emptyMetres+=pickup.metres
   loadedMetres+=trip.metres
   const wait=trip.leave-at-boarding
   delay+=wait*n
   longest=Math.max(longest,wait)
   servedBy[r.kind]+=n
   on[from]+=n
   off[to]+=n
   served+=n
   left-=n
  }
 }
 if(asked!==served+missing+late+limited||pods!==staged.reduce((a,b)=>a+b,0))throw Error('Pod balance failed')
 return {asked,served,missing,late,limited,servedBy,on,off,lines,pods,staged,rides,emptyMetres,loadedMetres,
  kWh:(loadedMetres+emptyMetres)*whPerMetre/1000/efficiency,wait:served?delay/served/60:0,longest:longest/60}
}
