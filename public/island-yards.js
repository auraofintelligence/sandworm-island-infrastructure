import {readLots,area,sportsAreas,routeOption,launchPoint,plantTarget,busTarget,stripInLot} from './yard-plans.js';
import {drawHQ,drawDepot} from './yard-drawing.js';
import {local,lonLat,projection,trace} from './tunnel-plan.js';
import {satelliteLayer} from './tunnel-ground.js';
import {south} from './gumpi-boundaries.js';
import {mallonBlock as north} from './mallon-parcel.js';
import {centralPoint,mallonStudy} from './mallon-route.js';
import {straddieStart} from './straddie-start.js';
import {centralSite} from './mallon-layout.js';
import {streetEnds} from './mallon-streets.js';
import {townNotes} from './town-panel.js';
import {sceneTools} from './scene-tools.js';
import {flatView} from './flat-view.js';

// Fixed points in the supplied views, independent of the editable alignments.
// HQ is the centre of the marked clearing, not the launcher centreline.
export const sites={
 hq:{name:'Flinders HQ',centre:[153.4243,-27.5063],line:'Flinders loop',span:856,grid:'clearing'},
 depot:{name:'Industry Court',centre:[153.416706936,-27.479806168],line:'North link',span:220,grid:'industry'},
 bus:{name:'Bus depot',centre:lonLat(busTarget),line:'North link',span:210},
 mallon:{name:'Mallon North',centre:lonLat(centralPoint),line:'Dunwich',span:400}
};
const $=id=>document.getElementById(id);
const format=n=>n<1000?Math.round(n)+' m':(n/1000).toFixed(2)+' km';
const source='https://spatial-gis.information.qld.gov.au/arcgis/rest/services/PlanningCadastre/QSCF_LandParcelPropertyFramework/FeatureServer/120/query?f=pjson&geometry=';
const parcel=site=>source+site.centre.join(',')+'&geometryType=esriGeometryPoint&inSR=4326&spatialRel=esriSpatialRelIntersects&outFields=lotplan,tenure,statedarea&outSR=4326';

// Project onto the actual Studio polyline. Near a curve, average heading
// over a 55 m start and report the largest miss from the straight rails.
export function closestLaunch(route,[x,z]){
 if(!route?.length||!route.path?.length)return null;
 let best;
 for(let i=1;i<route.path.length;i++){
   const a=route.path[i-1],b=route.path[i],dx=b.x-a.x,dz=b.z-a.z;
   const t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));
   const X=a.x+t*dx,Z=a.z+t*dz,distance=Math.hypot(X-x,Z-z);
   if(!best||distance<best.distance)best={x:X,z:Z,distance,at:a.at+t*(b.at-a.at)}
 }
 if(!best)return null;
 const sample=m=>route.sample(route.loop?(m%route.length+route.length)%route.length:m);
 const a=sample(best.at-27.5),b=sample(best.at+27.5),theta=Math.atan2(b.z-a.z,b.x-a.x);
 let miss=0;
 for(let i=-55;i<=55;i++){
   const p=sample(best.at+i);
   miss=Math.max(miss,Math.abs((p.x-best.x)*Math.sin(theta)-(p.z-best.z)*Math.cos(theta)))
 }
 return {...best,theta,miss}
}

export function yardStudy(routes,key){
 const site=sites[key],centre=local(site.centre);
 const route=routes.find(r=>r.name===site.line);
 const axis=closestLaunch(route,centre);
 const beach=routes.find(r=>r.name==='Main Beach');
 const airport=beach?.points.find(p=>p.name==='Dunwich Airport');
 const airportGap=airport&&Math.hypot(airport.x-centre[0],airport.z-centre[1]);
 const drives=[route,key==='hq'?beach:null].filter(r=>r?.length);
 return {site,centre,route,axis,airport,airportGap,drives}
}

export function yardLoad(drives,diameter){
 const metres=drives.reduce((total,r)=>total+r.length,0);
 const volume=metres*Math.PI*(diameter/2)**2;
 return {metres,volume,dry:volume*1.6}
}

