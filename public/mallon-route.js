import {mallonAxis,mallonSouthAxis} from './station-axis.js?v=4';
import {northSite,centralSite,southSite,studyCentre,launchCut} from './mallon-layout.js?v=lot2';
import {local,lonLat} from './tunnel-plan.js';
import {gumpiLoop,islandLabels,straddieStart} from './straddie-start.js?v=13';

const northName='Mallon Street North',southName='Mallon Street South';
export const northOnly=choice=>['central','north','shared-north'].includes(choice);
export const alignmentChoice=value=>northOnly(value)||value==='south'||value==='both'?value:'original';
export const centralPoint=studyCentre(centralSite).map((v,i)=>v+centralSite.origin[i]);
// The centred option has its own tangent. Recognise its two flanking
// controls even after a save, export or reversal of the Studio loop.
const tangent=u=>[centralPoint[0]+u*Math.SQRT1_2,centralPoint[1]-u*Math.SQRT1_2];
function centralSpan(points,i){
 const guide=points[i-1],next=points[i+1];
 if(!guide||!next||guide.name||next.name)return false;
 const near=(p,u)=>{
   const [x,z]=local([p.lon,p.lat]),[a,b]=tangent(u);
   return Math.hypot(x-a,z-b)<.01
 };
 return near(guide,56)&&near(next,-56)||near(guide,-56)&&near(next,56)
}
// Coordinates from the shared V11 project. The loop, north spur and
// south spur have distinct transfer points, even at this map scale.
const revision={
 Dunwich:[
   [153.40948497551386,-27.497511752697477],
   [153.40849490353986,-27.499479113981568],
   [153.4068323708797,-27.50070831896162]
 ],
 'Bummiera line':[
   [153.40910936850364,-27.49884087537031],
   [153.40848520950343,-27.49946926154774]
 ],
 'Airport line':[
   [153.40842146477578,-27.500311674219958],
   [153.4084845061699,-27.49947252779624]
 ]
};
const park='Mallon Street Park & Ride';
// Apply the original longitude/latitude pairs directly. Converting to
// yard metres and back, or joining the three endpoints, loses precision.
function relocate(points,coords){
 coords.forEach(([lon,lat],i)=>Object.assign(points[i],{lon,lat}))
}
function revisedNorth(line){
 const i=line.points.findIndex(p=>p.name===park);
 if(i<0)return false;
 const matches=(p,[x,z])=>p?.lon===x&&p.lat===z;
 const [a,centre,b]=revision.Dunwich;
 // Preserve the variant when a user adjusts one handle in a saved copy.
 const u=line.points[i-1],v=line.points[i+1];
 return matches(line.points[i],centre)||matches(u,a)&&matches(v,b)||matches(v,a)&&matches(u,b)
}
const stops=line=>[northName,southName].map(name=>line.points.findIndex(p=>p.name===name));
// Reuse the matching yard trial if a comparison becomes the saved loop.
export function yardVariant(route){
 if(revisedNorth(route))return 'shared-north';
 const [n,s]=stops(route);
 if(n>=0&&s<0&&centralSpan(route.points,n))return 'central';
 return n>=0?(s>=0?'both':'north'):s>=0?'south':'original'
}
const spur=line=>line.name==='Bummiera line'||line.name==='Airport line';

function connect(line,{lon,lat,name}){
 const terminal=line.points.at(-1),guide=line.points.at(-2);
 if(guide?.name===''){
   guide.lon+=lon-terminal.lon;
   guide.lat+=lat-terminal.lat
 }
 Object.assign(terminal,{lon,lat,name})
}

// A drag moves attached endpoints and their approach guides in the same
// undo step. Independently edited endpoints stay where the user put them.
export function moveMallonStop(lines,stop,lon,lat){
 for(const line of lines){
   if(!spur(line))continue;
   const end=line.points.at(-1);
   if(end?.lon===stop.lon&&end.lat===stop.lat&&end.name===stop.name)connect(line,{lon,lat,name:stop.name})
 }
 Object.assign(stop,{lon,lat})
}

