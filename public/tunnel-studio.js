import {moretonPlaces} from './moreton-places.js';
import {moretonCoast} from './moreton-coast.js';
import {attachYards} from './island-yards.js';
import {drawOffshore,lookout} from './spaceport.js';
let offshore=false,seabedData;
import {profile as passenger} from './station-profile.js';
import {straddieStations} from './straddie-station-data.js';
import {excavationPath,installationClock} from './excavation-path.js';
import {readPilot,yardHref,yardInputs,supply,launchOrder} from './loop-supply.js';
import {north,south} from './gumpi-boundaries.js';
import {mallonBlock} from './mallon-parcel.js';
import {mallonAxis,mallonSouthAxis} from './station-axis.js';
import {alignmentChoice,islandMap,mallonStudy,moveMallonStop,yardVariant,northOnly} from './mallon-route.js';
import {alignmentName,compareSite} from './mallon-options.js';
import {trialHref} from './mallon-links.js';
import {islandKey,islandDraft,initialLine,moretonOptions,onMoretonMap} from './island-draft.js';
import {amityName,amityStudy,armLabels,armTitle,yardNames,tieNames,moveAmityPoint} from './amity-network.js';
import {layouts} from './amity-layout.js';
import {hubStudies,hubsFor,hubButtons,hubNotes,caution,dashed} from './amity-hubs.js';
import {drawShore,shorePath,mapPumps,shoreName,shoreColour,pumpColour,goneSpot,goneColour,reefColour} from './shore-route.js';
import {straddieStart,gumpiLoop,islandLabels} from './straddie-start.js';
import {attachJunctions} from './junctions.js';
import {attachStages} from './island-stages.js';
import {attachWater} from './island-water.js';
import {attachLesson} from './beach-lesson.js';
import {shareHash,readHash} from './tunnel-links.js';
import {sizes,service,podBend,shuttlePosition,shuttleMotion} from './pod-service.js';
import {local,lonLat,studyLimits,projection,trace,nearest,tightestBend} from './tunnel-plan.js';
import {basemap} from './tunnel-ground.js';
import {trackView} from './tunnel-track.js';
import {sceneTools} from './scene-tools.js';
import {twoLines} from './scene-labels.js';
import {concept,loadDraft,colours,maxLines,lineCount,maxHandles,fileLimit,takeoff,ranges,production,machine,schedule,flow,trialLining} from './tunnel-concept.js';
const T=window.THREE,$=id=>document.getElementById(id),view=$('view'),stage=$('stage'),pad=$('markers');
const map=$('ground').getContext('2d'),ctx=pad.getContext('2d'),chart=$('profile').getContext('2d');
const scene=trackView(T,$('world')),key=islandKey,rad=Math.PI/180;
const [min,max]=studyLimits,clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const params=new URLSearchParams(location.search),onlineAerial=params.get('imagery')!=='local';
// A return to the source yard is separate from creating a new Studio order.
const returnYard=params.has('yardView')?trialHref('mallon-yard.html',new URL(location.href)):null;
let alignment=params.has('alignment')?alignmentChoice(params.get('alignment')):null;
function startingMap(){const data=islandMap();data.active=0;data.dig.all=false;return data}
let stored=false,temporary=false,projectData=startingMap(),badLink=false;
try{const draft=islandDraft(localStorage);if(draft){projectData=draft;stored=true}}catch{}
try{$('olderDraft').hidden=!loadDraft(localStorage)}catch{}
async function incoming(){
 try{return await readHash(location.hash.slice(1),location.hash.startsWith('#local=')?localStorage:null)}catch{badLink=true}
}
const shared=await incoming();
const amityCopy=params.get('view')==='amity-line'&&!shared&&!badLink;
const amityYard=Object.hasOwn(yardNames,params.get('yard'))?params.get('yard'):'claytons';
const amityTie=Object.hasOwn(tieNames,params.get('tie'))?params.get('tie'):'separate';
if(shared){temporary=true;projectData=shared}
else if(amityCopy){
 temporary=true;projectData=amityStudy(T,amityYard,amityTie).project;
 const index=projectData.lines.findIndex(l=>l.amity===params.get('arm'));
 if(index>=0)projectData.active=index
}
else if(!badLink&&params.get('start')==='original'){
 temporary=true;projectData=straddieStart();projectData.active=initialLine(projectData,params)
}else if(!badLink&&params.get('start')==='previous'){
 try{const prior=loadDraft(localStorage);if(prior){temporary=true;projectData=prior}}catch{}
}
if(!shared&&!temporary)projectData.active=initialLine(projectData,params);
if(alignment){
 temporary=true;
 projectData=mallonStudy(T,projectData,alignment)??mallonStudy(T,startingMap(),alignment)
}
const mallonStops=projectData.lines.find(l=>l.name==='Dunwich')?.points.filter(p=>p.name.startsWith('Mallon'))??[];
const onlySouth=mallonStops.length===1&&mallonStops[0].name==='Mallon Street South';
const southYard=alignment==='south'||!northOnly(alignment)&&(params.has('site')?params.get('site')==='south':onlySouth);
const yardName=southYard?'Mallon South':'Mallon North';
if(southYard){
 $('launchMode').querySelector('[value="both"]').remove();
 $('launchMode').value='forward';
 $('launchMode').setAttribute('aria-label','Launch from Mallon Street South');
 $('pilotInfo').querySelector('b').textContent='Mallon Street South';
 $('yardLink').textContent=yardName+' · 3D conveyor yard →';
 $('yardHeader').textContent='3D yard · South'
}
// The Mallon approach on screen, including one adopted into a saved draft.
const mapped=()=>alignment||yardVariant(lines.find(l=>l.name==='Dunwich')??plan);
let {lines,active,title,dig}=projectData,plan=lines[active],traces=[],allPoints=[],mint=plan.colour;
let selected=plan.points.length?0:-1,tool='move',sat=true,w,h,scale=.4,cx=0,cz=0,yaw=0,pitch=0,exag=1;
let route,cam,points,run=!matchMedia('(prefers-reduced-motion:reduce)').matches,speed=1,at=0,dir=1,frame,old=0,dirty=true,geometry=true,timer;
let digging=false,playingTrain=false,trainAt=0,trainDir=1,dug=0,cut,clock,cutTime=0,clockError="";
const undo=[],redo=[],drawMap=basemap(window.GumpiGeography,()=>refresh(),text=>{
 if($('imageryStatus').textContent!==text)$('imageryStatus').textContent=text
},moretonCoast);
const distance=n=>n<1000?Math.round(n)+' m':(n/1000).toFixed(2)+' km';
// On a phone, either way up, the menus sit below the map. See tunnel-studio.css.
const modeQuery=matchMedia('(max-width:760px),(max-height:475px)');
const tools=sceneTools(view,{canvas:pad,about:'Tunnel map',into:$('mapTools'),changed:()=>refresh(),
 menus:'#panel,#amityHubs,#heightsCard,#progress,.angles,#open,#editTools,#mapKinds,#mapKind,.places,.zoom,#pointActions,#flowBadge,#openSea'});