export function attachYards(routes,edit,online,editor){
 const dialog=$('yardStudy'),canvas=$('yardMap'),ctx=canvas.getContext('2d');
 const buttons=[...dialog.querySelectorAll('[data-location]')];
 let reference,showDraft=false;
 // A read-only copy of the three approaches used by the yard and station.
 // Do not insert new controls in a visitor's working map.
 function displayedRoutes(){
   if(key!=='mallon'||showDraft)return routes();
   return reference??=mallonStudy(editor.T,straddieStart(),'central').lines
     .filter(l=>['Dunwich','Bummiera line','Airport line'].includes(l.name)).map(l=>{
       const r=trace(editor.T,l);
       return {...r,name:l.name,colour:l.colour,points:r.anchors.map((p,i)=>({...p,name:l.points[i].name}))}
     })
 }
 let key='hq',mode='plan',study,grid,imagery,frame,club=false;
 let option,target,lot,strip,axis,land=[],depots=[],estate=[],problem=false;
 // The concrete plant and the bus depot open as they stand today, in 3D. The flat
 // plans of what could be added sit behind the other tabs.
 const real={depot:'plant',bus:'bus'},stage=$('yardToday');let today,showing,building=0;
 function closeToday(){building++;today?.dispose();today=null;showing=null;stage.replaceChildren();stage.className=''}
 async function openToday(site){
   if(showing===site)return;
   closeToday();showing=site;const mine=building;
   stage.innerHTML='<p class="y3Wait" role="status">Loading the 3D scene…</p>';stage.className='yard3d';
   try{
     const {townViewer}=await import('./town-view.js');if(mine!==building)return;
     const made=await townViewer(editor.T,stage,{site,online});
     if(mine!==building)made.dispose();else today=made
   }catch(error){console.error(error);if(mine===building)stage.innerHTML='<p class="y3Wait">This 3D scene needs WebGL. The notes and the site plan cover the same place.</p>'}
 }
 const queue=()=>{if(!frame&&dialog.open)frame=requestAnimationFrame(draw)};
 const near=flatView(canvas,{changed:queue,least:.3,most:8,roam:3}),tools=sceneTools($('yardFlat'),{canvas,about:'Yard map',changed:queue});
 function showLoad(){
   const diameter=Number($('yardCut').value);
   const drives=study.drives.map(r=>r===study.route&&option?option.route:r);
   const {metres,volume,dry}=yardLoad(drives,diameter);
   const amount=n=>n.toLocaleString('en-AU',{maximumSignificantDigits:3});
   $('yardQuantities').hidden=!metres;
   $('yardDiameter').textContent=diameter.toFixed(1)+' m';
   $('yardQty').textContent=drives.map(r=>r.name).join(' + ')+' · '+format(metres)+
     ' of tunnelling. About '+amount(volume)+' m³ or '+amount(dry)+' dry tonnes before sorting.'
 }
 function showDetail(){
   const {site,centre,airportGap,route}=study;
   const hq=key==='hq',bus=key==='bus',depot=key==='depot'||bus,after=hq&&club,data=grid?.[site.grid];
   const now=depot&&mode==='today';
   $('yardTodayTab').hidden=!depot;stage.hidden=!now;$('yardFlat').hidden=now;$('yardNotes').classList.toggle('asToday',now);
   dialog.querySelector('.yardAtlas').classList.toggle('asToday',now);
   if(now){$('yardNow').innerHTML=townNotes(real[key]);openToday(real[key])}else closeToday();
   const coords=depot?bus?busTarget:plantTarget:null;
   target=hq?launchPoint(centre):coords||centre;
   const openAxis=closestLaunch(route,target);
   land=hq?estate:depots;
   lot=depot?land.find(f=>f.lotplan===(bus?'99SP128334':'137SL11490')):null;
   option=(depot||after)&&route?routeOption(editor.T,editor.line(route),route,openAxis,coords):null;
   axis=option?closestLaunch(option.route,target):openAxis;
   if(axis?.distance>45)axis=null;
   strip=lot&&axis&&axis.distance<1?stripInLot(lot.ring,target,axis.theta):null;
   const delta=option?Math.round(option.delta):0;
   const change=delta===0?'no change to the nearest metre':Math.abs(delta)+' m '+(delta>0?'longer':'shorter');
   $('yardName').textContent=hq?after?'Sandy Sports Club':'Flinders HQ':bus?'Bus depot':depot?'Industry Court':'Mallon Street trial';
   $('yardRole').textContent=now?'As it is today · '+(bus?'East Coast Road':'Industry Court'):hq?after?'After construction · Flinders loop':'Construction · Flinders & Main Beach':depot?'North Link · Launch & depot':'Dunwich · pilot production';
   $('hqPhase').hidden=!hq;
   $('mallonPhase').hidden=key!=='mallon';
   for(const b of dialog.querySelectorAll('[data-mallon]'))b.setAttribute('aria-pressed',String((b.dataset.mallon==='draft')===showDraft));
   $('yardPurpose').textContent=hq?after?
     'Once the plant moves out, its pad and adjoining yards could host 32 volleyball courts. Step off the Flinders loop at the former launch, change at the clubhouse and walk to the sand.':
     'Four washing lines share a 204 × 128 m pad. Assemble machines and cast rings nearby. Launch on the Flinders loop and supply Main Beach through Dunwich Airport.':
     bus?'If the concrete site is unavailable, move the North Link stop to the bus depot. Keep the remaining stops and test a launch in both directions.':
     depot?'Test a launch and long-term maintenance depot beside the concrete plant. The layout follows the mapped parcel on Industry Court. A supply partnership is optional.':
     showDraft?'Compare the open Studio lines with the mapped centre of Lot 2. Your draft stays unchanged.':
     'The cutter would start its descent at the centre of Lot 2. The future station and solar parking follow the same 45° line.';
   $('yardKey').textContent=hq?(after?'① 32 courts   ② Two shared fields   ③ Clubhouse & change rooms   ④ Cinema lawn':'① Wash & sort   ② Ring casting   ③ Assembly & repairs   ④ Stock bays'):
     depot&&lot?(bus?'Lot 99 · Bus depot':'Lot 137 · Concrete plant')+' · '+lot.areaM2.toLocaleString('en-AU')+' m²':'';
   $('plantLink').hidden=!hq;
   $('plantLink').href='flinders-plant.html'+(after?'#sport':'');
   $('plantLink').textContent=after?'Follow the court sand in 3D →':'Explore the wash plant in 3D →';
   $('yardApply').hidden=!option;
   $('yardApply').disabled=!!option&&!editor.fits(route,option.plan);
   $('yardApply').textContent=after?'Add sports station to draft':bus?'Try bus diversion in draft':'Try plant alignment in draft';
   $('yardApplyNote').textContent=option?$('yardApply').disabled?'This draft has too many points to insert this option.':
     'Preview only · '+change+'. '+(after?'Adds a station and '+(option.plan.points.length-editor.line(route).points.length-1)+' curve points. ':'Moves one stop. ')+ 'Undo restores the draft.':'';
   $('yardZoomInfo').textContent=mode==='region'?'Local routes · study sites':mode==='terrain'?'Spot heights in metres':
     hq&&land.length?'About '+(area(land[0].ring)/10000).toFixed(1)+' ha inside the traced edge':
     depot?'Parcel boundary in mint · trial strip in gold':hq?'Flinders clearing':'North · Lot 2 on D90450 · 45,560 m²';
   if(!land.length&&key!=='mallon')$('yardZoomInfo').textContent=problem?'Boundary data unavailable. Reopen to retry.':'Loading mapped boundaries…';
   $('yardMeasure').textContent=depot?strip?
     'A 12 m wide strip along this heading fits about '+format(strip.length)+' inside the lot. Compare with 55 m for one launch direction or 110 m for both. Existing buildings and setbacks reduce room.':
     'Check where the open North Link runs in relation to this property.':
     hq?'The trace includes scattered trees and internal groves. Queensland maps a wastewater irrigation point here. Check current use before planning either phase.':
     openAxis?format(openAxis.distance)+' from the mapped centre to the '+route.name+' line.':'';
   $('yardTest').textContent=!openAxis?'No matching line in this draft.':depot?
     (option?'The dashed line is your current route, '+format(openAxis.distance)+' from the test point. Zoom out to compare. ':'')+
     (axis?'Across 55 m each way, the curve departs from straight rails by up to '+axis.miss.toFixed(1)+' m.':''):
     hq?(axis?(after?'Station':'Launch')+' on the Flinders loop. ':'The draft runs away from the proposed site. ')+
     (airportGap!=null?format(airportGap)+' straight from the clearing centre to the Main Beach junction.':''):'';
   $('yardLinkNotes').hidden=key!=='depot';$('busNotes').hidden=!bus;
   $('yardReserve').hidden=!hq;$('yardPilot').hidden=key!=='mallon';
   const sport=sportsAreas();
   $('yardSand').textContent=after?'A 400 mm trial depth over '+sport.surface.toLocaleString('en-AU')+' m² of court and field modules takes about '+Math.round(sport.volume).toLocaleString('en-AU')+' m³ of finished sand. This excludes paths, drainage and top-ups.':'';
   $('yardGrid').hidden=key==='mallon'||bus;
   $('yardGrid').disabled=!data;
   $('yardLots').hidden=key==='mallon';
   $('yardGround').hidden=!data;
   if(data){
     const heights=data.metres.flat(),low=Math.min(...heights),high=Math.max(...heights);
     $('yardGround').textContent=(hq?'Central grid':'Industry Court grid')+' · '+low.toFixed(1)+'–'+high.toFixed(1)+' m over a 200 m square. '+(high-low).toFixed(1)+' m spread. The grid extends across lot boundaries.'
   }
   $('yardParcel').href=parcel({centre:lonLat(depot?target:centre)});
   $('yardAlign').disabled=!openAxis;
   $('yardAlign').textContent=openAxis?'Inspect current '+route.name+' in Studio':'Route unavailable';
   if(key==='mallon'&&!showDraft)$('yardAlign').textContent='Open centred proposal in Studio →';
   for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.location===key));
   for(const b of dialog.querySelectorAll('[data-layer]'))b.setAttribute('aria-pressed',String(b.dataset.layer===mode));
   for(const b of dialog.querySelectorAll('[data-phase]'))b.setAttribute('aria-pressed',String((b.dataset.phase==='club')===club));
   tools.key(yardKey());showLoad();queue()
 }
 const reset=()=>near.home();
 // What the lines and numbers mean on the drawing that is open.
 function yardKey(){
   const {site,route}=study,bus=key==='bus',one=r=>({colour:r.colour,text:r.name});
   if(mode==='terrain')return [{kind:'none',text:'Height above the sea, in metres'}];
   if(mode==='region'){
     const [x,z]=local([153.418,-27.4996]);
     return displayedRoutes().filter(r=>r.path.some(p=>Math.abs(p.x-x)<2000&&Math.abs(p.z-z)<3000)).map(one)
   }
   if(key==='hq'&&mode==='lots')return [{colour:'#93ffe3',text:'Edge of the clearing'},{kind:'dash',colour:'#ffce77',text:'Lots'},{kind:'dot',colour:'#6ecbff',text:'Irrigation point'}];
   if(key==='hq')return [...(club?['Volleyball courts','Shared fields','Clubhouse','Cinema lawn']:['Wash and sort','Ring casting','Assembly and repairs','Stock bays']).map((text,i)=>({n:i+1,text})),...(route?[one(route)]:[])];
   if(key==='mallon')return [{colour:'#91f0dc',text:'North yard'},{kind:'dash',colour:'#ffc56c',text:'South yard, a sketch'},...displayedRoutes().filter(r=>['Dunwich','Bummiera line','Airport line'].includes(r.name)).map(one)];
   return [{kind:'area',colour:'#0fa796',text:bus?'Bus depot':'Concrete plant'},...(mode!=='lots'&&strip?[{kind:'area',colour:'#ffcf74',text:'Room for a straight launch'}]:[]),
     ...(option?[{colour:'#d589ff',text:site.line+', moved to fit'},{kind:'dash',colour:'#efa8ff',text:site.line+' on the plan now'}]:route?[one(route)]:[])]
 }
 function select(k){
   key=k;study=yardStudy(displayedRoutes(),k);reset();
   if(real[key])mode=layer||'today';else if(mode==='today')mode='plan';
   layer=null;
   if((key==='mallon'&&mode==='lots')||(!study.site.grid&&mode==='terrain'))mode='plan';
   $('yardNotes').scrollTop=0;$('yardNotes').parentElement.scrollTop=0;showDetail()
 }
 function draw(){
   frame=0;if(!dialog.open)return;
   const {site,centre,route,airport}=study;
   const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(2,window.devicePixelRatio||1);
   if(!w||!h||mode==='today')return;
   canvas.width=w*d;canvas.height=h*d;ctx.setTransform(d,0,0,d,0,0);
   const region=mode==='region',terrain=mode==='terrain';
   const span=terrain?346:site.span;
   const depot=key==='bus'||key==='depot';
   const [baseX,baseZ]=region?local([153.418,-27.4996]):terrain?centre:depot?target:key==='hq'?[centre[0]-10,centre[1]-31]:centre;
   // The plan sits in the clear part of the picture: above the key on a phone.
   const {top,low}=tools.room,tall=low-top;
   const scale=near.k*(region?Math.min(w/4230,tall/6030):Math.min(w,tall)/span);
   const view=projection(baseX,baseZ,w/2+near.x,h/2+((top+low-h)/2)*near.k+near.y,scale,0,0,1),screen=view.screen;
   ctx.fillStyle='#123f49';ctx.fillRect(0,0,w,h);
   ctx.save();ctx.transform(...view.matrix);
   imagery(ctx,w,h,scale,view,online);ctx.restore();
   ctx.fillStyle=terrain?'#06161f96':'#0318244f';ctx.fillRect(0,0,w,h);
   ctx.lineJoin=ctx.lineCap='round';
   function path(points,colour,width=2,fill=null,dash=[]){
     ctx.beginPath();for(const [x,z] of points)ctx.lineTo(...screen(x,z));
     if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill()}
     ctx.setLineDash(dash);ctx.lineWidth=width;ctx.strokeStyle=colour;ctx.stroke();ctx.setLineDash([])
   }
   function dot(p,r,c){
     ctx.fillStyle=c;ctx.strokeStyle='#071e25';ctx.lineWidth=2;ctx.beginPath();ctx.arc(...screen(...p),r,0,Math.PI*2);ctx.fill();ctx.stroke()
   }
   function label(p,str,dx=0,dy=0,c='#fff'){
     ctx.font='bold 12px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
     const [a,b]=screen(...p),width=ctx.measureText(str).width+16;
     // Numbers belong to the key, so they stay when the names go.
     if(!tools.names&&!/^\d$/.test(str)||a<0||a>w||b<0||b>h)return;
     const x=Math.max(width/2+3,Math.min(w-width/2-3,a+dx)),y=b+dy;
     ctx.fillStyle='#061c26ed';ctx.beginPath();ctx.roundRect(x-width/2,y-11,width,22,6);ctx.fill();
     ctx.fillStyle=c;ctx.fillText(str,x,y)
   }
   for(const line of displayedRoutes()){
     const pp=(option&&club&&key==='hq'&&route===line?option.route:line).path.map(p=>[p.x,p.z]);
     ctx.globalAlpha=region||route===line?1:.5;
     if(option&&depot&&route===line){
       path(pp,'#1b1036',5,null,[7,6]);path(pp,'#efa8ff',2.6,null,[7,6])
     }else{path(pp,'#031c28dc',7);path(pp,line.colour,4)}
     for(const p of line.points)if(p.name)dot([p.x,p.z],3.5,line.colour)
   }
   ctx.globalAlpha=1;
   if(option&&depot){
     const points=option.route.path.map(p=>[p.x,p.z]);
     path(points,'#230d39',7);path(points,'#d589ff',4)
   }
   if(region){
     for(const [k,o] of Object.entries(sites)){
       const p=local(o.centre);dot(p,7,k===key?'#ffc264':'#fff');
       label(p,o.name,k==='depot'?35:k==='bus'?-20:0,k==='bus'?22:-21,k===key?'#ffc264':'#fff')
     }
     if(airport)label([airport.x,airport.z],'Airport · Main Beach',0,21)
   }else if(terrain){
     const data=grid[site.grid];
     for(const [i,row] of data.metres.entries())for(const [j,m] of row.entries()){
       const p=local([data.lon[j],data.lat[i]]);
       label(p,m.toFixed(1),0,0,i===2&&j===2?'#ffcb70':'#c3ffef')
     }
   }else if(key==='mallon'){
     for(const [i,lot] of [north,south].entries()){
       const pts=lot.map(local);
       path(pts,i?'#ffc56c':'#91f0dc',2,i?'#ffc56c2b':'#91f0dc1a',i?[5,4]:[]);
       if(i)label([0,1].map(j=>pts.reduce((s,p)=>s+p[j],0)/pts.length),'South sketch',0,-27)
     }
     dot(centre,7,'#ffcb70');
     label(centre,showDraft?'Lot centre':'Dive · Station',0,22,'#ffda94');
     if(!showDraft){
       const markers=['Mallon St','Mitchell Cres','Finnegan St'];
       for(const [i,end] of streetEnds.entries()){
         const point=end.map((n,j)=>n+centralSite.origin[j]);
         dot(point,4,'#91f0dc');label(point,markers[i],0,i===0?17:-16)
       }
     }
   }else{
     const args={centre:depot?target:centre,land,mode,club,axis,path,dot,label,scale,names:tools.names};
     if(depot)drawDepot({...args,lot,strip,bus:key==='bus'});
     else drawHQ(args)
   }
   const step=[1000,500,200,100,50,20,10].find(k=>k*scale<=w*.24)||10;
   ctx.fillStyle='white';ctx.fillRect(16,h-20,step*scale,3);
   ctx.textAlign='left';ctx.font='bold 12px system-ui';ctx.lineWidth=4;ctx.strokeStyle='#00171b';
   ctx.strokeText(format(step),16,h-32);ctx.fillText(format(step),16,h-32);
   ctx.strokeText('↑ N',13,22);ctx.fillText('↑ N',13,22)
 }
 async function loadData(){
   problem=false;
   await Promise.all(['flinders-footprint','depot-parcels','yard-terrain'].map(async file=>{
     try{
       const r=await fetch(file+'.json');
       if(!r.ok)throw Error('Unavailable');
       const data=await r.json();
       if(file==='yard-terrain')grid=data;
       else if(file==='depot-parcels')depots=readLots(data);
       else estate=readLots(data)
     }catch{problem=true}
   }));
   if(dialog.open)showDetail()
 }
 let layer=null;
 function open(choice='hq',phase='build',flat){
   layer=['plan','lots','terrain','region'].includes(flat)?flat:null;
   if(!imagery)imagery=satelliteLayer(queue,t=>$('yardAerial').textContent=t);
   dialog.showModal();mode='plan';club=phase==='club';select(Object.hasOwn(sites,choice)?choice:'hq');
   if(!grid||!estate.length||!depots.length)loadData()
 }
 for(const b of buttons)b.onclick=()=>select(b.dataset.location);
 for(const b of dialog.querySelectorAll('[data-mallon]'))b.onclick=()=>{
   showDraft=b.dataset.mallon==='draft';study=yardStudy(displayedRoutes(),key);mode='plan';showDetail()
 };
 $('yardCut').oninput=showLoad;
 for(const b of dialog.querySelectorAll('[data-phase]'))b.onclick=()=>{club=b.dataset.phase==='club';mode='plan';reset();showDetail()};
 for(const b of dialog.querySelectorAll('[data-layer]'))b.onclick=()=>{mode=b.dataset.layer;reset();showDetail()};
 $('yardApply').onclick=()=>{
   if(!option||!editor.fits(study.route,option.plan))return;
   dialog.close();editor.apply(study.route,option,axis)
 };
 $('yardAlign').onclick=()=>{
   if(key==='mallon'&&!showDraft){
     location.href='tunnel-studio.html?start=original&alignment=central&site=north&stop=mallon';return
   }
   dialog.close();edit(study.route,closestLaunch(study.route,target))
 };
 $('closeYards').onclick=()=>dialog.close();
 dialog.addEventListener('close',closeToday);
 $('showYards').onclick=$('viewYards').onclick=()=>open();
 new ResizeObserver(queue).observe(canvas);
 return {open}
}
