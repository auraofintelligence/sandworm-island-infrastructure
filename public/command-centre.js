import {display,makeSearch} from './journey.js';
import {islandDraft} from './island-draft.js';
import {validate,key as mainsKey} from './smbi-network.js';
import {islandMap} from './mallon-route.js';
import {trace,local,projection} from './tunnel-plan.js';
import {amityStudy} from './amity-network.js';
import {drawShore} from './shore-route.js';
import {newBuild} from './new-build.js';
import {satelliteLayer} from './tunnel-ground.js';
import {segments,streets} from './smbi-coverage.js';
import {sceneTools} from './scene-tools.js';
const $=id=>document.getElementById(id);
const studio='tunnel-studio.html?start=straddie',trial=studio+'&service=stages',yard='mallon-yard.html?',station='gumpi-stations.html?site=';
const icons={
 ferry:'M3 13l9-4 9 4-3 6H6z M6 11V5h12v6 M10 5V2h4v3 M3 22h18',
 loop:'M20 10a8 8 0 1 0-2 8 M16 8l4 3 2-5 M8 12h8m-4-4v8',
 rail:'M6 18h12V5Q18 2 12 2T6 5z M6 11h12M9 15h1m4 0h1M8 18l-3 4m11-4 3 4',
 map:'M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3zM9 3v15m6-12v15',
 cut:'M2 20v-7a10 10 0 0 1 20 0v7h-4v-7a6 6 0 0 0-12 0v7zM10 20h4',
 cost:'M3 21h18M5 17v-6h3v6zm6 0V7h3v10zm6 0V3h3v14z',
 water:'M12 2Q5 11 5 14a7 7 0 0 0 14 0Q19 11 12 2zM9 15q0 2 3 3',
 yard:'M2 21V8l10-6 10 6v13H2M7 21V10h10v11M7 14h10m-10 3h10',
 link:'M3 4h3q6 0 6 8t6 8h3M3 20h3q6 0 6-8t6-8h3M18 1l3 3-3 3m0 10 3 3-3 3',
 book:'M12 6Q7 3 2 4v15q5-1 10 2 5-3 10-2V4Q17 3 12 6v15'
};
const areas={
 gumpi:['Gumpi ferry terminal upgrade','Try the two-way loop from Mallon Street to One Mile and Junner Street.','Run the Dunwich loop →',trial,'Ferry connections','#8cf1d8',[
 ['ferry','Ferry proposal','The two landings and the case for the upgrade','gumpi.html'],
 ['rail','Stations in 3D','One Mile, Junner Street and Mallon Street',station+'junner'],
 ['yard','Campus journey','From the ferry upgrade to the 24-hour factory at Mallon North',yard+'view=growth'],
 ['yard','Ferry hall & shops','Waiting hall, local makers, café and seafood','gumpi-terminal.html'],
 ['yard','Junner Street station design','Compare entrances with the Junner Street map',studio+'&stop=junner&service=station3d'],
 ['loop','Pods & electricity','Choose two stops and compare energy use',studio+'&service=pods'],
 ['map','Parking & access','Compare the two Mallon Street parking sites','gumpi-access.html#sites'],
 ['book','Community time','Try the Amity Point foreshore clean-up example in C-hours','gumpi-industry.html#time'],
 ['cost','Jobs & costs','Explore the paid roster and budget','gumpi-costs.html'],
 ['book','Evidence register','Funding, site questions and sources','gumpi-evidence.html']]],
 straddie:['Minjerribah transport','Explore the wider Straddie proposal. Studio resumes your saved map. The construction trial begins in Dunwich.','Open the island map →',studio,'Island simulations','#ffc588',[
 ['water','Amity Erosion Control V0.1','New build · sand drift, pumps, reef blocks and trial yards','tunnel-studio.html?view=amity'],
 ...newBuild.parts.map(p=>['water',p.name,'New build · '+p.text,p.href]),
 ['map','Tunnel studio','Edit lines, stations and levels',studio],
 ['map','Heights & flat ground','Find ground level enough for a yard',studio+'&layer=heights'],
 ['yard','Straddie station design','See the site and compare three entrances',studio+'&service=station3d'],
 ['link','Spaceport island','Point Lookout, seabed and future Hyperloop links','spaceport.html'],
 ['loop','Build order & sand','Dunwich first, then community priorities',trial],
 ['link','Junctions','Compare changing pods with merging lines',studio+'&service=junctions'],
 ['rail','Island flow','Beach access, campsites and peak demand',studio+'&service=flow'],
 ['water','Water & borefields','Explore the freshwater lens, pumps and pipes',studio+'&service=water'],
 ['cut','Excavation','Cut diameter, advance, spoil and energy',studio+'&service=excavate'],
 ['book','Island mobility','Surface travel and autonomous transport','mobility.html']]],
 smbi:['Southern Moreton Bay Islands','Plan street mains for homes and businesses on Russell, Macleay, Lamb and Karragarra. Explore passenger connections separately.','Open the utility builder →','smbi-builder.html','Services & transport','#a4cdff',[
 ['map','Street mains & branches','Addresses, pumps, repeaters and junctions','smbi-builder.html'],
 ['cut','Utility tunnel in 3D','Fit pipes, power and communications','smbi-services.html'],
 ['rail','Enclosed crew pod','Ride beside the pipes with the crew and tools','smbi-services.html?view=ride'],
 ['link','Inter-island subway','Passenger loop, Russell line and Coochi spur','smbi-subway.html'],
 ['yard','Bay island station design','Compare entrance designs and local ground levels','smbi-subway.html?service=station3d'],
 ['book','Household services','Explore street connections and repairs','smbi.html'],
 ['cost','Cost workbench','Model capital and operating costs','economics.html']]],
 workshop:['Mallon Street yards','Compare the proposed factory layouts at Mallon North and South. Follow a wall segment underground and the sand back to the yard.','Open Mallon North →',yard+'view=site','Machines & materials','#fdd08a',[
 ['yard','Amity turning lift','New build · one lift launches several tunnels','tunnel-studio.html?view=amity&phase=yard&inspect=table'],
 ['yard','Mallon North yard','See the northern factory campus and the sand reuse areas',yard+'view=site'],
 ['yard','Mallon South yard','Compare the same factory on the smaller southern site',yard+'site=south&view=site'],
 ['yard','Campus journey','Visit the office, moulds, TBM shed and machine garden. Watch the launch and follow the sand back to the workshop.',yard+'view=growth'],
 ['yard','Factory command office','Air-conditioned office over three 40 ft bays with three desks, a kitchen and separate staff entry',yard+'view=office'],
 ['loop','Shift handover','See the day and night shifts in the 24-hour command centre',yard+'view=office&room=handover'],
 ['yard','Brisbane 2032','Explore citywide tunnels, personal rail pods and fleets from 1 to 4.5 m','brisbane-2032.html'],
 ['loop','Brisbane 2032 · Island journey','See the proposal in the public tour','island-tour.html#brisbane'],
 ['cost','TBM build costs','Compare Australian fabrication quotes, island assembly and first or repeat machines','business.html#machine-cost'],
 ['cost','Sandworm business plan','Prove Dunwich, sell machines abroad and fund Straddie','business.html'],
 ['cost','Partner funding','Could Ras El Hekma help pay for the Amity trial?','business.html#partner'],
 ['cost','Funding and patient capital','Track cash received, costs and returns to the Straddie Sovereign Wealth Fund','business.html#tracker'],
 ['cut','Cutterhead library','Compare designs and keep your own references','cutterheads.html'],
 ['yard','TBM command centre','24 cameras · tunnel, yard and side cutaway','tbm-control.html'],
 ['cut','TBM side cutaway','Inspect launch, lining and recovery','tbm-section.html'],
 ['yard','Machine garden','Compare parked prototypes and inspect archived revisions',yard+'view=garden'],
 ['cost','Gravity battery','Compare gravity storage towers and shafts','gravity-battery.html'],
 ['cost','Island power overnight','Estimate overnight storage and inspect SMBI bore logs','smbi-shafts.html'],
 ['link','On-site sand reuse','Tunnel walls, reef modules, buildings and gravity storage',yard+'view=products'],
 ['yard','Tunnel boring machines','Simulate Dunwich and SMBI side by side',trial+'&workshop=1'],
 ['yard','Machine assembly shed','Watch the tandem TBM come together on its launch rails',yard+'view=shed'],
 ['loop','Launch from the yard','Follow the cutter from the shed into the dive',yard+'view=launch'],
 ['cut','TBM module bench','Separate the five assemblies to inspect the full machine',yard+'view=modules'],
 ['cut','In-ground test bed','Try inserts in the supported half tunnel',yard+'study=liners&support=ground&view=test'],
 ['loop','Liner production','Moulds, curing and dispatch',yard+'study=liners&view=yard'],
 ['water','Wet-sand engineering','Ground conditions and cutting systems','wet-sand.html'],
 ['link','Sand from tunnels','Explore living reefs, surf, wave energy and island workshops','spoil.html'],
 ['book','Local industry','Workshop, orders and learning','gumpi-industry.html'],
 ['loop','C-hours','How volunteers could record time at Amity Point','gumpi-industry.html#time']]]
};
const extra=[['Overview','index'],['Workforce','workforce'],['Solar paving','solar-paving'],['Aquaculture','aquaculture'],['Resilience','resilience'],['Building materials','materials'],['Ownership','ownership'],['Development pathway','pathway'],['Sensors and computers','sensorium'],['Side tunnels','lateral'],['Sources','sources']].map(([title,url])=>['book',title,'Project chapters',url+'.html']);
extra.push(['book','Gumpi songs · Music by i C. infinity','Ferry tracks, A Protopian Gambit and the Music Universe','gumpi.html#ferry-songs']);
const map=$('map'),canvas=map.querySelector('canvas'),ctx=canvas.getContext('2d');
let working,utility;
try{working=islandDraft(localStorage)}catch{}
try{utility=validate(JSON.parse(localStorage.getItem(mainsKey)))}catch{}
const routes=(working||islandMap()).lines.map(l=>({...l,...trace(window.THREE,l)}));
const amityLines=amityStudy(window.THREE).routes;
const layer=satelliteLayer(draw,()=>{}),bay=new Image();
bay.onload=draw;
let area,mains=utility?segments(utility):null;
const tools=sceneTools(map,{canvas,about:'Project map',changed:draw});
function draw(){
 if(!area||area==='workshop'||!canvas.clientWidth)return;
 // The links on the map name the lines. Full screen has room for a key as well.
 tools.key(!tools.open?[]:area==='smbi'?[{colour:'#a5eaff',text:'Street mains'}]:(area==='gumpi'?routes.filter(l=>l.name==='Dunwich'):routes).map(l=>({colour:l.colour,text:l.name})).concat(area==='straddie'?[{colour:'#ffcf60',text:newBuild.title}]:[]));
 const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(2,devicePixelRatio);
 canvas.width=w*d;canvas.height=h*d;ctx.scale(d,d);
 const localLoop=area==='gumpi',smbi=area==='smbi';
 const [x,y]=local(localLoop?[153.4046,-27.4977]:smbi?[153.376,-27.648]:[153.473,-27.55]);
 const scale=localLoop?Math.min((w-130)/1050,(h-106)/1350):smbi?Math.min(w/14800,(h-78)/15000):Math.min(w/19500,(h-70)/38000);
 const view=projection(x,y,w/2,h/2+8,scale,0,0,1);
 ctx.save();ctx.transform(...view.matrix);
 if(smbi){
   const [a,b]=local([153.235,-27.505]),[r,f]=local([153.475,-27.745]);
   if(bay.naturalWidth)ctx.drawImage(bay,a,b,r-a,f-b)
 }else layer(ctx,w,h,scale,view,false);
 ctx.restore();ctx.fillStyle='#02172660';ctx.fillRect(0,0,w,h);
 $('pins').replaceChildren();
 function pin(x,y,name,href,right=true){
   const [u,v]=view.screen(x,y);
   const a=document.createElement('a');a.href=href;a.textContent=name;
   $('pins').append(a);
   a.style.left=Math.max(5,Math.min(w-5-a.offsetWidth,right?u+11:u-11-a.offsetWidth))+'px';
   a.style.top=v+'px';
   ctx.beginPath();ctx.arc(u,v,5,0,Math.PI*2);ctx.fillStyle='#fff';ctx.fill();ctx.strokeStyle='#071825';ctx.lineWidth=2;ctx.stroke()
 }
 if(smbi){
   ctx.beginPath();
   for(const s of mains||[]){ctx.moveTo(...view.screen(s.x,s.y));ctx.lineTo(...view.screen(s.u,s.v))}
   ctx.strokeStyle='#a5eaff';ctx.lineWidth=.85;ctx.stroke();
   for(const [name,lon,lat,right] of [['Macleay',153.354,-27.613,false],['Lamb',153.38,-27.623,true],['Karragarra',153.37,-27.64,false],['Russell',153.383,-27.666,true]])
     pin(...local([lon,lat]),name,'smbi-builder.html?area='+name,right);
   $('tag').textContent=mains?(mains.reduce((s,p)=>s+p.length,0)/1000).toFixed(2)+' km · Street mains':'Street mains';
 }else{
   const lines=localLoop?routes.filter(l=>l.name==='Dunwich'||['Junner Street','One Mile'].every(n=>l.points.some(p=>p.name===n))).slice(0,1):routes;
   ctx.lineJoin='round';ctx.lineCap='round';
   for(const line of lines){
     ctx.beginPath();for(const p of line.path)ctx.lineTo(...view.screen(p.x,p.z));
     ctx.lineWidth=localLoop?9:5;ctx.strokeStyle='#05141da0';ctx.stroke();
     ctx.lineWidth=localLoop?5:2.8;ctx.strokeStyle=line.colour;ctx.stroke()
   }
   // The new build is drawn separately from the passenger line count.
   if(!localLoop&&!lines.some(l=>l.amity))for(const line of amityLines){
     ctx.beginPath();for(const p of line.path)ctx.lineTo(...view.screen(p.x,p.z));
     ctx.lineWidth=5;ctx.strokeStyle='#05141da0';ctx.stroke();ctx.lineWidth=2.8;ctx.strokeStyle=line.colour;ctx.stroke()
   }
   if(!localLoop&&!lines.some(l=>l.amity))drawShore(ctx,p=>view.screen(p.x,p.z),{width:2.8,edge:'#05141da0',caps:false,beach:false,reef:false});
   $('tag').textContent=(lines.reduce((s,l)=>s+l.length,0)/1000).toFixed(2)+' km · '+(localLoop?'Two-way loop':lines.length+' lines');
   if(localLoop){
     if(!lines.length){$('tag').textContent='No Dunwich loop in this draft';return}
     const sites={'One Mile':'one','Junner Street':'junner','Mallon Street Park & Ride':'north','Mallon Street North':'north'};
     lines[0].points.forEach(({name,lon,lat})=>{if(name)pin(...local([lon,lat]),name.replace(' Park & Ride',''),Object.hasOwn(sites,name)?station+sites[name]:trial,!['One Mile','Junner Street','Sandy Screen'].includes(name))})
   }else{
     pin(amityLines[0].path[0].x,amityLines[0].path[0].z,'NEW · Amity erosion control','tunnel-studio.html?view=amity',false);
     pin(...local([153.404,-27.498]),'Dunwich',trial,false);
     pin(...local([153.542,-27.434]),'Point Lookout',studio);
     pin(...local([153.50,-27.523]),'Main Beach',studio+'&service=flow')
   }
 }
}
function tool([icon,title,detail,url]){
 const a=document.createElement('a');a.className='tool';a.href=url;
 a.innerHTML='<span class="icon"><canvas width="48" height="48" aria-hidden="true"></canvas></span><span><b></b><small></small></span>';
 const brush=a.querySelector('canvas').getContext('2d');
 brush.scale(2,2);brush.lineWidth=1.8;brush.strokeStyle=areas[area]?.[5]||'#8cf1d8';brush.lineCap=brush.lineJoin='round';brush.stroke(new Path2D(icons[icon]));
 a.querySelector('b').textContent=title;a.querySelector('small').textContent=detail;
 return a
}
const lookup=makeSearch(areas,extra);
function show(){
 const hash=location.hash.slice(1),key=hash.split('/')[0];
 area=Object.hasOwn(areas,hash)?hash:null;
 const view=area||(['scenes','pages','scene'].includes(key)?hash:'journey');
 $('search').value='';
 display(view);
 const tab=view.split('/')[0];
 for(const a of $('tabs').children)if(a.hash==='#'+tab)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
 $('centreTitle').textContent=tab==='scenes'?'3D & animations':tab==='pages'?'All pages':'Command centre';
 search();
 window.scrollTo(0,0);
 if(!area){
   document.documentElement.style.setProperty('--accent','#8cf1d8');
   return
 }
 const [title,desc,cta,url,group,colour,items]=areas[area];
 if(area==='smbi'&&!bay.src){
   bay.src='images/smbi-qsat.jpg';
   if(!mains)fetch('smbi-roads.json').then(r=>r.json()).then(data=>{mains=segments(streets(data));draw()}).catch(()=>{if(area==='smbi')$('tag').textContent='Street data unavailable'});
 }
 document.documentElement.style.setProperty('--accent',colour);
 $('title').textContent=title;$('description').textContent=desc;
 $('launch').textContent=cta;$('launch').href=url;$('group').textContent=group;
 $('links').replaceChildren(...items.map(tool));
 const photo=area==='workshop';
 map.dataset.area=area;
 map.style.backgroundImage=photo?'url(images/workshop.webp)':'';
 for(const el of [canvas,$('north'),$('credit'),$('pins')])el.hidden=photo;
 if(photo)$('tag').textContent='Workshop concept';
 draw()
}
function search(){
 const q=$('search').value.toLowerCase().trim();
 $('results').hidden=!q;$('workspace').hidden=!!q||!area;$('explore').hidden=!!q||!!area;
 if(!q)return;
 const list=lookup(q);
 $('matches').textContent=list.length?list.length+(list.length===1?' match':' matches'):'No matches · try ferry, water or workshop';
 $('found').replaceChildren(...list.map(tool))
}
$('search').oninput=search;
$('search').onkeydown=e=>{if(e.key==='Escape'){$('search').value='';search()}};
$('tabs').onclick=e=>{if(e.target.closest('a')){$('search').value='';search()}};
window.addEventListener('hashchange',show);
new ResizeObserver(draw).observe(map);
show();
