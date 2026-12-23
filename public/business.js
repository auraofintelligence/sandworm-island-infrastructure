import {mountWorkshop,buildThreshold} from './business-workshop.js';
import {defaults,model,worksCoverage} from './business-model.js';
import {fleetCuts,packages,priceMachine,pricingRows,forecastCSV} from './business-pricing.js';
import {mountBelt} from './business-belt.js';
import {mountPartner} from './business-partner.js';
import {drawMachine} from './business-machine.js';
import {cassette} from './mallon-production.js';

const $=id=>document.getElementById(id);
mountPartner($('partner-model'));
import {islandMap} from './mallon-route.js';
import {trace} from './tunnel-plan.js';
const lines=islandMap().lines,loop=lines.find(l=>l.name==='Dunwich');
const metres=trace(window.THREE,loop).length;
const remaining=lines.filter(l=>l!==loop).reduce((m,l)=>m+trace(window.THREE,l).length,0);
const number=(v,digits=2)=>v.toLocaleString('en-AU',{maximumFractionDigits:digits});
const dollars=v=>v===null?'Unset':(v<0?'−':'')+'A$'+(Math.abs(v)<1?number(Math.abs(v)*1e6):number(Math.abs(v),5)+'m');
const value=id=>$(id).valueAsNumber;
const pilotKeys=['sprint','prototype','yard','works','dig','risk'];
const options=Object.keys(defaults);
const orderButtons=[...document.querySelectorAll('[data-orders]')];
let exportRows;
const valid=id=>$(id).validity.valid&&Number.isFinite(value(id));
const put=(id,words)=>$(id).textContent=words;
function row(table,tag,values){
 const line=document.createElement(tag);
 for(const [i,val] of values.entries()){
   const node=document.createElement(tag==='tr'?'td':i?'dd':'dt');
   node.textContent=val;line.append(node)
 }
 if(tag==='tr')table.append(line);else table.append(...line.children)
}
const wholeDollars=amount=>amount===null?'Unpriced':'A$'+number(amount);
const cut=$('cut'), basis=$('cost-basis');
for(const d of fleetCuts)cut.add(new Option(d+' m',d));
$('packages').innerHTML=packages.map(([group,title,lines])=>
 '<details'+(group==='works'?' open':'')+'><summary>'+title+' <span id="progress-'+group+'"></span></summary>'+
 lines.map(([key,name,unit])=>`<div class="component">
 <b>${name}</b>
 <label>Qty · ${unit}<input type="number" id="${key}-qty" aria-label="${name} quantity in ${unit}" min="0" step="any" max="10000000"></label>
 <label>A$ per unit<input type="number" id="${key}-rate" aria-label="${name} unit rate in AUD" min="0" step="any" max="1000000000"></label>
 <label>Origin<select id="${key}-origin" aria-label="${name} origin"><option>Unknown</option><option>Australian</option><option>Imported</option><option>Mixed</option><option>Overseas service</option></select></label>
 <label>Source or exclusion<input type="text" id="${key}-source" aria-label="${name} source or exclusion" maxlength="300"></label>
 <output id="${key}-amount"></output></div>`).join('')+'</details>').join('');
