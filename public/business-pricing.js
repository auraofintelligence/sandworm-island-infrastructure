// Inputs in Australian dollars. A blank quantity or rate is unknown. A zero
// quantity explicitly omits that line (e.g. an item in a bundled quote).
import {fleetCuts} from './brisbane-model.js?v=threefleets'
export {fleetCuts}

export const packages=[
 ['works','Build on Straddie',[
   ['steel','Plate, sections and wear steel','t'],
   ['fabricate','Cut, form and weld shield and frames','h'],
   ['machine','Machine cutterhead and bearing seats','h'],
   ['drive','Main bearing, seals and drive units','sets'],
   ['cutters','Cutting tools and holders','sets'],
   ['thrust','Thrust, hydraulics and ring erector','sets'],
   ['electric','Power, controls and sensors','sets'],
   ['spoil','Spoil handling and backup equipment','sets'],
   ['freight','Mainland freight, barge and island unloading','loads'],
   ['assembly','Island assembly and integration','h'],
   ['test','Factory tests and commissioning','h'],
   ['other','Other direct build costs','lots']
 ]],
 ['first','First machine only',[
   ['design','Engineering and design validation','h'],
   ['tooling','Tooling and fixtures','lots'],
   ['prove','Prototype proving and rework','lots']
 ]],
 ['export','Repeat machine delivery',[
   ['ship','Outbound freight, insurance and import costs','lots'],
   ['site','Destination assembly and commissioning','h'],
   ['warranty','Travel, initial spares and warranty','lots']
 ]]
]

export function priceMachine(cut,entries={}){
 if(!fleetCuts.includes(cut))throw RangeError('Select a fleet cut.')
 const items=[],totals={}
 for(const [id,title,lines] of packages){
   const amounts=lines.map(([key,name,unit])=>{
     const {quantity,rate,source='',origin='Unknown'}=entries[key]||{}
     const valid=v=>Number.isFinite(v)&&v>=0
     const cents=quantity===0?0:valid(quantity)&&valid(rate)?Math.round(quantity*rate*100):null
     const amount=Number.isSafeInteger(cents)?cents/100:null
     items.push({key,title,name,unit,quantity,rate,origin,source:source.trim(),amount})
     return amount
   })
   totals[id]=amounts.includes(null)?null:Math.round(amounts.reduce((sum,n)=>sum+n,0)*100)/100
 }
 const plus=extra=>totals.works===null||extra===null?null:Math.round((totals.works+extra)*100)/100
 const priced=items.filter(line=>line.amount!==null)
 return {cut,items,priced:priced.length,documented:priced.filter(line=>line.source).length,
   repeat:totals.works,oneOff:totals.first,prototype:plus(totals.first),
   delivery:totals.export,delivered:plus(totals.export)}
}

export function pricingRows(p){
 return [['Cut diameter m',p.cut],['Costed lines',p.priced,'Of',p.items.length,'With source notes',p.documented],
   ['Scope','Item','Unit','Quantity','Rate AUD','Origin','Source or exclusion','Amount AUD'],
   ...p.items.map(i=>[i.title,i.name,i.unit,i.quantity,i.rate,i.origin,i.source,i.amount??'Unpriced']),
   ['Repeat ex works AUD',p.repeat??'Unpriced'],['First only AUD',p.oneOff??'Unpriced'],
   ['First machine AUD',p.prototype??'Unpriced'],['Export delivery AUD',p.delivery??'Unpriced'],
   ['Delivered repeat AUD',p.delivered??'Unpriced']]
}

export function forecastCSV(rows){
 return rows.map(row=>row.map(x=>typeof x==='number'&&Number.isFinite(x)?Number(x.toFixed(8)):
   '"'+String(x??'').replace(/^(?=[\s\uFEFF]*[+\-=@])/,"'").replaceAll('"','""')+'"'
 ).join(',')).join('\r\n')
}
