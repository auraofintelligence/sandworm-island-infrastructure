import {brisbaneCuts} from './brisbane-model.js?v=threefleets'
import {dimensions,section,hop} from './brisbane-links.js?v=threefleets'
import {branchPlan,serviceDefaults} from './brisbane-dispatch.js?v=threefleets'
import {mountPods} from './brisbane-3d.js?v=ride1'
import {renderFleet} from './brisbane-fleet.js?v=threefleets'
import {renderJunction} from './brisbane-junction.js?v=branch1'

const $=id=>document.getElementById(id)
const state={...dimensions}
const service={...serviceDefaults}
// A shared example may choose a cut and service without changing the
// default passenger space or silently resizing the cabin.
const query=new URLSearchParams(location.search)
if(brisbaneCuts.includes(Number(query.get('cut'))))state.cut=Number(query.get('cut'))
if(query.get('dispatch')==='request')service.mode='request'
let lock=0,pods
const metres=n=>n.toFixed(2)+' m'
const mm=n=>Math.round(n*1000)+' mm'
const pressed=(id,on)=>$(id).setAttribute('aria-pressed',String(on))
const time=t=>{
  const s=Math.round(t)
  return s<60?s+' s':Math.floor(s/60)+' min '+String(s%60).padStart(2,'0')+' s'
}

// Section in the transverse plane, with the same chord and roller locations
// as the 3D geometry. The dotted rectangle measures the requested clear box.
function draw(s){
  const scale=Math.min(216/(s.cut/2),248/(s.boxX+s.width),208/(s.height/2)),cut=scale*s.cut/2,wall=scale*s.outer,R=s.r*scale,P=s.p*scale,F=s.f*scale,D=s.skin*scale
  function edge(inset){
    const x=F+inset,r=P-inset,y=Math.sqrt(r*r-x*x)
    return `M${x} ${-y}A${r} ${r} 0 ${x<0?1:0} 1 ${x} ${y}Z`
  }
  const wheel=(R-P)/2
  const cars=s.contacts.map((points,i)=>{
    const c=i?'#ffcc71':'#92efd7'
    return `<g transform="scale(${i?1:-1} 1)">
      <path d="${edge(0)}" fill="${c}" stroke="#040e14" stroke-width="1.4"/>
      <path d="${edge(D)}" fill="url(#glass)" stroke="#07282e" stroke-width="1.2"/>
      <path d="${edge(D*1.6)}" fill="none" stroke="${c}" opacity=".35"/>
      <rect x="${s.boxX*scale}" y="${-s.height*scale/2}" width="${s.width*scale}" height="${s.height*scale}" fill="${s.fits?c:'#ffcc71'}" fill-opacity=".11" stroke="${s.fits?'#f7fffb':'#ffcc71'}" stroke-width="2" stroke-dasharray="6 5"/>
      ${points.map(({nx,ny})=>`<g transform="rotate(${Math.atan2(ny,Math.abs(nx))*180/Math.PI})">
        <rect x="${P-5}" y="${-wheel*.76}" width="${5+wheel}" height="${1.52*wheel}" rx="2" fill="#849eaa"/>
        <circle cx="${P+wheel}" r="${wheel}" fill="#182c35" stroke="${c}" stroke-width="1.8"/>
        <circle cx="${P+wheel}" r="${wheel*.44}" fill="${c}"/></g>`).join('')}
      </g>`
  }).join('')
  const badges=s.contacts.map((points,i)=>points.map(({nx,ny},j)=>{
    const x=nx*230,y=ny*230
    return `<path d="M${R*nx} ${R*ny}L${x} ${y}" stroke="#fff" opacity=".7"/>
      <text x="${x+(i?7:-7)}" y="${y+5}" text-anchor="${i?'start':'end'}" fill="${i?'#ffcc71':'#92efd7'}">${['Top','Side','Bottom'][j]}</text>`
  }).join('')).join('')
  $('drawing').innerHTML=`<svg viewBox="-286 -251 572 502" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${s.lanes===2?'Two mirrored D pods with '+mm(s.gap)+' of empty space between their flat sides':'One reversible pod with top, side and bottom guides'}. Top, side and bottom rollers on each curved shell.">
    <defs>
     <linearGradient id="glass" x2=".8" y2=".9"><stop stop-color="#366673"/><stop offset=".29" stop-color="#132f3d"/><stop offset=".6" stop-color="#09212f"/><stop offset="1" stop-color="#26505c"/></linearGradient>
     <linearGradient id="ring" x2="1" y2=".7"><stop stop-color="#ded8c7"/><stop offset=".4" stop-color="#8c9a9e"/><stop offset="1" stop-color="#536774"/></linearGradient>
    </defs>
    <circle r="${cut}" fill="#3a3531" stroke="#eae6da" stroke-dasharray="4 3"/>
    <circle r="${wall}" fill="url(#ring)"/>
    ${Array.from({length:16},(_,i)=>`<g transform="rotate(${i*22.5+11.25})"><path d="M${R} 0H${wall}" stroke="#46555e" stroke-width="2"/><circle cx="${(wall+R)/2}" cy="-6" r="2.5" fill="#344754"/></g>`).join('')}
    <circle r="${R}" fill="#010e16" stroke="#17222a" stroke-width="2"/>
    ${cars}${badges}</svg>`
}

