import {networkView,yearView} from './growth-view.js'
import {phases,layout,trial,replay,journeyRequests} from './island-growth.js'
import {islandMap} from './growth-map.js'
import {showTrain} from './growth-train.js'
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
const worker=new Worker(new URL('./travel-year-worker.js',import.meta.url),{type:'module'})
let stage=[0],order=phases.north,timer,holiday,year,seq=0,job=0,loading=false,refresh,calculate
let selected=179,counts=[],last
const activeDay=()=>holiday||year?.days[selected]
const paint=islandMap(el('map'),id=>{el('to').value=id;route()})
for(const field of ['from','to']){
 for(const s of stops)el(field).add(new Option(s.name,s.id))
 el(field).onchange=route
}
for(const l of lines)el('target').add(new Option(l.name,l.id))
el('target').value=trial.target
el('from').value=4
el('to').value=7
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
function route(){
 const a=+el('from').value,b=+el('to').value
 const path=layout(stage).route(a,b)
 text('trip',!path?'No open path yet. Choose another line to connect these stops.':!path.length?'Choose two different stops.':
  fmt(path.reduce((s,l)=>s+l.metres,0)/1000)+' km · '+path.map(l=>lines[l.line].name+' to '+stop(l.to)).join(' → ')+'.')
 if(last)text('calls','All trains today · '+fmt(last.on[a])+' board at '+stop(a)+' and '+fmt(last.off[b])+' get off at '+stop(b)+'.')
 paint(stage,path,a,b)
 el('map').setAttribute('aria-label','Lines open · '+(stage.map(i=>lines[i].name).join(', ')||'none')+'. '+el('trip').textContent)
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
 el('controls').scrollIntoView({block:'start',behavior:'instant'})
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
const model=()=>Object.fromEntries(Object.keys(trial).map(k=>[k,value(k)]))
for(const k of Object.keys(trial))el(k).oninput=()=>{stopPlay();render()}
el('reset').onclick=()=>{
 stopPlay()
 for(const [k,v] of Object.entries(trial))el(k).value=v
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
function render(before=stage.slice(0,-1)){
 const d=activeDay(),c=model()
 el('stage').value=stage.length
 outputs()
 if(el('lines').firstChild!==buttons[order[0]])el('lines').replaceChildren(...order.map(i=>buttons[i]))
 for(const [i,b] of buttons.entries())b.setAttribute('aria-pressed',stage.includes(i))
 text('next',stage.length<8?'Open next line →':'Start from zero')
 text('summary',stage.length+' of 8 lines · '+new Set(stage.flatMap(i=>lines[i].stops)).size+' stops')
 showTrain(el('train'),c.carriages)
 text('size',c.carriages+(c.carriages===1?' pod':' pods')+' · '+(c.carriages*8)+' seats per train · '+fmt(2*(stage.length*c.sets+(stage.includes(c.target)?c.boost:0)))+' trains across open lines')
 if(!d){
  route()
  text('date','Preparing the travel year…')
  return
 }
 const trips=journeyRequests(d,c)
 const r=replay(stage,trips,c),prev=replay(before,trips,c)
 last=r
 route()
 const target=lines[c.target].name
 if(!c.boost)text('impact','Keep the other lines and charging power unchanged.')
 else if(!stage.includes(c.target))text('impact',target+' is closed. The extra trains stay parked.')
 else{
  const base=replay(stage,trips,{...c,boost:0})
  text('impact',target+' · '+signed(r.served-base.served)+' completed trips across the network with '+c.boost+' extra trains each way. The charging supply stays the same.')
 }
 const changed=stage.filter(id=>!before.includes(id)).map(i=>lines[i].name)
 const removed=before.filter(id=>!stage.includes(id)).map(i=>lines[i].name)
 const reason=[changed.length?'Opened '+changed.join(', '):'',removed.length?'Closed '+removed.join(', '):''].filter(Boolean).join(' · ')
 text('date',holiday?'Holiday trial · Day '+d.day:date(d.date))
 text('delta',(reason?reason+' · '+signed(r.served-prev.served)+' pod trips. ':'')+fmt(r.missing)+' have no route. '+fmt(r.late)+' cannot get seats in time.')
 text('ridden',fmt(r.served))
 text('other',fmt(r.missing+r.late))
 el('bar').style.setProperty('--served',(r.served/(r.asked||1)*100)+'%')
 el('bar').hidden=!r.asked
 counts=[r.served,r.missing+r.late]
 crowds()
 text('pool',fmt(r.asked)+' one-way requests. Pods carry '+fmt(r.servedBy.visitor)+' visitor trips, '+fmt(r.servedBy.commuter)+' commuter trips and '+fmt(r.servedBy.local)+' local trips. '+fmt(r.changes)+' changes of train. Each journey counts once, even with a change.')
 const q=r.queue
 const labels=order.map(id=>lines[id].name)
 const steps=order.map((id,i)=>{
  const shape=order.slice(0,i+1)
  const result=shape.join()===stage.join()?r:replay(shape,trips,c)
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
 text('pressure',q.n?'Largest booked queue · '+fmt(q.n)+' at '+stop(q.id)+' at '+clock(q.at)+'. Average wait across a whole pod journey · '+fmt(r.wait)+' min.':'No booked passengers waiting.')
 const table=el('table')
 table.innerHTML=r.lines.length?'<div><span>Line</span><span>Seats per hour each way</span><span>Boardings</span><span>Fullest train</span></div>':''
 for(const l of r.lines){
  const row=document.createElement('div')
  row.innerHTML='<span><i style="background:'+lines[l.id].colour+'"></i>'+l.name+'</span><span>'+fmt(l.rate)+'</span><span>'+fmt(l.boarded)+'</span><span>'+(l.hold||l.max+' / '+l.seats)+'</span>'
  table.append(row)
 }
 const tight=r.lines.slice().sort((a,b)=>b.denied-a.denied)[0]
 text('tight',!tight?'Open a line to test the service.':tight.denied?
  tight.name+' blocks the most journeys. '+fmt(tight.denied)+' requests fail here. '+(tight.hold==='Battery range'?'One run requires '+tight.need.toFixed(2)+' kWh per pod.':tight.hold||'Try assigning more trains to that line.'):
  'Every request with an open route can be booked. Rates are average places per hour in one direction.')
 annual(c)
}
function annual(c){
 clearTimeout(calculate)
 const id=++job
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
 if(i<0||i>364)return
 holiday=null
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
worker.onerror=()=>{text('pending','Could not load the calendar. Reload this page to try again.');text('date','Calendar unavailable')}
worker.onmessage=({data})=>{
 if(data.error){text('pending',data.error);text('annual',data.error);return}
 if(data.results){
  if(data.seq!==job||loading)return
  const sum=k=>data.results.reduce((t,d)=>t+d[k],0)
  text('annual','Same lines all year · '+fmt(sum('served'))+' of '+fmt(sum('asked'))+' requested trips fit. '+fmt(sum('missing'))+' have no route and '+fmt(sum('late'))+' miss the time limit or a seat.')
 }else if(data.seq===seq){
  loading=false
  year=data
  text('pending','')
  bars()
  select()
  render()
 }
}
export function useHoliday(day){holiday=day}
export function openStudy(hash){
 if(hash==='#year'){
  holiday=null
  render()
  requestAnimationFrame(()=>document.getElementById('year').scrollIntoView({behavior:'instant'}))
 }else render()
}
window.addEventListener('hashchange',()=>{stopPlay()})
compute()
