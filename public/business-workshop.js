// Budget exercise for a dedicated team. Public rates and assumptions are
// linked beside the calculator. Keep missing components out of the subtotal.
export const crew=[
 ['fabricate','Fabrication',4,44],
 ['machine','Machining',2,60],
 ['assembly','Assembly',3,60],
 ['design','Design',2,67],
 ['test','Testing',2,60]
]
const cents=n=>Math.round(n*100)/100
export function workshop(weeks,{hours=38,extra=0,length=6}={}){
 if(![weeks,hours,length].every(x=>Number.isFinite(x)&&x>0)||!Number.isFinite(extra)||extra<0)return null
 const labour=crew.map(([key,name,people,wage])=>{
   const duration=key==='test'?weeks/4:weeks
   const quantity=people*duration*hours
   const rate=cents(wage*(1.12+extra/100))
   return {key,name,people,wage,duration,quantity,rate,amount:cents(quantity*rate)}
 })
 // Area equivalence only. No allowance for seam layout or nesting.
 const sheets=Math.ceil(Math.PI*4.4*length/(3*1.2))
 const plate=cents(sheets*1571.08/1.10)
 const wages=cents(labour.reduce((sum,l)=>sum+l.amount,0))
 return {weeks,hours,extra,length,labour,sheets,plate,wages,subtotal:cents(plate+wages)}
}

export function workshopRows(s){
 return [
  ['AI suggestion · 4.5 m cut · in-house staffing and shell only','AUD excluding GST'],
  ['Workshop weeks',s.weeks],['Hours paid per person per week',s.hours],['Extra costs as % of wages',s.extra],['Illustrative shell length m',s.length],
  ['Task','People','Weeks','Hours','JSA May 2025 AUD/hour','Rate including super and extras','AUD'],
  ...s.labour.map(l=>[l.name,l.people,l.duration,l.quantity,l.wage,l.rate,l.amount]),
  ['Labour subtotal',s.wages],['20 mm sheet equivalents',s.sheets,'Price incl GST per sheet',1571.08,'Plate excluding GST',s.plate],
  ['Partial subtotal only',s.subtotal],['Machine total','Unknown'],
  ['Missing','Other steel, tools, drives, hydraulics, electronics, backup train, plant, freight, facilities, independent tests, proving and rework. Check all employment costs.']
 ]
}

// Compare one-time and repeat costs on the same approved scope. Return
// the first fleet size where Straddie is no dearer, or null if none.
export function buildThreshold(island,mainland){
 if(![island,mainland].every(b=>b&&[b.repeat,b.oneOff].every(v=>Number.isFinite(v)&&v>=0)&&b.cut===island.cut))return null
 const saving=Math.round(100*mainland.repeat)-Math.round(100*island.repeat)
 const extra=Math.round(100*island.oneOff)-Math.round(100*mainland.oneOff)
 if(saving>0)return {first:Math.max(1,Math.ceil(extra/saving)),last:null}
 if(saving===0)return {first:extra<=0?1:null,last:null}
 return extra<=saving?{first:1,last:Math.floor(extra/saving)}:{first:null,last:null}
}

export function mountWorkshop({cut,locationPicker,update,download}){
 const $=id=>document.getElementById(id)
 const money=n=>'A$'+Math.round(n).toLocaleString('en-AU')
 const fields=['hours','extra','length']
 const buttons=[...document.querySelectorAll('#benchmarks button')]
 let sample,weeks=24
 const message=$('crew-note')
 const apply=$('apply-crew')
 function calculate(){
  const options=Object.fromEntries(fields.map(key=>{
    const el=$('crew-'+key)
    return [key,el.validity.valid?el.valueAsNumber:NaN]
  }))
  sample=null
  message.textContent=''
  for(const b of buttons){
    const s=workshop(+b.value,options)
    b.setAttribute('aria-pressed',+b.value===weeks)
    b.querySelector('strong').textContent=s?money(s.subtotal):'Check inputs'
    if(s&&+b.value===weeks)sample=s
  }
  apply.disabled=$('save-crew').disabled=!sample
  const chart=$('crew-chart')
  chart.replaceChildren()
  $('crew-total').textContent=''
  if(!sample){message.textContent='Check paid hours, extra costs and shell length.';return}
  const {labour,plate,sheets,wages,subtotal}=sample
  $('crew-total').textContent=money(wages)+' for the team + '+money(plate)+' for '+sheets+' sheets = '+money(subtotal)+' before the other packages.'
  const items=labour.map(l=>[l.name+' · '+l.people+' people × '+l.duration+' weeks × '+options.hours+' hours × A$'+l.rate.toFixed(2),l.amount])
  items.push(['Shell plate · '+sheets+' sheets',plate])
  const largest=Math.max(...items.map(([,v])=>v))
  for(const [name,value] of items){
   const line=document.createElement('div'),label=document.createElement('div'),amt=document.createElement('strong'),bar=document.createElement('i')
   line.className='bar'
   amt.textContent=money(value);label.append(name,amt)
   bar.style.width=value/largest*100+'%'
   line.append(label,bar);chart.append(line)
  }
 }
 for(const id of fields)$('crew-'+id).addEventListener('input',calculate)
 for(const b of buttons)b.onclick=()=>{weeks=+b.value;calculate()}
 $('save-crew').onclick=()=>download('crew-scenario',workshopRows(sample),'4.5m-island')
 apply.onclick=()=>{
  if(cut.value!=='4.5'||locationPicker.value!=='island'){
   message.textContent='Select 4.5 m and Straddie in the worksheet below to copy this exercise.'
   return
  }
  const unused=sample.labour.filter(l=>!['qty','rate','source'].some(k=>$(l.key+'-'+k).value)&&$(l.key+'-origin').value==='Unknown')
  for(const l of unused){
    $(l.key+'-qty').value=l.quantity
    $(l.key+'-rate').value=l.rate
    $(l.key+'-origin').value='Australian'
    $(l.key+'-source').value='AI staffing test only · '+l.people+' people × '+l.duration+' weeks × '+sample.hours+' h. JSA May 2025 A$'+l.wage+'/h + 12% super + '+sample.extra+'% extras. Price plant separately.'
  }
  update()
  message.textContent=unused.length+' of 5 labour rows copied. Existing entries kept. Price all steel from a complete plate list.'
 }
 cut.addEventListener('change',()=>{message.textContent=''})
 locationPicker.addEventListener('change',()=>{message.textContent=''})
 calculate()
}