function trip(){
  const distance=service.metres
  const data=hop(distance,{lanes:state.lanes,ready:$('ready').checked,transfer:$('change').checked})
  const {walk,pod,access,wait,ride,change,secondsSaved,seatsHour}=data
  const span=Math.max(walk,pod)
  const bar=(label,t,dye)=>`<div class="row"><b>${label}</b><strong>${time(t)}</strong></div><div class="rail"><span style="background:${dye};width:${100*t/span}%"></span></div>`
  const saved=Math.round(walk)-Math.round(pod)
  const result=Math.abs(saved)<1?'About the same time':(secondsSaved>0?'Riding':'Walking')+' saves '+time(Math.abs(saved))
  for(const b of $('distances').children)b.setAttribute('aria-pressed',String(+b.value===distance))
  $('times').innerHTML=`${bar('Walk',walk,'var(--sun)')}${bar('Pod · '+state.lanes+(state.lanes===2?' walls':' wall'),pod,'var(--mint)')}
    <strong>${result}</strong><p>${time(access)} access · ${time(wait)} wait · ${time(ride)} ride${change?' · '+time(change)+' change':''}</p>
    <p>${section(state).fits&&section(state).accommodatesSeat?'':'Timing only. Check the cabin and seat dimensions. '}${rate(seatsHour)} seats per hour each way at full frequency. <a href="#service">Compare with local demand ↑</a></p>`
}

function makeRange(parent,key,title,min,max,step,units,change){
  const group=document.createElement('div')
  group.innerHTML=`<label for="${key}"><span id="${key}Label">${title}</span><output id="${key}Out" for="${key}"></output></label>
   <input type="range" min="${min}" max="${max}" step="${step}" id="${key}" aria-labelledby="${key}Label">`
  $(parent).append(group)
  const input=$(key)
  input.oninput=()=>change(+input.value)
  return (value,hidden=false)=>{
    group.hidden=hidden
    input.value=value
    $(key+'Out').value=units(value)
    input.setAttribute('aria-valuetext',units(value))
  }
}
const lengthFields=['gap','mount','width','height']
const labels=['Gap between flats','Wall hardware & movement','Inside width needed','Inside height needed']
const adjust={}
lengthFields.forEach((key,i)=>{
  adjust[key]=makeRange('adjust',key,labels[i],[80,80,500,900][i],[600,220,1400,2100][i],10,n=>n+' mm',
    n=>{state[key]=n/1000;update()})
  if(!i)adjust.offset=makeRange('adjust','offset','Flat face across centre',0,65,1,
    n=>n+'%',n=>{state.offset=n;update()})
})
const autoShape=document.createElement('button')
autoShape.textContent='Auto shape'
autoShape.onclick=()=>{state.offset=null;update()}
$('offset').after(autoShape)

