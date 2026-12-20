import {haulBalance,northHaul,workingVolume,radius} from './mallon-haul.js?v=lot2';
import {hopperCapacity} from './mallon-spoil.js?v=2';

const $=id=>document.getElementById(id);
const fmt=(n,digits=1)=>n==null?'—':n.toLocaleString('en-AU',{maximumFractionDigits:digits});
const story={
 wash:['Wash & sort','Screen out oversize, wash the grains and split sand from fines. The clarifier returns water. A sample spiral collects a fraction for laboratory testing.'],
 store:['Working stock','A bucket elevator feeds two silos. Each holds an 8 m working column, 6 m across. Their cones feed the transfer bridge on demand.'],
 truck:['Load the tipper','The gate opens over a stationary tray. Screened sand can go to a local project once the batch meets its specification.'],
 circuit:['Mallon Street access','Enter at the west gate, turn on a '+radius+' m centre radius and leave by the east gate. Check driveways, sight lines and the actual truck’s swept path on site.'],
 feed:['From the launch','The screw feeds a sump beside the shed. Gold traces a proposed buried wet line to the screen. Blue traces water back. Pipe depths, crossings and pump duty need design.']
};
export function haulPanel(focus,invalidate){
 const panel=$('haulPanel'),slider=$('haulSeek'),play=$('haulPlay');
 const modes=[...panel.querySelectorAll('[data-haul]')];
 let yard,sim,road=northHaul({}),mode='wash',seconds=road.loadingTime,playing=false,active=false;
 const annotate=()=>{
   slider.value=seconds;
   play.textContent=playing?'Pause':'Play';
   invalidate()
 };
 slider.max=road.haulDuration;
 slider.oninput=()=>{playing=false;seconds=slider.valueAsNumber;annotate()};
 play.onclick=()=>{playing=!playing;annotate()};
 for(const button of modes)button.onclick=()=>{
   mode=button.dataset.haul;
   if(mode==='truck')seconds=road.loadingTime;
   if(mode==='circuit')seconds=18;
   annotate();focus('wash')
 };
 function rates(){
   if(!sim)return;
   const {d,plan:p}=sim;
   const inputs={};
   for(const field of panel.querySelectorAll('input[type=number]')){
     if(!field.checkValidity()){
       $('haulRates').textContent='Enter a wash rate and positive payload and dispatch interval.';return
     }
     inputs[field.name]=field.valueAsNumber
   }
   const a=haulBalance(d,p,inputs);
   const warning=a.washGap==null?'Enter moisture in Production.':a.washGap>0?
     'Wash shortfall '+fmt(a.washGap)+' wet tonnes per hour. Reduce the feed or add plant capacity.':'Wash rate covers this target.';
   const haul=a.hoursToFill==null?'Set a mix and loose density in Production.':a.backlog?
     'At target, '+fmt(a.backlog)+' tonnes per hour accumulates. Empty silos fill in '+fmt(a.hoursToFill)+' working hours.':
     'Average dispatch covers this target. Check the time between loads.';
   $('haulRates').textContent=[
     fmt(p.bound.target)+' m/day · '+fmt(d.hours)+' h/day · '+fmt(a.wetFeed)+' wet tonnes per hour',
     warning,
     'Dry tonnes per hour at target · '+fmt(a.solids)+' in → '+fmt(a.residue)+' residue + '+fmt(a.accepted)+' recovered',
     'Rings need '+fmt(a.required)+' tonnes per hour. Up to '+fmt(a.surplus)+' tonnes per hour remains before other local uses.',
     'Dispatch · '+fmt(a.loadRate)+' dry tonnes per hour offered · '+fmt(a.loadsPerDay)+' loads/day needed on average',
     haul,
     'Loose density '+fmt(d.bulk)+' t/m³ · silos '+fmt(a.capacity,0)+' dry t. Residue needs its own outlet.'
   ].join('\n');
   $('haulGross').textContent=fmt(a.gross,0)+' dry t';
   $('haulBasis').textContent=fmt(d.metres,0)+' m × π × ('+fmt(d.diameter,2)+' m ÷ 2)² × '+fmt(d.density,2)+' t/m³';
   $('haulHopper').textContent=fmt(hopperCapacity)+' m³';
   $('haulSilos').textContent=fmt(workingVolume,0)+' m³';
   $('haulMinutes').textContent=fmt(a.surgeMinutes)+' min at target in-place flow. Loose sand can occupy more space.'
 }
 panel.oninput=event=>{if(event.target.type==='number')rates()};
 function show(visible){
   panel.hidden=!visible;
   document.body.classList.toggle('hauling',visible);
   if(visible&&!active)playing=!matchMedia('(prefers-reduced-motion: reduce)').matches;
   active=visible;
   if(!active)return;
   for(const button of modes)button.setAttribute('aria-pressed',String(mode===button.dataset.haul));
   $('haulTitle').textContent=story[mode][0];
   $('haulDescription').textContent=story[mode][1];
   annotate();rates();
   return yard.cameras[mode]
 }
 function tick(dt){
   if(!active||!playing)return;
   seconds=(seconds+dt)%road.haulDuration;annotate()
 }
 function draw(){
   const state=yard.update(seconds,mode);
   $('haulStatus').textContent=state.stage+(state.flow?' · '+Math.floor(state.fill*100)+'%':'')
 }
 function attach(model,run){
   if(run?.d?.washRate!=null&&run.d.washRate!==sim?.d?.washRate)panel.querySelector('[name=washRate]').value=run.d.washRate;
   yard=model;sim=run;
   if(model&&model.road!==road){
     road=model.road;
     slider.max=road.haulDuration;
     seconds=road.loadingTime
   }
 }
 return {show,tick,draw,attach,get active(){return active},get hint(){return story[mode][1]}}
}
