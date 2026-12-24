import {checkYard,checkedAdvance,binMarkers} from './mallon-checks.js';
import {frontage,centralFrontage} from './mallon-haul.js';
import {streets,staffReserve,streetEnds} from './mallon-streets.js';
import {accessPlan} from './mallon-access.js';
import {haulPanel} from './mallon-haul-panel.js';
import {createRecovery,northTransferReserve} from './mallon-recovery.js';
import {proposedStation,siteRoutes} from './mallon-future.js';
import {sandView} from './mallon-sand-view.js';
import {createGarden,gravityLink} from './mallon-garden.js';
import {launchPreview,yardSettings,readLaunchOrder,revisedOrder,startLaunch,yardLoop} from './mallon-preview.js';
import {createCampus,padConflict,campusLayout} from './mallon-campus.js';
import {mallonSouthAxis,mallonAxis} from './station-axis.js';
import {islandMap,mallonDatum,mallonRoute,yardVariant} from './mallon-route.js';
import {yardContext,yardRunKey,trialHref} from './mallon-links.js';
import {siteHub,siteLimit} from './mallon-siting.js';
import {pilotKey} from './loop-supply.js';
import {routeChooser,alignmentName,compareSite} from './mallon-options.js';
import {office} from './mallon-office.js';
import {officeScale} from './mallon-modules.js';
import {tour} from './mallon-tour.js';
import {grounds,campusPins} from './mallon-grounds.js';
import {materialBalance} from './mallon-materials.js';
import {allocateSand,gravityStorage} from './mallon-allocation.js';
import {apron,workshopSite,workshop,gauge} from './mallon-workshop.js';
import {linerKit,inspect} from './mallon-liners.js';
import {comparison,earlierRing,cassette,progress,stockPoint,linerOrder} from './mallon-production.js';
import {handlingDistance,loadingPose,saddlePitch} from './mallon-loading.js';
import {equipment,face} from './mallon-equipment.js';
import {at,rear,entryPlan,buildEntry,trolley,deliveryLead,deliveryPose,dockCentre} from './mallon-entry.js';
import {roadPanel} from './mallon-road.js';
import {northSite,centralSite,southSite,spine} from './mallon-layout.js';
import {clear,advance,design,createRun,ledger,streams,binVolume} from './mallon-production.js';
import {projection,local,trace,example} from './tunnel-plan.js';
import {satelliteLayer} from './tunnel-ground.js';
import {defaultDig,ranges,trialLining} from './tunnel-concept.js';
import {sceneControls} from './scene-controls.js';
import {sceneTools} from './scene-tools.js';

const $=id=>document.getElementById(id);
const canvas=$('scene'),T=window.THREE;
const studyUrl=new URL(location.href),{choice,south,linked:entryRequested}=yardContext(studyUrl.searchParams);
const draft=yardLoop(),ref=mallonRoute(T,draft,choice);
const variant=yardVariant(ref),scenario=variant==='original'?'':variant+'.';
const references=[...document.querySelectorAll('a[href^="tbm-control.html"],a[href^="tbm-section.html"],#studioMap,#editMap,#stageMap,#yardMap')].map(a=>[a,a.href]);
for(const [a,href] of references){
 if(south&&href.includes('tbm-control.html'))a.textContent='24 cameras · North';
 if(href.includes('tbm-'))a.addEventListener('click',save)
}
const parcel=south?southSite:variant==='central'?centralSite:northSite,{origin,lot,fits}=parcel;
const label=south?'Mallon South':'Mallon North';
// The picture has its own box. On an upright phone the menus and panels sit under it, and
// on a phone turned sideways only the panels float over it. See mallon-phone.css.
const W=()=>$('stage').clientWidth,H=()=>$('stage').clientHeight;
const upright=matchMedia('(max-width:750px) and (min-height:536px)'),sideways=matchMedia('(max-height:535px)'),stacked=()=>upright.matches;
const tools=sceneTools(document.body,{canvas,about:label+' yard',into:$('zoom'),changed:()=>measureControls(),
 menus:'header,#badge,#inspect,#workbench,#gardenPanel,#haulPanel,#launchPanel,#story,#roadCosts,#settings,#records,#play,#caption,#shiftPanel,#placement,#zoom>button'});
{const fold=on=>{document.querySelector('header').classList.toggle('open',on);$('yardMenu').setAttribute('aria-expanded',on)};
 $('yardMenu').onclick=()=>fold(!document.querySelector('header').classList.contains('open'));
 document.querySelector('header nav').addEventListener('click',()=>fold(false));canvas.addEventListener('pointerdown',()=>fold(false))}
document.title=parcel.name+' · Mobile construction yard';
if(south)$('nextSite').href='gumpi-stations.html?site=mallon';
else $('nextSite').href='gumpi-stations.html?site=north&alignment='+choice;
const renderer=new T.WebGLRenderer({canvas,antialias:true});
renderer.setPixelRatio(Math.min(1.75,devicePixelRatio));
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.1,2200);
scene.background=new T.Color(0xABC6C8);
scene.fog=new T.Fog(0xabc6c8,850,1650);
const sky=new T.HemisphereLight(0xfff9ee,0xb4d7e3,1.55);scene.add(sky);
const sun=new T.DirectionalLight(0xfff0d5,2.14);
sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);
sun.shadow.normalBias=.025;sun.shadow.bias=-.00024;
scene.add(sun,sun.target);
const map=document.createElement('canvas');map.width=map.height=2048;
const tex=new T.CanvasTexture(map);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
const scale=2048/420,pr=projection(...origin,1024,1024,scale,0,0,1);
const imagery=satelliteLayer(paint,s=>$('credit').textContent=s+' · © Planet Labs',true);
let dirty=true;
function paint(){
 const ctx=map.getContext('2d');
 ctx.fillStyle='#637259';ctx.fillRect(0,0,2048,2048);
 ctx.save();ctx.transform(...pr.matrix);
 imagery(ctx,2048,2048,scale,pr,true);
 ctx.restore();
 ctx.beginPath();lot.forEach(([x,z])=>ctx.lineTo(1024+x*scale,1024+z*scale));
 ctx.closePath();ctx.lineWidth=6;ctx.strokeStyle='#ffe08f';ctx.stroke();
 ctx.rect(0,0,2048,2048);ctx.fillStyle='#06203588';ctx.fill('evenodd');
 tex.needsUpdate=true;dirty=true
}
paint();
const ground=new T.Mesh(new T.PlaneGeometry(420,420),new T.MeshStandardMaterial({map:tex}));
ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
const base=new T.GridHelper(1400,280,0x719396,0x345058);
const field=new T.Mesh(new T.PlaneGeometry(1800,1800),new T.MeshStandardMaterial({color:0x1c373d}));
field.rotation.x=-Math.PI/2;field.position.y=-.5;field.receiveShadow=true;
scene.add(field,base);
// Carve the same rectangle through the map, grid and regional ground plane.
// A negative half length disables the cut when the pilot is packed up.
const conflict=footprints=>padConflict(footprints,campus)?'Launch held. This pad crosses a building, road or planting. Realign or move the plant.':null;
const launch=launchPreview(T,{scene,south,alignment:choice,variant,route:ref,mapped:mallonDatum(T,ref,south,true),checkPads:conflict,dirty:()=>{dirty=true},focus:()=>focus(view==='shed'?'shed':'launch'),inventory:()=>$('audit').click(),
 newRun(machines){
   save();startLaunch(book,{...cfg,machines,enableAt:0});
   restore();focus('launch');save();sharePilot()
 }});
const garden=createGarden(T,{scene,dirty:()=>{dirty=true},focus:()=>focus('garden')});
const opening=new T.Vector4(0,0,-1,-1),laneAxis=new T.Vector2(1,0);
for(const surface of [ground,field,base]){
 surface.material.onBeforeCompile=shader=>{
   shader.uniforms.laneCut={value:opening};shader.uniforms.laneAxis={value:laneAxis};
   shader.vertexShader='varying vec2 yardXZ;\n'+shader.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\nyardXZ=(modelMatrix*vec4(position,1.)).xz;');
   shader.fragmentShader='varying vec2 yardXZ;uniform vec4 laneCut;uniform vec2 laneAxis;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',
     '#include <clipping_planes_fragment>\nvec2 rel=yardXZ-laneCut.xy; if(all(lessThan(abs(vec2(dot(rel,laneAxis),dot(rel,vec2(-laneAxis.y,laneAxis.x)))),laneCut.zw)))discard;')
   launch.shade(shader)
 }
}
const args=new URLSearchParams(location.hash.slice(1));
const anchor=(south?mallonSouthAxis:mallonAxis)(T,ref);
const locationOf=p=>local([p.lon,p.lat]).map((n,i)=>n-origin[i]);
// Older saved offsets refer to the original Studio example, ~34 m from V11.
const legacyExit=locationOf(example().points.find(o=>o.name.startsWith('Mallon')));
const transfer=d=>d.exit??legacyExit;

const alignment=trace(T,ref),route=alignment.length;
const transferPoint=[anchor.x-origin[0],anchor.z-origin[1]];
const mappedRear=rear(mallonDatum(T,ref,south),south);
const entryFor=d=>entryPlan(parcel,mappedRear,d.bays,variant);
const linked=entryRequested&&!!entryFor({bays:5});
const modeKey=linked?'entry.':'';
const otherLayout=new URL(studyUrl);
otherLayout.searchParams.set('layout',linked?'free':'entry');
otherLayout.searchParams.delete('drive');
otherLayout.searchParams.set('view','site');
$('layoutMode').href=otherLayout.href;
$('layoutMode').textContent=linked?'Free layout':'First drive';
$('layoutMode').title=linked?'Move plant and launch separately or launch in both directions':'Connect the sheds to the first tunnel';
const maxBays=linked?Array.from({length:parcel.maxBays},(_,i)=>i+1).filter(bays=>entryFor({bays})).at(-1):siteLimit(T,parcel,ref)||parcel.maxBays;
const baseHub=bays=>siteHub(T,parcel,ref,bays)??(south?parcel.hub:[-59.738,-24.215]);
const overrides=yardSettings(args);
const initial={...defaultDig,...trialLining,diameter:islandMap().dig.diameter,hours:24,workDays:7,machines:1,method:1,...overrides};
// Keep the excavation diameter separate from the outside of the lining.
// A wider cut must not be reset when a solid wall of that thickness won't stack.
Object.assign(initial,{metres:initial.metres??route,inner:clear,outer:Math.min(initial.diameter,defaultDig.diameter),
 width:Math.min(2,Math.max(.2,initial.loadLength)),pick:2,spacing:0,source:'',bays:1,
 water:null,inSpeed:null,outSpeed:null,wetRate:null,lead:null,exit:transferPoint,offset:[0,0],campusLayout:2,followLoop:overrides.metres==null});
