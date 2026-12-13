import {alignment,toGeo,junner} from './junner-path.js';
import {local,lonLat,limits,example,projection,trace,nearest} from './tunnel-plan.js';
import {basemap} from './tunnel-ground.js';
import {trackView} from './tunnel-track.js';
import {initial,concept,loadDraft,encode,decode,colours,maxLines,maxHandles,fileLimit,takeoff} from './tunnel-concept.js';
const T=window.THREE,$=id=>document.getElementById(id),view=$('view'),pad=$('markers');
const map=$('ground').getContext('2d'),ctx=pad.getContext('2d'),chart=$('profile').getContext('2d');
const scene=trackView(T,$('world')),key='sandworm.tunnel.v2',rad=Math.PI/180;
const [min,max]=limits,clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
let stored=false,temporary=false,projectData=initial(),badLink=false;
try{const draft=loadDraft(localStorage);if(draft){projectData=draft;stored=true}}catch{}
function incoming(){
 if(!location.hash.startsWith('#route='))return;
 try{return decode(location.hash.slice(7))}catch{badLink=true}
}
const shared=incoming();
if(shared){temporary=true;projectData=shared}
let {lines,active,title,dig}=projectData,plan=lines[active],traces=[],allPoints=[],mint=plan.colour;
let selected=plan.points.length?0:-1,tool='move',sat=true,w,h,scale=.4,cx=0,cz=0,yaw=0,pitch=43*rad,exag=6;
let route,cam,points,run=!matchMedia('(prefers-reduced-motion:reduce)').matches,speed=1,at=0,dir=1,frame,old=0,dirty=true,geometry=true,timer;
const undo=[],redo=[],drawMap=basemap(window.GumpiGeography,()=>refresh());
// The reference is a surface projection only. It never enters the draft or takeoff.
const guide=new URLSearchParams(location.search).get('guide')==='junner'
 ?alignment.map(([a,b])=>local(toGeo(a,b))):null;
