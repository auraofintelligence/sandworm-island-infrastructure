import {design,linerOrder,after,work} from './mallon-production.js?v=2';
import {gumpiLoop} from './straddie-start.js?v=12';
import {loadingMinutes,entry} from './mallon-loading.js';
import {spine} from './mallon-layout.js';

// Use the selected pilot settings, never the clock or inventory of another order.
export function yardInputs(metres,dig,saved){
 const lead=gumpiLoop().points.find(s=>s.name.startsWith('Mallon')).depth;
 const base=saved?.linerTrial?saved:linerOrder({metres,lead});
 const d={...base,metres,diameter:dig.diameter,yield:dig.yield,density:dig.density??base.density};
 // The excavation target belongs to a different comparison. Only explicit
 // plant capacities enter the loop clock. The cutter may run ahead of supply.
 for(const k of ['cutRate','lineRate','freezeRate','haulRate','sortRate'])if(dig[k]!=null)d[k]=dig[k];
 return d
}
export function pilotKey(south,alignment){
 const key=south?'mallon.south.pilot':'mallon.loop.pilot';
 return alignment&&alignment!=='original'?key+'.'+alignment:key
}
export function readPilot(store,south=false,alignment){
 const chosen=JSON.parse(store.getItem(pilotKey(south,alignment))||'null');
 if(chosen?.linerTrial)return chosen;
 const prefix=south?'mallon.south.v1.':'mallon.shared.v1.';
 const book=JSON.parse(store.getItem(prefix+(alignment&&alignment!=='original'?alignment+'.':''))||'null');
 const d=book?.pilot?.[book.chosen?.[0]]?.d;
 return d?.linerTrial?d:null
}
// Keep the selected site and camera separate from the yard's order hash.
export function yardHref(south,order,drive,alignment){
 const args=new URLSearchParams();
 if(south)args.set('site','south');
 if(alignment)args.set('alignment',alignment);
 if(drive){
   args.set('view','launch');
   args.set('drive',drive)
 }
 return 'mallon-yard.html'+(args.size?'?'+args:'')+(order?'#'+order:'')
}
function count(times,t){
 let a=0,b=times.length;
 while(a<b){
   const m=(a+b)>>1;
   if(times[m]<=t)a=m+1;else b=m
 }
 return a
}

// FIFO schedule in wall minutes. All but curing run only during yard shifts.
// A ring owns its mould until lifted, then a staging slot until dispatch.
// The two drives share the mixer, hoist, inspection, trunk and wet return.
export function supply(d,drives,install,buffer=1){
 if(![1,2].includes(drives)||!(install>0)||!Number.isInteger(buffer)||buffer<1||
    !Number.isInteger(d.bays)||d.bays<1||d.bays>22||!(d.hours>0&&d.hours<=24&&d.workDays>0&&d.workDays<=7))
   throw Error('Check the yard shifts, banks, installation time and whole rings in stock.');
 const p=design({...d,machines:drives,reserve:1});
 const {rings,width,beds,day,wet}=p;
 if(p.stop||p.hold)throw Error(p.stop||p.hold);
 if(rings>100000)throw Error('Use a shorter pilot or wider rings for this simulation.');
 const start=Math.min(buffer,rings),slots=Math.max(start,p.slots);
 const bedCount=beds*d.bays,layout=spine(d.bays);
 const mould=[],stock=[],dispatch=[],faces=Array.from({length:drives},()=>[]);
 const limits=[
   ['Mixer',day/p.pour],['Moulds & curing',day*bedCount/(p.pour+p.cure+p.load)],
   ['Hoist',day/p.load],['Seals & checks',day/d.finishMin],
   ['Trolley lane',day/(loadingMinutes(p,layout.beds[0][0],d.inSpeed)+(layout.beds[0][0]-entry)/(60*d.inSpeed))],
   ['Wet return',d.wetRate*d.hours/(wet*width)],['Ring installation',drives*day/install]
 ];
 const entered=p.bound.stages.filter(s=>['cutRate','lineRate','freezeRate','haulRate','sortRate'].includes(s.id)&&s.rate!=null);
 for(const s of entered)limits.push([s.name,s.rate/width]);
 const cycle=Math.max(install,...entered.filter(s=>s.perDrive).map(s=>day*width*drives/s.rate));
 const shared=Math.max(wet*width*60/d.wetRate,...entered.filter(s=>!s.perDrive).map(s=>day*width/s.rate));
 if(!Number.isFinite(shared+cycle)||!(d.inSpeed>0&&d.outSpeed>0&&d.wetRate>0&&d.pick>0&&d.lead!=null))
   throw Error('Check the installation, conveyor and removal capacities in the yard.');
 const feed=p.feedPitch/(60*d.inSpeed);
 let mixer=0,hoist=0,checks=0,trunk=0,returnFree=0,first=Infinity,end=0,waiting=0;
 function deliver(i){
   const face=faces[i%drives],prior=face.at(-1)||0;
   const bay=Math.floor(i%bedCount/beds);
   const x=layout.beds[bay][0],loading=loadingMinutes(p,x,d.inSpeed);
   const run=(d.paths?.[bay]??(d.lead+x))+face.length*width;
   // Hold stock at the yard until the face can take it. Allow travel
   // to overlap the preceding installation without unlimited tunnel storage.
   const travel=loading+run/(60*d.inSpeed);
   const release=after(0,Math.max(0,work(Math.max(prior,returnFree),d)-travel),d);
   const sent=Math.max(stock[i],stock[start-1],trunk,release);
   dispatch.push(sent);trunk=after(sent,loading+Math.max(feed,(x-entry)/(60*d.inSpeed)),d);
   const arrives=after(sent,travel,d);
   const at=Math.max(prior,arrives,returnFree);
   if(prior)waiting+=Math.max(0,work(arrives,d)-work(Math.max(prior,returnFree),d));
   // Reserve discharge capacity for this ring. Installation can overlap
   // removal and the next drive can work while the first installs.
   returnFree=after(at,shared,d);
   const done=Math.max(returnFree,after(at,cycle,d));
   first=Math.min(first,at);end=Math.max(end,done);face.push(done)
 }
 for(let i=0;i<rings;i++){
   mixer=after(Math.max(mixer,mould[i-bedCount]||0),p.pour,d);
   hoist=after(Math.max(mixer+p.cure,hoist,dispatch[i-slots]||0),p.load,d);
   mould.push(hoist);
   checks=after(Math.max(hoist,checks),d.finishMin,d);
   stock.push(checks);
   if(i===start-1){for(let j=0;j<start;j++)deliver(j)}
   else if(i>=start)deliver(i)
 }
 if(!Number.isFinite(end)||end<=0)throw Error('The yard cannot finish this order with those inputs.');
 const at=days=>{
   const time=days*1440,counts=faces.map(f=>count(f,time));
   const installed=counts.reduce((a,b)=>a+b,0),ready=count(stock,time);
   return {ready,installed,stored:ready-count(dispatch,time),counts,metres:installed===rings?d.metres:installed*width}
 };
 return {p,order:{...d,machines:drives},limits,faces,at,start,extra:slots-p.slots,first,end,waiting,days:Math.ceil(end/1440),
   average:d.metres*1440/end,workRate:d.metres*day/work(end,d)}
}

