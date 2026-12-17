import {rooms} from './mallon-office.js?v=3';
import {officeScale} from './mallon-modules.js';
import {watch,shifts,timeLabel,advanceWatch} from './mallon-shifts.js?v=2';
import {validate,totals,scopes} from './business-register.js';

export function chapters(cfg,plan){
 const order=plan.rings.toLocaleString('en-AU');
 return [
  {title:'Start with the ferry',tab:'Site',view:'site',scope:'proof',
   why:'A better ferry terminal still leaves the trip from the landing to Mallon Street. Can a local loop close that gap?',
   ideal:'Keep the waterfront for passengers. Test a temporary works yard inland.',
   money:'Seek a planning budget for surveys and community review. Site access comes before plant orders.',
   motion:'Mark the Mallon transfer point in gold and reserve the loop approach in teal.',
   link:['Ferry budget','gumpi-costs.html']},
  {title:'Give the crew a base',tab:'Office',view:'office',scope:'proof',
   why:'Someone must take the next watch even when the last ferry has gone.',
   ideal:'Run the tunnel from the surface and give crews room to rest and change.',
   money:'Price the prefab, services and covered shifts before committing to continuous operation.',
   motion:'The air-conditioned office opens to the footprint of three 40 ft containers. Three shifts hand over at separate desks.',
   link:['Sandy Sports Club','https://sandysportsclub.com/']},
  {title:'Keep rings in supply',tab:'Moulds',view:'cure',scope:'proof',
   why:'The order calls for '+order+' rings. A late delivery leaves the cutter waiting.',
   ideal:'Cast near the starter. Measure trolley trips and waiting time.',
   money:'Compare lost digging hours with the cost of another mould bank.',
   motion:'Use '+cfg.bays+' curing '+(cfg.bays===1?'bank':'banks')+'. '+(plan.pieces===6?'Lift six segments into two stacks of three for one trip.':'Check the '+plan.pieces+'-piece loading layout.'),
   link:['Production assumptions','business.html']},
  {title:'Build on the launch rails',tab:'TBM shed',view:'shed',scope:'proof',
   why:'A separate assembly hall would mean moving a finished TBM across the yard.',
   ideal:'Bring the parts to the launch point once. Assemble under a retractable roof.',
   money:'Compare the canopy and rails with the cost of a heavy lift and a second setup.',
   motion:'Lower the cutter, join the drive and clear the hoist. The starter stays on these rails.',
   link:['Module bench','mallon-yard.html?view=modules']},
  {title:'Dive straight from the shed',tab:'Launch',view:'launch',scope:'proof',
   why:'Can the starter begin the drive without a sideways move or a second crane lift?',
   ideal:'Use the same rails for assembly and the first advance.',
   money:'Measure cost per lined metre and delays before ordering a second machine.',
   motion:'Follow the cutter down the curved bed. The first rings form behind the shield.',
   link:['Drive cameras','tbm-control.html']},
  {title:'Keep tunnel sand local',tab:'Reuse',view:'products',scope:'coast',
   why:'Excavation brings wet material back to the surface. Storage space runs out as the drive advances.',
   ideal:'Reserve suitable sand for liners first. Test the balance for erosion control and Sandy Sports Club courts.',
   money:'Compare the cost of local reuse with purchases it replaces. No sand or mineral sales.',
   motion:'Track suitable batches from underground works to local projects. Record what the next generation can maintain and repair.',
   link:['Sand ledger','mallon-yard.html?view=allocation']},
  {title:'Bring earnings home',tab:'Factory',view:'yard',scope:'general',
   why:'A proven yard could build machines for other sites and leave more capital on Straddie.',
   ideal:'Keep a share of the return available for long-term island projects.',
   money:'Seek customer deposits for repeat builds. Pay costs, claims and reserves before sharing surplus with the Straddie Sovereign Wealth Fund.',
   motion:'Reuse the jigs for the next order. Track principal repayments separately from fund earnings.',
   link:['Export model','business.html#allocation']}
 ]
}
export function scaleNote(chapter,cfg,plan,south,choice){
 const format=n=>Math.round(n).toLocaleString('en-AU');
 return [
   south?'South · 12,025 m² sketch':choice==='central'?'Lot 2 on D90450 · 45,560 m² mapped':'Earlier North sketch · 45,850 m²',
   officeScale,
   format(plan.rings*plan.pieces)+' precast segments',
   '0 m cross-yard transfer · One set of rails',
   '55 m starter · '+format(cfg.metres)+' m order',
   format(cfg.metres*Math.PI*cfg.diameter**2/4)+' m³ theoretical excavation',
   'Customer receipts → costs → island share'
 ][chapter]
}
const currency=new Intl.NumberFormat('en-AU',{style:'currency',currency:'AUD',currencyDisplay:'code',maximumFractionDigits:2});
export function registerLine(scope,records){
 const whole=scope==='general';
 const rows=validate(records).filter(r=>(whole||scope===r.scope)&&r.stage!=='closed');
 const title=whole?'All projects':scopes[scope];
 if(!rows.length)return title+' · No entries yet. Open funding tracker ↗';
 const t=totals(rows),money=n=>currency.format(n/100);
 return title+' · '+(whole?money(t.repaid)+' repaid · '+money(t.distribution)+' earnings to fund':
   money(t.receipts)+' in · '+money(t.spending)+' spent')+' ↗'
}
const $=id=>document.getElementById(id);
function button(parent,text,click,title){
 const el=document.createElement('button');el.textContent=text;el.onclick=click;
 if(title)el.title=title;
 $(parent).append(el);return el
}
const pressed=(els,i)=>els.forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)));
export function tour(params,focus,dirty){
 let chapter=Math.max(0,Math.min(6,parseInt(params.get('chapter'),10)-1||0));
 let room=Object.hasOwn(rooms,params.get('room'))?params.get('room'):'front';
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let time=room==='handover'?358:room==='change'?345:607;
 let playing=!reduce,loop=false,mode,auto=false,elapsed=0,steps=[],stops=[],lastNote='';
 let scrubbed=false;
 const playable=()=>chapter>=2&&chapter<=4;
 const fraction=()=>!elapsed&&!scrubbed&&!auto&&playable()?[.76,.64,.74][chapter-2]:elapsed/15;
 function syncReplay(){
   $('stageControls').hidden=!playable();
   if(!playable())return;
   const t=fraction();
   $('stageScrub').value=Math.round(t*1500);
   $('stageCue').textContent=['Segment lifts',t<.23?'Retract roof':t<.62?'Fit cutter':'Join drive',t<.27?'First advance':t<.56?'Start dive':'Line bore'][chapter-2]
 }
 $('stageScrub').oninput=()=>{
   scrubbed=true;auto=false;elapsed=+$('stageScrub').value/100;
   syncReplay();player();dirty()
 };
 const keys=Object.keys(rooms);
 function cueChange(lead){
   const minute=watch(time).minute;
   const index=Math.max(0,Math.min(2,Math.round((minute-360)/480)));
   time+=shifts[index].start-lead-minute
 }
 const roomKeys=keys.map(key=>button('roomList',rooms[key][0],()=>{
   room=key;
   // Selecting an activity cues its part of the same roster.
   const jump={change:15,handover:2}[key];
   if(jump)cueChange(jump);
   focus('office')
 }));
 const jumps=shifts.map(({start,name})=>button('shiftJumps',timeLabel(start),()=>{
   time+=start-15-watch(time).minute;
   playing=!reduce;dirty()
 },name+' change · 15 min before transfer'));
 $('shiftTime').oninput=()=>{time+=+$('shiftTime').value-watch(time).minute;playing=false;dirty()};
 $('shiftPlay').onclick=()=>{playing=!playing;dirty()};
 $('shiftRepeat').onclick=()=>{
   loop=!loop;$('shiftRepeat').setAttribute('aria-pressed',String(loop));
   if(loop&&!watch(time).change&&!watch(time).relief)cueChange(15);
   dirty()
 };
 function step(i,play=false){
   auto=play;chapter=i;elapsed=0;scrubbed=false;focus('growth')
 }
 $('previousStop').onclick=()=>step(chapter-1);
 $('nextStop').onclick=()=>step((chapter+1)%steps.length);
 function player(){
   $('autoTour').textContent=auto?'Pause':chapter===steps.length-1?'Replay':elapsed?'Resume':'Play journey';
   $('tourProgress').hidden=!auto;
   $('tourProgress').value=elapsed
 }
 $('autoTour').onclick=()=>{
   if(chapter===steps.length-1)return step(0,true);
   if(elapsed===15)elapsed=0;
   auto=!auto;syncReplay();player();dirty()
 };
 $('visit').onclick=()=>focus(steps[chapter].view);
 function cash(){
   if(mode!=='growth')return;
   try{$('cashLine').textContent=registerLine(steps[chapter].scope,JSON.parse(localStorage.getItem('sandworm.business.register.v1')||'[]'))}
   catch{$('cashLine').textContent='Register unavailable · Open funding tracker ↗'}
 }
 window.addEventListener('storage',cash);
 function show(key,cfg,plan,south,hasReuse,choice='original'){
   mode=key;
   const growth=key==='growth',office=key==='office';
   if(!growth)auto=false;
   document.body.classList.toggle('growth-mode',growth);document.body.classList.toggle('office-mode',office);
   $('story').hidden=!growth;$('shiftPanel').hidden=!office;
   if(office)pressed(roomKeys,keys.indexOf(room));
   if(!growth)return;
   steps=chapters(cfg,plan);
   if(south){
     steps[0].ideal='Compare the smaller South site if keeping trees at North takes priority. Verify the ground cover and access.';
     steps[0].motion='Place one launch on the local loop tangent. Leave North available for comparison.';
     steps[4].motion='The cutter dives down the same rails. The South apron can face either way.'
   }
   if(choice==='shared-north'){
     steps[0].motion='Follow the North revision through the park and ride. Check where the curved loop leaves the straight launch rails.'
   }else if(choice!=='original'){
     steps[0].motion=choice==='both'?'Place one stop on the west side of North and another near the middle of South.':south?'Test a stop just east of centre, leaving space for the casting banks.':'Test a stop in the middle of North and compare the tree cover with South.'
   }
   if(!hasReuse)Object.assign(steps[5],{view:'batch',tab:'Process',
     motion:'Separate water at the factory. This layout has no dedicated reuse pads. Compare the larger North study before pricing a transfer.',
     link:['North reuse','mallon-yard.html?view=products']});
   if(!stops.length)stops=steps.map(({title},i)=>button('chapterList',i+1,()=>step(i),title));
   const stop=steps[chapter];
   if(stop.link[1].startsWith('mallon-yard')&&stop.link[0]!=='North reuse'){
     const params=new URLSearchParams(stop.link[1].split('?')[1]);
     if(south)params.set('site','south');
     params.set('alignment',choice);
     stop.link[1]='mallon-yard.html?'+params
   }
   $('chapterNumber').textContent='Campus  /  0'+(chapter+1)+' of 0'+steps.length;
   $('chapterName').textContent=stop.title;
   $('scaleNote').textContent=scaleNote(chapter,cfg,plan,south,choice);
   $('story').scrollTop=0;
   pressed(stops,chapter);
   for(const id of ['why','ideal','money','motion'])$(id).textContent=stop[id];
   $('visit').textContent=stop.tab+' →';$('explore').href=stop.link[1];const external=stop.link[1].startsWith('https:');
   $('explore').target=external?'_blank':'_self';
   $('explore').textContent=stop.link[0]+(external?' ↗':' →');
   $('previousStop').disabled=chapter===0;
   $('nextStop').textContent=chapter===steps.length-1?'Restart':'Next →';
   syncReplay();player();
   cash()
 }
 function tick(dt){
   if(mode==='office'&&playing){time=advanceWatch(time,dt,loop);dirty()}
   if(mode==='growth'&&auto){
     elapsed+=dt;
     $('tourProgress').value=elapsed;
     if(chapter===1||playable()){syncReplay();dirty()}
     if(elapsed>=15)step(chapter+1,chapter+2<steps.length)
   }
 }
 function update(office,sim,cfg){
   const s=office.update(time,sim,cfg);
   const m=Math.floor(s.minute);
   if(lastNote!==[m,playing,s.day].join('/')){
     lastNote=[m,playing,s.day].join('/');
     $('shiftTime').value=m;$('officeClock').value='Day '+s.day+' · '+timeLabel(m);
     $('brief').textContent=s.note;
     $('watchName').textContent=shifts[s.index].name+' watch';
     $('shiftPlay').textContent=playing?'Pause':'Play';
     pressed(jumps,s.change?s.next:s.index)
   }
   return s.light
 }
 return {show,tick,update,get fraction(){return fraction()},get seconds(){return elapsed},get room(){return room},get chapter(){return chapter}}
}
