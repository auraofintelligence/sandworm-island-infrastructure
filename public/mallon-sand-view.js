// All volumes are the in-place equivalents from the illustrated first drive.
// This camera watches the same launch clock, so seeking backwards rewinds stock.
export function sandView({launch,focus,embedded}){
 const byId=id=>document.getElementById(id);
 const watch=byId('watchSand'),panel=byId('sandStock'),roll=byId('roll');
 const side=byId('sideLaunch');
 let following=false;
 if(embedded)document.body.append(panel);
 const show=active=>{
   following=active;
   watch.setAttribute('aria-pressed',String(active));
   watch.textContent=active?'Follow cutter':'Follow sand';
   panel.hidden=!active;
   if(embedded)panel.style.setProperty('display',active?'grid':'none','important')
 };
 function start(autostart=false){
   const play=launch.playing;
   launch.setSection(false);
   show(true);
   if(autostart)launch.cue(.66);
   focus('launch');
   if(play||autostart&&!matchMedia('(prefers-reduced-motion: reduce)').matches)roll.click()
 }
 watch.onclick=()=>{
   if(!following)return start();
   const play=launch.playing;
   show(false);focus('launch');
   if(play)roll.click()
 };
 function section(autostart=false){
   const resume=launch.playing,enter=!launch.section;
   show(false);
   if(autostart){launch.cue(.5);focus('launch')}
   launch.setSection(enter);
   focus('launch');
   if(resume||autostart&&!matchMedia('(prefers-reduced-motion: reduce)').matches)roll.click()
 }
 side.onclick=()=>section();
 // Let the existing wide-view control return to the regular launch camera.
 byId('overview').addEventListener('click',()=>{show(false);if(launch.section)launch.setSection(false)},true);
 roll.addEventListener('click',()=>{
   if(following&&launch.progress===1)launch.cue(.66)
 },true);
 function update(){
   watch.disabled=side.disabled=roll.disabled;
   side.setAttribute('aria-pressed',String(!!launch.section));
   side.textContent=launch.section?'Yard view':'Side cutaway';
   if(!following)return;
   const stock=launch.spoil;
   if(!stock||roll.disabled){
     panel.hidden=true;
     if(embedded)panel.style.setProperty('display','none','important');
     return
   }
   panel.hidden=false;
   if(embedded)panel.style.setProperty('display','grid','important');
   const {hopper,capacity,cut,inTransit,removed,phase}=stock;
   const value=n=>n.toLocaleString('en-AU',{maximumFractionDigits:1});
   byId('sandPhase').textContent=phase;
   byId('sandFill').textContent=`${value(hopper)} / ${value(capacity)} m³`;
   const gauge=byId('sandGauge');
   gauge.max=capacity||1;gauge.value=hopper;
   if(!embedded)byId('sandLedger').textContent=`Cut ${value(cut)} · In transit ${value(inTransit)} · Out ${value(removed)} m³`
 }
 // Live footer hints follow the active lens. Switching lenses never
 // scrubs the working launch. Only an explicit deep link cues a chapter.
 function hint(){
   if(roll.disabled)return 'Launch on hold · Check the space around the pad.';
   const stock=launch.spoil;
   if(launch.section)return stock?.cut
     ?'Side cutaway · The lining follows the shield. Choose Follow sand to see the surface hopper.'
     :'Side cutaway · Watch the cutter reach the ground before the entry opens.';
   if(!following)return 'Assembly and dive share one axis. Select Side cutaway or Follow sand.';
   if(stock?.phase==='Check EV headroom')return 'Follow sand · The transfer belt needs more clearance over the EV.';
   if(!stock?.cut)return 'Follow sand · The belts wait for the cutter to reach the ground.';
   if(!stock.hopper&&!stock.removed)return 'Follow sand · The first sand is travelling from the cutter to the hopper.';
   return stock.open
     ?'Follow sand · The gate is open. The screw carries sand out beneath the hopper.'
     :'Follow sand · The belt feeds the hopper. Select Follow cutter to return to the machine.'
 }
 function camera(){
   if(!following)return launch.camera();
   const {x,z,turn}=launch.pad,c=Math.cos(turn),s=Math.sin(turn);
   // Local X follows the shed. The hopper sits beside the EV lane at +Z.
   return [x-11*c+1.65*s,2.7,z+11*s+1.65*c,turn-.44,.55,embedded?14:15]
 }
 return {start,section,update,camera,hint,get active(){return following},leave(){show(false);if(launch.section)launch.setSection(false)}}
}