// Pixels that floating menus take from each edge of the map. None do on a phone.
const clearMap=()=>modeQuery.matches||tools.open;
// How far down the floating buttons reach, and every box that names must keep off.
const bar=view.querySelector('.toolbar'),lid=()=>clearMap()?0:bar.offsetTop+bar.offsetHeight;
function covered(){
 const a=pad.getBoundingClientRect(),out=tools.blocked();
 if(!clearMap())for(const e of view.querySelectorAll('.toolbar>.group,.zoom,.angles,#amityHubs,#heightsCard,#progress')){
   const r=e.getBoundingClientRect();if(r.width)out.push([r.left-a.left,r.top-a.top,r.right-a.left,r.bottom-a.top])
 }
 return out
}
function hint(msg,stay=false){
 clearTimeout(timer);$('hint').textContent=msg;
 if(!stay)timer=setTimeout(()=>$('hint').textContent='',3900)
}
function panel(show){
 $('panel').classList.toggle('shown',show);
 $('panel').inert=modeQuery.matches&&!show
}
modeQuery.onchange=()=>panel(false);
$('open').onclick=()=>panel(true);$('hide').onclick=()=>panel(false);
function current(){
 const view={sat,turn:+$('turn').value,pitch:+$('pitch').value,exag,speed};
 return {version:2,title,active,lines,view,dig}
}
function save(){
 if(temporary){$('saved').textContent='Separate copy';return}
 try{localStorage.setItem(key,JSON.stringify(current()));stored=true;$('saved').textContent='Saved locally'}catch{$('saved').textContent='Session only'}
}
function snapshot(){return JSON.stringify({lines,active,selected})}
function remember(before){
 if(before!==snapshot()){undo.push(before);if(undo.length>70)undo.shift();redo.length=0;save()}
 controls()
}
function edit(action){
 const before=snapshot();action();retrace();remember(before)
}
function restore(from,to){
 if(!from.length)return;to.push(snapshot());({lines,active,selected}=JSON.parse(from.pop()));plan=lines[active];at=0;dir=1;
 resetCut();retrace();save();controls();setTool('move')
}
$('undo').onclick=()=>restore(undo,redo);$('redo').onclick=()=>restore(redo,undo);
// Only expose Delete for a point the user just picked or added. After removal,
// the next point may share its index, but it must never inherit its button.
let actionPoint=null;
function pointActions(){
 const p=plan.points[selected],picked=!!p&&p===actionPoint;
 $('pointActions').hidden=!picked&&!undo.length;
 $('pointDelete').hidden=$('pointEdit').hidden=!picked;
 $('pointDesign').hidden=!picked||!p.name||!!plan.amity;
 $('stationExport').hidden=!p?.name||!!plan.amity;
 $('pointUndo').disabled=!undo.length;
 if(picked)$('pointDelete').textContent=p.name?'Delete station':'Delete bend'
}
async function designStation(initial=false){
 const data=straddieStations(lines,traces,title,active,selected);
 if(initial===true){
   const requested=({amity:'Amity Village · Library',hotel:'The Straddie Hotel',one:'One Mile',junner:'Junner Street',mallon:projectData.lines.flatMap(l=>l.points).find(p=>p.name.startsWith('Mallon'))?.name})[params.get('stop')];
   if(requested){
     data.selected=data.stations.findIndex(s=>s.name===(params.get('stop')==='mallon'&&cut.hub&&cut.index>=0?points[cut.index].name:requested));
     if(data.selected<0)return hint('That stop is missing from this route.')
   }
 }
 if(!data.stations.length)return hint('Give a station a name to start a design.');
 try{
   const {openStation}=await import('./station-export.js');
   openStation(data,initial===true?{model:params.get('service')==='station3d'}:{model:true})
 }catch(error){
   console.error(error);
   hint('Couldn’t open the station design. Please try again.')
 }
}
$('stationExport').onclick=$('pointDesign').onclick=designStation;
$('pointEdit').onclick=()=>{
 panel(true);$('edit').scrollIntoView({block:'nearest'})
};
$('pointDelete').onclick=()=>{
 if(!actionPoint||actionPoint!==plan.points[selected])return;
 const label=actionPoint.name||'Bend';
 $('remove').click();view.focus({preventScroll:true});
 hint(label+' deleted. Undo restores it.')
};
$('pointUndo').onclick=()=>{
 $('undo').click();view.focus({preventScroll:true})
};
let tabState='';
function frameAmity(){
 showMoreton(false);
 const extent=traces.filter(t=>t.amity).flatMap(t=>t.points);
 if(extent.length){
  const xs=extent.map(p=>p.x),zs=extent.map(p=>p.z);
  const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...zs),bottom=Math.max(...zs);
  regionalFrame((left+right)/2,(top+bottom)/2,Math.max(120,right-left),Math.max(120,bottom-top),108)
 }
 panel(false)
}
$('fitAmity').onclick=frameAmity;
function lineControls(){
 $('title').textContent=title;
 $('copyBox').hidden=!temporary;
 $('clear').textContent=plan.amity&&lines.length>1?'Delete arm':lines.length>1?'Delete line':'New route';
 $('addLine').disabled=lineCount(lines)>=maxLines;
 $('lineName').value=plan.name;$('colour').value=plan.colour;
 document.body.style.setProperty('--line',plan.colour);
 $('amityBranches').hidden=!plan.amity;
 if(plan.amity){
   const total=traces.reduce((n,t)=>n+(t.amity?t.length:0),0);
   $('armSummary').textContent=distance(total)+' combined · '+distance(route.length)+' on this arm';
 }
 const state=JSON.stringify([active,...lines.map(l=>[l.name,l.colour,l.amity])]);
 if(state===tabState)return;
 tabState=state;$('lineList').hidden=lines.length<2;
 const main=[],arms=[];
 lines.forEach((l,i)=>{
   const b=document.createElement('button');b.style.setProperty('--swatch',l.colour);
   b.textContent=l.name;b.setAttribute('aria-pressed',i===active);
   b.onclick=()=>chooseLine(i);
   if(!l.amity){main.push(b);return}
   if(!arms.length){
     const group=document.createElement('button');
     group.style.setProperty('--swatch','#46ebc9');
     group.textContent=amityName;group.setAttribute('aria-pressed',!!plan.amity);
     group.onclick=()=>{if(!plan.amity)chooseLine(i);frameAmity()};
     main.push(group)
   }
   b.textContent=armTitle(l);
   arms.push(b)
 });
 $('lineList').replaceChildren(...main);$('armChoices').replaceChildren(...arms)
}
function chooseLine(i){
 resetCut();active=i;plan=lines[i];selected=plan.points.length?0:-1;at=0;dir=1;
 retrace();if(digging&&cut.hub)selected=cut.index;controls();save();setTool(plan.points.length?'move':'stop')
}
function newLine(origin,name){
 if(lineCount(lines)>=maxLines||origin&&allPoints.length>=maxHandles)return;
 resetCut();
 edit(()=>{
   const colour=colours.find(c=>!lines.some(l=>l.colour===c))||colours[lines.length%colours.length];
   let number=lines.length+1;while(lines.some(l=>l.name==='Line '+number))number++;
   const start=origin?[{lon:origin.lon,lat:origin.lat,depth:origin.depth,name:origin.name}]:[];
   plan={name:name||'Line '+number,colour,loop:false,points:start};active=lines.push(plan)-1;selected=start.length-1;at=0;dir=1
 });
 if(origin&&!offshore){if(onMoretonMap(origin))wholeIsland();else if(origin.lon>153.583||origin.lat>-27.363)openSea();else island()}
 setTool('stop');panel(false);
 hint(origin?'Start point copied. Tap the next stop or choose a destination in Controls.':'Tap the map to start '+plan.name+'.')
}
$('addLine').onclick=()=>newLine();
$('branch').onclick=()=>newLine(plan.points[selected]);
// Keep navigation separate from the selector that adds points to an open line.
let stationState='';
function stationChoices(){
 const picker=$('findStation');
 const names=JSON.stringify(lines.map(l=>[l.name,l.points.map(p=>p.name)]));
 if(names===stationState)return;
 stationState=names;
 const groups=[];let count=0;
 lines.forEach((line,i)=>{
   const group=document.createElement('optgroup');group.label=line.name;
   line.points.forEach((p,j)=>{
     if(!p.name)return;
     group.append(new Option(p.name,i+','+j));count++
   });
   if(group.children.length)groups.push(group)
 });
 picker.hidden=!count;
 picker.replaceChildren(new Option('Find a station · '+count+' marker'+(count===1?'':'s'),''),...groups)
}
$('findStation').onchange=event=>{
 const picker=event.target;
 if(!picker.value)return;
 const [i,j]=picker.value.split(',').map(Number);
 picker.value='';
 if(i!==active)chooseLine(i);
 setTool('move');select(j);angle(0,0);
 frameArea(points[j].x,points[j].z,1800,2100);
 panel(false)
};
// Connect any two existing stations without changing either parent curve.
let linkState='';
function linkChoices(){
 const picker=$('linkTo'),origin=plan.points[selected];
 picker.hidden=!origin?.name||lines.length<2;
 if(picker.hidden)return;
 picker.disabled=lineCount(lines)>=maxLines||allPoints.length+2>maxHandles;
 const key=active+'|'+selected+'|'+stationState;
 if(key===linkState)return;
 linkState=key;
 picker.replaceChildren(new Option('Link to another line…',''));
 lines.forEach((l,i)=>{
   if(i===active)return;
   const group=document.createElement('optgroup');group.label=l.name;
   l.points.forEach((p,j)=>{
     if(p.name)group.append(new Option(p.name,i+','+j))
   });
   if(group.children.length)picker.append(group)
 })
}
$('linkTo').onchange=event=>{
 const picker=event.target;
 if(!picker.value||picker.disabled)return;
 const [i,j]=picker.value.split(',').map(Number);
 picker.value='';
 const from=plan.points[selected],to=lines[i].points[j];
 if(!from?.name||!to?.name||i===active)return;
 const xy=p=>local([p.lon,p.lat]),same=(p,q)=>{
   const [x,z]=xy(p),[a,b]=xy(q);return Math.hypot(x-a,z-b)<=25
 };
 if(same(from,to))return hint('These stations already share a junction.');
 if(lines.some(l=>{
   const named=l.points.filter(p=>p.name);
   if(l.loop&&named.length)named.push(named[0]);
   return named.some((p,k)=>k&&((same(p,from)&&same(named[k-1],to))||(same(p,to)&&same(named[k-1],from))))
 }))return hint('A direct connection already exists.');
 resetCut();
 edit(()=>{
   const colour=colours.find(c=>!lines.some(l=>l.colour===c))||colours[lines.length%colours.length];
   const name='Link '+(lines.length+1);
   plan={name,colour,loop:false,points:[{...from},{...to}]};
   active=lines.push(plan)-1;selected=0;actionPoint=null;at=0;dir=1
 });
 angle(0,0);fit(points);setTool('move');panel(false);
 hint('Linked '+from.name+' and '+to.name+'. Undo removes only this link.')
};
let destinations=[],destinationState='';
function extendChoices(){
 const select=$('extend');
 select.hidden=plan.loop;
 if(plan.loop)return;
 select.disabled=plan.points.length>=250||allPoints.length>=maxHandles;
 const choices=window.GumpiGeography.island.places.map(([name,[lon,lat]])=>({name,lon,lat,depth:plan.points.at(-1)?.depth??0}));
 const labels=choices.map(p=>p.name+' · town centre');
 for(const l of lines)if(l!==plan)for(const {lon,lat,depth,name} of l.points)if(name){
   choices.push({lon,lat,depth,name});labels.push(l.name+' · '+name)
 }
 destinations=choices;
 const key=JSON.stringify(labels);
 if(key===destinationState)return;
 destinationState=key;
 select.replaceChildren(new Option('Add a town or station…',''),...labels.map((label,i)=>new Option(label,String(i))))
}
$('extend').onchange=()=>{
 const select=$('extend'),target=destinations[select.value];select.value='';
 if(!target||plan.loop||select.disabled)return;
 const [x,z]=local([target.lon,target.lat]);
 if(points.some(p=>Math.hypot(p.x-x,p.z-z)<2))return hint('That location is already on this line. Use Close loop to return to the start.');
 edit(()=>{selected=plan.points.push({...target})-1;actionPoint=plan.points[selected];at=0;dir=1});
 fit();setTool('move')
};
$('lineName').onchange=()=>edit(()=>{plan.name=$('lineName').value.trim()||'Line '+(active+1)});
$('colour').onchange=()=>edit(()=>{plan.colour=$('colour').value});
const signed=n=>(n>0?'+':'')+n;
function showLevel(p){
 $('level').value=$('depth').value=-p.depth;
 $('metres').textContent=(p.levelSet?'Trial':'Provisional')+' · '+signed(-p.depth)+' m MSL'
}
function controls(){
 $('editCruise').hidden=!!plan.amity||digging||$('flowLesson').open;
 $('play').hidden=$('speed').hidden=!!plan.amity&&!digging||$('flowLesson').open;
 if(!$('moretonBuilder').hidden)syncMoreton();
 lineControls();
 pointActions();
 if(digging)updateProgress();
 $('undo').disabled=!undo.length;$('redo').disabled=!redo.length;
 const p=plan.points[selected],n=plan.points.length;
 $('branch').hidden=!p?.name;
 $('branch').disabled=lineCount(lines)>=maxLines||allPoints.length>=maxHandles;
 stationChoices();linkChoices();extendChoices();
 $('edit').hidden=!p;$('loop').checked=plan.loop;$('loop').disabled=n<3;
 $('fit').disabled=!allPoints.length;$('fit').textContent=lines.length>1?'Fit all':'Fit route';$('play').disabled=!route.length;$('speed').disabled=!route.length;
 $('length').textContent=distance(route.length);
 const count=plan.points.filter(v=>v.name).length;
 $('count').textContent=count+' station'+(count===1?'':'s');
 $('depthRange').textContent=n?signed(-Math.max(...points.map(p=>p.d)))+' to '+signed(-Math.min(...points.map(p=>p.d)))+' m':'';
 $('play').textContent=run&&route.length?'Ⅱ Pause':digging?'▶ Dig':'▶ Play';
 $('scale').textContent='Height ×'+exag;$('scale').hidden=$('depthLegend').hidden=!pitch;
 $('sat').setAttribute('aria-pressed',sat&&!offshore);$('geo').setAttribute('aria-pressed',!sat&&!offshore);$('credit').hidden=!sat||offshore;
 $('tilt').setAttribute('aria-pressed',!!pitch);$('tilt').textContent=pitch?'Top down':'View 3D';$('mapKind').value=kindNow();
 if(!p)return;
 const model={'One Mile':'one','Junner Street':'junner','Mallon Street Park & Ride':'north','Mallon Street North':'north','Mallon Street South':'south'}[p.name];
 $('sevenMilePlan').hidden=p.name!=='7-Mile';
 $('stationModel').hidden=!model;
 if(model){
   const mallon=model==='north'||model==='south';
   $('stationModel').href=mallon?'gumpi-access.html?lot='+(model==='south'?'mallon':model)+'#stations':'gumpi-stations.html?site='+model;
   $('stationModel').textContent=mallon?'Compare Mallon stations →':'Open '+p.name+' in 3D →'
 }
 const number=plan.points.slice(0,selected+1).filter(v=>!!v.name===!!p.name).length;
 $('kind').textContent=(p.name?'Station':'Bend')+' · '+number+' / '+(p.name?count:n-count);
 $('remove').textContent=p.name?'Delete station':'Delete bend';
 $('name').hidden=!p.name;$('name').value=p.name;
 $('convert').textContent=p.name?'Make bend':'Make station';
 showLevel(p);
}
// The service comparison reads the same centreline as the depth profile.
// Scenario controls are local to this session and never rewrite a shared line.
let podCount=0,stationKey='',cruise=$('cruise').valueAsNumber;
const serviceFields=['people','seats','empty','rider','cruise','regen','rolling','aux'];
let podJourney;
function podResults(){
 $('service').hidden=$('showPods').disabled=!!plan.amity;
 $('showPods').title=plan.amity?'Choose a passenger line to run pods':'';
 if(plan.amity){
   $('service').open=false;podJourney=null;podCount=0;return
 }
 const stops=route.points.filter(p=>p.name);
 const key=JSON.stringify([active,...stops.map(p=>p.name)]);
 if(key!==stationKey){
   stationKey=key;
   for(const id of ['pickup','dropoff']){
     const target=$(id),old=target.selectedOptions[0]?.text;
     target.replaceChildren(...stops.map((p,i)=>new Option(stops.some((a,j)=>j!==i&&a.name===p.name)?p.name+' · stop '+(i+1):p.name,String(i))));
     const prior=Array.from(target.options).findIndex(o=>o.text===old);
     const preferred=id==='pickup'?stops.findIndex(p=>p===points[cut.index]||cut.index<0&&p.name.startsWith('Mallon Street')):stops.findIndex(p=>p.name==='Junner Street');
     target.selectedIndex=prior>=0?prior:preferred>=0?preferred:Math.min(stops.length-1,id==='pickup'?0:1);
   }
 }
 const size=+$('podLength').value,bend=tightestBend(route);
 const fit=podBend(size,bend);
 $('podCurve').textContent=fit?'At '+bend.toFixed(1)+' m radius, the body swings '+Math.round(1000*Math.max(fit.inner,fit.outer))+' mm beyond its straight path. '+(fit.gap>=0?'Radial gap ':'Overlap ')+Math.round(1000*Math.abs(fit.gap))+' mm.':Number.isFinite(bend)?'Bend too tight for this comparison.':'Add a bend to compare lengths.';
 const valid=serviceFields.every(id=>$(id).validity.valid);
 const settings=Object.fromEntries(serviceFields.map(id=>[id,$(id).valueAsNumber]));
 if($('cruise').validity.valid)cruise=settings.cruise;
 $('editCruise').textContent='Pod cruise · '+cruise+' km/h';
 const estimate=preset=>service(route,stops[$('pickup').value],stops[$('dropoff').value],{...settings,...preset,speed:settings.cruise});
 const result=valid&&estimate();
 const previous=podJourney;
 podJourney=result||null;
 if(podJourney){
   const same=previous&&['start','dir','loaded'].every(k=>previous[k]===result[k]);
   result.elapsed=same?previous.elapsed*result.timing.cycle/previous.timing.cycle:0;
 }
 $('swapPods').disabled=stops.length<2;
 $('podPath').textContent=!podJourney?'':route.loop?'Pods take the shorter way around the loop and turn back at the drop-off.':'Pods run between the two selected stations and return to the pickup.';
 $('podSizes').hidden=!result;
 $('podRows').replaceChildren();
 if(result)for(const length of [3,4.5,6]){
   const chosen=length===size,preset=chosen?settings:sizes[length];
   const trial=chosen?result:estimate(preset);
   const tr=$('podRows').insertRow();
   if(chosen)tr.setAttribute('aria-current','true');
   for(const value of [length+' m',preset.seats,trial.runs,trial.kWh.toFixed(2)])tr.insertCell().textContent=value;
 }
 const out=$('podOutput');
 out.replaceChildren();
 podCount=result?.runs?Math.min(result.runs,$('visualPods').value==='auto'?4:+$('visualPods').value):0;
 $('podPreview').hidden=!podCount;
 $('podPreview').href='gumpi-stations.html?site=junner&view=train&length='+size+'&pods='+podCount;
 if(!result){$('podNow').textContent='';out.textContent=valid?'Choose two different stations on this line.':'Check the highlighted inputs.';return}
 if(!podCount)$('podNow').textContent='No request · 0 km/h';
 const row=(label,value)=>{
   const el=document.createElement('div'),b=document.createElement('b');
   el.className='between';b.textContent=value;el.append(label,b);out.append(el)
 };
 const energy=x=>x.toFixed(2)+' kWh';
 const duration=seconds=>{
   const s=Math.round(seconds);
   return (s>=60?Math.floor(s/60)+' min ':'')+s%60+' s'
 };
 row('Express ride',duration(result.timing.ride));
 row('Peak speed',Math.round(result.timing.peak*36)/10+' km/h');
 row('Round trip with stops',duration(result.timing.cycle));
 row('Pod trips',String(result.runs));
 row('Departures · up to 4',String(result.waves));
 row('Distance per rider',distance(result.loaded));
 row('Empty running',distance(result.emptyKm*1000));
 row('Mass moved',result.tonneKm.toFixed(2)+' t·km');
 row('On demand',energy(result.kWh));
 row('Four per departure',energy(result.fixed));
 row('Difference',energy(result.fixed-result.kWh));
 if(settings.people)row('Per person',Math.round(result.kWh*1000/settings.people)+' Wh');
}
$('service').oninput=e=>{
 if(e.target===$('podLength')){
   const preset=sizes[e.target.value];
   $('empty').value=preset.empty;$('seats').value=preset.seats
 }
 podResults();refresh()
};
$('swapPods').onclick=()=>{
 const a=$('pickup'),b=$('dropoff');
 [a.value,b.value]=[b.value,a.value];
 podResults();refresh()
};
// Map playback modes share one overlay. Native details, keyboard and toolbar
// changes must agree, including when the browser coalesces toggle events.
function syncPlayback(){
 const flowing=$('flowLesson').open,pods=$('service').open;
 $('play').hidden=$('speed').hidden=flowing||!!plan.amity&&!digging;
 $('editCruise').hidden=flowing||digging||!!plan.amity;
 $('showPods').setAttribute('aria-pressed',pods);
 $('showFlow').setAttribute('aria-pressed',flowing);
 const url=new URL(location.href),prior=url.searchParams.get('service');
 const mode=digging?'excavate':flowing?'flow':pods?'pods':null;
 if(mode)url.searchParams.set('service',mode);
 else if(['excavate','lining','flow','pods'].includes(prior))url.searchParams.delete('service');
 if(digging&&route.loop&&cut.hub)url.searchParams.set('drive',$('launchMode').value);
 else url.searchParams.delete('drive');
 if(url.href!==location.href)history.replaceState(history.state,'',url);
 old=0;refresh()
}
function activatePods(){
 beach.close();setExcavation(false);$('service').open=true;syncPlayback()
}
$('service').addEventListener('toggle',()=>{
 if($('service').open)activatePods();else syncPlayback()
});
$('flowLesson').addEventListener('toggle',()=>{
 if($('flowLesson').open){$('service').open=false;setExcavation(false)}
 syncPlayback()
});
function openService(){
 if(plan.amity)return hint('Select a passenger line for pod trips.');
 activatePods();panel(true);$('service').scrollIntoView({block:'start'})
}
$('showPods').onclick=openService;
$('editCruise').onclick=()=>{openService();$('cruise').focus()};
const water=attachWater({
 routes:()=>traces,show:()=>panel(true),refresh:()=>refresh(),
 focus:(...bounds)=>{angle(0,0);frameArea(...bounds);panel(false)},
 fit:()=>{island();panel(false)}
});
const beach=attachLesson({
 routes:()=>traces,show:()=>panel(true),refresh:()=>start(),
 fit:()=>{island();panel(false)},
 zoom:c=>{
   if(c.best&&c.best.max<=1000){chooseLine(c.best.i);select(c.best.j)}
   const refs=c.refs;angle(0,0);
   const mid=k=>refs.reduce((sum,p)=>sum+p[k],0)/refs.length;
   frameArea(mid('x'),mid('z'),1050,1200);panel(false)
 }
});
function retrace(){
 mint=plan.colour;
 traces=lines.map(l=>{
   const r=trace(T,l);
   return {...r,name:l.name,colour:l.colour,amity:l.amity,points:r.anchors.map((p,i)=>({...p,name:l.points[i].name,levelSet:l.points[i].levelSet}))}
 });
 route=traces[active];points=route.points;allPoints=traces.flatMap(t=>t.points);
 const axis=route.loop&&plan.name==='Dunwich'?(southYard?mallonSouthAxis:mallonAxis)(T,plan):null;
 cut=excavationPath(route,southYard?axis?.at:null,southYard?null:axis?.at);
 $('alignmentInfo').hidden=!(alignment&&axis&&cut.hub);
 if(!$('alignmentInfo').hidden)$('alignmentInfo').textContent=alignmentName[alignment]+' · '+distance(route.length)+'. '+
   (alignment==='shared-north'?'Drag the loop stop or a bend. Select the Bummiera line or Airport line to adjust its approach. ':'Drag a stop or bend to test a change. ')+
   'Use as draft updates the line in the yard.';
 showBendRadius();podResults();beach.rebuild();water.rebuild();
 if(digging){run=false;dug=Math.min(dug,route.length);prepareCut();syncPlayback()}
 at=clamp(at,0,route.length);updateTakeoff();refresh(true)
}
function showBendRadius(){
 const bend=tightestBend(route);
 $('bendCheck').hidden=!Number.isFinite(bend);
 if(Number.isFinite(bend)){
   $('bendCheck').textContent='Min. radius ≈ '+Math.round(bend)+' m';
 }
}
function refresh(mesh=false){dirty=true;geometry||=mesh;start()}
function start(){if(!frame&&!document.hidden&&!$('amityStudy').open)frame=requestAnimationFrame(draw)}
function resize(){
 const resized=w!==stage.clientWidth||h!==stage.clientHeight;
 w=stage.clientWidth;h=stage.clientHeight;tools.free();const d=Math.min(2,devicePixelRatio);
 for(const c of [map,ctx]){c.canvas.width=w*d;c.canvas.height=h*d;c.setTransform(d,0,0,d,0,0)}
 if(resized&&offshore)openSea();
 else if(resized&&digging&&cut?.hub&&route.loop&&!yaw&&!pitch)fit(points);
 else if(resized)framed?.();
 refresh(true);
 // Paint at once, or a turned phone flashes an empty map.
 if(resized&&route){cancelAnimationFrame(frame);draw(performance.now())}
}
// The last place the map was asked to show. A turned phone, a card that opens or full
// screen shows it again at the new size, until someone moves the map themselves.
let framed=null;
function focus(x,z){cx=clamp(x,min[0],max[0]);cz=clamp(z,min[1],max[1]);refresh()}
function frameArea(x,z,width,height){framed=()=>place(x,z,width,height);framed()}
function place(x,z,width,height){
 const roomy=w>550,clear=clearMap();
 const spaceX=Math.max(110,w-(clear?48:roomy?205:118)),spaceY=Math.max(130,h-(clear?64:roomy?205:247));
 scale=clamp(Math.min(spaceX/width,spaceY/height),.002,6);
 focus(x,z);refresh(true)
}
function fit(area=allPoints){
 if(!area.length)return;
 const xx=area.map(p=>p.x),zz=area.map(p=>p.z),depths=area.map(p=>p.d);
 const dx=Math.max(...xx)-Math.min(...xx),dz=Math.max(...zz)-Math.min(...zz);
 const a=Math.abs(Math.cos(yaw)),b=Math.abs(Math.sin(yaw)),c=Math.cos(pitch),s=Math.sin(pitch);
 const xx0=(Math.max(...xx)+Math.min(...xx))/2,zz0=(Math.max(...zz)+Math.min(...zz))/2;
 const top=Math.min(0,...depths),bottom=Math.max(0,...depths),lift=(top+bottom)*exag*s/2;
 if(area===points&&digging&&cut?.hub&&route.loop&&!yaw&&!pitch&&!$('progress').hidden&&!clearMap()){
   // Keep the loop clear of the two rows of controls and the live totals.
   const box=$('progress'),beside=w>=800;
   const left=beside?box.offsetLeft+box.offsetWidth+38:56,right=86;
   const top=128,bottom=beside?62:h-box.offsetTop+36;
   const width=w-left-right,height=h-top-bottom;
   if(width>100&&height>100){
     scale=clamp(Math.min(width/Math.max(155,dx),height/Math.max(150,dz)),.002,6);
     framed=null;focus(xx0-(left-right)/(2*scale),zz0-(top-bottom)/(2*scale));refresh(true);return
   }
 }
 frameArea(xx0+lift*Math.sin(yaw)/c,zz0+lift*Math.cos(yaw)/c,Math.max(155,dx*a+dz*b),Math.max(150,(dz*a+dx*b)*c+(bottom-top)*exag*s))
}
function angle(turn,tilt){
 yaw=turn*rad;pitch=tilt*rad;$('turn').value=turn;$('pitch').value=tilt;view.classList.toggle('tilted',!!(yaw||pitch));
 $('north').style.transform='rotate('+Math.atan2(Math.sin(yaw),Math.cos(yaw)*Math.cos(pitch))/rad+'deg)';refresh();controls()
}
function leaveSea(){
 offshore=false;$('coast').setAttribute('aria-pressed','false');$('openSea').hidden=true;
 $('seaCredit').hidden=true;$('credit').hidden=!sat;
 $('sat').setAttribute('aria-pressed',sat);$('geo').setAttribute('aria-pressed',!sat)
}
function openSea(){
 showMoreton(false);
 offshore=true;angle(0,0);panel(false);
 $('coast').setAttribute('aria-pressed','true');$('openSea').hidden=false;
 $('sat').setAttribute('aria-pressed','false');$('geo').setAttribute('aria-pressed','false');
 $('seaCredit').hidden=false;$('credit').hidden=true;
 const [east,south]=local(lookout);
 frameArea(east+20600,south-18200,w<550?55000:62000,w<550?60000:64000);
 if(!seabedData)import('./offshore-depth.js').then(module=>{seabedData=module;refresh()}).catch(()=>hint('Seabed grid unavailable. The route editor is still available.'));
}
$('coast').onclick=()=>offshore?island():openSea();
function island(){
 showMoreton(false)
 // A phone keeps room at the top for the Amity pin.
 if(clearMap())regionalFrame(...local([153.47,-27.565]),17700,40200,30,70)
 else{leaveSea();angle(0,0);frameArea(...local([153.47,-27.565]),17700,40200)}
}
const placeList=[...moretonPlaces,
 {name:'Amity Village · Library',lon:153.440776603,lat:-27.39541265,group:'Amity options',source:'spoil.html#amity'},
 ...Object.entries(layouts).map(([key,{centre:[lon,lat]}])=>({name:yardNames[key],lon,lat,group:'Amity options',source:'spoil.html#amity'}))]
