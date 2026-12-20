import {networkView,yearView} from './growth-view.js'
import {phases,layout,journeyRequests} from './island-growth.js'
import {dispatchPods,directRide,callDefaults} from './pod-dispatch.js'
import {rideControls} from './ride-controls.js'
import {rideDistances} from './ride-distances.js'
import {ridePlayback,stationHolds} from './ride-playback.js'
import {fastestExpress} from './express-ride.js'
import {vehicleQuotes} from './vehicle-quotes.js'
import {islandMap} from './growth-map.js'
import {showTrain} from './growth-train.js?v=road1'
import {layoutCrowd,drawTraveller,portraitSheet} from './traveller-sprites.js'

const root=document.getElementById('peak')
document.getElementById('g-network').innerHTML=networkView
document.getElementById('year').innerHTML=yearView
const el=k=>document.getElementById('g-'+k)
const fmt=n=>n.toLocaleString('en-AU',{maximumFractionDigits:1})
const date=s=>new Date(s+'T12:00:00').toLocaleDateString('en-AU',{day:'numeric',month:'short',year:'numeric',weekday:'short'})
const money=n=>'A$'+(n/1e6).toFixed(2)+'m'
const signed=n=>(n>0?'+':'')+fmt(n)
const clock=t=>[Math.floor(t/3600),Math.floor(t/60)%60].map(n=>String(n).padStart(2,'0')).join(':')
const value=k=>Number(el(k).value)
const text=(k,t)=>el(k).textContent=t
const metrics=(k,rows)=>el(k).innerHTML=rows.map(([t,n])=>'<div>'+t+'<b>'+fmt(n)+'</b></div>').join('')
const {stops,lines}=layout([])
const stop=id=>stops[id].name.split(' · ')[0].replace(' Street Park & Ride',' Street')
let worker
let stage=[0],order=phases.north,timer,holiday,year,seq=0,job=0,loading=false,refresh,calculate
let selected=179,counts=[],last
const activeDay=()=>holiday||year?.days[selected]
const paint=islandMap(el('map'),id=>{el('to').value=id;pick()})
const popular=[4,0,2,7,18,21,34]
const otherStops=stops.filter(s=>!popular.includes(s.id)).sort((a,b)=>a.name.localeCompare(b.name,'en-AU',{numeric:true}))
for(const field of ['from','to']){
 for(const [label,list] of [['Main stops',popular.map(id=>stops[id])],['Other stops',otherStops]]){
  const group=document.createElement('optgroup')
  group.label=label
  for(const s of list)group.append(new Option(s.name,s.id))
  el(field).append(group)
 }
 el(field).onchange=pick
}
el('from').value=4
el('to').value=0
const buttons=lines.map(l=>{
 const b=document.createElement('button')
 b.innerHTML='<i style="background:'+l.colour+'"></i>'+l.name
 b.onclick=()=>{
  stopPlay()
  const before=stage
  stage=stage.includes(l.id)?stage.filter(id=>id!==l.id):[...stage,l.id]
  render(before)
 }
 return b
})
let delayed
const ride=rideControls(el('ride'),()=>{
 stopPlay()
 clearTimeout(delayed)
 if(own&&!calls.length)route()
 delayed=setTimeout(()=>render(),own?70:160)
})
el('speed').append(document.getElementById('rc-main'))
const quotes=vehicleQuotes(el('quotes'))
const distances=rideDistances(el('distances'))
const playback=ridePlayback(el('playback'),paint)
let own=true,calls=[],requests=[],vehicle='road'
const presets=()=>({road:{seats:4,interval:30,battery:24,consumption:.35},rail:{seats:8,interval:30,battery:24,consumption:.35}})
let vehicles=presets()
const heading=()=>vehicle==='road'?'car':'pod'
function pick(){
 stopPlay()
 const from=value('from'),to=value('to'),c=model()
 if(own&&from!==to&&!directRide(stage,from,to,c)){
  const direct=directRide(phases.north,from,to,c)
  if(direct){
   const before=stage
   stage=[...new Set([...stage,...direct.path.map(e=>e.line)])]
   return render(before)
  }
 }
 route()
}
function selectVehicle(k){
 vehicle=k
 el('seats').max=k==='road'?4:8
 for(const [field,v] of Object.entries(vehicles[vehicle]))el(field).value=v
}
for(const key of ['road','rail'])el(key).onclick=()=>{
 stopPlay()
 selectVehicle(key)
 render()
}
function compareVehicles(c,r){
 const other=vehicle==='road'?'rail':'road'
 const both={[vehicle]:r,[other]:dispatchPods(stage,requests,{...c,...vehicles[other]})}
 el('versus').innerHTML=['road','rail'].map(key=>{
  const x=both[key],name=key==='road'?'Cars':'Rail pods'
  const duration=x.rides.reduce((s,t)=>s+t.n*(t.arrival-t.at),0)
  return '<div><b>'+name+' · '+vehicles[key].seats+' seats</b><br>'+(!x.asked?'Add a call or simulate a day.':fmt(x.pods)+' vehicles · '+fmt(x.served)+' served<br>'+(x.served?fmt(duration/x.served/60)+' min mean call to arrival':'No completed trips')+' · '+fmt(x.kWh)+' kWh')+'</div>'
 }).join('')
 quotes.update(both.road,both.rail,stage.reduce((s,id)=>s+lines[id].length,0))
}
const stamp=t=>clock(t)+':'+String(Math.floor(t%60)).padStart(2,'0')
const duration=t=>Math.floor(t/60)+'m '+String(Math.floor(t%60)).padStart(2,'0')+'s'
const km=m=>m>=1000?(m/1000).toFixed(2)+' km':fmt(m)+' m'
const atMinute=()=>el('at').valueAsNumber/60000
function choice(){
 stopPlay()
 own=this===el('ownmode')
 if(!own&&!holiday&&!year&&!loading)compute()
 render()
}
el('ownmode').onclick=el('daymode').onclick=choice
el('swap').onclick=()=>{
 const a=el('from').value
 el('from').value=el('to').value
 el('to').value=a
 route()
}
el('at').oninput=route
el('people').oninput=route
el('call').onclick=()=>{
 if(!el('at').checkValidity()||!el('people').checkValidity()){el('options').open=true;el('at').reportValidity()&&el('people').reportValidity();return}
 const from=value('from'),to=value('to')
 if(from===to)return text('feedback','Choose a different destination.')
 stopPlay()
 if(!directRide(stage,from,to,model()))pick()
 calls.push({at:atMinute(),by:1440,n:value('people'),from,to,kind:'local'})
 render()
 const trip=last.rides.find(r=>r.at===atMinute()*60&&r.from===from&&r.to===to)
 if(trip){
  if(matchMedia('(max-width:850px)').matches)el('map').scrollIntoView({block:'center',behavior:'instant'})
  playback.start(trip.leave)
 }
}
el('clear').onclick=()=>{stopPlay();calls=[];render()}
function preview(from,to,c){
 if(!el('at').checkValidity())return null
 const at=atMinute()
 const probe={at,by:1440,from,to,kind:'local',n:own&&el('people').checkValidity()?value('people'):1,probe:true}
 return dispatchPods(stage,[...requests.filter(r=>r.at<=at),probe],c).rides.find(r=>r.probe)
}
function route(){
 const a=value('from'),b=value('to'),c=model()
 const clear=directRide(stage,a,b,c)
 const booked=own&&last?.rides.find(t=>t.from===a&&t.to===b&&t.at===atMinute()*60)
 const test=booked||(clear&&preview(a,b,c))
 const trip=test||clear
 const path=trip?.path
 text('duration',test?duration(test.arrival-test.at):a===b?'Same stop':!trip?'No route':'Unavailable')
 el('trip').title=trip?trip.metres.toFixed(2)+' m · '+[stop(a),...path.map(e=>stop(e.to))].join(' → '):''
 text('trip',!trip?'Choose two connected stops':km(trip.metres)+' · '+(path.length===1?'Direct':(path.length-1)+(path.length===2?' intermediate stop':' intermediate stops')))
 text('preview',!trip?'':!test?'Check the pickup time, wait limit and battery.':
  'Arrive '+stamp(test.arrival)+' · '+fmt(test.peak)+' km/h peak · '+fmt(test.metres*3.6/(test.arrival-test.leave))+' km/h average. '+(test.leave>test.at+40?duration(test.leave-test.at-40)+' wait + ':'')+'40s boarding + '+duration(test.arrival-test.leave)+' ride.')
 text('call','Call a '+heading())
 el('call').disabled=a===b
 el('call').setAttribute('aria-label','Call a '+heading()+' from '+stop(a)+' to '+stop(b))
 if(own)text('feedback',booked?'Vehicle '+test.pod+' · '+test.n+' aboard · '+stop(a)+' to '+stop(b):'')
 if(last)text('calls',stop(a)+' · '+fmt(last.on[a])+' boarding. '+stop(b)+' · '+fmt(last.off[b])+' getting off.')
 paint(stage,path,a,b)
 el('map').setAttribute('aria-label','Lines open · '+(stage.map(i=>lines[i].name).join(', ')||'none')+'. '+el('trip').textContent)
}
function logCalls(r){
 const log=el('log')
 el('history').hidden=log.hidden=!own||!calls.length
 if(!own)return
 if(calls.length&&r.asked>r.served)text('feedback',fmt(r.served)+' of '+fmt(r.asked)+' served. Check the route and wait limit.')
 if(!calls.length)return
 log.innerHTML='<h3>Your calls</h3>'
 calls.forEach((call,i)=>{
  const {from,to,at,n}=call
  const b=document.createElement('button')
  b.textContent=clock(at*60)+' · '+stop(from)+' → '+stop(to)+' · '+n+' ×'
  b.setAttribute('aria-label','Remove call '+(i+1)+' · '+b.textContent)
  b.onclick=()=>{calls.splice(i,1);render()}
  log.append(b)
 })
 const list=document.createElement('ol')
 for(const trip of r.rides){
  const row=document.createElement('li')
  row.textContent='Vehicle '+trip.pod+' · '+trip.n+' aboard · '+stamp(trip.leave)+' '+stop(trip.from)+' → '+stamp(trip.arrival)+' '+stop(trip.to)+' · '+duration(trip.arrival-trip.at)+' from call'+(trip.emptyMetres?' · '+km(trip.emptyMetres)+' empty pickup':'')
  list.append(row)
 }
 log.append(list)
}
el('walk').oninput=()=>{outputs();towns(model())}
el('meet').onclick=()=>{
 stopPlay()
 own=true
 el('track').value='bays'
 el('from').value=21
 el('to').value=2
 el('at').value='08:00'
 el('wait').value=0
 if(value('battery')<10)el('battery').value=vehicles[vehicle].battery=10
 if(!value('power'))el('power').value=callDefaults.power
 if(!stage.includes(3))stage=[...stage,3]
 for(const [from,to] of [[21,2],[2,21]]){
  if(!calls.some(x=>x.at===480&&x.from===from&&x.to===to))calls.push({at:480,by:1440,kind:'local',from,to,n:1})
 }
 render(stage)
 playback.hold()
 el('map').scrollIntoView({block:'center'})
}
function towns(c){
 const all=phases.north
 const panel=el('towns')
 panel.innerHTML='<h3>Can we beat 15 minutes?</h3><p>All eight lines, no traffic. Both times include 40 seconds to board.</p>'
 const cards=document.createElement('div')
 cards.className='g-three'
 for(const [a,b,title] of [[4,7,'Dunwich → Amity'],[4,18,'Dunwich → Point Lookout'],[7,18,'Amity → Point Lookout']]){
  const trip=directRide(all,a,b,c),express=fastestExpress(a,b,c)
  const extra=40+60*value('walk'),seconds=trip.arrival+extra,fast=express.run+extra
  const card=document.createElement('button')
  card.innerHTML='<strong>'+title+'</strong><span>Each stop · '+(trip.metres/1000).toFixed(2)+' km <b>'+duration(seconds)+'</b></span><span>Bypass · '+(express.metres/1000).toFixed(2)+' km <b>'+duration(fast)+'</b></span><i style="--pace:'+Math.min(100,fast/18)+'%;--colour:'+(fast<900?'var(--aqua)':'var(--gold)')+'"></i><small>'+(!c.power||express.metres*c.consumption/1000>c.battery?'Power or range short':fast===900?'At target':duration(Math.abs(900-fast))+(fast<900?' under':' over'))+' · Try route ↑</small>'
  card.onclick=()=>{
   stopPlay()
   el('from').value=a
   el('to').value=b
   setStage(8)
   el('ticket').scrollIntoView({block:'center'})
  }
  cards.append(card)
 }
 panel.append(cards)
 const note=document.createElement('p')
 note.textContent='The centre mark is 15 minutes. Each option takes its fastest route. A bypass lets a vehicle keep moving on the same line. Select a trip to try it with traffic and station stops. The extra minutes below apply to this comparison only.'
 panel.append(note)
}
function stopPlay(){
 clearInterval(timer)
 timer=null
 text('play','Play stages')
}
function setStage(n){
 const before=stage
 stage=order.slice(0,n)
 render(before)
}
el('next').onclick=()=>{
 stopPlay()
 const id=order.find(i=>!stage.includes(i))
 const prev=stage
 stage=id==null?[]:[...stage,id]
 render(prev)
}
el('play').onclick=()=>{
 if(timer){stopPlay();return render()}
 if(stage.length===8)setStage(0)
 text('play','Pause')
 const overview=!own&&matchMedia('(max-width:850px)').matches?'counts':'plan'
 el(overview).scrollIntoView({block:'start',behavior:'instant'})
 timer=setInterval(()=>{
  const prev=stage
  stage=[...stage,order.find(i=>!stage.includes(i))]
  render(prev)
  if(stage.length===8){stopPlay();annual(model())}
 },2400)
}
el('stage').oninput=()=>{stopPlay();setStage(value('stage'))}
el('order').onchange=()=>{
 stopPlay()
 order=phases[el('order').value]
 setStage(Math.max(2,stage.length))
}
const model=()=>({...ride.read(),...vehicles[vehicle],...Object.fromEntries(['power','wait','local','share'].map(k=>[k,value(k)])),track:el('track').value})
for(const k of ['seats','battery','interval','consumption'])el(k).oninput=()=>{stopPlay();vehicles[vehicle][k]=value(k);render()}
for(const k of ['power','wait','local','share','track'])el(k).oninput=()=>{stopPlay();render()}
el('reset').onclick=()=>{
 stopPlay()
 ride.reset()
 for(const [k,v] of Object.entries(callDefaults))if(el(k))el(k).value=v
 vehicles=presets()
 selectVehicle('road')
 own=true
 calls=[]
 el('at').value='09:00'
 el('people').value=1
 el('walk').value=0
 el('from').value=4
 el('to').value=0
 el('order').value='north'
 order=phases.north
 setStage(1)
}
function outputs(){
 for(const o of root.querySelectorAll('output'))o.value=fmt(document.getElementById(o.getAttribute('for')).valueAsNumber)
}
function crowds(){
 if(!portraitSheet.naturalWidth||!counts.length)return
 const total=counts[0]+counts[1]
 const group=Math.max(1,Math.ceil(total/160))
 const icons=counts.map(n=>Math.ceil(n/group))
 const reference=Math.max(12,Math.ceil(total/group))
 el('crowds').querySelectorAll('canvas').forEach((canvas,i)=>{
  canvas.width=2*canvas.clientWidth
  canvas.height=2*canvas.clientHeight
  const ctx=canvas.getContext('2d')
  for(const p of layoutCrowd(canvas,icons[i],reference))drawTraveller(ctx,p)
 })
 text('legend',group===1?'One figure per requested journey.':'Each figure represents up to '+group+' one-way journeys. Both crowds use the same scale.')
}
portraitSheet.addEventListener('load',crowds)
new ResizeObserver(crowds).observe(el('crowds'))
// Put the controls for the active task beside the moving map.
function arrange(){
 const main=el('main'),simulation=el('simulation')
 const front=el(own?'ticket':'plan')
 if(main.firstElementChild===front)return
 main.prepend(front)
 simulation.prepend(el(own?'plan':'ticket'))
 simulation.classList.toggle('grow-grid',!own)
 el(own?'race':'main').after(simulation)
 text('title',own?'Where would you like to go?':'How many trips could the network handle?')
}
function render(before=stage){
 arrange()
 clearTimeout(delayed)
 const d=activeDay(),c=model()
 if(!construction.hidden&&fleetPanel)fleetPanel.then(update=>update(stage)).catch(()=>{})
 el('stage').value=stage.length
 outputs()
 if(el('lines').firstChild!==buttons[order[0]])el('lines').replaceChildren(...order.map(i=>buttons[i]))
 for(const [i,b] of buttons.entries())b.setAttribute('aria-pressed',stage.includes(i))
 text('next',stage.length<8?'Open next line →':'Start from zero')
 text('summary',stage.length+' of 8 lines · '+new Set(stage.flatMap(i=>lines[i].stops)).size+' stops')
 el('daymode').setAttribute('aria-pressed',!own)
 el('ownmode').setAttribute('aria-pressed',own)
 el('custom').hidden=!own
 el('calendar').hidden=el('shares').hidden=own
 const shared=c.track==='bays'
 text('tracktip',shared?'One vehicle at a time between stations. Others pull aside to pass.':'Each direction has its own lane.')
 text('scenario',own?'Choosing a distant stop opens the lines you need.':c.seats+'-seat '+heading()+' · '+c.speed+' km/h limit · Same requests at every stage.')
 el('counts').hidden=el('passengers').hidden=own&&!calls.length
 el('road').setAttribute('aria-pressed',vehicle==='road')
 el('rail').setAttribute('aria-pressed',vehicle==='rail')
 el('interval').disabled=shared
 showTrain(el('train'),1,vehicle)
 text('size',(vehicle==='road'?'Self-driving electric car':'Rail pod')+' · '+c.seats+' seats · on demand')
 distances.update(stage,c)
 towns(c)
 if(!d&&!own){
  el('counts').hidden=el('passengers').hidden=el('history').hidden=true
  playback.update(stage,null)
  requests=[]
  last=null
  route()
  text('date','Preparing the travel year…')
  text('preview','Preparing the day’s trips…')
  return
 }
 requests=own?calls:journeyRequests(d,c)
 const results=new Map()
 function simulate(ids){
  const k=ids.slice().sort().join()
  if(!results.has(k))results.set(k,dispatchPods(ids,requests,c))
  return results.get(k)
 }
 const r=simulate(stage),prev=simulate(before)
 last=r
 route()
 playback.update(stage,r)
 logCalls(r)
 compareVehicles(c,r)
 metrics('fleet',[[vehicle==='road'?'Cars needed':'Pods needed',r.pods],['Loaded trips',r.rides.length],['Empty km',r.emptyMetres/1000],['Grid kWh',r.kWh]])
 text('pressure',r.rides.length?'Reused a vehicle '+fmt(r.rides.length-r.pods)+' times. Average pickup wait '+fmt(r.wait)+' min, longest '+fmt(r.longest)+' min. Add 40 seconds to board.':'No calls served. Vehicles stay parked.')
 const alternative=dispatchPods(stage,requests,{...c,track:shared?'twin':'bays'})
 text('compare', (shared?'Separate lanes':'Passing bays instead')+' · '+signed(alternative.served-r.served)+' passenger trips, '+signed(alternative.pods-r.pods)+' vehicles and '+signed(alternative.wait-r.wait)+' min average wait for riders served.')
 const holds=stationHolds(r.rides)
 text('holds',holds.count?fmt(holds.count)+(holds.count===1?' stop':' stops')+' to let traffic pass. Peak at '+stop(holds.id)+' with '+holds.max+' waiting at once.':'No vehicles wait between sections in this run. Try sending one from Mallon and one from the airport at the same time.')
 const changed=stage.filter(id=>!before.includes(id)).map(i=>lines[i].name)
 const removed=before.filter(id=>!stage.includes(id)).map(i=>lines[i].name)
 const reason=[changed.length?'Opened '+changed.join(', '):'',removed.length?'Closed '+removed.join(', '):''].filter(Boolean).join(' · ')
 text('date',own?'Build the network':holiday?'Holiday trial · Day '+d.day:date(d.date))
 const unmet=[r.missing&&fmt(r.missing)+' without a route',r.late&&fmt(r.late)+' outside the time limit',r.limited&&fmt(r.limited)+' short of power or range'].filter(Boolean)
 text('delta',(reason?reason+' · '+signed(r.served-prev.served)+' passenger trips. ':'')+(unmet.length?unmet.join(' · '):r.asked?'All requested trips fit.':'No requests.'))
 text('ridden',fmt(r.served))
 text('other',fmt(r.missing+r.late+r.limited))
 el('bar').style.setProperty('--served',(r.served/(r.asked||1)*100)+'%')
 el('bar').hidden=!r.asked
 counts=[r.served,r.missing+r.late+r.limited]
 crowds()
 text('pool',fmt(r.asked)+' one-way passenger trips requested. '+(own?'Every call here comes from you.':fmt(r.servedBy.visitor)+' visitor trips, '+fmt(r.servedBy.commuter)+' commuter trips and '+fmt(r.servedBy.local)+' local trips served. Destinations are examples.'))
 const labels=order.map(id=>lines[id].name)
 const steps=order.map((id,i)=>{
  const shape=order.slice(0,i+1)
  const result=shape.join()===stage.join()?r:simulate(shape)
  const b=document.createElement('button')
  const title=(i+1)+' · '+labels[i]+' · '+fmt(result.served)+' trips'
  b.setAttribute('aria-pressed',shape.join()===stage.join())
  b.title=title
  b.setAttribute('aria-label',title)
  b.innerHTML='<strong>'+fmt(result.served)+'</strong><i style="height:'+Math.round(result.served/Math.max(1,r.asked)*70)+'px;background:'+lines[id].colour+'"></i><span>'+(i+1)+'</span>'
  b.onclick=()=>{stopPlay();setStage(i+1)}
  return b
 })
 el('steps').replaceChildren(...steps)
 text('steps-note', 'Completed trips as each line opens · '+el('order').selectedOptions[0].text+'. Select a bar to try that stage.')
 const initial=r.staged.map((n,i)=>({n,i})).filter(s=>s.n).sort((a,b)=>b.n-a.n)
 text('staging',initial.length?'Start the day with '+fmt(r.pods)+' charged vehicles. '+initial.map(s=>stop(s.i)+' × '+s.n).join(' · ')+'.':'No vehicles needed for the trips served.')
 const table=el('table')
 table.innerHTML=r.lines.length?'<div><span>Line</span><span>Riders</span><span>Loaded runs</span><span>Empty runs</span></div>':''
 for(const l of r.lines){
  const row=document.createElement('div')
  row.innerHTML='<span><i style="background:'+lines[l.id].colour+'"></i>'+l.name+'</span><span>'+fmt(l.riders)+'</span><span>'+fmt(l.loaded)+'</span><span>'+fmt(l.empty)+'</span>'
  table.append(row)
 }
 text('tight','A through trip counts once on each line it uses. Across the network, vehicles cover '+fmt(r.loadedMetres/1000)+' km with passengers and '+fmt(r.emptyMetres/1000)+' km going to collect them. Fleet size is an estimate for this demand and wait limit.')
 annual(c)
}
function annual(c){
 clearTimeout(calculate)
 const id=++job
 if(own){text('annual','');return}
 if(holiday){text('annual','This is a single day from the 28-day trial. Choose a calendar date for an annual comparison.');return}
 if(!year||loading||timer){text('annual','');return}
 text('annual','Checking all 365 days at this stage…')
 calculate=setTimeout(()=>worker.postMessage({model:c,active:stage,seq:id}),300)
}
const list=['Jul','Aug','Sep','Oct','Nov','Dec','Jan','Feb','Mar','Apr','May','Jun']
const average=arr=>Math.round(arr.reduce((n,d)=>n+d.peak,0)/arr.length)
const findDay=(arr,score)=>arr.reduce((a,b)=>score(a)>=score(b)?a:b)
function bars(){
 const {days,totals:t}=year
 const groups=list.map((name,i)=>{
  const slice=days.filter(d=>(+d.date.slice(5,7)+5)%12===i)
  return {name,slice,n:average(slice)}
 })
 const high=findDay(groups,d=>d.n),low=findDay(groups,d=>-d.n)
 text('range','Average daily high · '+low.name+' '+fmt(low.n)+' to '+high.name+' '+fmt(high.n)+' people')
 el('months').replaceChildren(...groups.map(m=>{
  const b=document.createElement('button')
  b.innerHTML='<i style="height:'+m.n/high.n*80+'%"></i><span>'+m.name+'</span>'
  b.title=m.name+' · '+fmt(m.n)+' people on average at the daily peak'
  b.setAttribute('aria-label',b.title)
  b.onclick=()=>choose(findDay(m.slice,d=>d.peak).day-1)
  return b
 }))
 metrics('ledger',[['Visits requested',t.visits],['Day visits',t.day],['Overnight visits',t.overnight],['Planned nights',t.nights]])
 text('money',money(t.spend)+' estimated at historical prices · '+money(t.travel)+' to reach the island and return · '+money(t.other)+' for everything else. The simulation counts '+fmt(t.visitorNights)+' visitor nights including delayed departures. Events are extra to the spending example.')
 text('check','Annual check · '+fmt(t.commuterLegs)+' resident and worker crossings. The 880 and 881 carry '+fmt(t.boardings)+' boardings in this model. Queensland recorded 364,054 on those routes in 2025–26. The 9% local outing default was chosen to approximate that total. Actual travel patterns remain uncertain.')
}
function select(){
 if(!year)return
 const d=year.days[selected]
 el('datepick').value=d.date
 el('day').value=d.day
 for(const [i,b] of [...el('months').children].entries())b.setAttribute('aria-pressed',i===(+d.date.slice(5,7)+5)%12)
 text('headline',date(d.date)+' · '+(d.holiday?'Public holiday':d.calendar==='ordinary'?'School term':'School holidays')+' · '+fmt(d.peak)+' people at the daily high. '+fmt(d.dayVisits)+' day trips and '+fmt(d.staying)+' overnight visits requested.')
 metrics('balance',[['Start',d.open],['Arrive',d.in.people],['Leave',d.out.people],['Here tonight',d.close]])
 text('buses',fmt(d.bus)+' bus boardings · '+fmt(d.commute.legs)+' commuter crossings · '+fmt(d.commute.missed)+' missed morning commutes. At close '+fmt(d.mainland.people)+' are waiting in Cleveland and '+fmt(d.island.people)+' at island ferries.')
}
function choose(i){
 stopPlay()
 if(!year||i<0||i>364)return
 holiday=null
 own=false
 selected=i
 select()
 if(el('incident').value)compute()
 render()
}
el('day').oninput=()=>choose(value('day')-1)
el('datepick').onchange=()=>{
 const i=year?.days.findIndex(d=>d.date===el('datepick').value)
 if(i>=0)choose(i)
}
for(const [id,fn] of [['high',d=>d.peak],['low',d=>-d.peak],['work',d=>d.commute.legs]]){
 el(id).onclick=()=>{if(year)choose(findDay(year.days,fn).day-1)}
}
const cases={relief:{reliefWindow:'day',extraJunner:2,extraOne:2,extraCar:2,extras:3},fault:{loss:'breeze',broken:2},event:{here:350,newCrowd:700,reserved:2}}
function compute(){
 if(!worker){
  worker=new Worker(new URL('./travel-year-worker.js',import.meta.url),{type:'module'})
  worker.onmessage=receive
  worker.onerror=()=>{text('pending','Could not load the calendar. Reload this page to try again.');text('date','Calendar unavailable')}
 }
 clearTimeout(refresh)
 clearTimeout(calculate)
 loading=true
 const k=el('base').value
 text('annual','Updating the calendar…')
 el('split').parentElement.hidden=k!=='abc'
 el('visits').parentElement.hidden=k!=='own'
 outputs()
 const visits=k==='abc'?Math.round(568000*value('split')/100):k==='own'?value('visits'):k==='past'?375000:420000
 text('source',k==='abc'?'Assumed split of the ABC total · '+fmt(visits)+' visits to Straddie. The other '+fmt(568000-visits)+' stay outside this model. The split assumes no overlap.':
  fmt(visits)+' requested visits · '+(k==='past'?'one third visit for the day. Other visits average 3.7 nights.':'38.3% day visits. Other visits average 3.4 nights.'))
 text('pending','Replaying a year of ferry and bus timetables…')
 const id=++seq
 const options={visits,local:value('busLocal'),bus:value('busFoot'),...(k==='past'?{nights:3.7,dayShare:100/3}:{}),peak:value('peak'),commutes:value('commutes'),residentShare:value('residentShare'),
  ...cases[el('incident').value],incident:el('incident').value?el('datepick').value:''}
 refresh=setTimeout(()=>worker.postMessage({options,seq:id}),120)
}
for(const k of ['split','visits','peak','commutes','residentShare','base','incident','busLocal','busFoot'])el(k).oninput=()=>{holiday=null;compute()}
function receive({data}){
 if(data.error){loading=false;text('pending',data.error);text('annual',data.error);return}
 if(data.results){
  if(data.seq!==job||loading)return
  const sum=k=>data.results.reduce((t,d)=>t+d[k],0)
  text('annual','Same lines all year · '+fmt(sum('served'))+' of '+fmt(sum('asked'))+' requested trips fit. '+fmt(sum('missing'))+' have no route and '+fmt(sum('late')+sum('limited'))+' miss the time or energy limit. Largest daily fleet estimate · '+fmt(Math.max(...data.results.map(d=>d.pods)))+' vehicles. Each day starts with fresh parking positions.')
 }else if(data.seq===seq){
  loading=false
  year=data
  text('pending','')
  bars()
  select()
  if(!own)render()
 }
}
export function useHoliday(day){holiday=day;own=false}
const construction=document.getElementById('borers')
let fleetPanel
export function openStudy(hash){
 construction.hidden=hash!=='#borers'
 el('network').hidden=hash!=='#peak'
 document.getElementById('year').hidden=hash!=='#year'
 if(hash==='#borers'){
  stopPlay()
  fleetPanel??=import('./borer-study.js').then(({fleetStudy})=>fleetStudy(construction))
  fleetPanel.then(update=>update(stage)).catch(()=>{construction.textContent='The fleet trial could not load. Refresh the page to try again.'})
  return
 }
 if(hash==='#year'){
  if(!year&&!loading)compute()
  own=false
  holiday=null
  render()
  requestAnimationFrame(()=>document.getElementById('traffic').scrollIntoView({behavior:'instant'}))
 }else render()
}
window.addEventListener('hashchange',()=>{stopPlay()})
