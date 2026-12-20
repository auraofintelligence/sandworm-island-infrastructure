// Scenario inputs, not measured patronage, ferry timetables or fleet ratings.
export const peakFields = [
  ['people','People in a day',30000,0,1000000,1],
  ['rides','One-way trips per person',2,1,20,1],
  ['share','Trips using the loop (%)',100,0,100,0.1],
  ['peak','Daily loop trips in this peak (%)',10,0,100,0.1],
  ['hours','Peak duration (hours)',2,0.25,24,0.25],
  ['ferry','Peak riders arriving by ferry (%)',100,0,100,0.1],
  ['junner','Riders at Junner Street (%)',60,0,100,0.1],
  ['junnerSeats','Junner seats per ferry for loop riders',300,0,10000,1],
  ['junnerGap','Minutes between Junner ferries',15,1,1440,1],
  ['oneSeats','One Mile seats per ferry for loop riders',200,0,10000,1],
  ['oneGap','Minutes between One Mile ferries',15,1,1440,1],
  ['offset','First One Mile arrival (minute)',0,0,1440,1],
  ['rate','Loop boardings per hour across both stops',350,0,1000000,1],
  ['cars','Car trips in the peak',300,0,1000000,1],
  ['occupancy','People per car',2,1,10,0.1],
  ['buses','Buses in service',6,0,10000,1],
  ['seats','People per bus load',50,1,200,1],
  ['turns','Loads per bus in the peak',2,0,1440,1]
]
export const peakDefaults = Object.fromEntries(peakFields.map(([key,,value])=>[key,value]))

export function runPeak(options={}) {
  const c={batchSize:1,...peakDefaults,...options}
  if(!Number.isSafeInteger(c.batchSize)||c.batchSize<1) throw RangeError('Places per departure')
  for(const [key,label,,min,max,step] of peakFields){
    const n=c[key]
    if(!Number.isFinite(n)||n<min||n>max||
      (key!=='rate'&&Math.abs(n/step-Math.round(n/step))>1e-8)) throw RangeError(label)
  }
  const minutes=c.hours*60, trips=c.people*c.rides
  const part=(n,p)=>Math.round(n*Math.round(p*10)/1000)
  const demand=part(trips,c.share), peak=part(demand,c.peak)
  const ferryDemand=part(peak,c.ferry), junner=part(peak,c.junner), byBoat=part(ferryDemand,c.junner)
  function stop(name,demand,ferryDemand,seats,gap,first){
    const sailings=Math.max(0,Math.ceil((minutes-first)/gap))
    return {name,demand,ferryDemand,local:demand-ferryDemand,seats,gap,first,sailings,
      capacity:sailings*seats,landed:0,arrived:0,served:0,waiting:0,maxQueue:0,clearance:0}
  }
  const terminals=[
    stop('Junner Street',junner,byBoat,c.junnerSeats,c.junnerGap,0),
    stop('One Mile',peak-junner,ferryDemand-byBoat,c.oneSeats,c.oneGap,c.offset)
  ]
  // A whole train departs at the end of each service interval. Small floating
  // point errors in rates derived from a cycle time must not drop a departure.
  const places=t=>Math.floor(t*c.rate/(60*c.batchSize)+1e-10)*c.batchSize
  const departure=seat=>Math.ceil(Math.ceil(seat/c.batchSize)*60*c.batchSize/c.rate-1e-10)
  const profile=[], queue=[]
  let head=0,maxQueue=0
  // Both stops draw on one pool of places. Oldest minute boards first.
  // Within a simultaneous burst, split cumulative seats proportionally.
  const split=(batch,n)=>batch.size?Math.round(n*batch.junner/batch.size):0
  const locals={size:peak-ferryDemand,junner:terminals[0].local}
  const localCount=t=>Math.floor(t*locals.size/minutes)
  for(let minute=0;minute<minutes;minute++){
    const from=localCount(minute),to=localCount(minute+1)
    const atJunner=split(locals,to)-split(locals,from)
    const incoming=terminals.map((s,i)=>{
      const sailing=minute>=s.first&&(minute-s.first)%s.gap===0
      const landed=sailing?Math.min(s.seats,s.ferryDemand-s.landed):0
      const local=i===0?atJunner:to-from-atJunner
      s.landed+=landed
      s.arrived+=landed+local
      s.waiting+=landed+local
      s.maxQueue=Math.max(s.maxQueue,s.waiting)
      return landed+local
    })
    const arrivals=incoming[0]+incoming[1]
    if(arrivals) queue.push({size:arrivals,junner:incoming[0],used:0})
    const before=terminals[0].waiting+terminals[1].waiting
    maxQueue=Math.max(maxQueue,before)
    // Unused service expires at the end of the minute.
    let free=places(minute+1)-places(minute)
    while(free>0&&head<queue.length){
      const batch=queue[head],take=Math.min(free,batch.size-batch.used)
      const j=split(batch,batch.used+take)-split(batch,batch.used)
      terminals[0].waiting-=j
      terminals[1].waiting-=take-j
      batch.used+=take
      free-=take
      if(batch.used===batch.size) head++
    }
    const junner=terminals[0].waiting,one=terminals[1].waiting,waiting=junner+one
    profile.push({minute,arrivals,served:before-waiting,waiting,junner,one})
  }
  // Find the final place needed by each stop without simulating a long tail.
  // Continue the same service, with no new arrivals after the window.
  const capacity=places(minutes)
  let previous=capacity
  for(const batch of queue.slice(head)){
    const {size,junner,used}=batch
    const one=size-junner
    // Invert the rounding in split(). Junner receives exact half-seat ties.
    const last=[junner?Math.ceil(size*(junner-.5)/junner):0,one?Math.floor(size*(one-.5)/one)+1:0]
    last.forEach((seat,i)=>{
      if(seat>used) terminals[i].clearance=c.rate?departure(previous+seat-used)-minutes:null
    })
    previous+=size-used
  }
  for(const s of terminals){
    s.served=s.arrived-s.waiting
    s.unlanded=s.ferryDemand-s.landed
  }
  const sum=key=>terminals[0][key]+terminals[1][key]
  const waiting=sum('waiting'),clearance=waiting&&!c.rate?null:Math.max(...terminals.map(s=>s.clearance))
  // Road transport is an alternative for the same demand, never extra riders.
  const carSeats=Math.floor(c.cars*Math.round(c.occupancy*10)/10),busSeats=c.buses*c.seats*c.turns
  return {people:c.people,trips,demand,peak,minutes,needed:Math.ceil(peak/c.hours),capacity,
    ferryDemand,local:peak-ferryDemand,landed:sum('landed'),arrived:sum('arrived'),
    served:sum('served'),waiting,unlanded:sum('unlanded'),maxQueue,clearance,
    carSeats,busSeats,road:carSeats+busSeats,terminals,profile}
}