// The caller opens the result as a separate copy until the user explicitly
// adopts it. Only the generated comparison routes join the spur endpoints.
export function mallonStudy(T,project,choice){
 const active=project.lines.findIndex(l=>l.name==='Dunwich'&&l.loop&&l.points.some(p=>p.name.startsWith('Mallon')));
 if(active<0)return null;
 const copy=islandLabels(structuredClone(project));
 copy.active=active;
 copy.lines[active]=mallonRoute(T,project.lines[active],choice);
 if(choice==='shared-north'){
   for(const name of ['Bummiera line','Airport line']){
     const branch=copy.lines.find(l=>l.name===name);
     const pair=branch?.points.slice(-2);
     // A personal draft may lack the original approach altogether.
     // Do not repurpose a different station as the missing guide.
     if(pair?.length!==2||pair[0].name!==''||!pair[1].name.startsWith('Mallon Street'))return null;
     relocate(pair,revision[name]);
     pair[1].name=park
   }
 }else if(alignmentChoice(choice)!=='original'){
   for(const line of copy.lines){
     if(!spur(line)||!line.points.at(-1)?.name.startsWith('Mallon Street'))continue;
     const preferred=line.name==='Bummiera line'?northName:southName;
     const loop=copy.lines[active].points;
     const target=loop.find(p=>p.name===preferred)||loop.find(p=>p.name===northName||p.name===southName);
     if(target){
       const guide=line.points.at(-2);
       const revise=choice==='central'&&line.name==='Bummiera line'&&guide?.name===''&&
         line.points.at(-1).name===park&&line.points.at(-3)?.name==='Rainbow Crescent';
       connect(line,target);
       // Approach the new common stop from the east. Simply translating
       // the original bend sends the branch across the through track.
       if(revise)relocate([guide],[lonLat([centralPoint[0]+100,centralPoint[1]-32])])
     }
   }
 }
 copy.dig.all=false;
 return copy
}

// Each option is a copy. Distances are in the same east/south metres as
// Tunnel Studio. Keep the earlier North, shared and two-stop studies intact.
export function mallonRoute(T,route=gumpiLoop(),choice='original'){
 const line=structuredClone(route);
 const option=alignmentChoice(choice);
 if(option==='original'||!line.loop)return line;
 const existing=yardVariant(line);
 if(existing===option&&option!=='shared-north')return line;
 // An adopted alignment can itself be the draft. On comparison replace
 // the previous study span only, leaving the rest of that loop editable.
 if(existing!=='original'&&existing!==option){
   const base=gumpiLoop(),first=line.points.findIndex(p=>p.name==='Yuli-Moopi');
   const last=line.points.findIndex(p=>p.name==='QUAMPI');
   if(first<0||last<0)return line;
   const span=base.points.slice(base.points.findIndex(p=>p.name==='Yuli-Moopi')+1,
     base.points.findIndex(p=>p.name==='QUAMPI'));
   line.points.splice(Math.min(first,last)+1,Math.abs(last-first)-1,...(first<last?span:span.reverse()))
 }
 const points=line.points,index=points.findIndex(p=>p.name.startsWith('Mallon'));
 if(index<1||index>=points.length-1)return line;
 const southOf=p=>local([p.lon,p.lat])[1];
 const dir=southOf(points[index+1])>southOf(points[index-1])?1:-1;
 if(option==='shared-north'){
   const focus=[points[index-dir],points[index],points[index+dir]];
   if(focus[0].name||focus[2].name)return mallonRoute(T,gumpiLoop(),choice);
   relocate(focus,revision.Dunwich);
   focus[1].name=park;
   return line
 }
 const adjacent=points[index+dir];
 const anchor=points[index];
 const at=([x,z],name='',source=anchor)=>{
   const [lon,lat]=lonLat([x,z]);
   return {lon,lat,depth:source.depth,name,...(source.levelSet?{levelSet:true}:{})}
 };
 if(option==='central'){
   // Blend back towards Yuli-Moopi outside the site. A straight 112 m
   // section keeps the through track, launch and plaza on one bearing.
   // Preserve a named neighbour in a custom draft.
   const approach=points[index-dir];
   if(approach.name==='')Object.assign(approach,at([northSite.origin[0]+125,northSite.origin[1]-194],'',approach));
   const run=[120,56,0,-56,-128].map(u=>at(tangent(u),u?'':northName));
   points.splice(index,1,...(dir===1?run:run.reverse()));
   return line
 }
 // Keep the western point that was placed to pass through South. Move
 // the shared apron origin back along the tangent so the opposite drive
 // also fits, instead of pulling the station towards the site centre.
 const a=option==='both'?local([anchor.lon,anchor.lat]):[469.69,160.29],b=[218,322.58];
 const north=at(a,northName),south=at(b,southName);
 const separate=option!=='both',southOnly=option==='south';
 const from=southOnly?b:a,to=option==='north'?a:b;
 // Centre the straight apron on the local tangent of the proposed curve.
 // Flanking control points keep the cubic spline straight through the
 // entire launch bed, including the corridor between two nominated stops.
 let yaw;
 if(separate){
   points[index]=southOnly?{...anchor,name:''}:north;
   if(southOnly&&adjacent.name==='')points[index+dir]=south;
   else if(southOnly)points.splice(index+(dir>0?1:0),0,south);
   yaw=(southOnly?mallonSouthAxis:mallonAxis)(T,line).yaw
 }else yaw=Math.atan2(b[1]-a[1],a[0]-b[0]);
 const guide=([x,z],u)=>at([x+u*Math.cos(yaw),z-u*Math.sin(yaw)]);
 const segment=[
   guide(from,southOnly?53:separate?112:162),guide(from,southOnly?29:separate?62:104),
   ...(southOnly?[]:[north]),...(option==='north'?[]:[south]),
   guide(to,option==='north'?-56:southOnly?-29:-28.5),guide(to,option==='north'?-128:southOnly?-56:-53)
 ];
 const remove=separate?1:adjacent.name===''?2:1;
 const start=separate?points.indexOf(southOnly?south:north):remove===1?index:Math.min(index,index+dir);
 points.splice(start,remove,...(dir>0?segment:segment.reverse()));
 return line
}