const getPlace=()=>placeList[Number($('moretonPlace').value)]
function regionalFrame(x,z,width,height,bottom=67,room=22){
 leaveSea();angle(0,0)
 // Reserve space above Cape Moreton for both toolbars and below the island for the compass.
 // Where nothing floats over the map, only the key at the bottom needs room.
 framed=()=>{
  const clear=clearMap(),top=!clear?lid()+34:tools.open?Math.max(room,64):room,low=!clear?bottom:bottom>100?h-tools.room.low+46:Math.min(bottom,42)
  scale=clamp(Math.min(Math.max(110,w-(clear?72:115))/width,Math.max(110,h-top-low)/height),.002,6)
  focus(x,z-(top-low)/(2*scale));refresh(true)
 }
 framed()
}
function wholeIsland(){regionalFrame(...local([153.415,-27.19]),13200,39200)}
function showMoreton(show){
 $('moretonBuilder').hidden=!show
 $('moreton').setAttribute('aria-pressed',show)
 if(show){$('panel').scrollTop=0;syncMoreton()}
 refresh()
}
function syncMoreton(){
 const p=getPlace()
 if(!p)return
 const {empty,canStart,canAdd,full}=moretonOptions(lines,active)
 $('moretonSource').href=p.source
 $('moretonAdd').disabled=!canAdd||digging
 $('moretonNew').disabled=!canStart||digging
 $('moretonNew').textContent=empty>=0&&empty!==active?'Use empty line':'Start new line'
 const stops=plan.points.filter(p=>p.name).length
 const message=digging?'Leave excavation to edit.':full?'This network has reached its point limit.':
   canAdd?plan.name+' · '+stops+(stops===1?' stop · ':' stops · ')+distance(route.length):
   canStart?plan.name+' stays as drawn. Choose “'+$('moretonNew').textContent+'” to begin here.':
   'All '+maxLines+' lines are in use. Select an open Mulgumpin line or an empty line below.'
 $('moretonStatus').textContent=lineCount(lines)+(lineCount(lines)===1?' line. ':' lines. ')+message
}
$('moretonKind').replaceChildren(...['All places',...new Set(placeList.map(p=>p.group))].map(name=>new Option(name,name)))
$('moretonKind').onchange=()=>{
 const group=$('moretonKind').value
 $('moretonPlace').replaceChildren(...placeList.flatMap((p,i)=>group==='All places'||group===p.group?[new Option(p.name,String(i))]:[]))
 syncMoreton();refresh()
}
$('moretonPlace').onchange=()=>{syncMoreton();refresh()}
function openMoreton(startup=false){
 if(!startup||!shared)wholeIsland()
 showMoreton(true);setTool('move')
 if(!startup)panel(true)
 else if(modeQuery.matches)hint('Tap Moreton to choose a place.')
}
$('moreton').onclick=()=>openMoreton()
$('moretonClose').onclick=()=>{showMoreton(false);panel(false)}
$('moretonFit').onclick=()=>{wholeIsland();panel(false)}
$('moretonNetwork').onclick=showNetwork
function showNetwork(){
 showMoreton(false);setTool('move');panel(false)
 // Frame the two islands even before the first stop, plus any further
 // points in the current network. No line or camera preset is loaded.
 const area=allPoints.map(p=>[p.x,p.z])
 area.push(local([153.35,-27.01]),local([153.58,-27.76]))
 const xx=area.map(p=>p[0]),zz=area.map(p=>p[1])
 const left=Math.min(...xx),right=Math.max(...xx),top=Math.min(...zz),bottom=Math.max(...zz)
 regionalFrame((left+right)/2,(top+bottom)/2,right-left,bottom-top)
}
$('moretonFind').onclick=()=>{
 const p=getPlace()
 leaveSea();angle(0,0);frameArea(...local([p.lon,p.lat]),1850,1850);panel(false)
}
$('moretonNew').onclick=()=>{
 const {empty,name,canStart}=moretonOptions(lines,active)
 if(!canStart||digging)return
 if(empty>=0)chooseLine(empty)
 else newLine(null,name)
 setTool('move');panel(true)
}
$('moretonAdd').onclick=()=>{
 if($('moretonAdd').disabled)return
 const {name,lon,lat}=getPlace(),[x,z]=local([lon,lat])
 if(points.some(p=>Math.hypot(x-p.x,z-p.z)<2)){
   $('moretonStatus').textContent='Already on this line. Use Close loop to return to the start.';return
 }
 const other=allPoints.find(p=>p.name&&Math.hypot(x-p.x,z-p.z)<2)
 const depth=other?.d??plan.points.at(-1)?.depth??14
 edit(()=>{selected=plan.points.push({lon,lat,name,depth})-1;actionPoint=plan.points[selected];at=0;dir=1})
 setTool('move');leaveSea();angle(0,0)
 if(points.length>1)fit(points);else if(lat< -27.37)frameArea(x,z,3600,4000);else wholeIsland()
 panel(false)
 hint('Added '+name+'. Check the trial level and route before costing.')
}
// At island scale the towns say where you are. Closer in, the stations do.
const towns=[['Amity',153.4405,-27.3985],['Point Lookout',153.5385,-27.4275],['Dunwich',153.4045,-27.4964]];
function townNames(){
 if(!tools.names||offshore||scale>.05)return;
 ctx.save();ctx.font='700 13px system-ui';ctx.textBaseline='middle';ctx.lineJoin='round';ctx.lineWidth=4;ctx.strokeStyle='#06202b';ctx.fillStyle='#fff';
 const used=[...busy,...pinBox?[pinBox]:[]];
 for(const [name,lon,lat] of towns){
   const [x,y]=cam.screen(...local([lon,lat])),wide=ctx.measureText(name).width;
   const spot=[...name==='Point Lookout'?[[x+12,y-14],[x+12,y+8]]:[],[x-12-wide,y],[x+14,y],[x-wide/2,y-20],[x-wide/2,y+20]]
     .find(([l,t])=>l>2&&l+wide<w-2&&t>10&&t<h-10&&!used.some(([a,b,c,d])=>l<c&&l+wide>a&&t-9<d&&t+9>b));
   if(!spot)continue;
   used.push([spot[0],spot[1]-9,spot[0]+wide,spot[1]+9]);ctx.strokeText(name,...spot);ctx.fillText(name,...spot)
 }
 ctx.restore()
}
// What the colours mean, for whatever is in the picture.
let busy=[],pinBox=null;
function mapKey(){
 const inside=({x,z})=>{const [a,b]=cam.screen(x,z);return a>0&&b>0&&a<w&&b<h};
 const rows=regionalView()?[]:traces.filter(t=>t.path.some((p,i)=>i%3===0&&inside(p))).map(t=>({colour:t.colour,text:t.name}));
 // The erosion control lines name their own stations. The rest of the drawing is here.
 if(amityShown()&&scale>.09&&[shorePath[0],shorePath[52],goneSpot].some(inside)){
   rows.push({colour:shoreColour,text:shoreName},{kind:'dot',colour:pumpColour,also:'#ffffff',text:'Pumps, running and waiting'},{kind:'area',colour:goneColour,text:'Beach gone since 2022'},{kind:'dot',colour:reefColour,text:'Row of reef, an idea'});
   if(amityHub==='both')rows.push({kind:'dash',colour:'#dfe9e7',text:'From '+yardNames.reserve})
 }
 // The Heights card is its own key until it is put away.
 return [...rows,...tools.open&&heights?.on?heights.key():[],...water.key(),...beach.key()]
}
function placeLabels(){
 const activePoint=getPlace()
 const taken=allPoints.filter(p=>p.name).map(p=>cam.screen(p.x,p.z))
 const kind=$('moretonKind').value
 const visible=!$('moretonBuilder').hidden
 map.save();map.font='600 12px system-ui';map.textAlign='center';map.textBaseline='middle'
 for(const place of [activePoint,...moretonPlaces]){
  if(!place||(!visible&&place.lat< -27.37))continue
  const chosen=visible&&activePoint===place
  if(!tools.names&&!chosen)continue
  if(visible&&kind!=='All places'&&kind!==place.group)continue
  const [x,y]=cam.screen(...local([place.lon,place.lat]))
  if(x<0||x>w||y<0||y>h||taken.some(([u,v])=>Math.abs(u-x)<146&&Math.abs(v-y)<32))continue
  taken.push([x,y])
  const colour=chosen?'#ffcc6a':'#f7f6eb'
  dot(map,x,y,chosen?6:3,colour,'#0b222c',1.5)
  const width=map.measureText(place.name).width+15
  const left=clamp(x-width/2,2,w-width-2)
  map.fillStyle='#09212bdb';map.fillRect(left,y-28,width,20)
  map.fillStyle=colour;map.fillText(place.name,left+width/2,y-18)
 }
 map.restore()
}
function frameTown(){
 if(pitch)frameArea(...local([153.40465,-27.4971]),1040,1180);
 else frameArea(...local([153.40455,-27.4964]),1040,1390)
}
function town(){showMoreton(false);leaveSea();angle(0,0);if(digging&&cut.hub&&route.loop)fit(points);else frameTown()}
$('town').onclick=town;$('island').onclick=island;$('fit').onclick=()=>{leaveSea();fit();panel(false)};
$('turn').oninput=$('pitch').oninput=()=>angle(+$('turn').value,+$('pitch').value);
$('north').onclick=()=>angle(0,+$('pitch').value);
$('tilt').onclick=()=>angle(+$('turn').value,pitch?0:43);
$('scale').onclick=()=>{exag=exag===6?1:exag===1?3:6;controls();refresh(true)};
$('surface').onchange=()=>refresh();
$('sat').onclick=()=>{leaveSea();sat=true;angle(+$('turn').value,0)};
$('geo').onclick=()=>{leaveSea();sat=false;controls();refresh()};
// Heights and flat ground. The card, the sums and the 1 MB grid load on the first press.
let heights,opening;
async function showHeights(want){
 leaveSea();panel(false);
 opening??=import('./heights-panel.js').then(m=>{
   heights=m.heightsLayer({view,refresh:()=>refresh(),hint,
     frame(x,z,size,card){
       // The card has just taken part of the screen on a phone.
       if(w!==stage.clientWidth||h!==stage.clientHeight)resize();
       frameArea(x,z,size,size);if(clearMap())return;framed=null;
       // Centre it in the part of the map the card leaves free.
       const wide=w-card.offsetWidth>420,m=project();
       const [a,b]=m.ground(wide?(card.offsetLeft+card.offsetWidth+w-60)/2:w/2,wide?h/2:(card.offsetTop+110)/2);
       focus(cx+x-a,cz+z-b)
     },
     lines:(x,z)=>traces.filter(t=>t.path.length>1).map(t=>({name:t.name,away:Math.min(...t.path.map(p=>Math.hypot(p.x-x,p.z-z)))})).sort((a,b)=>a.away-b.away)});
   heights.onTurn(on=>{$('heights').setAttribute('aria-pressed',on);$('mapKind').value=kindNow();profile()})
 }).catch(()=>{opening=null;hint('Heights did not load. Check your connection and try again.')});
 await opening;return heights?.show(want)
}
$('heights').onclick=()=>showHeights();
// The same four choices as one menu, for a phone.
const kindNow=()=>heights?.on?'heights':pitch?'tilt':sat?'sat':'geo';
$('mapKind').onchange=async()=>{
 const kind=$('mapKind').value;
 if(heights?.on&&kind!=='heights')await showHeights(false);
 if(kind==='heights'){angle(0,0);await showHeights(true)}
 else if(kind==='tilt')angle(+$('turn').value,43);
 else{angle(0,0);$(kind).click()}
 $('mapKind').value=kindNow()
};
function project(){return projection(cx,cz,w/2,h/2,scale,yaw,pitch,exag)}
function zoom(k,x=w/2,y=h/2){
 framed=null;
 const [a,b]=project().ground(x,y);scale=clamp(scale*k,.002,16);
 const [u,v]=project().ground(x,y);focus(cx+a-u,cz+b-v);refresh(true)
}
$('in').onclick=()=>zoom(1.65);$('out').onclick=()=>zoom(1/1.65);
pad.onwheel=e=>{e.preventDefault();zoom(Math.exp(-clamp(e.deltaY*(e.deltaMode?15:1)*.00165,-.65,.65)),e.offsetX,e.offsetY)};
function setTool(name){
 tool=name;
 for(const b of $('editTools').children)b.setAttribute('aria-pressed',b.dataset.tool===tool);
 view.classList.toggle('adding',tool!=='move');
 pad.style.cursor=tool==='move'?'grab':'crosshair';
 hint(tool==='move'?'':(plan.loop?'Tap near the line to insert a ':'Tap to extend the line with a ')+(tool==='stop'?'station':'bend'),true)
}
for(const b of $('editTools').children)b.onclick=()=>setTool(b.dataset.tool);
for(const b of document.querySelectorAll('[data-edit]'))b.onclick=()=>{panel(false);setTool(b.dataset.edit)};
$('clear').onclick=()=>{
 resetCut();
 if(lines.length>1){
   edit(()=>{lines.splice(active,1);active=Math.min(active,lines.length-1);plan=lines[active];selected=plan.points.length?0:-1;at=0;dir=1});
   setTool('move');hint('Line removed. Undo restores it.');return
 }
 edit(()=>{plan.points=[];plan.loop=false;selected=-1;at=0;dir=1});
 setTool('stop');panel(false);hint('Tap the map to place your first station. Undo restores your route.',true)
};
$('demo').onclick=()=>{
 // Never paste a sample over the visitor’s active line. Open the working
 // loop when it exists, otherwise add the current reference as a new line.
 const loop=gumpiLoop();
 const existing=lines.findIndex(l=>l.name===loop.name||l.loop&&['One Mile','Junner Street'].every(name=>l.points.some(p=>p.name===name)));
 if(existing>=0){if(active!==existing)chooseLine(existing)}
 else{
   if(lineCount(lines)>=maxLines||allPoints.length+loop.points.length>maxHandles)return hint('There is no room for another line. View the original V11 copy to see the loop.');
   resetCut();edit(()=>{plan=loop;active=lines.push(plan)-1;selected=0;at=0;dir=1})
 }
 angle(0,0);fit(points);setTool('move');panel(false)
};
$('loop').onchange=()=>{edit(()=>plan.loop=$('loop').checked);setTool('move')};
$('play').onclick=()=>{if(digging)return toggleCut();run=!run;old=0;controls();start();panel(false)};
$('speed').onclick=()=>{speed=speed===1?3:speed===3?10:1;$('speed').textContent='Time '+speed+'×';refresh()};
$('convert').onclick=()=>edit(()=>{const p=plan.points[selected];p.name=p.name?'':'Station '+(selected+1)});
$('name').onchange=()=>edit(()=>{plan.points[selected].name=$('name').value.trim()||'Station '+(selected+1)});
let depthStart;
function setDepth(value){
 const input=$('depth'),depth=clamp(Math.round(value),-input.max,-input.min),p=plan.points[selected];
 if(p.depth===depth&&p.levelSet)return;
 p.depth=depth;p.levelSet=true;showLevel(p);retrace();
 $('depthRange').textContent=signed(-depth)+' m'
}
$('depth').oninput=()=>{
 depthStart??=snapshot();setDepth(-$('depth').value)
};
$('depth').onchange=()=>{if(depthStart)remember(depthStart);depthStart=null};
function cancelLevel(d){
 const p=plan.points[selected];
 p.depth=d.depth;
 if(!JSON.parse(d.before).lines[active].points[selected].levelSet)delete p.levelSet;
 showLevel(p);retrace()
}
function enterLevel(n){
 const before=snapshot();setDepth(-n);remember(before)
}
$('zero').onclick=()=>enterLevel(0);
$('level').onchange=()=>{
 const n=$('level');
 if(n.value===''||!n.validity.valid){showLevel(plan.points[selected]);hint('Use whole metres between −100 and +300.');return}
 enterLevel(n.valueAsNumber)
};
$('remove').onclick=()=>edit(()=>{
 actionPoint=null;
 plan.points.splice(selected,1);selected=Math.min(selected,plan.points.length-1);
 if(plan.points.length<3)plan.loop=false
});
function select(i,centre=false){
 selected=i;actionPoint=plan.points[i];controls();refresh();
 if(centre&&points[i])focus(points[i].x,points[i].z)
}
$('prev').onclick=()=>select((selected-1+points.length)%points.length,true);
$('next').onclick=()=>select((selected+1)%points.length,true);
function nearestLine(path,screen,x,y){
 const tunnel=nearest(path,screen,x,y,true);
 if(!pitch||!$('surface').checked)return tunnel;
 const surface=nearest(path,screen,x,y);
 return surface.distance<=tunnel.distance?surface:tunnel
}
function add(x,y){
 if(plan.points.length>=250||allPoints.length>=maxHandles)return hint('Limit reached. Each line supports 250 points and each concept supports '+maxHandles+'.');
 const m=project(),near=nearestLine(route.path,m.screen,x,y);
 if(!$('moretonBuilder').hidden&&!plan.points.some(onMoretonMap)&&!moretonOptions(lines,active).canAdd){
   const [lon,lat]=lonLat(m.ground(x,y))
   if(onMoretonMap({lon,lat}))return hint('Choose Moreton and start a new line before adding a point here.')
 }
 const snap=near.distance<12;
 const i=(plan.loop||snap)?near.index:points.length;
 const before=points[i-1],after=points[i%points.length];
 const depth=snap?Math.round(near.point.d):before&&after&&(plan.loop||i<points.length)?Math.round((before.d+after.d)/2):before?.d??0;
 const [a,b]=snap?[near.point.x,near.point.z]:m.ground(x,y),[lon,lat]=lonLat([a,b]);
 if(a<min[0]||a>max[0]||b<min[1]||b>max[1])return hint('Place points inside the regional study area.');
 if(points.some(p=>Math.hypot(p.x-a,p.z-b)<2))return hint('Choose a spot farther from the existing point.');
 edit(()=>{
   selected=i;plan.points.splice(i,0,{lon,lat,depth,name:tool==='stop'?'Station '+(1+plan.points.filter(p=>p.name).length):''});
   actionPoint=plan.points[i]
 });
 if(plan.loop)setTool('move');else hint('Tap again to extend. Choose Move to finish.',true)
}
let drag,pinch,labels=[];
const fingers=new Map();
const regionalView=()=>offshore&&scale<.014;
function hit(x,y){
 if(tool==='move'){
   const label=labels.find(t=>x>=t.x&&x<=t.x+t.w&&Math.abs(y-t.y)<=14);
   if(label)return {i:label.i}
 }
 const m=project();let best=(matchMedia('(pointer:coarse)').matches?24:16),result={i:-1};
 points.forEach((p,i)=>{
   if(regionalView()&&p.x<19000)return;
   const pixelsPerMetre=scale*exag*Math.sin(pitch);
   for(const d of Math.abs(p.d)*pixelsPerMetre>10?[0,p.d]:[0]){
     const [a,b]=m.screen(p.x,p.z,d),dist=Math.hypot(a-x,b-y);
     if(dist<best){best=dist;result={i,vertical:d&&tool==='move'?pixelsPerMetre:0}}
   }
 });
 return result
}
function pinchState(){
 const [[x,y],[a,b]]=[...fingers.values()];
 return {x:(x+a)/2,y:(y+b)/2,d:Math.hypot(a-x,b-y)}
}
pad.onpointerdown=e=>{
 if(e.button!==0)return;
 panel(false);view.focus({preventScroll:true});
 const x=e.offsetX,y=e.offsetY;
 pad.setPointerCapture(e.pointerId);fingers.set(e.pointerId,[x,y]);
 if(fingers.size>1){
   if(drag?.i>=0)remember(drag.before);
   drag=null;pinch=pinchState();return
 }
 const {i:idx,vertical}=hit(x,y);
 if(idx>=0)select(idx);
 drag={x,y,i:idx,vertical,depth:points[idx]?.d,a:points[idx]?.x??cx,b:points[idx]?.z??cz,m:project(),before:snapshot(),moved:false}
};
pad.onpointermove=e=>{
 const x=e.offsetX,y=e.offsetY;
 if(!fingers.has(e.pointerId)){
   const target=hit(x,y);
   pad.style.cursor=target.vertical?'ns-resize':target.i>=0||tool==='move'?'grab':'crosshair';return
 }
 fingers.set(e.pointerId,[x,y]);
 if(fingers.size===2&&pinch){
   const p=pinchState(),q=project(),[a,b]=q.ground(pinch.x,pinch.y),[u,v]=q.ground(p.x,p.y);
   framed=null;focus(cx+a-u,cz+b-v);if(pinch.d>8&&p.d>8)zoom(p.d/pinch.d,p.x,p.y);
   pinch=p;return
 }
 if(!drag)return;
 const {m,i}=drag;
 if(!drag.moved&&Math.hypot(x-drag.x,y-drag.y)<4)return;
 drag.moved=true;
 if(drag.vertical){pad.style.cursor='ns-resize';setDepth(drag.depth+(y-drag.y)/drag.vertical);return}
 pad.style.cursor='grabbing';
 const [a,b]=m.ground(drag.x,drag.y),[u,v]=m.ground(x,y);
 if(i<0){framed=null;focus(drag.a+a-u,drag.b+b-v);return}
 const nx=clamp(drag.a+u-a,min[0],max[0]),nz=clamp(drag.b+v-b,min[1],max[1]);
 if(points.some((p,k)=>k!==i&&Math.hypot(p.x-nx,p.z-nz)<2))return;
 const [lon,lat]=lonLat([nx,nz]);
 const point=plan.points[i];
 if(plan.name==='Dunwich'&&point.name.startsWith('Mallon Street'))moveMallonStop(lines,point,lon,lat);
 else moveAmityPoint(lines,plan,point,{lon,lat},T);
 retrace();controls()
};
function finish(e){
 if(!fingers.delete(e.pointerId))return;
 const d=drag;drag=null;pinch=null;pad.style.cursor=tool==='move'?'grab':'crosshair';
 if(!d)return;
 if(d.i>=0){
   if(d.vertical&&e.type==='pointercancel')cancelLevel(d);
   remember(d.before);
 }else if(!d.moved&&e.type==='pointerup'){
   if(tool!=='move')return add(d.x,d.y);
   actionPoint=null;pointActions();
   const m=project();let best=14,id=-1;
   traces.forEach((t,i)=>{
     const dist=nearestLine(t.path,m.screen,d.x,d.y).distance;
     if(dist<best){best=dist;id=i}
     if(t.points.some(p=>{const [x,y]=m.screen(p.x,p.z,p.name?0:p.d);return Math.hypot(x-d.x,y-d.y)<11}))id=i
   });
   if(id>=0&&id!==active)chooseLine(id);
   else if(id<0)heights?.tap(...m.ground(d.x,d.y))
 }
}
pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=finish;
pad.oncontextmenu=e=>{
 const label=labels.find(t=>e.offsetX>=t.x&&e.offsetX<=t.x+t.w&&Math.abs(e.offsetY-t.y)<=14);
 const i=label?.i??hit(e.offsetX,e.offsetY).i;
 if(i<0)return;
 e.preventDefault();panel(false);setTool('move');select(i);view.focus({preventScroll:true})
};
window.onkeydown=e=>{
 if(document.querySelector('dialog[open]'))return;
 if(e.key==='Escape'){panel(false);setTool('move');return}
 if(e.target.matches('input,button,select,summary')||drag||profileDrag)return;
 if(e.target===view&&e.key==='Delete'&&!e.repeat&&plan.points[selected]){
   e.preventDefault();$('remove').click();return
 }
 if(e.key===' '){e.preventDefault();$($('flowLesson').open?'flowPlay':'play').click()}
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();$(e.shiftKey?'redo':'undo').click()}
 if(e.key==='+'||e.key==='=')zoom(1.5);if(e.key==='-')zoom(1/1.5)
};
function line(c,pts,colour,size,dash=[]){
 c.beginPath();for(const [x,y] of pts)c.lineTo(x,y);
 c.lineWidth=size;c.strokeStyle=colour;c.lineCap='round';c.lineJoin='round';c.setLineDash(dash);c.stroke();c.setLineDash([])
}
function dot(c,x,y,r,fill,stroke,width=2){
 c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=fill;c.fill();
 if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
}
const gold='#ffcf76',dark='#08202c';
let vertical,chartX,profileDrag;
const graph=chart.canvas;
// The top and bottom of the profile. With Heights on, the ground over the
// tunnel is part of the picture too. Levels count down from the sea.
function levels(){
 const over=heights?.ground?route.path.map(p=>-heights.ground.height(p.x,p.z)):null;
 return {over,lo:Math.min(-3,...points.map(p=>p.d),...over||[]),hi:Math.max(3,...points.map(p=>p.d))}
}
function profile(){
 chart.clearRect(0,0,540,142);
 $('cover').hidden=true;
 if(!route.length)return;
 const {over,...range}=levels(),lo=profileDrag?.lo??range.lo,hi=profileDrag?.hi??range.hi;
 chartX=at=>12+516*at/route.length;vertical=d=>12+114*(d-lo)/(hi-lo);
 const zero=vertical(0);
 const linePts=route.path.map(p=>[chartX(p.at),vertical(p.d)]);
 chart.beginPath();chart.moveTo(12,zero);for(const p of linePts)chart.lineTo(...p);
 chart.lineTo(528,zero);chart.closePath();chart.fillStyle='#123c46';chart.fill();
 if(over){
   const top=route.path.map((p,i)=>[chartX(p.at),vertical(over[i])]);
   chart.beginPath();chart.moveTo(12,vertical(hi)+8);for(const p of top)chart.lineTo(...p);
   chart.lineTo(528,vertical(hi)+8);chart.closePath();chart.fillStyle='#a07a4d80';chart.fill();line(chart,top,'#f2d7a0',3);
   const deep=Math.max(...route.path.map((p,i)=>p.d-over[i])),shallow=Math.min(...route.path.map((p,i)=>p.d-over[i]));
   $('cover').hidden=false;
   $('cover').textContent='Sandy line · the ground. This tunnel runs '+(shallow<0?'above the ground in places, and up to ':Math.round(shallow)+' to ')+Math.round(deep)+' m under it.'
 }
 line(chart,[[12,zero],[528,zero]],'#a4eaff',2,[7,6]);line(chart,linePts,mint,4);
 const handle=(p,i)=>dot(chart,chartX(p.at),vertical(p.d),i===selected?10:p.name?8:6,i===selected?gold:mint,dark);
 points.forEach(handle);
 if(route.loop)handle({at:route.length,d:points[0].d},0)
}
graph.onpointerdown=e=>{
 if(!route.length||profileDrag||drag||e.button!==0||!e.isPrimary)return;
 const rect=graph.getBoundingClientRect(),sx=rect.width/graph.width,sy=rect.height/graph.height;
 const x=e.clientX-rect.left,y=e.clientY-rect.top;
 let best=Infinity,i=0;
 function check(at,k){
   const dx=Math.abs(x-chartX(at)*sx),dy=y-vertical(points[k].d)*sy;
   const score=Math.hypot(dx,dy)<13?Math.hypot(dx,dy):13+dx;
   if(score<best){best=score;i=k}
 }
 points.forEach((p,k)=>check(p.at,k));
 if(route.loop)check(route.length,0);
 graph.setPointerCapture(e.pointerId);
 // Keep the graph in place until release, even when switching from a bend to a station.
 selected=i;
 const {lo,hi}=levels();
 profileDrag={id:e.pointerId,y:e.clientY,depth:points[i].d,lo,hi,
   pixels:(vertical(1)-vertical(0))*sy,before:snapshot(),moved:false};
 refresh()
};
graph.onpointermove=e=>{
 const d=profileDrag;
 if(d?.id!==e.pointerId)return;
 const dy=e.clientY-d.y;
 if(!d.moved&&Math.abs(dy)<3)return;
 d.moved=true;setDepth(d.depth+dy/d.pixels)
};
function finishProfile(e){
 const d=profileDrag;
 if(d?.id!==e.pointerId)return;
 profileDrag=null;
 if(e.type!=='pointerup')cancelLevel(d);
 if(!d.moved&&e.type==='pointerup')select(selected,true);
 else{remember(d.before);refresh()}
}
graph.onpointerup=graph.onpointercancel=graph.onlostpointercapture=finishProfile;
function backdrop(){
 cam=project();tools.key(mapKey());busy=covered();drawMap(map,w,h,scale,cam,sat&&!offshore,allPoints,onlineAerial,tools.names&&scale>.05);
 if(!offshore)heights?.draw(map,cam);
 if(offshore&&seabedData){
   map.save();map.transform(...cam.matrix);seabedData.seabed(map);map.restore();
   drawOffshore(map,cam,w,h,seabedData)
 }
 const regional=!offshore&&cz-h/scale<local([153.4,-27.363])[1]
 $('moretonCredit').hidden=!regional
 if(regional||!$('moretonBuilder').hidden&&!offshore)placeLabels()
 water.draw(map,cam,line,dot);
 if((digging||alignment&&plan.name==='Dunwich')&&cut.hub&&scale>.1){
   const historic=['north','shared-north','both'].includes(alignment);
   for(const boundary of [historic?north:mallonBlock,south]){
     const area=boundary.map(p=>cam.screen(...local(p))),chosen=(boundary===south)===cut.south;
     line(map,[...area,area[0]],chosen?gold:'#8edbd8',chosen?1.8:1.2,[5,4]);
     map.fillStyle=chosen?'#ffcc6324':'#8edbd818';map.fill()
   }
 }
 for(const t of traces){
   if(t===route)continue;
   const path=t.path.map(p=>cam.screen(p.x,p.z,p.d));
   if(regionalView()){line(map,path,t.colour,1.4);continue}
   line(map,path,'#052931a8',Math.max(11,scale*5+3));
   if(!scene)line(map,path,t.colour,6);
   for(const p of t.points){
     if(!p.name)continue;
     const a=cam.screen(p.x,p.z),b=cam.screen(p.x,p.z,p.d);
     line(map,[a,b],t.colour,2);dot(map,...a,7*dotSize(),dark,t.colour,3*dotSize())
   }
 }
 if(pitch&&$('surface').checked){
   const surface=route.path.map(p=>cam.screen(p.x,p.z));
   line(map,surface,'#052931de',8);line(map,surface,'#e0fff8',4.5)
 }
 const below=route.path.map(p=>cam.screen(p.x,p.z,p.d));
 $('world').style.visibility=regionalView()?'hidden':'';
 if(regionalView())line(map,below,mint,1.7);
 else{
   line(map,below,'#052931a8',Math.max(11,scale*5+3));
   if(!scene)line(map,below,mint,6)
 }
 scene?.setup(geometry?traces:null,w,h,cx,cz,scale,yaw,pitch,exag);
 geometry=false;
 const span=112/scale,base=10**Math.floor(Math.log10(span)),unit=base*(span/base>=5?5:span/base>=2?2:1);
 $('bar').style.width=unit*scale+'px';$('bar').textContent=distance(unit);
 profile()
}
// From far away the stations shrink, so forty of them never hide the island.
const dotSize=()=>clamp(scale/.05,.4,1);
function markers(p,faces){
 ctx.clearRect(0,0,w,h);labels=[];const size=dotSize();
 for(const face of faces){
   const done=[];
   for(const {p:node,distance} of face.trail){
     if(distance>face.distance)break;
     done.push(cam.screen(node.x,node.z,node.d))
   }
   const head=cam.screen(face.point.x,face.point.z,face.point.d);
   done.push(head);line(ctx,done,dark,6);line(ctx,done,gold,3.5);
   if(!scene)dot(ctx,...head,9,gold,dark,2)
 }
 const nodes=points.map((node,i)=>({node,i,xz:cam.screen(node.x,node.z),under:cam.screen(node.x,node.z,node.d)}));
 if(digging&&cut.marker){
   const {x,z,d}=cut.marker;
   nodes.push({node:{...cut.marker,name:cut.name},i:-1,xz:cam.screen(x,z),under:cam.screen(x,z,d)})
 }
 nodes.sort((a,b)=>Number(a.i!==selected)-Number(b.i!==selected)||Number(!!b.node.name)-Number(!!a.node.name));
 const cluster=scale<.065&&points.length>1;
 for(const {node,i,xz:[x,y],under:[a,b]} of nodes){
   if(x<-100||x>w+100||Math.max(b,y)<-40||Math.min(b,y)>h+40)continue;
   if(regionalView()&&node.x<19000)continue;
   const active=selected===i,col=active?gold:mint;
   if(!node.name&&!active&&size<.6)continue;
   if(Math.abs(b-y)>10){line(ctx,[[x,y],[a,b]],'#05212a',4);line(ctx,[[x,y],[a,b]],node.name?col:'#d4fff0',1.8,node.name?[]:[3,5]);dot(ctx,a,b,5,col,dark)}
   if(active)dot(ctx,x,y,16,'#ffcf7633',gold,1.5);
   dot(ctx,x,y,(node.name?10:5.5)*size,node.name?dark:'#effefa',node.name?col:dark,(node.name?3:2)*size);
   if(node.name)dot(ctx,x,y,4.1*size,col);
   if(!node.name&&!active||!tools.names&&!active)continue;
   if(cluster&&scale<.026&&route.length*scale<110)continue;
   const launch=digging&&cut.hub&&i===cut.index;
   if(launch)dot(ctx,x,y,15,'transparent',gold,2);
   const title=launch?cut.name+' · Start':(node.name||'Bend')+(active?' · '+signed(-node.d)+' m MSL':'');
   ctx.font='bold '+(w<480?12:13)+'px Segoe UI, sans-serif';ctx.textBaseline='middle';ctx.textAlign='center';
   const width=Math.min(218,Math.ceil(ctx.measureText(title).width)+20);
   if(!active&&cluster&&labels.length&&Math.hypot(x-labels[0].x,y-33-labels[0].y)<115)continue;
   // A label must never intercept a neighbouring point or its depth handle.
   const spots=[[x-width/2,y-33],[x-width-18,y],[x+18,y],[x-width/2,b+33],[x-width/2,y-51],[x-width/2,b+51]];
   let position=spots.find(([l,c])=>{
     const reserve=Math.abs(c-h/2)<85?(w<=535?57:72):5;
     if(l<5||l+width>w-reserve||c<14||c>h-14)return false;
     if(busy.some(([a,b,r,d])=>l<r+3&&l+width>a-3&&c-13<d+3&&c+13>b-3))return false;
     if(labels.some(t=>Math.abs(t.y-c)<30&&l<t.x+t.w+4&&l+width>t.x-4))return false;
     return !nodes.some(({xz,under})=>xz[0]>l-13&&xz[0]<l+width+13&&
       (Math.abs(xz[1]-c)<26||Math.abs(under[1]-c)<22))
   });
   // The point someone picked always keeps its name.
   if(!position&&active)position=[clamp(x-width/2,5,w-width-5),y-33];
   if(!position)continue;
   const [left,cy]=position;
   labels.push({x:left,y:cy,w:width,i});
   ctx.beginPath();ctx.roundRect(left,cy-13,width,26,8);ctx.fillStyle='#061925f5';ctx.fill();ctx.lineWidth=1;ctx.strokeStyle=col;ctx.stroke();
   ctx.fillStyle=active?gold:'#f4fcff';ctx.fillText(title,left+width/2,cy+.3,width-10)
 }
 if(p&&!scene&&!digging&&!regionalView())dot(ctx,...cam.screen(p.x,p.z,p.d),6,gold,dark);
}
// Show the published erosion control lines over every map, including a saved
// draft that predates them. They are never written into that draft.
const amityReference=hubStudies(T);
let amityHub='both';
const hubPanel=$('amityHubs');
function showHubs(choice){
 amityHub=choice;
 hubPanel.querySelector('span').innerHTML=hubButtons(choice);
 hubPanel.querySelector('p').innerHTML=hubNotes[choice]+' '+caution+' <a href="workforce.html#ideas">Bring your idea →</a>';
 dirty=true
}
hubPanel.onclick=e=>{
 const b=e.target.closest('[data-hub]');
 if(b){showHubs(b.dataset.hub);start()}
};
showHubs('both');
const amityShown=()=>!lines.some(l=>l.amity)&&!digging&&!regionalView();
function amityOverlay(){
 const pin=$('amityPin'),shown=amityShown();
 pinBox=null;
 const near=scale>.09,visible=amityReference.filter(s=>hubsFor(amityHub).includes(s.yard));
 hubPanel.hidden=true;
 if(!shown){pin.hidden=true;return}
 ctx.save();ctx.lineCap=ctx.lineJoin='round';
 for(const study of visible)for(const {path,colour} of study.routes){
   ctx.beginPath();for(const p of path)ctx.lineTo(...cam.screen(p.x,p.z,p.d));
   ctx.setLineDash([]);ctx.lineWidth=6;ctx.strokeStyle=dark;ctx.stroke();
   if(dashed(study.yard))ctx.setLineDash([9,8]);
   ctx.lineWidth=3.2;ctx.strokeStyle=colour;ctx.stroke()
 }
 ctx.setLineDash([]);
 // The shore line is an option beside both yards. Its caps, the row of reef and
 // the beach lost since 2022 show once you are close enough to read them.
 const spot=p=>cam.screen(p.x,p.z,p.d);
 drawShore(ctx,spot,{edge:dark,caps:near,beach:near,reef:near});
 const hub=study=>{const {x,z,d}=study.routes[0].path[0];return cam.screen(x,z,d)};
 // A plate keeps its first place unless another one is already there. Extra
 // plates, such as pump numbers, give way when nothing is free.
 const used=[];
 function plate(name,[u,v],colour,dy,extra=false){
   // The key already explains the extra ones.
   if(!tools.names||extra&&tools.keyed)return;
   const lines=twoLines(name,w>535),tall=10+16*lines.length;
   const wide=Math.max(...lines.map(t=>ctx.measureText(t).width))+18,clash=(l,t)=>used.some(([a,b,c,d])=>l<a+c+3&&a<l+wide+3&&t<b+d+3&&b<t+tall+3)||busy.some(([a,b,c,d])=>l<c+3&&a<l+wide+3&&t<d+3&&b<t+tall+3);
   let left=clamp(u-wide/2,6,w-wide-6),top=dy<0?v+dy-tall+26:v+dy;
   const free=[[left,top],[left,v-tall-12],[left,v+12],[clamp(u+12,6,w-wide-6),v-tall/2],[clamp(u-wide-12,6,w-wide-6),v-tall/2]].find(([l,t])=>!clash(l,t));
   if(free)[left,top]=free;else if(extra)return;
   used.push([left,top,wide,tall]);
   ctx.beginPath();ctx.roundRect(left,top,wide,tall,7);ctx.fillStyle=dark;ctx.fill();ctx.lineWidth=1.5;ctx.strokeStyle=colour;ctx.stroke();
   ctx.fillStyle='#fff';lines.forEach((t,i)=>ctx.fillText(t,left+wide/2,top+13.5+16*i))
 }
 // Name every station once the visitor is close enough to read them.
 if(near){
   ctx.font='700 13px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
   for(const {path,colour,amity} of visible[0].routes){
     const end=path.at(-1),p=cam.screen(end.x,end.z,end.d);
     if(p[0]<0||p[1]<0||p[0]>w||p[1]>h)continue;
     dot(ctx,...p,6,dark,colour,3);plate(armLabels[amity],p,colour,amity==='sports'?-40:-40)
   }
   const reserve=visible.find(s=>s.yard==='reserve');
   if(reserve){const p=hub(reserve);dot(ctx,...p,7,'#fff',dark);plate(yardNames.reserve,p,'#fff',14)}
   const inside=([u,v])=>u>0&&v>0&&u<w&&v<h;
   for(const [name,p,colour,dy] of [[shoreName,shorePath[52],shoreColour,12],['Beach gone since 2022',goneSpot,goneColour,-30],...(scale>.2?mapPumps.map(c=>['Pump '+c.n,c,pumpColour,12]):[])]){const q=spot(p);if(inside(q))plate(name,q,colour,dy,true)}
 }
 ctx.restore();
 const lead=visible[0],[x,y]=hub(lead);
 if(lead.yard==='claytons')dot(ctx,x,y,7,gold,dark);
 const away=x<0||y<0||x>w||y>h;pin.hidden=!tools.names||away||near&&lead.yard!=='claytons';
 // On a phone this panel takes room from the map, so it must not depend on the map's height.
 hubPanel.hidden=!near||tools.open||(modeQuery.matches?Math.abs(x-w/2)>w||Math.abs(y-h/2)>450:away&&lead.yard==='claytons');
 const text=near?yardNames.claytons+' · Open build':'Amity Erosion Control';
 if(pin.lastChild.textContent!==' '+text)pin.lastChild.textContent=' '+text;
 if(!pin.hidden){
   const wide=pin.offsetWidth,small=w<500,left=small?near?x-24:x-wide/2:x+wide+24<w?x+16:x-wide-16;
   const top=clearMap()?tools.open?58:8:lid()+8;
   const across=Math.round(clamp(left,8,Math.max(8,w-wide-8))),down=Math.round(clamp(small?near||y<top+52?y+14:y-52:y-18,top,h-44));
   pin.style.transform='translate('+across+'px,'+down+'px)';pinBox=[across,down,across+wide,down+36]
 }
}
function draw(time){
 frame=0;if(document.hidden||$('amityStudy').open)return;
 const flowing=$('flowLesson').open;
 const trip=!digging&&!flowing&&$('service').open&&podCount>0&&podJourney;
 const hasJourney=(!plan.amity||digging)&&(!$('service').open||!!trip);
 if(hasJourney&&!flowing&&run&&route.length&&old&&!drag&&!pinch&&!profileDrag){
   const dt=Math.min(.15,(time-old)/1000);
   if(digging){
     if(clock){
       cutTime=Math.min(clock.minutes,cutTime+speed*clock.minutes*dt/60);
       dug=cutTime>=clock.minutes?route.length:Math.min(route.length,clock.metresAt(cutTime))
     }else dug=Math.min(route.length,dug+speed*route.length*dt/60*paceFactor());
     if(dug>=route.length){run=false;controls()}
     updateProgress()
   }else if(trip){
     trip.elapsed=(trip.elapsed+speed*dt)%trip.timing.cycle
   }else{
     at+=dir*speed*(cruise/3.6)*dt;
     if(route.loop)at=(route.length+at%route.length)%route.length;
     else if(at>=route.length||at<=0){dir*=-1;at=clamp(at,0,route.length)}
   }
 }
 const position=trip&&shuttleMotion(trip,route.length,trip.elapsed,route.loop);
 if(position){
   at=position.at;dir=position.dir;
   const text=Math.round(position.speed*3.6)+' km/h now · '+(run?speed+'× playback':'paused');
   if($('podNow').textContent!==text)$('podNow').textContent=text
 }
 old=time;
 if(dirty){backdrop();dirty=false}
 const faces=digging?cut.faces(dug,$('launchMode').value,clock?.firstAt(dug)):[];
 const p=route.length&&!digging?route.sample(at):null;
 const ahead=at+dir*Math.min(3,route.length*.02);
 const q=p?route.sample(route.loop?(ahead+route.length)%route.length:ahead):null;
 if(q&&q.at===at){const b=route.sample(at-dir*.1);q.x=2*p.x-b.x;q.z=2*p.z-b.z;q.d=2*p.d-b.d}
 const fleet=[];
 if(hasJourney&&!digging&&p&&podCount&&!flowing){
   fleet.push([p,q]);
   if(route.loop&&podCount>1){
     const gap=trip?Math.min(12,trip.loaded*.65/(podCount-1)):route.length/podCount;
     fleet.length=0;
     for(let i=0;i<podCount;i++){
       const offset=trip?position.offset*(1-gap*(podCount-1)/trip.loaded)+i*gap:0;
       const u=trip?shuttlePosition(trip,route.length,offset).at:(at+i*gap)%route.length;
       fleet.push([route.sample(u),route.sample((u+dir*Math.min(3,route.length*.02)+route.length)%route.length)])
     }
   }
   else if(podCount>1){
     // Keep the open-line shuttles in order and reverse them as a group.
     const span=trip?trip.loaded:route.length,gap=Math.min(12,span*.65/(podCount-1));
     const first=(trip?position.offset:at)*(span-gap*(podCount-1))/span;
     fleet.length=0;
     for(let i=0;i<podCount;i++){
       const u=trip?shuttlePosition(trip,route.length,first+i*gap,false).at:first+i*gap,step=dir*Math.min(3,route.length*.02);
       const front=route.sample(Math.min(route.length,u+Math.abs(step)));
       const back=route.sample(Math.max(0,u-Math.abs(step)));
       const v=route.sample(u);
       fleet.push([v,{x:v.x+dir*(front.x-back.x),z:v.z+dir*(front.z-back.z),d:v.d+dir*(front.d-back.d)}])
     }
   }
 }
 if(!regionalView())scene?.render(faces,fleet,+$('podLength').value);markers(fleet[0]?.[0],faces);
 amityOverlay();townNames();
 if(!offshore)heights?.marks(ctx,cam);
 if(!digging)beach.draw(ctx,cam,dot);
 if(!scene)for(const [node] of fleet.slice(1))dot(ctx,...cam.screen(node.x,node.z,node.d),6,gold,dark);
 if(route.length){
   profile();
   if(!profileDrag)for(const node of digging?faces.map(f=>f.point):flowing||!hasJourney?[]:[p]){
     dot(chart,chartX(node.at),vertical(node.d),7.8,digging?gold:'#fff',dark)
   }
 }
 if(hasJourney&&!flowing&&run&&route.length)frame=requestAnimationFrame(t=>{frame=0;if(t-old>30)draw(t);else start()})
}
document.onvisibilitychange=()=>{old=0;start()};

