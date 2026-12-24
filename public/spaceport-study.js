import {projection,local,lonLat} from './tunnel-plan.js';
import {pointAt,lookout,minimumKm} from './spaceport.js';
import {sketch,barrier,exampleBearing,exampleSite,footprint,depthAt,locationFromLookout,seabed} from './offshore-depth.js';
import {networkMap,destinations} from './spaceport-network.js';
import {sceneTools} from './scene-tools.js';

const $=id=>document.getElementById(id);
const gold='#ffda96',red='#ff806c',white='#fff',mint='#83ffdf';
let current='water',position=exampleSite,view;
const map=$('map'),ctx=map.getContext('2d'),network=networkMap($('network'),()=>tools.names);
const tools=sceneTools($('sea'),{canvas:map,about:'Offshore map',changed:()=>{legend();paint();network.paint()}});
// The key under the map is out of sight in full screen.
function legend(){tools.key(tools.open&&current!=='links'?[{kind:'dash',colour:gold,text:'40 km minimum'},{colour:red,text:'Original sketch'},{kind:'area',colour:'#6ba781',text:'Island idea'}]:[])}
const arc=Array.from({length:361},(_,i)=>pointAt(minimumKm,i/4));
// Independent comparison points from Geoscience Australia Bathymetry_Topography layer 0.
// The three readings are samples at fixed coordinates, never interpolated.
const stations=[{km:40.45,ga:251},{km:45,ga:279},{km:50,ga:699}];

