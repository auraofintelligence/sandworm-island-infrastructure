import {supply} from './loop-supply.js?v=peak3'

// Run the two halves as separate orders. Keep every ring, including an odd
// last ring, and take the later finish. Each line starts with its own yard.
export function independentLines(run){
 const {p,order,start,install}=run
 if(p.rings<2)return null
 const runs=[Math.ceil,Math.floor].map(round=>{
   const rings=round(p.rings/2)
   const side=supply({...order,metres:order.metres*(rings/p.rings)},1,install,Math.max(1,round(start/2)))
   if(side.p.rings!==rings)throw Error('Check the ring count after splitting the route.')
   return side
 })
 return {end:Math.max(...runs.map(r=>r.end)),rings:runs.map(r=>r.p.rings),start:runs.map(r=>r.start)}
}

export function driveComparison(one,two){
 const twin=two&&independentLines(one)
 const rows=[['One borer',one.end]]
 if(two)rows.push(['Two · shared plant',two.end])
 if(twin)rows.push(['Two · separate plants',twin.end])
 return rows.map(([label,time])=>({label,days:time/1440,saved:(one.end-time)/1440}))
}

export function beltTrial(run,install){
 const {order:d,faces,start,p}=run
 const rate=d.wetRate*2
 if(rate>1e6)return null
 const faster=supply({...d,wetRate:rate},faces.length,install,start)
 const wetTonnes=p.wet*d.metres
 return {rate,wetTonnes,beltHours:wetTonnes/d.wetRate,
   saved:(run.end-faster.end)/1440,days:faster.end/1440,
   limit:slowest(faster)[0][0]}
}
const names={'Wet return':'Wet sand conveyor','Moulds & curing':'Moulds and curing','Trolley lane':'Delivery trolleys','Ring installation':'Fitting the rings','Hoist':'Lifting the pieces'}
export const slowest=run=>run.limits.map(([key,n])=>[names[key]||key,n]).sort((a,b)=>a[1]-b[1])

// A package includes the listed scope once. Unit rates use full precision.
// No contribution from fares, materials sales or speculative reuse credits.
export function packages(run,recovery,stations){
 const {order:d,p,faces}=run
 return [
  ['Ground investigation, design, approvals and lab trials',1,'study'],
  ['Australian machine build and acceptance tests',faces.length,'machine'],
  ['Freight, yard, casting plant and launch works',1,'site'],
  ['Lining mix delivered to the moulds',p.volume*p.rings,'m³'],
  ['Casting, seals, inspection and delivery, excluding mix',p.rings,'ring'],
  ['Conveyor, extensions, wash plant and water treatment',1,'system'],
  ['Wet handling and residue management, excluding plant',p.wet*d.metres,'wet tonne'],
  ['Power, surface crew and maintenance during lining',run.end/1440,'elapsed day'],
  ['Remote controls, fault recovery and emergency systems',1,'system'],
  [recovery+' and permanent loop closure',1,'package'],
  ['Stoppages, setup and recovery time outside lining clock',1,'allowance'],
  ['Station works including access',stations,'station'],
  ['Rail, power and communications',d.metres,'metre'],
  ['Pods, control room, testing and commissioning',1,'system'],
  ['Independent review, risk allowance and reinstatement',1,'allowance']
 ]
}
export function priceRows(items,entries){
 const priced=[],missing=[]
 for(const [i,[name,quantity,unit]] of items.entries()){
   const {rate,source}=entries[i]||{}
   const cost=quantity*Number(rate)
   if(!(cost>0&&Number.isFinite(cost)&&source?.trim()))missing.push(name)
   else priced.push({name,quantity,unit,cost})
 }
 priced.sort((a,b)=>b.cost-a.cost)
 return {priced,missing,subtotal:priced.reduce((s,row)=>s+row.cost,0)}
}