// A single circumference measured both ways from Mallon. The two faces
// can meet inside a block. That block becomes connected only at closure.
export function cutLoop(plan,run,reverse=false){
 const steps=plan.steps.filter(s=>s.start<plan.trialLength),length=plan.trialLength;
 const w=run.p.width,dual=run.faces.length===2;
 const directed=steps.map(s=>{
   const start=s.start,end=s.end;
   const forward=!reverse&&(!dual||end<=run.faces[0].length*w+1e-6);
   const meet=dual&&!forward&&start<run.faces[0].length*w-1e-6;
   const face=run.faces[forward?0:dual?1:0];
   const distance=forward?end:length-start;
   const n=Math.min(face.length,Math.ceil(distance/w-1e-8));
   const time=meet?run.end:face[n-1];
   return {...s,from:forward?s.from:s.to,to:forward?s.to:s.from,meet,time,day:Math.ceil(time/1440)}
 }).sort((a,b)=>a.time-b.time);
 function progress(day){
   const data=run.at(day),opened=new Set(),partials=[];
   const a=reverse?0:data.counts[0]*w,b=reverse?data.counts[0]*w:(data.counts[1]||0)*w;
   for(const s of directed){
     if(day>=s.day){opened.add(s.block);continue}
     if(a>s.start)partials.push({block:s.block,from:0,to:a-s.start});
     if(length-b<s.end)partials.push({block:s.block,from:length-b-s.start,to:s.block.length})
   }
   return {...data,opened,partials,next:directed[opened.size]}
 }
 return {directed,progress}
}

// Share physical settings, never an old clock, stock balance or saved position.
export function launchOrder(run){
 const d=run.order,params=new URLSearchParams({metres:d.metres,scope:'line',machines:d.machines,pitch:d.width});
 for(const k of ['diameter','density','yield','inner','outer','pieces','bays','pick','batchRate','cureHours','cureArea',
    'finishMin','water','wetRate','inSpeed','outSpeed','hours','workDays','spacing','sandDose','bulk',
    'cutRate','lineRate','freezeRate','haulRate','sortRate'])if(Number.isFinite(d[k]))params.set(k,d[k]);
 // The 3D yard has three physical slots per bank. Larger pre-batches in
 // the timing exercise include extra storage beyond the illustrated yard.
 params.set('reserve',Math.min(run.start,run.p.slots));
 return params
}