const entries=Array.from(document.querySelectorAll('#fund input[type=number], #lost'));
const drafts=new Map();
const locationPicker=$('fabrication'),specification=$('specification');
const draftKey=()=>cut.value+'-'+locationPicker.value;
const specific=[specification,...document.querySelectorAll('#packages input, #packages select, #terms input, #terms select')].filter(el=>el.id!=='sites'&&el.id!=='delay');
let machine,previousKey=draftKey();
cut.onchange=locationPicker.onchange=()=>{
 drafts.set(previousKey,{fields:specific.map(el=>el.value),bill:machine});
 previousKey=draftKey();
 const saved=drafts.get(previousKey)?.fields;
 specific.forEach((el,i)=>el.value=saved?.[i]??el.options?.[0].value??'');
 update()
};
function previewAlternative(){
 const island=locationPicker.value==='island';
 const other=drafts.get(cut.value+'-'+(island?'mainland':'island'));
 const label=island?'Mainland fabrication':'Straddie fabrication';
 const context='Both options include assembly on Straddie. ';
 if(!other?.bill.priced)return context+'Switch to '+label.toLowerCase()+' to price the same cut separately.';
 const {prototype,repeat}=other.bill;
 const match=specification.value.trim()&&specification.value.trim()===other.fields[0].trim()
 const ranges=match&&buildThreshold(island?machine:other.bill,island?other.bill:machine)
 const why=ranges?(ranges.first===null?'Mainland fabrication costs less for any positive number of identical machines.':
   ranges.last?'Straddie costs the same or less for up to '+number(ranges.last)+' machine(s).':
   'Straddie costs the same or less from machine '+number(ranges.first)+' onward.'):
   match?'Check both scopes and exclusions before comparing.'
   :'Check the drawing revision and quote basis in both drafts.';
 return context+label+' · first '+wholeDollars(prototype)+' · repeat '+wholeDollars(repeat)+'. '+why
}
function worksheet(){
 return [['Heavy fabrication',locationPicker.selectedOptions[0].textContent],['Assembly','Straddie'],['Design and quote basis',specification.value],...pricingRows(machine)]
}
basis.onchange=()=>{$('cost').value='';update()};
function updateMachine(){
 const lines={};
 for(const [,,parts] of packages)for(const [key] of parts){
   const read=suffix=>valid(key+suffix)?value(key+suffix):null;
   lines[key]={quantity:read('-qty'),rate:read('-rate'),source:$(key+'-source').value,origin:$(key+'-origin').value}
 }
 machine=priceMachine(+cut.value,lines);
 for(const line of machine.items)put(line.key+'-amount',line.quantity===0?'Excluded':wholeDollars(line.amount));
 for(const [group,title,parts] of packages){
   const done=machine.items.filter(i=>i.title===title&&i.amount!==null).length;
   const total={works:machine.repeat,first:machine.oneOff,export:machine.delivery}[group];
   put('progress-'+group,' · '+done+'/'+parts.length+' · '+wholeDollars(total))
 }
 put('pricing-progress',machine.priced+' of '+machine.items.length+' entered · '+machine.documented+' with notes');
 put('other-build',previewAlternative());
 put('repeat-cost',wholeDollars(machine.repeat));
 put('first-cost',wholeDollars(machine.prototype));
 put('delivered-cost',wholeDollars(machine.delivered));
 $('cost').readOnly=basis.value==='worksheet';
 if($('cost').readOnly)$('cost').value=machine.delivered===null?'':(machine.delivered/1e6).toFixed(8).replace(/0+$/,'').replace(/\.$/,'')
}
const label=id=>$(id).parentElement.firstChild.textContent.trim();
const optional=id=>valid(id)?value(id):null;
function update(){
 updateMachine();
 const refills=cassette(metres).changes;
 put('lost-result',valid('lost')?number(refills*value('lost')/60)+' hours of additional downtime across the loop, or '+number(refills*value('lost')/1440)+' days on a continuous clock.':'Enter minutes from 0 to 1,440.');
 const validPilot=pilotKeys.every(valid);
 const drive=value('dig')*metres/1e6,pre=drive+value('sprint')+value('prototype')+value('works')+value('yard');
 const proof=pre*(1+value('risk')/100);
 put('budget-example',validPilot?dollars(proof):'Unpriced');
 put('pilot',validPilot?dollars(drive)+' to dig and line. '+dollars(pre)+' across all packages, plus '+dollars(proof-pre)+' contingency. Total local proof envelope '+dollars(proof)+'.':'Unpriced · '+pilotKeys.filter(valid).length+' of '+pilotKeys.length+' inputs entered.');
 put('first-spend',valid('sprint')?'Proposed first release of '+dollars(value('sprint'))+' before contingency. Require evidence for each subsequent release.':'Price engineering time, trials and site checks before requesting a first release.');
 orderButtons.forEach(b=>b.setAttribute('aria-pressed',String(value('sites')===+b.dataset.orders)));
 const none=value('sites')===0;
 for(const k of ['cost','price','metres','delay'])$(k).disabled=none;
 basis.disabled=none;
 for(const k of ['support','fee','rate'])$(k).disabled=none||value('metres')===0;
 $('burden').disabled=$('overheadStart').disabled=value('overheadMonths')===0;
 const a=Object.fromEntries(options.map(k=>[k,$(k).disabled?defaults[k]:optional(k)]));
 const {burden,overheadStart:start,overheadMonths:months}=a;
 const outside=start!==null&&months!==null&&start+months>61;
 put('overhead-result',outside?'The last charge falls after month 60.':months===0?'No shared overhead included.':
    burden===null||start===null||months===null?'Unpriced · enter the shared cost and its duration.':
    dollars(burden*months)+' across the business · months '+start+'–'+(start+months-1)+' · charged once for all orders.');
 const invalid=options.filter(k=>!$(k).disabled&&(!$(k).validity.valid||(['sites','delay'].includes(k)&&a[k]===null)));
 const r=outside||invalid.length?null:model(a);
 const ok=r&&r.missing.length===0;
 $('figures').hidden=!ok;$('issue').hidden=!!ok;
 $('download').disabled=!ok;
 if(!ok){
   put('issue',outside?'Keep shared costs within the 60-month forecast.':invalid.length?'Check '+invalid.map(label).join(', ')+'.':'Forecast unpriced. Enter '+r.missing.map(label).join(', ')+'.');
   put('split-result','Awaiting forecast');put('patient-example','Unset');exportRows=null;return
 }
 const {claimsPaid:claims,reserve,straddie:island,patient,direct,retained}=r;
 const coverage=worksCoverage(r,value('dig'),remaining);
 put('split-result',patient===null?'Enter the four allocation terms to test a split.':'A$'+number(patient*1e6)+' patient capital · A$'+number(direct*1e6)+' direct works');
 put('patient-example',patient===null?'Unset':'A$'+number(patient*1e6));
 const margin=a.price-a.cost,service=a.metres===0?0:a.metres*(a.fee-a.support)/1e6,unit=margin+service;
 put('peak',dollars(r.gap));put('when',r.gapMonth?'Month '+r.gapMonth+' · before receipts':'No shortfall');
 put('cash',dollars(r.cash));put('island',dollars(island));
 const message=r.open?'Hold the transfer. '+r.open+' of '+a.sites+' orders still await completion or collection at month 60.':
   !a.sites?'No orders. Only the selected shared expenses are charged.':
   r.cash<=0?'The export programme does not cover its costs in this case.':
   island===null?'Enter prior claims, a reserve and the island share to test a possible allocation.':
   direct===null?'Enter a fund share to split the island allocation.':
   !island?'No cash is allocated to Straddie after the selected claims and share.':
   !direct?'The whole island allocation goes to patient capital in this scenario. No direct works are funded.':
   coverage?'At this local rate, the direct works share could pay for '+number(coverage.metres,0)+' m of digging and lining alone. Access, stations and other works cost extra.':'Enter a local digging and lining rate to compare this with a section of tunnel.';
 put('meaning',message);
 const later=coverage?.later;
 put('remaining',coverage?'The starting Straddie map has another '+number(remaining/1000,1)+' km after Dunwich. At the same trial rate, digging and lining alone would cost '+dollars(later)+'. The direct works share covers '+number(coverage.percent,2)+'% of that amount. '+(direct<later?'Each stage would need other funding. ':'')+'This comparison excludes the other bay islands and assumes uniform ground.':'');
 put('unit',none?'No machines ordered.':dollars(margin)+' equipment margin plus '+dollars(service)+' for support after direct costs gives '+dollars(unit)+' per fully paid order before central costs.');
 const threshold=unit>0&&a.claims!==null?Math.ceil((r.overhead+a.claims)/unit-1e-10):null;
 put('margin',none?'':a.claims===null?'Enter prior claims to compare the order margin with shared costs.':unit>0?'At this margin, '+Math.max(0,threshold)+' fully paid orders cover '+dollars(r.overhead)+' of fixed export costs and '+dollars(value('claims'))+' of prior claims. A transfer needs positive cash left over.':'The assumed order makes no positive contribution. Reprice it before expanding.');
 const first=r.contracts[0];
 put('timing',first?'First order in month '+first.start+', factory acceptance in month '+first.factory+', handover in month '+first.site+' and final payment in month '+first.paid+'. Last payment across all orders in month '+r.contracts.at(-1).paid+'.':'No production slots booked.');
 $('ledger').replaceChildren();
 for(const [label,v] of [['Machine receipts',r.machineReceipts],['Service receipts',r.feeReceipts],['Machines delivered or in build',-r.machineCosts],['Support costs',-r.supportCosts],['Shared overhead',-r.overhead],['Closing cash',r.cash],['Held for open orders',r.open?Math.max(0,r.cash):0],['Prior claims paid',claims],['Planning reserve',reserve],['Retained for the fleet',retained],['Straddie · patient capital',patient],['Straddie · direct works',direct]])row($('ledger'),'div',[label,v===null?'Unset':number(v,8)]);
 const tb=$('annual').tBodies[0];tb.replaceChildren();
 for(let y=0;y<5;y++){
   const period=r.rows.slice(y*12,(y+1)*12),sum=k=>period.reduce((n,o)=>n+o[k],0);
   row(tb,'tr',[y+1,...['deliveries','accepted','receipts','outlays'].map(k=>number(sum(k))),number(period.at(-1).cash)])
 }
 const keys=Object.keys(r.rows[0]);
 exportRows=[['Sandworm scenario','A$m except unit prices in A$ and physical quantities'],['Input','Value'],
 ...options.map(k=>[label(k),$(k).disabled?'Excluded':a[k]??'Unset']),
 ...[...pilotKeys,'lost'].map(k=>[label(k),optional(k)??'Unpriced']),
 ...['order-source','pilot-source','overhead-source'].map(k=>[label(k),$(k).value]),
 ['Delivered basis',basis.value],...worksheet(),
 ['Loop length m',metres],['Local demonstration A$m',validPilot?proof:'Unpriced'],
 ['Remaining Straddie m',remaining],['Remaining bore and lining A$m',later],['Direct works as % of remaining bore and lining',coverage?.percent],['Direct works metres at trial cost',coverage?.metres],
 ['Refills',refills],['Extra downtime h',valid('lost')?refills*value('lost')/60:null],
 ['Peak export gap A$m',r.gap],['Month of gap',r.gapMonth||'None'],['Open orders at month 60',r.open],
 ['Claims paid A$m',claims],['Reserve A$m',reserve],['Fleet A$m',retained],['Straddie patient capital A$m',patient],['Straddie direct works A$m',direct],
 [],keys,...r.rows.map(o=>keys.map(k=>o[k]))]
}
for(const el of [...entries,...document.querySelectorAll('#fund input[type=text], #packages select')])el.addEventListener('input',update);
for(const b of orderButtons)b.onclick=()=>{$('sites').value=b.dataset.orders;update()};
$('reset').onclick=()=>{
 for(const e of entries)if(!e.closest('#machine-cost'))e.value=e.defaultValue;
 for(const id of ['order-source','pilot-source','overhead-source'])$(id).value='';
 basis.value='worksheet';update()
};
function download(name,rows,context=cut.value+'m-'+locationPicker.value){
 const csv=forecastCSV(rows);
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}));
 a.download='Sandworm-'+context+'-'+name+'.csv';a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
$('download').onclick=()=>{if(exportRows)download(value('sites')+'-orders-60-months',exportRows)};
$('save-costs').onclick=()=>download('build-costs',worksheet());
let closed=[];
window.addEventListener('beforeprint',()=>{closed=Array.from(document.querySelectorAll('details:not([open])'));closed.forEach(d=>d.open=true)});
window.addEventListener('afterprint',()=>closed.forEach(d=>d.open=false));
$('print').onclick=()=>window.print();
update();
mountWorkshop({cut,locationPicker,update,download});
mountBelt($('belt-study'));
try{drawMachine($('drawing'),window.THREE)}catch{$('drawing').hidden=true}
