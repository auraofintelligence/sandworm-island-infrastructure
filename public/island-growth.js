import {travelRoutes} from './travel-routes.js'
import {sizes} from './pod-service.js?v=3'
import {fleetDefaults} from './peak-service.js'

export const phases={
 north:[0,4,1,7,3,2,5,6],
 airport:[0,3,1,5,2,4,6,7],
 lake:[0,2,1,4,7,6,3,5]
}
export const trial={share:60,local:18,sets:6,carriages:2,battery:24,wait:15,power:720,boost:0,target:1}
const start=270*60,end=1290*60
const cache=new Map()
export function layout(active){
 const key=active.join(',')
 if(!cache.has(key)){
  const graph=travelRoutes(active),paths=new Map()
  cache.set(key,{...graph,route(a,b){
   const k=a*100+b
   if(!paths.has(k))paths.set(k,graph.route(a,b))
   return paths.get(k)
  }})
 }
 return cache.get(key)
}
// Destinations are test weights, never patronage estimates. Draw the same
// destinations for all construction options. Include less common camp stops.
const visitors=[18,18,18,18,18,7,6,10,12,14,15,17,16,2,2,3,5,22,34,41,46,51,56,57,59]
const workers=[2,2,3,5,27,23,1,17,15,7,24,25,26,52]
const outings=[[7,2],[24,17],[9,34],[25,27],[26,3],[15,2],[7,18],[28,3],[11,16],[24,21],[18,41],[56,15],[59,16],[6,23],[2,22],[2,5],[21,7],[52,57],[7,27],[1,23]]
export function journeyRequests(day,{share=trial.share,local=trial.local}={}){
 if(![share,local].every(v=>Number.isFinite(v)&&v>=0&&v<=100))throw RangeError('Trip share')
 const trips=[]
 let frac=0,seq=day.day
 function ferry(row,inbound){
  if(row.cancelled)return
  const load=inbound?row.in:row.out,port=row.port==='one'?0:4
  for(const [n,list,kind] of [[load.commuting,workers,'commuter'],[load.people-load.cars*(day.occupants??3)-load.commuting,visitors,'visitor']]){
   const next=n*share/100+frac
   let left=Math.round(next)
   frac=next-left
   // Share each group across stops in small, repeatable parties. Each
   // boarding has its own deadline and allows five minutes at the landing.
   while(left>0){
    const size=Math.min(left,5)
    const place=list[(seq++*3)%list.length]
    trips.push(inbound?{n:size,kind,at:row.arrive+5,from:port,to:place,by:1290}:
     {n:size,kind,at:Math.max(270,row.depart-90),from:place,to:port,by:row.depart-5})
    left-=size
   }
  }
 }
 for(const f of day.ferries){ferry(f,true);ferry(f,false)}
 const free=Math.max(0,day.localPool-day.local)
 const here=Math.round(free*local/100)
 let used=0
 for(const [i,[from,to]] of outings.entries()){
  const n=Math.round((i+1)*here/outings.length)-used
  used+=n
  if(!n)continue
  trips.push({n,from,to,kind:'local',at:400+(i*23)%240,by:720},
   {n,from:to,to:from,kind:'local',at:840+(i*37)%270,by:1290})
 }
 return trips.sort((a,b)=>a.at-b.at||a.by-b.by)
}

