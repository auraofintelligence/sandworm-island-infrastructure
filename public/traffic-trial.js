import {podBend,sizes} from './pod-service.js?v=3'
import {profile} from './station-profile.js'
import {defaultCruise,podRun} from './pod-speed.js'

// Rounded station chainages on the original Dunwich alignment, one-way via Junner.
// One departure point and one delivery stop per run, not the whole island network.
export const loopMetres = 3379
export const landing = {junner:784,one:1972}
export const defaults = {
  bore:4.5,clear:3.6576,bend:50,length:6,stop:'junner',speed:defaultCruise,fleet:24,parking:24,
  interval:15,merge:12,berths:2,turn:3,chargers:6,people:360,camp:24,goods:450,chilled:220,frozen:80,waste:300
}
export const loads = [
  ['people','Passengers','people',40],['camp','Campers','people',90],
  ['goods','Goods','kg',60],['chilled','Chilled','kg',75],
  ['frozen','Frozen','kg',75],['waste','Waste','kg',120]
]

export function podFit(c) {
  // Hold the chosen radial allowance constant in the bore sweep. The two
  // reference sections are from the Mallon lining and station model.
  const available = c.bore-(4.5-c.clear)
  const length = c.people ? c.length : 3
  const turn = podBend(length,c.bend,available)
  return {available,required:turn.required,gap:turn.gap,ok:turn.gap>=.05,
    width:profile.trainWidth,height:profile.trainHeight}
}

