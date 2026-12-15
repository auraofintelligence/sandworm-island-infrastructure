import {examples,layout} from './station-layout.js?v=site';
import {mapCopy} from './station-map.js?v=site';
import {newStation,stationReference,exportDesign,fileName,asMarkdown,parseDesign} from './station-design.js?v=site';

// Changes live in this tab. A JSON file is a copy that can travel on its own.
const drafts=new Map(),copies=[];
function download(data,ext){
 const json=ext==='json';
 const body=json?JSON.stringify(data,null,2)+'\n':asMarkdown(data);
 const blob=new Blob([body],{type:json?'application/json':'text/markdown;charset=utf-8'});
 const url=URL.createObjectURL(blob),link=document.createElement('a');
 link.href=url;link.download=fileName(data)+'.'+ext;
 document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)
}

export function openStation({network,title,stations,selected=0},{model=false}={}){
 const dlg=document.createElement('dialog');
 dlg.id='stationWorkshop';dlg.setAttribute('aria-labelledby','swTitle');
 dlg.innerHTML=`
 <div class="sw-top">
   <div><div class="sw-kicker" id="swPlace"></div><h2 id="swTitle">Design a station</h2></div>
   <div class="sw-mode"><button id="swModelBtn">Site &amp; 3D</button><button id="swNotesBtn">Ideas &amp; files</button></div>
   <button id="swClose" aria-label="Close station design">×</button>
 </div>
 <div id="swModel" hidden></div>
 <div class="sw-body">
   <p>Start with a name. Change the parts, add a space or take one idea away. The map stays as you left it.</p>
   <p id="swBrief" hidden></p>
   <div class="sw-grid">
     <label>Station<select id="swPick"></select></label>
     <label>Your design name<input id="swName" type="text" placeholder="Name your version"></label>
   </div>
   <div class="sw-layout">
     <div><div class="sw-kicker">Parts of your station</div>
       <div id="swUnits" role="group" aria-label="Parts of your station"></div>
       <button id="swAdd">+ Add a space</button>
     </div>
     <div class="sw-sheet">
       <label>Space name<input id="swUnitName" type="text"></label>
       <label>What would you like here?<textarea rows="3" id="swIdea" placeholder="Describe it in your own words"></textarea></label>
       <label>Parts · one per line<textarea rows="3" id="swParts"></textarea></label>
       <label>How could it connect?<textarea rows="2" id="swLinks"></textarea></label>
       <label>Materials and reuse<textarea rows="2" id="swMaterials" placeholder="What could you make, recover or use again?"></textarea></label>
     </div>
   </div>
   <details id="swInterfaces"><summary>How the spaces fit together</summary>
     <p>These are starting ideas. Change the links to fit your version.</p>
     <div id="swRows"></div><button id="swConnect">+ Connect two spaces</button>
   </details>
   <div id="swMap">
     <label><input id="swInclude" type="checkbox"> Include the route markers and any measured outline</label>
     <p>Leave this off to omit map positions from both files. A 3D sketch keeps its example dimensions.</p>
     <div id="swContext" hidden></div>
   </div>
   <p>Edits last until this page reloads. Download JSON to keep working on your version. Markdown is a readable copy you can edit anywhere.</p>
 </div>
 <div class="sw-bottom">
   <div class="sw-actions">
     <select id="swScope" aria-label="Parts to download"></select>
     <button id="swJSON">Download JSON</button><button id="swMD">Markdown (.md)</button>
     <button id="swOpen">Open JSON</button><input type="file" id="swFile" accept=".json,application/json" hidden>
   </div><div id="swStatus" role="status"></div>
 </div>`;
 const $=id=>dlg.querySelector('#sw'+id),picker=$('Pick'),status=$('Status'),scope=$('Scope');
 let d,part,reference,editor;
 async function displayModel(show){
   const panel=$('Model');
   const whole=['surface','shaft','station'].every(k=>d.units.some(u=>u.id===k));
   show=show&&whole;
   $('ModelBtn').disabled=!whole;
   $('ModelBtn').title=whole?'Explore the station site and 3D sketch':'Open a whole station to use the 3D view';
   $('ModelBtn').setAttribute('aria-pressed',show);
   $('NotesBtn').setAttribute('aria-pressed',!show);
   dlg.classList.toggle('in3d',show);
   panel.hidden=!show;
   if(!show){
     editor?.hide();
     $('Brief').hidden=!d.model3d;
     if(d.model3d){
       const l=layout(d.model3d);
       $('Brief').textContent=examples[l.kind].name+' · '+l.width+' × '+l.depth+' m sketch · '+l.length+' m platform. Choose All parts to save the 3D settings. Notes stay separate from the model.'
     }return
   }
   scope.value='';
   if(!editor){
     panel.textContent='Preparing the site map…';
     try{
       const {modelEditor}=await import('./station-3d.js?v=site');
       if(!dlg.open||panel.hidden)return;
       editor??=modelEditor(panel,picker)
     }catch(e){
       console.error(e);
       panel.textContent='Could not load the model. Open Ideas & files to continue.';return
     }
   }
   editor.show(d,entries[+picker.value]?.s??d.mapSketch?.ports[0])
 }
 $('ModelBtn').onclick=()=>displayModel(true);
 $('NotesBtn').onclick=()=>displayModel(false);
 const names=new Map();
 const entries=stations.map(s=>{
   const occurrence=(names.get(s.name)??0)+1;names.set(s.name,occurrence);
   const key=JSON.stringify([network,title,s.name,occurrence]);
   return {id:key,label:s.name+(occurrence>1?' · '+occurrence:''),s}
 });
 function picks(){
   picker.replaceChildren(...entries.map((e,i)=>new Option(e.label,i)));
   copies.forEach((copy,i)=>picker.add(new Option(copy.title+' · file '+(i+1),'file'+i)))
 }
 function select(value){
   const file=value.startsWith('file'),entry=entries[+value];
   if(file){
     d=copies[Number(value.slice(4))];reference=d.mapSketch
   }else{
     if(!entry)return;
     if(!drafts.has(entry.id))drafts.set(entry.id,newStation(network,entry.s.name));
     d=drafts.get(entry.id);reference=entry.s.ports.length?stationReference(title,entry.s):null
   }
   $('Name').value=d.title;
   $('Place').textContent=d.network+' · '+(file?'Imported copy':stations.length+' station ideas');
   $('Include').checked=false;$('Map').hidden=!reference;
   $('Context').hidden=true;$('Context').replaceChildren();
   if(reference){
     for(const text of [reference.context,...reference.ports.map(p=>p.line+' · '+(p.previous||'Open end')+' ↔ '+(p.marker||d.station)+' ↔ '+(p.next||'Open end')+' · '+(p.levelM==null?'Level open':p.levelM+' m relative to '+p.datum)+' · '+p.lat+', '+p.lon)]){
       if(!text)continue;
       const row=document.createElement('p');row.textContent=text;$('Context').append(row)
     }
   }
   status.textContent='';parts();show(d.units[0]);scope.value='';$('Interfaces').open=false;
   if(dlg.open)displayModel(!$('Model').hidden)
 }
 function parts(){
   $('Units').replaceChildren(...d.units.map((u,i)=>{
     const b=document.createElement('button');
     b.textContent=(i+1)+' · '+u.name;b.onclick=()=>show(u);
     b.setAttribute('aria-pressed',u===part);return b
   }));
   const value=scope.value;
   scope.replaceChildren(new Option('All parts',''),...d.units.map(u=>new Option(u.name+' only',u.id)));
   if(d.units.some(u=>u.id===value))scope.value=value;
   interfaces()
 }
 function interfaces(){
   $('Connect').hidden=d.units.length<2;
   $('Interfaces').hidden=d.units.length<2&&!d.interfaces.length;
   $('Rows').replaceChildren(...d.interfaces.map((c,i)=>{
     const row=document.createElement('div');row.className='sw-connection';
     for(const key of ['from','to']){
       const sel=document.createElement('select');
       sel.setAttribute('aria-label','Link '+(i+1)+' '+key);
       for(const u of d.units)sel.add(new Option(u.name,u.id));
       if(!d.units.some(u=>u.id===c[key]))sel.add(new Option(c[key]+' · outside this file',c[key]));
       sel.value=c[key];sel.onchange=()=>c[key]=sel.value;row.append(sel)
     }
     const input=document.createElement('input');input.type='text';
     input.setAttribute('aria-label','Purpose of link '+(i+1));input.value=c.purpose;
     input.oninput=()=>c.purpose=input.value.trim()||'Open';
     input.onblur=()=>input.value=c.purpose;
     const remove=document.createElement('button');remove.textContent='Remove link';
     remove.onclick=()=>{d.interfaces.splice(i,1);interfaces()};
     row.append(input,remove);return row
   }))
 }
 $('Connect').onclick=()=>{
   const other=d.units.find(u=>u!==part);
   d.interfaces.push({from:part.id,to:other.id,purpose:'New connection'});
   interfaces();$('Rows').lastChild.querySelector('input').select()
 }
 function show(u){
   part=u;
   Array.from($('Units').children).forEach((b,i)=>b.setAttribute('aria-pressed',d.units[i]===u));
   $('UnitName').value=u.name;$('Parts').value=u.parts.join('\n');
   $('Idea').value=u.idea;$('Links').value=u.connections;$('Materials').value=u.materials;
   if(scope.value)scope.value=u.id
 }
 $('Add').onclick=()=>{
   let n=d.units.length+1;
   while(d.units.some(u=>u.id==='space-'+n))n++;
   d.units.push({id:'space-'+n,name:'New space '+n,parts:[],idea:'',materials:'',connections:''});
   parts();show(d.units.at(-1));$('UnitName').select()
 };
 $('Name').oninput=e=>d.title=e.target.value.trim()||d.station;
 $('Name').onblur=e=>e.target.value=d.title;
 $('UnitName').oninput=e=>{part.name=e.target.value.trim()||'New space';parts()};
 $('UnitName').onblur=e=>e.target.value=part.name;
 $('Parts').oninput=e=>part.parts=e.target.value.split('\n').map(v=>v.trim()).filter(Boolean);
 for(const [id,key] of [['Idea','idea'],['Links','connections'],['Materials','materials']])$(id).oninput=e=>part[key]=e.target.value;
 $('Include').onchange=()=>$('Context').hidden=!$('Include').checked;
 picker.onchange=()=>select(picker.value);
 for(const ext of ['json','md'])$(ext.toUpperCase()).onclick=()=>{
   const data=exportDesign(d,scope.value,$('Include').checked&&reference?mapCopy(d,reference):null);
   download(data,ext);
   status.textContent='Download requested · '+fileName(data)+'.'+ext
 };
 $('Open').onclick=()=>$('File').click();
 $('File').onchange=async e=>{
   const file=e.target.files[0];if(!file)return;
   e.target.value='';
   try{
     const copy=parseDesign(await file.text());
     copies.push(copy);picks();picker.value='file'+(copies.length-1);select(picker.value);
     status.textContent='Opened a separate copy · '+copy.station
   }catch{status.textContent='Choose a station design JSON file. Your current design is unchanged.'}
 };
 dlg.addEventListener('keydown',e=>e.stopPropagation());
 dlg.addEventListener('close',()=>{editor?.dispose();dlg.remove()},{once:true});
 $('Close').onclick=()=>dlg.close();
 picks();picker.value=String(entries[selected]?selected:0);
 if(!entries.length)return;
 select(picker.value);document.body.append(dlg);dlg.showModal();displayModel(model)
}
