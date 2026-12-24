import {lesson,network} from './island-dispatch.js';
const $=id=>document.getElementById(id);
const set=(id,v)=>$(id).textContent=v;
const fmt=v=>v.toLocaleString('en-AU');
export function attachLesson({routes,show,zoom,fit,refresh}){
 const box=$('flowLesson'),menu=$('campSite');
 let graph,trial,population=30000,timer,shape='',playing=false;
 function updateAccess(){
   const c=graph.access[+menu.value||0],best=c.best;
   const e=$('evidence');e.replaceChildren();
   if(!best){e.textContent='Add stations to compare beach access.';return}
   e.append(best.p.name+' · '+Math.round(best.max)+' m to the furthest reference. ',document.createElement('br'));
   for(const r of c.refs){
     const a=document.createElement('a');a.textContent=r.label+' ↗';a.href=r.url;
     if(r.url.startsWith('https')){a.target='_blank';a.rel='noopener'}
     e.append(a)
   }
 }
 function paint(){
   const s=trial.sim,info=s.status(),mins=Math.floor(s.t/60);
   const stage=mins<60?'Ferry arrivals':mins<120?'Two-way peak':mins<180?'Island returns':trial.finished()?'Complete':'Clearing queues';
   const time=Math.floor(mins/60)+'h '+String(mins%60).padStart(2,'0')+'m';
   set('phaseName',time+' · '+stage);
   const b=info.worst;
   const rows=[['Trips requested',s.arrivals],['Waiting to board',info.waiting],['On board',info.aboard],['Arrived',s.delivered],
     ['Rubbish returned',fmt(s.removed)+' / '+fmt(s.waste)+' kg']];
   $('flowStats').replaceChildren(...rows.map(([label,n])=>{
     const d=document.createElement('div'),v=document.createElement('b');v.textContent=fmt(n);d.append(label,v);return d
   }));
   const state=b?.drain?'Clearing to reverse':b&&(info.queue>=4||b.moving.length>=2)?'Grouped departures':'On demand';
   set('trafficMessage',b?state+' · '+info.queue+' pods queued between '+b.a.name+' and '+b.b.name+'.':
     trial.finished()?'All trips and collections completed.':'On demand · No pods queued for a section.');
   set('flowBadge',time+' · '+state+' · '+fmt(info.waiting)+' waiting');
   set('flowPlay',playing?'Pause':trial.finished()?'Replay':'Play');
   $('skipFlow').disabled=trial.finished()||!graph.targets.length;
   $('flowPlay').disabled=!graph.targets.length;
   refresh()
 }
 function pause(){clearInterval(timer);playing=false}
 function advance(seconds){
   for(let t=0;t<seconds&&!trial.finished();t+=5)trial.advance(5);
   if(trial.finished())pause();
   paint()
 }
 function reset(){
   pause();trial=lesson(graph,population);
   $('normalDay').setAttribute('aria-pressed',population===2200);
   $('peakDay').setAttribute('aria-pressed',population===30000);
   paint()
 }
 function rebuild(){
   if(!box.open)return;
   const next=JSON.stringify(routes().map(l=>[l.loop,l.points.map(p=>[p.x,p.z,p.d,p.name])]));
   if(next===shape)return;
   shape=next;graph=network(routes());
   const count=graph.access.filter(c=>c.best?.max<=400).length;
   set('networkNote',graph.stops.length+' trial stops · '+graph.markers+' line markers. Hub at '+(graph.origin?.name||'—')+'.'+(graph.unreachable.length?' '+graph.unreachable.length+' disconnected stops excluded.':''));
   set('accessNote',count+' of '+graph.access.length+' beach groups within 400 m of a stop. Gold rings mark the access references.');
   const old=menu.value;
   menu.replaceChildren(...graph.access.map((c,i)=>new Option(c.name,String(i))));
   menu.value=old||String(Math.max(0,graph.access.findIndex(c=>c.beach==='Main')));
   updateAccess();reset()
 }
 function open(){
   box.open=true;rebuild();show();box.scrollIntoView({block:'start'})
 }
 function play(){
   if(trial.finished())reset();
   playing=true;timer=setInterval(()=>{if(!document.hidden)advance(15)},250);paint()
 }
 box.ontoggle=()=>{
   $('flowBadge').hidden=!box.open;
   if(box.open){rebuild();if(graph)paint()}
   else{pause();refresh()}
 };
 $('showFlow').onclick=$('flowBadge').onclick=open;
 $('flowPlay').onclick=()=>{if(playing){pause();paint()}else play()};
 $('resetFlow').onclick=reset;
 $('skipFlow').onclick=()=>advance(900);
 $('normalDay').onclick=()=>{population=2200;reset();play()};
 $('peakDay').onclick=()=>{population=30000;reset();play()};
 menu.onchange=()=>{updateAccess();refresh()};
 $('seeCamp').onclick=()=>zoom(graph.access[+menu.value]);
 $('seeIsland').onclick=fit;
 function draw(ctx,cam,dot){
   if(!box.open||!trial)return;
   for(const c of graph.access)for(const r of c.refs){
     const [x,y]=cam.screen(r.x,r.z);
     const chosen=c===graph.access[+menu.value];
     dot(ctx,x,y,chosen?12:5,'#ffbf3226','#ffcd63',chosen?3:1.5)
   }
   const s=trial.sim;
   for(const b of s.blocks.values())for(const v of b.moving){
     const f=Math.min(1,(s.t-v.start)/(v.end-v.start));
     const p=b.line.sample((b.at+b.length*(v.dir?1-f:f))%b.line.length);
     dot(ctx,...cam.screen(p.x,p.z,p.d),v.waste?5:3.8,v.waste?'#ffc64f':'#fff','#042531',1.5)
   }
 }
 function close(){
   pause();box.open=false;$('flowBadge').hidden=true
 }
 // For the map key.
 const key=()=>box.open&&trial?[{kind:'dot',colour:'#ffffff',text:'Pod with people'},{kind:'dot',colour:'#ffc64f',text:'Pod with rubbish'}]:[];
 return {open,close,draw,rebuild,key}
}