function line(points,colour,width,dash=[],fill){
 ctx.beginPath();
 points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
 if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill()}
 ctx.setLineDash(dash);ctx.strokeStyle=colour;ctx.lineWidth=width;ctx.stroke();ctx.setLineDash([])
}
function label(x,y,text,colour=white,align=0,always=false){
 if(!tools.names&&!always)return;
 const size=map.clientWidth<490?11:14;
 ctx.font='600 '+size+'px system-ui';
 const w=ctx.measureText(text).width+15,h=size+11;
 x=Math.min(map.clientWidth-w/2-4,Math.max(w/2+4,x+align*w/2));
 y=Math.min(map.clientHeight-h/2-4,Math.max(h/2+4,y));
 ctx.beginPath();ctx.roundRect(x-w/2,y-h/2,w,h,5);ctx.fillStyle='#071926e6';ctx.fill();
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=colour;ctx.fillText(text,x,y)
}
function mark([x,y],r=4,c=white){
 ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.strokeStyle='#0c1c2a';ctx.lineWidth=2;
 ctx.fillStyle=c;ctx.fill();ctx.stroke()
}
function paint(){
 const w=map.clientWidth,h=map.clientHeight;
 if(w<80||h<80)return;
 const close=current==='shape',dpr=Math.min(2,window.devicePixelRatio||1);
 map.width=Math.round(w*dpr);map.height=Math.round(h*dpr);
 const scale=close?Math.min(w/14800,h/19200):Math.min(w/71500,h/71000);
 const centre=close?local([153.77,-27.121]):local([153.295,-27.274]);
 view=projection(...centre,close?w/2:0,h/2,scale,0,0,1);
 const project=p=>view.screen(...local(p));
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.save();ctx.transform(...view.matrix);seabed(ctx);ctx.restore();
 ctx.lineJoin='round';ctx.lineCap='round';
 const start=project(lookout),end=project(exampleSite),island=barrier.map(project);
 const grid=scale*(close?2000:10000);
 for(let x=start[0]%grid;x<w;x+=grid)line([[x,0],[x,h]],'#c7f8fb17',1);
 for(let y=start[1]%grid;y<h;y+=grid)line([[0,y],[w,y]],'#c7f8fb17',1);
 line(arc.map(project),gold,2,[7,6]);
 line(sketch.map(project),red,close?2.3:1.8,[],'#ee815412');
 const land=ctx.createLinearGradient(0,h*.15,0,h*.6);
 land.addColorStop(0,'#99ba80');land.addColorStop(.45,'#598f72');land.addColorStop(1,'#80b697');
 line(island,'#fff0bc',close?4:1.5,[],land);
 if(close){
   ctx.save();ctx.clip();
   // A graphic shoreline treatment, with no implied surveyed elevations.
   for(const [thickness,colour] of [[25,'#badea433'],[14,'#e9dea663'],[5,'#ffe8ae']]){
     line(island.slice(5*8,18*8),colour,thickness)
   }
   ctx.restore()
 }
 line([start,end],white,2);
 mark(end);mark(start);
 if(!close){
   const selected=project(position);
   if(locationFromLookout(position).km>40.46&&Math.abs(locationFromLookout(position).bearing-exampleBearing)<1e-4)
     line([end,selected],mint,2,[4,4]);
   const [mx,my]=project([153.402,-27.173]),[sx,sy]=project([153.438,-27.54]);
   label(mx,my,'Moreton Island');label(sx,sy,'Straddie');
   label(start[0]+9,start[1]+13,'Point Lookout',white,1);
   label(...project(pointAt(22,exampleBearing)),'40.45 km');
   label(...project(arc[290]),'40 km min.',gold);
   mark(selected,6,mint);
   const depth=depthAt(position);
   label(selected[0]+12,selected[1]-5,depth===null?'No data':depth>0?'≈ '+depth+' m':'Land',mint,1);
 }else{
   const [northX,northY]=island[0], [beachX,beachY]=island[8*11], [westX,westY]=island[8*25];
   label(northX-7,northY+5,'Headland',white,-1);
   label(beachX+14,beachY,'Ocean beach',white,1);
   label(westX-13,westY+18,'Bay side',white,-1);
   label(end[0]+17,end[1]+14,'40.45 km',white,1);
   label(...project(arc[115]),'40 km min.',gold)
 }
 const length=close?2000:10000,x=close?18:w-18-10000*scale,y=h-17;
 line([[x,y-6],[x,y],[x+scale*length,y],[x+scale*length,y-6]],white,2);
 ctx.fillStyle=white;ctx.font='600 12px system-ui';ctx.textAlign='left';
 ctx.fillText(length/1000+' km',x,y-15);
 label(w-28,tools.open?76:24,'N ↑',white,0,true)
}
function sample(point,index=-1){
 position=point;
 const {km,bearing,eligible}=locationFromLookout(point),depth=depthAt(point),station=stations[index];
 const coords=Math.abs(point[1]).toFixed(4)+'° S · '+point[0].toFixed(4)+'° E';
 const reading=depth===null?'Outside the grid':depth<=0?'Land or shoreline':'NOAA '+depth+' m';
 const first=reading+(station?' · Geoscience Australia '+station.ga+' m':'');
 $('sample').innerHTML='<strong>'+first+'</strong>'+km.toFixed(2)+' km · '+bearing.toFixed(1)+'° from north'+(eligible?'':' · Inside minimum')+'<small>'+coords+'</small>';
 [...$('depths').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
 paint()
}
map.onclick=e=>{
 if(current!=='water'||!view||tools.open)return;
 sample(lonLat(view.ground(e.offsetX,e.offsetY)))
};
$('marked').textContent=depthAt(exampleSite);
stations.forEach(({km},i)=>{
 const p=pointAt(km,exampleBearing),b=document.createElement('button');
 b.innerHTML=km+' km<b>'+depthAt(p)+' m</b>';
 b.onclick=()=>sample(p,i);$('depths').append(b)
});

let anchor;
function describe(){
 if(anchor)return;
 const outline=footprint(barrier),original=footprint(sketch);
 const distances=barrier.map(p=>locationFromLookout(p).km);
 const nearest=Math.min(...distances);
 $('area').innerHTML='<strong>About '+Math.round(outline.area)+' km² · '+outline.min+'–'+outline.max+' m deep</strong>Nearest shore roughly '+nearest.toFixed(1)+' km from Point Lookout.';
 $('prism').textContent='The water column below this smaller outline is about '+(outline.volume/1e9).toFixed(1)+' billion m³. The part of the red sketch beyond 40 km covers about '+Math.round(original.area)+' km² and contains about '+(original.volume/1e9).toFixed(1)+' billion m³ of water. We added depth × area for grid cells with centres inside each shape. Actual fill and tonnes depend on foundations, side slopes, height above water, settlement and material density.';
 // Place a regional connection marker halfway across the northern headland.
 const left=local(barrier[8*30]),right=local(barrier[8*7]);
 anchor=lonLat(left.map((v,i)=>(v+right[i])/2))
}
const selected=new Set(),key='sandworm-spaceport-links-v1';
try{
 const ids=JSON.parse(localStorage.getItem(key));
 if(Array.isArray(ids))destinations.forEach(({id})=>{if(ids.includes(id))selected.add(id)})
}catch{}
function updateLinks(){
 network.draw(anchor,[...selected]);
 for(const button of $('places').children)button.setAttribute('aria-pressed',String(selected.has(button.dataset.id)));
 $('clear').disabled=$('save').disabled=!selected.size;
 $('chosen').textContent=selected.size?selected.size+' potential link'+(selected.size>1?'s':'')+' · direct lines only':'No destinations selected';
 try{localStorage.setItem(key,JSON.stringify([...selected]))}catch{}
}
for(const {id,name} of destinations){
 const b=document.createElement('button');
 b.textContent=name;b.dataset.id=id;
 b.onclick=()=>{if(selected.has(id))selected.delete(id);else selected.add(id);updateLinks()};
 $('places').append(b)
}
$('clear').onclick=()=>{selected.clear();updateLinks()};
$('save').onclick=()=>{
 const plan={study:'Spaceport island · Hyperloop',status:'Illustrative links only. Site, portals and routes undecided.',coordinates:'longitude, latitude in degrees',origin:anchor,outline:barrier,minimumKm,lookout,destinations:destinations.filter(d=>selected.has(d.id))};
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(plan,null,2)],{type:'application/json'}));
 a.href=url;a.download='spaceport-links.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),3000)
};
function show(){
 const hash=location.hash.slice(1);
 current=['shape','links'].includes(hash)?hash:'water';
 for(const link of document.querySelectorAll('nav a')){
   const id=link.hash.slice(1);
   $('panel-'+id).hidden=id!==current;
   if(id===current)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current')
 }
 map.hidden=$('legend').hidden=current==='links';$('network').hidden=$('credit').hidden=current!=='links';
 map.classList.toggle('pick',current==='water');
 map.setAttribute('aria-label',current==='shape'?'Proposed barrier island outline in green, inside the northern part of the original red sketch.':'Depth map from Point Lookout. Tap the sea or choose one of the three distances to compare depths.');
 legend();if(current!=='water')describe();
 if(current==='links')updateLinks();else paint();
 window.scrollTo(0,0)
}
new ResizeObserver(paint).observe(map);
addEventListener('hashchange',show);
sample(exampleSite,0);show();
