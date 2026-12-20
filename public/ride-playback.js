// Count only intermediate holds. Boarding, terminating and charging use
// separate space, so this is a lower bound for station design.
export function stationHolds(rides){
 const events=[]
 for(const r of rides)for(const path of [r.path,r.emptyPath]){
  for(let i=1;i<path.length;i++){
   const start=path[i-1].exit,end=path[i].enter,id=path[i].from
   if(end>start)events.push({id,time:start,change:1},{id,time:end,change:-1})
  }
 }
 const counts=[]
 const peak={count:events.length/2,max:0}
 for(const {id,time,change} of events.sort((a,b)=>a.time-b.time||a.change-b.change)){
  counts[id]=(counts[id]||0)+change
  if(counts[id]>peak.max)Object.assign(peak,{max:counts[id],id,time})
 }
 return peak
}

const clock=t=>[t/3600,t/60%60,t%60].map(n=>String(Math.floor(n)).padStart(2,'0')).join(':')

// Keep only journeys intersecting each minute. A pod moving through a
// station can finish one reservation and enter the next in the same second.
function timeline(rides){
 const minutes=[],events=new Map(),bars=Array(64).fill(0)
 let start=Infinity,end=0
 for(const ride of rides){
  start=Math.min(start,ride.at)
  end=Math.max(end,ride.arrival)
  for(let m=Math.floor(ride.at/60);m*60<ride.arrival;m++)(minutes[m]??=[]).push(ride)
  for(const path of [ride.emptyPath,ride.path])for(const e of path){
   events.set(e.enter,(events.get(e.enter)||0)+1)
   events.set(e.exit,(events.get(e.exit)||0)-1)
  }
 }
 for(const ride of rides)bars[Math.floor((ride.at-start)*bars.length/(end-start))]+=ride.n
 const times=[...events.keys()].sort((a,b)=>a-b)
 let moving=0,max=0,peak=start
 for(const [i,t] of times.entries()){
  moving+=events.get(t)
  if(moving>max){
   max=moving
   peak=Math.floor((t+times[i+1])/2)
  }
 }
 function frame(time){
  const moving=[],waiting=new Map(),bays=[]
  let riders=0,empty=0,queue=0
  for(const r of minutes[Math.floor(time/60)]||[]){
   if(time<r.at||time>=r.arrival)continue
   const pickup=time<r.leave
   if(pickup){
    waiting.set(r.from,(waiting.get(r.from)||0)+r.n)
    queue+=r.n
   }
   const path=pickup?r.emptyPath:r.path
   const edge=path.find(e=>time>=e.enter&&time<e.exit)
   if(!edge){
    const held=path.find((e,i)=>i&&path[i-1].exit<=time&&time<e.enter)
    if(held)bays.push(held.from)
    continue
   }
   moving.push({edge,empty:pickup})
   if(pickup)empty++
   else riders+=r.n
  }
  return {time,moving,waiting,riders,empty,queue,bays}
 }
 return {start,end,peak,bars,frame,hold:stationHolds(rides)}
}

export function ridePlayback(host,paint){
 host.innerHTML=`<div class="rc-playback">
  <div class="rc-line"><b id="rc-clock"></b><button type="button" id="rc-zoom" hidden>Show island</button></div>
  <div id="rc-replay">
   <div id="rc-bars" aria-hidden="true"></div>
   <input id="rc-time" type="range" aria-label="Time in the simulated day" step="1">
   <div class="rc-actions">
    <button type="button" id="rc-play">Play 60×</button>
    <button type="button" id="rc-first">First call</button>
    <button type="button" id="rc-peak" title="Jump to the most vehicles moving at once">Busiest</button>
   </div>
   <div class="rc-counts"><span id="rc-loaded"></span><span id="rc-empty"></span><span id="rc-waiting"></span><span id="rc-held"></span></div>
   <p>Bars show when served riders called. The map estimates positions between booked section times.</p>
  </div>
 </div>`
 const el=id=>host.querySelector('#rc-'+id)
 const play=el('play'),slider=el('time'),zoom=el('zoom')
 let day,time,frame,previous,loop=false,close=false
 function draw(t){
  time=Math.min(day.end,t)
  const f=day.frame(time),occupied=f.moving.length-f.empty
  paint.traffic(f)
  const stamp=clock(time)
  el('clock').textContent=stamp+' · '+f.moving.length+' moving'
  slider.value=Math.floor(time)
  slider.setAttribute('aria-valuetext',stamp)
  el('bars').style.setProperty('--rc-now',(time-day.start)*100/(day.end-day.start)+'%')
  el('loaded').textContent=occupied+' occupied ('+f.riders+' aboard)'
  el('empty').textContent=f.empty+' empty'
  el('held').textContent=f.bays.length+' pulled aside'
  el('waiting').textContent=f.queue+' waiting or boarding'
 }
 function stop(){
  cancelAnimationFrame(frame)
  frame=null
  play.textContent='Play 60×'
 }
 function step(now){
  if(document.hidden||!host.getClientRects().length)return stop()
  draw(time+Math.max(0,now-previous)*.06)
  previous=now
  if(time>=day.end)return stop()
  frame=requestAnimationFrame(step)
 }
 play.onclick=()=>{
  if(frame!=null)return stop()
  if(time>=day.end)draw(day.start)
  previous=performance.now()
  play.textContent='Pause'
  frame=requestAnimationFrame(step)
 }
 slider.oninput=()=>{stop();draw(slider.valueAsNumber)}
 el('first').onclick=()=>{stop();draw(day.start)}
 el('peak').onclick=()=>{stop();draw(day.peak)}
 function view(){zoom.textContent=close?'Show island':'Zoom to loop'}
 zoom.onclick=()=>{close=!close;paint.zoom(close);view()}
 return {start(t){if(!day)return;stop();draw(Math.max(day.start,t));if(!matchMedia('(prefers-reduced-motion: reduce)').matches)play.click()},hold(){if(day?.hold.max){stop();draw(day.hold.time)}},update(stage,result){
  stop()
  const only=stage.length===1&&stage[0]===0
  if(only!==loop){loop=only;close=only}
  zoom.hidden=!loop
  view()
  const rides=result?.rides||[]
  el('replay').hidden=!rides.length
  if(!rides.length){
   day=null
   paint.traffic(null)
   el('clock').textContent='Tap a stop on the map to change destination.'
   return
  }
  day=timeline(rides)
  slider.min=day.start
  slider.max=day.end
  const largest=Math.max(...day.bars)
  el('bars').innerHTML=day.bars.map(n=>'<i style="height:'+(n?Math.max(7,100*n/largest):0)+'%"></i>').join('')
  draw(rides.length===1?day.start:day.peak)
 }}
}
