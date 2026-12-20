import {design,linerOrder,after,work,binVolume} from './mallon-production.js?v=2';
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
 if(d.washRate!=null){
   if(!Number.isFinite(d.washRate)||d.washRate<=0)throw Error('Check wash plant capacity.');
   limits.push(['Washing and sorting',d.washRate*d.hours/(wet*width)])
 }
 const pours=[],returns=[];
 const entered=p.bound.stages.filter(s=>['cutRate','lineRate','freezeRate','haulRate','sortRate'].includes(s.id)&&s.rate!=null);
 for(const s of entered)limits.push([s.name,s.rate/width]);
 const faceMinutes=Math.max(0,...entered.filter(s=>s.perDrive).map(s=>day*width*drives/s.rate));
 const shared=Math.max(wet*width*60/Math.min(d.wetRate,d.washRate??Infinity),...entered.filter(s=>!s.perDrive).map(s=>day*width/s.rate));
 // Each face can either fit during the cutting cycle or must pause to fit.
 // The common return line is available to the other machine during a pause.
 const cycle=d.pauseToFit?Math.max(faceMinutes,shared)+install:Math.max(faceMinutes,install);
 if(d.pauseToFit)limits.push(['Cut then fit',drives*day/cycle]);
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
   returns.push(after(done,((d.returnLead??d.lead)+face.length*width)/(60*d.outSpeed),d));
   first=Math.min(first,at);end=Math.max(end,done);face.push(done)
 }
 for(let i=0;i<rings;i++){
   pours.push(Math.max(mixer,mould[i-bedCount]||0));
   mixer=after(pours[i],p.pour,d);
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
 return {p,pours,returns:returns.sort((a,b)=>a-b),order:{...d,machines:drives},limits,faces,at,start,extra:slots-p.slots,first,end,waiting,shared,cycle,install,days:Math.ceil(end/1440),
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
    'finishMin','water','wetRate','washRate','inSpeed','outSpeed','hours','workDays','spacing','sandDose','bulk',
    'cutRate','lineRate','freezeRate','haulRate','sortRate'])if(Number.isFinite(d[k]))params.set(k,d[k]);
 // The 3D yard has three physical slots per bank. Larger pre-batches in
 // the timing exercise include extra storage beyond the illustrated yard.
 params.set('reserve',Math.min(run.start,run.p.slots));
 return params
}

// Credit a complete cut only once its tail has arrived and cleared the plant.
// Reserve every unpoured ring first. Offsite starter stock covers early pours.
export function batches(run){
 const {p,order:d,pours,returns}=run,rate=d.washRate??d.wetRate;
 if(![d.density,d.yield,d.sandDose,d.water,rate].every(Number.isFinite)||d.density<=0||
    d.water<0||d.yield<0||d.yield>100||d.sandDose<0||rate<=0)throw Error('Check sand density, water, mix dose and first pass percentage.');
 const dry=p.dry*p.width,wet=p.wet*p.width,dose=d.sandDose*p.volume,good=dry*(d.yield/100);
 const washed=[],used=[0];
 for(const t of returns)washed.push(after(Math.max(t,washed.at(-1)||0),60*wet/rate,d));
 for(const t of pours)used.push(Math.min(count(washed,t)*good,used.at(-1)+dose));
 // Surplus rises only when a wash finishes. A pour consumes an equal
 // quantity of reserved stock, or draws on starter supplies while free = 0.
 // The release limit is in equivalent in-place m³ per calendar day. Unused
 // handling capacity before a batch is available cannot carry forward.
 const surplus=(b,c)=>Math.max(0,b*good-used[c]-(p.rings-c)*dose);
 const atWash=washed.map((t,i)=>surplus(i+1,count(pours,t)));
 let lastLimit,through,lastShare,overflow;
 return function inventory(days,{retest=0,release=0,split=[]}={}){
   const share=split.reduce((sum,s)=>sum+s,0);
   if(!Number.isFinite(days)||days<0||!Number.isFinite(retest)||retest<0||retest>100||
      !Number.isFinite(release)||release<0||split.some(s=>!Number.isFinite(s)||s<0)||
      share>1+1e-10)throw Error('Check day, retest share, release limit and allocations.');
   const time=1440*days,n=run.at(days).installed,a=count(returns,time),b=count(washed,time),c=count(pours,time);
   const stock=Math.max(0,b*good-used[c]),free=surplus(b,c),reserved=stock-free;
   if(b>a||a>n||used[c]>b*good+1e-6)throw Error('Check batch timings.');
   const perMinute=release*d.density/1440;
   if(release!==lastLimit){
     lastLimit=release;through=[0];lastShare=undefined;
     for(let i=1;i<washed.length;i++)
       through.push(Math.min(atWash[i-1],through[i-1]+(washed[i]-washed[i-1])*perMinute))
   }
   const available=b?Math.min(free,through[b-1]+(time-washed[b-1])*perMinute):0;
   const allocations=split.map(s=>s*available),assigned=allocations.reduce((sum,t)=>sum+t,0);
   const unassigned=Math.max(0,free-assigned);
   // Retesting is a separate local-use scenario. It never credits the same
   // material to linings, first-pass allocations or a second destination.
   const initialHold=b*(dry-good),secondary=initialHold*(retest/100),held=initialHold-secondary;
   const inTransit=(n-a)*dry,queue=(a-b)*dry,lining=c*dose,imported=Math.max(0,lining-used[c]);
   const input=n*dry+imported,accounted=inTransit+queue+lining+reserved+held+secondary+assigned+unassigned;
   if(Math.abs(input-accounted)>Math.max(1e-6,input*1e-9))throw Error('Dry tonnes entering and leaving the ledger differ.');
   // Compare with the two standard Mallon bunkers, one per stream.
   // This is a lower bound if assigned material is still awaiting collection.
   let storage=null;
   if(Number.isFinite(d.bulk)&&d.bulk>0){
     const first=(reserved+unassigned)/d.bulk,other=(held+secondary)/d.bulk;
     const extra=Math.max(0,first-binVolume)+Math.max(0,other-binVolume);
     // Peak stock occurs as a washed batch lands, before a simultaneous pour.
     // Subtract only earlier pours from this cut and loads already released.
     // Check the full schedule, even if a later collection hides the overflow.
     if(lastShare!==share){
       lastShare=share;overflow=null;
       const capacity=binVolume*d.bulk;
       for(let i=0,j=0;i<washed.length;i++){
         while(j<pours.length&&pours[j]<washed[i])j++;
         const fullFirst=(i+1)*good-used[j]-through[i]*share>capacity+1e-7;
         const fullOther=(i+1)*(dry-good)>capacity+1e-7;
         if(fullFirst||fullOther){
           overflow={minute:washed[i],batch:i+1,stream:fullFirst?(fullOther?'both':'first'):'held'};
           break
         }
       }
     }
     storage={first,other,volume:first+other,binVolume,extra,overflow}
   }
   return {dry:n*dry,water:n*(wet-dry),inTransit,queue,initialHold,held,secondary,
    stock,free,reserved,used:used[c],imported,lining,available,allocations,assigned,unassigned,
    input,accounted,storage,washed:b,first:washed[0],last:washed.at(-1)}
 }
}
