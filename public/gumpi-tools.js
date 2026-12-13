'use strict';
(()=>{
const m=window.GumpiModel,$=id=>document.getElementById(id);
const money=v=>Number.isFinite(v)?v.toLocaleString('en-AU',{style:'currency',currency:'AUD',maximumFractionDigits:2}):'Pending';
const count=v=>Number.isFinite(v)?v.toLocaleString('en-AU',{maximumFractionDigits:2}):'Pending';
const sections={},fields={},checks={};
const life=[
['years','Years compared','years','Enter whole years',true],['rate','Real discount rate','%','Use the agreed appraisal basis.'],['annual','Annual operating cost','$/year','Staff, utilities, rent, insurance and routine maintenance.'],
['renew','Renewals','$/event','Cost per scheduled replacement. Zero when none.'],['interval','Renewal interval','years','Exclude the final handover year. Required if renewals cost money.',true],
['move','Restore or move access','$/event','One comparable disruption. Zero when excluded.'],['when','Year of change','year','Required if the event costs money.',true],['residual','Value remaining','$','Record recoverable value at handover.']
].map(([id,label,unit,help,integer])=>({id,label,unit,help,integer,min:integer?1:0,max:integer?500:id==='rate'?100:undefined}));
function add(p,tag,txt,cls){const x=document.createElement(tag);if(txt)x.textContent=txt;if(cls)x.className=cls;p.append(x);return x}
function panel(parent,id,title,desc,list,verify=false){
 const root=add($(parent),'details',null,'record');root.id='panel-'+id;
 const sm=add(root,'summary');add(sm,'span',title);let mark=add(sm,'span',null,'date');mark.id=id+'-status';
 add(root,'p',desc);
 const grid=add(root,'div',null,'cost-grid');fields[id]=list;sections[id]={};
 for(const k of list){
 let l=add(grid,'label');add(l,'span',k.label+' ('+k.unit+')');let z=add(l,'input');
 z.type='number';z.step=k.integer?'1':'any';z.min=k.min??0;z.inputMode=k.integer?'numeric':'decimal';if(k.max!==undefined)z.max=k.max;
 z.id=id+'-'+k.id;z.placeholder='Unknown';sections[id][k.id]=z;
 add(l,'small',k.help);
 }
 const area=add(root,'label',null,'basis');add(area,'span','Source, date, assumptions and next check');let z=add(area,'textarea');z.id=id+'-source';z.maxLength=3000;z.rows=2;sections[id].source=z;
 if(verify){let l=add(root,'label',null,'approve');let cb=add(l,'input');cb.type='checkbox';cb.id=id+'-verified';l.append(' I checked the inputs against the cited records.');checks[id]=cb}
 root.oninput=e=>{if(checks[id]&&e.target!==checks[id])checks[id].checked=false;update();changed()};
 return root
}
panel('bid-fields','funding','City Deal funding','The published contributions total $41m. Confirm the amount still available. Opening this form does not assign funds to a proposed design.',m.fundingFields,true);
function fundingDefault(){sections.funding.commitment.value='41000000';sections.funding.source.value='SEQ City Deal implementation plan · item 10 · $10m + $30m + $1m. Reconcile remaining funds with the owners.'}
fundingDefault();
const sources={"design":["gumpi-terminal#layout",[[1,"Terminal footprint"],[10,"Foreshore and heritage"],[11,"One Mile households and Country"]]],"access":["gumpi-terminal#sequence",[[19,"Construction continuity"],[4,"One Mile access"]]],"marine":["gumpi-terminal#layout",[[1,"Terminal footprint"],[3,"Regional comparison"],[5,"Two landings"]]],"hall":["gumpi-terminal#layout",[[1,"Terminal footprint"],[20,"Adaptation and refits"],[24,"Waiting hall and shops"],[25,"Station entrance"]]],"kits":["gumpi-terminal#kit",[[14,"Quick-fit production"],[20,"Adaptation and refits"]]],"paths":["gumpi-access#parking",[[8,"Long-stay vehicles"],[9,"Legal parking supply"],[18,"Shared transport"],[22,"Park and ride sites"],[23,"One Mile parking and walking time"]]],"services":["gumpi-terminal#power",[[16,"Sandworm route"],[15,"Local delivery capacity"]]],"power":["gumpi-terminal#power",[[17,"Energy and recovery"]]],"shore":["gumpi-terminal#coast",[[10,"Foreshore and heritage"],[12,"Changing shoreline"],[20,"Adaptation and refits"]]],"workshop":["gumpi-industry#works",[[14,"Quick-fit production"],[15,"Local delivery capacity"]]],"digital":["gumpi-industry#jobs",[[13,"Local work and ownership"],[15,"Local delivery capacity"],[21,"Local ownership and automation"]]],"delivery":["gumpi-industry#orders",[[2,"Construction cost"],[19,"Construction continuity"],[21,"Local ownership and automation"]]]};
m.packages.forEach((p,i)=>{let d=panel('bid-fields',p.id,(i+1)+'. '+p.name+' · '+p.unit,p.basis,m.fields,true);
 add(d,'p','Skills · '+p.skill+'  /  Handover · '+p.asset,'source');add(d,'p',null,'source').id='note-'+p.id;
 const links=add(d,'div',null,'order-links');
 const a=(text,url)=>{let elem=add(links,'a',text);elem.href=url};
 const [design,records]=sources[p.id];
 a('Design brief',design);
 for(const [id,title] of records)a(title,'gumpi-evidence.html#item-'+id);
});
for(const g of ['Manufacture','Opening','Refit']){
 panel('part-fields',g,({Manufacture:'1. Make a batch',Opening:'2. Open a bay',Refit:'3. Change its use'})[g],'Record a source and the same production basis for each comparison.',m.componentFields.filter(f=>f.group===g))
}
panel('life-fields','life','Service costs and renewal dates','Use local records for a measured result. Label estimates in the notes.',life);
function read(id){let row=Object.fromEntries(Object.entries(sections[id]).map(([key,e])=>[key,e.value]));if(checks[id])row.verified=checks[id].checked;return row}
function tiles(id,pairs){const p=$(id);p.replaceChildren();for(const [name,val] of pairs){let b=add(p,'div');add(b,'span',name);add(b,'strong',val)}}
function update(){
 const data=Object.fromEntries(Object.keys(sections).map(k=>[k,read(k)])),b=m.bid(data,data.funding);
 const pc=m.component({...data.Manufacture,...data.Opening,...data.Refit});
 for(const [id,spec] of Object.entries(fields)){
 let n=0;
 for(const f of spec){let z=sections[id][f.id];z.setCustomValidity('');
 if(f.exclusiveMax&&z.valueAsNumber>=f.max)z.setCustomValidity('Use a value below '+f.max);
 if(f.id==='reused'&&z.valueAsNumber>sections.Opening.parts.valueAsNumber)z.setCustomValidity('Exceeds installed parts');
 if(f.id==='when'&&z.valueAsNumber>sections.life.years.valueAsNumber)z.setCustomValidity('Beyond the comparison period');
 if(z.value!==''&&z.validity.valid)n++}
 $(id+'-status').textContent=n+' / '+spec.length+' inputs'
 }
 b.rows.forEach(x=>{let cost=money(x.cost);
 $(x.id+'-status').textContent=cost+(x.verified?' · checked':x.cost!==null?' · scenario':'');
 $('note-'+x.id).textContent='Paid hours · '+count(x.hours)+'   /   Resident hours · '+count(x.localHours)+(x.missing.length?'   /   Missing or invalid · '+x.missing.map(k=>m.fields.find(f=>f.id===k).label).join(', '):'')
 });
 tiles('totals',[[b.priced===b.count?'Entered total':'Priced subtotal',money(b.subtotal)],['Packages priced',b.priced+' / '+b.count],['Checked by you',b.rows.filter(x=>x.verified).length+' / '+b.count],['Paid hours',count(b.hours)],['Resident hours',count(b.localHours)],['Balance after works',money(b.gap)]]);
 $('bid-note').textContent=b.verified?'Your checked balance uses the records supplied in this file.':(b.priced?'Entered prices are a working scenario. ':'')+'To show a balance, complete and check the funding record and every package. '+(b.available!==null?'Available in this scenario · '+money(b.available):'Remaining funding is unknown.');
 tiles('part-totals',[['Per accepted part',money(pc.acceptedCost)],['Expected attempts',count(pc.attempts)],['Robot hours',count(pc.robotHours)],['Quick-fit opening',money(pc.opening)],['Conventional opening',money(pc.conventionalOpening)],['Quick refit incl. closure',money(pc.changeover)],['Fixed refit incl. closure',money(pc.conventionalChangeover)],['Trading days saved per refit',count(pc.daysSaved)],['Saving over chosen changes',money(pc.net)]]);
 $('part-note').textContent=(pc.breakEven===0?'The quick-fit opening costs the same or less. ':pc.breakEven!==null?'The opening premium is recovered after '+count(pc.breakEven)+' complete changes. ':[pc.opening,pc.conventionalOpening,pc.changeover,pc.conventionalChangeover].every(Number.isFinite)?'The refit does not recover the opening premium. ':'')+(pc.missing.length?pc.missing.length+' missing or invalid fields. ':'')+'Positive savings favour quick-fit. Each scenario uses your inputs.';
 let v=Object.fromEntries(life.map(f=>{let e=sections.life[f.id];return [f.id,e.value!==''&&e.validity.valid?e.valueAsNumber:null]}));
 let pv=null;
 if(['years','rate','annual','renew','move','residual'].every(k=>v[k]!==null)&&(!v.renew||v.interval)&&(!v.move||v.when)){
 pv=0;for(let y=1;y<=v.years;y++)pv+=(v.annual+(v.renew&&y<v.years&&y%v.interval===0?v.renew:0)+(y===v.when?v.move:0)-(y===v.years?v.residual:0))/(1+v.rate/100)**y
 }
 tiles('life-out',[['Future costs in present dollars',money(pv)],['With all 12 entered prices',money(pv!==null&&b.priced===b.count&&b.subtotal!==null?pv+b.subtotal:null)]]);
 window.crewRefresh(b);
}
const msg=t=>$('message').textContent=t;
let dirty=false;
function changed(){dirty=true;msg('Unsaved changes on this device. Save a copy to keep your work.')}
document.addEventListener('crewinput',changed);
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=true}});
function snapshot(){return {format:'Gumpi-1',inputs:Object.fromEntries(Object.keys(sections).map(id=>[id,read(id)])),crew:window.crewInputs()}}
function apply(d){
 if(d?.format!=='Gumpi-1'||!d.inputs||!d.crew)throw Error();
 for(let [id,fields] of Object.entries(sections)){
 for(let k of Object.keys(fields)){let v=d.inputs[id]?.[k];if(typeof v!=='string'||v.length>3000||(k!=='source'&&v!==''&&!Number.isFinite(Number(v))))throw Error()}
 }
 window.crewRestore(d.crew);
 for(let [id,fields] of Object.entries(sections)){
 for(let [k,e] of Object.entries(fields))e.value=d.inputs[id][k];if(checks[id])checks[id].checked=d.inputs[id].verified===true}
 update();dirty=false
}
$('save').onclick=()=>{let a=document.createElement('a');a.download='Gumpi-working-file.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(snapshot(),null,2)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);dirty=false;msg('Copy prepared. Keep the JSON file to reopen your figures and source notes.')};
$('load').onclick=()=>$('upload').click();
$('upload').onchange=async e=>{const f=e.target.files[0];if(!f)return;e.target.value='';try{if(f.size>2000000)throw Error();let d=JSON.parse(await f.text());if(dirty&&!confirm('Replace unsaved entries with this file?'))return;apply(d);msg('Working file opened. Review the imported source notes and checks before using the figures.')}catch{msg('Could not open this file. Choose a saved Gumpi JSON file.')}};
$('reset').onclick=()=>{if(!confirm('Clear all entries, crew records and notes on this page?'))return;for(const group of Object.values(sections))for(const f of Object.values(group))f.value='';Object.values(checks).forEach(x=>x.checked=false);fundingDefault();window.crewRestore({});update();dirty=false;msg('Entries cleared. The published commitment is shown.')};
$('print').onclick=()=>window.print();
const reveal=()=>{let x=$(location.hash.slice(1));if(x?.tagName==='DETAILS'){x.open=true;requestAnimationFrame(()=>x.scrollIntoView({block:'start',behavior:'instant'}))}};window.addEventListener('hashchange',reveal);reveal();update()
})();