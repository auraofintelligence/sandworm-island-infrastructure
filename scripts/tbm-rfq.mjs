// Keep the blank trade schedule and build worksheet keyed to the same packages.
// Run with node scripts/tbm-rfq.mjs after changing business-pricing.js.
import {writeFileSync} from 'node:fs'
import {packages,forecastCSV} from '../public/business-pricing.js'

const brief={
 steel:'Attach the plate schedule by grade and thickness. Show purchased tonnes, nesting losses, certification and scrap credit separately.',
 fabricate:'Use the cut list, roll diameters, weld schedule and inspection plan. Break out setup, forming, fit-up, weld hours, inspection, coatings and consumables.',
 machine:'Identify part dimensions, tolerances, mass and machine capacity. Quote setup, machining time per operation, finishing and checks.',
 drive:'Attach duty and interface drawings. Specify bearing, seals, drive equipment, supplier test and inclusions for each set.',
 cutters:'Use the tool schedule and ground brief. Split installed tools and holders from replacement stock.',
 thrust:'Quote to the cylinder, pump, pipework, installation and erector schedule. Flag any overlap with the supply of other packages.',
 electric:'Quote the power and controls schedule including cabinets, cabling, sensors, software licences and integration scope.',
 spoil:'Quote the specified conveyors, handling equipment, backups and interfaces. State whether the surface hopper is included.',
 freight:'List packed module dimensions, mass, vehicle dimensions, origin and destination. Price haulage, ferry or barge, handling, crane time and returns separately.',
 assembly:'Price island labour by trade and shift, supervision, travel, accommodation, lifting, temporary facilities and consumables. Distinguish mainland preassembly.',
 test:'Use the acceptance plan. Break out repeat tests, staff, power, instruments, documentation and handover. Identify one-off proving separately.',
 other:'Itemise remaining recurring costs such as workshop occupancy, plant hire or insurance. Exclude any costs in labour rates or business overhead.',
 design:'Quote design, documentation, verification and release for the stated revision. Separate common development from per-machine changes.',
 tooling:'Quote first-use jigs, fixtures and setup. List ownership, reuse life, storage and replacement terms.',
 prove:'Price the planned prototype proving programme, instrumentation and revisions. Identify rework allowances. Keep civil trial works separate.',
 ship:'For export only, specify origin and destination, packing, shipping, insurance, delivery terms and duties.',
 site:'For export only, price destination labour, travel, assembly and commissioning to the acceptance plan.',
 warranty:'For export only, define coverage period, initial spares, warranty visits and limits. Exclude separate ongoing support.'
}
export function schedule(){
 const rows=[['Line ID','Scope','Package','Quote breakdown requested','Cut diameter m','Design brief and drawing revision','Build location and module split','Quantity basis or fleet batch size','Unit','Quantity per machine or job','AUD per unit excluding GST','GST treatment','Included in line ID if bundled','Made or performed in','Manufacturer or subcontractor','Supplier','Quote reference','Quote date','Valid until','Lead time weeks','Delivery point','Assumptions and exclusions']]
 for(const [scope,title,lines] of packages){
  for(const [key,name,unit] of lines){
   if(!brief[key])throw new Error('Missing scope for '+key)
   const row=[key,title,name,brief[key],'','','',scope==='first'?'One-off for this design':'',unit]
   while(row.length<rows[0].length)row.push('')
   rows.push(row)
  }
 }
 return forecastCSV(rows)+'\r\n'
}
if(import.meta.main)writeFileSync(new URL('../public/tbm-rfq.csv',import.meta.url),schedule())
