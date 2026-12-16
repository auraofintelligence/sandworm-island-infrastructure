import {battery,defaults,limits,valid} from './gravity-cycle.js'
import {mountRig} from './gravity-view.js'

const $=id=>document.getElementById(id)
const write=(key,value)=>{if($(key).textContent!==value)$(key).textContent=value}
const query=new URLSearchParams(location.search)
const fmt=(value,places=3)=>{
 if(value!==0&&(Math.abs(value)<10**-places||Math.abs(value)>99999))return value.toExponential(2)
 return value.toLocaleString('en-AU',{maximumFractionDigits:places,minimumFractionDigits:places})
}
const qty=n=>Number(n.toPrecision(6)).toLocaleString('en-AU',{maximumFractionDigits:6})
let model,state,render,config,last
const keys=Object.keys(limits)
const cameras=[...document.querySelectorAll('[data-camera]')]
try{
 render=mountRig(window.THREE,$('tower'),cameras)
}catch(error){
 console.warn('3D view unavailable',error)
 $('tower').hidden=true
 document.querySelector('.viewbar').hidden=document.querySelector('.hint').hidden=true
 $('fallback').hidden=false
 render=s=>{$('fallback').querySelector('span').style.bottom=s.fraction*83+'%'}
}
const params={...defaults}
const imported=['tonnes','lift'].filter(key=>valid(key,Number(query.get(key))))
for(const key of imported)params[key]=Number(query.get(key))
for(const key of keys){
   const [min,max]=limits[key]
   $(key).min=min
   $(key).max=max
}
function study(settings,note){
 config={...settings}
 model=battery(config)
 state=model.read()
 for(const key of keys)$(key).value=config[key]
 write('source',note)
 const ideal=state.capacity
 write('example','This trial draws '+fmt(ideal*100/config.motor)+' kWh to reach the top. It stores '+fmt(ideal)+' kWh and returns '+fmt(ideal*config.generator/100)+' kWh to the load on a full descent.')
 write('top',qty(config.lift)+' m')
 write('capacity',fmt(ideal)+' kWh capacity')
 write('efficiency',qty(100*state.roundTrip)+'%')
 write('summary',qty(config.tonnes)+' tonnes of dry sand · '+qty(config.lift)+' m lift · '+fmt(state.cycleDuration,1)+' s per cycle')
 show()
}
function show(){
 const s=state,up=s.mode==='charge',down=s.mode==='discharge'
 const colour=up?'var(--gold)':down?'var(--mint)':'#96daee'
 if(document.body.style.getPropertyValue('--active')!==colour)document.body.style.setProperty('--active',colour)
 write('mode',up?'Charging':down?'Generating':s.complete?'Cycle complete':s.fraction===1&&!s.auto?'Fully charged':s.fraction||s.auto?'Holding':s.elapsed?'Empty':'Ready')
 write('time',fmt(s.elapsed,1)+' s')
 write('position',fmt(s.position,2)+' m')
 write('velocity',fmt(Math.abs(s.velocity),2)+' m/s')
 write('direction',up?'Power in':down?'Power out':'Electrical power')
 write('power',fmt(Math.abs(s.power),1)+' kW')
 write('percent',fmt(s.fraction*100,1)+'%')
 write('energy',fmt(s.stored))
 write('available',fmt(s.available)+' kWh available')
 for(const k of ['input','returned','loss'])write(k,fmt(s[k]))
 $('pointer').style.bottom=$('fill').style.width=s.fraction*100+'%'
 $('charge').disabled=up||s.fraction===1
 $('discharge').disabled=down||s.fraction===0
 $('hold').disabled=!s.running
 $('cycle').disabled=s.auto
 write('cycle',s.auto?'Cycling…':s.elapsed?'New full cycle':'Run full cycle')
 const message=s.complete?'Cycle complete. Recovered '+fmt(s.returned)+' kWh from '+fmt(s.input)+' kWh in.':
   s.auto?(up?'Lifting to the top. The brake will hold for 3 seconds.':down?'The descending weight is driving the generator.':'Holding for 3 seconds before generating.') :
   up?'Lifting with grid power. Hold stops the weight at its current height.':
   down?'The descending weight is driving the generator. Hold to stop.':
   s.fraction?'Brake engaged. Generate to lower the weight or start a new cycle.':
   'Charge manually or run a full lift, 3-second hold and descent.'
 write('progress',message)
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
 const numbers=Object.fromEntries(keys.map(key=>[key,$(key).valueAsNumber]))
 study(numbers,'Custom trial')
}
$('settings').oninput=()=>write('source','Changes pending')
$('defaults').onclick=()=>study(defaults,'Example settings')
study(params,imported.length===2?'Yard allocation':imported.length?'Partly from yard':'Example settings')
last=performance.now()
requestAnimationFrame(frame)