function showFit(plan){
  const current=lock?plan.options[lock-1]:plan.preview
  const {shape:s,first}=current
  state.lanes=s.lanes
  const solo=s.lanes===1
  for(const b of $('cuts').children)b.setAttribute('aria-pressed',String(+b.value===s.cut))
  for(const [i,id] of ['auto','one','two'].entries())pressed(id,i===lock)
  for(const key of lengthFields)adjust[key](Math.round(s[key]*1000),solo&&key==='gap')
  adjust.offset(s.extension,!solo)
  autoShape.disabled=state.offset===null
  autoShape.textContent=autoShape.disabled?'Auto shape':'Reset shape'
  $('offsetOut').value=s.extension+'% · '+mm(-s.f)
  $('offset').setAttribute('aria-valuetext',$('offsetOut').value)
  $('bore').textContent=metres(s.r*2)+' clear · '+(solo?'One pod':'Two pods')
  $('trial').textContent=s.fits?'┈ Requested space fits':'┈ Requested space'
  $('trial').classList.toggle('outside',!s.fits)
  draw(s)
  pods?.update(s)
  const title=solo?'One direction at a time':'Two independent pods'
  const space=s.fits?`${mm(s.available)} wide at ${mm(s.height)} high. ${mm(s.available-s.width)} spare.`:
     s.maxHeight>0?`At ${mm(s.width)} wide, this shape allows ${mm(s.maxHeight)} in height. You asked for ${mm(s.height)}.`:
     `At ${mm(s.height)} high, the available width is ${mm(s.available)}. You asked for ${mm(s.width)}.`
  const [one,two]=plan.options
  const alternative=$('alternative')
  alternative.hidden=true
  function offer(label,change){
    alternative.hidden=false;alternative.textContent=label
    alternative.onclick=()=>{change();update()}
  }
  let note
  if(!s.fits){
    note=first?'First tested cut for this layout · '+first+' m':'Try a different shape or cabin size.'
    if(!solo&&one.shape.fits)offer('Try one reversible',()=>{lock=1})
    else if(solo&&s.offset!==null&&section({...state,offset:null}).fits)offer('Fit the flat face',()=>{state.offset=null})
    else if(solo&&s.maxHeight<1&&section({...state,offset:null,width:.60,height:1}).fits)
      offer('Test 600 × 1,000 mm',()=>{state.offset=null;state.height=1;state.width=.6;lock=1})
    else if(s.maxHeight>=.9){
      const height=Math.floor(s.maxHeight*100+1e-7)*10
      offer('Test '+height+' mm height',()=>{state.height=height/1000;lock=s.lanes})
    }else if(first)offer('Inspect '+first+' m',()=>{state.cut=first;lock=s.lanes})
  }else if(!s.accommodatesSeat)note='Shell study only. The seat mock-up needs 560 × 991 mm.'
  else if(!current.funded)note='Second pod outside this investment allowance.'
  else if(!current.run.demand)note='No trips requested in this example.'
  else if(!current.frequency){
    note='Fastest interval · '+time(current.run.minInterval)+'. Target · '+time(current.run.requested)+'.'
    if(current.run.meetsDemand)offer('Try on request',()=>{service.mode='request'})
  }
  else if(!current.run.meetsDemand)note='Demand exceeds the selected departure rate.'
  else if(solo&&!two.shape.fits)note='The pair would need more room. The single pod returns on its guides.'
  else note=solo?'One pod covers the example demand.':'Each pod reverses on its own guides.'
  $('answer').innerHTML=`<b>${title}</b><span class="${s.fits?'':'outside'}">${space}</span><small>${note}</small>`
  $('metrics').innerHTML=[
    ['Flat face height',metres(2*s.h)],['Widest part of pod',metres(s.p-s.f)],
    ['Wall contacts',s.lanes+' × 3'],['Bore area occupied',(100*s.blocked).toFixed(1)+'%']
  ].map(([label,num])=>`<div>${label}<strong>${num}</strong></div>`).join('')
}
function choose(id,values,select){
  for(const n of values){
    const b=document.createElement('button')
    b.value=n;b.textContent=n+' m';b.onclick=()=>select(n);$(id).append(b)
  }
}
choose('cuts',brisbaneCuts,n=>{state.cut=n;update()})
for(const id of ['distances','serviceLengths'])choose(id,[120,300,600,1000],n=>{service.metres=n;update()})
for(const [i,id] of ['auto','one','two'].entries())$(id).onclick=()=>{lock=i;update()}
$('reset').onclick=()=>{Object.assign(state,dimensions);lock=0;update()}
const rate=n=>n.toLocaleString('en-AU',{maximumFractionDigits:2})
const useFields=[
 ['population','People near the link',0,10000,50,rate],
 ['uptake','Taking one ride this hour',0,10,.1,n=>n+'%'],
 ['share','Leaving from the busier end',50,100,5,n=>n+'%'],
 ['interval','Depart each end every',1,15,.5,n=>n+' min']
].map(([key,...args])=>[key,makeRange(key==='interval'?'timetable':'usage',key,...args,n=>{service[key]=n;update()})])
for(const mode of ['clock','request'])$(mode).onclick=()=>{service.mode=mode;update()}
$('fundOne').onclick=()=>{service.funded=1;update()}
$('fundTwo').onclick=()=>{service.funded=2;update()}
$('resetDemand').onclick=()=>{Object.assign(service,serviceDefaults);update()}

