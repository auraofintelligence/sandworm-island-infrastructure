import {local,lonLat,limits,example,valid,projection,trace,nearest} from './tunnel-plan.js';
import {basemap} from './tunnel-ground.js';
import {trackView} from './tunnel-track.js';
const T=window.THREE,$=id=>document.getElementById(id),view=$('view'),pad=$('markers');
const map=$('ground').getContext('2d'),ctx=pad.getContext('2d'),chart=$('profile').getContext('2d');
const scene=trackView(T,$('world')),key='sandworm.tunnel.v1',rad=Math.PI/180;
const [min,max]=limits,clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
let plan=example(),stored=false;
try{const value=JSON.parse(localStorage.getItem(key));if(valid(value)){plan=value;stored=true}}catch{}
let selected=plan.points.length?0:-1,tool='move',sat=true,w,h,scale=.4,cx=0,cz=0,yaw=0,pitch=43*rad,exag=6;
let route,cam,points,run=!matchMedia('(prefers-reduced-motion:reduce)').matches,speed=1,at=0,dir=1,frame,old=0,dirty=true,geometry=true,timer;
const undo=[],redo=[],drawMap=basemap(window.GumpiGeography,()=>refresh());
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
function save(){
 try{localStorage.setItem(key,JSON.stringify(plan));$('saved').textContent='Saved locally'}catch{$('saved').textContent='Session only'}
}
function snapshot(){return JSON.stringify({plan,selected})}
function remember(before){
 if(before!==snapshot()){undo.push(before);if(undo.length>70)undo.shift();redo.length=0;save()}
 controls()
}
function edit(action){
 const before=snapshot();action();retrace();remember(before)
}
function restore(from,to){
 if(!from.length)return;to.push(snapshot());({plan,selected}=JSON.parse(from.pop()));
 retrace();save();controls();setTool('move')
}
$('undo').onclick=()=>restore(undo,redo);$('redo').onclick=()=>restore(redo,undo);
function controls(){
 $('undo').disabled=!undo.length;$('redo').disabled=!redo.length;
 const p=plan.points[selected],n=plan.points.length;
 $('edit').hidden=!p;$('loop').checked=plan.loop;$('loop').disabled=n<3;
 $('fit').disabled=!n;$('play').disabled=!route.length;$('speed').disabled=!route.length;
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
 route=trace(T,plan);points=route.anchors.map((p,i)=>({...p,name:plan.points[i].name}));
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
 if(!points.length)return;
 const xx=points.map(p=>p.x),zz=points.map(p=>p.z),depths=points.map(p=>p.d);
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
function town(){angle(-22,43);frameArea(...local([153.4037,-27.499]),1040,1140)}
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
 edit(()=>{plan={points:[],loop:false};selected=-1;at=0});
 setTool('stop');panel(false);hint('Tap the map to place your first station. Undo restores your route.',true)
};
$('demo').onclick=()=>{edit(()=>{plan=example();selected=0;at=0});town();setTool('move');panel(false)};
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
 if(plan.points.length>=250)return hint('This draft has reached 250 handles.');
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
 }else if(!d.moved&&e.type==='pointerup'&&tool!=='move')add(d.x,d.y)
}
pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=finish;
window.onkeydown=e=>{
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
const mint='#8affe2',gold='#ffcf76',dark='#08202c';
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
 cam=project();drawMap(map,w,h,scale,cam,sat,points);
 const traceLine=route.path.map(p=>cam.screen(p.x,p.z));
 if(pitch)line(map,traceLine,'#ebf7eaad',1.7,[5,7]);
 const below=route.path.map(p=>cam.screen(p.x,p.z,p.d));
 line(map,below,'#052931a8',Math.max(11,scale*5+3));
 if(!scene)line(map,below,mint,6);
 scene?.setup(geometry?route:null,points,w,h,cx,cz,scale,yaw,pitch,exag);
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
resize();retrace();controls();setTool('move');panel(false);
if(stored&&points.length){angle(-22,43);fit();$('saved').textContent='Saved locally'}else town();
if(!points.length)setTool('stop');
hint(!scene?'Using the map preview on this device.':!points.length?'Tap the map to place your first station.':stored?'Your last route is open':'Example loop · Drag a handle to begin');
new ResizeObserver(resize).observe(view);
