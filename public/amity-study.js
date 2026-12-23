// The trial starts with graded dry stock at a possible Amity entrance.
// It excludes delivery to that entrance and the cost of building the link.
export const settings=[
 ['batch','Graded stock offered (dry tonnes)',100,0,1e7],
 ['length','One way (metres)',1000,1,1e5],
 ['diameter','Cut diameter (metres)',2,1,4.5],
 ['payload','Dry tonnes per load',2,0.1,100],
 ['speed','Average speed (km/h)',10,0.1,60],
 ['dwell','Minutes to load and unload',12,1,240],
 ['hours','Daylight operating hours',6,0,12],
 ['receive','Receiving limit (dry tonnes per day)',0,0,1e5]
]
export const rates=[
 ['sort','Wash, sort and test (A$/graded tonne)',null,0,1e6],
 ['make','Conversion (A$/graded tonne)',null,0,1e6],
 ['bring','Delivery to entrance (A$/tonne)',null,0,1e6],
 ['haul','Sealed shuttle (A$/round trip)',null,0,1e6],
 ['place','Placement and monitoring (A$/tonne)',null,0,1e6],
 ['share','Yard costs covered by coastal team (%)',0,0,100]
]
function validate(c,fields){
 for(const [key,title,,lo,hi] of fields){
  if(!Number.isFinite(c[key])||c[key]<lo||c[key]>hi)throw Error('Check '+title+'. Enter '+lo+' to '+hi+'.')
 }
}
export function shuttle(c){
 validate(c,settings)
 const volume=Math.PI*c.diameter**2*c.length/4
 const minutes=2*c.length*.06/c.speed+c.dwell
 const slots=Math.floor(60*c.hours/minutes)
 const sent=Math.min(slots*c.payload,c.receive,c.batch)
 const cycles=Math.ceil(sent/c.payload-1e-10)
 return {volume,minutes,slots,sent,cycles:sent>0?Math.max(1,cycles):0,held:c.batch-sent}
}
export function transfer(c){
 const {sent,cycles}=shuttle(c)
 const known=rates.filter(([k])=>c[k]!=null)
 validate(c,known)
 const missing=rates.filter(([k])=>c[k]==null).map(([,title])=>title)
 if(missing.length)return {missing}
 const yard=sent*c.sort,coast=sent*(c.make+c.bring+c.place)+cycles*c.haul
 const shifted=yard*c.share/100
 return {missing,yard,coast,shifted,source:yard-shifted,destination:coast+shifted,total:yard+coast}
}
// Only the route length comes across from Studio. Intake stays closed.
export function haulRoute(params,hash){
 if(hash!=='#amity-haul'||['arm','yard','metres'].some(k=>params.getAll(k).length!==1))return null
 const yards={claytons:'82 Claytons Road',reserve:'South reserve yard'}
 const arms={point:'Amity Point Erosion Control',toompany:'Toompany Erosion Control',reef:'Amity Reef Loading Station'}
 const yard=params.get('yard'),arm=params.get('arm'),metres=params.get('metres')
 if(!Object.hasOwn(yards,yard)||!Object.hasOwn(arms,arm)||!/^\d{1,6}$/.test(metres)||+metres<1||+metres>100000)return null
 return {from:yards[yard],to:arms[arm],metres:Number(metres)}
}
if(typeof document!=='undefined'){
 const root=document.getElementById('amity')
 const $=id=>root.querySelector('#'+id)
 const fmt=n=>n.toLocaleString('en-AU',{maximumFractionDigits:2})
 const money=n=>n.toLocaleString('en-AU',{style:'currency',currency:'AUD'})
 const entries={}
 const params=new URLSearchParams(location.search)
 const provided=params.get('tonnes'),route=haulRoute(params,location.hash)
 if(route)$('amitySource').textContent='Tunnel Studio sketch · '+route.from+' → '+route.to+'. Starting length '+fmt(route.metres)+' m one way.'
 for(const fields of [settings,rates]){
   const group=$(fields===settings?'amityRoute':'amityRates')
   for(const [key,title,value,min,max] of fields){
    const el=document.createElement('input'),label=document.createElement('label')
    Object.assign(el,{type:'number',min,max,value:value??'',step:'any',placeholder:'Unpriced'})
    if(key==='length'&&route)el.value=route.metres
    if(key==='batch'&&provided!==null&&/^\d+(\.\d+)?$/.test(provided)&&Number(provided)<=max){
     el.value=provided
     $('amityStock').hidden=false
     $('amityStock').textContent='Starting quantity from the Dunwich erosion share · '+fmt(+provided)+' dry tonnes. Delivery to Amity is a separate leg. Change this quantity to test another batch.'
    }
    entries[key]=el
    label.append(title,el);group.append(label)
   }
 }
 function render(){
  const c=Object.fromEntries(Object.entries(entries).map(([k,v])=>[k,v.value===''?null:v.valueAsNumber]))
  const out=$('amityLoad'),cost=$('amityBill')
  out.replaceChildren();cost.replaceChildren()
  const line=(node,tag,text)=>{const el=document.createElement(tag);el.textContent=text;node.append(el)}
  try{
   const r=shuttle(c)
   line(out,'h3',fmt(r.sent)+' tonnes in one day · '+fmt(r.held)+' held')
   const meter=document.createElement('meter')
   meter.max=c.batch||1;meter.value=r.sent;meter.setAttribute('aria-label','Modelled tonnes delivered out of stock offered');out.append(meter)
   line(out,'p',fmt(r.minutes)+' minutes per return trip. Room for '+r.slots+' complete trips. '+(c.receive===0?'Receiving is closed. Try a hypothetical limit to explore demand.':r.cycles+' trips used, including the empty runs back.'))
   line(out,'p','Digging this link would create another '+fmt(r.volume)+' m³ of material before lining, shafts or expansion. Plan a separate outlet for that first cut.')
   const bill=transfer(c)
   if(!r.sent)return line(cost,'p','No transfer modelled. Existing stock still carries its processing costs.')
   if(bill.missing.length)return line(cost,'p','Total unknown. '+bill.missing.length+' inputs missing. Next · '+bill.missing[0]+'.')
   line(cost,'h3',money(bill.total)+' across both teams')
   line(cost,'p','Yard work '+money(bill.yard)+' plus coastal work and transport '+money(bill.coast)+'. The coastal team covers '+money(bill.shifted)+' of the yard bill.')
   line(cost,'p','After sharing · yard '+money(bill.source)+' · coastal team '+money(bill.destination)+' · '+money(bill.total/r.sent)+' per delivered tonne.')
  }catch(e){line(out.childElementCount?cost:out,'p',e.message)}
 }
 root.addEventListener('input',render)
 $('amityExample').onclick=()=>{entries.receive.value=20;render()}
 $('amityClose').onclick=()=>{entries.receive.value=0;render()}
 render()
}
