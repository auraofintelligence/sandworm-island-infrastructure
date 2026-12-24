import {islandMap} from './mallon-route.js';

import {trace,local,projection} from './tunnel-plan.js';
import {armLabels,yardNames} from './amity-network.js';
import {hubStudies,hubsFor,hubButtons,hubNotes,caution,dashed} from './amity-hubs.js';
import {shoreMarkup,shorePath,shoreName,goneSpot} from './shore-route.js';
import {newBuild,toolLinks} from './new-build.js';
import {basemap} from './tunnel-ground.js';
import {sceneTools} from './scene-tools.js';

const descriptions=[
 'The town loop joins the two ferry landings at Junner Street and One Mile with Mallon Street parking.',
 'From Amity Point, follow the Flinders camps to Point Lookout. The loop returns via the airport and Bummiera.',
 'From Mallon Street, go via Rainbow and Illawong crescents to meet the Flinders loop at Brown Lake Drive.',
 'From Mallon Street, stop at Rainbow Crescent South on the way to Dunwich Airport. Change there for the Main Beach or Flinders loop services.',
 'From Yuli-Moopi, follow Myora Springs and Fishermans Junction to the surf club at Main Beach.',
 'From Gorge Walk, follow the eastern shore past the beach tracks and camps, then head inland to the airport.',
 'From Adder Rock West, follow the high sand ridge via Tramican Rise and Lighthouse Hill to Gorge Walk.',
 'From The Straddie Hotel, follow Whale Walk and Frenchmans Beach to Gorge Walk and Main Beach.',
 'This extra link joins Lookout Ridge at Adder Rock West to the North link at Fishermans Junction.'
];
// These are traced examples, not a timetable or a shortest-path calculation.
// Each leg specifies a row, the last stop on that row and, for loops, direction.
const examples=[
 ['One Mile',[[0,0,1]]],
 ['Mallon St',[[0,2,-1]]],
 ['Bummiera',[[0,2,-1],[2,0]]],
 ['Airport',[[0,2,-1],[3,0]]],
 ['Amity Point',[[0,1,-1],[4,6],[1,0,1]]],
 ['Adder Rock West',[[0,1,-1],[4,8],[8,0]]],
 ['Gorge Walk',[[0,1,-1],[4,9],[7,4]]],
 ['Main Beach camp',[[0,2,-1],[3,0],[5,7]]]
];
// Use Studio's centreline samples, including unnamed bends. Join names only
// for trip planning. Each line retains its own coordinates at a transfer.
function legPath(route,from,to,direction){
 const start=route.markers[from].at,end=route.markers[to].at;
 const path=direction>0?route.path:route.path.slice().reverse();
 const after=p=>(p.at-start)*direction>=0,before=p=>(p.at-end)*direction<=0;
 if((end-start)*direction>=0)return path.filter(p=>after(p)&&before(p));
 return [...path.filter(after),...path.filter(before)]
}

export function tourNetwork(T){
 const stations=new Map();
 const routes=islandMap().lines.map((line,i)=>{
   const {name,colour,loop,points}=line;
   const curve=T&&trace(T,line),markers=[],stops=[];
   points.forEach((p,j)=>{
     if(!p.name)return;
     if(!stations.has(p.name))stations.set(p.name,{name:p.name,point:local([p.lon,p.lat]),lines:[]});
     const station=stations.get(p.name);
     station.lines.push(i);
     stops.push(station);
     if(curve)markers.push({...curve.anchors[j],station})
   });
   return {name,colour,loop,stops,description:descriptions[i],markers,path:curve?.path}
 });
 const trips=examples.map(([name,steps])=>{
   let current=stations.get('Junner Street');
   const legs=steps.map(([line,to,dir])=>{
     const route=routes[line],from=route.stops.indexOf(current);
     if(from<0)throw Error('No shared stop for '+name);
     const direction=dir??Math.sign(to-from),stops=[current],markers=[route.markers[from]];
     let i=from;
     while(i!==to){
       i+=direction;
       if(route.loop)i=(i+route.stops.length)%route.stops.length;
       if(!route.stops[i]||stops.length>=route.stops.length)throw Error('Unknown destination in '+name);
       current=route.stops[i];stops.push(current);markers.push(route.markers[i])
     }
     return {line,stops,direction,markers,path:T&&legPath(route,from,to,direction)}
   });
   return {name,legs}
 });
 return {routes,stations:[...stations.values()],trips}
}

