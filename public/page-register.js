import {catalogue,historyData,date,title,preferences,save,batches,changes} from './register-model.js';
const $=id=>document.getElementById(id);
let prefs=preferences(),localOnly=false;
function sync(){if(!localOnly)prefs=preferences()}
const rows=[...catalogue.values()];
let data,current;
function make(type,txt,cls){
 const el=document.createElement(type);if(cls)el.className=cls;
 if(txt)el.textContent=txt;return el
}
function link(to,label,cls){
 const a=make('a',label,cls);a.href=to;return a
}
function persist(message){
 localOnly=!save(prefs);
 $('feedback').textContent=!localOnly?message+' · Saved in this browser.':'This browser cannot save your changes. They last until you leave the page.'
}
function status(p){
 const refs=changes(p.id,data.history,prefs.checked[p.id]);
 return {refs,state:refs.length?'pending':prefs.checked[p.id]?'checked':'baseline'}
}
function counts(){
 const {pending,events}=batches(data.history,prefs.limit);
 const recent=events.find(e=>e.system);
 const open=rows.filter(p=>status(p).state==='pending').length;
 $('coverage').textContent=`${rows.length} pages · ${open} to review · ${pending.length} of ${prefs.limit} towards the next system update`;
 $('ruleText').textContent=recent?'Last system update · '+date(recent.at)+' AEST. Individual changes still appear in Updates.':'Each changed page counts once. Updates lists every change.'
}
function list(){
 const filter=$('filter').value,q=$('query').value.toLowerCase().trim();
 const results=$('pages');results.replaceChildren();let group='',count=0;
 for(const p of rows){
   const {state}=status(p);
   if(filter==='tour'&&!p.scenes.length||!['tour','all'].includes(filter)&&filter!==state)continue;
   if(q&&![p.title,p.id,p.group,p.brief,...p.scenes.flatMap(s=>[s.title,s.place])].join(' ').toLowerCase().includes(q))continue;
   if(group!==p.group){group=p.group;results.append(make('h2',group))}
   const a=link('#'+p.id,p.title,'entry');
   if(p.id===current)a.setAttribute('aria-current','page');
   a.append(make('span',{pending:'Review',checked:'Checked',baseline:'Recorded'}[state],state));
   results.append(a);count++
 }
 $('found').textContent=count+' shown';
 if(!count)results.append(make('p','No matching pages. Change the filter or search.'))
}
function show(id,jump=false){
 if(!catalogue.has(id))id='island-tour';
 current=id;
 const p=catalogue.get(id),{state,refs}=status(p);
 const record=$('record'),entry=data.pages[id];
 record.hidden=false;record.replaceChildren(make('div',p.group,'overline'),make('h2',p.title),make('p',p.brief),
  link(p.href,'Open page ↗','open'),make('p',(data.history.some(e=>e.pages.includes(p.id))?'Last change':'First recorded')+' · '+(entry?date(entry.updated)+' AEST':'Pending build'),'muted'));
 const review=make('div',null,'review');
 review.append(make('strong',state==='pending'?'Check this page':state==='checked'?'Checked on this device':'First snapshot'));
 if(refs.length)review.append(make('p','Changed since review · '+refs.map(title).join(' · ')));
 if(prefs.checked[id])review.append(make('small','Last checked '+date(prefs.when?.[id]||prefs.checked[id])+' AEST'));
 const btn=make('button',state==='checked'?'Reopen review':'Mark checked');
 btn.onclick=()=>{
   sync();
   if(state==='checked')delete prefs.checked[id];else prefs.checked[id]=data.generatedAt;
   // Track the publication reviewed, independently of the local wall clock.
   if(!prefs.when)prefs.when={};
   if(state==='checked')delete prefs.when[id];else prefs.when[id]=new Date().toISOString();
   persist(state==='checked'?'Review reopened':'Review saved');show(id);counts();
   record.querySelector('button')?.focus({preventScroll:true})
 };
 review.append(btn);record.append(review);
 function chips(title,items){
  if(!items.length)return;
  const links=make('div',null,'chips');
  links.append(...items);record.append(make('h3',title),links)
 }
 chips('Where it appears in the journey',p.scenes.map(s=>link('island-tour.html#'+s.id,s.place)));
 chips('Related pages',[...p.related].map(key=>link('#'+key,title(key))));
 const label=make('label','Review notes · private to this browser');
 const textarea=make('textarea');textarea.rows=3;textarea.maxLength=2000;
 textarea.placeholder='What needs checking next time?';textarea.value=prefs.notes[id]||'';
 textarea.oninput=()=>{sync();prefs.notes[id]=textarea.value;persist('Review note updated')};
 label.append(textarea);record.append(label);
 const files=make('details');files.append(make('summary','Sources and change history'));
 const relevant=data.history.filter(h=>h.pages.includes(id));
 for(const h of relevant){
   files.append(make('p',date(h.at)+' · '+(h.message||'Updated sources')+' · '+h.files.filter(file=>entry?.files.includes(file)).join(', ')))
 }
 files.append(make('code',entry?.files.join(' · ')||'Awaiting first snapshot'));
 record.append(files);
 list();
 if(jump){
   const active=$('pages').querySelector('[aria-current]');
   if(active)active.scrollIntoView({block:'nearest'});
   record.scrollIntoView({block:'start'});record.focus({preventScroll:true})
 }
}
function start(result){
 data=result;
 $('limit').max=rows.length;$('limit').value=prefs.limit;
 $('apply').onclick=()=>{
  if(!$('limit').reportValidity())return;
  sync();prefs.limit=$('limit').valueAsNumber;persist('System threshold set to '+prefs.limit);counts()
 };
 $('limit').required=true;
 $('query').oninput=$('filter').onchange=list;
 addEventListener('hashchange',()=>show(location.hash.slice(1),true));
 counts();show(location.hash.slice(1),Boolean(location.hash));
 const row=$('pages').querySelector('[aria-current]');
 if(row)$('pages').scrollTop=row.offsetTop-$('pages').offsetTop-$('pages').clientHeight/2
}
historyData().then(start).catch(()=>{$('coverage').textContent='The register could not load. Refresh or try the update log.'});