let showGuide=!!guide;
function frameGuide(){
 const xs=guide.map(p=>p[0]),zs=guide.map(p=>p[1]);
 const west=Math.min(...xs),north=Math.min(...zs),east=Math.max(...xs),south=Math.max(...zs);
 angle(0,0);frameArea((west+east)/2,(north+south)/2,east-west+45,south-north+50);
 hint('Gold dashes show the Junner '+junner.radius+' m curves for reference. Your line stays editable.')
}
if(guide){
 $('guide').parentElement.hidden=false;
 document.querySelector('header a').href=document.querySelector('.junner-guide a').href;
 $('guide').onclick=()=>{
   showGuide=!showGuide;$('guide').setAttribute('aria-pressed',showGuide);
   if(showGuide)frameGuide();else refresh()
 }
}
const distance=n=>n<1000?Math.round(n)+' m':(n/1000).toFixed(2)+' km';
const modeQuery=matchMedia('(max-width:760px)');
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
 retrace();save();controls();setTool('move')
}
$('undo').onclick=()=>restore(undo,redo);$('redo').onclick=()=>restore(redo,undo);
let tabState='';
function lineControls(){
 $('title').textContent=title;
 $('copyBox').hidden=!temporary;
 $('clear').textContent=lines.length>1?'Delete line':'New route';
 $('addLine').disabled=lines.length>=maxLines;
 $('lineName').value=plan.name;$('colour').value=plan.colour;
 document.body.style.setProperty('--line',plan.colour);
 const state=JSON.stringify([active,...lines.map(l=>[l.name,l.colour])]);
 if(state===tabState)return;
 tabState=state;$('lineList').hidden=lines.length<2;
 $('lineList').replaceChildren(...lines.map((l,i)=>{
   const b=document.createElement('button');b.style.setProperty('--swatch',l.colour);
   b.textContent=l.name;b.setAttribute('aria-pressed',i===active);
   b.onclick=()=>chooseLine(i);return b
 }))
}
function chooseLine(i){
 active=i;plan=lines[i];selected=plan.points.length?0:-1;at=0;dir=1;
 retrace();controls();save();setTool(plan.points.length?'move':'stop')
}
$('addLine').onclick=()=>{
 if(lines.length>=maxLines)return;
 edit(()=>{
   const colour=colours.find(c=>!lines.some(l=>l.colour===c))||colours[lines.length%colours.length];
   let number=lines.length+1;while(lines.some(l=>l.name==='Line '+number))number++;
   plan={name:'Line '+number,colour,loop:false,points:[]};active=lines.push(plan)-1;selected=-1;at=0;dir=1
 });
 setTool('stop');panel(false);hint('Tap the map to start '+plan.name+'.',true)
};
$('lineName').onchange=()=>edit(()=>{plan.name=$('lineName').value.trim()||'Line '+(active+1)});
$('colour').onchange=()=>edit(()=>{plan.colour=$('colour').value});
function controls(){
 lineControls();
 $('undo').disabled=!undo.length;$('redo').disabled=!redo.length;
 const p=plan.points[selected],n=plan.points.length;
 $('edit').hidden=!p;$('loop').checked=plan.loop;$('loop').disabled=n<3;
 $('fit').disabled=!allPoints.length;$('fit').textContent=lines.length>1?'Fit all':'Fit route';$('play').disabled=!route.length;$('speed').disabled=!route.length;
 $('length').textContent=distance(route.length);
 const count=plan.points.filter(v=>v.name).length;
 $('count').textContent=count+' station'+(count===1?'':'s');
 $('depthRange').textContent=n?Math.min(...points.map(p=>p.d))+'–'+Math.max(...points.map(p=>p.d))+' m':'';
 $('play').textContent=run&&route.length?'Ⅱ Pause':'▶ Play';
 $('scale').textContent='Depth ×'+exag;$('scale').disabled=!pitch;
 $('sat').setAttribute('aria-pressed',sat);$('geo').setAttribute('aria-pressed',!sat);$('credit').hidden=!sat;
 $('tilt').setAttribute('aria-pressed',!!pitch);$('tilt').textContent=pitch?'View 2D':'View 3D';
 if(!p)return;
 $('kind').textContent=(p.name?'Station':'Bend')+' · '+(selected+1)+' / '+n;
 $('name').hidden=!p.name;$('name').value=p.name;
 $('convert').textContent=p.name?'Make bend':'Make station';
 $('depth').value=p.depth;$('metres').textContent=p.depth+' m';
}
function retrace(){
 mint=plan.colour;
 traces=lines.map(l=>{
   const r=trace(T,l);
   return {...r,colour:l.colour,points:r.anchors.map((p,i)=>({...p,name:l.points[i].name}))}
 });
 route=traces[active];points=route.points;allPoints=traces.flatMap(t=>t.points);
 updateTakeoff();
 at=clamp(at,0,route.length);refresh(true)
}
function refresh(mesh=false){dirty=true;geometry||=mesh;start()}
function start(){if(!frame&&!document.hidden)frame=requestAnimationFrame(draw)}
function resize(){
 w=view.clientWidth;h=view.clientHeight;const d=Math.min(2,devicePixelRatio);
 for(const c of [map,ctx]){c.canvas.width=w*d;c.canvas.height=h*d;c.setTransform(d,0,0,d,0,0)}
 refresh(true)
}
function focus(x,z){cx=clamp(x,min[0],max[0]);cz=clamp(z,min[1],max[1]);refresh()}
function frameArea(x,z,width,height){
 const roomy=w>550;
 const spaceX=Math.max(110,w-(roomy?205:118)),spaceY=Math.max(130,h-(roomy?205:247));
 scale=clamp(Math.min(spaceX/width,spaceY/height),.002,6);
 focus(x,z);refresh(true)
}
function fit(){
 if(!allPoints.length)return;
 const xx=allPoints.map(p=>p.x),zz=allPoints.map(p=>p.z),depths=allPoints.map(p=>p.d);
 const dx=Math.max(...xx)-Math.min(...xx),dz=Math.max(...zz)-Math.min(...zz);
 const a=Math.abs(Math.cos(yaw)),b=Math.abs(Math.sin(yaw)),c=Math.cos(pitch),s=Math.sin(pitch);
 const xx0=(Math.max(...xx)+Math.min(...xx))/2,zz0=(Math.max(...zz)+Math.min(...zz))/2;
 const lift=Math.max(...depths)*exag*s/2;
 frameArea(xx0+lift*Math.sin(yaw)/c,zz0+lift*Math.cos(yaw)/c,Math.max(155,dx*a+dz*b),Math.max(150,(dz*a+dx*b)*c+2*lift))
}
function angle(turn,tilt){
 yaw=turn*rad;pitch=tilt*rad;$('turn').value=turn;$('pitch').value=tilt;
 $('north').style.transform='rotate('+Math.atan2(Math.sin(yaw),Math.cos(yaw)*Math.cos(pitch))/rad+'deg)';refresh();controls()
}
function island(){angle(0,0);frameArea(...local([153.47,-27.565]),17700,40200)}
function town(){angle(-22,43);frameArea(...local([153.40465,-27.4971]),1040,1180)}
$('town').onclick=town;$('island').onclick=island;$('fit').onclick=()=>{fit();panel(false)};
$('turn').oninput=$('pitch').oninput=()=>angle(+$('turn').value,+$('pitch').value);
$('north').onclick=()=>angle(0,+$('pitch').value);
$('tilt').onclick=()=>angle(+$('turn').value,pitch?0:43);
$('scale').onclick=()=>{exag=exag===6?1:exag===1?3:6;controls();refresh(true)};
$('sat').onclick=$('geo').onclick=e=>{sat=e.currentTarget.id==='sat';controls();refresh()};
function project(){return projection(cx,cz,w/2,h/2,scale,yaw,pitch,exag)}
function zoom(k,x=w/2,y=h/2){
 const [a,b]=project().ground(x,y);scale=clamp(scale*k,.002,8);
 const [u,v]=project().ground(x,y);focus(cx+a-u,cz+b-v);refresh(true)
}
$('in').onclick=()=>zoom(1.65);$('out').onclick=()=>zoom(1/1.65);
pad.onwheel=e=>{e.preventDefault();zoom(Math.exp(-clamp(e.deltaY*(e.deltaMode?15:1)*.00165,-.65,.65)),e.offsetX,e.offsetY)};
function setTool(name){
 tool=name;
 for(const b of document.querySelectorAll('[data-tool]'))b.setAttribute('aria-pressed',b.dataset.tool===tool);
 pad.style.cursor=tool==='move'?'grab':'crosshair';
 hint(tool==='move'?'':(plan.loop?'Tap near the line to insert a ':'Tap to extend the line with a ')+(tool==='stop'?'station':'bend'),true)
}
for(const b of document.querySelectorAll('[data-tool]'))b.onclick=()=>setTool(b.dataset.tool);
$('clear').onclick=()=>{
 if(lines.length>1){
   edit(()=>{lines.splice(active,1);active=Math.min(active,lines.length-1);plan=lines[active];selected=plan.points.length?0:-1;at=0;dir=1});
   setTool('move');hint('Line removed. Undo restores it.');return
 }
 edit(()=>{plan.points=[];plan.loop=false;selected=-1;at=0;dir=1});
 setTool('stop');panel(false);hint('Tap the map to place your first station. Undo restores your route.',true)
};
$('demo').onclick=()=>{
 if(allPoints.length-plan.points.length+example().points.length>maxHandles)return hint('Remove some points before loading the example.');
 edit(()=>{Object.assign(plan,example());selected=0;at=0;dir=1});town();setTool('move');panel(false)
};
$('loop').onchange=()=>{edit(()=>plan.loop=$('loop').checked);setTool('move')};
$('play').onclick=()=>{run=!run;old=0;controls();start();panel(false)};
$('speed').onclick=()=>{speed=speed===1?3:speed===3?10:1;$('speed').textContent=speed+'×'};
$('convert').onclick=()=>edit(()=>{const p=plan.points[selected];p.name=p.name?'':'Station '+(selected+1)});
$('name').onchange=()=>edit(()=>{plan.points[selected].name=$('name').value.trim()||'Station '+(selected+1)});
let depthStart;
$('depth').oninput=()=>{
 depthStart??=snapshot();plan.points[selected].depth=+$('depth').value;
 $('metres').textContent=$('depth').value+' m';retrace()
};
$('depth').onchange=()=>{if(depthStart)remember(depthStart);depthStart=null};
$('remove').onclick=()=>edit(()=>{
 plan.points.splice(selected,1);selected=Math.min(selected,plan.points.length-1);
 if(plan.points.length<3)plan.loop=false
});
function select(i,centre=false){
 selected=i;controls();refresh();
 if(centre&&points[i])focus(points[i].x,points[i].z)
}
$('prev').onclick=()=>select((selected-1+points.length)%points.length,true);
$('next').onclick=()=>select((selected+1)%points.length,true);
function add(x,y){
 if(plan.points.length>=250||allPoints.length>=maxHandles)return hint('Limit reached. Each line supports 250 points and each concept supports '+maxHandles+'.');
 const m=project(),surface=nearest(route.path,m.screen,x,y);
 const buried=pitch?nearest(route.path,m.screen,x,y,true):surface;
 const near=buried.distance<surface.distance?buried:surface;
 const snap=near.distance<12;
 const [a,b]=snap?[near.point.x,near.point.z]:m.ground(x,y),[lon,lat]=lonLat([a,b]);
 if(a<min[0]||a>max[0]||b<min[1]||b>max[1])return hint('Place points inside the Straddie study area.');
 if(points.some(p=>Math.hypot(p.x-a,p.z-b)<2))return hint('Choose a spot farther from the existing point.');
 const i=(plan.loop||snap)?near.index:points.length;
 const before=points[i-1],after=points[i%points.length];
 const depth=snap?Math.round(near.point.d):before&&after&&(plan.loop||i<points.length)?Math.round((before.d+after.d)/2):before?.d||14;
 edit(()=>{
   selected=i;plan.points.splice(i,0,{lon,lat,depth,name:tool==='stop'?'Station '+(1+plan.points.filter(p=>p.name).length):''})
 });
 if(plan.loop)setTool('move');else hint('Tap again to extend. Choose Move to finish.',true)
}
let drag,pinch,labels=[];
const fingers=new Map();
function hit(x,y){
 const m=project();let best=(matchMedia('(pointer:coarse)').matches?24:16),idx=-1;
 points.forEach((p,i)=>{
   for(const d of [0,p.d]){
     const [a,b]=m.screen(p.x,p.z,d),dist=Math.hypot(a-x,b-y);
     if(dist<best){best=dist;idx=i}
   }
 });
 return idx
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
 const i=hit(x,y),tag=labels.find(t=>x>=t.x&&x<=t.x+t.w&&Math.abs(y-t.y)<=14);
 const idx=i>=0?i:(tool==='move'&&tag?tag.i:-1);
 if(idx>=0)select(idx);
 drag={x,y,i:idx,a:points[idx]?.x??cx,b:points[idx]?.z??cz,m:project(),before:snapshot(),moved:false}
};
pad.onpointermove=e=>{
 const x=e.offsetX,y=e.offsetY;
 if(!fingers.has(e.pointerId)){pad.style.cursor=hit(x,y)>=0?'grab':tool==='move'?'grab':'crosshair';return}
 fingers.set(e.pointerId,[x,y]);
 if(fingers.size===2&&pinch){
   const p=pinchState(),q=project(),[a,b]=q.ground(pinch.x,pinch.y),[u,v]=q.ground(p.x,p.y);
   focus(cx+a-u,cz+b-v);if(pinch.d>8&&p.d>8)zoom(p.d/pinch.d,p.x,p.y);
   pinch=p;return
 }
 if(!drag)return;
 const {m,i}=drag;
 if(!drag.moved&&Math.hypot(x-drag.x,y-drag.y)<4)return;
 drag.moved=true;pad.style.cursor='grabbing';
 const [a,b]=m.ground(drag.x,drag.y),[u,v]=m.ground(x,y);
 if(i<0){focus(drag.a+a-u,drag.b+b-v);return}
 const nx=clamp(drag.a+u-a,min[0],max[0]),nz=clamp(drag.b+v-b,min[1],max[1]);
 if(points.some((p,k)=>k!==i&&Math.hypot(p.x-nx,p.z-nz)<2))return;
 const [lon,lat]=lonLat([nx,nz]);
 Object.assign(plan.points[i],{lon,lat});retrace();controls()
};
function finish(e){
 if(!fingers.delete(e.pointerId))return;
 const d=drag;drag=null;pinch=null;pad.style.cursor=tool==='move'?'grab':'crosshair';
 if(!d)return;
 if(d.i>=0){
   remember(d.before);
   if(!d.moved&&modeQuery.matches&&e.type==='pointerup')panel(true)
 }else if(!d.moved&&e.type==='pointerup'){
   if(tool!=='move')return add(d.x,d.y);
   const m=project();let best=14,id=-1;
   traces.forEach((t,i)=>{
     for(const below of [false,true]){
       const dist=nearest(t.path,m.screen,d.x,d.y,below).distance;
       if(dist<best){best=dist;id=i}
     }
     if(t.points.some(p=>{const [x,y]=m.screen(p.x,p.z);return Math.hypot(x-d.x,y-d.y)<11}))id=i
   });
   if(id>=0&&id!==active)chooseLine(id)
 }
}
pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=finish;
window.onkeydown=e=>{
 if($('sharing').open)return;
 if(e.key==='Escape'){panel(false);setTool('move');return}
 if(e.target.matches('input,button')||drag)return;
 if(e.key===' '){e.preventDefault();$('play').click()}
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
let vertical,chartX;
function profile(){
 chart.clearRect(0,0,540,142);
 if(!route.length)return;
 const maxDepth=Math.max(25,...points.map(p=>p.d));
 chartX=at=>12+516*at/route.length;vertical=d=>9+115*d/maxDepth;
 const linePts=route.path.map(p=>[chartX(p.at),vertical(p.d)]);
 chart.beginPath();chart.moveTo(12,9);for(const p of linePts)chart.lineTo(...p);
 chart.lineTo(528,9);chart.closePath();chart.fillStyle='#123c46';chart.fill();
 line(chart,[[12,9],[528,9]],'#749593',2,[7,6]);line(chart,linePts,mint,4);
 points.forEach((p,i)=>dot(chart,chartX(p.at),vertical(p.d),i===selected?10:p.name?8:5,i===selected?gold:mint,dark))
}
$('profile').onclick=e=>{
 if(!route.length)return;
 const x=e.offsetX/$('profile').clientWidth*540;
 let i=0;for(let k=1;k<points.length;k++)if(Math.abs(x-chartX(points[k].at))<Math.abs(x-chartX(points[i].at)))i=k;
 select(i,true)
};
function backdrop(){
 cam=project();drawMap(map,w,h,scale,cam,sat,allPoints);
 if(showGuide){
   const proposed=guide.map(p=>cam.screen(...p));
   line(map,proposed,dark,7);line(map,proposed,gold,3.6,[10,6]);
   const [x,y]=proposed[(proposed.length-1)/2];
   dot(map,x,y,6,gold,dark,2);
   if(scale>.40){
     map.save();map.font='600 12px "Segoe UI", sans-serif';
     map.textAlign='center';map.textBaseline='middle';
     const label='Junner · '+junner.radius+' m bends',width=map.measureText(label).width+18;
     map.fillStyle=dark;map.beginPath();map.roundRect(x-width/2,y+12,width,24,8);map.fill();
     map.fillStyle=gold;map.fillText(label,x,y+24);map.restore()
   }
 }
 for(const t of traces){
   if(t===route)continue;
   const path=t.path.map(p=>cam.screen(p.x,p.z,p.d));
   line(map,path,'#052931a8',Math.max(11,scale*5+3));
   if(!scene)line(map,path,t.colour,6);
   for(const p of t.points){
     if(!p.name)continue;
     const a=cam.screen(p.x,p.z),b=cam.screen(p.x,p.z,p.d);
     line(map,[a,b],t.colour,2);dot(map,...a,7,dark,t.colour,3)
   }
 }
 const traceLine=route.path.map(p=>cam.screen(p.x,p.z));
 if(pitch)line(map,traceLine,'#ebf7eaad',1.7,[5,7]);
 const below=route.path.map(p=>cam.screen(p.x,p.z,p.d));
 line(map,below,'#052931a8',Math.max(11,scale*5+3));
 if(!scene)line(map,below,mint,6);
 scene?.setup(geometry?traces:null,w,h,cx,cz,scale,yaw,pitch,exag);
 geometry=false;
 const span=84/scale,base=10**Math.floor(Math.log10(span)),unit=base*(span/base>=5?5:span/base>=2?2:1);
 $('bar').style.width=unit*scale+'px';$('bar').textContent=distance(unit);
 profile()
}
function markers(p){
 ctx.clearRect(0,0,w,h);labels=[];
 const nodes=points.map((node,i)=>({node,i,xz:cam.screen(node.x,node.z),under:cam.screen(node.x,node.z,node.d)}));
 nodes.sort((a,b)=>Number(a.i!==selected)-Number(b.i!==selected)||Number(!!b.node.name)-Number(!!a.node.name));
 const cluster=scale<.065&&points.length>1;
 for(const {node,i,xz:[x,y],under:[a,b]} of nodes){
   if(x<-100||x>w+100||b<-40||y>h+40)continue;
   const active=selected===i,col=active?gold:mint;
   if(pitch&&b-y>10){line(ctx,[[x,y],[a,b]],'#05212a',4);line(ctx,[[x,y],[a,b]],node.name?col:'#d4fff0',1.8,node.name?[]:[3,5]);dot(ctx,a,b,4,col,dark)}
   if(active)dot(ctx,x,y,16,'#ffcf7633',gold,1.5);
   dot(ctx,x,y,node.name?10:5.5,node.name?dark:'#effefa',node.name?col:dark,node.name?3:2);
   if(node.name)dot(ctx,x,y,4.1,col);
   if(!node.name&&!active)continue;
   if(cluster&&scale<.026&&route.length*scale<110)continue;
   const title=(node.name||'Bend')+(active?' · '+node.d+' m':'');
   ctx.font='bold '+(w<480?12:13)+'px Segoe UI, sans-serif';ctx.textBaseline='middle';ctx.textAlign='center';
   const width=Math.min(218,Math.ceil(ctx.measureText(title).width)+20);
   const cy=y-(active?37:33),left=clamp(x-width/2,5,w-width-5);
   if((!active&&cluster&&labels.length&&Math.hypot(x-labels[0].x,cy-labels[0].y)<115)||
    labels.some(t=>Math.abs(t.y-cy)<30&&left<t.x+t.w+4&&left+width>t.x-4))continue;
   labels.push({x:left,y:cy,w:width,i});
   ctx.beginPath();ctx.roundRect(left,cy-13,width,26,8);ctx.fillStyle='#061925f5';ctx.fill();ctx.lineWidth=1;ctx.strokeStyle=col;ctx.stroke();
   ctx.fillStyle=active?gold:'#f4fcff';ctx.fillText(title,left+width/2,cy+.3,width-10)
 }
 if(p&&!scene)dot(ctx,...cam.screen(p.x,p.z,p.d),6,gold,dark);
}
function draw(time){
 frame=0;if(document.hidden)return;
 if(run&&route.length&&old&&!drag&&!pinch){
   at+=dir*speed*14*Math.min(.15,(time-old)/1000);
   if(route.loop){at=(route.length+at)%route.length;dir=1}
   else if(at>=route.length||at<=0){dir*=-1;at=clamp(at,0,route.length)}
 }
 old=time;
 if(dirty){backdrop();dirty=false}
 const p=route.length?route.sample(at):null;
 const ahead=at+dir*Math.min(3,route.length*.02);
 const q=p?route.sample(route.loop?(ahead+route.length)%route.length:ahead):null;
 if(q&&q.at===at){const b=route.sample(at-dir*.1);q.x=2*p.x-b.x;q.z=2*p.z-b.z;q.d=2*p.d-b.d}
 scene?.render(p,q);markers(p);
 if(p){profile();dot(chart,chartX(at),vertical(p.d),7.8,'#fff',dark)}
 if(run&&p)frame=requestAnimationFrame(t=>{frame=0;if(t-old>30)draw(t);else start()})
}
document.onvisibilitychange=()=>{old=0;start()};

// Take the unexaggerated 3D lengths, in metres, from the same curves as playback.
function totalLength(){return traces.reduce((n,t)=>n+t.length,0)}
function updateTakeoff(){
 const metres=dig.all?totalLength():route.length;
 $('cutLength').textContent=metres.toLocaleString('en-AU',{maximumFractionDigits:1})+' m';
 $('yieldText').textContent=dig.yield+'%';
 const ready=metres>=1&&metres<=1000000&&dig.diameter!==null;
 $('calcLinks').hidden=!ready;
 if(!ready){
   $('quantities').textContent=metres<1?'Draw a line first.':metres>1000000?'Select a shorter route for the calculator.':'Enter a cut diameter from 1 to 6 m in 0.1 m steps.';
   return
 }
 const {gross,usable,rest}=takeoff(metres,dig);
 const rows=[['Excavated',gross],['Potentially usable',usable],['Remaining',rest]];
 $('quantities').replaceChildren(...rows.map(([label,value])=>{
   const div=document.createElement('div');div.className='between';
   const b=document.createElement('b');b.textContent=value.toLocaleString('en-AU',{maximumFractionDigits:1})+' m³';
   div.append(label,b);return div
 }));
 const query='?'+new URLSearchParams({studio:1,length:metres,diameter:dig.diameter,yield:dig.yield});
 $('spoil').href='spoil.html'+query+'#material-form';
 $('stationCost').href='gumpi-access.html'+query+'#station-prices';
 $('services').href='gumpi-costs.html'+query+'#panel-services'
}
$('materials').ontoggle=()=>{
 if($('materials').open)$('materials').scrollIntoView({block:'nearest'})
};
$('cut').oninput=$('yield').oninput=$('scope').onchange=()=>{
 const cut=$('cut');
 dig={all:$('scope').value==='all',diameter:cut.value&&cut.validity.valid?cut.valueAsNumber:null,yield:+$('yield').value};
 updateTakeoff();save()
};
$('cut').onchange=()=>{if(!$('calcLinks').hidden)$('calcLinks').scrollIntoView({block:'nearest'})};
function startConcept(data,asCopy){
 ({active,lines,title,dig}=data);temporary=asCopy;
 plan=lines[active];selected=plan.points.length?0:-1;at=old=0;dir=1;
 undo.length=redo.length=0;
 const v=data.view;exag=v.exag;sat=v.sat;speed=v.speed;
 $('speed').textContent=speed+'×';
 $('cut').value=dig.diameter??'';$('scope').value=dig.all?'all':'one';$('yield').value=dig.yield;
 $('saved').textContent=temporary?'Separate copy':stored?'Saved locally':'';
 retrace();angle(v.turn,v.pitch);
 if((temporary||stored)&&allPoints.length)fit();else town();
 setTool(plan.points.length?'move':'stop');panel(false);
 hint(temporary?title+' · Editing a separate copy':!scene?'Using the map preview on this device.':!points.length?'Tap the map to place your first station.':stored?'Your last route is open':'Example loop · Drag a handle to begin')
}
const dialog=$('sharing');
$('share').onclick=()=>{
 $('conceptName').value=title;
 $('summary').textContent=lines.length+' line'+(lines.length===1?'':'s')+' · '+distance(totalLength())+' · '+allPoints.filter(p=>p.name).length+' station markers';
 $('feedback').textContent='';$('link').hidden=true;dialog.showModal()
};
$('closeShare').onclick=()=>dialog.close();
$('conceptName').oninput=()=>{$('feedback').textContent='';$('link').hidden=true};
function nameProject(){
 title=$('conceptName').value.trim()||'Tunnel concept';
 $('title').textContent=title;save()
}
$('conceptName').onchange=nameProject;
$('copy').onclick=async()=>{
 nameProject();
 const url=new URL(location.pathname,location.origin);
 url.hash='route='+encode(current());
 const field=$('link'),status=$('feedback');
 if(url.href.length>8000){field.hidden=true;status.textContent='This concept is too large for a reliable link. Download the JSON file and send it instead.';return}
 field.value=url.href;field.hidden=false;
 try{
   await navigator.clipboard.writeText(url.href);
   status.textContent='Link copied. Paste it into a message.'
 }catch{
   field.focus();field.select();status.textContent='Copy the selected link and paste it into a message.'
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
function resetURL(){history.replaceState(null,'',location.pathname+location.search)}
$('file').onchange=async()=>{
 const file=$('file').files[0];if(!file)return;$('file').value='';
 try{
   if(file.size>fileLimit)throw Error();
   const data=concept(JSON.parse(await file.text()));
   resetURL();startConcept(data,true)
 }catch{panel(false);hint('Could not open that file. Choose a Tunnel Studio JSON file.',true)}
};
$('useCopy').onclick=()=>{
 if(stored&&!confirm('Replace this browser’s saved draft with this copy? Download your existing draft first if you want to keep both.'))return;
 try{localStorage.setItem(key,JSON.stringify(current()))}catch{panel(false);hint('Storage is unavailable. Download a JSON file instead.');return}
 resetURL();temporary=false;save();controls()
};
$('returnDraft').onclick=()=>{
 resetURL();let draft;
 try{draft=loadDraft(localStorage)}catch{}
 stored=!!draft;startConcept(draft||initial(),false)
};
window.addEventListener('hashchange',()=>{
 badLink=false;const data=incoming();
 if(data){dialog.close();startConcept(data,true)}
 else if(badLink)hint('This link is incomplete or invalid. Your draft is unchanged.',true);
 else if(temporary)$('returnDraft').click()
});
resize();startConcept(projectData,temporary);
if(guide&&!temporary)frameGuide();
if(badLink)hint('This link is incomplete or invalid. Your draft is unchanged.',true);
new ResizeObserver(resize).observe(view);