// A single north-up scale for the shore, the alignment and the stops.
// Reserve space for the layer controls and the attribution outside the route.
export function mapFrame(points,w,h,top=65,low=h-49){
 const xs=points.map(p=>p.x),zs=points.map(p=>p.z);
 const l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...zs),b=Math.max(...zs);
 const scale=Math.min(w*.78/(r-l),(low-top)/(b-t));
 const view=projection((l+r)/2,(t+b)/2,w/2,(top+low)/2,scale,0,0,1);
 return {view,scale}
}

export function short(name){
 if(name==='Point Lookout · Gorge Walk')return 'Gorge Walk';
 if(/^Mallon Street(?: North| Park & Ride)$/.test(name))return 'Mallon St';
 if(name==='Junner Street')return 'Junner St';
 const [place,detail]=name.split(' · ');
 return detail&&['Flinders','Main'].includes(place)?detail:place
}
const project=(screen,p)=>screen(p.x,p.z);
function track(screen,{path},colour,index,dim=false){
 const points=path.map(p=>project(screen,p).map(x=>x.toFixed(2)).join(',')).join(' ');
 return `<g data-track="${index}" class="ts-track${dim?' ts-faint':''}" style="--ts-ink:${colour}">
   <polyline class="ts-edge" points="${points}"/><polyline class="ts-line" points="${points}"/>
 </g>`
}

function mapLabels(ctx,screen,w,h,items,overview,busy){
 // Move labels into open space, never the station itself or the key.
 const boxes=[],font=overview?14:12;
 ctx.font=`700 ${font}px system-ui`;
 const positions=items.map(p=>project(screen,p));
 let markup='';
 for(const [i,{label}] of items.entries()){
   const [x,y]=positions[i],half=ctx.measureText(label).width/2+3;
   for(const [dx,dy] of [[0,-17],[0,19],[-half-8,0],[half+8,0],[-half,-18],[half,-18],[-half,19],[half,19],[half+10,-9],[-half-10,-9],[half+10,9],[-half-10,9]]){
     const u=x+dx,v=y+dy;
     if(u-half<4||u+half>w-4||v<(busy?14:49)||v>h-40)continue;
     if(busy?.some(([l,t,r,b])=>u+half>l-3&&u-half<r+3&&v>t-9&&v<b+9))continue;
     if(boxes.some(([a,b,s])=>Math.abs(a-u)<half+s+4&&Math.abs(v-b)<21))continue;
     if(positions.some(([a,b])=>Math.abs(a-u)<half+4&&Math.abs(v-b)<12))continue;
     boxes.push([u,v,half]);
     markup+=`<text x="${u}" y="${v+4}">${label}</text>`;
     break
   }
 }
 return `<g class="ts-labels y3Name" font-size="${font}">${markup}</g>`
}

