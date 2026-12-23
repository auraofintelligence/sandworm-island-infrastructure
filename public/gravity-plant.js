import {bankCycle,example,blocks,bays,layouts,distributePV} from './gravity-dispatch.js'
import {gravityTower} from './gravity-tower.js'
import {gravityShaft} from './gravity-shaft.js'
import {limits,valid} from './gravity-cycle.js'
import {gravityBank} from './gravity-bank.js'
import {mountRig} from './gravity-view.js'

const $=id=>document.getElementById(id)
const write=(key,value)=>{if($(key).textContent!==value)$(key).textContent=value}
const query=new URLSearchParams(location.search)
const formats=[0,1,2,3].map(n=>new Intl.NumberFormat('en-AU',{maximumFractionDigits:n,minimumFractionDigits:n}))
const fmt=(value,places=2)=>value!==0&&(Math.abs(value)<10**-places||Math.abs(value)>99999)?value.toExponential(2):formats[places].format(value)
const qty=n=>Number(n.toPrecision(6)).toLocaleString('en-AU',{maximumFractionDigits:6})
let model,state,render,last
const keys=Object.keys(limits)
const cameras=[...document.querySelectorAll('[data-camera]')]
const modes={
 tower:{create:gravityTower,unit:'crane',head:'Booms',detail:'Plan',ready:'Six radial cranes lift from the outer stacks and travel inward to store the blocks.',charge:'Loaded trolleys travel towards the mast and seat the blocks on the raised deck.',discharge:'The cranes carry blocks out along the booms and generate as they lower them.'},
 bank:{create:gravityBank,unit:'crane',head:'Cranes',detail:'Side',ready:'Six travelling cranes move four blocks each between the lower and upper decks.',charge:'The cranes lift in sequence and stack the blocks four high on the upper deck.',discharge:'The cranes return the blocks to the lower deck. Each loaded descent generates power.'},
 shaft:{create:gravityShaft,unit:'shaft',head:'Winches',detail:'Gallery',ready:'Six winches lift weights up separate shafts above a shared service tunnel.',charge:'Winches start in sequence. A stopped weight stays suspended on the brake.',discharge:'Each descending weight drives its own generator.'},
}
const buttons=Array.from(document.querySelectorAll('[data-layout]'))
const rigs=new Map()
let layout=layouts.includes(query.get('layout'))?query.get('layout'):'shaft'
let trials,settings,viewer,badges
const fallback=()=>{
 const shaft=layout==='shaft'
 const icons=Array.from({length:shaft?6:blocks},()=>$('plan').appendChild(document.createElement('span')))
 return s=>{
   for(const [i,icon] of icons.entries()){
     const lane=s.lanes[shaft?i:Math.floor(i/4)]
     const f=lane.fraction
     const block=lane.blocks?.[i%4]
     icon.style.left=(16.6*(shaft?i:Math.floor(i/4))+1)+'%'
     icon.style.bottom=(shaft?82*f:3.25*block.y)+'%'
     icon.className=(shaft)?f===1?'high':'':block.z<0?'high':''
   }
 }
}
function view(){
 const info=modes[layout],shaft=layout==='shaft'
 const hint=document.querySelector('.hint')
 hint.textContent=(shaft?'Select a shaft to track its weight':'Select a crane to follow its load')+' · Drag to turn · Scroll or pinch to zoom · Double-click to go closer'
 $('garden').href='mallon-yard.html?view=garden&asset='+layout
 cameras[2].textContent=info.head
 cameras[3].textContent=info.detail
 write('positionLabel',shaft?'At surface':'Upper deck')
 write('motionLabel',shaft?'Moving':'On hoists')
 $('lanes').className=shaft?'shaft':''
 $('lanes').setAttribute('aria-label','Follow a '+info.unit)
 $('lanes').replaceChildren()
 badges=Array.from({length:bays},(_,i)=>{
   const b=document.createElement('button')
   b.dataset.lane=i
   b.setAttribute('aria-label','Follow '+info.unit+' '+(i+1))
   b.innerHTML=('0'+(i+1))+'<span></span><b>'+('<i></i>'.repeat(shaft?1:4))+'</b>'
   $('lanes').append(b)
   return b
 })
 $('plan').replaceChildren()
 $('plan').className=layout
 let ok=false
 try{
   if(!rigs.has(layout))rigs.set(layout,info.create(window.THREE))
   const rig=rigs.get(layout)
   viewer??=mountRig(window.THREE,$('tower'),cameras,rig)
   viewer.switchRig(rig,layout)
   render=viewer
   ok=true
 }catch(error){
   console.warn('3D view unavailable',error)
   for(const b of badges)b.disabled=true
   render=fallback()
 }
 $('plan').hidden=ok
 $('tower').hidden=document.querySelector('.viewbar').hidden=hint.hidden=!ok
}
function route(){
 const pv=Number($('pv').value),demand=Number($('demand').value)
 const flow=distributePV(pv,demand,state.power)
 write('pvRead',qty(pv)+' kW')
 write('loadRead',qty(demand)+' kW')
 write('direct',qty(flow.direct))
 write('toLift',fmt(flow.pvToBattery,1))
 write('toSite',fmt(flow.storageToLoad,1))
 write('grid',fmt(Math.abs(flow.grid),1))
 write('gridLabel',flow.grid>0?'Grid import':flow.grid<0?'Grid export':'Grid balanced')
 $('grid').dataset.flow=flow.grid>0?'in':'out'
 const parts=[]
 for(const [key,label] of [['gridToBattery','Grid to lift'],['gridToLoad','Grid to site'],['solarExport','Solar to grid'],['batteryExport','Battery to grid']]){
   if(flow[key]>0)parts.push(label+' '+fmt(flow[key],1)+' kW')
 }
 write('balanceNote',parts.join(' · ')||'All power is balanced locally.')
}
$('pv').oninput=$('demand').oninput=route
const params={...example}
const imported=keys.filter(key=>valid(key,Number(query.get(key))))
for(const key of imported)params[key]=Number(query.get(key))
for(const key of keys){
   const [min,max]=limits[key]
   $(key).min=min
   $(key).max=max
}
function select(next){
 if(state?.running)model.command('hold')
 layout=next
 model=trials.get(layout)
 state=model.read()
 for(const b of buttons)b.setAttribute('aria-pressed',b.dataset.layout===layout)
 for(const tr of $('comparison').rows)tr.classList.toggle('selected',tr.dataset.id===layout)
 const shaft=layout==='shaft'
 const mass=shaft?bays:blocks
 const label=shaft?'weights':'blocks'
 write('summary',mass+' × '+qty(settings.tonnes/mass)+' t '+label+' · '+qty(settings.lift)+' m rise · '+fmt(state.cycleSeconds/60,1)+' min per cycle')
 write('example','With these settings, a full charge draws a net '+fmt(state.netCharge,3)+' kWh. The raised loads store '+fmt(state.capacity,3)+' kWh. Discharging delivers a net '+fmt(state.netRecovery,3)+' kWh.')
 write('capacity',fmt(state.capacity)+' kWh capacity')
 write('available',fmt(state.netRecovery)+' kWh net per cycle')
 write('efficiency',fmt(100*state.netRecovery/state.netCharge,1)+'%')
 view()
 show()
 last=performance.now()
}
function switchTo(id){
 if(layout===id)return
 select(id)
 saveSettings()
}
for(const button of buttons)button.onclick=()=>switchTo(button.dataset.layout)
function study(values,note){
 settings=values
 trials=new Map(layouts.map(id=>[id,bankCycle(settings,id)]))
 for(const key of keys)$(key).value=settings[key]
 write('source',note)
 write('principle',qty(values.tonnes)+' t raised '+qty(values.lift)+' m stores '+fmt(trials.get('tower').read().capacity)+' kWh in each layout. The cranes use a little more energy to clear each stack.')
 $('comparison').replaceChildren()
 for(const button of buttons){
   const id=button.dataset.layout,s=trials.get(id).read()
   const row=$('comparison').insertRow()
   row.dataset.id=id
   const name=document.createElement('button')
   name.textContent=button.textContent
   name.onclick=()=>{switchTo(id);document.querySelector('.systems').scrollIntoView({block:'start'})}
   const header=document.createElement('th')
   header.scope='row'
   header.append(name)
   row.append(header)
   for(const n of [s.capacity,s.netCharge,s.netRecovery,s.cycleSeconds/60])row.insertCell().textContent=fmt(n)
 }
 select(layout)
}
const forward={grip:'Grip',lift:'Lift',carry:'Cross',seat:'Seat',release:'Park',clear:'Clear',return:'Return',lower:'Lower',parked:'Idle'}
const reverse={grip:'Park',lift:'Lower',carry:'Cross',seat:'Lift',release:'Grip',clear:'Lower',return:'Return',lower:'Clear',parked:'Idle'}
function show(){
 const s=state,up=s.mode==='charge',down=s.mode==='discharge'
 const colour=up?'var(--gold)':down?'var(--mint)':'#96daee'
 if(document.body.style.getPropertyValue('--active')!==colour)document.body.style.setProperty('--active',colour)
 write('mode',up?'Charging':down?'Generating':s.complete?'Complete':s.waiting?'Holding':s.full?'Full':s.empty?s.elapsed?'Empty':'Ready':'Holding')
 write('time',fmt(s.elapsed,1)+' s')
 const shaft=layout==='shaft'
 write('position',s.parked+' / '+(shaft?bays:blocks))
 write('velocity',s.lanes.filter(l=>shaft?l.velocity!==0:l.attached).length+' / '+bays)
 write('direction',s.power>0?'Net power in':s.power<0?'Net power out':'Net power')
 write('power',fmt(Math.abs(s.power),1)+' kW')
 const fraction=s.stored/s.capacity
 write('percent',formats[1].format(fraction*100)+'%')
 write('energy',fmt(s.stored))
 for(const k of ['input','returned','loss'])write(k,fmt(s[k],3))
 $('fill').style.width=Math.min(100,fraction*100)+'%'
 s.lanes.forEach((lane,i)=>{
   const b=badges[i]
   if(shaft){
     b.firstElementChild.textContent=Math.round(lane.fraction*100)+'%'
     b.style.setProperty('--fraction',lane.fraction*100+'%')
     return
   }
   const text=s.running?(down?reverse:forward)[lane.phase]:(lane.attached?'Hold':lane.parked===4?'Full':lane.parked?'Park':'Idle')
   if(b.firstElementChild.textContent!==text)b.firstElementChild.textContent=text
   Array.from(b.lastElementChild.children).forEach((led,n)=>{
     const style=n<lane.parked?'lit':lane.attached&&n===lane.parked?'busy':''
     if(led.className!==style)led.className=style
   })
 })
 $('charge').disabled=up||s.full
 $('discharge').disabled=down||s.empty
 $('hold').disabled=!s.running
 $('cycle').disabled=s.auto
 write('cycle',s.auto?'Cycling…':s.elapsed?'New full cycle':'Run full cycle')
 write('progress',s.complete?'Cycle complete. Delivered '+fmt(s.netRecovery)+' kWh after a net charge of '+fmt(s.netCharge)+' kWh.':
   s.waiting?'Fully charged. Discharge begins in '+Math.ceil(s.waiting)+' seconds.':
   up?modes[layout].charge:down?modes[layout].discharge:
   s.full?'All loads at the top. Generate to return them to the bottom.':
   !s.empty?'Brakes engaged. Resume charging or reverse to generate.':
   modes[layout].ready)
 route()
 render(s)
}
function frame(now){
 if(state.running&&!document.hidden){
   state=model.advance(Math.max(0,now-last)/1000*Number($('speed').value))
   show()
 }else render(state)
 last=now
 requestAnimationFrame(frame)
}
for(const name of ['charge','hold','discharge','cycle','reset']){
 $(name).onclick=()=>{
   state=model.command(name)
   last=performance.now()
   show()
 }
}
document.addEventListener('visibilitychange',()=>{last=performance.now()})
$('settings').onsubmit=e=>{
 e.preventDefault()
 study(Object.fromEntries(keys.map(key=>[key,$(key).valueAsNumber])),'Custom trial')
 saveSettings()
}
$('settings').oninput=()=>write('source','Changes pending')
function saveSettings(){
 const url=new URL(location.href)
 url.searchParams.set('layout',layout)
 for(const key of keys)url.searchParams.set(key,settings[key])
 history.replaceState(null,'',url)
}
$('defaults').onclick=()=>{study(example,'Example settings');saveSettings()}
study(params,imported.length===4?'Shared trial':imported.length===2?'Yard allocation':imported.length?'Partly from yard':'Example settings')
last=performance.now()
requestAnimationFrame(frame)
