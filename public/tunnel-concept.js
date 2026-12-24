import {valid,example} from './tunnel-plan.js';

export const colours=['#37e5c0','#ff805d','#68adff','#ffd856','#df8dff','#9bea62','#ff85bb','#e7ecff','#fa4357','#9088ff','#dec294','#6ae0ff'];
// These only stop a broken file from locking up the page. The first version
// stopped at 12 lines, which was a guess and got in Luke's way.
export const maxLines=60,maxHandles=3000,fileLimit=1024*1024;
// Each Amity arm is editable, but together they use one network slot.
const amityArms=new Set(['reef','point','toompany','sports','transfer']);
export const maxLineRows=maxLines+amityArms.size-1;
export function lineCount(lines){
 const arms=lines.filter(l=>amityArms.has(l.amity)).length;
 return lines.length-Math.max(0,arms-1)
}
export const defaultView={turn:0,pitch:0,exag:1,sat:true,speed:1};
// The 14 ft machine is a nominal comparison. The middle rate is a
// scenario, not a measured average. See the links in the excavation panel.
export const machine={diameter:4.2672,low:30.48,mid:45.72,high:60.96,target:1609.344/7};
export const defaultDig={diameter:machine.diameter,advance:machine.mid,yield:90,density:1.6,paving:60,all:true};
export function takeoff(metres,dig){
 const gross=Math.PI*dig.diameter**2/4*metres,usable=gross*dig.yield/100;
 return {gross,usable,rest:gross-usable}
}
export function initial(draft=example()){
 return {version:2,title:'Dunwich loop',active:0,dig:{...defaultDig},view:{...defaultView},
   lines:[{name:'Dunwich',colour:colours[0],points:draft.points,loop:draft.loop}]}
}
function check(condition){
 if(!condition)throw new Error('Invalid Tunnel Studio concept')
}
const label=(s,n)=>typeof s==='string'&&s.length<=n&&!/[\u0000-\u001f]/.test(s);
const inside=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
export function concept(value){
 check(value?.version===2&&label(value.title,64)&&value.view);
 const {turn,pitch,exag,sat,speed}=value.view;
 check(inside(turn,-180,180)&&inside(pitch,0,70)&&[1,3,6].includes(exag)&&typeof sat==='boolean'&&[1,3,10].includes(speed));
 check(Array.isArray(value.lines)&&inside(value.lines.length,1,maxLineRows)&&inside(value.active,0,value.lines.length-1));
 const dig=value.dig;
 check(dig&&typeof dig.all==='boolean'&&inside(dig.yield,0,100));
 check(dig.diameter===null||(Number.isFinite(dig.diameter)&&dig.diameter>=1&&dig.diameter<=6&&+dig.diameter.toFixed(4)===dig.diameter));
 const inputs={};
 for(const [id,[min,max]] of Object.entries(ranges)){
   if(dig[id]===undefined)continue;
   check(Number.isFinite(dig[id])&&dig[id]>=min&&dig[id]<=max);
   if(['machines','method','carriers'].includes(id))check(Number.isInteger(dig[id]));
   inputs[id]=dig[id]
 }
 const seen=new Set();
 let total=0;
 const lines=value.lines.map(line=>{
   check(valid(line)&&label(line.name,32)&&typeof line.colour==='string'&&/^#[a-f0-9]{6}$/i.test(line.colour));
   if(line.amity!==undefined){
     check(amityArms.has(line.amity)&&!seen.has(line.amity));
     seen.add(line.amity)
   }
   total+=line.points.length;check(total<=maxHandles);
   // Older files marked Junner for a rigid approach. Keep the actual points only.
   const points=line.points.map(({lon,lat,depth,name,levelSet})=>({lon,lat,depth,name,...(levelSet?{levelSet}:{})}));
   return {name:line.name,colour:line.colour,points,loop:line.loop,...(line.amity?{amity:line.amity}:{})}
 });
 check(lineCount(lines)<=maxLines);
 return {version:2,title:value.title,active:value.active,dig:{diameter:dig.diameter,yield:dig.yield,all:dig.all,...inputs},view:{turn,pitch,exag,sat,speed},lines}
}
export function loadDraft(storage){
 const current=storage.getItem('sandworm.tunnel.v2');
 if(current)return concept(JSON.parse(current));
 const old=JSON.parse(storage.getItem('sandworm.tunnel.v1'));
 return valid(old)?concept(initial(old)):null
}
// Use compact tuples in URL fragments. Keep original coordinates and Unicode names.
export function encode(project){
 const {version,title,active,view,dig,lines}=concept(project);
 const rows=lines.map(l=>[l.name,l.colour,l.loop,l.points.map(p=>[p.lon,p.lat,p.depth,p.name,...(p.levelSet?['msl']:[])]),...(l.amity?[l.amity]:[])]);
 const bytes=new TextEncoder().encode(JSON.stringify([version,title,active,view,dig,rows]));
 let text='';for(const b of bytes)text+=String.fromCharCode(b);
 return btoa(text).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
}
export function decode(token){
 check(typeof token==='string'&&token.length<=fileLimit&&/^[A-Za-z0-9_-]+$/.test(token));
 const bytes=Uint8Array.from(atob(token.replaceAll('-','+').replaceAll('_','/')),ch=>ch.charCodeAt(0));
 const [version,title,active,view,dig,rows]=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
 check(Array.isArray(rows)&&rows.length<=maxLineRows);
 const lines=rows.map(([name,colour,loop,points,amity])=>{
   check(Array.isArray(points)&&points.length<=250);
   return {name,colour,loop,amity,points:points.map(([lon,lat,depth,name,tag])=>({lon,lat,depth,name,...(tag==='msl'?{levelSet:true}:{})}))}
 });
 return concept({version,title,active,view,dig,lines})
}

export const ranges={method:[0,2],batchRate:[0,1e6],mix:[.001,100],batchArea:[0,1e6],cureHours:[.01,1e4],rack:[.01,1e4],cureArea:[0,1e7],
 carriers:[0,10000],loadLength:[.01,1000],tripMinutes:[.01,1e5],tripEnergy:[0,1e6],liningEnergy:[0,1e6],sand:[0,100],
 hours:[.01,24],freezeRate:[0,1e6],cutRate:[0,1e6],lineRate:[0,1e6],
 haulRate:[0,1e8],sortRate:[0,1e8],paveRate:[0,1e8],heatRate:[0,1e8],otherRate:[0,1e8],
 machines:[1,32],workDays:[.1,7],swell:[0,200],advance:[.01,1e6],density:[.1,10],quartz:[0,100],cutPower:[0,1e6],prepPower:[0,1e6],paving:[0,100]};
// All designs are measured per installed metre. No ring count, part count
// or chemistry is imposed. Mode 1 delivers cured pieces, mode 2 forms locally.
export const trialLining={mix:2,batchRate:6,batchArea:40,cureHours:8,rack:4,cureArea:80,
 carriers:1,loadLength:1,tripMinutes:30};
export function lining(dig){
 if(!dig.method)return null;
 const d={...trialLining,...dig},delivered=d.method===1;
 const perHour=d.advance?d.advance*(d.machines??1)/(d.hours??24):null;
 const cycle=d.tripMinutes/60;
 const areaPerRate=d.cureHours*d.rack;
 const needed=perHour==null?null:perHour*areaPerRate;
 return {delivered,perHour,needed,area:d.batchArea+d.cureArea,
   mix:d.mix,volume:perHour==null?null:perHour*d.mix,
   batching:d.batchRate/d.mix,curing:d.cureArea/areaPerRate,
   delivery:delivered?d.carriers*d.loadLength/cycle:null,
   trips:delivered&&perHour!=null?perHour/d.loadLength:null,
   required:delivered&&perHour!=null?Math.ceil(perHour*cycle/d.loadLength-1e-10):null,
   sand:d.sand??0}
}
// Steady-state, simultaneous operation. Each drive has its own face and
// installer. Downstream equipment handles the combined dry mass once.
export function flow(dig){
 const {advance,diameter,density,machines=1,hours=24,paving}=dig;
 const target=advance?advance*machines:null;
 const area=diameter?Math.PI*diameter**2/4:null;
 const dry=area&&density?area*density:null;
 const recovered=dig.yield/100;
 const plant=lining(dig);
 const sand=plant?.sand??0;
 const available=dry==null?null:Math.max(0,dry*recovered-sand);
 const shortage=sand>0&&(dry==null||sand>dry*recovered+1e-9);
 const stages=[];
 function add(id,name,perMetre,perDrive=false,limit=dig[id]){
   const need=target&&perMetre!=null?target*perMetre/hours:null;

   const rate=limit!=null&&perMetre>0?limit*hours/perMetre:null;
   stages.push({id,name,need,rate,limit,perDrive,perMetre})
 }
 add('freezeRate','Freezing',1/machines,true);
 add('cutRate','Cutting',1/machines,true);
 if(plant){
   add('batch','Batching',1,false,plant.batching);
   add('cure','Curing space',1,false,plant.curing);
   if(plant.delivered)add('shuttle','Lining delivery',1,false,plant.delivery)
 }
 add('lineRate','Lining installation',1/machines,true);
 add('haulRate','Removal',dry);
 add('sortRate','Sorting',dry);
 add('paveRate','Paving',available==null?null:available===0?0:paving==null?null:available*paving/100);
 add('heatRate','Heat storage',available==null?null:available===0?0:paving==null?null:available*(100-paving)/100);
 add('otherRate','Remainder',dry==null?null:dry*(1-recovered));
 const missing=stages.some(s=>s.limit!=null&&s.perMetre==null);
 const tested=stages.filter(s=>s.rate!=null);
 const pace=missing||shortage||!target?null:Math.min(target,...tested.map(s=>s.rate));
 const bottlenecks=tested.filter(s=>pace!=null&&pace<target&&s.rate===pace).map(s=>s.name);
 return {target,pace,missing,shortage,plant,stages,bottlenecks,advance:pace==null?null:pace/machines,
   unchecked:stages.filter(s=>s.perMetre!==0&&s.limit==null).length}
}
// Advance includes stoppages on a working day. Only off-days are added
// separately. Parallel bores assume equal, independently accessible drives.
export function schedule(metres,dig){
 const {machines=1,workDays=7,diameter,swell}=dig;
 const {advance}=flow(dig);
 const area=diameter?Math.PI*diameter**2/4:null;
 const daily=advance!=null&&area?area*advance*machines:null;
 const days=advance?metres/advance:null;
 return {area,daily,days,elapsed:days==null?null:days*7/(workDays*machines),
   loose:area&&swell!=null?area*metres*(1+swell/100):null,
   dryDaily:daily&&dig.density?daily*dig.density:null,
   dailyPower:daily&&dig.cutPower!=null?daily*dig.cutPower/24:null}
}
// Gross volume is undisturbed ground. Uniform dry density is a scenario
// assumption. Quartz is a subset of solids, not a second source of feed.
export function production(metres,dig){
 const {gross}=takeoff(metres,dig);
 const {density,quartz,cutPower,prepPower,paving}=dig;
 const {advance,plant}=flow(dig);
 const mass=density==null?null:gross*density;
 const recovered=mass==null?null:mass*dig.yield/100;
 const liningSand=plant?Math.min(recovered??Infinity,metres*plant.sand):0;
 const left=recovered==null?null:recovered-liningSand;
 const feed=left==null||paving==null?null:left*paving/100;
 const forming=!plant?0:dig.liningEnergy==null?null:metres*dig.liningEnergy;
 const trips=plant?.delivered?Math.ceil(metres/(dig.loadLength??trialLining.loadLength)):0;
 const transport=trips===0?0:dig.tripEnergy==null?null:trips*dig.tripEnergy;
 const cut=cutPower==null?null:gross*cutPower;
 const prep=recovered===0||prepPower===0?0:recovered==null||prepPower==null?null:recovered*prepPower;
 return {gross,mass,recovered,forming,transport,trips,liningSand:recovered==null?null:liningSand,feed,storage:feed==null?null:left-feed,
   unallocated:mass==null?null:mass-recovered,quartz:mass==null||quartz==null?null:mass*quartz/100,
   days:advance?metres/advance:null,cut,prep,energy:[cut,prep,forming,transport].some(x=>x==null)?null:cut+prep+forming+transport}
}
