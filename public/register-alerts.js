import {catalogue,historyData,preferences,batches,affected,date,save,title} from './register-model.js';

const host=document.querySelector('#related-updates');
function tag(type,text){
 const el=document.createElement(type);if(text)el.textContent=text;return el
}
function links(ids){
 const row=tag('div');
 for(const id of ids){
   const a=tag('a',title(id));
   if(catalogue.has(id))a.href='page-register.html#'+id;
   row.append(a)
 }
 return row
}
function render(data){
 host.hidden=false;
 const prefs=preferences(),{events,pending}=batches(data.history,prefs.limit);
 const newest=events[0],system=events.find(e=>e.system&&e.at>prefs.seen);
 const unread=events.filter(e=>e.at>prefs.seen);
 const summary=tag('div'),head=tag('h2'),caption=tag('p'),action=tag('button','Mark notices read');
 summary.append(head,caption,action);
 function update(){
   head.textContent=system&&prefs.seen<system.at?'System update · '+system.batch.length+' pages':'Page updates';
   action.hidden=!newest||newest.at<=prefs.seen;
   const total=unread.filter(e=>e.at>prefs.seen).length;
   caption.textContent=`${total} unread · ${pending.length} of ${prefs.limit} pages towards the next system update.`
 }
 action.onclick=()=>{
   prefs.seen=newest.at;
   if(!save({...preferences(),seen:prefs.seen}))prefs.seen='';
   update()
 };
 update();host.append(summary);
 for(const [i,h] of events.entries()){
   const row=tag('details'),related=affected(h.pages);
   const line=tag('summary',(h.system?'System update':'Page change')+' · '+date(h.at)+' AEST');
   row.append(line);row.open=i===0;
   if(h.message)row.append(tag('p',h.message));
   row.append(tag('b','Changed pages'),links(h.pages));
   if(h.system&&h.batch.length>h.pages.length)row.append(tag('b','Also in this release'),links(h.batch.filter(id=>!h.pages.includes(id))));
   if(related.length){
     const more=tag('details');more.append(tag('summary','Related pages to check · '+related.length),links(related));
     row.append(more)
   }
   host.append(row)
 }
}
if(host)historyData().then(render).catch(()=>{host.hidden=false;host.textContent='Automatic notices are unavailable. The editorial log is below.'})
