import {flow,defaultDig,trialLining} from './tunnel-concept.js';
import {profile} from './station-profile.js';
import {stackPitch} from './mallon-stacks.js';
import {handlingDistance,loadingMinutes,batchCount,saddlePitch,entry} from './mallon-loading.js';
import {spine} from './mallon-layout.js';

// Ring length along the tunnel. Prufrock now pushes five feet and then builds a
// ring. Six 3,750 lb pieces, as published in August 2026, weigh about 10.2 t.
// That matches this wall at 5 ft. The earlier Bastrop display showed 3 ft.
// https://a16z.com/the-boring-company-the-future-underground/
export const ringLength=1.524,earlierRing=.9144;
// Two distinct comparisons from the supplied tour, 7:06 and 8:36.
// The section and the displayed piece differ by an inch of radial thickness.
// Hold the 12 ft clear diameter constant, never infer the cutter OD from the lining.
export const comparison=(wallInches=9)=>({
 inner:3.6576,outer:3.6576+2*.0254*wallInches,width:ringLength,pieces:6
});
// Shared pilot assumptions for the 3D yard and the loop supply study.
export function linerOrder(base,width){
 const d={...defaultDig,...trialLining,hours:24,workDays:7,machines:1,pick:2,spacing:0,
   bays:1,...base,...comparison(),...([earlierRing,ringLength,2].includes(width)?{width}:{}),
   linerTrial:true,finishMin:10,reserve:6,enableAt:0,source:'Illustrative liner trial · uncalibrated'};
 if(d.diameter<d.outer)return null;
 for(const [key,value] of Object.entries({water:25,inSpeed:1,outSpeed:1.5,wetRate:60,sandDose:1,bulk:1.5}))d[key]??=value;
 d.bays=Math.min(d.regionalTrial?24:22,Math.max(1,design({...d,reserve:1}).bays));
 d.reserve=Math.min(d.reserve,d.bays*3);
 return d
}
export function pattern(d){
 // Approximate two opposing narrower pieces from the elevation at 9:39.
 const split=d.linerTrial&&d.pieces===6;
 const span=split?[45,67.5,67.5,45,67.5,67.5]:Array(d.pieces).fill(360/d.pieces);
 let start=-span[0]/2;
 return span.map(degrees=>{
   const angle=(start+degrees/2)*Math.PI/180;
   start+=degrees;
   return {degrees,angle,half:degrees*Math.PI/360,type:split&&degrees===45?'A':'B'}
 })
}
export function stockPoint(bay,slot){
 return [27+10*Math.floor(bay/2)+(slot-1)*2.7,bay%2?2.53:-2.53]
}
export const clear=profile.diameter;
// One twin-strand return belt per drive. Four moving sheaves store eight
// straight lengths of belt. Pulley wraps stay constant and cancel in the difference.
export function cassette(advance,travel=6){
 const capacity=8*travel,paid=2*advance,changes=Math.max(0,Math.ceil(paid/capacity)-1);
 const lift=(paid-changes*capacity)/8;
 return {capacity,paid,lift,changes,left:Math.max(0,(travel-lift)*4)}
}
export const binVolume=4.77*7.8*1.8;
export function streams(d,p){
 const solids=p.dry*p.bound.target/d.hours,accepted=solids*d.yield/100;
 const required=d.sandDose==null?null:p.volume*d.sandDose*p.bound.target/p.width/d.hours;
 return {solids,accepted,required,residue:solids-accepted,
   surplus:required==null?null:Math.max(0,accepted-required)}
}
export function design(d){
 const od=d.outer,inner=d.inner;
 if(!(inner>0&&od>inner&&od<=d.diameter))throw Error('Require clear diameter < lining OD ≤ cut diameter.');
 if(!(d.metres>0&&d.width>0&&d.width<=2))throw Error('Check order length and mould width.');
 const rings=Math.ceil(d.metres/d.width),width=d.metres/rings;
 const volume=Math.PI*(od**2-inner**2)*width/4;
 const pieces=d.pieces,parts=pattern(d),half=Math.max(...parts.map(o=>o.half));
 const chord=od*Math.sin(half);
 const setMass=d.curedDensity>0?d.curedDensity*volume:null;
 const peakLift=setMass==null?null:setMass*half/Math.PI;
 const slots=d.linerTrial?3*d.bays:0;
 const reserve=d.linerTrial?Math.min(d.reserve,rings):0;
 if(d.linerTrial&&(!(d.finishMin>0)||!Number.isInteger(d.reserve)||d.reserve<1||reserve>slots))
    throw Error('Choose 1–'+slots+' start sets and a positive finishing time.');
 if(chord>2.43)throw Error('Sector exceeds the 2.43 m cradle. Increase the sector count.');
 const thickness=(od-inner)/2,sag=inner/2*(1-Math.cos(half));
 if(sag+thickness+stackPitch({parts,chord,thickness})*(Math.min(3,pieces)-1)>2.48)throw Error('This stack cannot clear the dispatch frame.');
 // Three mould columns share a 9.6 m usable run. Longer rings reduce
 // whole rows even when the area allowance alone would fit more moulds.
 const mouldPitch=Math.max(1.2,width+.10);
 const rows=Math.floor(9.6/mouldPitch+1e-9);
 const beds=Math.floor(Math.min(3*rows,Math.floor(d.cureArea/(2.7*mouldPitch)+1e-9))/pieces);
 const pour=d.batchRate?60*volume/d.batchRate:Infinity,load=pieces*d.pick;
 const cure=d.cureHours*60,day=d.hours*60;
 const bound=flow({...d,method:0});
 const demand=bound.target/width/day;
 const needs=[
   ['Mixing',demand*pour],['Mould occupancy',demand*(pour+cure+load)/beds],
   ['Gantry',demand*load]
 ];
 if(d.linerTrial)needs.push(['Gasket and inspection',demand*d.finishMin]);
 const bays=Math.ceil(needs[1][1]);
 const area=spine(d.bays).area;
 const stop=!beds?'Insufficient mould space':!d.batchRate?'No mix output':'';
 const dry=Math.PI*d.diameter**2/4*d.density;
 const wet=d.water==null?null:dry*(1+d.water/100);
 const wetNeed=wet==null?null:wet*bound.target/d.hours;
 const feedPitch=Math.max(chord,d.spacing,batchCount(d)*saddlePitch({width}));
 const inletNeed=feedPitch*demand/60;
 const hold=wet==null||d.inSpeed==null||d.outSpeed==null||d.wetRate==null||d.lead==null?
   'Enter belt and moisture data':!d.inSpeed||!d.outSpeed||!d.wetRate?'Belt stopped':
   !bound.pace?'Check Studio capacities':'';
 const ceiling=hold?0:Math.min(d.linerTrial?day*width/d.finishMin:Infinity,day*width/pour,day*width/load,bound.pace,d.wetRate*d.hours/wet,d.inSpeed*3600*d.hours*width/feedPitch);
 return {mouldPitch,rows,rings,setMass,peakLift,parts,chord,slots,reserve,pieces,width,volume,thickness,sag,beds,pour,load,cure,day,bays,area,stop,needs,
   dry,wet,wetNeed,feedPitch,inletNeed,hold,ceiling,
   step:ceiling?day*width*d.machines/ceiling:Infinity,bound}
}

