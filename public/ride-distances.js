import {layout} from './island-growth.js'
import {defaultRide} from './ride-motion.js'

const km=m=>(m/1000).toFixed(2)+' km'
const time=s=>Math.floor(Math.round(s)/60)+':'+String(Math.round(s)%60).padStart(2,'0')
const metres=m=>m<1?m.toFixed(2):Math.round(m)

function sections(line,stops,reverse){
 const names=line.stops.map(id=>stops[id].name)
 const rows=line.distances.map((distance,i)=>{
  const a=names[i],b=names[(i+1)%names.length]
  return {from:reverse?b:a,to:reverse?a:b,distance,...line.timing[reverse?1:0][i]}
 })
 return reverse?rows.reverse():rows
}

function csv({lines,stops},stage,c){
 const rows=[['Line','Open in trial','Direction','From','To','Distance (m)','Peak (km/h)','Moving time (s)',
  'Final braking distance (m)','Cruise limit (km/h)','Acceleration (m/s²)','Braking (m/s²)','Lateral limit (m/s²)']]
 for(const line of lines)for(const reverse of [false,true])for(const r of sections(line,stops,reverse)){
  rows.push([line.name,stage.includes(line.id)?'Yes':'No',reverse?'Reverse':'Forward',r.from,r.to,
   r.distance.toFixed(2),r.peakKmh.toFixed(2),r.seconds.toFixed(2),r.finalBrakingM.toFixed(2),c.speed,c.accel,c.brake,c.corner])
 }
 const text=rows.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')
 return 'data:text/csv;charset=utf-8,'+encodeURIComponent('\uFEFF'+text)
}

export function rideDistances(host){
 host.innerHTML=`<div class="grow-box rc-distances">
  <div class="rc-tools">
   <h3>Station to station</h3>
   <select id="rc-line" aria-label="Line to compare"></select>
   <button type="button" id="rc-reverse" aria-pressed="false">⇄ Reverse</button>
   <a id="rc-csv" download="station-distances.csv">All 8 lines both ways (CSV) ↓</a>
  </div>
  <p id="rc-total" role="status"></p>
  <table aria-label="Proposed journeys between neighbouring stations" aria-describedby="rc-note">
   <thead><tr><th scope="col">From → to</th><th scope="col">Distance</th><th scope="col">Peak speed</th>
    <th scope="col">Moving time</th><th scope="col">Final braking</th></tr></thead>
   <tbody></tbody>
  </table>
  <p id="rc-note">Moving time (min:sec) excludes station waits and operating margins. Final braking shows how far from the next station the vehicle starts slowing for its stop. It may slow earlier for bends.</p>
 </div>`
 const select=host.querySelector('#rc-line'),reverse=host.querySelector('#rc-reverse')
 const body=host.querySelector('tbody'),total=host.querySelector('#rc-total')
 let graph,active,back=false
 function draw(){
  const line=graph.lines[Number(select.value)]
  const rows=sections(line,graph.stops,back)
  const longest=Math.max(...line.distances)
  const status=active.includes(line.id)?'Open in this trial':'Preview only'
  total.textContent=[status,km(line.length),rows.length+' sections',time(rows.reduce((s,r)=>s+r.seconds,0))+' moving'].join(' · ')
  body.style.setProperty('--rc-colour',line.colour)
  body.replaceChildren()
  for(const r of rows){
   const row=body.insertRow()
   const label=document.createElement('th')
   label.scope='row'
   label.textContent=r.from+' → '+r.to
   row.append(label)
   const distance=row.insertCell()
   distance.style.setProperty('--rc-span',100*r.distance/longest+'%')
   distance.textContent=r.distance.toLocaleString('en-AU',{minimumFractionDigits:2,maximumFractionDigits:2})+' m'
   row.insertCell().textContent=Number(r.peakKmh.toFixed(1))+' km/h'
   row.insertCell().textContent=time(r.seconds)
   row.insertCell().textContent=metres(r.finalBrakingM)+' m'
  }
 }
 select.onchange=draw
 reverse.onclick=()=>{back=!back;reverse.setAttribute('aria-pressed',back);draw()}
 return {update(stage,c){
  const next=layout(stage,c)
  if(graph===next)return
  graph=next
  active=stage.slice()
  if(!select.options.length)for(const line of graph.lines)select.add(new Option(line.name,line.id))
  host.querySelector('#rc-csv').href=csv(graph,active,{...defaultRide,...c})
  draw()
 }}
}