// The erosion control lines are a separate study. Draw them over the eight
// passenger lines without adding them to the line count or the trip planner.
function amityLayer(ctx,screen,w,h,studies,open,busy,top){
 const arms=studies[0].routes;
 const lines=studies.flatMap(study=>study.routes.map(a=>{
   const points=a.path.map(p=>project(screen,p).map(x=>x.toFixed(2)).join(',')).join(' ');
   return `<g style="--ts-ink:${a.colour}"><polyline class="ts-edge" points="${points}"/><polyline class="ts-line"${dashed(study.yard)?' stroke-dasharray="8 7"':''} points="${points}"/></g>`
 })).join('');
 const yard=project(screen,arms[0].path[0]),shore=shoreMarkup(p=>project(screen,p),{caps:open});
 if(!open){
   const [x,y]=yard,wide=186,left=Math.max(6,Math.min(w-wide-6,x-wide/2)),high=Math.max(top,y-46);
   return `<g class="ts-build" data-amity><title>${newBuild.title} ${newBuild.version}</title>${lines}${shore}
     <circle class="ts-pulse" cx="${x}" cy="${y}" r="13"/><circle cx="${x}" cy="${y}" r="5"/>
     <rect x="${left}" y="${high}" width="${wide}" height="26" rx="13"/><text x="${left+wide/2}" y="${high+17.5}">NEW · Amity erosion control</text></g>`
 }
 const ends=arms.map(a=>({...a.path.at(-1),label:armLabels[a.amity]}));
 const dots=ends.map(p=>{const [x,y]=project(screen,p);return `<circle class="ts-stop ts-change" cx="${x}" cy="${y}" r="5"/>`}).join('');
 const starts=studies.map(s=>({...s.routes[0].path[0],label:yardNames[s.yard]}));
 const hubs=starts.map(p=>{const [x,y]=project(screen,p);return `<circle cx="${x}" cy="${y}" r="7"/>`}).join('');
 return `<g class="ts-build">${lines}${shore}${dots}${hubs}</g>`+mapLabels(ctx,screen,w,h,[...starts,...ends,{...shorePath[52],label:shoreName},{...goneSpot,label:'Beach gone since 2022'}],false,busy)
}

function overlay(ctx,frame,w,h,routes,selection,places,landmarks,arms,busy,top){
 const {screen}=frame.view;
 if(selection==='amity')return routes.map((r,i)=>track(screen,r,r.colour,i,true)).join('')+amityLayer(ctx,screen,w,h,arms,true,busy);
 const overview=!selection;
 const parts=overview?[]:places?selection.legs:[{...selection,line:routes.indexOf(selection)}];
 const tracks=routes.map((r,i)=>!places&&r===selection?'':track(screen,r,r.colour,i,!overview)).join('');
 const active=parts.map(p=>track(screen,p,routes[p.line].colour,p.line)).join('');
 const markers=(overview?routes:parts).flatMap(p=>p.markers);
 const dots=markers.map(p=>{
   const [x,y]=project(screen,p),shared=p.station.lines.length>1;
   const radius=overview?(shared?2.6:1.45):(shared?5:3.5);
   return `<circle class="ts-stop${shared?' ts-change':''}" cx="${x}" cy="${y}" r="${radius}"><title>${p.station.name}</title></circle>`
 }).join('');
 const labels=overview?landmarks.filter(p=>places||p.label!=='Amity Point'):[markers[0],markers.at(-1),...markers.slice(1,-1)]
   .map(p=>({...p,label:short(p.station.name)}));
 let ends='',rider='';
 if(places&&selection){
   // Reuse each leg's actual samples, in travel order. A new subpath
   // preserves the different platform positions at a change of line.
   const d=parts.map(leg=>'M'+leg.path.map(p=>project(screen,p).map(v=>v.toFixed(2)).join(',')).join(' ')).join(' ');
   rider='<g class="ts-rider" pointer-events="none"><circle r="5" fill="#fff" stroke="#082c31" stroke-width="2.5"/><animateMotion path="'+d+'" dur="5s" fill="freeze"/></g>';
   ends=[markers[0],markers.at(-1)].map((p,i)=>{
     const [x,y]=project(screen,p);
     return `<circle cx="${x}" cy="${y}" r="7" fill="${i?'#ffce74':'#66f0d1'}" stroke="#032627" stroke-width="2"/>`
   }).join('')
 }
 return tracks+active+dots+ends+rider+mapLabels(ctx,screen,w,h,labels,overview,busy)+
   (overview&&!places?amityLayer(ctx,screen,w,h,arms,false,busy,top):'')
}