// Wall minutes drive curing. The other resources work scheduled minutes only.
// A fractional workday is the last, shorter shift of the week.
const week=7*1440;
export function work(t,d){
 const per=d.hours*60,days=t%week/1440;
 return Math.floor(t/week)*per*d.workDays+per*Math.min(d.workDays,Math.floor(days)+Math.min(1,(t%1440)/per))
}
export function after(t,minutes,d){
 if(!minutes)return t;
 const per=d.hours*60,w=work(t,d)+minutes;
 const weeks=Math.ceil(w/(per*d.workDays))-1,remaining=w-weeks*per*d.workDays;
 const days=Math.ceil(remaining/per)-1;
 return weeks*week+days*1440+remaining-days*per
}
function openAt(t,d){
 const day=Math.floor(t/1440)%7;
 if(t%1440<d.hours*60*Math.min(1,d.workDays-day))return t;
 return day+1<d.workDays?(Math.floor(t/1440)+1)*1440:(Math.floor(t/week)+1)*week
}
export function progress(job,t,d){
 const clock=job.stage==='cure'?v=>v:v=>work(v,d);
 return Math.min(1,Math.max(0,(clock(t)-clock(job.start))/(clock(job.end)-clock(job.start)||1)))
}
export function createRun(d){
 const plan=design(d);
 const sim={d:{...d},plan,t:0,started:0,done:0,reuse:0,imported:0,deliveredKm:0,returnedKm:0,active:[],pendingSpoil:[],merge:0,shipped:0,history:[],next:Infinity};
 settle(sim);return sim
}
function settle(s){
 const {d,t,plan:p,active}=s;
 const enter=(j,stage,duration)=>{
   j.stage=stage;j.start=t;j.end=duration==null?Infinity:stage==='cure'?t+duration:after(t,duration,d);
   j[stage]=t
 };
 // Complete each transition before assigning newly freed resources.
 for(const j of [...active]){
   if(j.end>t)continue;
   switch(j.stage){
     case 'mix':enter(j,'cure',p.cure);break;
     case 'cure':enter(j,'ready');break;
     case 'load':
       if(d.linerTrial)enter(j,'waiting');
       else if(p.hold)enter(j,'staged');
       else enter(j,'feed',loadingMinutes(p,stockPoint(j.bay,1)[0],d.inSpeed));
       break;
     case 'seal':enter(j,'stock');break;
     case 'feed':enter(j,'staged');break;
     case 'out':s.deliveredKm+=(j.distance+(d.linerTrial?handlingDistance(p):0))/1000;enter(j,'queue');break;
     case 'install':
       active.splice(active.indexOf(j),1);j.finish=t;s.done++;s.history.push(j);break
   }
 }
 for(const j of s.pendingSpoil)if(j.arrival<=t)s.returnedKm+=(j.returnDistance??j.distance)/1000;
 s.pendingSpoil=s.pendingSpoil.filter(r=>r.arrival>t);
 const open=openAt(t,d);
 if(!p.stop&&open===t){
   const queue=active.filter(j=>j.stage==='queue').sort((a,b)=>a.queue-b.queue||a.id-b.id);
   for(let drive=1;drive<=d.machines&&queue.length;drive++){
     if(active.some(j=>j.stage==='install'&&j.drive===drive))continue;
     const j=queue.shift();j.drive=drive;enter(j,'install',p.step);
     const delay=(j.returnDistance??j.distance)/(60*d.outSpeed);
     j.first=after(t,delay,d);j.arrival=after(t,delay+p.step,d);
     s.pendingSpoil.push(j)
   }
   // Shared merge. Reserve one buffered set per drive beyond the current installation.
   if(d.linerTrial){
     // A loaded set owns its roller berth until the transfer onto the trunk finishes.
     const waiting=active.filter(j=>j.stage==='waiting').sort((a,b)=>a.waiting-b.waiting);
     if(waiting.length&&!active.some(j=>j.stage==='seal'))enter(waiting[0],'seal',d.finishMin);
     const stock=active.filter(j=>j.stage==='stock').sort((a,b)=>a.stock-b.stock);
     if((s.shipped||stock.length>=p.reserve)&&stock.length&&!p.hold&&t>=(d.enableAt||0)&&
        t>=(s.freeDeck??0)&&!active.some(j=>['feed','staged'].includes(j.stage))&&
        active.filter(j=>['queue','out'].includes(j.stage)).length<d.machines){
       const j=stock[0];
       enter(j,'feed',loadingMinutes(p,stockPoint(j.buffer,j.slot)[0],d.inSpeed))
     }
   }
   const staged=active.filter(j=>j.stage==='staged').sort((a,b)=>a.staged-b.staged||a.id-b.id);
   if(t>=(d.enableAt||0)&&!p.hold&&staged.length&&t>=s.merge&&active.filter(j=>['out','queue'].includes(j.stage)).length<d.machines){
     const j=staged[0],advance=Math.floor(s.shipped++/d.machines)*p.width;
     const shift=d.linerTrial?(j.slot-1)*2.7:0;
     j.distance=(d.paths?.[j.buffer??j.bay]??d.lead)+advance+shift;
     
     j.returnDistance=(d.returnLead??d.lead)+advance;
     s.firstDispatch??=t;
     s.merge=after(t,p.feedPitch/(60*d.inSpeed),d);
     // Keep the lane exclusive until the rear saddle is inside the portal.
     const clearAt=stockPoint(j.buffer??j.bay,j.slot??1)[0]-entry;
     s.freeDeck=after(t,Math.min(j.distance,clearAt)/(60*d.inSpeed),d);
     enter(j,'out',j.distance/(60*d.inSpeed))
   }
   // One travelling bridge, one feed point. Keep the next cradle clear.
   // A trial can load other berths while one trolley is being dispatched.
   if(d.linerTrial&&!active.some(j=>j.stage==='load')){
     const occupied=new Set(active.filter(j=>['waiting','seal','stock','feed'].includes(j.stage)).map(j=>3*j.buffer+j.slot));
     for(const j of active.filter(j=>j.stage==='ready')){
       const [x,z]=spine(d.bays).beds[j.bay];
       const options=[];
       for(let bay=0;bay<d.bays;bay++)for(const slot of [1,0,2]){
         if(occupied.has(3*bay+slot))continue;
         const [u,v]=stockPoint(bay,slot);
         options.push({bay,slot,cost:Math.hypot(x-u,z-v)})
       }
       if(!options.length)break;
       const {bay,slot}=options.sort((a,b)=>a.cost-b.cost)[0];
       j.buffer=bay;j.slot=slot;j.from=s.bridgeBay??0;j.fromSlot=s.bridgeSlot??1;
       s.bridgeBay=bay;s.bridgeSlot=slot;enter(j,'load',p.load);break
     }
   }else if(!d.linerTrial&&t>=(s.freeDeck??0)&&!active.some(j=>['load','feed','staged'].includes(j.stage))){
     const ready=active.find(j=>j.stage==='ready');
     if(ready){ready.from=s.bridgeBay??0;s.bridgeBay=ready.bay;enter(ready,'load',p.load)}
   }
   // The nearest free mould gets the next pour from the shared mixer.
   if(s.started<p.rings&&!active.some(j=>j.stage==='mix')){
     const occupied=new Set(active.filter(j=>['mix','cure','ready','load'].includes(j.stage)).map(j=>j.bay*p.beds+j.bed));
     let slot=0;while(occupied.has(slot))slot++;
     if(slot<p.beds*d.bays){
       const bay=Math.floor(slot/p.beds),bed=slot%p.beds;
       const required=(d.sandDose??0)*p.volume;
       const eligible=receivedDry(s)*d.yield/100;
       // Reserve the whole recipe at the start. Future spoil cannot feed an earlier pour.
       const reused=Math.min(required,Math.max(0,eligible-s.reuse));
       const j={id:++s.started,bed,bay,reused,imported:required-reused};
       s.reuse+=reused;s.imported+=j.imported;
       enter(j,'mix',p.pour);active.push(j)
     }
   }
 }
 s.next=Math.min(s.freeDeck>t?s.freeDeck:Infinity,d.enableAt>t?d.enableAt:Infinity,...active.map(j=>j.end),...s.pendingSpoil.map(r=>r.arrival),s.merge>t&&s.shipped<p.rings?s.merge:Infinity);
 if(open>t&&!p.stop&&(Number.isFinite(s.next)||!p.hold||active.some(j=>j.stage==='waiting')||
   active.some(j=>j.stage==='ready'&&(d.linerTrial?active.filter(k=>['seal','stock','waiting'].includes(k.stage)).length<p.slots:!active.some(k=>k.stage==='staged')))))s.next=Math.min(open,s.next);
 if(s.done===p.rings&&!s.pendingSpoil.length)s.next=Infinity
}
export function advance(s,until){
 if(until<s.t)return;
 while(s.next<=until&&Number.isFinite(s.next)){
   if(s.next<=s.t)throw Error('Non-advancing production event');
   s.t=s.next;settle(s)
 }
 if(Number.isFinite(s.next)&&Number.isFinite(until))s.t=until;
 return s
}
function receivedDry(s){
 const arriving=s.pendingSpoil.reduce((v,j)=>v+progress({start:j.first,end:j.arrival},s.t,s.d)-(j.finish!=null?1:0),0);
 return (s.done+arriving)*s.plan.width*s.plan.dry
}
// Segment counts move between accounts. The same IDs are retained at the face.
export function ledger(s){
 const {d,plan:p,t}=s,k=p.pieces;
 const a={mix:0,cure:0,ready:0,finishing:0,stock:0,loaded:0,road:0,face:0,installed:s.done*k,volume:s.done*p.volume};
 for(const j of s.active){
   const f=progress(j,t,d);
   a.volume+=p.volume*(j.stage==='mix'?f:1);
   switch(j.stage){
     case 'mix':a.mix+=k;break;
     case 'cure':a.cure+=k;break;
     case 'ready':a.ready+=k;break;
     case 'load':a.loaded+=Math.floor(k*f);a.ready+=k-Math.floor(k*f);break;
     case 'waiting':case 'seal':a.finishing+=k;break;
     case 'stock':a.stock+=k;break;
     case 'feed':case 'staged':a.loaded+=k;break;
     case 'out':a.road+=k;break;
     case 'queue':a.face+=k;break;
     case 'install':a.face+=k-Math.floor(k*f);a.installed+=Math.floor(k*f);break
   }
 }
 const produced=j=>j.finish!=null?1:progress(j,t,d);
 a.excavated=p.width*(s.done+s.active.filter(j=>j.stage==='install').reduce((v,j)=>v+produced(j),0));
 a.wet=p.wet==null?null:a.excavated*p.wet;
 const transit=s.pendingSpoil.reduce((v,j)=>v+produced(j)-progress({start:j.first,end:j.arrival},t,d),0);
 a.inTransit=p.wet==null?null:Math.max(0,transit*p.width*p.wet);
 a.received=p.wet==null?null:Math.max(0,a.wet-a.inTransit);
 // Surface and underground travel are counted at delivery. Work in transit is shown separately.
 a.setKm=s.deliveredKm;
 a.tonneKm=p.wet==null?null:p.wet*p.width*(s.returnedKm+s.pendingSpoil.reduce((sum,j)=>sum+(j.returnDistance??j.distance)/1000*progress({start:j.first,end:j.arrival},t,d),0));
 const hours=s.firstDispatch==null?0:(work(t,d)-work(s.firstDispatch,d))/60;
 a.energy=d.inPower==null||d.outPower==null||d.basePower==null||a.tonneKm==null?null:
   a.setKm*d.inPower+a.tonneKm*d.outPower+hours*d.basePower;
 a.cost=a.energy==null||d.tariff==null?null:a.energy*d.tariff;
 a.dryReceived=receivedDry(s);
 a.waterOut=a.received==null?null:a.received-a.dryReceived;
 a.recovered=a.dryReceived*d.yield/100;
 a.reject=a.dryReceived-a.recovered;
 a.surplus=a.recovered-s.reuse;
 a.bin=d.bulk?binVolume*d.bulk:null;
 a.overflow=a.bin==null?null:Math.max(0,a.surplus-a.bin)+Math.max(0,a.reject-a.bin);
 a.pending=(p.rings-s.started)*k;
 a.check=a.pending+a.mix+a.cure+a.ready+a.finishing+a.stock+a.loaded+a.road+a.face+a.installed===p.rings*k;
 return a
}
