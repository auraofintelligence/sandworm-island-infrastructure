import {sceneTools} from './scene-tools.js';
import {bayAerial} from './smbi-map.js';
import {local,lonLat,projection} from './tunnel-plan.js';
import {satelliteLayer} from './tunnel-ground.js';
import {key,equipment,blank,addNode,end,connect,measure,split,merge,removeNode,validate,xy} from './smbi-network.js';
import {streets,branches,segments} from './smbi-coverage.js';
const [roads,addresses]=await Promise.all(['roads','points'].map(async id=>(await fetch('smbi-'+id+'.json')).json()));
const addressOnly=addresses.map(p=>{const [x,y]=local(p);return {x,y,distance:Infinity}});
let chosenDrop;
let spans=[],drops=[],missed=[],miss=-1,last=null,limit=40;
const $=id=>document.getElementById(id),canvas=$('plan'),ctx=canvas.getContext('2d');
const fmt=m=>m>=1000?(m/1000).toFixed(2)+' km':m.toFixed(1)+' m';
const bounds=[local([153.32,-27.54]),local([153.46,-27.74])];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
let net,selected,edge,mode='move',w,h,scale,cx,cy,cam,cursor,drag,pinch,offset=.5,dirty=false;
const undo=[],redo=[],touches=new Map(),islands=[['Macleay',153.354,-27.613],['Lamb',153.38,-27.623],['Karragarra',153.37,-27.64],['Russell',153.383,-27.666]];
const satellite=satelliteLayer(redraw,s=>{$('credit').textContent=s+' · © Queensland / Planet Labs · Map credits'},false,bounds,bayAerial);
const node=()=>end(net,selected),run=()=>net.edges.find(e=>e.id===edge);
const title=n=>n.name||'Point '+(net.nodes.indexOf(n)+1);
const mainName=s=>s.e.street||'the nearest main';
const screen=n=>cam.screen(...xy(n));
const tools=sceneTools($('map'),{canvas,about:'Bay Islands tunnel map',changed:()=>redraw()}),barTop=()=>tools.phone||tools.open?16:78;
tools.key([{colour:'#51f0d0',text:'Tunnel'},{colour:'#90caff',text:'Tunnel with services chosen'},{kind:'dot',colour:'#e4fff5',text:'Address in reach'},{kind:'dot',colour:'#ffba43',text:'Address out of reach'},{kind:'dot',colour:'#ff9263',text:'Equipment'}]);
function redraw(){
 if(!dirty){dirty=true;requestAnimationFrame(()=>{dirty=false;paint()})}
}
function paint(){
 cam=projection(cx,cy,w/2,h/2,scale,0,0,1);
 const px=canvas.width/w;
 ctx.setTransform(px,0,0,px,0,0);ctx.fillStyle='#10343a';ctx.fillRect(0,0,w,h);
 ctx.save();ctx.transform(...cam.matrix);satellite(ctx,w,h,scale,cam,location.search!=='?imagery=local');ctx.restore();
 ctx.fillStyle='#04192240';ctx.fillRect(0,0,w,h);
 function label(text,x,y,c='#fff',always=false){
   if(!tools.names&&!always)return;
   ctx.font='bold 12px Segoe UI,sans-serif';ctx.lineJoin='round';ctx.strokeStyle='#041920';ctx.lineWidth=5;ctx.strokeText(text,x,y);ctx.fillStyle=c;ctx.fillText(text,x,y)
 }
 function line(a,b,c,width){
   ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.strokeStyle=c;ctx.lineWidth=width;ctx.lineCap='round';ctx.stroke()
 }
 const detailed=scale>.32;
 const seen=new Set();
 ctx.save();ctx.transform(...cam.matrix);
 ctx.beginPath();
 for(const [name,,,paths] of roads)for(const path of paths){
   path.forEach((p,i)=>{const [x,y]=local(p);if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y)})
 }
 ctx.lineWidth=(detailed?6:1.4)/scale;ctx.strokeStyle='#c9c9b663';ctx.stroke();
 if(detailed&&$('drops').checked){
   ctx.beginPath();
   for(const d of drops)if(d.distance<=limit){ctx.moveTo(d.x,d.y);ctx.lineTo(d.u,d.v)}
   ctx.lineWidth=1.4/scale;ctx.strokeStyle='#dbfff7c9';ctx.stroke()
 }
 ctx.restore();
 for(const {e,a,b} of spans){
   const s=screen(a),t=screen(b);
   if(Math.max(s[0],t[0])<0||Math.min(s[0],t[0])>w||Math.max(s[1],t[1])<0||Math.min(s[1],t[1])>h)continue;
   if(detailed)line(s,t,'#031923cb',7);
   line(s,t,e.id===edge?'#ffcc67':e.section?'#90caff':'#51f0d0',e.id===edge?6:detailed?3:Math.min(2,.6+scale*5))
 }
 if(detailed){
   for(const d of drops.length?drops:addressOnly){
     const [x,y]=cam.screen(d.x,d.y);
     if(x<0||x>w||y<0||y>h)continue;
     const r=scale>1.2?3:1.6;
     ctx.fillStyle=d.distance<=limit?'#e4fff5':'#ffba43';ctx.fillRect(x-r,y-r,2*r,2*r)
   }
   if(chosenDrop){
     const d=chosenDrop;line(cam.screen(d.x,d.y),cam.screen(d.u,d.v),'#ffb54c',3);
     label(fmt(d.distance),...cam.screen(d.x,d.y),'#ffdb87')
   }
   const tags=[];
   for(const [name,,,paths] of roads){
     if(seen.has(name))continue;
     const [x,y]=cam.screen(...local(paths[0][0]));
     if(x<20||x>w-125||y<70||y>h-65||tags.some(([u,v])=>Math.abs(x-u)<155&&Math.abs(y-v)<52))continue;
     label(name,x+6,y-8,'#f6efce');tags.push([x,y]);seen.add(name)
   }
 }else for(const [name,x,y] of islands){const [a,b]=cam.screen(...local([x,y]));label(name,a+9,b,'#ebf2de')}
 if(node()&&cursor&&mode==='draw'){ctx.setLineDash([7,6]);line(screen(node()),cursor,'#fff',2);ctx.setLineDash([])}
 for(const n of net.nodes){
   const [x,y]=screen(n),active=selected===n.id;
   if(!active&&!n.devices.length&&scale<.65)continue;
   ctx.beginPath();ctx.arc(x,y,active?10:n.devices.length?7:3,0,7);ctx.fillStyle=active?'#ffcb65':n.devices.length?'#ff9263':'#86efda';ctx.fill();ctx.lineWidth=2.5;ctx.strokeStyle='#09232c';ctx.stroke();
   const tag=n.devices[0];
   if(tag){ctx.fillStyle='#09232c';ctx.font='bold 10px sans-serif';ctx.fillText(tag[0],x-3.5,y+3.5)}
   if(active||n.devices.length&&scale>.155)label(title(n)+' · '+(+n.z.toFixed(2))+' m',x+12,y-10,active?'#ffdb96':'white',active)
 }
 const bar=[1,2,5,10,20,50,100,200,500,1000,2000,5000].filter(m=>m*scale<=105).pop()||1;
 line([18,barTop()],[18+bar*scale,barTop()],'white',3);label('N ↑   '+(bar>=1000?bar/1000+' km':bar+' m'),18,barTop()+18,'#fff',true);
}
function home(){
 [cx,cy]=local([153.38,-27.646]);scale=Math.min(w/9200,h/17900);redraw()
}
function zoom(factor,x=w/2,y=h/2){
 const next=clamp(scale*factor,.018,8);cx+=(x-w/2)*(1/scale-1/next);cy+=(y-h/2)*(1/scale-1/next);scale=next;redraw()
}
function resize(){
 w=canvas.clientWidth;h=canvas.clientHeight;const ratio=Math.min(2,devicePixelRatio);
 canvas.width=w*ratio;canvas.height=h*ratio;if(!scale)home();else redraw()
}
function snapshot(){return JSON.stringify(net)}
function record(old=snapshot()){
 undo.push(old);if(undo.length>24)undo.shift();redo.length=0
}
function persist(){
 last=null;
 try{localStorage.setItem(key,snapshot());$('state').textContent='Saved in this browser · trial elevations'}
 catch{$('state').textContent='Storage unavailable. Save JSON to keep this network.'}
}
function change(fn){
 const old=snapshot();
 fn();
 if(net.nodes.length>3000||net.edges.length>6000){
   net=JSON.parse(old);$('state').textContent='Draft limit reached. Save JSON before starting a new area.'
 }else{record(old);persist()}
 update()
}
function restore(from,to){
 if(!from.length)return;
 to.push(snapshot());net=JSON.parse(from.pop());selected=edge=null;mode='move';persist();update()
}
function choose(n,e){
 selected=n?.id;edge=e?.id;offset=.5;mode='move';update();document.querySelector('aside').scrollTop=0
}
function addButton(parent,text,action){
 const btn=document.createElement('button');btn.textContent=text;btn.onclick=action;$(parent).append(btn)
}
function update(){
 const n=node(),e=run();
 $('reach').hidden=!!(n||e);
 if(last!==net){last=net;spans=segments(net);drops=branches(spans,addresses);coverage()}
 $('undo').disabled=!undo.length;$('redo').disabled=!redo.length;
 for(const m of ['draw','move','join'])$(m).setAttribute('aria-pressed',mode===m);
 $('finish').hidden=mode==='move';canvas.style.cursor=mode==='move'?'grab':'crosshair';
 $('hint').textContent=mode==='join'?(n?'Pick the target point or line. Its elevation wins.':'Choose the point you want to merge.'):
 mode==='draw'?(n?'Tap to extend. Tap another point or line to join.':'Tap to start or branch from a point or line.'):'Select a point or span. Drag a point to move it, or drag the map to pan.';
 $('info').hidden=!!(n||e);$('node').hidden=!n;$('edge').hidden=!e;
 const counts=new Map();let total=0;
 for(const item of spans)total+=item.length;
 $('totals').textContent=fmt(total)+' · '+net.edges.length+' spans';
 $('list').replaceChildren();
 for(const item of net.nodes){
   for(const d of item.devices)counts.set(d,(counts.get(d)||0)+1);
   if(!item.devices.length&&net.nodes.length>50)continue;
   addButton('list',title(item)+' · '+Number(item.z.toFixed(2))+' m'+(item.devices.length?' · '+item.devices.join(', '):''),()=>{
     [cx,cy]=xy(item);scale=Math.max(.22,scale);choose(item)
   })
 }
 $('inventory').textContent=net.nodes.length+' points · '+net.edges.filter(x=>x.section).length+' fitted spans'+[...counts].map(([k,v])=>' · '+v+' '+k.toLowerCase()).join('');
 if(n){
   $('name').textContent=title(n);$('label').value=n.name;$('height').value=n.z;
   $('coords').textContent=n.lat.toFixed(6)+', '+n.lon.toFixed(6)+' · relative to trial zero';
   for(const el of $('kit').querySelectorAll('input'))el.checked=n.devices.includes(el.value);
   $('legs').replaceChildren();
   for(const item of net.edges.filter(t=>t.a===n.id||t.b===n.id)){
     const other=end(net,item.a===n.id?item.b:item.a);
     addButton('legs','To '+title(other)+' · '+fmt(measure(net,item).length),()=>choose(null,item))
   }
 }
 if(e){
   const {a,b,length,rise,grade}=measure(net,e);
   $('run').textContent=e.street||title(a)+' → '+title(b);
   $('metrics').textContent=fmt(length)+' · '+rise.toFixed(2)+' m rise · '+(grade==null?'Vertical':grade.toFixed(2)+'% grade')+' · shared points update every branch';
   $('za').value=a.z;$('zb').value=b.z;
   const range=Math.max(1,Math.abs(rise)),y=41+rise*25/range;
   $('profile').innerHTML='<path d="M15 41H285" stroke="#4c7079" stroke-dasharray="3 5"/><path d="M15 '+y+'L285 '+(82-y)+'" stroke="#88efdc" stroke-width="3"/>'+[15,285].map((x,i)=>'<circle cx="'+x+'" cy="'+(i?82-y:y)+'" r="5" fill="#ffd083"/>').join('');
   $('edit').href='smbi-services.html?run='+Math.max(1,+length.toFixed(3))+'#edge='+e.id;
   const s=e.section;
   $('fitout').textContent=s?s.bore+' m clear · '+s.items.reduce((v,t)=>v+t[2],0)+' pipes & ducts'+(s.crew?' · side rail':'')+(s.robot?' · robot':''):'No services assigned. Choose a section for this span.'
 }
 redraw()
}
function nearest(point){
 const [x,y]=point;let best=14,result={};
 for(const n of net.nodes){
   const [u,v]=screen(n),d=Math.hypot(u-x,v-y);
   if(d<best&&(scale>=.65||n.devices.length||n.id===selected||mode!=='move')){result={n};best=d}
 }
 if(result.n)return result;
 best=10;
 for(const row of spans){
   const {e}=row;
   const [a,b]=screen(row.a),[c,d]=screen(row.b),u=c-a,v=d-b;
   const t=((x-a)*u+(y-b)*v)/(u*u+v*v);
   if(!(t>0&&t<1))continue;
   const dist=Math.hypot(x-a-u*t,y-b-v*t);
   if(dist<best){result={e,t};best=dist}
 }
 return result
}
function where(p){
 const [x,y]=lonLat(cam.ground(...p));
 return [clamp(x,153.32,153.46),clamp(y,-27.74,-27.54)]
}
function pickAddress(p){
 if(scale<=.32)return;
 const [x,y]=cam.ground(...p);
 let closest,best=(9/scale)**2;
 for(const d of drops.length?drops:addressOnly){
   const ds=(d.x-x)**2+(d.y-y)**2;
   if(ds<best){closest=d;best=ds}
 }
 return closest
}
function inspectDrop(d){
 chosenDrop=d;
 $('takeoff').hidden=!d;
 if(d)$('note').textContent=fmt(d.distance)+' to '+mainName(d.s)+' · check boundaries, water and access before choosing a path.';
 redraw()
}
$('takeoff').onclick=()=>{
 const d=chosenDrop;
 if(!d)return;
 const {s,t}=d;
 const branch=t<1e-6?s.a:t>1-1e-6?s.b:null;
 if(branch)selected=branch.id;
 else change(()=>{selected=split(net,s.e,t).id});
 edge=null;mode='draw';update()
};
function tap(p){
 const {n,e,t}=nearest(p),src=node();
 if(mode==='move'&&scale<.32&&net.nodes.length>100&&!n){[cx,cy]=cam.ground(...p);scale=Math.min(w,h)/570;redraw();return}
 const addr=pickAddress(p);
 if(mode==='move'&&addr?.s&&!n&&!e){choose();inspectDrop(addr);return}
 if(mode==='move'){choose(n,e);if(e)offset=t;return}
 if(mode==='join'&&!src){if(n){selected=n.id;update()}return}
 if(mode==='join'&&!n&&!e||src&&src===n||mode==='join'&&e&&[e.a,e.b].includes(src.id))return;
 change(()=>{
   const dest=n||(e?split(net,e,t):addr?addNode(net,...lonLat([addr.x,addr.y]),src?.z??-8,'Property branch',['Surface connection']):addNode(net,...where(p),src?.z??-8));
   if(mode==='join')merge(net,src.id,dest.id);
   else if(src)connect(net,src.id,dest.id,structuredClone(net.edges.findLast(l=>l.b===src.id)?.section??null));
   if(mode==='join'||(src&&(n||e)))mode='move';
   selected=dest.id;edge=null
 })
}
const pos=e=>[e.offsetX,e.offsetY];
canvas.onpointerdown=e=>{
 canvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,pos(e));
 if(touches.size>1){if(drag?.old)net=JSON.parse(drag.old);drag=null;pinch=null;redraw();return}
 const candidate=mode==='move'?nearest(pos(e)).n:null;
 const n=scale>=.65||candidate?.devices.length||candidate?.id===selected?candidate:null;
 drag={x:e.offsetX,y:e.offsetY,cx,cy,n,old:n?snapshot():null}
};
canvas.onpointermove=e=>{
 cursor=pos(e);
 if(touches.has(e.pointerId))touches.set(e.pointerId,cursor);
 if(touches.size===2){
   const [[x,y],[u,v]]=[...touches.values()],d=Math.hypot(u-x,v-y);
   if(pinch&&d)zoom(d/pinch,(u+x)/2,(v+y)/2);
   pinch=d;return
 }
 if(!drag){if(mode==='draw')redraw();return}
 const dx=e.offsetX-drag.x,dy=e.offsetY-drag.y;
 if(Math.hypot(dx,dy)<4&&!drag.moved)return;
 drag.moved=true;
 if(drag.n){[drag.n.lon,drag.n.lat]=where(cursor);selected=drag.n.id;edge=null}
 else{cx=drag.cx-dx/scale;cy=drag.cy-dy/scale}
 redraw()
};
canvas.onpointerup=e=>{
 touches.delete(e.pointerId);
 if(!drag)return;
 if(!drag.moved)tap(pos(e));
 else if(drag.n){record(drag.old);persist();update()}
 drag=null;cursor=null;redraw()
};
canvas.onpointercancel=e=>{touches.delete(e.pointerId);if(drag?.old)net=JSON.parse(drag.old);drag=null;update()};
canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0015),...pos(e))};
$('plus').onclick=()=>zoom(1.75);$('minus').onclick=()=>zoom(1/1.75);$('home').onclick=home;
$('undo').onclick=()=>restore(undo,redo);$('redo').onclick=()=>restore(redo,undo);
$('move').onclick=$('finish').onclick=()=>choose();
$('join').onclick=()=>{mode='join';edge=null;update()};
$('draw').onclick=()=>{mode='draw';edge=selected=null;update()};
$('branch').onclick=()=>{mode='draw';update()};
$('label').onchange=()=>change(()=>node().name=$('label').value.trim());
for(const id of ['height','za','zb'])$(id).onchange=()=>{
 const input=$(id);
 if(!input.reportValidity())return;
 change(()=>{(id==='height'?node():end(net,run()[id==='za'?'a':'b'])).z=input.valueAsNumber})
};
for(const name of equipment){
 const label=document.createElement('label'),c=document.createElement('input');c.type='checkbox';c.value=name;
 c.onchange=()=>change(()=>{const n=node();n.devices=c.checked?[...n.devices,name]:n.devices.filter(d=>d!==name)});
 label.append(c,name);$('kit').append(label)
}
$('insert').onclick=()=>change(()=>{selected=split(net,run(),offset).id;edge=null});
$('delete').onclick=()=>change(()=>{removeNode(net,selected);selected=null;mode='move'});
$('unlink').onclick=()=>change(()=>{net.edges=net.edges.filter(e=>e.id!==edge);edge=null});
function coverage(){
 inspectDrop(null);limit=+$('limit').value;
 const hits=drops.filter(d=>d.distance<=limit);
 missed=drops.filter(d=>d.distance>limit).sort((a,b)=>b.distance-a.distance);miss=-1;
 const pct=100*hits.length/addresses.length;
 $('count').textContent=hits.length.toLocaleString('en-AU')+' / '+addresses.length.toLocaleString('en-AU')+' near · '+pct.toFixed(1)+'%';
 $('meter').value=pct/100;
 $('detail').textContent=(addresses.length-hits.length).toLocaleString('en-AU')+' outside range · '+fmt(hits.reduce((a,d)=>a+d.distance,0))+' of potential branches within range';
 $('miss').disabled=!missed.length;$('report').disabled=!drops.length;
 $('note').textContent='Orange dots are addresses beyond your chosen distance. They can include vacant lots. The colours tell you nothing about tides or flood risk.';
 redraw()
}
$('limit').onchange=()=>{if($('limit').reportValidity())coverage()};
$('drops').oninput=redraw;
$('miss').onclick=()=>{
 miss=(miss+1)%missed.length;
 const d=missed[miss];inspectDrop(d);cx=(d.x+d.u)/2;cy=(d.y+d.v)/2;scale=Math.max(.321,Math.min(2.5,.62*Math.min(w,h)/d.distance));
 $('note').textContent='Gap '+(miss+1)+' · '+fmt(d.distance)+' to '+mainName(d.s)+' · review access and intervening lots.';
 redraw()
};
$('report').onclick=()=>{
 const rows=['longitude,latitude,island_initial,nearest_span,plan_distance_m,within_'+limit+'m',...drops.map(d=>[...lonLat([d.x,d.y]).map(x=>x.toFixed(6)),d.island,d.s.e.id,d.distance.toFixed(2),d.distance<=limit].join(','))];
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([rows.join('\n')],{type:'text/csv'}));a.download='SMBI-coverage.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),15000)
};
const hubs=[[153.381,-27.6503],[153.360494,-27.619024],[153.380888,-27.62536],[153.37152,-27.636248]];
[...$('areas').children].forEach((el,i)=>el.onclick=()=>{
 [cx,cy]=local(hubs[i]);scale=Math.min(w,h)/480;redraw()
});
function replace(data){change(()=>{net=data;mode='move';edge=selected=null;home()})}
$('new').onclick=()=>replace(blank());$('demo').onclick=()=>{replace(streets(roads));$('state').textContent='Trial street network · unsurveyed'};
$('save').onclick=()=>{
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([snapshot()],{type:'application/json'}));a.download='SMBI-network.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),15000)
};
$('open').onclick=()=>$('file').click();
$('file').onchange=async()=>{
 const file=$('file').files[0];if(!file)return;$('file').value='';
 try{if(file.size>8000000)throw Error();replace(validate(JSON.parse(await file.text())))}
 catch{$('state').textContent='Invalid SMBI network. Your current draft is unchanged.'}
};
try{const saved=localStorage.getItem(key);if(saved)net=validate(JSON.parse(saved))}catch{}
if(!net){net=streets(roads);persist();$('state').textContent='Trial street mains · select an island to see branches'}
else $('state').textContent='Local draft · trial elevations, no surveyed routes';
// Older drafts have street node names only. Match original endpoints before
// displaying a road name at an intersection.
const original=new Map(streets(roads).edges.map(e=>[e.a+'/'+e.b,e.street]));
for(const e of net.edges)if(!e.street&&e.id.startsWith('s')&&original.has(e.a+'/'+e.b))e.street=original.get(e.a+'/'+e.b);
edge=new URLSearchParams(location.hash.slice(1)).get('edge');
resize();update();new ResizeObserver(resize).observe(canvas);
const area=new URLSearchParams(location.search).get('area');
if(run()){
 const s=spans.find(s=>s.e.id===edge);cx=(s.x+s.u)/2;cy=(s.y+s.v)/2;
 scale=Math.max(.04,Math.min(2,.6*Math.min(w,h)/Math.max(100,s.length)));redraw()
}else if(area)[...$('areas').children].find(b=>b.textContent===area)?.click();
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