initial.pieces=[6,8,10,12].find(n=>initial.outer*Math.sin(Math.PI/n)<=2.43)??12;
function expandedLimit(d){return d.regionalTrial?24:maxBays}
function recommended(d){return Math.min(expandedLimit(d),Math.max(1,design(d).bays))}
if(initial.outer<=initial.inner)initial.inner=initial.outer*.9;
try{initial.bays=recommended(initial)}catch{
 initial.inner=clear;initial.outer=initial.diameter=defaultDig.diameter;initial.pieces=6;initial.bays=recommended(initial)
}
initial.offset=baseHub(initial.bays).map((n,i)=>n-transferPoint[i]);
function connect(d,lead){
 const layout=spine(d.bays),exit=transfer(d);
 if(linked&&!d.regionalTrial){
   const e=entryFor(d);
   if(!e)return false;
   d.offset=[e.hub.x-exit[0],e.hub.z-exit[1]];
   if(d.pieces===6&&lead==null)d.deliveryVersion=2;
   lead??=d.pieces===6?deliveryLead(e,saddlePitch(design(d))):anchor.depth+8+e.length
 }else{
 lead??=anchor.depth+Math.hypot(...d.offset);
 if(!fits(exit[0]+layout.centre+d.offset[0],exit[1]+d.offset[1],layout.width/2,layout.height/2))return false;
 if(!workshopSite(exit[0]+d.offset[0],exit[1]+d.offset[1],d.bays,false,parcel))return false;
 }
 d.lead=lead;d.paths=layout.beds.map(([x])=>lead+x);d.returnLead=lead+14;return true
}
initial.closest=true;initial.sandDose=initial.sand!=null?initial.sand*initial.width/design(initial).volume:null;
connect(initial);
const placementKey='sandworm.campus.v1.'+modeKey+scenario+(south?'south':'north');
const storeKey=yardRunKey(south,linked,variant,location.hash);
let book={pilot:[],regional:[],chosen:[0,0],cleared:false},storageWarning='';
const touringFrame=window!==window.parent&&studyUrl.searchParams.has("quick");
try{if(!touringFrame)book=JSON.parse(localStorage.getItem(storeKey))||book}catch{storageWarning='Local saving unavailable'}
// Keep existing trials and clocks. Opening a comparison selects a separate run.
function newTrial(base,launching=false){
 const d=readLaunchOrder(base,overrides,studyUrl.searchParams.get('drive'));
 if(!d)return null;
 if(d.bays>maxBays){d.bays=maxBays;d.reserve=Math.min(d.reserve,d.bays*3)}
 // Fresh Studio orders share the last site arrangement. Older runs retain their own positions.
 if(!book.pilot.length&&!linked){
   d.offset=baseHub(d.bays).map((n,i)=>n-d.exit[i]);
   try{
     const saved=JSON.parse(localStorage.getItem(placementKey));
     if(saved&&Array.isArray(saved.hub)&&saved.hub.length===2&&saved.hub.every(Number.isFinite)){
       const [x,z]=saved.hub;
       const candidate={...d,offset:[x-d.exit[0],z-d.exit[1]],placements:saved.placements||{}};
       if(connect(candidate)){
         const proposed=campusLayout(x,z,d.bays,undefined,launch.reserve,parcel,candidate.placements);
         if(proposed.office&&proposed.garden&&!padConflict(launch.reserve,proposed))
           Object.assign(d,{offset:candidate.offset,placements:candidate.placements});
       }
     }
   }catch{storageWarning='Site preferences unavailable'}
 }
 if(!connect(d,d.closest?undefined:d.lead))return null;
 if(launching)return {d,t:0};
 const s=createRun(d);
 // Open with inventory produced by the actual start-up and curing events.
 if(!s.plan.stop&&!s.plan.hold){
   while(Number.isFinite(s.next)&&!s.active.some(j=>j.stage==='feed'))advance(s,s.next);
   if(!linked){const hold=checkedAdvance(s,s.t+85);return {d,t:s.t,hold}}
 }
 return {d,t:s.t}
}
const openingLaunch=studyUrl.searchParams.get('view')==='launch';
// Preserve previous clocks and inventory as separate trials in Production.
const oldPilot=book.pilot[book.chosen[0]]?.d;
if(!south&&!openingLaunch&&!book.cleared&&oldPilot&&!oldPilot.campusLayout&&oldPilot.offset.every(v=>v===0)){
 const revised={...oldPilot,offset:initial.offset,exit:initial.exit,campusLayout:2,enableAt:0};
 if(connect(revised,revised.closest?undefined:revised.lead)){
   let index=book.pilot.findIndex(r=>r.d.campusLayout===2);
   if(index<0)index=book.pilot.push({d:revised,t:0})-1;
   book.chosen[0]=index
 }
}
if(openingLaunch){
 startLaunch(book,newTrial(oldPilot?.campusLayout?oldPilot:initial,true)?.d??initial)
}else if(!book.pilot.length)book.pilot.push(newTrial(initial)??{d:initial,t:0});
if(!openingLaunch&&studyUrl.searchParams.get('view')!=='loading'&&studyUrl.searchParams.get('study')==='liners'){
 let i=book.pilot.findIndex(o=>o.d.linerTrial&&o.d.campusLayout===2&&o.d.exit.every((n,i)=>Math.abs(n-transferPoint[i])<=.01));
 if(i===-1){
   const trial=newTrial(book.pilot[book.chosen[0]].d);
   if(trial){book.pilot.push(trial);i=book.pilot.length-1}
 }
 if(i>=0)book.chosen[0]=i
}
// A revised map moves the transfer, not the buildings. Start a fresh haul
// clock and keep historical distances and production against the old trial.
const chosenPilot=book.pilot[book.chosen[0]].d;
// Recalculate a previous automatic haul against the continuous delivery route.
 // Keep its clock and inventory in the trial list. Manual lead distances stay manual.
 const newHaul=linked&&chosenPilot.closest&&chosenPilot.pieces===6&&chosenPilot.deliveryVersion!==2;
 const revised=revisedOrder(chosenPilot,transferPoint,route,overrides.metres!=null,!!scenario)
   ??(newHaul?{...chosenPilot,enableAt:0}:null);
if(revised&&connect(revised,revised.closest?undefined:revised.lead)){
 if(openingLaunch)startLaunch(book,revised);
 else{
   const id=JSON.stringify(revised);
   const match=book.pilot.findIndex(r=>!r.launch&&JSON.stringify(r.d)===id);
   book.chosen[0]=match<0?book.pilot.push({d:revised,t:0})-1:match
 }
}
$('study').onclick=()=>{save();studyUrl.searchParams.delete('view');studyUrl.searchParams.set('study','liners');location.assign(studyUrl.href)};

let bare=studyUrl.searchParams.get('aerial')==='1',after=!bare&&studyUrl.searchParams.get('after')==='1';
let parkStudy,approaches;
let expanded=false,moving=false,cleared=book.cleared,run=!book.pilot[book.chosen[0]].t&&!book.cleared,speed=1;
let replay=null,chapterLift=null;
const nudge=new T.Vector3(),launchAim=new T.Vector3();let closer=1,shownHeight=1;
let linerType='B',guides,yaw,pitch,size,view='yard',notice='',selected=0,sim,cfg,positions,assembly,drawFace,detail,sheds=[],centre,wide;
const target=new T.Vector3(),caster=new T.Raycaster(),floor=new T.Plane(new T.Vector3(0,1,0),0);
const buttons=[...document.querySelectorAll('[data-view]')];
const nfmt=n=>n==null?'—':Number.isFinite(n)?n.toLocaleString('en-AU',{maximumFractionDigits:2}):'—';
const list=()=>expanded?book.regional:book.pilot;
const record=()=>list()[book.chosen[+expanded]];
const stamp=t=>'Day '+(1+Math.floor(t/1440))+' · '+[Math.floor(t/60)%24,Math.floor(t)%60].map(v=>String(v).padStart(2,'0')).join(':');
function sharePilot(){
 if(touringFrame||expanded||!cfg.linerTrial)return;
 try{localStorage.setItem(pilotKey(south,variant),JSON.stringify(cfg))}catch{storageWarning='Local saving unavailable'}
}
function save(){
 if(replay||touringFrame)return;
 record().t=sim.t;record().hold=hold;
 try{localStorage.setItem(storeKey,JSON.stringify(book))}catch{storageWarning='Local saving unavailable'}
}
let hold='',markBins;
const stockFields=['starter','sandSpace','residueSpace','externalLimit','binder','grout','binderLimit','groutLimit'];
function limits(){
 const read=(id,blank=null)=>!$(id).validity.valid?NaN:$(id).value===''?blank:$(id).valueAsNumber;
 const external=read('externalLimit'),starter=read('starter',0);
 return {sand:read('sandSpace',0),residue:read('residueSpace',0),
    supply:external==null&&Number.isFinite(starter)?null:external+starter,
    binder:read('binder'),grout:read('grout'),binderLimit:read('binderLimit'),groutLimit:read('groutLimit')};
}
function moveClock(t){
 hold=checkedAdvance(sim,t,limits());
 if(hold){run=false;save()}
 return hold
}
function restore(){
 hold=record().hold||'';
 for(const id of stockFields)$(id).value=record().limits?.[id]??$(id).defaultValue;
 cfg=record().d;sim=createRun(cfg);advance(sim,record().t);
 selected=0;layout();focus(cleared?'site':'yard')
}
function hub(d){
 if(expanded)return [0,0];
 const e=linked&&entryFor(d);
 return e?[e.hub.x,e.hub.z]:transfer(d).map((n,i)=>n+d.offset[i])
}
function locations(d){
 const [u,v]=hub(d);
 return spine(d.bays).beds.map(([x,z])=>[u+x,v+z])
}
function discard(group){
 if(!group)return;
 const assets=new Set();
 group.traverse(o=>{
   if(o.isInstancedMesh)o.dispose();
   if(o.geometry)assets.add(o.geometry);
   if(o.material){assets.add(o.material);if(o.material.map)assets.add(o.material.map)}
 });
 for(const a of assets)a.dispose();
 scene.remove(group)
}
let recovery;
const haul=haulPanel(focus,()=>{dirty=true});
const reservations=()=>entry&&!south?[...launch.reserve,...(entry.central?[...centralFrontage,...staffReserve,northTransferReserve(entry)]:frontage)]:launch.reserve;
let entry,entryTrack,lab,site,campus,building,groundsView,plantGroup,shopGroup,roof=false,flight=null,composition;
const visit=tour(studyUrl.searchParams,focus,()=>{dirty=true});
const roads=roadPanel(studyUrl,route,()=>{dirty=true});
 $('roads').onclick=()=>{
   focus('entry');
   flight=null;
   const p=trolley(entry,entry.length*.55,0).world;
   target.set(p.x,1,p.z);size=W()<740?37:45;pitch=1.1;
   if(W()>=740)target.add(new T.Vector3(8*Math.cos(yaw),0,-8*Math.sin(yaw)));
   roads.show()
 };
 $('rideRoad').onclick=()=>{replay.playing=false;roads.show()};
