import {borerCapacity,borerDefaults} from './borer-capacity.js'
import {layout} from './island-growth.js'

const fmt=(x,d=1)=>x.toLocaleString('en-AU',{maximumFractionDigits:d})
const fields=[
 ['machines','Machines available',1,32,1],['drives','Independent work fronts',1,32,1],['yards','Production lines',1,32,1],
 ['pace','Sand trial · metres per machine per day',1,300,.0001],
 ['diameter','Cut diameter (metres)',1,4.5,.1],['months','Target time (30-day months)',1,60,1],
 ['wetRate','Return belt · wet tonnes per hour',10,360,5],['washRate','Wash plant · wet tonnes per hour',10,360,5],
 ['batchRate','Mixer · cubic metres per hour',1,40,1],['bays','Banks of moulds',1,22,1],['cureHours','Time in mould (hours)',1,36,.5],
 ['install','Minutes to install a ring',1,60,1]
]
const slider=([k,name,min,max,step])=>'<label>'+name+' <output for="bf-'+k+'"></output><input id="bf-'+k+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+(borerDefaults[k]??12)+'"></label>'
const name=k=>({'Wet return':'Wet sand conveyor','Available drives':'Independent work fronts','Seals & checks':'Seals and checks','Moulds & curing':'Moulds and curing'}[k]||k)
const km=n=>fmt(n/1000,2)+' km'
const bars=rows=>{
 const max=Math.max(...rows.map(r=>r[1]))
 return rows.map(([title,rate])=>'<div><span>'+title+'</span><i><b style="width:'+100*rate/max+'%"></b></i><strong>'+km(rate*30)+'</strong></div>').join('')
}
export function fleetStudy(host){
 const {lines}=layout([])
 const el=k=>host.querySelector('#bf-'+k)
 let selected=[]
 host.innerHTML=`
  <p class="eyebrow">Construction · Minjerribah</p>
  <h2>How many borers could we keep digging?</h2>
  <p>The Nashville example gives two machines 3 miles together in 30 days. That’s 4.83 km for the pair, or 80.47 metres a day each. Try that pace in island sand, then change it as local tests come in.</p>
  <div class="grow-box">
   <div class="g-two">
    <label>Route length<select id="bf-scope"><option value="all">All eight island lines</option><option value="selected">Lines open in the travel trial</option><option value="loop">Dunwich loop</option><option value="pair">Nashville distance · 4.83 km</option></select></label>
    <label>Excavation<select id="bf-bores"><option value="1">One bore along each route</option><option value="2">Twin bores along each route</option></select></label>
   </div>
   <p id="bf-length"></p>
   <div class="g-three">${fields.slice(0,6).map(slider).join('')}</div>
   <p>Each work front needs a place to launch and a way to recover its machine. Each production line supplies rings, takes sand away and washes it. A yard can house several lines.</p>
   <div class="g-switch"><button id="bf-pair">Two machines · Nashville pace</button><button id="bf-match">Size the fleet for my target</button><button id="bf-reset">Reset</button></div>
   <div id="bf-result" role="status"></div>
   <div id="bf-chart"></div>
   <p id="bf-goal"></p>
  </div>
  <div class="grow-box">
   <h3>Where would the work slow down?</h3>
   <p>Change one production line below. Every other line gets the same equipment.</p>
   <div class="g-three">${fields.slice(6).map(slider).join('')}</div>
   <div id="bf-limits"></div>
   <p id="bf-material"></p>
   <p>Try the <a href="tunnel-studio.html?start=straddie&amp;service=stages">Mallon construction sequence →</a> for individual rings, or <a href="#peak">choose the lines for the travel trial →</a>.</p>
  </div>
  <details class="reading-detail"><summary>Hard rock, sand and time on site</summary>
   <p>The <a href="https://www.youtube.com/watch?v=rpS9TGlGoHI&amp;t=41s" target="_blank" rel="noopener">Nashville discussion at 0:41 ↗</a> supplies the comparison figure. <a href="https://www.boringcompany.com/prufrock" target="_blank" rel="noopener">The Boring Company ↗</a> describes two Prufrock-MB machines cutting limestone there. We use the distance as a planning scenario. Sustained rates on Minjerribah remain unknown.</p>
   <p>For local trials, log the sand grading, groundwater pressure, time spent supporting the face, belt loads, water treatment, lining strength and downtime. Compare installed metres over a whole month. Change the sand pace separately from the plant rates. The model makes no automatic speed adjustment for geology.</p>
   <p>These are minimum cutting times at steady output. The machines and production lines are assumed ready on day one, running continuously with their supplies shared. Installation overlaps cutting. The result excludes survey, launch and recovery, curing the first batch, breakdowns, moves, access shafts, passing bays, stations, fit-out and approval time. Work fronts still need separate designs.</p>
   <p>The Mallon example assumes 1.6 dry tonnes per cubic metre, with water adding 25% to that mass. Six pieces make a ring about 1.5 metres long, the five-foot advance now described for Prufrock. Smaller sections scale the trial lining below a 4.2672 m cut. Passenger vehicles need separate clearance checks, especially in small service bores. Track layout and number of bores are separate choices.</p>
  </details>`
 function read(){
  const scope=el('scope').value
  el('bores').disabled=scope==='pair'
  const ids=scope==='all'?lines.map(l=>l.id):scope==='loop'?[0]:selected
  const length=ids.reduce((sum,i)=>sum+lines[i].length,0)
  const metres=scope==='pair'?borerDefaults.metres:length*Number(el('bores').value)
  el('length').textContent=scope==='pair'?'4.83 km of total excavation for the pair.':km(length)+' of routes · '+km(metres)+' to excavate. Track arrangements and the number of bores need separate design checks.'
  const options={metres}
  for(const [k] of fields){
   options[k]=el(k).valueAsNumber
   el(k).previousElementSibling.value=fmt(options[k],2)
  }
  return options
 }
 let target
 function render(){
  const d=read()
  target=null
  el('match').disabled=true
  el('chart').replaceChildren()
  for(const key of ['goal','limits','material','result'])el(key).textContent=''
  if(!d.metres){
   el('result').textContent='No routes selected. Open a line in the travel trial or choose another route length.'
   return
  }
  let r
  try{r=borerCapacity(d)}catch(err){el('result').textContent=err.message;return}
  const needed=d.metres/(30*d.months)
  target={machines:Math.ceil(needed/r.perMachine),yards:Math.ceil(needed/r.yardRate)}
  const fits=Math.max(target.machines,target.yards)<=32
  el('match').disabled=!fits
  el('result').innerHTML='<h3>'+km(r.rate*30)+' per 30 days · at least '+fmt(Math.ceil(r.days-1e-8),0)+' days</h3><p>Pace limited by '+name(r.bottleneck).toLowerCase()+' · '+r.active+' of '+d.machines+' machines active. The plant can support '+fmt(r.shared)+' metres per day in total.</p>'
  el('chart').innerHTML='<h3>Output over 30 days</h3>'+bars([['Cutting capacity alone',r.theoretical],['With access and installation',r.active*r.perMachine],['With production limits',r.rate],['Your target',needed]])
  el('goal').textContent='For '+d.months+' months at these rates, allow at least '+fmt(target.machines)+' machines, '+fmt(target.machines)+' independent work fronts and '+fmt(target.yards)+' production lines.'+(fits?'':' This exceeds the 32-unit controls. Try a longer period or more throughput per line.')
  const limits=r.limits.slice().sort((a,b)=>a.rate-b.rate).slice(0,4)
  el('limits').innerHTML='<h3>Four slowest steps per production line · 30 days</h3>'+bars(limits.map(l=>[name(l.name),l.rate]))
  el('material').textContent=fmt(r.rings,0)+' rings · '+fmt(r.pieces,0)+' pieces · '+fmt(r.linerVolume,0)+' cubic metres of lining. The whole cut sends back about '+fmt(r.wetTonnes,0)+' wet tonnes including '+fmt(r.dryTonnes,0)+' tonnes of dry material.'
 }
 el('pair').onclick=()=>{el('machines').value=2;el('drives').value=2;el('pace').value=borerDefaults.pace;render()}
 el('match').onclick=()=>{
  if(!target)return
  el('machines').value=el('drives').value=target.machines
  el('yards').value=target.yards
  render()
 }
 el('reset').onclick=()=>{
  for(const [k] of fields)el(k).value=borerDefaults[k]??12
  el('scope').value='all'
  el('bores').value=1
  render()
 }
 host.addEventListener('input',render)
 return ids=>{selected=ids.slice();render()}
}
