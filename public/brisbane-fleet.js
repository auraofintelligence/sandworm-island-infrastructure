import {mainCuts,branchCuts,serviceCuts,brisbaneDefaults,simulateBrisbane} from './brisbane-model.js?v=threefleets'
import {schemes} from './brisbane-links.js?v=threefleets'

const format=(n,d=0)=>n.toLocaleString('en-AU',{maximumFractionDigits:d})
const km=n=>format(n,3)+' km'
const calendar=new Intl.DateTimeFormat('en-AU',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})
const date=iso=>calendar.format(new Date(iso+'T00:00:00Z'))
const fields=[
  ['lines','Assembly lines',1,16],['cadence','Days per TBM per line',1],['lead','Days to build pilot'],
  ['commission','Commissioning days'],['pilot','Days to prove pilot'],['reserve','Testing reserve (days)',0,2030],
  ['drive','Metres per drive',1],['crews','Drive crews'],['advance','Metres per TBM per day',0,null,'any'],
  ['launchGap','Days between launches'],['relaunch','Days to relocate a TBM'],
  ['plants','Lining plants'],['moulds','Sets of six moulds'],['spoil','Wet spoil (tonnes per hour)',0,null,'any']
]
const templates=schemes.map(({name,...settings})=>settings)
export const fleetGroups=[
  {label:'Main tunnels',cuts:mainCuts,diameter:brisbaneDefaults.diameter,drive:brisbaneDefaults.drive},
  {label:'Short links',cuts:branchCuts,diameter:3,drive:600},
  {label:'Services & robots',cuts:serviceCuts,diameter:1.5,drive:600}
]

