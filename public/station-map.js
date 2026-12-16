import {satelliteLayer} from './tunnel-ground.js?v=complete-aerial';
import {local,lonLat} from './tunnel-plan.js';
import {loadParcels,classify,assessment,heightsIn} from './station-parcels.js';
import {loadContours} from './station-contours.js';
import {distance,measure,outline,siteNote,stationBounds,stationPin} from './station-site.js?v=offshore';
import {entrance} from './station-layout.js?v=gallery';

const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const backup={file:'images/smbi-qsat.jpg',nw:[153.235,-27.505],se:[153.475,-27.745]};
const mint='#9dfadf',gold='#ffd083',ink='#061f2b';
const m=n=>n.toFixed(1)+' m';
const captions=[
 'Tap the start of an edge.',
 'Tap the other end to measure it.',
 'Tap to either side to measure depth.'
];
const surface=new WeakMap();
export function mapCopy(d,reference){
 const ref=structuredClone(reference);
 delete ref.siteMeasure;
 const saved=surface.get(d);
 if(saved?.points.length>=2)ref.siteMeasure=saved.points.map(lonLat);
 else if(!saved&&d.mapSketch?.siteMeasure)ref.siteMeasure=structuredClone(d.mapSketch.siteMeasure);
 return ref
}
export function siteMap(root,onChange){
 const $=id=>root.querySelector('#sd-'+id),map=$('map'),ctx=map.getContext('2d');
 const aerialLabel=map.getAttribute('aria-label');
 const online=new URLSearchParams(location.search).get('imagery')!=='local';
 let w=0,h=0,cx,cz,scale,initial,pin,active=false,controller,parcels,contours,layer,imagery,frame,points=[],sketch=null;
 let drawing=false,hover,lotState,levelState,description,ready=false,dead=false;
 const pointers=new Map();
 const screen=([x,z])=>[(x-cx)*scale+w/2,(z-cz)*scale+h/2];
 const ground=(u,v)=>[cx+(u-w/2)/scale,cz+(v-h/2)/scale];
 function schedule(){if(active&&!dead&&!frame)frame=requestAnimationFrame(paint)}
 function label(x,y,text,colour='#fff',size=13){
   ctx.font='bold '+size+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
   const width=ctx.measureText(text).width;
   ctx.fillStyle=ink+'e8';ctx.beginPath();ctx.roundRect(x-width/2-7,y-11,width+14,22,6);ctx.fill();
   ctx.fillStyle=colour;ctx.fillText(text,x,y)
 }
 function path(line){
   for(let i=0;i<line.length;i++){
     const [x,y]=screen(line[i]);
     if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y)
   }
 }
 function borders(colour,width){
   ctx.strokeStyle='#03182199';ctx.lineWidth=width+1.8;ctx.stroke();
   ctx.strokeStyle=colour;ctx.lineWidth=width;ctx.stroke()
 }
 function planningGrid(){
   const [left,top]=ground(0,0),[right,bottom]=ground(w,h);
   const step=[2,5,10,20,50,100].find(n=>n*scale>=32)||100;
   ctx.beginPath();
   for(let x=Math.ceil(left/step)*step;x<=right;x+=step)path([[x,top],[x,bottom]]);
   for(let z=Math.ceil(top/step)*step;z<=bottom;z+=step)path([[left,z],[right,z]]);
   ctx.strokeStyle='#8be9ff38';ctx.lineWidth=1;ctx.stroke();
   label(w/2,26,'Offshore grid · '+step+' m',mint,12)
 }
 function landscape(){
   if(parcels&&$('lots').checked){
     for(const [group,colour] of [[parcels.lots,'#fff8d9ac'],[parcels.roads,'#ffd484cf']]){
       ctx.beginPath();
       for(const polygon of group)for(const ring of polygon)path(ring);
       borders(colour,1.15)
     }
   }
   if(!contours||!$('levels').checked)return;
   const placed=[screen(pin)],labels=[];
   ctx.beginPath();
   for(const {line,height} of contours){
     path(line);
     for(const point of line){
       const [x,y]=screen(point);
       if(x<38||y<64||x>w-38||y>h-70||placed.some(p=>distance(p,[x,y])<88))continue;
       placed.push([x,y]);labels.push([x,y,height+' m']);break
     }
   }
   borders('#8be9ffdb',1.45);
   for(const row of labels)label(...row,'#a9f3ff',12)
 }
 function paint(){
   frame=0;if(!active||!pin||!map.clientWidth||!map.clientHeight)return;
   const dpr=Math.min(1.75,devicePixelRatio||1);
   w=map.clientWidth;h=map.clientHeight;
   if(!scale){initial=scale=clamp(Math.min(w,h)/158,2.6,6)}
   const width=Math.round(w*dpr),height=Math.round(h*dpr);
   if(map.width!==width||map.height!==height){map.width=width;map.height=height}
   ctx.setTransform(dpr,0,0,dpr,0,0);
   ctx.fillStyle='#183943';ctx.fillRect(0,0,w,h);
   if(layer){
     ctx.save();
     ctx.translate(w/2,h/2);ctx.scale(scale,scale);ctx.translate(-cx,-cz);
     layer(ctx,w,h,scale,{ground,screen:(x,z)=>screen([x,z]),matrix:[scale,0,0,scale,0,0]},online);
     ctx.restore();
     landscape()
   }else planningGrid();
   const [px,py]=screen(pin);
   ctx.beginPath();ctx.arc(px,py,10,0,Math.PI*2);borders(gold,3);
   ctx.beginPath();ctx.arc(px,py,2.5,0,Math.PI*2);ctx.fillStyle=gold;ctx.fill();
   if(!drawing&&!points.length)label(px,py-28,'Trial stop',gold);
   if(drawing&&!hover){
     ctx.beginPath();ctx.moveTo(w/2-9,h/2);ctx.lineTo(w/2+9,h/2);ctx.moveTo(w/2,h/2-9);ctx.lineTo(w/2,h/2+9);borders('#fff',1)
   }
   const current=drawing&&hover?[...points,hover]:points;
   const box=measure(current);
   if(box){
     ctx.beginPath();
     if(box.corners){
       path(box.corners);ctx.closePath();ctx.fillStyle='#28edbc33';ctx.fill();
     }else path(current.slice(0,2));
     borders(mint,2.7);
     if(!drawing&&sketch){
       ctx.beginPath();path(outline(box,sketch));ctx.closePath();
       ctx.setLineDash([5,4]);borders('#fff',1.8);ctx.setLineDash([])
     }
     const at=(a,b,v)=>{const [x,y]=screen(a.map((n,k)=>(n+b[k])/2));label(x,y,m(v),mint)};
     at(current[0],current[1],box.width);
     if(box.corners)at(box.corners[1],box.corners[2],box.depth)
   }
   for(const p of (box?.corners||points)){
     ctx.beginPath();ctx.arc(...screen(p),4,0,Math.PI*2);ctx.fillStyle=mint;ctx.fill();borders(ink,1)
   }
   const span=[1,2,5,10,20,50,100].filter(v=>v*scale<=Math.min(105,w*.25)).at(-1)||1;
   const x=20,y=h-26;
   ctx.beginPath();ctx.moveTo(x,y-6);ctx.lineTo(x,y);ctx.lineTo(x+span*scale,y);ctx.lineTo(x+span*scale,y-6);
   borders('#fff',2.4);label(x+span*scale/2,y-19,span+' m');
   label(33,26,'N ↑');
 }
 function status(){
   const kind=classify(parcels,pin);
   $('where').textContent=lotState||({road:'Trial stop in a mapped road reserve',lot:'Trial stop within a mapped lot',unknown:'No confirmed parcel at the marker'})[kind];
   $('level-info').textContent=levelState||'Blue lines are 1 m apart in height. Closer lines mean steeper ground. Heights use the Australian Height Datum (AHD).';
   $('level-info').hidden=!layer||!$('levels').checked;
   const box=measure(points);
   sketch=description.key!=='hotel'&&!drawing&&box?.width>=10&&box?.depth>=10?entrance(box.width,box.depth):null;
   $('go').hidden=!sketch;
   $('go').textContent=sketch?'Try a '+sketch.width+' × '+sketch.depth+' m entrance in 3D':'';
   $('hint').hidden=!drawing;
   $('hint').textContent=drawing?captions[points.length]:'';
   $('draw').textContent=drawing?'Cancel measurement':points.length?'Measure again':'Measure on the map';
   $('draw').disabled=!ready&&!drawing;
   $('erase').hidden=drawing||!points.length;
   $('readout').hidden=!box;
   $('readout').textContent=!box?'':box.corners?m(box.width)+' × '+m(box.depth)+' · about '+Math.round(box.area)+' m²':m(box.width)+' along the first edge';
   const note={road:'Overlaps a mapped road reserve.',crossing:'Crosses a mapped lot edge.',lot:'Inside a mapped lot. Its use is unconfirmed.',unknown:'Lot boundaries here are unclear.'};
   $('check').hidden=!box?.corners;
   $('check').textContent=box?.corners?note[assessment(parcels,box.corners)]+' '+(description.key==='hotel'?'The basement layout cannot be seen from above.':sketch?'The dashed line shows the covered entrance example.':'The covered entrance needs 10 m each way. Try a smaller space in Edit & save.'):'';

   const levels=contours&&box?.corners?heightsIn(contours,box.corners):[];
   const range=levels.length>1?'Contours cross this area from '+levels[0]+' to '+levels.at(-1)+' m AHD.':
      levels.length?'The '+levels[0]+' m contour crosses this area.':'No mapped contour crosses this area. The ground may still slope.';
   $('relief').hidden=!contours||!box?.corners||!$('levels').checked;
   $('relief').textContent=range;
   if(!$('caution').hidden&&box?.corners)$('caution').textContent=note[assessment(parcels,box.corners)];

   schedule()
 }
 function aerial(value){
   if(value===imagery)return;
   imagery=value;ready=value.startsWith('Aerial');
   $('credit').textContent=value+' · © Planet Labs';
   $('loading').hidden=ready;
   $('loading').textContent=!online?'Offline overview · detail unavailable':value.includes('unavailable')?'Aerial detail unavailable · retrying':'Loading aerial detail…';
   status()
 }
 function centre(){
   if(!pin)return;
   [cx,cz]=pin;scale=0;hover=null;schedule()
 }
 function pan(x,z){
   cx=clamp(x,pin[0]-145,pin[0]+145);cz=clamp(z,pin[1]-145,pin[1]+145);
   schedule()
 }
 function zoom(n,u=w/2,v=h/2){
   if(!pin||!scale||!Number.isFinite(n))return;
   const [x,z]=ground(u,v);scale=clamp(scale*n,Math.min(initial,Math.max(w,h)/370),24);
   const [a,b]=ground(u,v);pan(cx+x-a,cz+z-b)
 }
 let before;
 function begin(){
   if(drawing){points.splice(0,points.length,...before);drawing=false}
   else{before=points.splice(0);drawing=true;map.focus({preventScroll:true})}
   hover=null;status()
 }
 function tap(point){
   if(!ready||!drawing)return;
   const next=measure([...points,point]);
   if(points.length&&(!next||next.depth<.5))return;
   points.push(point);hover=null;
   if(points.length===3){drawing=false;onChange()}
   status()
 }
 const position=e=>{const r=map.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
 const pinch=()=>distance(...Array.from(pointers.values(),p=>p.pos));
 map.onpointerdown=e=>{
   if(!active||!pin||!scale)return;
   map.setPointerCapture(e.pointerId);const pos=position(e);
   pointers.set(e.pointerId,{start:pos,pos,moved:false});
   if(pointers.size>1)for(const p of pointers.values())p.moved=true
 };
 map.onpointermove=e=>{
   const p=pointers.get(e.pointerId),pos=position(e);
   if(!p){
     if(drawing&&e.pointerType==='mouse'&&scale){hover=ground(...pos);schedule()}
     return
   }
   if(!p.moved&&distance(pos,p.start)<5)return;
   const old=p.pos,span=pointers.size===2?pinch():0;
   p.moved=true;p.pos=pos;hover=null;
   if(span)zoom(pinch()/span);
   pan(cx-(pos[0]-old[0])/scale,cz-(pos[1]-old[1])/scale)
 };
 map.onpointerleave=()=>{hover=null;schedule()};
 map.onpointercancel=map.onlostpointercapture=e=>pointers.delete(e.pointerId);
 map.onpointerup=e=>{
   const p=pointers.get(e.pointerId);pointers.delete(e.pointerId);
   if(p&&!p.moved)tap(ground(...p.pos))
 };
 map.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0013),...position(e))};
 map.onkeydown=e=>{
   if(!scale||!pin)return;
   const step=e.shiftKey?10:1;
   const delta={ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,-step],ArrowDown:[0,step]}[e.key];
   hover=null;
   if(delta)pan(cx+delta[0],cz+delta[1]);
   else if(e.key==='Enter'&&drawing)tap([cx,cz]);
   else if(e.key==='Escape'&&drawing)begin();
   else if(e.key==='Home')centre();
   else if(['+','=','-'].includes(e.key))zoom(e.key==='-'?.8:1.25);
   else return;
   e.preventDefault()
 };
 $('lots').onchange=schedule;$('levels').onchange=status;
 $('draw').onclick=begin;
 $('erase').onclick=()=>{points.length=0;onChange();status()};
 const observer=new ResizeObserver(schedule);observer.observe(map);
 function show(d,site){
   if(drawing)begin();
   controller?.abort();pointers.clear();
   const {lon,lat}=site||{};
   pin=stationPin(lon,lat);
   active=!!pin;
   description=pin?siteNote(pin):null;
   const offshore=description?.key==='offshore';
   map.setAttribute('aria-label',offshore?'Offshore planning grid. No aerial imagery. Drag or use the arrow keys to pan. Plus and minus zoom.':aerialLabel);
   for(const selector of ['.sd-layers','#sd-site details','.sd-gallery'])root.querySelector(selector).hidden=offshore;
   root.querySelector('.sd-view').style.gridRowEnd=offshore?'gallery-end':'';
   $('credit').hidden=$('draw').hidden=offshore;
   $('loading').hidden=offshore;
   $('loading').textContent='Loading aerial detail…';
   $('credit').textContent='Map credits';
   if(!pin){ctx.clearRect(0,0,map.width,map.height);return null;}
   $('context').textContent=description.text;
   imagery='';ready=false;parcels=contours=null;
   if(offshore){
     // No images, parcel requests, elevation requests or automatic building
     // footprints. Retain the user's original imported sketch for export.
     layer=null;points=[];surface.delete(d);
     lotState='Offshore planning grid · no imagery';
     levelState='No height data';
     centre();status();
     return description
   }
   const old=surface.get(d);
   if(!old||distance(old.pin,pin)>.1){
     const saved=d.mapSketch?.siteMeasure?.map(local);
     points=saved&&saved.every(p=>distance(p,pin)<500)?saved:[];
     surface.set(d,{pin,points})
   }else points=old.points;
   lotState=online?'Checking mapped lots…':'Lot lines offline';
   levelState=online?'Loading heights…':'Heights offline';
   const area=d.network==='SMBI'?backup:{};
   layer=satelliteLayer(schedule,aerial,false,stationBounds,area);
   centre();status();
   if(online){
     controller=new AbortController();
     const {signal}=controller;
     loadParcels(lon,lat,signal).then(data=>{
       if(signal.aborted)return;
       parcels=data;lotState='';status()
     }).catch(()=>{if(!signal.aborted){lotState='Lot and road lines unavailable';status()}});
     loadContours(lon,lat,signal).then(data=>{
       if(signal.aborted)return;
       contours=data;levelState=data.length?'':'No contour data here. The slope is unknown.';status()
     }).catch(()=>{if(!signal.aborted){levelState='Heights unavailable. The slope is unknown.';status()}})
   }
   return description
 }
 return {show,zoom,centre,example:()=>sketch,
   active(v){active=v&&!!pin;if(!active&&drawing)begin();schedule()},
   dispose(){dead=true;controller?.abort();observer.disconnect();cancelAnimationFrame(frame)}
 }
}
