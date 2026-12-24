import {bayAerial,lineColours as colors} from './smbi-map.js';
import {local,lonLat,projection,tightestBend} from './tunnel-plan.js';
import {satelliteLayer} from './tunnel-ground.js';
import {roadIndex,initial,key,model,islands,upgrade,attachRussell,russellReach} from './smbi-passenger.js';
import {smbiStationData} from './smbi-station-data.js';
import {openStation} from './station-export.js';
import {sceneTools} from './scene-tools.js';

const $=id=>document.getElementById(id);
const km=n=>(n/1000).toFixed(2)+' km',vol=n=>Math.round(n).toLocaleString('en-AU')+' m³';
const clock=t=>Math.floor(Math.round(t)/60)+'∶'+String(Math.round(t)%60).padStart(2,'0');
const text=(id,t)=>$(id).textContent=t;
const press=(id,v)=>$(id).setAttribute('aria-pressed',String(v));
const el=(tag,t)=>{const e=document.createElement(tag);e.textContent=t;return e};
const canvas=$('plan'),ctx=canvas.getContext('2d'),bg=$('base').getContext('2d');
const tools=sceneTools($('map'),{canvas,about:'Bay Islands map',changed:()=>{dirty=true}});
// Boxes on the picture that no name may cover.
function covered(){
 const a=canvas.getBoundingClientRect(),out=tools.blocked();
 for(const id of ['tools','zoom','foot','credit']){const r=$(id).getBoundingClientRect();if(r.width&&r.top<a.bottom)out.push([r.left-a.left,r.top-a.top,r.right-a.left,r.bottom-a.top])}
 return out.map(([l,t,r,b])=>[l,t,r-l,b-t])
}
let busy=[];const barTop=()=>tools.phone||tools.open?14:76;
const bounds=[local([153.31,-27.55]),local([153.42,-27.716])];
let dirty=true,cam,w,h,cx,cz,scale,tilt=false,selected=0,tab='main',mode='move',running=!matchMedia('(prefers-reduced-motion: reduce)').matches;
const lines=['main','russell','spur'];
let addresses,loadingAddresses=false;
async function showRussellReach(){
 if(!addresses){
   if(loadingAddresses)return;
   loadingAddresses=true;
   text('reachText','Loading Russell Island addresses…');
   try{
     const response=await fetch('smbi-points.json');
     if(!response.ok)throw Error('Address records unavailable');
     addresses=(await response.json()).filter(p=>p[2]==='R').map(local)
   }catch{
     text('reachText','Address records unavailable. Select Russell local again to retry.');
     return
   }finally{loadingAddresses=false}
 }
 if(tab!=='russell')return;
 const {existing,extra,total}=russellReach(m,addresses);
 text('reachText',(extra+existing).toLocaleString('en-AU')+' of '+total.toLocaleString('en-AU')+' Russell address records nearby, including '+extra.toLocaleString('en-AU')+' beyond the island line’s reach. Straight-line distances include vacant lots.')
}
let last=0,t=0,roads,plan,m,drag,pinch;
const undo=[],redo=[],touches=new Map();
const satellite=satelliteLayer(()=>dirty=true,status=>text('credit',status+' · © Planet Labs · Map credits'),false,bounds,bayAerial);
const params=new URLSearchParams(location.search);
const online=params.get('imagery')!=='local';
const line=()=>m[tab],current=()=>line().points[selected];
const snapshot=()=>({plan,tab,selected,t});
const trial=p=>model(window.THREE,p,roads);
const point=(p,i)=>tab==='main'?p.main[i]:i?p[tab][i-1]:p.main.find(a=>tab==='spur'?a.hub:a.russellHub);
const transfer=p=>p.hub&&plan.include?'spur':p.russellHub&&plan.localOn?'russell':null;
function hint(message){
 text('hint',message||(mode==='move'?(tilt?'Tilted view · 30× depth. Drag the lower handles.':'Drag a stop or the map. Select a point to edit its depth.'):
   'Insert '+(mode==='bend'?'a bend':'a street stop')+' after '+(current().name||'the selected bend')+'.'))
}
function tool(id){
 mode=id;for(const k of ['move','stop','bend'])press(k,k===mode);
 canvas.classList.toggle('add',mode!=='move');hint()
}
function choose(k,i){
 tab=k;selected=i;tool('move');panel()
}
function save(){
 try{localStorage.setItem(key,JSON.stringify(plan))}
 catch{text('state','Local storage unavailable. Save JSON to keep this draft.')}
}
function restore(s){
 ({plan,tab,selected,t}=s);m=trial(plan);choose(tab,selected);save()
}
function change(fn,i=selected,k=tab,refit=false){
 try{
   const next=structuredClone(plan);
   fn(next);
   const result=trial(next);
   undo.push(snapshot());if(undo.length>80)undo.shift();redo.length=0;
   m=result;plan=next;t=0;choose(k,i);save();if(refit)fit();
   return true
 }catch(e){panel();hint(e.message);return false}
}
function historyMove(from,to){
 if(from.length){to.push(snapshot());restore(from.pop());fit()}
}
function profile(l){
 const max=Math.max(30,...l.route.anchors.map(a=>a.d));
 const xy=p=>[6+288*p.at/l.route.length,9+60*p.d/max];
 const path=l.route.path.map(p=>xy(p).join(',')).join(' ');
 $('profile').innerHTML='<path d="M6 9H294" stroke="#6094a2" stroke-dasharray="3 4"/><polyline fill="none" stroke="'+colors[tab]+'" stroke-width="2.5" points="'+path+'"/>'+
 l.route.anchors.map((p,i)=>{
   const [x,y]=xy(p);
   return '<circle cx="'+x+'" cy="'+y+'" r="'+(i===selected?5:3)+'" fill="'+(i===selected?'white':colors[tab])+'"/>'
 }).join('');
 text('span','0 – '+max+' m')
}
function panel(){
 const l=line(),p=current(),match=l.stations.get(selected);
 text('stationSelected',match?p.name:'Select a named station on the map or list.');
 $('stationExport').disabled=!match;
 text('totals',km(m.length)+' · '+m.count+' stops · '+m.places.size+' islands');
 $('compare').replaceChildren();
 for(const k of lines){
   const row=el('div',''),v=m[k];
   if(!v)continue;
   const title=k==='main'?(plan.loop?'Loop':'Island line'):k==='russell'?'Russell':'Coochi';
   row.append(el('b',title+(m.active.includes(v)?'':' (off)')),
     el('span',km(v.route.length)+' · '+clock(v.time.journey)+(v.route.loop?' lap':' one way')));
   $('compare').append(row)
 }
 const transferNames=m.active.slice(1).map(v=>v.points[0].name);
 text('state',tab==='main'?(transferNames.length?'Transfers at '+transferNames.join(' and ')+'.':'Island line only.'):
   'Transfer at '+l.points[0].name+' · '+vol(l.cut)+' of cut on this line.');
 $('localOn').checked=plan.localOn;
 $('russell').disabled=!plan.localOn;
 $('access').hidden=tab!=='russell';
 if(tab==='russell')showRussellReach();
 $('undo').disabled=!undo.length;$('redo').disabled=!redo.length;
 $('include').checked=plan.include;$('loop').checked=plan.loop;
 $('spur').disabled=!plan.include;
 tools.key([{colour:colors.main,text:'Island line'},...(plan.localOn?[{colour:colors.russell,text:'Russell local'}]:[]),...(plan.include?[{colour:colors.spur,text:'Coochi shuttle'}]:[]),{kind:'dot',colour:'#ffffff',text:'Station'},...(tab==='russell'?[{kind:'area',colour:'#b98ade',text:'Within 800 m of a station'}]:[])]);
 $('loopLabel').hidden=$('reverse').hidden=tab!=='main';
 for(const k of lines)press(k,k===tab);
 $('legs').style.setProperty('--line',colors[tab]);
 $('legs').replaceChildren();
 l.points.forEach((a,i)=>{
   const b=el('button','');
   b.classList.toggle('bend',!a.name);
   b.setAttribute('aria-pressed',String(i===selected));
   const leg=l.time.legs.find(q=>q.forward&&q.b.index===i&&i);
   b.append(el('span',(a.name||'Bend')+(transfer(a)?' ⇄':'')),el('small',leg?'+'+clock(leg.start+leg.motion.seconds):km(l.route.anchors[i].at)));
   b.onclick=()=>{choose(tab,i);focusPoint()};$('legs').append(b)
 });
 $('name').parentElement.hidden=!p.name;
 $('name').value=p.name;$('depth').value=p.depth;
 $('remove').disabled=!!(p.hub||p.russellHub);
 text('street',match?match.street+' · '+match.island:'Underwater or land bend');
 for(const k of ['kph','dwell','bore','yield'])$(k).value=plan[k];
 profile(l);
 const r=tightestBend(l.route);
 text('curve','Tightest sampled radius '+(Number.isFinite(r)?Math.round(r)+' m':'—')+' · Times in min∶sec from the first stop.');
 text('material',vol(m.cut)+' total cut');
 text('soil',vol(m.recovered)+' potentially recoverable · '+vol(m.cut-m.recovered)+' remaining.');
 text('play',running?'Pause':'Play')
}
function fit(lines=m.active){
 const all=lines.flatMap(l=>l.route.path),xs=all.map(p=>p.x),zs=all.map(p=>p.z+(tilt?p.d*30*Math.tan(.84):0));
 const x=Math.min(...xs),z=Math.min(...zs),dx=Math.max(...xs)-x,dz=Math.max(...zs)-z;
 cx=x+dx/2;cz=z+dz/2;
 const clear=tools.phone||tools.open,topExtra=!clear&&h>560?80:0;
 const vertical=tilt?Math.cos(.84):1;
 scale=Math.max(.005,Math.min(3,Math.max(130,w-(clear?90:250))/dx,Math.max(100,h-(clear?96:190)-topExtra)/(dz*vertical)));
 cz-=topExtra/(2*scale*vertical);
 view()
}
function view(){
 cam=projection(cx,cz,w/2,h/2,scale,0,tilt?.84:0,30);dirty=true
}
function pos(p){return cam.screen(p.x,p.z,p.d)}
function focusPoint(){
 const a=line().route.anchors[selected],[x,y]=pos(a);
 if(x<50||y<65||x>w-70||y>h-85){
   cx=a.x;cz=a.z+(tilt?a.d*30*Math.tan(.84):0);view()
 }
}
function resize(){
 const ratio=Math.min(devicePixelRatio,2);
 w=canvas.clientWidth;h=canvas.clientHeight;
 for(const c of [ctx,bg]){
   c.canvas.width=w*ratio;c.canvas.height=h*ratio;c.setTransform(ratio,0,0,ratio,0,0)
 }
 fit()
}
function backdrop(){
 dirty=false;busy=covered();bg.fillStyle='#0c3038';bg.fillRect(0,0,w,h);bg.save();
 bg.transform(...cam.matrix);satellite(bg,w,h,scale,cam,online);bg.restore();
 bg.fillStyle='#06192862';bg.fillRect(0,0,w,h);
 bg.beginPath();
 for(const s of roads.lines){
   bg.moveTo(...cam.screen(s.x,s.y));bg.lineTo(...cam.screen(s.u,s.v))
 }
 bg.lineWidth=scale>.2?1.4:.8;bg.strokeStyle=scale>.2?'#e3f3f392':'#e3f3f34d';bg.stroke();
 const bar=10**Math.floor(Math.log10(120/scale)),length=[5,2,1].find(m=>bar*scale*m<=120)*bar;
 bg.fillStyle='white';bg.font='600 12px Segoe UI,sans-serif';bg.fillRect(16,barTop(),scale*length,3);
 bg.fillText('N ↑   '+(length>=1000?length/1000+' km':length+' m'),16,barTop()+18)
}
function dot(x,y,r,fill,border,width=2){
 ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();
 ctx.strokeStyle=border;ctx.lineWidth=width;ctx.stroke()
}
function drawRoute(l,color){
 ctx.lineCap='round';ctx.lineJoin='round';
 if(tilt){
   ctx.beginPath();
   for(const p of l.route.path)ctx.lineTo(...cam.screen(p.x,p.z));
   for(const p of l.route.anchors){ctx.moveTo(...cam.screen(p.x,p.z));ctx.lineTo(...pos(p))}
   ctx.strokeStyle='#ffffffaf';ctx.setLineDash([3,5]);ctx.lineWidth=1.5;ctx.stroke();ctx.setLineDash([])
 }
 ctx.beginPath();for(const p of l.route.path)ctx.lineTo(...pos(p));
 for(const [width,c] of [[10,'#051a24'],[6,color],[1.5,'#ffffff88']]){
   ctx.strokeStyle=c;ctx.lineWidth=width;ctx.stroke()
 }
 const [x,y]=pos(l.time.locate(t));
 dot(x,y,6,'#fff','#051822',2)
}
function frame(now){
 if(last&&running)t+=Math.min(0.25,(now-last)/1000)*Number($('rate').value);
 last=now;text('time',clock(t%line().time.cycle)+' cycle');
 if(dirty)backdrop();
 ctx.clearRect(0,0,w,h);
 if(tab==='russell'&&$('reachMap').checked){
   ctx.beginPath();
   for(const s of line().time.stops){
     const [x,y]=cam.screen(s.x,s.z),r=800*scale;
     ctx.moveTo(x+r,y);ctx.ellipse(x,y,r,r*(tilt?Math.cos(.84):1),0,0,2*Math.PI)
   }
   ctx.fillStyle='#d4a0ff30';ctx.fill();ctx.strokeStyle='#dfa6ff99';ctx.lineWidth=1;ctx.stroke()
 }
 const handles=[];
 for(const l of m.active){
   const k=l.id,color=colors[k];
   drawRoute(l,color);
   l.route.anchors.forEach((a,i)=>{
     if(k!=='main'&&!i)return;
     const p=l.points[i],[x,y]=pos(a);
     handles.push({x,y,p,color})
   })
 }
 const used=handles.map(({x,y})=>[x-10,y-10,20,20]);
 used.push([10,barTop()-6,130,30],...busy);
 ctx.font='600 13px Segoe UI,sans-serif';ctx.textBaseline='middle';
 for(const {x,y,p,color} of handles){
   if(x<-12||x>w+12||y<-12||y>h+12)continue;
   if(p===current())dot(x,y,13,'#04233077','white',1.5);
   const shared=transfer(p);
   dot(x,y,shared?10:p.name?8:5,p.name?'white':color,'#071e27',2);
   if(!p.name)continue;
   dot(x,y,shared?6:4,shared?colors[shared]:color,'#15363f',1);
   if(!tools.names&&p!==current())continue;
   const width=Math.min(ctx.measureText(p.name).width+16,w-20,185),height=24;
   let left,top;
   const side=x<w/2?-width-15:15;
   let fits=false;
   for(const [dx,dy] of [[side,-12],[15,-12],[-width-15,-12],[-width/2,-43],[-width/2,18],[side,-43],[side,18]]){
     left=Math.min(w-width-4,Math.max(4,x+dx));top=y+dy;
     if(!used.some(([a,b,c,d])=>left<a+c&&left+width>a&&top<b+d&&top+height>b)){fits=true;break}
   }
   if(!fits&&p!==current()&&!shared)continue;
   used.push([left,top,width,height]);ctx.beginPath();ctx.roundRect(left,top,width,height,6);
   ctx.fillStyle='#031a24ec';ctx.fill();ctx.strokeStyle=color;ctx.lineWidth=1;ctx.stroke();
   ctx.fillStyle='white';ctx.fillText(p.name,left+8,top+12,width-16)
 }
 requestAnimationFrame(frame)
}