const pins=campusPins(T,key=>key==='routes'?$('routes').click():key==='ride'?beginLoading():focus(key));
$('foundation').value=studyUrl.searchParams.get('support')==='ground'?'ground':'raised';
$('foundation').onchange=()=>focus(view);
const workshopView=k=>['modules','test','cutter','section'].includes(k);
function labControls(){
 const active=workshopView(view),shop=view==='modules'||view==='cutter';
 $('workbench').hidden=!active;
 $('badge').hidden=cleared||active;
 $('assemblyTools').hidden=!shop;$('laneTools').hidden=shop;
 opening.set(0,0,-1,-1);
 renderer.clippingPlanes=[];
 if(!lab)return;
 const buried=$('foundation').value==='ground'&&!cleared;
 if(buried){
   const [sx,sz]=hub(cfg),cut=lab.opening;
   laneAxis.copy(cut.axis);opening.set(sx+cut.x,sz+cut.z,cut.halfLength,cut.radius);
   if(view==='section'){
     // Clip the foreground apron only in section so the soil profile is exposed.
     renderer.clippingPlanes=[lab.clip(sx,sz)]
   }
 }
 const key=$('insert').value,info=lab.options[key],drop=+$('drop').value/1000;
 const separation=+$('separate').value/100;
 const result=lab.pose(view==='growth'?'yard':view==='modules'?'shed':view,shop?separation:0,roof,key,drop,+$('travel').value/100,$('modulePick').selectedIndex,buried);
 if(!active)return;
 $('supportNote').hidden=shop;
 $('supportNote').textContent=shop?'':(buried?'Flush rim · 180 mm trial bedding and backfill · Support capacity untested':'Raised steel frame')+' · '+Math.round(lab.length/sim.plan.width)+' rings at '+Math.round(sim.plan.width*1000)+' mm';
 $('reading').classList.toggle('warn',!shop&&result?.margin<0);
 $('cover').textContent=roof?'Open roof':'Show tent';
 $('cover').setAttribute('aria-pressed',String(roof));
 $('nose').textContent=view==='cutter'?'Whole machine':'Cutter detail';
 $('endView').textContent=view==='section'?'Along lane':'End section';
 $('dropValue').textContent=drop.toFixed(3)+' m';
 $('testPosition').textContent=info.length?((lab.length-info.length)*$('travel').value/100).toFixed(1)+' m':'';
 $('drop').parentElement.hidden=$('balanceDeck').hidden=!result;
 $('travel').parentElement.hidden=!result||key==='utility';
 if(shop){
   $('reading').textContent=lab.machineLabel;
 }else{
   const gap=result?Math.abs(result.margin*1000):0;
   $('reading').textContent='Ø '+cfg.inner.toFixed(3)+' m clear · '+lab.length.toFixed(2)+' m lane'+(result?
     ' · '+info.width.toFixed(2)+' × '+(info.frameTop??info.height).toFixed(2)+' m gauge'+(info.returnTop?' + return to '+info.returnTop.toFixed(2)+' m':'')+' · '+(gap<1?'<1':Math.round(gap))+' mm '+(result.margin<0?'intrusion':'radial margin')+' at '+result.edge:' · Open invert')
 }
}
function refreshLab(){
 labControls();
 if(view==='cutter'){const [dx,,dz]=lab.camera('cutter'),[sx,sz]=hub(cfg);target.x=sx+dx;target.z=sz+dz}
 dirty=true
}
$('cover').onclick=()=>{roof=!roof;focus('modules')};
$('nose').onclick=()=>{roof=false;focus(view==='cutter'?'modules':'cutter')};
$('endView').onclick=()=>focus(view==='section'?'test':'section');
for(const id of ['insert','separate','drop','travel','modulePick'])$(id).oninput=refreshLab;
$('balanceDeck').onclick=()=>{
 const info=lab.options[$('insert').value];
 $('drop').value=Math.round(gauge(cfg.inner/2,info,0).balanced*1000);refreshLab()
};
function layout(){
 discard(assembly);discard(drawFace?.root);discard(detail?.root);
 assembly=new T.Group();scene.add(assembly);
 positions=locations(cfg);
 const geom=linerKit(T,cfg,sim.plan);
 const [sx,sz]=hub(cfg),plant=spine(cfg.bays);
 entry=linked&&!expanded?entryFor(cfg):null;
 if(!expanded)launch.reset(cfg,sim.plan.width,[sx,sz],entry?.pad);
 entryTrack=entry?buildEntry(T,assembly,entry):null;
 document.querySelector('[data-view=entry]').hidden=!entry||cleared;
 roads.attach(cleared?null:entry,entryTrack);
 const g=new T.Group();g.position.set(sx,.36,sz);assembly.add(g);
 sheds=[{g,tick:equipment(T,g,false,geom,cfg,sim.plan)}];
 markBins=binMarkers(T,g);
 site=entry?.site??workshopSite(sx,sz,cfg.bays,expanded,parcel);
 g.rotation.y=site?.plantYaw||0;
 campus=expanded||cleared?null:createCampus(T,assembly,sx,sz,cfg.bays,site,reservations(),parcel,{...entry?.pins,...cfg.placements});
 recovery=campus&&entry&&!south?createRecovery(T,assembly,entry):null;
 if(recovery&&entry.central)recovery.root.add(streets(T,true));
 haul.attach(recovery,sim);
 document.querySelector('[data-view=wash]').hidden=$('toWash').hidden=!recovery;
 plantGroup=g;
 shopGroup=new T.Group();shopGroup.position.copy(g.position);assembly.add(shopGroup);
 lab=site?workshop(T,shopGroup,site,cfg,sim.plan,geom):null;
 groundsView=campus?grounds(T,assembly,campus,launch,alignment,origin,south):null;
 building=campus?.office?office(T,assembly,campus.office,label.toUpperCase()):null;
 if(lab){
   const requested=studyUrl.searchParams.get('insert');
   const previous=$('insert').value||(Object.hasOwn(lab.options,requested)?requested:'liner');
   $('insert').replaceChildren(...Object.entries(lab.options).map(([k,o])=>new Option(o.title,k)));
   $('insert').value=previous;
   $('drop').max=Math.ceil(Math.max(1.8,cfg.inner/2)*1000)
 }
 guides=new T.Group();assembly.add(guides);
 if(!expanded){
   const exit=transfer(cfg);
   const point=new T.Vector3(exit[0],2,exit[1]);
   const marker=new T.Mesh(new T.RingGeometry(3.2,4,48),new T.MeshBasicMaterial({color:0xffcf6f,depthTest:false}));
   marker.rotation.x=-Math.PI/2;marker.position.copy(point);marker.renderOrder=5;guides.add(marker);

 }
 const cx=sx+plant.centre,cz=sz;
 centre=[cx,cz];wide=plant.width;
 if(expanded){
   const products=new T.Group();products.position.set(cx,.36,32);assembly.add(products);equipment(T,products,true)
 }
 const root=new T.Group();scene.add(root);
 drawFace={root,tick:face(T,root,geom,cfg,sim.plan)};
 const cutaway=new T.Group();scene.add(cutaway);
 detail={root:cutaway,tick:inspect(T,cutaway,cfg,sim.plan,geom)};
 $('study').hidden=expanded||cleared||cfg.linerTrial||cfg.diameter<comparison().outer;
 document.querySelector('[data-view=stock]').hidden=!cfg.linerTrial;
 $('reference').hidden=!cfg.linerTrial;
 for(const field of [$('reserve'),$('finishMin')]){field.disabled=!cfg.linerTrial;field.required=!!cfg.linerTrial}
 $('move').hidden=expanded||cleared;
 $('clear').hidden=expanded;$('clear').textContent=cleared?'Restore pilot':'Pack up';
 $('expand').textContent=expanded?'Dunwich pilot':'Scale up';
 $('setup').disabled=cleared;
 $('nearest').hidden=expanded;
 document.querySelector('h1').textContent=expanded?'Regional production yard':parcel.name;
 $('otherSite').hidden=expanded;$('otherSite').textContent=south?'Compare North →':'Compare South →';
 $('phase').textContent=cleared?'Packed up · run retained':(expanded?'Unlocated regional trial':cfg.linerTrial?'Dunwich · liner trial':'Dunwich pilot')+' · '+cfg.bays+' banks · '+nfmt(sim.plan.area+(site?apron.area:0))+' m²'+(site?' plant + workshop':' · no room for workshop');
 if(!expanded&&!cleared)$('phase').textContent=alignmentName[choice]+' · '+cfg.bays+' banks · '+nfmt(route)+' m loop';
 $('phase').dataset.plant=$('phase').textContent;
 $('products').hidden=!expanded&&!campus?.zones.length;
 $('feeds').hidden=expanded||cleared;
 $('nextSite').hidden=!cleared;
 document.querySelector('[data-view=launch]').hidden=document.querySelector('[data-view=shed]').hidden=expanded||cleared;
 $('routes').hidden=expanded||cleared;
 document.querySelector('[data-view=garden]').hidden=expanded;
 document.querySelector('[data-view=office]').hidden=!building;
 document.querySelector('[data-view=growth]').hidden=!building||!site||!campus.garden;
 buttons[0].textContent=expanded?'Plan':'Site';
 buttons.forEach(b=>b.disabled=cleared&&!['site','garden'].includes(b.dataset.view)||!site&&workshopView(b.dataset.view));
 $('badge').hidden=$('play').hidden=cleared;
 $('bay').textContent='Bank '+(selected+1);
 $('bay').disabled=cleared;
 dirty=true
}
const sand=sandView({launch,focus,embedded:touringFrame});
$('toWash').onclick=()=>focus('wash');
function focus(key){
 closer=1;nudge.set(0,0,0);
 if(key==='wash'&&!recovery)key='site';
 if(key!=='launch'&&(sand.active||launch.section))sand.leave();
 roads.hide();
 const previous=view;
 const growth=key==='growth',officeView=key==='office',touring=growth||officeView;
 const fly=growth&&view==='growth'&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
 const start=[...target.toArray(),yaw,pitch,size];
 const sitePlan=!!campus&&key==='site'&&!moving;
 const future=sitePlan&&after,aerial=sitePlan&&(bare||future);
 if(!sitePlan&&key!=='yard')after=false;
 if(sitePlan&&!approaches){
   approaches=siteRoutes(T,parcel,anchor,ref,choice);scene.add(approaches)
 }
 if(future&&!parkStudy){
   parkStudy=proposedStation(T,parcel,anchor);scene.add(parkStudy)
 }
 if(parkStudy)parkStudy.visible=future;
 if(approaches)approaches.visible=sitePlan&&!bare;
 $('after').hidden=!campus||moving||!['site','yard'].includes(key);
 $('after').textContent=future?'Show yard':'After works';
 $('after').setAttribute('aria-pressed',String(future));
 $('aerial').hidden=!campus||moving||!['site','yard'].includes(key);
 $('aerial').textContent=aerial&&!future?'Show yard':'Before works';
 $('aerial').setAttribute('aria-pressed',String(aerial&&!future));
 const chapter=growth?visit.chapter:aerial?0:Infinity;
 view=key;
 const parking=parkStudy?.userData.plan;
 $('phase').textContent=future?(parking?'After works · '+parking.spaces+' bays · '+anchor.bearing.toFixed(1)+'°':'Route only · Station does not fit'):aerial?'Before works · Aerial and study boundary':officeView?'3 × 40 ft · '+officeScale:$('phase').dataset.plant;
 $('nextSite').hidden=!cleared&&!(future&&parking);
 visit.show(key,cfg,sim.plan,south,!!campus?.zones.length,choice);
 chapterLift=chapter===2&&cfg.pieces===6&&cfg.linerTrial&&!sim.plan.stop&&sim.plan.bound.pace>0?firstLifts({...cfg}):null;
 if(chapter===2&&!chapterLift)$('stageControls').hidden=true;
 if(chapter===3&&site){
   const [cx,cz]=hub(cfg),{x,z,turn}=launch.pad;
   const span=Math.hypot(cx+site.dx-(x-15*Math.cos(turn)),cz+site.dz-6*site.sign-(z+15*Math.sin(turn)));
   $('scaleNote').textContent=entry?(entry.door?'Shop door to rails 10.5 m':'Factory parallel to launch')+' · Trolley approach '+entry.length.toFixed(1)+' m · TBM transfer 0 m':'Parts shop to shed ≈ '+Math.round(span)+' m direct · Assembled TBM transfer 0 m'
 }
 if(growth&&[3,4].includes(chapter)&&conflict(launch.footprints)){
   $('scaleNote').textContent='Launch held · Check the layout';
   $('motion').textContent='Open Launch and realign the shed, or use Reposition to clear the footprint.'
 }
 const other=new URL(location.href);
 other.searchParams.delete('options');
 compareSite(other.searchParams,choice,south);
 other.searchParams.set('view',(key==='products'||key==='wash')&&!south?'site':key);
 if(aerial&&!future)other.searchParams.set('aerial','1');else other.searchParams.delete('aerial');
 if(future)other.searchParams.set('after','1');else other.searchParams.delete('after');
 if(sand.active)other.searchParams.set('step','hopper');else if(launch.section&&key==='launch')other.searchParams.set('step','section');else other.searchParams.delete('step');
 if(growth)other.searchParams.set('chapter',visit.chapter+1);
 if(officeView)other.searchParams.set('room',visit.room);
 if(key==='launch'||key==='shed')other.searchParams.set('drive',$('heads').value==='both'&&!south?'forward':$('heads').value);
 $('otherSite').href=other.href;
 const returnState={linked,view:future?'after':aerial?'aerial':sand.active?'hopper':launch.section&&key==='launch'?'cutaway':key};
 const source=new URL(studyUrl);
 if(!linked&&['launch','shed'].includes(key))source.searchParams.set('drive',$('heads').value);
 for(const [a,href] of references)a.href=trialHref(href,source,returnState);
 document.body.classList.toggle('site-overview',['site','products','yard','entry'].includes(key));
 const [x,z]=centre,closeup=['liner','ring'].includes(key),faceView=view==='face'||closeup;
 selected%=positions.length;
 const [a,b]=positions[selected],[sx,sz]=hub(cfg);
 const views={
   site:expanded?[x,0,z+12,0,1.5707,wide*1.36]:[0,0,0,0,1.5707,352],
   yard:[x,1,z+(site?site.dz*.34:0)+(expanded?9:0),.21,.98,Math.max(expanded?132:112,wide*1.03)],
   bins:[sx+9.65,1.7,sz+10,0,.92,18],batch:[sx+12,3,sz-7,-.32,.66,24],cure:[a,2,(b+sz)*.5,.32,.84,22],
   dispatch:[sx+7,4.7,sz-1,-.5,.48,22],products:[x,1,32,.23,.65,25],
   stock:[a,1.4,sz+Math.sign(b-sz)*2.25,.54,.78,13],liner:[0,.22,0,-.41,.74,Math.max(2.5,sim.plan.width*1.84)],ring:[0,0,-sim.plan.width*.57,.52,.33,Math.max(9.55,sim.plan.width*5.35)],
   face:[1.15,.28,-1,.38,.27,12.5]
 };
 if(campus){
   const [cx,cz,W,D]=campus.bounds,[px,pz,span]=campus.products;
   // The frontage view includes the three street links outside the
   // construction footprint, with room for labels at either end.
   views.site=entry?.central?[0,0,-4,0,1.5707,336]:[cx,0,cz,0,1.5707,Math.max(W,D)];
   views.products=[px,1,pz,0,1.11,span];
   campus.root.visible=chapter>=5&&!officeView;
   if(recovery)recovery.root.visible=campus.root.visible;
   plantGroup.visible=chapter>=2&&!officeView;
   shopGroup.visible=chapter>=3&&!officeView;
   if(entryTrack){entryTrack.root.visible=shopGroup.visible;entryTrack.bridge.visible=false}
   groundsView.deck.visible=chapter>=3&&!officeView;
   groundsView.axis.visible=growth&&[0,3,4].includes(chapter)||['yard','entry','shed','launch'].includes(key);
   if(building){
     building.root.visible=chapter>=1;
     building.show(officeView?visit.room:null);
     views.office=building.camera(visit.room)
   }
   // Keep the workshop, loop approach and adjacent archive together in frame.
   const core=[...campus.occupied,...launch.footprints].map(({x,z,width,depth,w=width,d=depth,angle=0})=>({
     x,z,width:w*Math.abs(Math.cos(angle))+d*Math.abs(Math.sin(angle)),
     depth:w*Math.abs(Math.sin(angle))+d*Math.abs(Math.cos(angle))
   }));
   const minX=Math.min(...core.map(p=>p.x-p.width/2)),maxX=Math.max(...core.map(p=>p.x+p.width/2));
   const minZ=Math.min(...core.map(p=>p.z-p.depth/2)),maxZ=Math.max(...core.map(p=>p.z+p.depth/2));
   views.yard=[(minX+maxX)/2,1,(minZ+maxZ)/2,.07,1.16,(maxX-minX)*1.12,(maxZ-minZ)*1.04];
   if(entry){
     const p=at(entry.pad,south?-20:4,south?-13:12);
     views.entry=[p.x,1,p.z,entry.pad.angle+(south?.06:Math.PI-.09),1.09,south?83:89,south?63:66]
   }
   if(growth){
     const {x:ax,z:az,turn}=launch.pad;
     const onAxis=(d,y,angle,pitch,w,h)=>[ax-d*Math.cos(turn),y,az+d*Math.sin(turn),turn+angle,pitch,w,h];
     views.growth=[
       [cx,0,cz,0,1.56,W*1.06,D*1.04],building.camera('front'),
       chapterLift?chapterLift.camera:[x,1,z,.08,1.05,wide*1.18,55],
       views.entry??onAxis(15,3.4,-.38,.49,39,23),
       onAxis(24,0,south?-.1:Math.PI-.1,1.02,80,42),
       campus.zones.length?[px,1,pz,.08,1.1,span*1.26,span]:[sx+10,2,sz,.25,.82,44,39],
       [cx,0,cz,0,1.57,W*1.1,D*1.1]
     ][chapter]
   }
 }
 labControls();
 const haulCamera=haul.show(key==='wash');
 if(haul.active){
   views.wash=haulCamera;run=false;$('badge').hidden=true;
   $('phase').textContent='Wash plant · illustrative trip · production paused';
 }
 const stageLaunch=!!campus&&!aerial&&(['yard','site','wash','entry','dispatch','stock','cure','batch','bins'].includes(key)||growth&&chapter>=3);
 if(key==='shed'&&previous!=='shed')launch.cue(0);
 if(key==='launch'&&previous==='growth'&&visit.chapter===4)launch.cue(.4);
 launch.show(key==='launch'||key==='shed',stageLaunch,key==='site'?0:1);
 if(haul.active)launch.illustrate(1,1);
 const displayGarden=key==='garden'||campus&&chapter>=3&&!officeView&&!faceView;
 garden.show(key,displayGarden?(groundsView?.pad??{x:-37,y:.012,z:-106,turn:0,reverse:false}):null);
 $('play').hidden=cleared||launch.active||garden.active||haul.active||touring;
 if(touring||aerial)run=false;
 if(touring){$('badge').hidden=true;$('play').hidden=true}
 document.body.classList.toggle('before-works',aerial);
 const labels=[];
 if(campus&&!moving&&!aerial&&['yard','site','entry'].includes(key)){
   const {office,garden}=campus;
   if(garden&&key!=='entry')labels.push(['Machine Garden','garden',garden.x,6,garden.z]);
   if(office&&key!=='entry')labels.push(['Office · 24/7','office',office.x,4,office.z]);
   if(lab){
     const [dx,dz]=lab.point(0,-6);
     labels.push(['Parts shop','modules',sx+dx,7,sz+dz])
   }
   if(entry){
     const mill=at(entry.hub,key==='entry'?6:13,-5);
     labels.push(['Ring factory','dispatch',mill.x,6,mill.z]);
     if(key==='entry'||key==='site'||key==='yard'){
       const p=trolley(entry,entry.length*.54,0).world;
       labels.push(['Follow a ring · '+entry.length.toFixed(1)+' m','ride',p.x,2,p.z])
     }
   }
   const {x:lx,z:lz,turn}=launch.pad;
   labels.unshift([conflict(launch.footprints)?'Launch held':'TBM shed · Launch','shed',lx-15*Math.cos(turn),10,lz+15*Math.sin(turn)]);
   if(key==='site'){
     const station=ref.points.some(p=>p.name.startsWith('Mallon')&&south===(p.name==='Mallon Street South'));
     const [tx,tz]=transfer(cfg);
     labels.unshift([station?(variant==='central'&&entry?'Dive · Future station':'Station'):'Transfer','routes',tx,2,tz])
   }
   if(recovery&&key==='site')labels.unshift(['Wash plant · Loadout','wash',-45,11,recovery.wash.z]);
   if(key==='site'&&campus.zones.length)labels.push(['Sand reuse','products',campus.products[0],6,campus.products[1]]);
 }
 if(key==='site'&&entry?.central&&!moving&&(!aerial||future)){
   const names=[future?'Mallon St · Parking':'Mallon St · Trucks',future?'Mitchell Cres · Parking':'Mitchell Cres · Staff','Finnegan St · Walk'];
   streetEnds.forEach(([x,z],i)=>labels.push([names[i],'routes',x,1,z]))
 }
 pins.set(labels);
 tools.key(key==='site'&&!aerial?[{colour:'#37e5c0',text:'Dunwich loop'},{colour:'#68adff',text:'Bummiera line'},{colour:'#ffd856',text:'Airport line'}]:
  ['yard','entry','shed','launch'].includes(key)&&!launch.section?[{colour:'#58ffda',text:'Tunnel route'},{kind:'dash',colour:'#64ffea',text:'First drive'}]:[]);
 tools.naming(!!labels.length||key==='garden');
 if(garden.active){
   run=false;views.garden=garden.camera();$('badge').hidden=true
 }
 if(launch.active){
   run=false;views[key]=sand.camera();$('badge').hidden=true
 }
 if(lab)for(const k of Object.keys(lab.cameras)){
   const [dx,y,dz,angle,tilt,extent]=lab.camera(k);
   views[k==='shed'?'modules':k]=[sx+dx,.36+y,sz+dz,angle,tilt,extent]
 }
 if(entry&&(['batch','cure','dispatch','stock','bins'].includes(key)||growth&&(chapter===2||chapter===5&&!campus.zones.length))){
   const a=views[key],p=at(entry.hub,a[0]-sx,a[2]-sz,a[3]);
   views[key]=[p.x,a[1],p.z,p.angle,...a.slice(4)]
 }
 const [u,v,w,r,e,h,depth]=views[key==='modules'&&roof?'tent':key];
 composition=depth?depth/h:null;
 flight=fly?{start,end:[u,v,w,r,e,h],t:0}:null;
 target.set(u,v,w);yaw=r;pitch=e;size=h;dirty=true;
 guides.visible=!aerial&&chapter===0;assembly.visible=!cleared&&!faceView&&!aerial;drawFace.root.visible=key==='face';detail.root.visible=closeup;
 $('inspect').hidden=!closeup;$('split').hidden=key==='liner';
 $('bay').hidden=haul.active||moving||closeup||workshopView(key)||launch.active||garden.active||touring;
 if(closeup){
   const p=sim.plan;
   if(!p.parts.some(v=>v.type===linerType))linerType='B';
   const part=p.parts.find(v=>v.type===linerType);
   detail.tick(key==='liner',+$('spread').value/100,linerType);
   $('inspectOther').hidden=key!=='liner'||!p.parts.some(v=>v.type==='A');
   $('inspectOther').textContent=linerType==='A'?'Show wide piece':'Show narrow piece';
   $('partTitle').textContent=key==='liner'?'Liner '+linerType+' · '+part.degrees+'° arc':p.pieces+' pieces per ring';
   $('partText').textContent=key==='liner'?
     nfmt(p.thickness*1000)+' mm wall · '+nfmt(p.width*1000)+' mm pitch\n'+nfmt(p.volume*part.degrees/360)+' m³ per piece'+(p.setMass?' · '+nfmt(p.setMass*part.degrees/360)+' t':'')+'\nLift socket, locating sockets, bolt pockets and black edge seal.':
     nfmt(cfg.inner)+' m clear · '+nfmt(cfg.outer)+' m outside\n'+(cfg.linerTrial&&p.pieces===6?'2 × 45° + 4 × 67.5° · trial split':'Equal sectors')+' · staggered joints'
 }
 base.visible=expanded&&!faceView;field.visible=!faceView;
 field.position.y=expanded?-.045:-2;
 ground.visible=!expanded&&!faceView;$('credit').hidden=!ground.visible;
 scene.background.set(faceView?0x112830:0xabc6c8);
 sky.intensity=1.55;sun.intensity=2.14;
 const span=haul.active?85:officeView||chapter===1?10:growth||key==='yard'||key==='entry'?150:launch.active||garden.active?65:closeup?6:campus&&key==='site'?155:campus&&key==='products'?99:key==='yard'||key==='site'?wide:28;
 sun.target.position.copy(target);sun.position.copy(target).add(new T.Vector3(-70,180,110));
 Object.assign(sun.shadow.camera,{left:-span,right:span,top:span,bottom:-span,far:500});
 sun.shadow.camera.updateProjectionMatrix();
 buttons.forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.view===({cutter:'modules',section:'test'}[key]||key))));
 measureControls()
}
// Fit the selected area between the live controls. Measuring on layout changes,
// rather than during playback, also keeps the user's orbit and zoom on resize.
const footer=document.querySelector('footer'),head=document.querySelector('header');
let topInset=0,bottomInset=0,covered=[];
function measureControls(){
 const over=!stacked()&&!sideways.matches&&!tools.open;
 topInset=over?Math.max(...[...head.children,$('badge')].map(el=>el.getBoundingClientRect().bottom)):0;
 document.body.style.setProperty('--story-top',(topInset+8)+'px');
 bottomInset=over?footer.offsetHeight:0;tools.free();covered=tools.blocked();
 document.body.style.setProperty('--yard-controls',bottomInset+'px');
 const bar=$('cameras'),active=bar.querySelector('[aria-pressed=true]');
 if(active&&bar.scrollWidth>bar.clientWidth){
   bar.scrollLeft=active.offsetLeft+(active.offsetWidth-bar.clientWidth)/2
 }
 dirty=true
}
const controlsObserver=new ResizeObserver(measureControls);
controlsObserver.observe($('stage'));new ResizeObserver(()=>resize()).observe($('stage'));
for(const el of [head,$('badge'),footer,$('haulPanel'),$('gardenPanel'),$('launchPanel'),$('story')])controlsObserver.observe(el);
function overviewSize(){
 const available=Math.max(H()*.25,H()-topInset-bottomInset);
 camera.setViewOffset(W(),H(),0,(bottomInset-topInset)/2,W(),H());
 const fit=(width,depth)=>Math.max(width/camera.aspect,depth*H()/available);
 if(view==='products'){
   // Keep the six pads and their signs in frame without fitting the whole site.
   const [x,z,span]=campus.products;
   const width=Math.max(...campus.zones.map(p=>2*Math.abs(p.x-x)+p.width));
   const depth=Math.max(...campus.zones.map(p=>2*Math.abs(p.z-z)+p.depth));
   return size/span*fit((width+8)*1.10,depth+16)
 }
 if(entry?.central)return size/336*fit(368,336);
 const [,,width,depth]=campus.bounds;
 return size/Math.max(width,depth)*fit(width,depth)*1.06
}
function apronSize(){
 if(touringFrame&&launch.section)return size*Math.max(.68,1.05/camera.aspect);
 if(touringFrame&&sand.active)return size*Math.max(1,1.47/camera.aspect);
 const panel=$(garden.active?'gardenPanel':'launchPanel');
 // On an upright phone the panel sits under the picture, so it hides nothing.
 const apart=stacked()||tools.open,side=!apart&&(W()>(garden.active?750:850)||H()<=590);
 const left=side?panel.offsetWidth+30:0,below=bottomInset+(side||apart?0:panel.offsetHeight+6);
 camera.setViewOffset(W(),H(),-left/2,(below-topInset)/2,W(),H());
 const visible=Math.max(H()*.24,H()-topInset-below);
 if(launch.section)return size*Math.max(1.04*H()/(W()-left),.52*H()/visible);
 if(garden.tower)return size*Math.max(1,.9*H()/(W()-left),1.12*H()/visible);
 return size*Math.max(1,1.4*H()/(W()-left),.84*H()/visible)
}
function fitComposition(){
 const story=view==='growth'||haul.active,panel=$(haul.active?'haulPanel':'story');
 const apart=stacked()||tools.open,side=story&&!apart&&(haul.active?W()>850||H()<=590:W()>750||H()<=560);
 const left=side?panel.offsetWidth+32:0;
 const below=bottomInset+(story&&!side&&!apart?panel.offsetHeight+10:0);
 const height=Math.max(H()*.2,H()-topInset-below);
 camera.setViewOffset(W(),H(),-left/2,(below-topInset)/2,W(),H());
 return size*Math.max(H()/(W()-left),composition*H()/height)
}
function frame(){
 camera.layers.set(launch.section?7:0);
 renderer.localClippingEnabled=!!launch.section;
 if(launch.active){
   $('credit').hidden=!!launch.section;
   sand.update();
   const [x,y,z,angle,tilt]=sand.camera();launchAim.set(x,y,z);target.copy(launchAim).add(nudge);
   if(launch.section){
     yaw=angle+T.MathUtils.clamp(yaw-angle,-.43,.43);
     pitch=T.MathUtils.clamp(pitch,.015,.31)
   }
   if(launch.playing)pitch=tilt
 }
 camera.clearViewOffset();
 const ratio=view==='site'?1.01:1.5;
 const extent=fitted()?apronSize()*closer:replay?size*Math.max(1.15/camera.aspect,H()/Math.max(H()*.4,H()-topInset-bottomInset)):
   composition?fitComposition():campus&&(view==='site'||view==='products')?overviewSize():size*Math.max(1,ratio/camera.aspect);
 if(replay)camera.setViewOffset(W(),H(),0,(bottomInset-topInset)/2,W(),H());
 // Keep the trolley camera below the overhead belts on the approach.
 // Fit narrow screens with the lens rather than backing through the plant.
 shownHeight=extent;
 const dist=replay?replay.distance:extent/(2*Math.tan(32*Math.PI/360));
 camera.fov=replay?T.MathUtils.clamp(360/Math.PI*Math.atan(extent*replay.fit/(2*dist)),6,120):32;
 const turn=yaw+(replay?.turn??0),tilt=T.MathUtils.clamp(pitch+(replay?.tilt??0),0,1.5707);
 camera.near=Math.max(.1,dist/50);camera.far=Math.max(2200,dist*2);camera.updateProjectionMatrix();
 camera.position.set(Math.sin(turn)*Math.cos(tilt),Math.sin(tilt),Math.cos(turn)*Math.cos(tilt)).multiplyScalar(dist).add(target);
 if(building?.root.visible)building.protectPrivacy(camera.position,target);
 camera.lookAt(target);camera.updateMatrixWorld();pins.project(camera,topInset,bottomInset,covered);if(garden.active||launch.active)garden.project(camera)
}
function resize(){
 if(!W()||!H())return;
 renderer.setSize(W(),H(),false);
 camera.aspect=W()/H();camera.updateProjectionMatrix();measureControls()
}
window.addEventListener('resize',resize);resize();
function place(active=false){
 const wasMoving=moving;
 if(active)bare=after=false;
 moving=active;notice='';canvas.classList.toggle('move',active);
 document.body.classList.toggle('placing',active);
 $('placement').hidden=!active;
 for(const key of ['hub','launch'])$('movePart').querySelector('[value='+key+']').disabled=!!entry;
 if(entry&&['hub','launch'].includes($('movePart').value))$('movePart').value='office';
 $('move').textContent=active?'Done':'Reposition';
 if(active||wasMoving){run=false;focus('site');placementHint()}
 dirty=true
}
function placementHint(message){
 const key=$('movePart').value;
 groundsView?.highlight(moving&&key,moving?currentPoint(key):null,key==='launch'&&!!conflict(launch.footprints));dirty=true;
 $('placeAngle').hidden=key!=='launch';
 $('mapAngle').value=$('padAngle').value;$('mapDegrees').value=$('mapAngle').value+'°';
 const info=key==='launch'?$('padNote').textContent:key==='hub'?'Move the factory and parts shop together.':'Move the centre of the yellow outline.';
 $('placementHint').textContent=message||info+' Tap the map or nudge 1 m.'+(entry?' Free layout separates the sheds and launch.':'');
 $('placeDefault').textContent=key==='launch'?'Align to loop':'Reset position'
}
function currentPoint(key){
 if(key==='hub')return hub(cfg);
 const p=key==='launch'?(launch.footprints.length===1?launch.footprints[0]:launch.pad):campus[key];
 return p?[p.x,p.z]:[0,0]
}
function moveEquipment(x,z,reset=false){
 const key=$('movePart').value;
 if(key==='launch'){
   if(reset)launch.alignPad();else launch.movePad(x,z);
   placementHint();return
 }
 const changed={...cfg,placements:{...cfg.placements}},exit=transfer(cfg);
 if(key==='hub'){
   if(reset)[x,z]=baseHub(cfg.bays);
   changed.offset=[x-exit[0],z-exit[1]];changed.closest=true;
   if(!connect(changed))return placementHint('Keep the full plant and parts shop inside the gold outline.')
 }else if(reset)delete changed.placements[key];
 else changed.placements[key]=[x,z];
 const [u,v]=hub(changed);
 const workshopPad=entry?.site??workshopSite(u,v,changed.bays,false,parcel);
 const next=campusLayout(u,v,changed.bays,workshopPad,reservations(),parcel,{...entry?.pins,...changed.placements});
 if(!next.office||!next.garden||padConflict(launch.reserve,next)||padConflict(launch.footprints,next))
   return placementHint('No clear space for this layout. Try another position or realign the launch pad.');
 for(const [id,[a,b]] of Object.entries(changed.placements)){
   if(Math.hypot(a-next[id].x,b-next[id].z)>.001)
     return placementHint('That position crosses another footprint or the site boundary. Try a clear patch.')
 }
 // A move after dispatch starts a new trial because haul distances change.
 if(key==='hub'&&sim.shipped){
   save();changed.enableAt=0;list().push({d:changed,t:0,limits:record().limits});book.chosen[0]=list().length-1
 }else record().d=changed;
 const previousSize=size;
 restore();focus('site');size=previousSize;save();sharePilot();
 try{localStorage.setItem(placementKey,JSON.stringify({hub:[u,v],placements:cfg.placements}))}
 catch{storageWarning='Local saving unavailable'}
 placementHint(storageWarning||'Placed. Tap another spot or nudge 1 m. Clearances are illustrative.')
}
$('movePart').onchange=()=>placementHint();
$('mapAngle').oninput=()=>{launch.turnPad(+$('mapAngle').value);placementHint()};
$('aerial').onclick=()=>{
 const keep=view==='site'&&campus,previous=keep?[size,yaw,pitch]:null;
 after=false;bare=!(bare&&keep);focus('site');
 if(keep)[size,yaw,pitch]=previous
};
$('after').onclick=()=>{
 const keep=view==='site'&&campus,previous=keep?[size,yaw,pitch]:null;
 bare=false;after=!(after&&keep);focus('site');
 if(keep)[size,yaw,pitch]=previous
};
$('placeDefault').onclick=()=>moveEquipment(0,0,true);
$('placeDone').onclick=()=>place();
for(const b of document.querySelectorAll('[data-step]'))b.onclick=()=>{
 const [x,z]=currentPoint($('movePart').value),[a,c]=b.dataset.step.split(',').map(Number);
 moveEquipment(x+a,z+c)
};
$('inspectOther').onclick=()=>{linerType=linerType==='A'?'B':'A';focus('liner')};
$('spread').oninput=()=>{detail.tick(false,+$('spread').value/100);dirty=true};
buttons.forEach(btn=>btn.onclick=()=>{
 place();bare=false;after=false;
 const key=btn.dataset.view;
 if(key==='launch'&&!launch.active&&launch.progress<.4)launch.cue(.4);
 focus(key)
});
routeChooser(T,draft,choice,()=>cfg,()=>{
 run=false;save();dirty=true;accessPlan($('northAccess'),entry,anchor,after)
});
$('inspectModules').onclick=()=>{roof=false;focus('modules')};
$('toShed').onclick=()=>focus('shed');
$('gardenFromLaunch').onclick=()=>focus('garden');
$('move').onclick=()=>place(!moving);
$('clear').onclick=()=>{
 place();cleared=book.cleared=!cleared;run=false;save();layout();focus(cleared?'site':'yard')
};
$('expand').onclick=()=>{
 place();save();run=false;expanded=!expanded;cleared=!expanded&&book.cleared;
 if(!list().length)list().push({d:{...cfg,regionalTrial:true,bays:Math.min(24,cfg.bays*2),lead:null,returnLead:null,closest:false,paths:null,enableAt:0},t:0});
 restore()
};
$('bay').onclick=()=>{
 selected=(selected+1)%(view==='face'?cfg.machines:cfg.bays);
 focus(view==='face'?'face':['site','yard','products'].includes(view)?'cure':view)
};
const fields=[...$('trial').querySelectorAll('input')];
for(const el of fields){
 if(ranges[el.id])[el.min,el.max]=ranges[el.id];
 if(el.type==='number'&&!el.step)el.step='any'
}
let closest=false;
function setup(){
 run=false;save();dirty=true;
 $('records').hidden=true;$('settings').hidden=false;
 $('runs').replaceChildren(...list().map((o,i)=>new Option('Run '+(i+1)+' · '+Math.round(o.d.metres).toLocaleString('en-AU')+' m · '+stamp(o.t)+' · '+o.d.machines+' TBM · '+o.d.bays+' banks',i)));
 $('runs').value=book.chosen[+expanded];
 $('bays').max=expanded?24:maxBays;closest=cfg.closest;
 for(const el of fields)el.value=cfg[el.id]??'';
 $('context').textContent=(args.has('metres')?'Studio '+(args.get('scope')==='network'?'network':'line')+' length supplied':'Example 3D loop')+' · '+cfg.machines+' drive(s). '+(cfg.linerTrial?'Trial values include transport speeds, moisture, density and mix recipe. ':'')+'Hoist time is editable. Zero spacing uses the larger of the segment chord and the trolley saddle span. The common mixer draws from recovered stock first. External feed covers any shortfall.';
 preview()
}
$('runs').onchange=()=>{book.chosen[+expanded]=+$('runs').value;restore();sharePilot();setup()};
$('setup').onclick=()=>{place();setup()};
$('close').onclick=()=>{$('settings').hidden=true};
$('audit').onclick=()=>{$('settings').hidden=true;$('records').hidden=false;dirty=true};
$('inspectBins').onclick=()=>{$('records').hidden=true;focus('bins')};
$('returns').oninput=e=>{
 if(stockFields.includes(e.target.id)){
   hold='';run=false;
   record().limits=Object.fromEntries(stockFields.map(id=>[id,$(id).value]));
   save()
 }
 dirty=true
};
$('dismiss').onclick=()=>{$('records').hidden=true};
window.addEventListener('keydown',e=>{if(e.key==='Escape'){$('settings').hidden=$('records').hidden=true;place();if(replay)endLoading()}});
function candidate(){
 const d={...cfg,closest:!!closest};
 for(const el of fields)if(!el.disabled)d[el.id]=el.type==='text'?el.value:el.value===''?null:el.valueAsNumber;
 if(!expanded&&!linked&&(!workshopSite(...hub(d),d.bays,false,parcel)||!fits(hub(d)[0]+spine(d.bays).centre,hub(d)[1],spine(d.bays).width/2,22)))
   throw Error('Allow room for production and the attached workshop inside the outline.');
 if(!expanded&&linked&&!connect(d,closest?undefined:d.lead))throw Error('The linked sheds would cross the site boundary. Reduce banks or use Free layout.');
 if(closest){
   if(!connect(d))throw Error('The yard would cross the outline. Move it or reduce the number of banks.');
   $('lead').value=nfmt(d.lead).replaceAll(',','')
 }else{
   d.paths=d.lead==null?null:spine(d.bays).beds.map(([x])=>x+d.lead);
   d.returnLead=d.lead==null?null:d.lead+14
 }
 return d
}
const beltFields=['bulk','returnLead','inPower','outPower','basePower','tariff','water','lead','inSpeed','outSpeed','wetRate','spacing','paths','closest','source'];
function edits(d){
 return Object.keys(d).filter(k=>JSON.stringify(cfg[k]??null)!==JSON.stringify(d[k]??null))
}
function preview(){
 $('apply').disabled=true;$('size').disabled=true;
 $('pitchStats').textContent='';
 $('routing').textContent='';$('feedback').textContent='';$('report').textContent='';$('need').textContent='';
 if(!$('trial').checkValidity()){$('feedback').textContent='Check the highlighted inputs.';return}
 try{
   const d=candidate(),p=design(d);
   const mean=arr=>arr.reduce((n,v)=>n+v,0)/arr.length;
   
   const r=streams(d,p);
   const reference=Math.ceil(d.metres/earlierRing),diff=reference-p.rings;
   $('pitchStats').textContent=[
     p.width.toFixed(4)+' m per ring · '+nfmt(p.rings)+' rings',
     nfmt(p.rings*p.pieces)+' pieces · '+nfmt(p.volume)+' m³ per ring',
     nfmt(Math.abs(diff))+(diff<0?' more':' fewer')+' ring builds vs 3 ft',
     nfmt(p.beds*p.pieces)+' moulds in use per bank · '+p.beds+' full sets',
     p.peakLift==null?'':nfmt(p.peakLift)+' t heaviest lift'
   ].filter(Boolean).join('\n');
   for(const btn of document.querySelectorAll('[data-width]'))btn.setAttribute('aria-pressed',String(+btn.dataset.width===d.width));
   if(d.linerTrial){
     const ref=comparison(),baseline=d.metres*Math.PI*(ref.outer**2-ref.inner**2)/4;
     const delta=p.volume*p.rings-baseline;
     $('compare').textContent=[nfmt(p.rings)+' rings · '+nfmt(p.rings*p.pieces)+' pieces',
       nfmt(p.thickness*1000)+' mm wall · '+nfmt((d.diameter-d.outer)*500)+' mm radial gap',
       nfmt(p.volume*p.rings)+' m³ of mix · '+(delta>=0?'+':'')+nfmt(delta)+' m³ vs 9 in trial',
       nfmt(p.slots)+' places for complete sets · '+nfmt(p.slots*p.width)+' m of lining',
       p.setMass==null?'Enter cured density for lifting and trolley loads.':nfmt(p.peakLift)+' t heaviest piece · '+nfmt(p.setMass)+' t per set · '+nfmt(p.setMass*p.rings)+' t total',
       'Ring joints are approximate. Strength and clearance need separate checks.'].join('\n')
   }
   $('routing').textContent=[
     'At target · '+nfmt(r.accepted)+' tonnes per hour recovered',
     'Sand reserved for lining · '+nfmt(r.required)+' tonnes per hour',
     'Surplus outlet · '+nfmt(r.surplus)+' tonnes per hour',
     'Residue outlet · '+nfmt(r.residue)+' tonnes per hour',
     d.bulk?'Bunker capacity · '+nfmt(d.bulk*binVolume)+' dry tonnes each':'Enter loose dry density to check bunker capacity.'
   ].join('\n');
   const changed=edits(d),resume=sim.shipped===0&&changed.every(k=>beltFields.includes(k));
   $('apply').disabled=!changed.length;
   $('apply').textContent=resume?'Apply to waiting run':'Start separate run';
   $('size').disabled=!Number.isFinite(p.bays)||p.bays>+$('bays').max;
   $('need').textContent=[
     'Demand · '+nfmt(p.dry*p.bound.target/d.hours)+' dry tonnes per hour · '+nfmt(p.wetNeed)+' wet tonnes per hour',
     'Minimum feed · '+nfmt(p.inletNeed*60)+' m/min at '+nfmt(p.feedPitch)+' m pitch',
     d.paths?'Mean lining path to first face · '+nfmt(mean(d.paths)+(d.linerTrial?handlingDistance(p):0))+' m. Wet path · '+nfmt(d.returnLead)+' m. Includes '+(d.linerTrial?'roller transfers, ':'')+'surface runs and depth.':'Enter the distance from the transfer point to the first face.',
     p.stop||p.hold||'Rate ceiling · '+nfmt(p.ceiling)+' m/work day before queuing and cure delays'
   ].join('\n');
   $('report').textContent=[
    nfmt(p.rings)+' rings · '+nfmt(p.rings*p.pieces)+' sectors',
    nfmt(p.rings*p.volume)+' m³ net mix · '+nfmt(p.volume)+' m³/ring',
    nfmt(p.beds*d.bays)+' sets of moulds · '+nfmt(p.area)+' m² production',
     nfmt(apron.area)+' m² workshop and test lane · '+nfmt(p.area+apron.area)+' m² total',
    'Minimum banks at target · '+nfmt(p.bays)+' (steady shifts, before queues)',
    ...p.needs.map(([name,value])=>name+' · '+(name==='Mould occupancy'?nfmt(value)+' banks':nfmt(100*value)+'% load')),
    'Untested Studio capacities · '+p.bound.unchecked
   ].join('\n');
   $('feedback').textContent=changed.length?(resume?'Existing stock stays in place.':'Your current run remains available in the run list.'):'Current inputs · resume with Play.'
 }catch(e){$('feedback').textContent=e.message}
}
for(const button of document.querySelectorAll('[data-width]'))button.onclick=()=>{
 $('width').value=button.dataset.width;preview()
};
for(const button of document.querySelectorAll('[data-wall]'))button.onclick=()=>{
 for(const [k,v] of Object.entries(comparison(+button.dataset.wall)))if(k!=='width')$(k).value=Number(v.toFixed(5));
 preview()
};
$('trial').oninput=e=>{if(e.target.id==='lead')closest=false;preview()};
$('nearest').onclick=()=>{closest=true;preview()};
$('size').onclick=()=>{$('bays').value=recommended(candidate());preview()};
$('trial').onsubmit=e=>{
 e.preventDefault();if($('apply').disabled)return;
 const d=candidate();
 if(d.metres!==cfg.metres)d.followLoop=false;
 const resume=!sim.shipped&&edits(d).every(k=>beltFields.includes(k));
 if(resume){d.enableAt=sim.t;record().d=d}
 else{d.enableAt=0;list().push({d,t:0,limits:record().limits});book.chosen[+expanded]=list().length-1}
 const returnView=view;
 $('settings').hidden=true;restore();save();sharePilot();run=true;
 if(['liner','ring','face','stock','cure','launch','shed','garden','bins'].includes(returnView)||lab&&workshopView(returnView))focus(returnView)
};
$('pause').onclick=()=>{run=!run;dirty=true;save()};
const speeds=[1,5,30,120,720];
$('speed').onclick=()=>{speed=speeds[(speeds.indexOf(speed)+1)%speeds.length];$('speed').textContent=speed+' min/s'};
function jump(t){run=false;moveClock(t);dirty=true;save()}
$('next').onclick=()=>jump(sim.next);
$('hour').onclick=()=>jump(sim.t+60);
$('day').onclick=()=>jump(sim.t+1440);
$('follow').onclick=()=>{
 run=false;const previous=sim.active.find(j=>j.stage==='load');
 let j;
 while(Number.isFinite(sim.next)){
   if(moveClock(sim.next))break;
   j=sim.active.find(v=>v.stage==='load'&&v!==previous);
   if(j||sim.started===sim.plan.rings&&!sim.active.some(v=>['mix','cure','ready'].includes(v.stage)))break
 }
 if(j){
   selected=j.bay;focus('cure');speed=1;$('speed').textContent='1 min/s';run=true
 }
 dirty=true;save()
};
// An isolated first dispatch. Reuse the visible plant on a six-piece trial,
// but never move the clock, jobs or inventory of the user's production run.
const loadingTime=$('loadingTime'),factoryDuration=36,gantryDuration=18,roadStart=factoryDuration+18;
let loadingDuration=factoryDuration;
function beginLoading(ride=false){
 if(replay)return;
 place();
 $('settings').hidden=$('records').hidden=true;
 const reuse=!cleared&&cfg.pieces===6&&!sim.plan.stop&&sim.plan.bound.pace>0;
 const d=reuse?{...cfg}:{...linerOrder({diameter:5,metres:100}),bays:cfg.bays};
 const sequence=firstLifts(d);
 if(!sequence){$('caption').textContent='No trolley dispatch available.';return}
 const {start,lifts,job,x,sign,sx,sz}=sequence;
 const before={view,run,yaw,pitch,size,target:target.clone()};
 run=false;focus('yard');pins.set([]);groundsView&&(groundsView.axis.visible=false);
 const path=entry&&!cleared?entry:null;
 const spacing=saddlePitch(start.plan),from=-8-2.34-spacing/2;
 const approachEnd=path?roadStart+Math.ceil((path.length-from)/1.8):factoryDuration;
 loadingDuration=path?approachEnd+Math.ceil(dockCentre(spacing)/1.4):factoryDuration;
 loadingTime.max=loadingDuration;
 $('loadLaunch').hidden=$('loadEntry').hidden=$('loadDock').hidden=!path;
 if(path){
   launch.illustrate(.4,1);entryTrack.bridge.visible=false;
 }
 let root=null,tick=sheds[0].tick;
 if(!reuse){
   if(path)plantGroup.visible=false;else assembly.visible=false;
   root=new T.Group();root.position.set(sx,.36,sz);root.rotation.y=path?.hub.angle??0;scene.add(root);
   tick=equipment(T,root,false,linerKit(T,d,start.plan),d,start.plan)
 }
 replay={start,lifts,current:structuredClone(lifts),job,x,sign,sx,sz,root,tick,before,path,from,approachEnd,
   elapsed:path&&studyUrl.searchParams.get('step')==='tbm'?approachEnd:
     path&&studyUrl.searchParams.get('step')==='launch'?factoryDuration:
     ride&&path?roadStart+4:studyUrl.searchParams.get('step')==='trolley'?gantryDuration:0,playing:!matchMedia('(prefers-reduced-motion: reduce)').matches};
 document.body.classList.add('loading-replay');
 $('loadPlayer').hidden=false;
 yaw=.63+(path?.hub.angle??0);pitch=.66;size=8.8;
 tools.key();tools.naming(false);
 $('playLoading').focus({preventScroll:true});measureControls()
}
function firstLifts(d){
 Object.assign(d,{hours:24,workDays:7,machines:1,reserve:1,enableAt:0,
   lead:entry?deliveryLead(entry,saddlePitch(design(d))):anchor.depth,returnLead:anchor.depth+14,inSpeed:1,outSpeed:1.5,wetRate:60,water:25});
 d.paths=spine(d.bays).beds.map(([x])=>d.lead+x);
 const start=createRun(d);
 while(Number.isFinite(start.next)&&!start.active.some(j=>j.stage==='feed'))advance(start,start.next);
 const job=start.active.find(j=>j.stage==='feed');
 if(!job)return null;
 const lifts=createRun(d);advance(lifts,job.load);
 const [x,z]=stockPoint(job.buffer??job.bay,job.slot??1),sign=Math.sign(z);
 const [sx,sz]=hub(cfg),[bed]=spine(d.bays).beds[job.bay];
 return {start,lifts,current:structuredClone(lifts),job,x,sign,sx,sz,
   camera:[sx+(bed+x)/2-.9,2.1,sz+sign*8.9,.91,.79,21,18]}
}
function illustrateLifts(){
 const seq=chapterLift;
 const t=seq.job.load+Math.min(.99999,visit.fraction)*seq.lifts.plan.load;
 if(t<seq.current.t)seq.current=structuredClone(seq.lifts);
 advance(seq.current,t);sheds[0].tick(seq.current);
 const count=Math.min(6,1+Math.floor(visit.fraction*6));
 $('stageCue').textContent='Stack '+Math.ceil(count/3)+' · lift '+count+'/6'
}
function endLoading(){
 const {root,before}=replay;
 replay=null;discard(root);
 $('loadPlayer').hidden=true;document.body.classList.remove('loading-replay');
 focus(before.view);
 ({run,yaw,pitch,size}=before);target.copy(before.target);
 $('loadDemo').focus({preventScroll:true});
 if(studyUrl.searchParams.get('view')==='loading'){
   studyUrl.searchParams.delete('view');studyUrl.searchParams.delete('step');history.replaceState(null,'',studyUrl);
 }
}
function drawLoading(){
 const {start,lifts,job,x,sign,sx,sz,elapsed,playing}=replay;
 const gantry=elapsed<gantryDuration,t=Math.max(0,elapsed-gantryDuration);
 // Give most of the replay to the two roller moves. Camera and trolley
 // both read the original simulated feed fraction, even when scrubbing.
 const f=t<4?.35*t/4:t<7?.35+.20*(t-4)/3:t<9?.55+.135*(t-7)/2:
   t<13?.685+.27*(t-9)/4:t<14?.955+.045*(t-13):1;
 const plan=start.plan,pitch=saddlePitch(plan);
 const departure=Math.min(1,Math.max(0,(t-14)/(factoryDuration-gantryDuration-14)));
 // Keep the original timing through the roller berth and up to the arch.
 const moved=departure*(x-pitch-2.34);
 // Cut from the six lifts to dispatch, skipping the curing-yard inspection wait.
 const now=gantry?job.load+elapsed/gantryDuration*plan.load:
   job.start+f*(job.end-job.start)+moved/(60*start.d.inSpeed);
 if(now<replay.current.t||!gantry&&replay.current.t<start.t){
   replay.current=structuredClone(gantry?lifts:start)
 }
 advance(replay.current,now);
 replay.tick(replay.current);
 const {front}=loadingPose(plan,f,x,sign);
 const ramp=v=>{const k=T.MathUtils.clamp(v,0,1);return k*k*(3-2*k)};
 const blend=ramp((t-2)/2)*ramp(15-t);
 const portal=ramp((t-16)/1.7);
 replay.turn=.79*(1-ramp((t-1.65)/2.2)*ramp((16.35-t)/2.2))-.47*ramp(t-17);
 replay.tilt=-.48*(1-ramp((t-2.35)/1.35)*ramp((15.35-t)/1.35))+.128*ramp((t-16.4)/1.6);
 replay.distance=12.7-6.3*portal;
 replay.fit=1-.36*portal;
 target.set(sx+(1-blend)*(front+pitch/2-moved)+blend*x,1.63,sz+sign*1.97*blend);
 if(gantry){
   const [bed]=spine(start.d.bays).beds[job.bay];
   target.set(sx+(bed+x)/2-.9,2.1,sz+sign*8.9);
   replay.turn=.28;replay.tilt=.13;replay.distance=18;replay.fit=1.58
 }
 const launching=replay.path&&elapsed>=factoryDuration&&elapsed<roadStart;
 const riding=replay.path&&elapsed>=roadStart,inside=riding&&elapsed>=replay.approachEnd;
 let remaining;
 if(replay.path){
   const {path,from,approachEnd}=replay;
   const launchTime=T.MathUtils.clamp((elapsed-factoryDuration)/(roadStart-factoryDuration-2),0,1);
   launch.illustrate(.4+.6*launchTime,1);
   entryTrack.bridge.visible=launchTime===1;
   if(launching){
     // The EV waits at the gauge until the entire train has vacated the bay.
     const p=at(path.pad,-26,0);
     target.set(p.x,2,p.z);
     replay.turn=path.pad.angle-path.hub.angle-.78;
     replay.tilt=.09;replay.distance=58;replay.fit=5.3
   }else if(riding){
     const s=inside?path.length+dockCentre(pitch)*(elapsed-approachEnd)/(loadingDuration-approachEnd):
       from+(path.length-from)*(elapsed-roadStart)/(approachEnd-roadStart);
     const {world,local,curvature}=deliveryPose(path,pitch,s);
     replay.tick.dispatch(local.x,local.z,local.angle,0,s+2.6+pitch/2,curvature);
     const rise=ramp((elapsed-roadStart)/3),dock=ramp((s-path.length)/10);
     const p=at(world,-dock*2.8,0);
     target.set(p.x,1.63,p.z);
     const heading=.32*(1-rise)+(south?-.35:.45)*rise;
     const aim=path.pad.angle-path.hub.angle-.56-heading;
     replay.turn=heading+Math.atan2(Math.sin(aim),Math.cos(aim))*dock;
     replay.tilt=.128+.42*rise-.51*dock;
     replay.distance=6.4+17*rise-6*dock;replay.fit=.64+1.65*rise-.63*dock;
     remaining=Math.max(0,path.length+(inside?dockCentre(pitch):0)-s)
   }else{
     const p=at(replay.path.hub,target.x-sx,target.z-sz);
     target.set(p.x,target.y,p.z)
   }
 }
 sun.target.position.copy(target);sun.position.copy(target).add(new T.Vector3(-70,180,110));
 const lift=Math.floor(elapsed/gantryDuration*plan.pieces);
 const step=launching?(elapsed>=roadStart-2?'Bay clear · EV deck in place':'EV waiting · TBM advances from the shed'):
   inside?(remaining>.01?'Through the shed · '+remaining.toFixed(1)+' m to the TBM':'At the TBM · Two stacks of three ready for transfer'):
   riding?'Two stacks of three · '+remaining.toFixed(1)+' m to the launch bay':gantry?'Gantry · Stack '+(1+Math.floor(lift/3))+' · Segment '+(1+lift%3)+' of 3':
   t<4?'Empty trolley approaches the roller berth':
   t<7?'Front saddle · Roll on three segments':
   t<9?'Trolley moves one saddle forward':
   t<13?'Rear saddle · Roll on three more':
   t<14?'Both stacks aboard · Six segments':
   elapsed<loadingDuration?'One ring on the way to the tunnel':'At the tunnel · Two stacks of three';
 if($('loadStep').textContent!==step)$('loadStep').textContent=step;
 $('loadGantry').setAttribute('aria-pressed',String(gantry));
 $('loadEV').setAttribute('aria-pressed',String(!gantry&&!riding&&!launching));
 $('loadLaunch').setAttribute('aria-pressed',String(!!launching));
 $('loadEntry').setAttribute('aria-pressed',String(!!riding&&!inside));
 $('loadDock').setAttribute('aria-pressed',String(!!inside));
 $('playLoading').textContent=playing?'Pause':elapsed>=loadingDuration?'Replay':'Play';
 loadingTime.value=elapsed;
 $('loadElapsed').value=Math.floor(elapsed)+' / '+loadingDuration+' s'
}
$('loadDemo').onclick=()=>beginLoading();
$('exitLoading').onclick=endLoading;
for(const [id,time] of [['loadGantry',0],['loadEV',gantryDuration],['loadLaunch',factoryDuration],['loadEntry',roadStart+4],['loadDock',null]]){
 $(id).onclick=()=>{replay.elapsed=time??replay.approachEnd;dirty=true}
}
$('playLoading').onclick=()=>{
 if(replay.elapsed>=loadingDuration)replay.elapsed=0;
 replay.playing=!replay.playing;dirty=true
};
loadingTime.oninput=()=>{
 replay.playing=false;replay.elapsed=+loadingTime.value;dirty=true
};
window.addEventListener('pagehide',save);
document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});
// The launch and garden fit themselves to the screen, so they keep their own zoom.
const fitted=()=>garden.active||launch.active;
const controls=sceneControls(T,canvas,{camera,centre:target,root:()=>scene,active:()=>!moving,start:()=>{flight=null},
 scale:k=>{
  if(fitted()){const next=T.MathUtils.clamp(closer*k,.03,1.5),done=next/closer;closer=next;return done}
  const next=T.MathUtils.clamp(size*k,.55,expanded?180:370),done=next/size;size=next;return done
 },
 turn:(dx,dy)=>{yaw-=dx*.007;pitch=T.MathUtils.clamp(pitch+dy*.007,view==='section'||launch.section?0:.16,1.5707);dirty=true},
 unit:()=>shownHeight/H(),changed:()=>{if(launch.active)nudge.copy(target).sub(launchAim);dirty=true},home:()=>focus(view)});
