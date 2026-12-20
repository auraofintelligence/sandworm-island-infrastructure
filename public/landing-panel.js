import {landingLoad,vessels} from './landing-load.js'
import {drawTraveller,layoutCrowd,portraitSheet} from './traveller-sprites.js'

const el=name=>document.getElementById('landing-'+name)
const canvas=el('crowd'),ctx=canvas.getContext('2d')
const people=portraitSheet
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const controls={}
let ship,load,positions=[],step=0,playing=false,frame=0,started=0,single=false
const spec=[
 ['people','People arriving',0,398,348],
 ['cars','Cars on deck',0,60,0],
 ['occupants','People in each car',1,8,3],
 ['busShare','Of those on foot, taking the bus',0,100,100],
 ['buses','Buses at the stop',0,12,3],
 ['seats','Places on each bus',1,120,50]
]
function tile(index){
 return '<i aria-hidden="true" class="landing-tile" style="--col:'+(index%2)+';--row:'+Math.floor(index/2)+'"></i>'
}
for(const v of [vessels.at(-1),...vessels.slice(0,-1)]){
 const button=document.createElement('button')
 button.type='button'
 button.value=v.id
 const label=v.id==='legacy'||v.id==='both'?' example':v.id==='calypso'?' in 2013':' max'
 button.innerHTML='<span class="landing-pair">'+tile(v.tile)+(v.id==='both'?tile(1):'')+'</span><b>'+v.name+'</b><small>'+v.seats+label+'</small>'
 button.onclick=()=>choose(v)
 el('pick').append(button)
}
for(const [key,caption,min,max,value] of spec){
 const label=document.createElement('label'),input=document.createElement('input'),out=document.createElement('output')
 Object.assign(input,{type:'range',id:'load-'+key,min,max,value,step:1})
 out.htmlFor=input.id
 label.append(caption,out,input)
 el('sliders').append(label)
 controls[key]=input
 input.oninput=()=>update(step===1)
}
function choose(v){
 single=false
 ship=v
 for(const b of el('pick').children)b.setAttribute('aria-pressed',b.value===v.id)
 controls.people.max=v.seats
 controls.people.value=v.seats
 controls.cars.max=v.slots
 controls.cars.value=v.slots
 el('name').textContent=v.name
 el('note').textContent=v.id==='both'?'198 on Yalingbila and 150 on Legacy in this example.':v.note
 for(const [k,x] of Object.entries(controls))x.parentElement.hidden=!v.slots&&['cars','occupants'].includes(k)
 el('one').textContent='Compare with one full bus'
 update()
}
function leavesAt(rank){
 if(rank>=load.queue)return .19*(rank-load.queue)/Math.max(1,load.people-load.queue)
 if(rank>=load.boarded)return 2
 return .23+.74*rank/load.boarded
}
function draw(){
 const w=canvas.width,h=canvas.height
 ctx.clearRect(0,0,w,h)
 if(!people.naturalWidth)return
 for(let i=0;i<positions.length;i++){
  const p=positions[i],rank=positions.length-i-1
  // The front of the group is bound for the buses. Other travellers leave
  // separately during the first part of the transfer.
  if(step>0&&step>=leavesAt(rank))continue
  drawTraveller(ctx,p)
 }
}
function resize(){
 const scale=Math.min(2,window.devicePixelRatio||1)
 canvas.width=Math.round(canvas.clientWidth*scale)
 canvas.height=Math.round(canvas.clientHeight*scale)
 if(load&&canvas.width&&canvas.height){positions=layoutCrowd(canvas,load.people);draw()}
}
function progress(){
 const count=step===0?load.people:positions.reduce((n,_,i)=>n+Number(step<leavesAt(i)),0)
 const on=Math.min(load.boarded,Math.max(0,Math.floor((step-.23)/.74*load.boarded)+1))
 const title=single?count+' in one busload':step===0?count+' people arriving':step>=1?count+' still waiting':count+' on the landing'
 el('count').textContent=title
 canvas.setAttribute('aria-label',title+'. Each person represents one traveller.')
 el('status').textContent=single?'Same scale':step===0?load.queue+' want the bus':on+' on board'
 const seats=controls.seats.valueAsNumber
 for(const [i,cell] of [...el('fleet').children].entries()){
  const n=step?Math.max(0,Math.min(load.loads[i],on-i*seats)):load.loads[i]
  cell.lastElementChild.textContent=n+' / '+seats
  cell.setAttribute('aria-label','Bus '+(i+1)+', '+n+' of '+seats+' places')
  cell.style.setProperty('--filled',100*n/seats+'%')
 }
 el('play').textContent=step>=1?(reduced.matches?'Showing who waits':'Replay boarding'):playing?'Pause':step?'Resume':reduced.matches?'Show who waits':'Board the buses'
 el('play').disabled=!load.people||(step===1&&reduced.matches)
 el('rewind').disabled=step===0
 draw()
}
function stop(){
 cancelAnimationFrame(frame)
 playing=false
}
function update(keep=false){
 stop()
 step=keep?1:0
 const values=Object.fromEntries(Object.entries(controls).map(([k,x])=>[k,x.valueAsNumber]))
 load=landingLoad(single?{id:ship.id,people:values.seats,buses:1,seats:values.seats}:{id:ship.id,...values})
 if(!single){
 controls.cars.max=load.maxCars
 controls.cars.value=load.cars
 }
 for(const [k,x] of Object.entries(controls)){
  const label=x.value+(k==='busShare'?'%':k==='people'?' / '+ship.seats:k==='cars'?' / '+ship.slots:'')
  x.previousElementSibling.value=label
  x.setAttribute('aria-valuetext',label)
 }
 el('cars').hidden=single||!ship.slots
 el('cars').innerHTML='<span>'+load.cars+' cars · '+load.drivers+' people</span><div>'+tile(7).repeat(load.cars)+'</div>'
 el('fleet').innerHTML=load.loads.map(()=>'<div>'+tile(6)+'<span></span></div>').join('')
 el('fleet').hidden=!load.loads.length
 el('result').innerHTML='<strong>'+load.boarded+' can board · '+load.waiting+' wait</strong>'+
  (load.drivers?load.drivers+' travel in cars. ':'')+(load.other?load.other+' travel another way. ':'')+
  (load.queue?'The whole queue needs '+load.needed+(load.needed===1?' bus.':' buses.'):'Nobody needs a bus.')
 el('fit').hidden=!load.waiting||load.needed>12
 el('fit').textContent='Try '+load.needed+(load.needed===1?' bus':' buses')
 el('play').parentElement.hidden=single
 el('result').hidden=single
 resize()
 progress()
}
const duration=5400
function tick(now){
 step=Math.min(1,Math.max(0,(now-started)/duration))
 if(step===1)stop()
 progress()
 if(playing)frame=requestAnimationFrame(tick)
}
el('play').onclick=()=>{
 if(playing){stop();progress();return}
 if(reduced.matches){step=1;progress();return}
 if(step>=1)step=0
 playing=true
 started=performance.now()-step*duration
 frame=requestAnimationFrame(tick)
}
el('rewind').onclick=()=>{stop();step=0;progress()}
el('fit').onclick=()=>{controls.buses.value=load.needed;update(step===1)}
el('one').onclick=()=>{
 single=!single
 for(const [key,x] of Object.entries(controls)){
  x.parentElement.hidden=single?key!=='seats':!ship.slots&&['cars','occupants'].includes(key)
 }
 el('one').textContent=single?'Back to ferry crowd':'Compare with one full bus'
 el('name').textContent=single?'One full bus':ship.name
 el('note').textContent=single?'Change the places to see the size of a single busload. Actual vehicle capacity needs confirmation.':ship.note
 for(const b of el('pick').children)b.setAttribute('aria-pressed',!single&&b.value===ship.id)
 update()
}
people.addEventListener('load',draw)
people.onerror=()=>{el('status').textContent='Crowd image unavailable'}
new ResizeObserver(resize).observe(canvas)
document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();progress()}})
choose(vessels.at(-1))
