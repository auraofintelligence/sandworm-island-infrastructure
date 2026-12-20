import {defaults,loads,loopMetres,runTraffic,podFit,sensitivity} from './traffic-trial.js'
import {maxCruise} from './pod-speed.js'

const $=name=>document.getElementById('traffic-'+name)
const form=$('controls'),field=name=>form.elements.namedItem(name)
const fmt=n=>n.toLocaleString('en-AU',{maximumFractionDigits:1})
function controls(target,items){
  for(const [key,title,min,max] of items){
    const label=document.createElement('label'),input=document.createElement('input')
    Object.assign(input,{name:key,type:'number',required:true,min,max,step:1})
    label.append(title,input)
    $(target).append(label)
  }
}
controls('loads',loads.map(([key,name,unit])=>[key,name+' ('+unit+')',0,100000]))
controls('constraints',[
  ['bend','Bend radius (metres)',10,500],['interval','Track gap (seconds)',1,120],
  ['merge','Junction clearance (seconds)',1,120],['berths','Bays at each end',1,8]
])
controls('parking',[
  ['parking','Parking spaces',1,120],['chargers','Charging points',2,120],['turn','Service per visit (minutes)',0,60]
])
const presets={mixed:{},rush:{people:720,camp:0,goods:0,chilled:0,frozen:0,waste:0},
  camp:{people:120,camp:120,goods:500,chilled:200,frozen:100,waste:200},
  cold:{people:0,camp:0,goods:500,chilled:1500,frozen:1200,waste:800}}