// Factory in local yard coordinates. South reverses about one shared
// centre. North reserves two opposing drives about the apron back edge.
export function mallonDatum(T,route,south=false,free=false){
 const {origin}=south?southSite:northSite;
 const {x,z,yaw:turn}=(south?mallonSouthAxis:mallonAxis)(T,route);
 // If a single-stop option becomes the saved draft, the other site's
 // comparison still needs room for its complete apron and EV turn on the tangent.
 const variant=yardVariant(route);
 // On the linked first drive the descent starts at the future station.
 // A free pair still needs a common rear end between opposing machines.
 const shift=south?({north:-15,'shared-north':-14}[variant]??0):
   ({original:37,south:39,both:48,central:free?0:-launchCut.maxX}[variant]??0);
 return {x:x-origin[0]+shift*Math.cos(turn),z:z-origin[1]-shift*Math.sin(turn),turn}
}

export function mallonReserve(T,route,south=false){
 const {x,z,turn}=mallonDatum(T,route,south,true);
 if(south)return [{x,z,angle:turn,w:55,d:12}];
 return [turn,turn+Math.PI].map(angle=>({
   x:x-27.5*Math.cos(angle),z:z+27.5*Math.sin(angle),angle,w:55,d:12
 }))
}

// The public island map. Centred Mallon North is the present concept. V11 in
// straddie-start.js stays as the archived reference for the yard comparisons.
export function islandMap(){
 const base=straddieStart(),map=mallonStudy(null,base,'central');
 return {...map,active:base.active,dig:base.dig}
}
// Move a saved draft to the present concept only while all three Dunwich
// approaches still match V11. An edited line stays exactly as saved.
export function refreshDraft(draft){
 const base=straddieStart().lines,names=['Dunwich','Bummiera line','Airport line'];
 const untouched=names.every(name=>{
   const a=draft.lines.find(l=>l.name===name)?.points,b=base.find(l=>l.name===name).points;
   return a?.length===b.length&&a.every((p,i)=>p.lon===b[i].lon&&p.lat===b[i].lat&&p.depth===b[i].depth&&p.name===b[i].name)
 });
 if(!untouched)return draft;
 const {lines}=islandMap();
 return {...draft,lines:draft.lines.map(l=>names.includes(l.name)?{...l,points:lines.find(o=>o.name===l.name).points}:l)}
}
