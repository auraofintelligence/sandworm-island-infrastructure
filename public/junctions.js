import {junctionGraph,compare,defaults} from './junction-model.js?v=12';
const $=id=>document.getElementById(id);
const fmt=n=>Math.round(n).toLocaleString('en-AU');
const sec=t=>t<60?Math.round(t)+' s':(t/60).toFixed(1)+' min';
const life=y=>Number.isFinite(y)?y.toFixed(1)+' yr':'—';
const text=(id,value)=>$(id).textContent=value;
const title={change:'Everyone changes',merge:'Everyone stays aboard',mix:'Selected mix'};
function el(tag,value,cls){
 const node=document.createElement(tag);
 if(cls)node.className=cls;
 if(value!=null)node.textContent=value;
 return node
}
export function attachJunctions(routes,locate){
 const box=el('dialog');box.id='junctions';box.setAttribute('aria-labelledby','jHeading');
 // Static markup only. Route names and all model output use text nodes.
 box.innerHTML=`
 <div class="jHeader"><h2 id="jHeading">Junctions</h2>
 <div class="jSwitch"><button id="jNormal">2,200 residents</button><button id="jPeak">30,000 peak</button></div>
 <button id="jClose" aria-label="Close junctions">×</button></div>
 <div class="jBody">
 <div class="jTools"><span id="jCount"></span>
 <select id="jTiming" aria-label="Cart slot spacing"><option value="custom">Trial slots</option><option value="matched">Both every 15 s</option></select>
 <select id="jLevel" aria-label="Junction level scenario"><option value="drawn">Use drawn levels</option><option value="flat">Test same-level links</option></select></div>
 <p id="jScenario" hidden></p>
 <p id="jEmpty"></p>
 <div id="jReport">
 <p id="jGuide"><b>Change</b> means you get out and board another cart. <b>Merge</b> means you stay seated while your cart switches lines. The model picks a mix by checking delay at each junction. It does not limit changes across the whole trip.</p>
 <div id="jLink" hidden><label><input type="checkbox" id="jKeep"><span id="jKeepLabel"></span></label><p id="jJourney"></p></div>
 <div id="jCases"></div>
 <p id="jVerdict" role="status"></p>
 <div class="jGrid">
 <div><div class="jListHead"><b>Junction</b><span>Riders</span><span>Choice</span></div><div id="jList"></div></div>
 <section class="jDetail">
 <h3 id="jName"></h3>
 <div id="jPorts"></div>
 <p id="jGrade"></p>
 <table><thead><tr><th>At this stop</th><th>Change</th><th>Merge</th></tr></thead><tbody id="jMetrics"></tbody></table>
 <p id="jWhy"></p>
 <details id="jPairs"><summary>Line changes by direction</summary><div id="jFlows"></div></details>
 </section></div>
 <p class="jNote">Slot times are assumptions. Try both at 15 s to compare equal spacing. Times show extra time at junctions. P95 means 95% of riders take that long or less. Costs and equipment lives use editable teaching assumptions. All levels refer to a trial mean sea level, with unknown ground cover.</p>
 </div>
 <details id="jSettings"><summary>Change assumptions &amp; rerun</summary>
 <form id="jForm"><div id="jInputs"></div>
 <p>Running this form uses the slot times entered above. Changes apply to this session.</p><div class="row"><button class="go">Run comparison</button><button type="button" id="jReset">Restore defaults</button></div></form></details>
 <details><summary>How the trial works</summary>
 <p id="jMethod"></p>
 <p>Markers from different lines within 25 m in plan form a trial junction. A crossing alone never joins lines. Same-level testing removes vertical penalties only. Connections between levels assume an additional link. None of the trials verifies geometry, grades, groundwater, access or safety.</p>
 <p>Change carts includes walking and boarding, a level allowance and the next free departure on the outgoing branch. Each party takes one cart. Merge carts keeps riders aboard and queues parties for one shared slot at the junction. Slot spacing and passage time are separate inputs. Same-line trips bypass both queues.</p>
 <p>Only junctions with modelled line changes are priced. Each additional line adds one base build and upkeep allowance. Build also includes one allowance per metre of total level difference. One party uses one equipment cycle. Annual use repeats the sampled hours once per day. A package is renewed at the earlier of its age or cycle limit for 35% of base build, excluding work due exactly at the horizon.</p>
 <p>Points are an undiscounted index for comparing junction works. Actual costs, equipment lives, ground levels and demand need local data. This test isolates junctions. It assumes available carts and excludes fleet balancing, empty running, section conflicts, construction of the main tunnels, closures and freight. Island flow models section queues separately.</p>
 </details></div>`;
 document.body.append(box);
 let graph,results,link,scenario,day='peak',selected,cfg=structuredClone(defaults);
 const fields=[
   ['target','P95 target per junction (s)',1,7200],['localShare','Local parties (%)',0,100],
   ['peakDays','Peak days per year',0,365],['years','Study years',1,150]
 ];
 const byMode=[
   ['time','Walk & board / pass (s)',0,1800],['spacing','Slot spacing (s)',1,600],
   ['vertical','Extra seconds per metre',0,120],['build','Build points per extra line',1,10000],
   ['perMetre','Build points per metre',0,500],['upkeep','Annual points per extra line',0,1000],
   ['life','Equipment limit (yr)',1,150],['cycles','Cycle limit',1000,100000000]
 ];
 function settings(){
   const form=$('jInputs');form.replaceChildren();
   function input(parent,[key,label,min,max],mode){
     const field=el('input');field.type='number';field.min=min;field.max=max;field.required=true;
     field.setAttribute('aria-label',(mode?title[mode]+' · ':'')+label);
     field.value=(mode?cfg[mode]:cfg)[key];field.name=mode?mode+'-'+key:key;parent.append(field)
   }
   for(const def of fields){
     if(scenario&&def[0]==='localShare')continue;
     const label=el('label',def[1]);input(label,def);form.append(label)
   }
   const table=el('table');
   for(const def of [null,...byMode]){
     const row=table.insertRow();row.insertCell().textContent=def?def[1]:'Equipment';
     for(const mode of ['change','merge']){
       const cell=row.insertCell();
       if(def)input(cell,def,mode);else cell.textContent=title[mode]
     }
   }
   form.append(table)
 }
 function calculate(){
   const matched=$('jTiming').value==='matched';
   $('jTiming').options[0].textContent='Change '+cfg.change.spacing+' s · Merge '+cfg.merge.spacing+' s';
   results=compare(graph,matched?{...cfg,change:{...cfg.change,spacing:15},merge:{...cfg.merge,spacing:15}}:cfg,link&&$('jKeep').checked?link.ids:[],scenario?.days);paint()
 }
 $('jForm').onsubmit=e=>{
   e.preventDefault();
   for(const [name,value] of new FormData(e.target)){
     const [mode,key]=name.split('-');
     if(key)cfg[mode][key]=Number(value);else cfg[mode]=Number(value)
   }
   $('jTiming').value='custom';calculate();$('jSettings').open=false;box.scrollTop=0
 };
 $('jKeep').onchange=calculate;
 $('jReset').onclick=()=>{$('jKeep').checked=false;cfg=structuredClone(defaults);$('jLevel').value='drawn';$('jTiming').value='custom';settings();calculate();box.scrollTop=0};
 $('jTiming').onchange=calculate;
 $('jLevel').onchange=()=>{cfg.level=$('jLevel').value==='flat';calculate()};
 $('jClose').onclick=()=>box.close();
 $('jNormal').onclick=()=>{day='normal';paint()};
 $('jPeak').onclick=()=>{day='peak';paint()};
 function detail(h){
   selected=h.id;
   for(const button of $('jList').children)button.setAttribute('aria-pressed',button.value===String(h.id));
   text('jName',h.name);
   $('jPorts').replaceChildren(...h.ports.map(p=>{
     const level=-p.point.d;
     const b=el('button',p.name+'  '+(level>0?'+':'')+level+' m'+(p.point.levelSet?'':'*')+' ↗');
     b.style.setProperty('--port',p.colour);b.title='Edit level on the map';
     b.onclick=()=>{box.close();locate(p)};return b
   }));
   text('jGrade',(h.ports.some(p=>!p.point.levelSet)?'* Provisional. ':'')+(cfg.level?'Testing zero separation. ':h.span?h.span+' m between extreme levels. A merge needs a level connection. ':'Same drawn level. ')+'Choose a line to edit its height.');
   const site=results.mix.sites.get(h.id);
   const a=results.change.sites.get(h.id),b=results.merge.sites.get(h.id);
   const rows=[['Mean delay',s=>sec(s[day].mean)],['P95 delay',s=>sec(s[day].p95)],['Slot wait',s=>sec(s[day].wait/s[day].passengers)],['Build pts',s=>fmt(s.build)],[cfg.years+' yr cost pts',s=>fmt(s.cost)],['First renewal',s=>life(s.life)],['Renewals',s=>s.renewals]];
   $('jMetrics').replaceChildren(...rows.map(([label,fn],i)=>{
     const tr=el('tr');tr.append(el('td',label));
     for(const s of [a,b])tr.append(el('td',s.used&&(i>=3||s[day].passengers)?fn(s):'—'));
     return tr
   }));
   text('jWhy',!site.used?h.connected?'No line changes in this sample.':'Outside the connected network.':
     title[site.mode]+' in the mix. '+(site[day].passengers?'P95 here is '+sec(site[day].p95)+' with the other junctions in place. ':'No changes on this day. ')+(site.worst>cfg.target?'Target missed. ':''));
   const flow=$('jFlows');flow.replaceChildren();
   const pairs=site[day].pairs;
   for(const from of h.ports)for(const to of h.ports){
     if(from===to)continue;
     const n=pairs.get(from.line+','+to.line)||0;
     const row=el('div');row.append(el('span',from.name+' → '+to.name),el('b',fmt(n)));flow.append(row)
   }
 }
 function paint(){
   const {mix,change,merge,exact}=results,d=mix[day];
   $('jNormal').setAttribute('aria-pressed',day==='normal');
   $('jPeak').setAttribute('aria-pressed',day==='peak');
   text('jCount',fmt(d.total.passengers)+' trips · '+fmt(d.affected)+' use multiple lines · '+graph.hubs.length+' junctions');
   text('jMethod',scenario?'Only requested trips with a completed route enter this comparison. Parties of up to eight take the shortest open route at 60 km/h plus 15 seconds per section. The same build stage is used on both days. '+scenario.method:'Each hour 10% of the scenario population travels. Return shares are 10%, 50% and 90% in sequence. Parties of up to eight follow the same shortest-distance routes in each test at 60 km/h plus 15 s per section. Beach stops get 35% of demand when available. '+cfg.localShare+'% of parties swap the hub ('+(graph.origin?.name||'—')+') for another connected stop using a repeatable draw. '+graph.unreachable.length+' disconnected stops excluded.');
   const empty=!graph.hubs.length||!graph.targets.length;
   $('jReport').hidden=empty;
   text('jEmpty',empty?'Place named stops on two different lines within 25 m of each other and connect them to the network.':'');
   if(empty)return;
   $('jLink').hidden=!link;
   if(link){
     const riders=d.through.get([link.i,...link.ids].join(','))||0;
     const changes=link.ids.filter(id=>mix.design.get(id)==='change').length;
     text('jKeepLabel','Stay aboard at both ends of '+link.name);
     text('jJourney',link.names.join(' ↔ ')+' · '+fmt(riders)+' through trips. '+(riders?['Riders stay seated at both ends.','Riders change carts at one end.','Riders change carts at both ends.'][changes]:'No through trips in this sample.'))
   }
   const cases=$('jCases');cases.replaceChildren();
   for(const [mode,t] of Object.entries({change,merge,mix})){
     const card=el('div',null,'jCase '+mode),s=t[day];
     card.append(el('b',title[mode]),el('strong',sec(s.total.mean)),el('small','added per trip'));
     const stats=[['Trip P95',sec(s.total.p95)],['Cart changes',fmt(s.transfers)],['Trips with 2+ changes',fmt(s.multiple)],[cfg.years+' yr pts',fmt(t.cost)],['First renewal',life(t.life)]];
     for(const [label,v] of stats){
       const row=el('div');row.append(el('span',label),el('b',v));card.append(row)
     }
     cases.append(card)
   }
   const busy=graph.hubs.filter(h=>mix.sites.get(h.id).used),merges=busy.filter(h=>mix.design.get(h.id)==='merge').length;
   const verdict=!busy.length?'No line changes in either sample.':(mix.misses?(exact?'No combination meets the target. ':'')+mix.misses+' junctions miss the target in this mix. ':exact?'Lowest cost meeting the target. ':'Site-by-site trial. ')+merges+' merge · '+(busy.length-merges)+' change. Allow up to '+cfg.target+' s per junction for 95% of riders on both days.';
   text('jVerdict',verdict);
   const ranked=graph.hubs.slice().sort((a,b)=>mix.sites.get(b.id)[day].passengers-mix.sites.get(a.id)[day].passengers);
   const largest=mix.sites.get(ranked[0].id)[day].passengers||1;
   $('jList').replaceChildren(...ranked.map(h=>{
     const s=mix.sites.get(h.id),button=el('button'),n=s[day].passengers;
     button.value=h.id;
     button.style.setProperty('--load',100*n/largest+'%');
     button.append(el('span',h.name),el('b',fmt(n)),el('span',!s.used?'—':s.mode==='merge'?'Merge':'Change',s.worst>cfg.target?'miss':s.mode));
     button.onclick=()=>{detail(h);if(innerWidth<760)$('jName').scrollIntoView({block:'start'})};
     return button
   }));
   detail(ranked.find(h=>h.id===selected)||ranked[0])
 }
 function open(source){
   scenario=source;
   $('jScenario').hidden=!scenario;
   text('jScenario',scenario?.summary||'');
   if(scenario)day=scenario.day;
   graph=scenario?.graph??junctionGraph(routes());selected=null;link=null;
   const i=graph.lines.findIndex(l=>l.name==='Adder Rock link');
   if(i>=0){
     const hubs=graph.hubs.filter(h=>h.ports.some(p=>p.line===i)).sort((a,b)=>a.id-b.id);
     if(hubs.length===2)link={i,name:graph.lines[i].name,ids:hubs.map(h=>h.id),names:hubs.map(h=>h.name)}
   }
   $('jKeep').checked=false;
   settings();calculate();
   box.showModal();box.scrollTop=0
 }
 $('showJunctions').onclick=()=>open();
 return {open}
}