// Take the unexaggerated 3D lengths, in metres, from the same curves as playback.
function totalLength(){return traces.reduce((n,t)=>n+t.length,0)}
const fmt=new Intl.NumberFormat('en-AU',{maximumFractionDigits:1});
const qty=(v,unit)=>v==null?'—':fmt.format(v)+' '+unit;
const energy=v=>v>=1000?qty(v/1000,'MWh'):qty(v,'kWh');
function prepareCut(){
 if(!digging)return;
 const pilot=route.loop&&cut.hub&&route.length>0;
 $('launchOptions').hidden=$('pilotInfo').hidden=$('rateComparison').hidden=!pilot;
 clock=null;clockError='';
 if(!pilot)return;
 const mode=$('launchMode').value,drives=mode==='both'?2:1;
 $('pilotHeading').hidden=plan.name!=='Dunwich';
 $('editAlignment').hidden=!alignment||$('pilotHeading').hidden;
 if(!$('pilotHeading').hidden){
   // The same 42 m chord as the launch rails, measured in route order.
   const end=d=>route.sample((cut.origin+d+route.length)%route.length);
   const before=end(-21),after=end(21);
   const degrees=Math.atan2(after.x-before.x,before.z-after.z)/rad;
   const heading=offset=>((degrees+offset+360)%360).toFixed(1)+'°';
   const headingText=mode==='both'?heading(0)+' / '+heading(180):heading(mode==='reverse'?180:0);
   $('pilotHeading').textContent=alignmentName[mapped()]+' · '+distance(route.length)+' · Launch '+headingText+' true'
 }
 stages.launch=mode;
 for(const choice of $('launchMode').options){
   if(choice.value!=='both')choice.textContent='One via '+(cut[choice.value].via||choice.value)
 }
 const inputs=new URLSearchParams({metres:route.length,scope:'line',machines:drives});
 for(const k of ['diameter','density','yield','cutRate','freezeRate','lineRate','haulRate','sortRate'])if(dig[k]!=null)inputs.set(k,dig[k]);
 $('launchLink').href=yardHref(southYard,inputs,mode,mapped());
 try{
   if(!dig.diameter)throw Error('Enter a cut diameter.');
   const trial=stages.trial;
   let result;
   if(trial?.signature===JSON.stringify([lines,dig])&&trial.single.order.diameter===dig.diameter&&Math.abs(trial.pair.p.width*trial.pair.p.rings-route.length)<.01){
     result=drives===2?trial.pair:trial.single
   }else{
     let saved;
     try{saved=readPilot(localStorage,southYard,yardVariant(plan))}catch{}
     const data=yardInputs(route.length,dig,saved);
     const install=data.lineRate>0?+(60*data.width/data.lineRate).toFixed(3):12;
     if(plan.name==='Dunwich'){
       data.cutRate??=1;
       data.washRate??=120
     }
     delete data.lineRate;
     result=supply(data,drives,install,1)
   }
   clock=installationClock(result);
   $('launchLink').href=yardHref(southYard,launchOrder(result),mode,mapped());
   const bore=result.order.inner;
   $('pilotClearance').textContent=bore===passenger.diameter?'':('Yard lining · '+fmt.format(Math.round(bore*1000))+' mm inside. Passenger station · '+fmt.format(passenger.diameter*1000)+' mm. These examples use different sizes.');
   $('pilotClock').textContent=fmt.format(result.p.rings)+' rings · '+result.start+' ready before launch · '+result.days+' days through lining only. '+(result.order.cutRate?'Assumed '+result.order.cutRate+' metres per hour per cutter. ':'No cutter speed limit. ')+'Recovery unresolved. Lowest capacity · '+clock.limit+'.'+(result.extra?' Extra stock needs space outside the 3D yard.':'')
 }catch(e){
   clockError=e.message;$('pilotClearance').textContent='';$('pilotClock').textContent='On hold · '+clockError
 }
 cutTime=clock?.timeAt(dug)||0
}
function switchDrive(mode){
 if(southYard&&mode==='both')mode='forward';
 $('launchMode').value=mode;stages.launch=mode;
 if(digging&&route.loop&&cut.hub){
   run=false;dug=cutTime=0;prepareCut();updateTakeoff();syncPlayback();controls();start()
 }
}
$('launchMode').onchange=()=>switchDrive($('launchMode').value);
$('pilotTiming').onclick=()=>{run=false;controls();stages.open()};
function resetCut(){
 dug=trainAt=cutTime=0;trainDir=1;
 if(digging){run=false;at=old=0}
}
function showInputs(){
 panel(true);
 $('materials').open=true;
 $('materials').scrollIntoView({block:'start'})
}
function setExcavation(enabled){
 if(enabled===digging)return;
 digging=enabled;
 if(digging){
   beach.close();$('service').open=false;
   trainAt=at;trainDir=dir;playingTrain=run;run=false;dug=Math.min(dug,route.length);
   if(cut.hub){selected=cut.index;actionPoint=null}
   prepareCut()
 }else{
   at=Math.min(trainAt,route.length);dir=trainDir;run=playingTrain
 }
 hint('');old=0;view.classList.toggle('digging',digging);
 $('digMode').setAttribute('aria-pressed',digging);
 $('progress').hidden=!digging;
 syncPlayback();controls();
 updateTakeoff();
 if(digging){
   if(!modeQuery.matches)showInputs();
   if(route.loop&&cut.hub)fit(points)
 }else $('materials').open=false
}
$('digMode').onclick=()=>setExcavation(!digging);
function editAlignment(){
 setExcavation(false);run=false;setTool('move');angle(0,0);
 if(cut.index>=0)select(cut.index);
 const anchors=points.filter(p=>p.name.startsWith('Mallon Street'));
 if(anchors.length){
   const x=anchors.reduce((sum,p)=>sum+p.x,0)/anchors.length,z=anchors.reduce((sum,p)=>sum+p.z,0)/anchors.length;
   frameArea(x,z,650,540)
 }else fit(points);
 panel(!modeQuery.matches);
 $('copyBox').scrollIntoView({block:'nearest'})
}
$('editAlignment').onclick=editAlignment;
$('endDig').onclick=openService;
$('editDig').onclick=showInputs;
function paceFactor(){
 if(clock)return 1;
 if(clockError)return 0;
 const f=flow(dig);
 return f.target?f.pace/f.target:1
}
function toggleCut(){
 if(!paceFactor()){showInputs();return}
 if(!route.length)return;
 if(!dig.diameter){showInputs();$('cut').focus();return}
 if(!run&&dug>=route.length)cutTime=dug=0;
 run=!run;old=0;controls();start();panel(false)
}
$('excavate').onclick=toggleCut;
$('chainage').oninput=()=>{
 run=false;dug=route.length*Number($('chainage').value)/1000;cutTime=clock?.timeAt(dug)||0;
 controls();start()
};
function updateProgress(){
 if(!digging)return;
 $('excavate').disabled=$('chainage').disabled=!route.length;
 $('excavate').textContent=run?'Pause':!dig.diameter||!paceFactor()?'Inputs':dug>=route.length?'Replay':'Play';
 $('chainage').value=route.length?dug/route.length*1000:0;
 const f=flow(dig);
 const day=clock?' · Day '+fmt.format(cutTime/1440):clockError?' · On hold':f.pace?' · '+fmt.format(dug/f.pace)+' work days':f.target?' · Paused':'';
 $('digLine').textContent=plan.name+' · From '+cut.name+(clock?dug===0?' · Casting':'':clockError?' · Check inputs':' · '+(f.advance!=null?qty(f.advance,'m/day per drive'):'Active line')+(f.bottlenecks.length?' · '+f.bottlenecks.join(' + '):''));
 $('digTitle').textContent=distance(dug)+' / '+distance(route.length)+day;
 $('chainage').setAttribute('aria-valuetext',$('digTitle').textContent);
 const p=dig.diameter&&production(dug,dig);
 $('runningTotal').textContent=!route.length?'Draw a line to begin.':!p?'Set a cut diameter in Inputs.':
   qty(p.gross,'m³')+' excavated · '+(p.recovered==null?'Dry density needed':qty(p.recovered,'t')+' recovered')+
   ' · '+(p.energy==null?'Energy inputs needed':energy(p.energy))
}
const fillDefaults={machines:1,workDays:7,hours:24,method:0,...trialLining};
const directStages=flow({yield:90}).stages;
for(const {id,name,perDrive} of directStages){
 const label=document.createElement('label'),span=document.createElement('span'),hint=document.createElement('small'),field=document.createElement('input');
 hint.id=id+'Need';field.id=id;field.type='number';field.step='any';field.placeholder=perDrive?'m/h':'tonnes per hour';
 field.setAttribute('aria-label',name+' ('+field.placeholder+')');
 span.append(name,hint);label.append(span,field);$('stageInputs').append(label)
}
for(const [id,[min,max]] of Object.entries(ranges)){
 if(id!=='method'){$(id).min=min;$(id).max=max}
 $(id).oninput=readInputs
}
function readInputs(){
 const cut=$('cut');
 dig={all:$('scope').value==='all',diameter:cut.value&&cut.validity.valid?cut.valueAsNumber:null,yield:+$('yield').value};
 for(const id of Object.keys(ranges)){
   const el=$(id);
   if(el.value&&el.validity.valid)dig[id]=id==='method'?Number(el.value):el.valueAsNumber
 }
 if(digging)prepareCut();
 if(digging&&(!dig.diameter||!paceFactor())){run=false;controls()}
 updateTakeoff();save()
}
for(const button of document.querySelectorAll('[data-recovery]'))button.onclick=()=>{
 $('yield').value=button.dataset.recovery;readInputs()
};
$('trial').onclick=()=>{
 for(const [id,n] of Object.entries({density:1.6,quartz:99,paving:60})){
   if(!$(id).value&&!$(id).validity.badInput)$(id).value=n
 }
 readInputs()
};
$('prufrock').onclick=()=>{
 $('cut').value=machine.diameter;
 $('advance').value=machine.mid;
 readInputs()
};
function renderPlant(metres,invalid){
 const f=flow(dig),plant=f.plant;
 const order=digging&&clock&&!dig.all?$('launchLink').hash.slice(1):new URLSearchParams({...dig,metres,scope:dig.all?'network':'line'});
 $('yardLink').href=yardHref(southYard,order,null,mapped());
 $('yardHeader').href=returnYard||(digging&&clock?$('launchLink').href:$('yardLink').href);
 if(returnYard)$('yardHeader').textContent='Back to '+yardName;
 const compare=new URL(location.href);
 if(returnYard){
   compare.searchParams.delete('yardView');compare.searchParams.delete('layout');
   if(compare.hash.startsWith('#yard='))compare.hash=''
 }
 compareSite(compare.searchParams,mapped(),southYard);
 const alternative=northOnly(mapped())||mapped()==='south';
 compare.searchParams.set('service','excavate');
 const drive=$('launchMode').value;
 compare.searchParams.set('drive',!southYard&&drive==='both'?'forward':drive);
 $('compareYard').href=compare.href;
 $('compareYard').textContent='Compare Mallon '+(southYard?'North':'South')+(alternative?' only →':' on this map →');
 const choices=new URL('mallon-yard.html',location.href);
 choices.searchParams.set('site',southYard?'south':'north');
 choices.searchParams.set('alignment',mapped());
 choices.searchParams.set('options','1');
 $('compareRoutes').href=choices.href;
 $('plant').hidden=!plant;$('delivery').hidden=!plant?.delivered;
 const show=(x,u='')=>x==null?'—':x.toLocaleString('en-AU',{maximumFractionDigits:2})+(u?' '+u:'');
 const row=(box,label,value)=>{
   const div=document.createElement('div'),b=document.createElement('b');
   div.className='between';b.textContent=value;div.append(label,b);box.append(div)
 };
 const box=$('paceCard');
 box.replaceChildren();
 const warning=invalid?'Check the highlighted input.':f.shortage?'Check density and recovery. The lining needs more recovered sand than is available.':f.missing?'Set cut diameter, dry density and reuse split.':!f.target?'Enter the daily target.':'';
 const limit=f.bottlenecks.length;
 box.classList.toggle('limited',!!(limit||warning));
 row(box,'All drives',warning?'—':show(f.pace,'m/day'));
 const status=document.createElement('p');
 status.textContent=warning||(limit?'Limited by '+f.bottlenecks.join(' and ')+'. Target '+show(f.target,'m/day')+'.':'At target for the stages entered.')+(warning||!f.unchecked?'':' '+f.unchecked+' capacities untested.');
 box.append(status);
 for(const s of f.stages){
   const hint=$(s.id+'Need');
   if(!hint)continue;
   hint.textContent='Need '+show(s.need,s.perDrive?'m/h':'tonnes per hour');
   hint.classList.toggle('short',s.limit!=null&&s.limit<s.need)
 }
 for(const b of document.querySelectorAll('[data-recovery]'))b.setAttribute('aria-pressed',Number(b.dataset.recovery)===dig.yield);
 const p=production(metres,dig);
 $('recoverySummary').textContent=p.mass==null?'Enter dry density to see tonnes.':qty(p.recovered,'t')+' first pass · '+qty(p.unallocated,'t')+' held for testing';
 if(!plant)return;
 const summary=$('plantSummary');summary.replaceChildren();
 $('processPath').textContent=plant.delivered?'Batch → cure → shuttle → install':'Batch and form at the drive → cure → install. Raw materials still need delivery.';
 row(summary,'Batch + cure area',show(plant.area,'m²'));
 row(summary,'Mix at target',show(plant.volume,'m³/h'));
 row(summary,'Curing area needed',show(plant.needed,'m²'));
 if(plant.delivered){
   row(summary,'Loads at target',show(plant.trips,'/h'));
   row(summary,'Carriers needed',show(plant.required))
 }
 const table=$('comparePlant');table.replaceChildren();
 const heading=document.createElement('h2');heading.textContent='Same target, two methods';table.append(heading);
 for(const [method,label] of [[1,'Shuttle'],[2,'Form locally']]){
   const trial=flow({...dig,method});
   row(table,label,show(trial.pace,'m/day'));
 }
 const note=document.createElement('p');
 note.textContent='This comparison removes only the carrier trip for finished lining. Mix, space and release time stay the same.';
 table.append(note)
}
function compareRates(metres){
 const info=schedule(metres,dig),daily=$('daily'),rates=$('rates');
 daily.replaceChildren();rates.replaceChildren();
 function row(parent,label,value){
   const div=document.createElement('div'),b=document.createElement('b');
   div.className='between';b.textContent=value;div.append(label,b);parent.append(div)
 }
 const decimal=(n,places,unit)=>n==null?'—':n.toLocaleString('en-AU',{maximumFractionDigits:places})+' '+unit;
 row(daily,'Per metre',decimal(info.area,3,'m³'));
 row(daily,'Ground in place',info.area?qty(info.area*metres,'m³'):'—');
 row(daily,'Cut per work day',qty(info.daily,'m³'));
 if(info.dryDaily!=null)row(daily,'Dry mass per day',qty(info.dryDaily,'t'));
 if(info.dailyPower!=null)row(daily,'24 h mean load',qty(info.dailyPower,'kW'));
 row(daily,'Machine-days',decimal(info.days,1,''));
 row(daily,'Calendar time',qty(info.elapsed,'days'));
 const allowance=(dig.diameter-4)*500;
 $('cutFit').textContent=!dig.diameter?'Enter the excavated diameter.':allowance<=0?'This cut leaves no room for lining around the 4 m station bore.':
   'For a 4 m clear bore, this cut leaves '+decimal(allowance,2,'mm')+' per side for lining and gaps.';
 for(const [label,rate] of [['Low',machine.low],['Mid',machine.mid],['High',machine.high],['Target',machine.target]]){
   const button=document.createElement('button');
   button.type='button';button.className='text';
   button.textContent=label+' · '+decimal(rate,2,'m/day');
   button.setAttribute('aria-pressed',dig.advance===rate);
   button.onclick=()=>{$('advance').value=rate;readInputs()};
   row(rates,button,qty(schedule(metres,{...dig,advance:rate}).elapsed,'days'))
 }
}
function updateTakeoff(){
 updateProgress();
 const invalid=document.querySelector('#materials input:invalid');
 $('inputNote').classList.toggle('invalid',!!invalid);
 $('inputNote').textContent=invalid?'Check the highlighted input ('+invalid.min+' to '+invalid.max+').':
  'Material examples fill blanks only. Dry density, quartz content and recovery need local measurements. A dash means an input is missing.';
 const metres=dig.all?totalLength():route.length;
 const badSchedule=!$('machines').validity.valid||!$('workDays').validity.valid||!$('hours').validity.valid;
 renderPlant(metres,invalid);
 if(badSchedule){
   $('daily').textContent='Check drive count, hours and work days.';
   $('rates').replaceChildren();$('cutFit').textContent=''
 }else compareRates(metres);
 $('scopeName').textContent=dig.all&&lines.length>1?'all '+lineCount(lines)+' lines':plan.name;
 $('cutLength').textContent=metres.toLocaleString('en-AU',{maximumFractionDigits:1})+' m';
 $('yieldText').textContent=dig.yield+'%';
 const ready=metres>=1&&metres<=1000000&&dig.diameter!==null;
 $('calcLinks').hidden=!ready;
 if(!ready){
   $('quantities').textContent=metres<1?'Draw a line first.':metres>1000000?'Select a shorter route for the calculator.':'Enter a cut diameter from 1 to 6 m with up to four decimal places.';
   return
 }
 const {gross,usable,rest}=takeoff(metres,dig);
 const p=production(metres,dig);
 const rows=[['Ground in place',qty(gross,'m³')],['Loose spoil',qty(schedule(metres,dig).loose,'m³')],['First pass in place',qty(usable,'m³')],['Held in place',qty(rest,'m³')],
  ['Dry solids',qty(p.mass,'t')],['Of which quartz',qty(p.quartz,'t')],['First pass solids',qty(p.recovered,'t')],
  ...(dig.method?[['For lining',qty(p.liningSand,'t')]]:[]),['For paving',qty(p.feed,'t')],['For heat storage',qty(p.storage,'t')],['Held for testing',qty(p.unallocated,'t')],
  clock&&!dig.all?['Loop incl. preparation',qty(Math.ceil(clock.minutes/1440),'days')]:['Target pace estimate',badSchedule?'—':qty(schedule(metres,dig).elapsed,'days')],['Dig, pump & move',energy(p.cut)],['Sort & prepare',energy(p.prep)],...(dig.method?[['Make & cure',energy(p.forming)],['Lining trips',fmt.format(p.trips)],['Lining delivery',energy(p.transport)]]:[]),['Electricity',energy(p.energy)]];
 $('quantities').replaceChildren(...rows.map(([label,value])=>{
   const div=document.createElement('div');div.className='between';
   const b=document.createElement('b');b.textContent=value;
   div.append(label,b);return div
 }));
 const query='?'+new URLSearchParams({studio:1,length:metres,diameter:dig.diameter,yield:dig.yield});
 const dry=dig.density!=null&&Number.isInteger(dig.density*10)?'&dryDensity='+dig.density:'';
 $('spoil').href='spoil.html'+query+dry+'#material-form';
 $('stationCost').href='gumpi-access.html'+query+'#station-prices';
 $('services').href='gumpi-costs.html'+query+'#panel-services'
}
$('materials').ontoggle=()=>{
 if($('materials').open){setExcavation(true);$('materials').scrollIntoView({block:'nearest'})}
};
$('cut').oninput=$('yield').oninput=$('scope').onchange=readInputs;
function startConcept(data,asCopy){
 ({active,lines,title,dig}=islandLabels(data));temporary=asCopy;
 plan=lines[active];selected=plan.points.length?0:-1;at=old=0;dir=1;
 resetCut();
 for(const key of Object.keys(ranges))$(key).value=dig[key]??(fillDefaults[key]??'');
 undo.length=redo.length=0;
 const v=data.view;exag=v.exag;sat=v.sat;speed=v.speed;
 $('speed').textContent='Time '+speed+'×';
 $('cut').value=dig.diameter??'';$('scope').value=dig.all?'all':'one';$('yield').value=dig.yield;
 $('saved').textContent=temporary?'Separate copy':stored?'Saved locally':'Starting map';
 retrace();if(digging&&cut.hub)selected=cut.index;angle(v.turn,v.pitch);
 if(allPoints.length)fit();else frameTown();
 setTool(plan.points.length?'move':'stop');panel(false);
 hint(temporary?title+' · Editing a separate copy':!points.length?'Tap the map to place your first station.':'')
}
const dialog=$('sharing');
$('share').onclick=()=>{
 $('conceptName').value=title;
 $('summary').textContent=lineCount(lines)+' line'+(lineCount(lines)===1?'':'s')+' · '+distance(totalLength())+' · '+allPoints.filter(p=>p.name).length+' station markers';
 $('feedback').textContent='';$('link').hidden=true;dialog.showModal()
};
$('closeShare').onclick=()=>dialog.close();
$('conceptName').oninput=()=>{$('feedback').textContent='';$('link').hidden=true};
function nameProject(){
 const next=$('conceptName').value.trim()||'Tunnel concept';
 if(next===title)return;
 title=next;
 $('title').textContent=title;save()
}
$('conceptName').onchange=nameProject;
$('copy').onclick=()=>copyRoute(false);
$('bookmark').onclick=()=>copyRoute(true);
async function copyRoute(local){
 nameProject();
 const url=new URL(location.pathname,location.origin);
 const field=$('link'),status=$('feedback');
 try{
   if(local){
     const id=crypto.randomUUID().replaceAll('-','').slice(0,16);
     localStorage.setItem('sandworm.snapshot.'+id,JSON.stringify(concept(current())));
     url.hash='local='+id
   }else url.hash=await shareHash(current())
 }catch{field.hidden=true;status.textContent='Could not save this link. Download JSON to keep a copy.';return}
 if(url.href.length>8000){field.hidden=true;status.textContent='This concept is too large for a reliable link. Download the JSON file and send it instead.';return}
 field.value=url.href;field.hidden=false;
 try{
   await navigator.clipboard.writeText(url.href);
   status.textContent=local?'Bookmark copied. Works only in this browser until site data is cleared.':'Portable link copied · '+url.href.length+' characters.'
 }catch{
   field.focus();field.select();status.textContent=local?'Copy this bookmark for this browser only.':'Copy the selected link to share your route.'
 }
};
$('link').onclick=()=>$('link').select();
$('download').onclick=()=>{
 nameProject();
 const file=new Blob([JSON.stringify(concept(current()),null,2)],{type:'application/json'});
 const a=document.createElement('a');a.href=URL.createObjectURL(file);
 a.download=(title.replace(/[^a-z0-9_-]+/gi,'-').replace(/^-+|-+$/g,'')||'Tunnel-concept')+'.json';
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
 $('feedback').textContent='Open the JSON file in Tunnel Studio to edit this version.'
};
$('import').onclick=()=>$('file').click();
function resetURL(){
 const url=new URL(location.href);
 url.hash='';url.searchParams.delete('start');url.searchParams.delete('alignment');
 if(url.searchParams.get('view')==='amity-line')for(const key of ['view','yard','tie','arm'])url.searchParams.delete(key);
 if(alignment)url.searchParams.set('site',southYard?'south':'north');
 alignment=null;
 history.replaceState(null,'',url.pathname+url.search)
}
$('file').onchange=async()=>{
 const file=$('file').files[0];if(!file)return;$('file').value='';
 try{
   if(file.size>fileLimit)throw Error();
   const data=concept(JSON.parse(await file.text()));
   resetURL();startConcept(data,true)
 }catch{panel(false);hint('Could not open that file. Choose a Tunnel Studio JSON file.',true)}
};
$('openStraddie').onclick=()=>{
 if((temporary||$('saved').textContent==='Session only')&&!confirm('Open the starting map? Unsaved changes to this copy will be lost.'))return;
 location.assign('?start=original')
};
$('olderDraft').onclick=()=>{
 if((temporary||$('saved').textContent==='Session only')&&!confirm('Open the previous draft? Unsaved changes to this copy will be lost.'))return;
 location.assign('?start=previous')
};
$('useCopy').onclick=()=>{
 try{concept(current())}catch{hint('This copy exceeds the map limits. Check point counts and locations before saving.',true);return}
 if(stored&&!confirm('Replace this browser’s saved draft with this copy? Download your existing draft first if you want to keep both.'))return;
 try{localStorage.setItem(key,JSON.stringify(current()))}catch{panel(false);hint('Storage is unavailable. Download a JSON file instead.');return}
 resetURL();temporary=false;retrace();save();controls()
};
$('returnDraft').onclick=()=>{
 resetURL();let draft;
 try{draft=islandDraft(localStorage)}catch{}
 stored=!!draft;startConcept(draft||startingMap(),false)
};
window.addEventListener('hashchange',async()=>{
 const hash=location.hash;
 badLink=false;const data=await incoming();
 if(location.hash!==hash)return;
 if(data){dialog.close();startConcept(data,true)}
 else if(badLink)hint('This link is incomplete or invalid. Your draft is unchanged.',true);
 else if(temporary)$('returnDraft').click()
});
if(!temporary){
 const mode=params.get('view');
 // Legacy station links now open the same editable map as the loop link.
 const loopView=mode==='loop'||params.get('guide')==='junner';
 if(mode==='top'||loopView)projectData.view={...projectData.view,sat:true,pitch:0,exag:1};
 if(mode==='depth')projectData.view={...projectData.view,pitch:43,exag:6}
}
resize();startConcept(projectData,temporary);
const focusJunner=!shared&&params.get('stop')==='junner';
if(focusJunner){
 const i=plan.points.findIndex(p=>p.name==='Junner Street');
 const stop=i>=0?plan.points[i]:gumpiLoop().points.find(p=>p.name==='Junner Street');
 if(i>=0)selected=i;
 angle(0,0);scale=clamp(Math.min(w/320,h/390),.6,5);focus(...local([stop.lon,stop.lat]));refresh(true)
}
// Map-only links centre a view without replacing or saving the current route.
if(!temporary&&params.has('at')){
 const [lon,lat,zoom]=params.get('at').split(',').map(Number);
 const [x,z]=local([lon,lat]);
 if(x>=min[0]&&x<=max[0]&&z>=min[1]&&z<=max[1]&&zoom>=.002&&zoom<=16){
   angle(0,0);scale=zoom;focus(x,z);refresh(true)
 }
}
if(params.get('stop')==='7-mile'){
 const i=lines.findIndex(l=>l.points.some(p=>p.name==='7-Mile'));
 if(i>=0){
   chooseLine(i);
   select(plan.points.findIndex(p=>p.name==='7-Mile'));
   const stop=points[selected];
   angle(0,0);frameArea(stop.x,stop.z,2650,3000);
   if(!modeQuery.matches)$('edit').scrollIntoView({block:'nearest'})
 }
}
if(badLink)hint('This link is incomplete or invalid. Your draft is unchanged.',true);
if(params.get('service')==='water'){
 water.open();
 if(params.get('view')==='bummiera')$('seeLake').click()
}
const junctions=attachJunctions(()=>traces,({line,index})=>{
 if($('stages').open)stages.close();
 if(active!==line)chooseLine(line);
 setTool('move');select(index);angle(0,0);
 frameArea(points[index].x,points[index].z,1350,1350);
 panel(true);$('edit').scrollIntoView({block:'center'})
});
if(!shared&&!focusJunner&&((params.get('view')==='adder-link'&&plan.name==='Adder Rock link')||(params.get('view')==='loop'&&points.length))){
 angle(0,0);fit(points);panel(false)
}
const yards=attachYards(()=>traces,(line,axis)=>{
 const i=traces.indexOf(line);
 if(i<0)return;
 if(i!==active)chooseLine(i);
 setTool('move');angle(0,0);frameArea(axis.x,axis.z,740,740);panel(false)
},onlineAerial,{
 T,line:r=>lines[traces.indexOf(r)],
 fits:(r,p)=>allPoints.length-r.points.length+p.points.length<=maxHandles,
 apply(r,option,axis){
   const i=traces.indexOf(r);if(i<0)return;
   resetCut();
   edit(()=>{
     active=i;plan=lines[i]=option.plan;selected=option.index;at=0;dir=1
   });
   setTool('move');angle(0,0);frameArea(axis.x,axis.z,740,740);panel(false);
   hint(option.name+' · '+(temporary?'Separate copy':'Draft updated')+' · Undo in Controls')
 }
});
let amityPanel;
async function compareAmity(){
 const {attachAmity}=await import('./amity-panel.js');
 amityPanel??=attachAmity(T,onlineAerial,amityYard,amityTie);
 $('yardStudy').close();
 amityPanel.open(traces.filter(t=>t.amity),plan.amity)
}
$('showAmity').onclick=$('amityPin').onclick=$('yardAmity').onclick=compareAmity;
// Like the other places in this row, Amity moves the map. The pin opens the build.
$('viewAmity').onclick=()=>{
 showMoreton(false);
 const pts=[...amityReference.flatMap(s=>s.routes).flatMap(r=>r.path),...shorePath],xs=pts.map(p=>p.x),zs=pts.map(p=>p.z);
 const l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...zs),b=Math.max(...zs);
 // Leave room below for the yard choice, so it never covers Reserve South. On a phone
 // that choice sits under the map.
 const foot=clearMap()?0:(b-t)*.34;
 regionalFrame((l+r)/2,(t+b+foot)/2,r-l,b-t+foot,190,60)
};
$('amityStudy').addEventListener('close',()=>{old=0;refresh()});
if(params.get('view')==='amity'||params.get('service')==='yards'&&params.get('yard')==='amity')compareAmity();
else if(params.get('service')==='yards')yards.open(params.get('yard'),params.get('phase'),params.get('layer'));
if(plan.amity&&(amityCopy||shared))frameAmity();
const stages=attachStages(()=>traces,current,junctions,southYard,mapped);
const launch=params.get('drive');
if(['both','reverse','forward'].includes(launch))switchDrive(launch);
$('stages').addEventListener('close',()=>{
 if(stages.launch!==$('launchMode').value)switchDrive(stages.launch);
 else if(digging){run=false;prepareCut();updateTakeoff();controls();start()}
});
if(params.get('service')==='stages'){
 stages.open();
 if(params.has('workshop')){
   $('stShop').open=true;
   $('stShop').scrollIntoView({block:'start'})
 }
}
if(['station','station3d'].includes(params.get('service')))designStation(true);
if(params.get('service')==='junctions')junctions.open();
if(params.get('service')==='flow')beach.open();
if(params.get('service')==='pods'){if(points.length)fit(points);openService()}
if(['excavate','lining'].includes(params.get('service'))){if(points.length)fit(points);setExcavation(true)}
if(alignment&&!params.has('service')&&!focusJunner&&params.get('view')!=='loop')editAlignment();
$('moretonKind').onchange();
if(params.get('view')==='moreton'&&!badLink)openMoreton(true)
if(params.get('view')==='network'&&!badLink&&!shared)showNetwork()
if(params.get('view')==='spaceport')openSea();
// Links to the flat ground finder open on the shelf from the clearing to the airport.
if(params.get('layer')==='heights'&&!badLink)showHeights(true).then(on=>{if(on&&!shared)heights.choose(params.get('spot')||'North of the airport')});
new ResizeObserver(resize).observe(stage);
