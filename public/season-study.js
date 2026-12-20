import {ferryRuns,crossingMinutes} from './island-ferries.js'
import {busRuns,busDispatcher} from './island-buses.js'
import {serviceCapacity} from './peak-service.js'

// Synthetic season starting on a Monday. Counts describe requests, never bookings.
export const seasonFields = {
 'Visitors':[
  ['residents','People here at the start',2200,0,50000],
  ['foot','Peak daily requests on foot',2750,0,20000],
  ['cars','Peak daily requests with cars',490,0,3000],
  ['occupants','People per car including driver',3,1,8],
  ['start','First day as % of peak demand',22,0,100],
  ['build','Days to build up',14,1,20],
  ['dayShare','Day visitors (%)',25,0,100,0.1],
  ['nights','Average nights for other visitors',8,1,28,0.1],
  ['local','Residents and staying guests taking a local bus outing (%)',2,0,100,0.1]
 ],
 'Ferries':[
  ['junner','On foot via Junner Street (%)',56,0,100],
  ['walk','Of those, walking onto a vehicle ferry (%)',8,0,100],
  ['flyer','People per Flyer crossing',150,0,500],
  ['yalingbila','People per Yalingbila crossing',198,0,198],
  ['deck','Car deck available for cars (%)',90,0,100],
  ['reliefWindow','When extra ferries run','peak',{peak:'Peak week only',all:'Every day',day:'Event or fault day only'}],
  ['extraCar','Extra vehicle round trips',0,0,4],
  ['extraJunner','Extra Junner passenger round trips',0,0,4],
  ['extraOne','Extra One Mile round trips',0,0,4]
 ],
 'Connections':[
  ['calendar','Timetable', 'summer', {summer:'Summer school holidays',school:'Other school holidays',ordinary:'School term'}],
  ['bus','Foot arrivals taking a beach bus (%)',26,0,100],
  ['amity','Beach bus riders going to Amity (%)',14,0,100],
  ['seats','Places per bus',50,1,120],
  ['extras','Extra buses per busy 880 run',1,0,8],
  ['dispatch','When to send duplicate buses','fixed',{fixed:'Every busy run',queue:'Only for waiting riders'}],
  ['limit','Spare buses available for duplicates',6,0,30],
  ['change','Minutes to change at a landing',5,1,60],
  ['rail','Other foot arrivals using proposed Mallon loop (%)',0,0,100]
 ],
 'Events & faults':[
  ['day','Day of event or breakdown',20,1,28],
  ['venue','Event location','880',{'880':'Point Lookout','881':'Amity'}],
  ['newCrowd','Extra visitors from Cleveland by ferry and bus',0,0,5000],
  ['here','Event bus riders already on the island',0,0,5000],
  ['finish','Event ends (hour, 24-hour clock)',16,12,21],
  ['reserved','Spare buses unavailable for public runs on event day',0,0,30],
  ['loss','Ferry out of service','none',{none:'No ferry fault',junner:'Yalingbila',one:'Flyer',minjerribah:'Minjerribah',breeze:'Sea Breeze',extra:'Relief vessels'}],
  ['broken','Buses out of service',0,0,12],
  ['hour','Breakdown starts (hour)',13,4,21],
  ['duration','Hours out of service that day',5,1,20]
 ]
}
export const seasonDefaults=Object.fromEntries(Object.values(seasonFields).flat().map(([k,,v])=>[k,v]))
const DAY=1440
const part=(n,p)=>Math.round(n*p/100)
const arrivals=[[275,4],[335,6],[390,13],[450,18],[525,17],[600,13],[680,9],[750,7],[825,6],[905,4],[980,3]]
const returns=[[390,4],[520,6],[650,10],[735,11],[815,17],[905,23],[980,18],[1035,8],[1070,3]]
// Cumulative rounding conserves each group, including the last person.
function spread(n,weights,send){
 let total=0,used=0
 for(const [time,share] of weights){
  total+=share
  const count=part(n,total)-used
  if(count>0)send(time,count)
  used+=count
 }
}
function validate(c){
 for(const [key,label,,min,max,step=1] of Object.values(seasonFields).flat()){
  const v=c[key]
  if(typeof min==='object'? !Object.hasOwn(min,v) :
    !Number.isFinite(v)||v<min||v>max||Math.abs(v/step-Math.round(v/step))>1e-7)throw RangeError(label)
 }
}
function queue(){
 return {groups:[],size:0}
}
function add(q,group){
 if(group.n>0){
  q.size+=group.n
  q.groups.push(group)
 }
}
function board(q,places,send){
 const used=Math.min(q.size,places)
 let left=used
 while(left>0){
  const g=q.groups[0]
  const n=Math.min(g.n,left)
  send({...g,n})
  g.n-=n
  left-=n
  q.size-=n
  if(!g.n)q.groups.shift()
 }
 return used
}
const channels=['junner','one','walk','car']
const lines=()=>Object.fromEntries(channels.map(k=>[k,queue()]))
const pressure=()=>({boarded:0,missed:0,longest:0,worst:null,am:null,pm:null,waiting:0})
const counts=()=>({people:0,cars:0})
function tally(lines,occupants){
 return {people:lines.one.size+lines.junner.size+lines.walk.size+lines.car.size*occupants,cars:lines.car.size}
}
export function runSeason(options={},fleet={},dates=null){
 const c={...seasonDefaults,...options}
 validate(c)
 const service=serviceCapacity(fleet)
 const count=dates?.length??28,days=[], guests=Array(count).fill(0)
 const fromMain=lines(),toMain=lines(),pods=queue()
 const buses=Object.fromEntries(['880','881'].flatMap(route=>['junner','one','back'].map(end=>[route+end,queue()])))
 // Delayed transfers and returns survive midnight. A visit can only be booked
 // after its actual arrival, so a full ferry cannot create a phantom return.
 const calendar=new Map()
 let people=c.residents,cars=0
 let away=0,workers=0
 for(let index=0;index<count;index++){
  const date=dates?.[index]
  const start=index*DAY,weekday=date?.weekday??index%7,special=date?date.event:index+1===c.day
  const lossStart=c.hour*60,lossEnd=lossStart+c.duration*60
  const level=c.start+(100-c.start)*Math.min(1,index/c.build,(27-index)/(21-c.build))
  const foot=date?date.footDay+date.footStay:part(c.foot,level),vehicles=date?date.carDay+date.carStay:part(c.cars,level),event=special?c.newCrowd:0
  // A resident can commute only once and must have made it home first.
  const commutes=date?.commutes??0
  const outward=Math.min(c.residents-away,part(commutes,c.residentShare??50))
  const inward=commutes-part(commutes,c.residentShare??50)
  const available=c.residents-away-outward+guests[index],here=special?Math.min(available,c.here):0
  const local=part(available-here,c.local)
  const d={day:index+1,weekday,open:people,openCars:cars,peak:people,peakAt:0,
    demand:{people:foot+vehicles*c.occupants+event,cars:vehicles},event,here,local,
    in:counts(),out:counts(),toward:pressure(),back:pressure(),pod:pressure(),
    localUnserved:0,localStranded:0,eventMissed:0,eventLate:0,ferries:[],runs:[],incoming:tally(fromMain,c.occupants),
    outgoing:tally(toMain,c.occupants),busDemand:0,podDemand:0,localRides:0}
  d.occupants=c.occupants
  d.localPool=available-here
  d.commute={outward,inward,missed:commutes-outward-inward,legs:0}
  days.push(d)
  function ready(at,q,g){
   if(!g.n)return
   const stamp=start+at+((q===fromMain.car||q===toMain.car)?20:0)
   if(!calendar.has(stamp))calendar.set(stamp,[])
   calendar.get(stamp).push({q,g:{...g,stamp,missed:false}})
  }
  function request(n,channel,isEvent=false,dayTrip){
   spread(n,isEvent?[[335,20],[390,40],[450,40]]:arrivals,(at,n)=>ready(at,fromMain[channel],{n,channel,event:isEvent,dayTrip}))
  }
  function book(walking,driving,dayTrip){
   const j=part(walking,c.junner),walk=part(j,c.walk)
   request(j-walk,'junner',false,dayTrip)
   request(walking-j,'one',false,dayTrip)
   request(walk,'walk',false,dayTrip)
   request(driving,'car',false,dayTrip)
  }
  if(date){
   book(date.footDay,date.carDay,true)
   book(date.footStay,date.carStay,false)
   for(const [q,total,commute] of [[fromMain,inward,'work'],[toMain,outward,'home']]){
    const first=part(total,c.junner)
    for(const [channel,num] of [['junner',first],['one',total-first]]){
     spread(num,[[275,20],[335,35],[395,30],[455,15]],(at,n)=>ready(at,q[channel],{channel,n,commute}))
    }
   }
  }else book(foot,vehicles)
  request(part(event,c.junner),'junner',true)
  request(event-part(event,c.junner),'one',true)
  const allocated=new Map()
  function beach(g,at){
   const amity=g.event?(c.venue==='881'?g.n:0):rounded('amity-'+g.port,g.n,c.amity/100)
   for(const [route,n] of [['881',amity],['880',g.n-amity]]){
    ready(at,buses[route+g.port],{...g,n,route})
   }
  }
  function outings(n,event){
   const first=part(n,c.junner)
   spread(first,[[425,25],[480,45],[550,30]],(at,n)=>beach({n,local:true,port:'junner',event},at))
   spread(n-first,[[430,25],[485,45],[555,30]],(at,n)=>beach({n,local:true,port:'one',event},at))
  }
  outings(local,false)
  outings(here,true)
  // Carry fractional remainders between batches. Small train loads must
  // have the same stay and departure profile as a full boat.
  function rounded(key,n,rate){
   const exact=n*rate+(allocated.get(key)||0)
   const count=Math.round(exact)
   allocated.set(key,exact-count)
   return count
  }
  function visit(g,at){
   const mode=g.route||(g.pod?'rail':g.channel)

   const q=g.route?buses[g.route+'back']:g.pod?pods:toMain[g.channel]
   const schedule=(n,nights)=>{
    if(!n)return
    // Only whole free days count towards local outings. No double counting
    // check-in, check-out, event guests or people stuck in transfer queues.
    if(!g.local)for(let i=index+1;i<Math.min(count,index+nights);i++)guests[i]+=n*(g.channel==='car'?c.occupants:1)
    const key=mode+'-'+nights
    let rest=n,remaining=100
    for(const [time,share] of g.event?[[c.finish*60,100]]:returns){
     const size=remaining===share?rest:rounded(key+'-'+time,rest,share/remaining)
     rest-=size
     remaining-=share
     if(size<=0)continue
     const when=Math.max(nights*DAY+time,at+(g.event?0:120))
     ready(when,q,{...g,n:size,returning:true})
    }
   }
   const today=g.local||g.event||g.dayTrip?g.n:g.dayTrip===false?0:rounded(mode+'-day',g.n,c.dayShare/100)
   const over=g.n-today,base=Math.floor(c.nights),long=rounded(mode+'-long',over,c.nights-base)
   schedule(today,0)
   schedule(over-long,base)
   schedule(long,base+1)
  }
  function land(g,at){
   if(g.channel==='car')return visit(g,at)
   const ride=g.event?g.n:rounded(g.channel+'-bus',g.n,c.bus/100),rail=rounded(g.channel+'-rail',g.n-ride,c.rail/100)
   const group={...g,port:g.channel==='one'?'one':'junner'}
   beach({...group,n:ride},at+c.change)
   ready(at+c.change,pods,{...group,n:rail,pod:true})
   visit({...group,n:g.n-ride-rail},at)
  }
  const timetable=new Map()
  function on(at,fn){
   if(!timetable.has(at))timetable.set(at,[])
   timetable.get(at).push(fn)
  }
  const outage=special?{lossStart,lossEnd}:{}
  const peakWeek=date?.peakWeek??(index>=c.build&&index<c.build+7)
  const extras=c.reliefWindow==='all'||(c.reliefWindow==='day'?special:peakWeek)
  const ferries=ferryRuns({...c,weekday,holiday:date?.holiday,christmas:date?.date==='2025-12-25',summer:(date?.calendar??c.calendar)==='summer',...outage,
   ...(!extras?{extraCar:0,extraJunner:0,extraOne:0}:{})})
  for(const run of ferries){
   const slots=run.cancelled?0:Math.floor(run.slots*c.deck/100)
   const capacity=run.cancelled?0:run.seats
   const crossing=crossingMinutes(run)
   const row={...run,leave:run.arrive-crossing,capacity,spaces:slots}
   d.ferries.push(row)
   function load(lines,inbound){
    const groups=[]
    const cars=run.vehicle?board(lines.car,Math.min(slots,Math.floor(capacity/c.occupants)),g=>groups.push(g)):0
    const occupied=cars*c.occupants
    const q=lines[run.vehicle?'walk':run.port]
    const foot=board(q,capacity-occupied,g=>groups.push(g))
    let commuting=0
    for(const g of groups){
     if(!g.commute){
      if(inbound)land(g,run.arrive)
      continue
     }
     commuting+=g.n
     d.commute.legs+=g.n
     if(!inbound){
      if(g.commute==='home')away+=g.n
      else workers-=g.n
     }
     if(!g.returning){
      const q=(inbound?toMain:fromMain)[g.channel]
      spread(g.n,[[880,20],[955,35],[1015,30],[1075,15]],(at,n)=>ready(at,q,{...g,n,returning:true}))
     }
    }
    return {people:occupied+foot,cars,commuting,returnHome:groups.reduce((t,g)=>t+(g.commute==='home'?g.n:0),0),waiting:q.size+(run.vehicle?lines.car.size*c.occupants:0),
      waitingCars:run.vehicle?lines.car.size:0}
   }
   on(row.leave,()=>{row.in=load(fromMain,true)})
   on(run.arrive,()=>{
    d.in.people+=row.in.people
    d.in.cars+=row.in.cars
    away-=row.in.returnHome
    workers+=row.in.commuting-row.in.returnHome
    people+=row.in.people
    cars+=row.in.cars
    if(people>d.peak){d.peak=people;d.peakAt=run.arrive}
   })
   on(run.depart,()=>{
    row.out=load(toMain,false)
    d.out.people+=row.out.people
    d.out.cars+=row.out.cars
    people-=row.out.people
    cars-=row.out.cars
    if(cars<0||workers<0||away<0||people<c.residents-away+workers+cars*c.occupants)throw Error('Departure exceeds island stock')
   })
  }
  const roster={limit:Math.max(0,c.limit-(special?c.reserved:0)),loss:c.broken,...outage}
  const dispatch=busDispatcher(roster)
  const road=busRuns({holiday:weekday>=5||date?.holiday||(date?.calendar??c.calendar)!=='ordinary',christmas:date?.date==='2025-12-25',extras:c.extras,...roster})
  // A spectator can only use a bus which reaches the venue before it closes.
  // After the last feasible connection, a stranded visitor heads home from
  // that landing. A local who never boarded can cancel the outing.
  const cutoffs={junner:0,one:0}
  if(special&&(event||here)){
   for(const r of road)if(r.out&&r.route===c.venue&&r.buses&&r.beach<c.finish*60){
    for(const stop of r.stops)cutoffs[stop.port]=Math.max(cutoffs[stop.port],stop.at)
   }
  }
  function measure(q,stat,at,site){
   if(!q.size)return
   // A queue can span many departures. Count an unsuccessful first attempt
   // only once for each leg, even when the next bus is full as well.
   for(let j=q.groups.length-1;j>=0&&!q.groups[j].missed;j--){
    const g=q.groups[j]
    stat.missed+=g.n
    g.missed=true
   }
   for(const key of ['worst',at<720?'am':'pm']){
    if(!stat[key]||stat[key].n<q.size)stat[key]={n:q.size,at,site}
   }
  }
  for(const run of road){
   const row={...run,capacity:run.buses*c.seats,boarded:0,calls:[]}
   d.runs.push(row)
   const calls=run.out?run.stops:[{port:run.route==='880'?'point':'amity',at:run.beach}]
   for(const {at,port} of calls)on(at,()=>{
    const q=buses[run.route+(run.out?port:'back')],stat=run.out?d.toward:d.back
    if(!row.calls.length&&c.dispatch==='queue'){
     // At the first stop count visible riders at both landings. Subtract
     // seats already headed to the second stop on preceding through buses.
     let demand=q.size
     const next=run.out&&run.stops[1]
     if(next){
      const due=d.runs.filter(other=>other.out&&other.route===run.route&&other.calls.length===1&&
       other.stops[1]?.port===next.port&&other.stops[1].at>=at)
      const free=due.reduce((sum,other)=>sum+other.capacity-other.boarded,0)
      demand+=Math.max(0,buses[run.route+next.port].size-free)
     }
     const wanted=Math.max(0,Math.ceil(demand/c.seats)-1)
     dispatch(row,Math.min(run.planned-1,wanted))
     row.capacity=row.buses*c.seats
    }
    const free=row.capacity-row.boarded
    const used=board(q,free,g=>{
     stat.longest=Math.max(stat.longest,start+at-g.stamp)
     if(g.local)d.localRides+=g.n
     if(run.out)visit(g,run.beach)
     else if(!g.local){
      const arrival=run.stops.find(stop=>stop.port===g.port).at
      ready(arrival+c.change,toMain[g.channel],g)
     }
    })
    row.boarded+=used
    stat.boarded+=used
    row.calls.push({port,at,free,used,left:q.size})
    measure(q,stat,at,run.route+' '+port)
   })
  }
  // One shared load per circuit for both landings and both directions.
  const gap=service.gap,ride=Math.max(1,Math.ceil((service.circuit-service.service)/60)||1)
  let elapsed=0
  for(let minute=0;minute<DAY;minute++){
   const stamp=start+minute
   for(const {q,g} of calendar.get(stamp)||[]){
    if(g.commute&&q===fromMain[g.channel])d.demand.people+=g.n
    if(q===pods)d.podDemand+=g.n
    else if(g.route&&q!==toMain[g.channel])d.busDemand+=g.n
    if(g.event&&!g.returning&&q===fromMain[g.channel]&&minute>cutoffs[g.channel]-crossingMinutes({port:g.channel})-c.change){
     d.eventMissed+=g.n
    }else if(g.event&&!g.returning&&g.route&&minute>cutoffs[g.port]){
     missEvent(g,minute)
    }else add(q,g)
   }
   calendar.delete(stamp)
   for(const fn of timetable.get(minute)||[])fn()
   if(date&&minute===720){
    for(const group of [fromMain,toMain])for(const key of ['one','junner']){
     const q=group[key]
     q.groups=q.groups.filter(g=>{
      if(!g.commute||g.returning)return true
      q.size-=g.n
      if(group===fromMain)d.demand.people-=g.n
      d.commute.missed+=g.n
      return false
     })
    }
   }
   if(special&&(event||here))for(const port of ['junner','one']){
    if(minute===cutoffs[port]-crossingMinutes({port})-c.change)expireEvent(fromMain[port],minute,true)
    if(minute===cutoffs[port])expireEvent(buses[c.venue+port],minute,false)
   }
   if(minute>=270&&minute<=1290&&service.rate){
    elapsed+=60
    const trains=Math.floor(elapsed/gap)
    elapsed-=trains*gap
    if(trains){
     const places=trains*service.seats*(fleet.tracks??1)
     d.pod.boarded+=board(pods,places,g=>{
      d.pod.longest=Math.max(d.pod.longest,stamp-g.stamp)
      if(g.returning)ready(minute+ride+c.change,toMain[g.channel],g)
      else visit(g,minute+ride)
     })
     measure(pods,d.pod,minute,'Mallon loop')
    }
   }
  }
  // Event-only demand expires in Cleveland. People who did cross still need
  // a way home. Local outings have a one-day window for the return journey.
  function missEvent(g,minute){
   d.eventLate+=g.n
   if(g.local)d.localUnserved+=g.n
   else ready(minute+c.change,toMain[g.channel],{...g,returning:true})
  }
  function expireEvent(q,minute,mainland){
   q.groups=q.groups.filter(g=>{
    if(!g.event)return true
    if(mainland)d.eventMissed+=g.n
    else missEvent(g,minute)
    q.size-=g.n
    return false
   })
  }
  for(const [key,q] of Object.entries(buses)){
   const stat=key.endsWith('back')?d.back:d.toward
   stat.waiting+=q.size
   q.groups=q.groups.filter(g=>{
    if(!g.local)return true
    d.localUnserved+=g.n
    if(g.returning)d.localStranded+=g.n
    q.size-=g.n
    return false
   })
  }
  d.pod.waiting=pods.size
  d.mainland=tally(fromMain,c.occupants)
  d.island=tally(toMain,c.occupants)
  d.close=people
  d.closeCars=cars
  d.visitorNights=people-c.residents+away-workers
  d.commute.away=away
  d.commute.workers=workers
  if(d.open+d.in.people-d.out.people!==people||d.openCars+d.in.cars-d.out.cars!==cars||
     d.incoming.people+d.demand.people!==d.in.people+d.mainland.people+d.eventMissed)
   throw Error('Passenger or vehicle balance failed')
 }
 const high=fn=>days.reduce((a,b)=>fn(a)>=fn(b)?a:b)
 return {days,service,peak:high(d=>d.peak),mostIn:high(d=>d.in.people),mostOut:high(d=>d.out.people)}
}