const $=id=>document.getElementById(id)
const fmt=n=>n.toLocaleString('en-AU',{maximumFractionDigits:2})
const cash=n=>n.toLocaleString('en-AU',{style:'currency',currency:'AUD',maximumFractionDigits:0})
export function showRates(run,one,two,install){
 const rates=slowest(run)
 const diff=two?(one.end-two.end)/1440:0
 const trial=beltTrial(run,install)
 const {p,order:d}=run
 const wet=p.wet*p.width
 $('stLimit').textContent='Lowest continuous capacity · '+rates[0][0]+'. '+(d.hours===24&&d.workDays===7?'':'Off-shift curing can change the order. ')+
 'The simulation averages '+fmt(run.average)+' metres per calendar day.'
 const bars=$('stBars')
 bars.replaceChildren()
 const shown=rates.slice(0,4)
 for(const [k,n] of shown){
   const row=document.createElement('div'),line=document.createElement('i'),value=document.createElement('b')
   line.style.width=(n/shown.at(-1)[1]*100)+'%'
   value.textContent=fmt(n)
   row.append(k,value,line)
   bars.append(row)
 }
 const rows=driveComparison(one,two),max=Math.max(...rows.map(r=>r.days))
 $('stRace').replaceChildren(...rows.map(({label,days})=>{
   const row=document.createElement('div'),time=document.createElement('b'),bar=document.createElement('i')
   time.textContent=fmt(days)+' days'
   bar.style.width=100*days/max+'%'
   row.append(label,time,bar)
   return row
 }))
 const saving=Math.abs(diff)<1/1440?'Less than one minute apart.':fmt(Math.abs(diff))+' days '+(diff>0?'saved.':'longer.')
 $('stCompareTime').textContent=two?'Sharing one plant · '+saving+' '+(rows.length>2?'The last bar needs two complete casting yards, delivery lines, conveyors and wash plants running at once. Both launches and recovery still need a design.':''):'The South yard models one machine.'
 const cap=Math.min(d.wetRate,d.washRate)
 $('stFlow').textContent='Every '+p.width.toFixed(3)+' m of tunnel sends '+fmt(wet)+' wet tonnes back. The slower of the conveyor and wash plant handles '+fmt(cap)+' tonnes an hour. That takes '+fmt(wet*60/cap)+' minutes per ring across both directions. Even running day and night, '+fmt(p.wet*d.metres)+' wet tonnes need at least '+fmt(p.wet*d.metres/cap/24)+' days on that line.'
 $('stCutNote').textContent=(d.cutRate?'One cutter needs '+fmt(p.width*60/d.cutRate)+' minutes per ring. ':'Supply test only. The cutter has no speed limit. ')+
  'Fitting takes '+fmt(install)+' minutes '+(d.pauseToFit?'after each cut.':'and can overlap the cut.')+
  (two?' The tightest limit with two machines is '+slowest(two)[0][0].toLowerCase()+'.':'')
 $('stExperiment').textContent=trial?'At '+fmt(trial.rate)+' tonnes per hour the same order takes '+fmt(trial.days)+' days. '+(Math.abs(trial.saved)<.005?'Little or no change. ':fmt(Math.abs(trial.saved))+' days '+(trial.saved>0?'saved. ':'longer. '))+'Lowest continuous capacity now · '+trial.limit+'. Check sustained rates through the hopper and wash plant before pricing a larger belt.':'Use a lower conveyor rate to compare double capacity.'
}

export function makeEstimate(){
 let items=[],basis='',entries=[]
 function refresh(){
  const {priced,missing,subtotal}=priceRows(items,entries)
  $('stCoverage').textContent=priced.length+' of '+items.length+' packages priced. '+(priced.length?
    (missing.length?'Partial subtotal ':'Scenario total ')+cash(subtotal)+'. Largest priced item · '+priced[0].name+' ('+cash(priced[0].cost)+').':'No cost evidence entered.')
  $('stTotal').textContent=missing.length?'Total unknown. Next quote · '+missing[0]+'.':'Check exclusions, shared costs and quote validity before relying on this sum.'
  for(const [i,row] of [...$('stPrices').children].entries()){
    const pricedRow=priced.find(p=>p.name===items[i][0])
    row.lastElementChild.textContent=pricedRow?cash(pricedRow.cost):'Unpriced'
  }
 }
 $('stSavePrices').onclick=()=>{
  const rows=[['Trial',basis],['Scope','Quantity','Unit','AUD per unit excluding GST','Source, date and revision','AUD extension']]
  for(const [i,item] of items.entries()){
   const {rate,source}=entries[i]
   rows.push([...item,rate,source,priceRows([item],[entries[i]]).subtotal||''])
  }
  const csv=rows.map(r=>r.map(x=>'"'+String(x).replace(/^\s*[=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n')
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}))
  a.download='dunwich-quote-sheet.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 }
 return (run,method,stations,via)=>{
  const d=run.order
  const scope=[via,d.diameter+' m cut',fmt(d.metres)+' m',run.faces.length+' machine(s)',method,fmt(run.end/1440)+' lining days',d.cutRate?d.cutRate+' m/h per cutter':'cutting uncapped',run.install+' min to fit '+(d.pauseToFit?'after cutting':'during cutting'),'belt '+d.wetRate+' wet tonnes/hour','wash '+d.washRate+' wet tonnes/hour',d.cureHours+' h cure'].join(' · ')
  const next=packages(run,method,stations)
  if(basis===scope&&JSON.stringify(items)===JSON.stringify(next))return
  const changed=entries.some(e=>e.source||e.rate)
  basis=scope;items=next
  $('stBasis').textContent=basis
  // Retain the numbers as a draft but ask for fresh evidence for a changed scope.
  entries=items.map((_,i)=>({rate:entries[i]?.rate||'',source:''}))
  $('stReprice').textContent=changed?'Scope changed. Rates retained as drafts. Re-enter references to confirm they still apply.':''
  $('stPrices').replaceChildren(...items.map(([name,q,unit],i)=>{
    const row=document.createElement('div'),title=document.createElement('strong')
    title.textContent=name+' · '+fmt(q)+' × '+unit
    row.append(title)
    for(const key of ['rate','source']){
     const el=document.createElement('input')
     el.type=key==='rate'?'number':'text'
     if(key==='rate'){el.step='any';el.min='0'}
     el.placeholder=key==='rate'?'AUD per '+unit:'Quote ref, date, revision'
     el.setAttribute('aria-label',name+' · '+el.placeholder)
     el.value=entries[i][key]
     el.oninput=()=>{entries[i][key]=el.value;refresh()}
     row.append(el)
    }
    row.append(document.createElement('output'))
    return row
  }))
  refresh()
 }
}