export function renderFleet(host){
  const initial=i=>({...brisbaneDefaults,diameter:fleetGroups[i].diameter,drive:fleetGroups[i].drive})
  const fleets=fleetGroups.map((_,i)=>initial(i))
  let which=0,study,clock=0,day=0
  host.innerHTML='<div class="bf-shell">'+
    '<h2>How far could the fleet dig?</h2>'+
    '<p>Prove one machine, then keep the assembly lines running. Compare finished drives by the start of testing. Each fleet has its own crews, moulds and spoil equipment.</p>'+
    '<div class="bf-switch"><div role="group" aria-label="Independent fleet trials">'+
    fleetGroups.map(({label},i)=>'<button type="button" data-fleet="'+i+'">'+label+'</button>').join('')+'</div>'+
    '<label>Cut diameter <select id="bf-cut"></select></label>'+
    '<span id="bf-size"></span></div>'+
    '<div class="bf-heading"><h3>Compare production plans</h3><span id="bf-through"></span></div>'+
    '<div class="bf-plans" role="group" aria-label="Choose a production plan">'+schemes.map(({name,lines,cadence,launchGap})=>
      '<button type="button"><span><b>'+name+'</b><small>'+lines+' × one TBM every '+cadence+' days · launch gap '+launchGap+' days</small></span>'+
      '<span class="bf-track"><i></i></span><strong></strong></button>').join('')+'</div>'+
    '<p class="bf-caption">Select a plan to replay it below. Bars count whole drives only. All three use the same crews and supply limits.</p>'+
    '<div class="bf-plot">'+
    '<div class="bf-heading"><h3 id="bf-day"></h3><span id="bf-phase"></span></div>'+
    '<div class="bf-km"><strong id="bf-whole"></strong> <span id="bf-progress"></span></div>'+
    '<div class="bf-chart" aria-hidden="true">'+
    '<svg viewBox="0 0 1000 140" preserveAspectRatio="none">'+
    '<rect id="bf-reserve" height="140"/><path class="bf-grid" d="M0 2H1000M0 70H1000M0 139H1000"/>'+
    '<path id="bf-total"/><path id="bf-complete"/><path id="bf-cursor"/></svg>'+
    '<small id="bf-peak"></small></div>'+
    '<input type="range" id="bf-slider" aria-label="Programme day" min="0" step="1">'+
    '<div class="bf-axis"><span>1 Jan 2027</span><span>23 July 2032</span></div>'+
    '<div class="bf-actions"><button type="button" id="bf-play">Play</button><button type="button" id="bf-handover">Handover</button>'+
    '<button type="button" id="bf-opening">Opening day</button></div>'+
    '<p class="bf-key"><span>Whole drives</span><span>All excavation</span><span>Testing reserve</span></p>'+
    '<dl class="bf-facts">'+['In assembly','Serial TBMs built','Commissioning','Digging','Waiting or moving','Drives finished'].map(label=>
      '<div><dt>'+label+'</dt><dd></dd></div>').join('')+'</dl>'+
    '<p id="bf-limit"></p><p id="bf-material"></p></div>'+
    '<details><summary>Change production, crews and supplies</summary>'+
    '<form id="bf-settings"><div class="bf-fields">'+fields.map(([key,label,min=0,max,step=1])=>
      '<label>'+label+'<input type="number" required name="'+key+'" min="'+min+'" '+(max?'max="'+max+'" ':'')+'step="'+step+'"></label>'
    ).join('')+'</div><div class="bf-actions"><button type="submit">Update trial</button><button type="button" id="bf-reset">Reset this fleet</button></div>'+
    '<p id="bf-status" role="status"></p></form></details>'+
    '<details><summary>What the model counts</summary><p id="bf-pilot"></p><p id="bf-limits"></p>'+
    '<p>Each serial line assembles one machine at a time. The lines start at staggered intervals. Each machine needs commissioning and a free drive crew. New and returning TBMs share the launch queue. Relocation starts after a drive finishes.</p>'+
    '<p>The shaded period is for fit-out and testing. The factory keeps working. Excavation in that period can go to later projects. Only whole drives finished before the reserve count towards the handover comparison.</p>'+
    '<p>Each metre needs six segments. A mould set stays occupied for pouring, eight hours of curing and 12 minutes of unloading. Each lining plant mixes 6 m³/h, lifts one segment every two minutes and checks one set every ten minutes. The first batches cure during commissioning. Wet spoil assumes 1.6 dry tonnes per m³ plus 25% water by mass.</p>'+
    '<p>This is a continuous 24-hour capacity trial. Daily advance must allow for stoppages. It assumes enough sites and orders. Stations, land, approvals, route conditions, delivery logistics and passenger readiness need separate studies.</p></details>'+
    '</div>'
  const $=id=>host.querySelector('#bf-'+id)
  const form=$('settings'),slider=$('slider'),cut=$('cut')
  const buttons=[...host.querySelectorAll('[data-fleet]')]
  const plans=[...host.querySelectorAll('.bf-plans button')]
  const counts=[...host.querySelectorAll('dd')]
  function stop(){
    cancelAnimationFrame(clock)
    clock=0
    $('play').textContent='Play'
  }
  function show(t){
    day=t
    const r=study.daily[t],x=1000*t/study.days
    slider.value=t
    slider.setAttribute('aria-valuetext',date(r.date)+' · '+km(r.completeKm)+' complete')
    $('day').textContent=date(r.date)
    $('phase').textContent=t===study.days?'Opening day':t===study.handover.day?'Handover':
      t>study.handover.day?'After handover':r.date<study.gate?'Pilot programme':'Serial production'
    $('whole').textContent=km(r.completeKm)
    $('progress').textContent='in whole drives · '+km(r.partialKm)+' unfinished'
    $('cursor').setAttribute('d','M'+x+' 0V140')
    const fleet=[r.building,r.serial,r.commissioning,r.digging,r.idle,r.drives]
    fleet.forEach((n,i)=>counts[i].textContent=format(n))
    $('limit').textContent=r.bottleneck+' · '+format(r.rate,1)+' m/day fleet capacity · '+format(r.launches)+' launches so far'
    $('material').textContent=km(r.km)+' excavated · '+format(r.segments)+' segments · '+format(r.volume)+' m³ in place · '+format(r.tonnes)+' t wet spoil'
  }
  function redraw(){
    stop()
    const settings=fleets[which]
    const trials=templates.map(template=>simulateBrisbane({...settings,...template}))
    const selected=templates.findIndex(template=>Object.keys(template).every(k=>template[k]===settings[k]))
    study=trials[selected]||simulateBrisbane(settings)
    const {daily,handover,final,days}=study
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(which===i)))
    cut.innerHTML=fleetGroups[which].cuts.map(n=>'<option value="'+n+'">'+n+' m</option>').join('')
    cut.value=settings.diameter
    $('size').textContent=format(study.inner,2)+' m clear · '+format(settings.drive)+' m drives'
    $('through').textContent='By '+date(study.cutoff)
    const max=Math.max(.001,...trials.map(t=>t.handover.completeKm))
    plans.forEach((b,i)=>{
      const trial=trials[i].handover
      b.setAttribute('aria-pressed',String(i===selected))
      b.querySelector('i').style.width=100*trial.completeKm/max+'%'
      b.querySelector('strong').textContent=km(trial.completeKm)
    })
    slider.max=days
    const top=Math.max(1,final.km)
    $('peak').textContent=km(top)
    const x=i=>(1000*i/days).toFixed(2),y=n=>(139-136*n/top).toFixed(2)
    $('reserve').setAttribute('x',x(handover.day))
    $('reserve').setAttribute('width',1000-Number(x(handover.day)))
    let total='M0 139',complete=total
    for(const r of daily){
      if(r.day%4===0||r.day===days)total+='L'+x(r.day)+' '+y(r.km)
      if(r.day&&r.drives!==daily[r.day-1].drives)complete+='H'+x(r.day)+'V'+y(r.completeKm)
    }
    $('total').setAttribute('d',total)
    $('complete').setAttribute('d',complete+'H1000')
    $('pilot').textContent='One pilot is due on '+date(study.pilotBuilt)+'. Trials begin '+date(study.pilotLaunch)+
      '. If they pass, serial work starts '+date(study.gate)+'. The pilot and its test tunnel stay outside the serial totals.'
    $('limits').textContent='Shared daily limits at '+settings.diameter+' m cut and '+study.outer+' m lining outside diameter are '+
      format(study.ringRate,1)+' m for lining and '+format(study.spoilRate,1)+' m for spoil. '+
      'All trials assume a 120 mm wall and 30 mm gap each side. Dimensions and production rates need testing.'+
      (serviceCuts.includes(settings.diameter)?' The smallest machines are for services and robot access only.':'')
    for(const [key] of fields)form.elements.namedItem(key).value=settings[key]
    $('status').textContent=(selected<0?'Custom trial':schemes[selected].name)+' · '+km(handover.completeKm)+' in whole drives at handover.'
    show(handover.day)
  }
  buttons.forEach((b,i)=>b.onclick=()=>{which=i;redraw()})
  plans.forEach((b,i)=>b.onclick=()=>{Object.assign(fleets[which],templates[i]);redraw()})
  cut.onchange=()=>{fleets[which].diameter=Number(cut.value);redraw()}
  $('reset').onclick=()=>{fleets[which]=initial(which);redraw()}
  form.onsubmit=e=>{
    e.preventDefault()
    for(const [key] of fields)fleets[which][key]=form.elements.namedItem(key).valueAsNumber
    redraw()
  }
  slider.oninput=()=>{stop();show(slider.valueAsNumber)}
  $('handover').onclick=()=>{stop();show(study.handover.day)}
  $('opening').onclick=()=>{stop();show(study.days)}
  $('play').onclick=()=>{
    if(clock)return stop()
    if(day===study.handover.day||day===study.days)show(0)
    const from=day,origin=performance.now()
    $('play').textContent='Pause'
    function tick(time){
      if(!host.isConnected)return stop()
      const next=Math.min(study.days,from+Math.floor(Math.max(0,time-origin)*study.days/18000))
      if(next!==day)show(next)
      if(day===study.days)return stop()
      clock=requestAnimationFrame(tick)
    }
    clock=requestAnimationFrame(tick)
  }
  redraw()
  // An explicit transfer updates only cut and drive length. Retain
  // the production and commissioning assumptions of the chosen fleet.
  return (diameter,drive)=>{
    const index=fleetGroups.findIndex(group=>group.cuts.includes(diameter))
    if(index===-1)throw RangeError('Unknown Brisbane fleet diameter')
    which=index
    Object.assign(fleets[which],{diameter,drive})
    redraw()
  }
}