function zoom(f){controls.stop();flight=null;controls.zoom(f)}
$('out').onclick=()=>zoom(1.2);$('in').onclick=()=>zoom(1/1.2);
canvas.addEventListener('pointerdown',e=>{
 if(!moving)return;
 const seen=canvas.getBoundingClientRect();
 frame();caster.setFromCamera({x:(e.clientX-seen.left)/W()*2-1,y:1-(e.clientY-seen.top)/H()*2},camera);
 const p=caster.ray.intersectPlane(floor,new T.Vector3());
 if(p)moveEquipment(Math.round(p.x*10)/10,Math.round(p.z*10)/10)
});
const names={mix:'Pour',cure:'Curing',ready:'Released',load:'Hoist',waiting:'Awaiting finish',seal:'Seal and check',stock:'In stock',feed:'Transfer',staged:'At merge',out:'Inbound',queue:'At face',install:'Installing'};
function rows(id,items){
 $(id).replaceChildren(...items.map(([name,value])=>{
   const div=document.createElement('div'),b=document.createElement('b');b.textContent=value;div.append(name,b);return div
 }))
}
const sandShares=[...$('allocation').querySelectorAll('.uses input')];
const weightIndex=sandShares.indexOf($('weightShare'));
function inventory(a,review,blocked){
 const state=$('checkState');
 const note=blocked?'On hold · '+blocked:'No conflicts found in the checks run so far.';
 if(state.textContent!==note)state.textContent=note;
 state.toggleAttribute('data-held',!!blocked);
 $('checkWarnings').textContent=review.unknown.join(' ');
 const bars=$('capacityBars');
 const meter=(index,label,value,total,unit='')=>{
   const row=bars.children[index]||bars.appendChild(document.createElement('div'));
   const span=row.children[0]||row.appendChild(document.createElement('span'));
   const bar=row.children[1]||row.appendChild(document.createElement('progress'));
   span.textContent=label+' · '+nfmt(value)+' / '+nfmt(total)+unit;
   bar.setAttribute('aria-label',label);
   bar.hidden=value==null||!(total>0);
   row.toggleAttribute('data-full',value!=null&&total>0&&value>=total-1e-6);
   if(!bar.hidden){bar.max=total;bar.value=value}
 };
 for(const [i,b] of review.bins.entries())meter(i,b.name+(b.extra>0?' with extra storage':''),b.volume,binVolume+b.extra,' m³');
 meter(2,'Mould sets',review.moulds,sim.plan.beds*cfg.bays);
 meter(3,'Roller berths',review.berths,sim.plan.slots);
 const p=sim.plan;
 const balance=materialBalance(sim,{starter:$('starter').value,binder:$('binder').value,grout:$('grout').value},a);
 const mass=x=>x==null?'—':nfmt(x)+' t';
 rows('sandFlow',[
   ['Dry sand needed for pours',balance.sandRequired],['Opening stock needed so far',balance.starterNeeded],
   ['Taken from opening stock',balance.starterUsed],['Extra sand to bring in',balance.importedSand],
   ['Dry material on its way back',balance.inTransit],['Recovered at yard',balance.recovered],
   ['Used in new rings',balance.reused],['Recovered sand left',balance.available],
   ['Imported binder',balance.binder],['Imported grout',balance.grout]
 ].map(([label,x])=>[label,mass(x)]));
 const remaining=p.rings-sim.started;
 const plan=allocateSand(balance,remaining,sandShares.map(input=>input.validity.valid?Number(input.value):NaN));
 rows('sandReserve',[
   ['Recovered sand left',mass(balance.available)],
   ['Held for '+nfmt(remaining)+' more '+(remaining===1?'ring':'rings'),mass(plan.reserved)],
   ['Available for other uses',mass(plan.surplus)]
 ]);
 sandShares.forEach((input,i)=>{input.nextElementSibling.textContent=mass(plan.amounts?.[i])});
 const warning=$('sandWarning');
 if(warning.textContent!==plan.warning)warning.textContent=plan.warning;
 warning.hidden=!plan.warning;
 rows('sandPlan',plan.warning?[]:[
   ['Share assigned',nfmt(plan.percent)+'%'],
   ['Unassigned on site',mass(plan.unassigned)]
 ]);
 const stored=gravityStorage(plan.amounts?.[weightIndex],$('weightLift').valueAsNumber);
 $('runGravity').href=gravityLink(plan.amounts?.[weightIndex],$('weightLift').valueAsNumber);
 rows('weightEnergy',[['Energy stored',stored==null?'—':stored.toLocaleString('en-AU',{maximumSignificantDigits:5})+' kWh']]);
 rows('siteTreatment',[
   ['Separated water',mass(a.waterOut==null?null:Math.max(0,a.waterOut))],
   ['Held for further tests',mass(balance.rejected)]
 ]);
 $('summary').textContent=[stamp(sim.t)+' · '+nfmt(cfg.metres)+' m order',nfmt(sim.started)+' / '+nfmt(p.rings)+' batches started',nfmt(a.volume)+' / '+nfmt(p.volume*p.rings)+' m³ mixed',cfg.source||'Uncalibrated trial'].join('\n');
 rows('counts',[['Not started',a.pending],['In pour',a.mix],['Curing',a.cure],['Released / lifting',a.ready],['Finishing',a.finishing],['Finished stock',a.stock],['On feed deck',a.loaded],['Segments inbound',a.road],['At face',a.face],['Installed',a.installed]].map(([k,v])=>[k,nfmt(v)]));
 $('balance').textContent=[(a.check?'Balanced · ':'Mismatch · ')+nfmt(p.rings*p.pieces)+' pieces',
   'Dry solids · '+nfmt(a.excavated*p.dry)+' t',
   'Wet spoil cut · '+nfmt(a.wet)+' t',
   'On return belt · '+nfmt(a.inTransit)+' t',
   'Belt extension · '+nfmt(2*a.excavated)+' m both strands',
   'Cassette refills per drive · '+cassette(a.excavated/cfg.machines).changes,
   'Received · '+nfmt(a.received)+' t',
   'Lining transport · '+nfmt(p.setMass==null?null:a.setKm*p.setMass)+' t-km',
   'Delivered · '+nfmt(a.setKm)+' set-km · '+nfmt(a.tonneKm)+' wet t-km',
   'Trolley and spoil belt · '+nfmt(a.energy)+' kWh · AUD '+nfmt(a.cost),
   'Dry recovery at yard · '+nfmt(a.recovered)+' t',
   'Water removed · '+nfmt(a.waterOut)+' t',
   'Held for tests · '+nfmt(a.reject)+' t',
   'Reused in batches · '+nfmt(cfg.sandDose==null?null:sim.reuse)+' t',
   'Opening stock and deliveries · '+nfmt(cfg.sandDose==null?null:sim.imported)+' t',
   `Unallocated recovered sand · `+nfmt(a.surplus)+' t',
   'Beyond both bins · '+nfmt(a.overflow)+' t needing on-site processing or storage'].join('\n');
 rows('jobs',sim.active.map(j=>['R'+j.id+' · B'+(j.bay+1)+' · '+names[j.stage],Number.isFinite(j.end)?stamp(j.end):'Waiting']));
 rows('finished',sim.history.slice(-12).reverse().map(j=>['R'+j.id+' · Drive '+j.drive,stamp(j.finish)]))
}
$('download').onclick=()=>{
 const keys=['id','bay','bed','mix','cure','ready','load','waiting','seal','stock','feed','buffer','slot','staged','out','distance','returnDistance','reused','imported','queue','drive','install','finish','arrival'];
 const data=[['ring_id','bay','bed','pour_min','cure_min','release_min','lift_min','demoulded_min','seal_min','checked_min','transfer_min','bank','berth','staged_min','inbound_min','inbound_m','outbound_m','reserved_recovered_t','external_sand_t','face_min','drive','install_min','installed_min','last_spoil_min','sectors','width_m','mix_m3'].join(',')];
 for(const j of [...sim.history,...sim.active].sort((a,b)=>a.id-b.id)){
   data.push([...keys.map(k=>['bay','bed','buffer','slot'].includes(k)?(j[k]??-1)+1||'':cfg.sandDose==null&&['reused','imported'].includes(k)?'':j[k]),cfg.pieces,sim.plan.width,sim.plan.volume].join(','))
 }
 const url=URL.createObjectURL(new Blob([data.join('\r\n')],{type:'text/csv'}));
 const link=document.createElement('a');link.href=url;link.download='lining-run-'+(book.chosen[+expanded]+1)+'.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
};
function display(){
 const p=sim.plan,a=ledger(sim),drive=selected%cfg.machines+1;
 if(haul.active)haul.draw();
 else if(recovery?.root.visible)recovery.production(sim.t,a);
 const review=checkYard(sim,limits(),a),blocked=hold||review.stop;
 const stopped=!!blocked||!Number.isFinite(sim.next);
 markBins(review.bins,view==='bins'||!!blocked&&['site','yard','dispatch','batch'].includes(view));
 $('badge').toggleAttribute('data-held',!!blocked);
 $('audit').textContent=blocked?'Hold · ledger →':'Material ledger →';
 if(stopped)run=false;
 $('pause').textContent=run?'Ⅱ Pause':'▶ Play';
 for(const k of ['pause','next','hour','day'])$(k).disabled=stopped;
 $('bay').textContent=view==='face'?'Drive '+drive:'Bank '+(selected+1);
 $('pace').textContent=nfmt(sim.done*p.width)+' / '+nfmt(cfg.metres)+' m installed';
 $('store').textContent=cfg.linerTrial?nfmt(a.finishing)+' finishing · '+nfmt(a.stock/p.pieces)+' sets ready':'';
 $('follow').disabled=stopped||sim.started===p.rings&&!sim.active.some(j=>['mix','cure','ready','load'].includes(j.stage));
 $('capacityLine').textContent=nfmt(a.installed)+' / '+nfmt(p.rings*p.pieces)+' pieces · '+nfmt(a.cure)+' curing';
 $('limit').textContent=blocked||storageWarning||p.stop||p.hold||(a.overflow>0?nfmt(a.overflow)+' t in extra storage':stopped?'Order complete':nfmt(a.road)+' in · '+nfmt(a.received)+' t wet received');
 $('clock').textContent=stamp(sim.t)+' · '+(run?'running':'paused');
 if(!$('records').hidden)inventory(a,review,blocked);
 const feeding=sim.active.find(j=>j.stage==='feed'&&(j.buffer??j.bay)===selected);
 const j=view==='stock'?sim.active.find(o=>o.buffer===selected&&['waiting','seal','stock','feed'].includes(o.stage)):view==='face'?sim.active.find(j=>j.drive===drive):view==='batch'?sim.active.find(j=>j.stage==='mix'):view==='dispatch'?sim.active.find(j=>['out','load','staged'].includes(j.stage)):sim.active.find(j=>j.stage==='load'&&j.bay===selected)??sim.active.find(j=>j.bay===selected);
 const reel=cassette(a.excavated/cfg.machines);
 const unit=j?.stage==='install'?p.pieces*progress(j,sim.t,cfg):0;
 const action=unit%1<.08?(unit<1?'Dock trolley':'Reach'):unit%1<.16?'Grip':unit%1<.28?'Lift':unit%1<.475?'Transfer':unit%1<.61?'Rotate':unit%1<.74?'Seat':unit%1<.87?'Fasten':'Retract';
 const cap=view==='bins'?review.bins.map(b=>b.name+' '+(b.fill==null?'unknown':Math.min(100,Math.floor(b.fill*100))+'%'+(b.fill>1.000001?' + '+nfmt(b.volume-binVolume)+' m³ extra':''))).join(' · '):blocked&&['yard','batch','dispatch'].includes(view)?blocked:haul.active?'Illustrative truck visit · Drag to orbit. Choose Gates for the complete turnaround.':after&&view==='site'&&campus?(parkStudy?.userData.plan?'Solar parking concept · Station faces along the Dunwich line at '+anchor.bearing.toFixed(1)+'° · Routes projected onto the surface.':'Parking footprint does not fit this alignment. Only the route is shown.'):view==='entry'&&entry?(south?'The EV leaves the factory, follows the diagonal and turns into the rear of the shed.':'The parts shed feeds straight onto the launch axis. The EV joins on one bend.')+' Choose Follow a ring to ride from the factory to the TBM.':bare&&view==='site'&&campus?'Aerial comparison · Study boundary only. Confirm vegetation and access on site.':view==='yard'&&campus?(entry?'First drive · Select First tunnel to follow the trolley from the ring factory.':'Factory · Select a building or follow the Campus journey. Drag to orbit and scroll to zoom.'):garden.active?'Archive · Select a machine to inspect it. Drag to orbit and scroll to zoom.':launch.active?sand.hint():view==='modules'||view==='cutter'?'Inspection model · Cutter → Shield → Thrust → Erector → Twin conveyors':
 view==='test'||view==='section'?($('insert').value==='carrier'?'Trial · 2 stacks of 3 in · Empty carrier back above · Wet belt on top · End lifts excluded':$('insert').value==='twin'?'Liners in below · Wet return above · Deck drop from bore centre · 120 mm base':$('insert').value==='empty'?'Dashed arc marks the inside of the crown':'Straight bore trial · Deck drop from bore centre · 120 mm base'):
 view==='dispatch'?'Return belt · '+nfmt(reel.left)+' m of advance left in cassette · '+reel.changes+' refills per drive':
 view==='face'&&j?'Assembly rig · R'+j.id+' · '+action+' · piece '+(Math.floor(unit)+1)+' of '+p.pieces:
 feeding&&(view==='stock'||view==='cure')?'Ring '+feeding.id+' · '+loadingPose(p,progress(feeding,sim.t,cfg),stockPoint(selected,feeding.slot??1)[0]).label:
 view==='liner'||view==='ring'?'Design detail · drag to turn · scroll to zoom · double-click to go closer':view==='stock'?'Gaskets and checks · '+a.finishing+' pieces · '+a.stock/p.pieces+' sets ready across '+p.slots+' berths':cleared?'Pilot packed up · inventory retained':moving?notice||(sim.shipped&&cfg.paths?'Move the transfer point to start a new run. This run stays saved.':'Choose the new transfer point inside the study outline'):view==='products'?(expanded?'Reef and building prototypes · separate from ring production':'Reuse options · water recovery, reef modules, sandbags, building parts and gravity storage'):view==='site'?(expanded?'Regional plan · location open':label+(entry?' · First drive · '+entry.length.toFixed(1)+' m gate to bay':' · No EV route in this layout')+' · Teal follows the loop. Use Route options to compare stops. '+(south?'Compact layout · No dedicated reuse pads.':'Tree retention needs a site survey.')):
 stopped?(blocked||p.stop||p.hold||'All rings installed · last spoil received'):
 j?'Ring '+j.id+' · '+names[j.stage]+(Number.isFinite(j.end)?' until '+stamp(j.end):' · waiting'):'Waiting for the next set';
 if($('caption').textContent!==cap)$('caption').textContent=cap;
 if(view==='face')drawFace.tick(sim,drive);
 else if(chapterLift)illustrateLifts();
 else if(!cleared&&plantGroup.visible){
   for(const shed of sheds)shed.tick(sim);
   // Play the same approach on the production clock.
   // The fit-out and demo timelines have their own explicit controls.
   if(entry&&cfg.pieces===6&&['site','yard','entry','dispatch','stock','cure','batch','bins'].includes(view)){
     const out=sim.active.find(o=>o.stage==='out');
     const feed=sim.active.find(o=>o.stage==='feed');
     const move=sim.firstDispatch!=null?1:feed?progress(feed,sim.t,cfg):0;
     launch.illustrate(.4+.6*move,move>0||view!=='site'?1:0);
     entryTrack.bridge.visible=move===1;
     if(out){
       const spacing=saddlePitch(p),[x]=stockPoint(out.buffer??out.bay,out.slot??1);
       const s=progress(out,sim.t,cfg)*out.distance-(x+8-spacing/2);
       if(s>=-8-2.34-spacing/2&&s<=entry.length+dockCentre(spacing)){
         const {local,curvature}=deliveryPose(entry,spacing,s);
         sheds[0].tick.dispatch(local.x,local.z,local.angle,0,s+2.6+spacing/2,curvature)
       }
     }
   }
 }
}
restore();
const initialCamera=studyUrl.searchParams.get('view');
if(openingLaunch&&studyUrl.searchParams.get('step')==='section'&&campus&&!cleared)sand.section(true);
else if(openingLaunch&&studyUrl.searchParams.get('step')==='hopper'&&campus&&!cleared)sand.start(true);
else if(initialCamera==='road'&&entry&&!cleared)$('roads').click();
else if(initialCamera==='loading')beginLoading(studyUrl.searchParams.get('step')==='entry');
else if(buttons.some(b=>b.dataset.view===initialCamera&&!b.hidden&&!b.disabled)||
   (lab&&!cleared&&['section','cutter'].includes(initialCamera)||!cleared&&initialCamera==='bins'))focus(initialCamera);