// Same vehicles and charging assumptions as the trial, here with a depot
// per direction and independent running paths. Each train recharges after
// a loop or one end-to-end journey. No train starts a leg it cannot finish.
function dispatch(line,c){
 const {travel,eff,point,dwell,slot,service}=fleetDefaults
 const seats=c.carriages*sizes[6].seats
 const need=line.length/1000*travel
 const energy=need*c.carriages*100/eff
 const docks=Math.min(c.sets,Math.max(1,Math.floor(c.power/(2*point*c.carriages))))
 const perDock=Math.min(point*c.carriages,c.power/(2*docks))
 const charge=Math.max(service*60,Math.ceil(energy*3600/perDock))
 const sections=line.distances.map(d=>Math.ceil(d/10)+dwell+15)
 const running=sections.reduce((a,b)=>a+b,0)
 const gap=Math.ceil(Math.max(slot*2,dwell,(running+charge)/c.sets,charge/docks))
 const hold=need>c.battery?'Battery range':!c.sets?'No trains':!c.power?'No charging power':''
 const rate=hold?0:Math.floor(seats*3600/gap)
 const stats={id:line.id,name:line.name,rate,gap,seats,need,hold,energy,boarded:0,denied:0,max:0,peak:null}
 const slots=new Map()
 // One cycle always occupies a whole number of slots. For a loop passing
 // the depot, advance the slot number before reserving the next segment.
 function direction(dir){
  const order=line.stops.slice()
  const times=sections.slice()
  if(dir<0){
   order.reverse()
   if(line.loop)order.unshift(order.pop())
   times.reverse()
  }
  const offset=[0]
  for(const t of times)offset.push(offset.at(-1)+t)
  return {order,offset}
 }
 const ways={1:direction(1),'-1':direction(-1)}
 function find(leg,ready,by){
  if(hold)return null
  const {order,offset}=ways[leg.dir]
  const i=order.indexOf(leg.from),last=i+leg.stops.length-1
  const max=offset.length-1
  const advance=last>max?c.sets:0
  const delay=offset[advance?last-max:last]
  const first=Math.max(0,Math.ceil((ready-start-offset[i])/gap))
  for(let k=first;;k++){
   const leave=start+k*gap+offset[i],arrival=start+(k+advance)*gap+delay
   if(leave-ready>c.wait*60||arrival>by)return null
   let free=seats
   const edges=[]
   for(let j=i;j<last;j++){
    const run=k+(j>=max?c.sets:0),edge=j%max
    const key=(run*100+edge)*2+(leg.dir===1?1:0)
    free=Math.min(free,seats-(slots.get(key)||0))
    if(!free)break
    edges.push({key,at:start+run*gap+offset[edge],from:order[edge],to:order[(edge+1)%order.length]})
   }
   if(free)return {free,leave,arrival,edges,slots,stats,ready}
  }
 }
 return {stats,find}
}


export function replay(active,requests,options={}){
 const c={...trial,...options}
 for(const [k,max] of [['target',7],['boost',18],['sets',50],['carriages',4],['battery',100],['wait',120],['power',5000]]){
  if(!Number.isSafeInteger(c[k])||c[k]<(k==='carriages'?1:0)||c[k]>max)throw RangeError(k)
 }
 const graph=layout(active)
 const trains=new Map(active.map(id=>[id,dispatch(graph.lines[id],id===c.target?{...c,sets:c.sets+c.boost}:c)]))
 const lines=[...trains.values()].map(s=>s.stats)
 let asked=0,served=0,missing=0,late=0,changes=0,delay=0
 const servedBy={local:0,visitor:0,commuter:0}
 const on=Array(graph.stops.length).fill(0),off=on.slice()
 const queues=new Map()
 function waitAt(id,t,n){
  if(!queues.has(id))queues.set(id,new Map())
  const q=queues.get(id)
  q.set(t,(q.get(t)||0)+n)
 }
 for(const r of requests){
  asked+=r.n
  const path=graph.route(r.from,r.to)
  if(!path?.length){missing+=r.n;continue}
  let left=r.n
  // Reserve the entire journey before allocating a single seat. A failed
  // connection returns the whole request to the surface alternatives.
  while(left){
   const booking=[]
   let ready=r.at*60,room=left
   for(const leg of path){
    const run=trains.get(leg.line).find(leg,ready,r.by*60)
    if(!run){
     trains.get(leg.line).stats.denied+=left
     room=0
     break
    }
    booking.push(run)
    ready=run.arrival+180
    room=Math.min(room,run.free)
   }
   if(!room){late+=left;break}
   served+=room
   servedBy[r.kind]+=room
   changes+=room*(booking.length-1)
   left-=room
   for(const [i,b] of booking.entries()){
    const {from,to}=path[i]
    on[from]+=room
    off[to]+=room
    delay+=room*(b.leave-b.ready)
    waitAt(from,b.ready,room)
    waitAt(from,b.leave,-room)
    b.stats.boarded+=room
    for(const edge of b.edges){
     const load=(b.slots.get(edge.key)||0)+room
     if(load>b.stats.seats)throw Error('Train overbooked')
     b.slots.set(edge.key,load)
     if(load>b.stats.max){
      b.stats.max=load
      b.stats.peak=edge
     }
    }
   }
  }
 }
 let queue={n:0}
 for(const [id,times] of queues){
  let n=0
  for(const [at,change] of [...times].sort((a,b)=>a[0]-b[0])){
   n+=change
   if(n>queue.n)queue={id,n,at}
  }
  if(n)throw Error('Station queue did not clear')
 }
 if(asked!==served+late+missing||lines.reduce((a,b)=>a+b.boarded,0)!==served+changes)throw Error('Passenger balance failed')
 return {asked,served,missing,late,changes,servedBy,on,off,queue,lines,wait:served?delay/served/60:0}
}
