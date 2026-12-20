import {peakFields,peakDefaults} from './peak-demand.js'
import {fleetFields,fleetDefaults,peakStudy} from './peak-service.js'

const el=id=>document.getElementById('peak-'+id)
const fmt=n=>n.toLocaleString('en-AU',{maximumFractionDigits:1})
const put=(id,text)=>el(id).textContent=text
const fields=[...peakFields.filter(([k])=>k!=='rate'),...fleetFields]
const query=new URLSearchParams(location.search)
const base={...peakDefaults,...fleetDefaults}
for(const [key,arg] of [['metres','loop'],['bore','bore']]){
 const [,,,min,max,step]=fields.find(([k])=>k===key)
 const n=Number(query.get(arg))
 if(n>=min&&n<=max)base[key]=Math.round(n/step)*step
}
const inputs=new Map()
const section=k=>{
 if(['ferry','junner','junnerSeats','junnerGap','oneSeats','oneGap','offset'].includes(k))return 'ferries'
 if(['plugs','grid','service','spaces','travel','point','eff','usable'].includes(k))return 'energy'
 return k in fleetDefaults?'rail':'people'
}
for(const [key,label,,min,max,step] of fields){
 const input=document.createElement('input'),wrap=document.createElement('label')
 Object.assign(input,{name:key,type:'number',value:base[key],min,max,step,required:true})
 wrap.append(label,input)
 if(key==='speed')el('motion').before(wrap)
 else el('fields').append(wrap)
 inputs.set(key,input)
}
function selectTab(tab){
 for(const button of el('edit').children)button.setAttribute('aria-pressed',button.value===tab)
 for(const [key,input] of inputs)input.parentElement.hidden=key!=='speed'&&section(key)!==tab
}
for(const b of el('edit').children)b.onclick=()=>selectTab(b.value)
function metric(label,value){
 const cell=document.createElement('span'),b=document.createElement('strong')
 b.textContent=value;cell.append(label,b)
 return cell
}
function render(){
 const invalid=[...inputs].find(([,x])=>!x.validity.valid)
 el('out').hidden=!!invalid
 el('error').textContent=''
 if(invalid){
   const [k,input]=invalid
   put('motion','')
   if(k==='speed')return put('error','Enter a whole speed from 1 to '+input.max+' km/h.')
   return put('error','Check '+fields.find(([key])=>key===k)[1]+' under '+[...el('edit').children].find(b=>b.value===section(k)).textContent+'. Enter '+input.min+' to '+input.max+'.')
 }
 const c=Object.fromEntries([...inputs].map(([k,x])=>[k,x.valueAsNumber]))
 const {service:s,scenario:r,pilot,minimum}=peakStudy(c)
 const slowest=Math.min(...s.legs.map(leg=>leg.peakKmh))
 put('motion',fmt(s.speed)+' km/h limit · '+fmt(s.running/60)+' min moving between three stops.'+
   (slowest<s.speed?' The shortest leg reaches '+fmt(slowest)+' km/h before braking.':''))
 el('form').dispatchEvent(new CustomEvent('fleet-change',{detail:Object.fromEntries(fleetFields.map(([k])=>[k,c[k]]))}))
 put('maths',fmt(r.people)+' people × '+c.rides+' trips = '+fmt(r.trips)+' journeys a day. '+fmt(c.share)+'% use the loop. If '+fmt(c.peak)+'% of those trips fall in '+fmt(r.minutes)+' minutes, the target is '+fmt(r.needed)+' boardings an hour.')
 el('summary').replaceChildren(...[
   ['Trips requested',r.peak],['Boarded',r.served],['Waiting at stops',r.waiting],['Short of ferry seats',r.unlanded]
 ].map(([name,val])=>metric(name,fmt(val))))
 el('stops').replaceChildren(...r.terminals.map(t=>{
   const line=document.createElement('div'),desc=document.createElement('small')
   desc.textContent=t.sailings+' sailings · '+fmt(t.landed)+' by ferry + '+fmt(t.local)+' local · '+fmt(t.waiting)+' left waiting · '+fmt(t.unlanded)+' short of a ferry seat'
   const bar=document.createElement('div')
   bar.className='peak-strip'
   for(const n of [t.served,t.waiting,t.unlanded]){
     const part=document.createElement('i')
     part.style.width=(t.demand?100*n/t.demand:0)+'%'
     bar.append(part)
   }
   line.append(t.name+' · '+fmt(t.served)+' of '+fmt(t.demand)+' boarded',bar,desc)
   return line
 }))
 put('result',s.holds.length?'Service on hold. '+s.holds.join('. ')+'.':
   (r.unlanded?'Ferries fall short by '+fmt(r.unlanded)+' places. ':r.ferryDemand?'Ferry places cover the requested arrivals. ':'')+
   (r.waiting?'Allow '+fmt(r.clearance)+' extra minutes to clear the stops if arrivals cease.':'Everyone who reaches the stops boards within the window.'))
 const plot=el('plot'),max=Math.max(1,...r.profile.map(x=>x.waiting))
 const step=Math.ceil(r.minutes/120),columns=[]
 for(let i=0;i<r.minutes;i+=step){
   const t=r.profile.slice(i,i+step).reduce((a,b)=>b.waiting>a.waiting?b:a)
   const bin=document.createElement('span')
   for(const n of [t.junner,t.one]){
     const bar=document.createElement('i')
     bar.style.height=100*n/max+'%'
     bin.append(bar)
   }
   bin.title='Minute '+(t.minute+1)+' · Junner Street '+fmt(t.junner)+' · One Mile '+fmt(t.one)
   columns.push(bin)
 }
 plot.replaceChildren(...columns)
 put('clock',fmt(r.minutes)+' min')
 const desc='The biggest queue reaches '+fmt(r.maxQueue)+' before boarding. Up to '+fmt(Math.max(...r.profile.map(t=>t.waiting)))+' remain at the end of a minute. '+(step===1?'Each bar shows one minute.':'Each bar shows the busiest minute in a '+step+' minute block.')
 plot.setAttribute('aria-label',desc)
 put('burst',desc)
 const rows=[['Small trial at 350 per hour',pilot.capacity],['Cars and buses',r.road],['Ferry places',r.terminals.reduce((n,t)=>n+t.capacity,0)],['Train places',r.capacity],['Trips requested',r.peak]]
 const biggest=Math.max(1,...rows.map(([,n])=>n))
 el('modes').replaceChildren(...rows.map(([label,n])=>{
    const row=document.createElement('div'),bar=document.createElement('i'),v=document.createElement('b')
    v.textContent=fmt(n)
    bar.style.width=100*n/biggest+'%'
    row.append(label,v,bar)
    return row
 }))
 put('road',fmt(c.cars)+' car trips × '+fmt(c.occupancy)+' people plus '+c.buses+' buses × '+c.seats+' places × '+c.turns+' loads = '+fmt(r.road)+' places. These are alternatives for the same crowd. At 350 per hour, '+fmt(pilot.waiting)+' people who arrived would still be waiting.')
 put('plant',s.holds.length?'Resolve the hold before comparing capacity.':
    c.carriages+' × 8 seats = '+s.seats+' places per train. At full capacity, each loop could send a train every '+s.gap+' seconds. That gives up to '+fmt(s.rate)+' boardings an hour across '+c.tracks+(c.tracks===1?' loop. ':' loops. ')+
    'Pace set by '+s.limits.join(' and ').toLowerCase()+'. '+(minimum?'At least '+fmt(minimum)+' fully equipped '+(minimum===1?'loop':'loops')+' needed for the requested volume before checking arrival times.':''))
 put('space',fmt(s.span)+' m train · '+fmt(s.trains*c.tracks)+' trains available · '+fmt(s.parkingMetres)+' m of parking track including gaps. '+
    (c.sets>c.spaces?fmt((c.sets-c.spaces)*c.tracks)+' trains lack parking and are excluded. ':'')+
    (s.holds.length?'':'A '+fmt(c.metres)+' m circuit takes '+fmt(s.circuit/60)+' min including '+fmt(s.service/60)+' min in the depot. '+fmt(s.docks*c.tracks)+' full train charging bays. At capacity, charging averages '+fmt(s.power)+' kW of '+fmt(c.grid*c.tracks)+' kW available.'))
}
el('form').onsubmit=e=>e.preventDefault()
el('form').oninput=()=>{highlight('');render()}
function highlight(v){
 for(const b of el('examples').children)b.setAttribute('aria-pressed',b.value===v)
}
for(const button of el('examples').children)button.onclick=()=>{
 const mode=button.value,more=['boats','rush'].includes(mode)
 const values={...base,carriages:mode==='single'?1:4,junnerGap:more?10:15,oneGap:more?10:15,peak:mode==='rush'?20:10}
 for(const [key,x] of inputs)if(key!=='speed')x.value=values[key]
 highlight(mode);render()
}
selectTab('people')
highlight('linked')
render()