export function runTraffic(options={}) {
  const c = {...defaults,...options}
  if(!Object.hasOwn(sizes,c.length)||!Object.hasOwn(landing,c.stop)||
    ![3.6576,profile.diameter].includes(c.clear)||
    ![c.bore,c.bend,c.fleet,c.parking,c.interval,c.merge,c.chargers,c.berths,c.turn].every(Number.isFinite)||
    c.bore<1||c.bore>4.5||c.bend<10||c.bend>500||c.turn<0||c.turn>60||
    ![c.fleet,c.parking,c.interval,c.merge,c.chargers,c.berths].every(n=>Number.isInteger(n)&&n>0&&n<=120)||
    !Number.isInteger(c.speed)||c.chargers<2||c.berths>8||loads.some(([id])=>!Number.isInteger(c[id])||c[id]<0||c[id]>100000))
    throw RangeError('Check the route, times and whole loads.')
  const fit=podFit(c),gap=Math.max(c.interval,c.merge)
  const legs=[landing[c.stop],loopMetres-landing[c.stop]].map(m=>podRun(m,c.speed))
  const [out,back]=legs.map(leg=>Math.ceil(leg.seconds))
  const services=loads.map(([id,name,unit,dwell])=>{
    const capacity=id==='people'?sizes[c.length].seats:id==='camp'?2:100
    const jobs=Math.ceil(c[id]/capacity)
    return {id,name,unit,dwell,capacity,jobs,length:id==='people'?c.length:3,
      request:c[id],pods:[],served:0,done:0,cycle:out+back+2*dwell+c.turn*60}
  })
  const active=services.filter(s=>s.jobs)
  const deploy=Math.min(c.fleet,c.parking)
  // One of each requested type before duplicates. Allocate the balance to
  // the class with most outstanding vehicle-seconds per allocated pod.
  for(let i=0;i<deploy&&active.length;i++){
    const weight=s=>s.pods.length?s.jobs*s.cycle/s.pods.length:Infinity
    const s=active.reduce((a,b)=>weight(a)>=weight(b)?a:b)
    s.pods.push(0)
  }
  const plan=[],reserved=new Set()
  const cutoff=c.waste?2700:3600
  const obstacles={turnaround:0,berths:0,return:0}
  const charging=[]
  const chargers=Array(c.chargers).fill(0)
  function period(dirty,start,end){
    // Loading and unloading happen beside the running lane. Waste has its
    // own apron, vehicles and service area after the clean period clears.
    const origin=Array(c.berths).fill(start),dest=Array(c.berths).fill(start)
    const list=active.filter(s=>(s.id==='waste')===dirty)
    if(!list.length||!fit.ok)return
    for(let t=Math.ceil(start/gap)*gap;t<end;t+=gap){
      if(reserved.has(t))continue
      const queue=list.filter(s=>s.done<s.jobs)
      if(!queue.length)break
      // Fair rotation by proportion served. The load is waiting from minute zero.
      queue.sort((a,b)=>a.done/a.jobs-b.done/b.jobs)
      let reason
      for(const s of queue){
        const loading=t-s.dwell
        const release=t+Math.ceil((out+s.dwell)/gap)*gap
        const home=release+back
        if(loading<start||home>end)continue
        const index=s.pods.findIndex(free=>free<=loading)
        if(index<0){reason='turnaround';continue}
        const a=origin.findIndex(free=>free<=loading),b=dest.findIndex(free=>free<=t+out)
        if(a<0||b<0){reason='berths';continue}
        // One common dispatcher grants a movement slot for both the outward
        // launch and re-entry from the remote platform. No waiting on track.
        if(reserved.has(release)){reason='return';continue}
        reserved.add(t);reserved.add(release)
        origin[a]=t;dest[b]=release
        // Book chargers in launch order. A waiting pod uses its own siding.
        // Keep the final point separate for waste whenever that stream runs.
        const points=dirty?[c.chargers-1]:Array.from({length:c.chargers-(c.waste?1:0)},(_,i)=>i)
        const point=points.reduce((a,b)=>chargers[a]<=chargers[b]?a:b)
        const plug=Math.max(home,chargers[point])
        const ready=plug+c.turn*60
        chargers[point]=ready;s.pods[index]=ready
        charging.push({point,home,plug,ready})
        const load=Math.min(s.capacity,s.request-s.served)
        s.served+=load;s.done++
        plan.push({id:s.id,load,loading,launch:t,arrival:t+out,release,home,pod:index,a,b})
        reason=null
        break
      }
      if(reason)obstacles[reason]++
    }
  }
  period(false,0,cutoff)
  if(c.waste)period(true,cutoff,3600)
  const pending=services.reduce((n,s)=>n+s.jobs-s.done,0)
  const parkingLength=services.reduce((n,s)=>n+s.pods.length*(s.length+1),0)
  const passengers=services[0].served+services[1].served
  const cargo=services.slice(2).reduce((n,s)=>n+s.served,0)
  const emptyKm=plan.reduce((n,trip)=>n+(trip.id==='waste'?landing[c.stop]:loopMetres-landing[c.stop]),0)/1000
  const peakCharging=Math.max(0,...charging.map(({plug:t})=>charging.filter(c=>c.plug<=t&&t<c.ready).length))
  const queueSeconds=charging.reduce((n,c)=>n+c.plug-c.home,0)
  return {fit,services,plan,gap,charging,queueSeconds,peakCharging,pending,parkingLength,passengers,cargo,emptyKm,
    speed:c.speed,legs,out,back,slots:reserved.size,cutoff,obstacles}
}

export function sensitivity(c){
  const base=runTraffic(c)
  if(!base.fit.ok||!base.pending)return []
  const changes=[
    ['up to four more pods', {fleet:Math.min(120,c.fleet+4)}],
    ['up to four more parking spaces', {parking:Math.min(120,c.parking+4)}],
    ['up to four more pods and parking spaces',{fleet:Math.min(120,c.fleet+4),parking:Math.min(120,c.parking+4)}],
    ['an extra loading bay at each end',{berths:Math.min(8,c.berths+1)}],
    ['up to two more charging points',{chargers:Math.min(120,c.chargers+2)}],
    ['one minute less for servicing',{turn:Math.max(0,c.turn-1)}]
  ]
  return changes.map(([name,delta])=>({name,extra:base.pending-runTraffic({...c,...delta}).pending}))
}