// Both menus draw the same read-only Studio alignment.
let network;
export function straddie(host,mode,signal){
 network??=tourNetwork(window.THREE);
 const {routes,trips}=network,places=mode==='places';
 const studies=places?[]:hubStudies(window.THREE);
 let hub='both';
 const shown=()=>studies.filter(s=>hubsFor(hub).includes(s.yard));
 const geo=window.GumpiGeography;
 const coast=geo.island.land[0].map(pt=>{const [x,z]=local(pt);return {x,z}});
 const landmarks=geo.island.places.map(([label,pt])=>{const [x,z]=local(pt);return {x,z,label}});
 landmarks.push({...routes[5].markers[7],label:'Main Beach'});
 host.classList.add('tour-straddie');
 const options=places?trips:routes;
 host.innerHTML=`<div class="ts-panel">
   <div class="ts-drawing mapBox">
     <canvas aria-hidden="true"></canvas>
     <svg class="ts-map" role="img"></svg>
     <span class="ts-north">N</span>
     <div class="ts-toolbar mapTools">
       <button type="button" class="ts-layer">Map</button>
       <button type="button" class="ts-all" hidden>Whole island</button>
     </div>
     <div class="ts-attribution">
       <span class="ts-scale"></span>
       <span><a href="qsat-credits.txt" target="_blank" rel="noopener">QSat 2017 · © Planet Labs</a>
       <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors · Protomaps</a></span>
     </div>
   </div>
   <div class="ts-menu">
     <strong>${places?'From Junner Street':'Proposed lines'}</strong>
     <div role="group" aria-label="${places?'Example destinations from Junner Street':'Proposed Straddie lines'}" class="ts-options">
       ${places?'':`<button type="button" class="ts-new" data-amity><b>NEW</b> <span>${newBuild.title}</span></button>`}
       ${options.map(({name,colour},i)=>`<button type="button" data-choice="${i}" style="--ts-ink:${colour||'#92efd7'}">
         ${places?'':i===8?'<i></i>':`<b>${i+1}</b> `}<span>${name}</span></button>`).join('')}
     </div>
   </div>
   <div class="ts-note" role="status" aria-atomic="true"></div>
 </div>`;
 const one=s=>host.querySelector(s);
 const note=one('.ts-note'),reset=one('.ts-all'),layer=one('.ts-layer'),drawing=one('.ts-drawing');
 const credit=one('.ts-attribution a'),canvas=one('canvas'),ctx=canvas.getContext('2d'),svg=one('.ts-map'),bar=one('.ts-scale');
 const draw=basemap({...geo,island:{...geo.island,places:[]}},paintGround);
 const markers=routes.flatMap(r=>r.markers.map(m=>({...m,name:m.station.name})));
 let active,satellite=true,frame,w,h;
 // The list beside the map gives each line's colour. Full screen puts that list away, so
 // the key takes its place there.
 const tools=sceneTools(drawing,{canvas:svg,about:'Straddie map',from:one('.ts-options'),none:places?'Pick a trip':'Whole island',wear:'tour-straddie',changed:()=>{
  key();render()
 }});
 function key(){
   const one=routes[active],build={colour:'#ffcf60',text:newBuild.title},stops=[{kind:'dot',colour:'#fffbe9',text:'Shared stop'}];
   tools.key(!tools.open||places?[]:one?[{colour:one.colour,text:one.name},...stops]:active==='amity'?[build]:[...routes.map(r=>({kind:r===routes[8]?'dash':'line',colour:r.colour,text:r.name})),build])
 }
 function paintGround(){
   if(signal.aborted||!frame)return;
   ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
   draw(ctx,w,h,frame.scale,frame.view,satellite,markers);
 }
 function render(){
   if(signal.aborted)return;
   w=canvas.clientWidth;h=canvas.clientHeight;
   if(!w||h<120)return;
   const dpr=Math.min(devicePixelRatio||1,2),chosen=active==='amity'?'amity':options[active];
   canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
   const room=tools.room,top=room.top+(tools.phone||tools.open?44:22),low=Math.min(h-46,room.low-14);
   frame=mapFrame(!chosen?coast:chosen==='amity'?[...studies.flatMap(s=>s.routes).flatMap(a=>a.path),...shorePath]:places?chosen.legs.flatMap(leg=>leg.path):chosen.path,w,h,top,Math.max(top+90,low));
   // Feather only the outer sea where the local QSat mosaic ends.
   const left=frame.view.screen(...local([153.32,-27.32]))[0],right=frame.view.screen(...local([153.62,-27.82]))[0];
   const fade=Math.min(55,frame.scale*4100);
   canvas.style.maskImage=satellite?`linear-gradient(to right,transparent ${left}px,black ${left+fade}px,black ${right-fade}px,transparent ${right}px)`:'';
   paintGround();
   svg.setAttribute('viewBox',`0 0 ${w} ${h}`);
   svg.setAttribute('aria-label','Minjerribah, north up. '+note.innerText);
   svg.classList.toggle('ts-overview',!chosen);
   svg.innerHTML=overlay(ctx,frame,w,h,routes,chosen,places,landmarks,chosen==='amity'?shown():studies.slice(0,1),tools.blocked(),room.top+8);
   const metres=[10000,5000,2000,1000,500,200,100,50,20,10].find(n=>n*frame.scale<=76)||10;
   bar.style.width=metres*frame.scale+'px';
   bar.textContent=metres>=1000?metres/1000+' km':metres+' m'
 }
 function select(index){
   active=index;
   one('.ts-new')?.setAttribute('aria-pressed',String(index==='amity'));
   if(!places&&location.hash.startsWith('#straddie')){
     const suffix=index==='amity'?'/amity':index===null?'':index===8?'/adder-link':'/line-'+(index+1);
     history.replaceState(history.state,'','#straddie'+suffix)
   }
   host.querySelectorAll('[data-choice]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.choice===index)));
   reset.hidden=index===null;key();
   if(index===null){
     note.innerHTML=places?'Choose a destination to follow a trip from Junner Street.':'Select a line to zoom in. Larger dots mark shared stops. '+toolLinks()
   }else if(index==='amity'){
     note.innerHTML=`<strong style="color:#ffcf60">${newBuild.title} ${newBuild.version}</strong><span class="ts-hubs" role="group" aria-label="Compare the possible yards">${hubButtons(hub)}</span>${hubNotes[hub]} ${caution} <a href="${newBuild.href}">Open the build →</a>`
   }else if(places){
     const {legs,name}=trips[index];
     const stops=legs.map(l=>short(l.stops.at(-1).name));
     stops[stops.length-1]=name;
     note.innerHTML=`<strong>Junner St → ${stops.join(' → ')}</strong>${legs.map(l=>routes[l.line].name).join(' → ')}`
   }else{
     const {name,colour,stops,description}=routes[index];
     note.innerHTML=`<strong style="color:${colour}">${name} · ${stops.length} stops</strong>${description} ${toolLinks(name)}`
   }
   render()
 }
 const click=event=>{
   const button=event.target.closest('[data-choice]'),line=event.target.closest('[data-track]');
   const option=event.target.closest('[data-hub]');
   if(option){
     hub=option.dataset.hub;select('amity')
   }else if(event.target.closest('[data-amity]')){
     select(active==='amity'?null:'amity')
   }else if(button||(!places&&line)){
     const index=Number(button?.dataset.choice??line.dataset.track);
     select(active===index?null:index)
   }else if(reset.contains(event.target)){
     const previous=one('[aria-pressed=true]');
     select(null);previous?.focus({preventScroll:true})
   }else if(layer.contains(event.target)){
     satellite=!satellite;
     layer.textContent=satellite?'Map':'Satellite';
     credit.hidden=!satellite;
     render()
   }
 };
 host.addEventListener('click',click,{signal});
 // In full screen the map sits in a box of its own, outside this stop.
 drawing.addEventListener('click',event=>{if(!host.contains(drawing))click(event)},{signal});
 const line=location.hash.match(/^#straddie\/line-([1-8])$/);
 select(places?4:line?Number(line[1])-1:location.hash==='#straddie/adder-link'?8:location.hash==='#straddie/amity'?'amity':null);
 const observer=new ResizeObserver(()=>{
   if(w!==canvas.clientWidth||h!==canvas.clientHeight)render()
 });
 observer.observe(canvas);
 signal.addEventListener('abort',()=>{observer.disconnect();tools.dispose()},{once:true})
}