function showDemand({options,start}){
  const {peak,quiet,demand}=options[0].run
  const timed=service.mode==='clock'
  for(const b of $('serviceLengths').children)b.setAttribute('aria-pressed',String(+b.value===service.metres))
  for(const [key,render] of useFields)render(service[key],key==='interval'&&!timed)
  pressed('clock',timed);pressed('request',!timed)
  pressed('fundOne',service.funded===1);pressed('fundTwo',service.funded===2)
  $('flows').innerHTML=`<div class="row"><strong>${rate(demand)} rides in one hour</strong><span>${service.metres} m link</span></div>
    <div class="directions" aria-hidden="true"><i style="width:${demand?service.share:0}%"></i><i style="width:${demand?100-service.share:0}%"></i></div>
    <div class="row"><b>A → B &nbsp; ${rate(peak)}</b><b>${rate(quiet)} &nbsp; B → A</b></div>`
  $('alternatives').innerHTML=options.map(({shape,first,volume,run:r,frequency,funded})=>{
    const status=[]
    if(!first)status.push('No tested cut fits')
    if(!shape.accommodatesSeat)status.push('Seat needs review')
    if(!funded)status.push('Outside allowance')
    if(!frequency)status.push('Slower than timetable')
    if(!r.meetsDemand)status.push(rate(r.unmet)+' rides/h beyond capacity')
    if(!demand)status.push('No demand')
    return `<article><h3>${r.lanes===1?'One reversible':'Two pods'}</h3>
      <strong>${first?first+' m cut':'Review size'}</strong>
      <small>${first?'First fit with these dimensions':'Try a different shape'}</small>
      <div>Up to ${rate(r.maxCapacity)} seats/h each way</div>
      <div>${r.interval?(timed?'Every ':'Average gap ')+time(r.interval):'Idle'}</div>
      <div>${rate(r.empty)} empty trips/h</div>
      <div>${first?rate(Math.round(volume))+' m³ to dig':''}</div>
      <b class="${status.length?'outside':''}">${status.join(' · ')||'Meets the example'}</b></article>`
  }).join('')
  const [one,two]=options
  const limited=service.funded===1?one:two
  let reason
  if(!demand)reason='Zero rides in this example. Check local interest before sizing a service.'
  else if(!one.shape.accommodatesSeat)reason='Test the seat separately. The current mock-up needs 560 × 991 mm before allowing space for the rider.'
  else if(!limited.run.meetsDemand&&limited.run.peak<=limited.run.maxCapacity)
    reason='Try a departure at least every '+time(Math.floor(3600/peak))+' or switch to requests. A second pod alone cannot change a fixed timetable.'
  else if(start){
    const why=start===one?'One pod covers this demand'+(timed?' and timetable.':'.'):
      !one.frequency?'One full cycle takes '+time(one.run.cycle)+', longer than the chosen interval.':'The busier end needs more seats than one pod can return.'
    reason=why+(start===two&&one.run.meetsDemand&&!one.frequency?' Try on request to compare a single pod.':'')
  }else if(!one.first&&!two.first)reason='The chosen space needs a different cabin or a larger cut.'
  else if(!limited.frequency)reason='Try a longer interval or on-request running. The fastest interval within the allowance is '+time(limited.run.minInterval)+'.'
  else if(!two.funded&&two.run.meetsDemand)reason='Compare a second set of guides, or change the length and check return time.'
  else reason='Compare a higher-capacity service. Check peak arrivals and accessible alternatives.'
  $('starting').innerHTML=`<b>${start?'First to investigate · '+start.first+' m · '+(start===one?'one pod':'two pods'):'Review the assumptions'}</b><p>${reason}</p>`
  const go=$('inspectStart')
  go.hidden=!start
  const build=$('buildStart')
  build.hidden=!start
  if(start){
    go.textContent='Inspect '+start.first+' m ↑'
    build.textContent='Test '+start.first+' m TBMs ↓'
    build.onclick=()=>{useFleet(start.first,service.metres);$('fleet').scrollIntoView()}
    go.onclick=()=>{state.cut=start.first;lock=start.shape.lanes;update();$('pods').scrollIntoView()}
  }
}
function update(){
  const plan=branchPlan(state,service)
  showFit(plan)
  showDemand(plan)
  trip()
}
$('ready').onchange=$('change').onchange=trip
function switchView(on){
  $('model').hidden=$('modelNote').hidden=!on;$('drawing').hidden=$('key').hidden=on
  pressed('orbit',on);pressed('front',!on)
  if(on){
    try{
      pods=mountPods($('model'))
      pods.update(section(state))
    }catch(error){
      $('model').textContent='3D unavailable. Use Measured section to see all three contacts per pod.'
    }
  }else{pods?.dispose();pods=null;$('model').replaceChildren()}
}
$('orbit').onclick=()=>{if($('model').hidden)switchView(true)}
$('front').onclick=()=>switchView(false)
update()
renderJunction($('junction'))
const useFleet=renderFleet($('fleet'))
function focusPart(){
  const id=location.hash.slice(1)
  if(id==='pods'){
    if($('model').hidden)switchView(true)
    const viewer=document.querySelector('#fit .viewer')
    viewer.scrollIntoView({block:'start'})
  }
  else if(['fit','service','trip','junction','places','fleet'].includes(id))$(id).scrollIntoView()
}
window.addEventListener('hashchange',focusPart)
focusPart()
