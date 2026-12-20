import {seasonDefaults,seasonFields,runSeason} from './season-study.js'
import {drawQueues} from './traveller-sprites.js'
import {fleetFields} from './peak-service.js'

const id=k=>document.getElementById(k)
const el=k=>id('season-'+k)
const fmt=n=>n.toLocaleString('en-AU',{maximumFractionDigits:1})
const clock=t=>[Math.floor(t/60),t%60].map(v=>String(v).padStart(2,'0')).join(':')
const sum=(items,key)=>items.reduce((n,row)=>n+row[key],0)
const names={one:'One Mile',junner:'Junner Street',amity:'Amity',point:'Point Lookout'}
const weekdays=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday']
const labels={base:'Holiday example',relief:'Two extra round trips per ferry service in week 3. Up to three extra buses per busy 880',event:'Day 20 · 700 visitors and 350 local riders leave Point Lookout at 16:00. Two spare buses are unavailable',fault:'Day 20 · Sea Breeze and two buses unavailable from 13:00 to 18:00'}
const cases={base:{},relief:{extraJunner:2,extraOne:2,extraCar:2,extras:3},
 event:{here:350,newCrowd:700,reserved:2},fault:{loss:'breeze',broken:2}}
let seasonPending=true,result,other,current,chosen=20,filter='toward',preset='base'
const fleet=Object.fromEntries(fleetFields.map(([k])=>[k,id('peak-form').elements.namedItem(k).valueAsNumber]))
const controls=new Map()
function pressed(parent,value){
 for(const b of el(parent).children)b.setAttribute('aria-pressed',b.value===value)
}
function model(scroll){
 const key=location.hash==='#mixed-trial'?'mixed-study':['#peak','#year','#borers'].includes(location.hash)?'peak':location.hash==='#mallon'?'mallon':'season'
 for(const tab of ['season','peak','mallon','mixed-study'])id(tab).hidden=key!==tab
 id('crowd').hidden=key!=='season'
 for(const link of id('study-tabs').children){
  if(link.hash===(key==='season'&&location.hash!=='#season'?'#traffic':location.hash))link.setAttribute('aria-current','page')
  else link.removeAttribute('aria-current')
 }
 if(key!=='peak')document.documentElement.classList.remove('travel-opening')
 if(scroll&&key==='season'&&seasonPending)calculate()
 if(key==='peak')import('./growth-panel.js').then(m=>{
  document.documentElement.classList.remove('travel-opening')
  if(!id('peak').hidden)m.openStudy(location.hash)
 }).catch(error=>{
  document.documentElement.classList.remove('travel-opening')
  id('g-network').hidden=false
  id('g-network').textContent='The travel simulation could not load. Refresh the page to try again.'
  console.error(error)
 })
 if((scroll||key==='peak')&&['#mixed-trial','#peak','#traffic','#mallon','#borers'].includes(location.hash))requestAnimationFrame(()=>id('traffic').scrollIntoView({behavior:'instant'}))
}
window.addEventListener('hashchange',()=>model(true))
function showGroup(name){
 pressed('edit',name)
 for(const {group,input} of controls.values())input.parentElement.hidden=group!==name
}
for(const [group,fields] of Object.entries(seasonFields)){
 const b=document.createElement('button')
 b.type='button'
 b.textContent=b.value=group
 b.onclick=()=>showGroup(group)
 el('edit').append(b)
 for(const [key,caption,,min,max,step=1] of fields){
  const label=document.createElement('label')
  const choices=typeof min==='object'
  const input=document.createElement(choices?'select':'input')
  if(choices){
   for(const [k,v] of Object.entries(min))input.add(new Option(v,k))
  }else Object.assign(input,{type:'number',min,max,step,required:true})
  input.name=key
  label.append(caption,input)
  el('fields').append(label)
  controls.set(key,{input,group,caption})
 }
}
function setup(name){
 preset=name
 const config={...seasonDefaults,...cases[name]}
 for(const [key,{input}] of controls)input.value=config[key]
 chosen=config.day
 showGroup('Visitors')
 calculate()
}
function calculate(){
 seasonPending=id('season').hidden
 if(seasonPending)return
 pressed('cases',preset)
 current={}
 el('error').textContent=''
 for(const [key,{input,caption,group}] of controls){
  if(!input.validity.valid){
   el('out').hidden=true
   el('error').textContent='Check '+caption+' under '+group+'. Enter '+input.min+' to '+input.max+'.'
   return
  }
  current[key]=input.type==='number'?input.valueAsNumber:input.value
 }
 result=runSeason(current,fleet)
 other=current.extras&&current.limit?runSeason({...current,dispatch:current.dispatch==='fixed'?'queue':'fixed'},fleet):null
 el('out').hidden=false
 const {mostIn,mostOut}=result
 el('case').textContent=(labels[preset]||'Your settings')+' · '+fmt(current.dayShare)+'% day visitors. Others stay '+fmt(current.nights)+' nights on average. These are assumptions.'
 el('records').textContent='Most in one day across four weeks · '+fmt(mostIn.in.people)+' arrived on day '+mostIn.day+' · '+fmt(mostOut.out.people)+' left on day '+mostOut.day+'.'
 drawChart()
}
let chart='population'
function drawChart(){
 const {days,peak}=result
 pressed('chart',chart)
 const population=chart==='population',crossings=chart==='crossings'
 const dataset=days.map(d=>population?[d.peak]:crossings?[d.in.people,d.out.people]:[d.toward.am?.n||0,d.back.pm?.n||0])
 const scale=Math.max(population?33000:1,Math.max(...dataset.flat())*1.08)
 const [a,b]=crossings?['arrived','left']:['waiting in the morning','waiting in the afternoon']
 el('high').innerHTML=population?'High of '+fmt(peak.peak)+' on day '+peak.day+' at '+clock(peak.peakAt)+'. Select a day. The dashed line marks 30,000 people.':
  '<b>First bar</b> · '+(crossings?'Arriving':'Morning to the beaches')+' &nbsp; <strong>Second bar</strong> · '+(crossings?'Leaving':'Afternoon to the ferries')+(crossings?' · People per day':' · Largest queue after a bus')
 el('bars').setAttribute('aria-label',population?'Highest population each day':crossings?'Daily arrivals and departures':'Daily morning and afternoon bus queues')
 el('bars').classList.toggle('paired',!population)
 el('bars').style.setProperty('--guide',(30000/scale*100)+'%')
 el('bars').replaceChildren(...days.map((d,i)=>{
  const button=document.createElement('button')
  button.value=d.day
  button.title='Day '+d.day+' · '+weekdays[d.weekday]+' · '+(population?fmt(d.peak)+' people at '+clock(d.peakAt):fmt(dataset[i][0])+' '+a+' · '+fmt(dataset[i][1])+' '+b)
  button.setAttribute('aria-label',button.title)
  for(const value of dataset[i]){
   const bar=document.createElement('i')
   bar.style.height=(value/scale*100)+'%'
   if(!value)bar.style.minHeight='0'
   button.append(bar)
  }
  button.onclick=()=>select(d.day)
  return button
 }))
 select(chosen)
}
for(const button of el('chart').children)button.onclick=()=>{chart=button.value;drawChart()}
function card(title,stat,side){
 const stop=stat[side]
 const [route,port]=stop?stop.site.split(' '):[]
 const line=stop?route+' at '+names[port]+' · '+clock(stop.at):'No queue after a scheduled run'
 return '<div><h3>'+title+'</h3><canvas class="season-people" aria-hidden="true"></canvas><strong>'+fmt(stop?.n||0)+' left waiting</strong><span>'+line+'</span><p>All day · '+fmt(stat.boarded)+' boarded. '+fmt(stat.missed)+' missed their first bus. '+fmt(stat.waiting)+' still needed a ride at close.</p></div>'
}
function select(day){
 chosen=day
 const d=result.days[day-1],c=current
 pressed('bars',String(day))
 el('prev').disabled=day===1
 el('next').disabled=day===28
 el('date').textContent=weekdays[d.weekday]+' · Day '+day+' of 28'
 el('today').textContent='High of '+fmt(d.peak)+' at '+clock(d.peakAt)+' · '+fmt(d.demand.people)+' new requests from Cleveland'
 el('balance').innerHTML=[['Start of day','',d.open],['Arrivals','+ ',d.in.people],['Departures','− ',d.out.people],['Here tonight','= ',d.close]].map(([label,sign,n])=>'<div>'+label+'<strong>'+sign+fmt(n)+'</strong></div>').join('')
 el('waits').innerHTML=card('Morning to the beaches',d.toward,'am')+card('Afternoon to the ferries',d.back,'pm')
 const sizes=[d.toward.am?.n||0,d.back.pm?.n||0]
 drawQueues(el('waits'),sizes)
 const tip=['Largest queue after a scheduled departure in each half of the day.']
 if(Math.max(...sizes)>1200)tip.push('Large crowds show one figure for every '+Math.ceil(Math.max(...sizes)/1200)+' people.')
 if(d.local||d.here)tip.push(fmt(d.local+d.here)+' people already here planned a bus outing.')
 if(d.localUnserved)tip.push(fmt(d.localUnserved-d.localStranded)+' local outings fell through and '+fmt(d.localStranded)+' riders needed another way home.')
 if(d.event||d.here)tip.push('Event · '+fmt(d.event-d.eventMissed)+' additional visitors landed. '+fmt(d.here)+' people already here requested the bus.')
 if(day===c.day&&c.here>d.here)tip.push('Limited to the people already here with a full day free.')
 if(d.eventMissed)tip.push(fmt(d.eventMissed)+' could no longer reach the event and stayed in Cleveland.')
 if(d.eventLate)tip.push(fmt(d.eventLate)+' missed the last bus that could reach the event in time.')
 const cancelled=d.ferries.filter(r=>r.cancelled).length
 const shortage=sum(d.runs,'planned')-sum(d.runs,'buses')
 if(cancelled)tip.push(cancelled+' ferry round trips cancelled.')
 if(shortage)tip.push(shortage+' planned bus loads unavailable, including duplicates.')
 el('tip').textContent=tip.join(' ')
 el('compare').hidden=!other
 if(other){
  const active=c.dispatch==='fixed'
  const alt=other.days[chosen-1]
  const row=(label,entry,selected)=>'<div'+(selected?' class="chosen"':'')+'><span>'+label+(selected?' · selected':'')+'</span><b>'+fmt(entry.toward.am?.n||0)+'</b><b>'+fmt(entry.back.pm?.n||0)+'</b></div>'
  el('strategies').innerHTML='<div><span>Same day</span><span>Morning</span><span>Afternoon</span></div>'+row('Every busy run',active?d:alt,active)+row('By queue',active?alt:d,!active)
  el('swap').textContent=active?'Send spare buses by queue':'Send spare buses on every busy run'
 }
 const rows=[['Junner Street',f=>!f.vehicle&&f.port==='junner'],['One Mile',f=>f.port==='one'],['Vehicle ferries',f=>f.vehicle]]
 el('ports').innerHTML='<div><b>Service</b><b>Arrived</b><b>Left</b><b>Limit each way</b></div>'+rows.map(([name,check])=>{
  const runs=d.ferries.filter(check)
  const line=(title,key,cap)=>'<div><span>'+title+'</span><strong>'+fmt(sum(runs.map(f=>f.in),key))+'</strong><strong>'+fmt(sum(runs.map(f=>f.out),key))+'</strong><span>'+fmt(sum(runs,cap))+'</span></div>'
  return line(name+'<small>'+runs.filter(f=>!f.cancelled).length+' crossings each way</small>','people','capacity')+(runs[0].vehicle?line('Cars on board','cars','spaces'):'')
 }).join('')
 el('queue').textContent='At close, '+fmt(d.mainland.people)+' people were waiting in Cleveland and '+fmt(d.island.people)+' at the island landings. Their queues included '+fmt(d.mainland.cars)+' cars in Cleveland and '+fmt(d.island.cars)+' on Straddie. '+fmt(d.closeCars)+' visiting cars stayed on the island.'
 const s=result.service
 el('pods').innerHTML='<b>Where could people go from here?</b> Use today’s ferry loads and local trips to try self-driving cars or rail pods on all eight lines, including trips to Amity, Point Lookout and Main Beach. <button id="season-add-rail">Try day '+d.day+' on the island network →</button>'+
  (c.rail?'<p>Separate Mallon test with evenly spaced trains · '+fmt(d.pod.boarded)+' rides between Mallon and the landings. '+fmt(d.pod.waiting)+' still waiting. '+(s.holds.length?s.holds.join('. ')+'.':'Capacity up to '+fmt(s.rate)+' per hour.')+' <a href="#mallon">Test these trains →</a></p>':'')
 el('add-rail').onclick=async()=>{
  const panel=await import('./growth-panel.js')
  panel.useHoliday({...d,occupants:c.occupants})
  location.hash='#peak'
 }
 showLog()
}
function showLog(){
 pressed('filter',filter)
 if(!el('log').open)return
 const d=result.days[chosen-1],road=['toward','back'].includes(filter)
 el('note').textContent=road?'One row per boarding stop. Seats taken at the first landing stay occupied at the next. “Left” is a snapshot after each call.':'Times are departures. People in cars count towards the total. “Left” includes people in the vehicle queue. Never add queues across trips.'
 const rows=[]
 if(road){
  for(const r of d.runs.filter(r=>r.out===(filter==='toward'))){
   for(const stop of r.calls){
    const count=r.buses===1?'1 bus':r.buses+' buses'
    const info=count+(r.buses<r.planned?' of '+r.planned+' requested':'')+(r.holiday?' · seasonal':'')
    rows.push([stop.at,r.route+' · '+names[stop.port],info,stop.used,stop.free,stop.left])
   }
  }
 }else{
  for(const r of d.ferries){
   const load=r[filter]
   const info=(r.cancelled?'Cancelled':r.extra?'Extra service':names[r.port])+(r.vehicle?' · '+load.cars+' of '+r.spaces+' cars':'')
   rows.push([filter==='in'?r.leave:r.depart,r.ship,info,load.people,r.capacity,load.waiting])
  }
 }
 el('list').innerHTML='<div><b>Time</b><b>Service</b><b>Boarded / seats</b><b>Left</b></div>'+rows.sort((a,b)=>a[0]-b[0]).map(([at,line,info,n,max,left])=>'<div><span>'+clock(at)+'</span><span>'+line+'<small>'+info+'</small></span><span>'+n+' / '+max+'</span><strong>'+fmt(left)+'</strong></div>').join('')
}
for(const button of el('filter').children)button.onclick=()=>{filter=button.value;showLog()}
el('log').ontoggle=showLog
el('swap').onclick=()=>{
 const input=controls.get('dispatch').input
 input.value=input.value==='fixed'?'queue':'fixed'
 preset=''
 showGroup('Connections')
 calculate()
}
el('prev').onclick=()=>select(chosen-1)
el('next').onclick=()=>select(chosen+1)
el('max').onclick=()=>select(result.peak.day)
el('form').oninput=e=>{
 preset=''
 if(controls.get(e.target.name)?.group==='Events & faults'&&controls.get('day').input.validity.valid)chosen=+controls.get('day').input.value
 calculate()
}
el('form').onsubmit=e=>e.preventDefault()
el('history').onclick=()=>{
 for(const [k,v] of [['dayShare',38.3],['nights',3.4]])controls.get(k).input.value=v
 preset=''
 showGroup('Visitors')
 calculate()
}
el('reset').onclick=()=>setup('base')
for(const button of el('cases').children)button.onclick=()=>setup(button.value)
id('peak-form').addEventListener('fleet-change',e=>{Object.assign(fleet,e.detail);calculate()})
model(false)
setup('base')