else if(initialCamera==='allocation'){
 run=false;$('audit').click();$('allocation').open=true;
 requestAnimationFrame(()=>$('allocation').scrollIntoView({block:'start'}))
}else if(!initialCamera&&campus)focus('site');
if(studyUrl.searchParams.get('options')==='1'){
 studyUrl.searchParams.delete('options');
 history.replaceState(null,'',studyUrl.href);$('routes').click()
}
let last=performance.now(),saved=last;
function render(now){
 requestAnimationFrame(render);
 const elapsed=Math.min(.5,(now-last)/1000);last=now;
 if(replay){
   if(!document.hidden&&replay.playing){
     replay.elapsed=Math.min(loadingDuration,replay.elapsed+elapsed);
     if(replay.elapsed===loadingDuration)replay.playing=false;
     dirty=true
   }
   if(dirty){dirty=false;drawLoading();frame();renderer.render(scene,camera)}
   return
 }
 if(!document.hidden){
   launch.tick(elapsed);visit.tick(elapsed);haul.tick(elapsed);
   if(flight){
     const {start,end}=flight;
     flight.t=Math.min(1,flight.t+elapsed/1.25);
     const f=flight.t**2*(3-2*flight.t);
     const [x,y,z,r,e,h]=end.map((v,i)=>start[i]*(1-f)+v*f);
     target.set(x,y,z);yaw=r;pitch=e;size=h;dirty=true;
     if(f===1)flight=null
   }
 }
 if(run&&!cleared&&!document.hidden){moveClock(sim.t+speed*elapsed);dirty=true}
 if(!dirty)return;
 if(view==='growth'){
   const t=visit.fraction;
   if(visit.chapter===1)building.update(358+visit.seconds*.24,sim,cfg);
   if(visit.chapter===3)launch.illustrate(.4*Math.max(0,(t-.23)/.77),Math.min(1,t/.23));
   if(visit.chapter===4)launch.illustrate(.4+.6*t,1);
   if(visit.chapter>4)launch.illustrate(1,1)
 }
 if(view==='office'){
   const day=visit.update(building,sim,cfg);
   sky.intensity=.7+day*.85;sun.intensity=.07+day*2.07;
   scene.background.set(0x142338).lerp(new T.Color(0xabc6c8),day)
 }
 dirty=false;display();frame();renderer.render(scene,camera);
 if(!haul.active&&view!=='office'&&view!=='growth'&&(!run||now-saved>1000)){save();saved=now}
}
requestAnimationFrame(render);