field('speed').max=maxCruise
for(const [key,n] of Object.entries(defaults))field(key).value=n
for(const b of document.querySelectorAll('#traffic [data-case]')){
  b.onclick=()=>{
    for(const [key] of loads)field(key).value=presets[b.dataset.case][key]??defaults[key]
    update()
  }
}
for(const d of [1,1.5,1.8,2.1,2.4,2.7,3,3.3,3.6,4,4.2,4.5]){
  const b=document.createElement('button')
  b.type='button';b.value=d
  b.onclick=()=>{field('bore').value=d;update()}
  $('bores').append(b)
}
function view(page){
  for(const b of document.querySelectorAll('#traffic [data-view]'))b.setAttribute('aria-pressed',b.dataset.view===page)
  for(const item of document.querySelectorAll('#traffic [data-study]'))item.hidden=item.dataset.study!==page
  form.hidden=page==='power'
}
for(const b of document.querySelectorAll('#traffic [data-view]'))b.onclick=()=>view(b.dataset.view)
function update(){
  const bad=[...form.querySelectorAll('input')].find(x=>!x.validity.valid)
  $('error').hidden=!bad
  $('results').hidden=!!bad
  $('summary').hidden=!!bad
  $('error').textContent=bad?'Check '+bad.parentElement.firstChild.textContent+' and enter a value from '+bad.min+' to '+bad.max+'.':''
  if(bad){
    for(const key of ['motion','fit','space','camp','yard','meter','slots'])$(key).replaceChildren()
    document.querySelector('#traffic [data-view="power"]').disabled=true
    return
  }
  document.querySelector('#traffic [data-view="power"]').disabled=false
  const c=Object.fromEntries(Object.keys(defaults).map(k=>[k,k==='stop'?field(k).value:Number(field(k).value)]))
  const r=runTraffic(c),f=r.fit
  const short=Math.min(...r.legs.map(leg=>leg.peakKmh))
  $('motion').textContent=fmt(r.speed)+' km/h limit · '+fmt(r.out/60)+' min to '+(c.stop==='one'?'One Mile':'Junner Street')+
    ' · '+fmt(r.back/60)+' min back.'+(short<r.speed?' The shorter leg reaches '+fmt(short)+' km/h before braking.':'')
  field('fleetSize').textContent=c.fleet+' pods'
  $('summary').replaceChildren()
  for(const [name,stat] of [['People moved',r.passengers+' / '+fmt(c.people+c.camp)],
    ['Cargo moved',fmt(r.cargo)+' kg'],['Loads waiting',r.pending],['Full circuits',r.plan.length]]){
    const box=document.createElement('span'),v=document.createElement('strong')
    v.textContent=stat;box.append(name,v);$('summary').append(box)
  }
  $('camp').textContent=c.camp?'For '+fmt(c.camp)+' campers allow '+fmt(c.camp*2)+' packs of 60 litres. A pair and four packs use a whole camping pod.':'A camping pod holds two people and four 60-litre packs.'
  $('fit').textContent=f.width+' m wide × '+f.height+' m high. The bend needs '+f.required.toFixed(3)+' m plus the spare space. The inside diameter is '+f.available.toFixed(3)+' m. '+(f.ok?'Static shape fits.':'This fleet is on hold.')
  for(const b of $('bores').children){
    b.textContent=b.value+' m · '+(podFit({...c,bore:+b.value}).ok?'fits':'hold')
    b.setAttribute('aria-pressed',c.bore===+b.value)
  }
  $('streams').replaceChildren();$('yard').replaceChildren()
  const head=document.createElement('div')
  for(const name of ['Load','Pods','Moved','Waiting']){
    const b=document.createElement('b');b.textContent=name;head.append(b)
  }
  $('streams').append(head)
  for(const s of r.services){
    const line=document.createElement('div')
    for(const val of [s.name,s.pods.length,fmt(s.served),fmt(s.request-s.served)+' '+s.unit]){
      const el=document.createElement('span');el.textContent=val;line.append(el)
    }
    $('streams').append(line)
    if(s.pods.length){
      const siding=document.createElement('div'),track=document.createElement('span')
      for(const _ of s.pods){
        const pod=document.createElement('i')
        pod.style.width=s.length*3+'px';track.append(pod)
      }
      siding.append(s.name+' · '+s.pods.length+' pods',track);$('yard').append(siding)
    }
  }
  const stored=r.services.reduce((n,s)=>n+s.pods.length,0)
  $('space').textContent=stored+' assigned pods need '+fmt(r.parkingLength)+' metres of parking track. '+Math.max(0,c.fleet-c.parking)+' pods have no parking allocation. '+fmt(r.queueSeconds/60)+' total pod-minutes waiting for a plug.'
  $('bars').replaceChildren()
  for(const n of [...new Set([4,8,16,24,48,80,120,c.fleet])].sort((a,b)=>a-b)){
    const result=n===c.fleet?r:runTraffic({...c,fleet:n})
    const row=document.createElement('div'),track=document.createElement('span'),bar=document.createElement('i')
    const total=result.pending+result.plan.length
    bar.style.width=(total?100*result.plan.length/total:0)+'%'
    track.append(bar)
    row.append(n+' pods',track,result.plan.length+' / '+total)
    if(n===c.fleet)row.classList.add('chosen')
    $('bars').append(row)
  }
  // Show launches and re-entries as separate reservations.
  const bins=Array(12).fill(0)
  for(const t of r.plan){
    bins[Math.floor(t.launch/300)]++
    bins[Math.floor(t.release/300)]++
  }
  $('slots').replaceChildren(...bins.map((n,i)=>{
    const bar=document.createElement('div'),fill=document.createElement('i')
    fill.style.height=(n/Math.ceil(300/r.gap)*100)+'%'
    bar.setAttribute('aria-label','Minutes '+i*5+' to '+(i+1)*5+' · '+n+' slots used')
    bar.className=i*300>=r.cutoff?'waste':''
    bar.append(fill,document.createTextNode(String(n)))
    return bar
  }))
  $('meter').textContent='Each column covers five minutes. A pod reserves one slot to leave and one to return.'+(c.waste?' Gold marks the separate waste window.':'')
  const trials=sensitivity(c)
  const best=trials.slice().sort((a,b)=>b.extra-a.extra)[0]
  const text=!f.ok?'On hold. The fleet does not fit this bore. Check Track.':!r.pending?'All requested loads clear this hour. Increase demand to find the limit.':
     best?.extra>0?'Try '+best.name+'. The model clears '+best.extra+' extra loads.':'None of the small depot changes cleared more loads. Check the gap, bay times and waste window.'
  $('limit').textContent=text+' '+(c.fleet>c.parking?'Parking limits this fleet to '+c.parking+' pods. ':'')+
    (r.pending&&f.ok&&c.fleet<=116?'Adding four pods alone changes completed trips by '+trials[0].extra+'.':'')
  $('return').textContent='Movements must be at least '+r.gap+' seconds apart in this test. '+r.slots+' slots used, including returns. '+fmt(r.emptyKm)+' km empty. '+(c.waste?'Final 15 minutes reserved for waste.':'All 60 minutes available.')
  document.dispatchEvent(new CustomEvent('pod-demand',{detail:{
    vehicleKm:r.plan.length*loopMetres/1000,trips:r.plan.length,chargers:c.chargers,
    coldTrips:r.plan.filter(t=>['chilled','frozen'].includes(t.id)).length,
    minutes:c.turn,peakCharging:r.peakCharging,fleet:stored
  }}))
}
form.addEventListener('submit',e=>e.preventDefault())
form.addEventListener('input',update)
view('loads')
function startFreight(){
  if(location.hash!=='#mixed-trial')return
  window.removeEventListener('hashchange',startFreight)
  update()
}
window.addEventListener('hashchange',startFreight)
startFreight()