function zoom(f,x=w/2,y=h/2){
 const [a,b]=cam.ground(x,y);
 scale=Math.max(.005,Math.min(6,scale*f));view();
 const [u,v]=cam.ground(x,y);
 cx+=a-u;cz+=b-v;view()
}
function place(x,y,d,station,handle={}){
 const pos=lonLat(cam.ground(x,y,d));
 if(!station)return {lon:pos[0],lat:pos[1]};
 const allowed=handle.hub?['Macleay']:handle.russellHub||tab==='russell'?['Russell']:tab==='main'?islands.slice(0,4):['Macleay','Coochiemudlo'];
 const near=roads.snap(pos,allowed);
 if(!near||near.distance>180)throw Error('Choose a street within 180 m on an island served by this line.');
 return {lon:near.lon,lat:near.lat,street:near.street}
}
function insert(x,y){
 const depth=current().depth;
 if(tab!=='main'&&selected===line().points.length-1&&mode==='bend'){hint('Select the previous stop to add a bend before the terminus.');return}
 const i=selected+1;
 change(p=>{
   const {lon,lat,street}=place(x,y,depth,mode==='stop');
   p[tab].splice(i-(tab==='main'?0:1),0,{lon,lat,depth,name:street||''})
 },i)
}
function pointer(e){
 const r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]
}
function spread(){
 const [[x,y],[u,v]]=[...touches.values()];
 return {x:(x+u)/2,y:(y+v)/2,size:Math.hypot(x-u,y-v)||1}
}
function controls(){
 $('stationExport').onclick=()=>{
   const data=smbiStationData(m,current());
   if(data)openStation(data,{model:true,style:'dune'})
 };
 for(const k of ['move','stop','bend'])$(k).onclick=()=>tool(k);
 for(const k of lines)$(k).onclick=()=>{choose(k,0);fit([line()])};
 $('fit').onclick=()=>fit([line()]);$('home').onclick=()=>fit();
 $('tilt').onclick=()=>{tilt=!tilt;press('tilt',tilt);hint();fit()};
 $('plus').onclick=()=>zoom(1.6);$('minus').onclick=()=>zoom(1/1.6);
 $('undo').onclick=()=>historyMove(undo,redo);$('redo').onclick=()=>historyMove(redo,undo);
 $('demo').onclick=()=>change(p=>Object.assign(p,initial(roads)),0,'main',true);
 $('localOn').onchange=()=>change(p=>{
   if(!p.russell.length&&!attachRussell(p,roads))throw Error('Add a Russell station on the island line first.');
   p.localOn=$('localOn').checked
 },0,'main',true);
 $('include').onchange=()=>change(p=>p.include=$('include').checked,0,'main',true);
 $('loop').onchange=()=>change(p=>p.loop=$('loop').checked);
 $('reverse').onclick=()=>change(p=>{if(p.loop)p.main.push(p.main.shift());p.main.reverse()},0);
 $('remove').onclick=()=>change(p=>p[tab].splice(selected-(tab==='main'?0:1),1),Math.max(0,selected-1));
 $('name').onchange=()=>change(p=>{
   const name=$('name').value.trim();if(!name)throw Error('Enter a station name.');
   point(p,selected).name=name
 });
 $('depth').onchange=()=>change(p=>point(p,selected).depth=$('depth').valueAsNumber);
 for(const k of ['kph','dwell','bore','yield'])$(k).onchange=()=>change(p=>{
   if(!$(k).checkValidity()||!$(k).value)throw Error('Choose a value between '+$(k).min+' and '+$(k).max+'.');
   p[k]=$(k).valueAsNumber
 });
 $('play').onclick=()=>{running=!running;text('play',running?'Pause':'Play')};
 $('save').onclick=()=>{
   const a=el('a','');a.download='SMBI-passenger.json';
   a.href=URL.createObjectURL(new Blob([JSON.stringify(plan,null,2)],{type:'application/json'}));
   a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)
 };
 $('open').onclick=()=>$('file').click();
 $('file').onchange=async()=>{
   const f=$('file').files[0];$('file').value='';if(!f)return;
   try{
     if(f.size>250000)throw Error();
     const next=upgrade(JSON.parse(await f.text()),roads);trial(next);
     change(p=>{for(const k of Object.keys(initial(roads)))p[k]=next[k]},0,'main',true)
   }catch{hint('Unable to open. Choose a valid SMBI passenger JSON file.')}
 };
 canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-.0016*e.deltaY),...pointer(e))};
 canvas.onpointerdown=e=>{
   const [x,y]=pointer(e);touches.set(e.pointerId,[x,y]);canvas.setPointerCapture(e.pointerId);
   if(touches.size>=2){if(drag?.handle)m=trial(plan);drag=null;pinch=spread();return}
   let handle=null,dist=18;
   if(mode==='move')for(const k of new Set([tab,...m.active.map(l=>l.id)])){
     m[k].route.anchors.forEach((a,i)=>{
       const [u,v]=pos(a),d=Math.hypot(u-x,v-y);
       if(d<dist){dist=d;handle={k,i}}
     })
   }
   if(handle)choose(handle.k,handle.i);
   drag={x,y,cam,cx,cz,handle}
 };
 canvas.onpointermove=e=>{
   if(!touches.has(e.pointerId))return;
   const [x,y]=pointer(e);touches.set(e.pointerId,[x,y]);
   if(pinch&&touches.size===2){
     const s=spread();zoom(s.size/pinch.size,s.x,s.y);pinch=s;return
   }
   if(!drag||(!drag.moved&&Math.hypot(x-drag.x,y-drag.y)<4))return;
   drag.moved=true;
   if(drag.handle){
     const next=structuredClone(plan),p=point(next,selected);
     try{
       const {lon,lat}=place(x,y,p.depth,p.name,p);Object.assign(p,{lon,lat});
       m=trial(next);drag.next=next;hint()
     }catch(e){m=trial(plan);drag.next=null;hint(e.message)}
   }else{
     const [a,b]=drag.cam.ground(drag.x,drag.y),[u,v]=drag.cam.ground(x,y);
     cx=drag.cx+a-u;cz=drag.cz+b-v;view()
   }
 };
 canvas.onpointerup=canvas.onpointercancel=e=>{
   touches.delete(e.pointerId);pinch=null;
   const item=drag;drag=null;
   if(!item)return;
   if(item.handle)m=trial(plan);
   if(e.type==='pointercancel')return;
   if(item.next)change(p=>Object.assign(p,item.next));
   else if(!item.moved&&mode!=='move')insert(...pointer(e))
 }
}

async function start(){
 const data=await Promise.all(['smbi-roads','coochi-roads'].map(async file=>(await fetch(file+'.json')).json()));
 roads=roadIndex(data.flat());
 plan=initial(roads);
 let warning;
 try{
   const stored=localStorage.getItem(key);
   if(stored){const saved=upgrade(JSON.parse(stored),roads);trial(saved);plan=saved}
 }catch{warning='Saved draft unavailable. Showing the example.'}
 m=trial(plan);controls();panel();hint(warning);resize();
 new ResizeObserver(resize).observe(canvas);
 requestAnimationFrame(frame);
 if(['station','station3d'].includes(params.get('service'))){
   const point=m.main.points.find(p=>p.name);
   const data=point&&smbiStationData(m,point);
   if(data)openStation(data,{model:params.get('service')==='station3d'})
 }
}
start().catch(e=>{console.error(e);hint('Could not load the map. Reload to retry. '+e.message)});
