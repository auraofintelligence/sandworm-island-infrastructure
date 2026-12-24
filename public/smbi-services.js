import {validate,key,measure} from './smbi-network.js';
import {sceneControls} from './scene-controls.js';
import {sceneTools} from './scene-tools.js';
import {options,pack} from './smbi-corridor.js';
import {crewPod} from './smbi-crew.js';
import {maintenance} from './smbi-rail.js';
import {railInspector,inspectionSite,crawlerCamera} from './smbi-inspection.js';
const T=window.THREE,$=id=>document.getElementById(id),canvas=$('scene');
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true});
renderer.setPixelRatio(Math.min(2,devicePixelRatio));
const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,1,150000);
const sun=new T.DirectionalLight(0xffefd7,2.25),fill=new T.DirectionalLight(0xb4e6ff,1.1);
sun.position.set(4,6,4);fill.position.set(-4,1,-1);
const root=new T.Group();scene.add(root,new T.HemisphereLight(0xf2fcff,0x839399,1.75),sun,fill);
const fmt=v=>v.toLocaleString('en-AU',{maximumFractionDigits:3});
const middle=new T.Vector3();let far=1;
let yaw=1.02,tilt=.28,zoom=1,mode='cut',services,selection,layout,shell,cart,L,pipes,playing=false,sign=1,frame;
const inputs=[...document.querySelectorAll('#sizes input[type=number]')];
for(const el of inputs)el.step='any';
const params=new URLSearchParams(location.search),link=params.get('run');
const quick=window.parent!==window&&params.has('quick');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const switchView=$('inspectionView'),issue=$('issue');
// The list beside the picture shows each pipe's colour. Full screen puts that list away,
// so the key takes its place there.
const tools=sceneTools($('stage'),{canvas,about:'Service tunnel',from:$('views'),changed:()=>{pipeKey();draw()}});
tools.naming(false);
function pipeKey(){tools.key(tools.open&&services?services.filter(o=>o.count>0).map(o=>({kind:'dot',colour:o.tint,text:o.name})):[])}
switchView.style.cssText='position:absolute;z-index:4;padding:8px 13px;background:#062d35ef;color:#effefe;border:1px solid #88d7ce;border-radius:20px;cursor:pointer;font:650 13px/1.25 system-ui';
issue.style.cssText='position:absolute;z-index:3;padding:6px 10px;background:#08242cf5;color:#fff2ce;border:1px solid #ffcb70;border-radius:8px;pointer-events:none;white-space:nowrap;font:650 13px/1.3 system-ui';
const lamp=new T.PointLight(0xb9f2ff,0,1800,2);
scene.add(lamp);
let crawler,crawlerTravel=0,inspector,leak,aimLens,outside=false,seconds=0;
const scanInside=()=>mode==='scan'&&!outside;
function display(node,show){
 node.hidden=!show;
 node.style.setProperty('display',show?'block':'none','important')
}
if(quick){
 $('guide').hidden=true;
 $('legend').style.cssText='left:12px;bottom:14px;max-width:68%;transform:none;padding:6px 11px;background:#052b31ee;border-radius:10px';
 $('selection').setAttribute('role','status');
}
if(link&&Number(link)>0&&Number(link)<=1e6){
 $('length').defaultValue=link;
 $('builder').textContent='← Return to network'
}
function table(){
 let family='';
 $('services').replaceChildren();
 for(const o of services){
   if(family!==o.family){
     family=o.family;
     $('services').insertAdjacentHTML('beforeend','<div class="service head"><strong>'+family+'</strong><span>Size</span><span>OD mm</span><span>Qty</span></div>')
   }
   const row=document.createElement('div');row.className='service';row.style.setProperty('--colour',o.tint);
   row.innerHTML='<input type="checkbox"><button type="button"></button><select></select><input type="number" required min="1" max="2000" step="any"><input type="number" required min="0" max="12">';
   const [tick,name,size,od,qty]=row.children;
   name.textContent=o.name;
   for(const [el,what] of [[tick,'Carry'],[size,'Product size'],[od,'Outside diameter mm'],[qty,'Quantity']])el.setAttribute('aria-label',what+' '+o.name);
   for(const [label,value] of o.sizes)size.add(new Option(label,value));
   size.add(new Option('Custom',''));
   od.value=o.od;qty.value=o.count;
   function sync(){
     size.value=o.sizes.some(s=>s[1]===o.od)?String(o.od):'';
     tick.checked=o.count>0;row.classList.toggle('off',!tick.checked);
     row.classList.toggle('selected',o.id===selection)
   }
   row.dataset.id=o.id;
   let last=o.count||(o.name==='Heat supply & return'?2:1);
   tick.onchange=()=>{qty.value=tick.checked?last:0;qty.onchange()};
   name.onclick=()=>{if(!o.count)tick.click();highlight(o.id)};
   size.onchange=()=>{if(!size.value){od.select();return}od.value=size.value;od.onchange()};
   od.onchange=qty.onchange=()=>{
     if(od.validity.valid&&qty.validity.valid){
       o.od=od.valueAsNumber;o.count=qty.valueAsNumber;
       if(o.count)last=o.count;else if(selection===o.id)selection=null;
       sync()
     }
     rebuild()
   };
   sync();$('services').append(row)
 }
}
function highlight(id){
 selection=selection===id?null:id;
 for(const r of document.querySelectorAll('.service[data-id]'))r.classList.toggle('selected',+r.dataset.id===selection);
 draw()
}
function mesh(parent,geo,color,x=0,y=0,z=0){
 const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,side:T.DoubleSide}));
 m.position.set(x,y,z);parent.add(m);return m
}
function geometry(d){
 root.traverse(m=>{m.geometry?.dispose();m.material?.dispose()});root.clear();
 const {radius:R,crew}=layout,cut=mode!=='end'&&!scanInside(),alpha=cut?(crew?Math.PI/2:1.46):0;
 L=crew?Math.max(7600,3.65*R):mode==='end'?R*.55:3.65*R;
 shell=new T.Group();root.add(shell);
 const shape=new T.Shape(),end=2*Math.PI-alpha;
 shape.absarc(0,0,R*1.065,alpha,end,false);shape.absarc(0,0,R,end,alpha,true);shape.closePath();
 mesh(shell,new T.ExtrudeGeometry(shape,{depth:L,curveSegments:64,bevelEnabled:false}),0x425b6a,0,0,-L/2);
 for(let j=0;j<=6;j++){
   const ring=mesh(shell,new T.TorusGeometry(R*(crew?1.01:.993),R*.009,8,96,end-alpha),0x99b4b9,0,0,L*(j/6-.5));
   ring.rotation.z=alpha
 }
 if(cut)for(const a of [alpha,end])mesh(shell,new T.BoxGeometry(R*.027,R*.022,L),0x9af5ec,R*1.03*Math.cos(a),R*1.03*Math.sin(a)).rotation.z=a;
 pipes=layout.list.map(o=>{
   const g=new T.Group();g.position.set(o.x,o.y,0);root.add(g);const r=o.r;
   function cyl(radius,c,x,y,z,len){
     const m=mesh(g,new T.CylinderGeometry(radius,radius,len,32),c,x,y,z);m.rotation.x=Math.PI/2;return m
   }
   const main=cyl(r,o.tint,0,0,0,L);
   for(const side of [-1,1]){
     const tip=side*L/2;
     cyl(.83*r,0x071823,0,0,tip,1);
     if(!o.name.startsWith('Spare')&&['Power & lighting','Communications'].includes(o.family)){
       const count=o.family==='Communications'?6:3;
       for(let k=0;k<count;k++){
         const a=k*2*Math.PI/count,x=Math.cos(a)*r*.44,y=Math.sin(a)*r*.44;
         cyl(r*(count===3?.25:.14),count===3?0xfcb570:o.tint,x,y,tip+side,1)
       }
     }
   }
   for(const z of [-1/3,0,1/3]){
     cyl(r+Math.min(r*.09,d.gap*.4),0x99aeb8,0,0,z*L,Math.min(.6*r,L*.012));
     const dist=r+d.wall/2;
     mesh(g,new T.BoxGeometry(d.wall+1,Math.min(55,r),Math.min(.6*r,L*.012)),0xb5c6cf,dist*Math.cos(o.a),dist*Math.sin(o.a),L*z).rotation.z=o.a
   }
   return {g,o,main}
 });
 // The inner frame leaves the service bodies clear. Tie it to the
 // shell through angular gaps between neighbouring pipes.
 const mount=layout.core/2-Math.min(12,d.gap*.5),tie=Math.min(9,d.gap*.4);
 if(!crew&&d.robot&&tie>0){
   for(let j=-2;j<=2;j++){
     const z=j*L/6;
     const frame=mesh(shell,new T.TorusGeometry(mount,tie,8,96,end-alpha),0x758d96,0,0,z);
     frame.rotation.z=alpha
   }
   for(const [i,p] of pipes.entries()){
     if(i%Math.ceil(pipes.length/6))continue;
     const o=p.o,a=o.a+Math.asin((o.r+d.gap/2)/(R-d.wall-o.r));
     const dist=(R+mount)/2;
     for(let j=-2;j<=2;j++){
       const support=mesh(root,new T.BoxGeometry(R-mount,2*tie,2*tie),0x8ca5ae,dist*Math.cos(a),dist*Math.sin(a),j*L/6);
       support.rotation.z=a;support.userData.supportAngle=a
     }
   }
 }
 const transport=new T.Group();root.add(transport);
 // The camera patrol and pod use the same guide on separate runs.
 cart=crew?crewPod(T,transport,R,L):maintenance(T,transport,L,d.robot,mount);
 inspector=mode==='scan'?railInspector(T,transport,cart):null;
 // In a robot-only cutaway the empty crew carriage has no visible parts.
 // Move the crawler along its guide and keep its lens inside the section.
 crawler=quick&&params.get('quick')==='1'&&!$('crew').checked&&cut&&transport.children.find(m=>m.isGroup&&m!==cart);
 leak=inspector||crawler?inspectionSite(T,pipes,!!crawler):null;
 aimLens=crawler&&leak?crawlerCamera(T,crawler):null;
 const crewDemo=quick&&params.get('view')==='ride';
 display(switchView,!!inspector||crewDemo);
 switchView.textContent=crewDemo?(mode==='end'?'Ride along':'End view'):outside?'360° camera':'Show robot';
 if(crewDemo){switchView.style.top='12px';switchView.style.right='12px'}
 lamp.intensity=leak?380000:0;
 lamp.visible=!!leak;
 scene.fog=scanInside()?new T.FogExp2(0x072631,.00032):null;
 if(crawler){
   const box=new T.Box3().setFromObject(crawler);
   const overhang=Math.max(box.max.z-crawler.position.z,crawler.position.z-box.min.z);
   crawlerTravel=Math.max(0,L-2*(overhang+d.gap))
 }
 if(!layout.fits)mesh(root,new T.TorusGeometry(d.bore*500,10,8,96),0xff5631,0,0,L/2+10)
}
function draw(){
 if(!shell)return;
 const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);
 const ratio=renderer.getPixelRatio();
 if(canvas.width!==Math.floor(w*ratio)||canvas.height!==Math.floor(h*ratio))renderer.setSize(w,h,false);
 camera.aspect=w/h;
 // Cut away the near camera pedestal inside the virtual panorama.
 camera.near=scanInside()?265:1;
 camera.fov=scanInside()?Math.min(100,64*Math.max(1,.92/camera.aspect))*Math.min(1.3,Math.max(.45,zoom)):34;
 camera.updateProjectionMatrix();
 const R=layout.radius;
 let dist=zoom*(mode==='end'?4.1*R:mode==='ride'?5200:3.55*Math.hypot(1.08*R,L/2))*Math.max(mode==='cut'?.8:1,1/camera.aspect);
 const travel=L-(cart.userData.length||0)-160;
 cart.position.z=mode==='end'?travel/2:($('position').value/1000-.5)*travel;
 cart.userData.roll?.(cart.position.z);
 if(crawler)crawler.position.z=($('position').value/1000-.5)*crawlerTravel;
 const progress=$('position').value/1000;
 const eye=inspector?.move(progress,outside);
 const target=new T.Vector3();
 if(mode==='ride'){
   target.set(.32*R,75,cart.position.z);
   dist=zoom*Math.max(4.45*R,(2.55*R+4050)/camera.aspect)
 }
 if(mode==='end'&&layout.crew){
   target.z=L/2;
   dist=zoom*4.18*R*Math.max(1,1/camera.aspect)
 }
 const direction=new T.Vector3(Math.sin(yaw)*Math.cos(tilt),Math.sin(tilt),Math.cos(yaw)*Math.cos(tilt));
 if(crawler&&leak){
   // Approach the leak nose first. Hold enough space for the articulated
   // camera and keep both the drip and inspection vehicle in the shot.
   crawler.position.z=-580+440*progress*progress*(3-2*progress);
   aimLens(leak.point);
   target.set(-165,-161,(-140+crawler.position.z)*.37+135);
   dist=zoom*Math.max(1940,2600/camera.aspect);
   lamp.position.copy(crawler.position).add(new T.Vector3(-95,31,283));
 }else if(inspector){
   target.set(inspector.rig.position.x,-145,eye.z*.60);
   dist=zoom*Math.max(3670,4370/camera.aspect);
   lamp.position.copy(eye);
   switchView.style.top=quick?'12px':'54px';
   switchView.style.right='12px'
 }else if(quick&&mode==='cut'){
   // Fit the cylinder against all four edges of the camera frustum. This
   // keeps the open end in frame when rotating a long bore on a phone.
   const right=new T.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
   const up=new T.Vector3().crossVectors(direction,right);
   const half=Math.tan(camera.fov*Math.PI/360)*.87;
   const fit=(axis,f)=>{
     const n=direction.clone().addScaledVector(axis,1/f);
     return 1.08*R*Math.hypot(n.x,n.y)+L/2*Math.abs(n.z)
   };
   dist=zoom*Math.max(fit(right,half*camera.aspect),fit(right,-half*camera.aspect),fit(up,half),fit(up,-half))
 }
 if(scanInside()){
   const aim=(leak?.point||new T.Vector3(-920,-610,100)).clone().sub(eye);
   const heading=Math.atan2(aim.x,aim.z)+yaw;
   const pitch=T.MathUtils.clamp(Math.atan2(aim.y,Math.hypot(aim.x,aim.z))+tilt,-1.54,1.54);
   camera.position.copy(eye);
   camera.lookAt(eye.clone().add(new T.Vector3(Math.sin(heading)*Math.cos(pitch),Math.sin(pitch),Math.cos(heading)*Math.cos(pitch))))
 }else{
   middle.copy(target);target.add(controls.offset);far=dist;
   camera.position.copy(direction).multiplyScalar(dist).add(target);
   camera.lookAt(target)
 }
 const front=Math.atan2(camera.position.y,camera.position.x);
 shell.rotation.z=front;
 for(const m of root.children)if(m.userData.supportAngle!==undefined)m.visible=mode==='end'||scanInside()||Math.cos(m.userData.supportAngle-front)<Math.cos(1.46);
 const chosen=services.find(o=>o.id===selection&&o.count);
 for(const {g,o,main} of pipes){
   const traced=chosen?.id===o.id;
   g.visible=layout.crew||mode==='end'||scanInside()||traced||Math.cos(o.a-front)<Math.cos(crawler?1.62:1.37);
   main.material.emissive.set(traced?o.tint:0);main.material.emissiveIntensity=.48
 }
 $('selection').textContent=chosen?chosen.name+' · '+chosen.count+' × '+fmt(chosen.od)+' mm OD':
   !layout.fits?'Orange ring · requested bore too small':mode==='ride'?'Enclosed crew pod · tools inside':layout.list.length+' pipes & ducts · '+fmt(2*R/1000)+' m clear Ø';
 $('guide').textContent=mode==='end'?'Select a service to trace it · Scroll to zoom':'Near side cut away · Drag to turn · Scroll or pinch to zoom · Double-click to go closer';
 if(quick){
   $('legend').style.setProperty('display',chosen?'block':'none','important');
   $('selection').textContent=chosen?.name||''
 }
 if(inspector&&!quick){
   $('guide').textContent=outside?'Rail inspection · Drag to orbit':'360° inspection · Drag to look around';
   if(!chosen)$('selection').textContent=leak&&progress===1?'Water spotted where the pipes join':'Camera run · pod parked'
 }
 if(leak){
   leak.update(seconds);
   camera.updateMatrixWorld();
   const anchor=leak.point.clone().project(camera);
   const x=w*(anchor.x+1)/2,y=h*(1-anchor.y)/2;
   const visible=leak.pipe.g.visible&&Math.abs(anchor.z)<1&&x>0&&x<w&&y>0&&y<h;
   display(issue,visible);
   if(visible){
     const label=crawler?'Water leak':progress===1?'Check for a leak':'Checking the pipe';
     if(issue.textContent!==label)issue.textContent=label;
     issue.style.left=canvas.offsetLeft+Math.max(8,Math.min(w-issue.offsetWidth-8,x-issue.offsetWidth/2))+'px';
     issue.style.top=canvas.offsetTop+(y<h-105?y+42:y-58)+'px'
   }
 }else display(issue,false);
 renderer.render(scene,camera)
}
function rebuild(){
 const d=Object.fromEntries(inputs.map(el=>[el.id,el.value?el.valueAsNumber:null]));
 $('feed').max=d.length;
 $('robot').disabled=!$('bot').checked;
 if(!$('bot').checked)d.robot=0;
 if(!$('sizes').checkValidity()){
   $('results').textContent='Check the highlighted inputs. The view keeps the last valid values.';$('fit').hidden=true;return
 }
 const crew=$('crew').checked;
 $('ride').disabled=!crew;$('travel').hidden=$('safety').hidden=!crew;
 $('scan').hidden=!crew;
 if(!crew){stop();if(mode==='ride'||mode==='scan')return view('cut')}
 layout=pack(services,1000*d.bore,d.robot,d.gap,d.wall,crew);
 const need=Math.ceil(layout.required-1e-6)/1000;
 $('results').classList.toggle('warn',!layout.fits);
 $('results').textContent=(layout.fits?'Fits this layout':'Too small · preview enlarged')+' · '+fmt(need)+' m minimum\n'+
   (crew?'With robot only · '+fmt(Math.ceil(pack(services,0,d.robot,d.gap,d.wall).required-1e-6)/1000)+' m minimum':'Clear centre · '+fmt(layout.core)+' mm');
 const fit=Math.max(.3,Math.ceil(need*10)/10);
 $('fit').hidden=fit>8||fit===d.bore;$('fit').textContent='Try '+fmt(fit)+' m clear bore';
 $('fit').onclick=()=>{ $('bore').value=fit;$('cutSize').value=(fit+.3).toFixed(2);rebuild() };
 const mean=(d.feed**2+(d.length-d.feed)**2)/(2*d.length);
 const lines=['Clear volume · '+fmt(Math.PI*d.bore**2/4*d.length)+' m³','Mean conveyor reach · '+fmt(mean)+' m','Farthest point · '+fmt(Math.max(d.feed,d.length-d.feed))+' m','Less travel vs end feed · '+fmt(100*(1-2*mean/d.length))+'%'];
 if(d.cutSize!=null){
   if(d.cutSize<=d.bore)lines.push('Cut must exceed clear diameter to leave lining space.');
   else{
     const gross=Math.PI*d.cutSize**2*d.length/4;
     lines.push('Cut · '+fmt(gross)+' m³');
     if(d.density&&d.water!=null)lines.push('Wet return · '+fmt(gross*d.density*(1+d.water/100))+' t')
   }
 }
 $('haul').textContent=lines.join('\n');
 geometry(d);pipeKey();draw()
}
function view(next){
 const previous=mode;
 mode=next;zoom=1;controls.reset();yaw=next==='end'?0:next==='ride'?.76:1.02;tilt=next==='end'?0:next==='ride'?.13:.24;
 outside=false;
 if(next==='scan'){
   yaw=tilt=0;$('position').value=reduced.matches?1000:0
 }else if(previous==='scan')$('position').value=550;
 if(quick&&next==='cut'&&!$('crew').checked){yaw=1.11;tilt=.09}
 for(const id of ['cut','end','ride','scan'])$(id).setAttribute('aria-pressed',id===next);
 $('scanNote').hidden=next!=='scan';
 $('position').setAttribute('aria-label',next==='scan'?'Inspection robot position':'Crew pod position');
 canvas.tabIndex=next==='scan'?0:-1;
 canvas.setAttribute('aria-label',next==='scan'?'Rail inspection. Drag or use arrow keys to look around. Press Home to centre the joint.':'Service tunnel. Drag to orbit, scroll to zoom or select a pipe to identify it.');
 if(previous==='scan'||next==='scan')stop();
 if(next==='end')stop();
 rebuild()
}
function stop(){
 playing=false;cancelAnimationFrame(frame);
 $('play').textContent=mode==='scan'?($('position').value==='1000'?'Replay':'Play'):quick?'Play':'Run pod'
}
$('play').onclick=()=>{
 if(playing)return stop();
 if(mode==='end')view(quick&&params.get('view')==='ride'?'ride':'cut');
 if(mode==='scan'&&$('position').value==='1000'){
   $('position').value=0;
   if(!outside)yaw=tilt=0
 }
 playing=true;$('play').textContent=quick||mode==='scan'?'Pause':'Pause pod';let prev=performance.now();
 function move(now){
   const delta=Math.min(100,now-prev);prev=now;seconds+=delta/1000;
   const t=+$('position').value+(mode==='scan'?delta/5.5:sign*delta/8);
   if(mode!=='scan'&&(t>=1000||t<=0))sign*=-1;
   $('position').value=t;draw();
   if(mode==='scan'&&$('position').value==='1000')return stop();
   frame=requestAnimationFrame(move)
 }
 frame=requestAnimationFrame(move)
};
reduced.addEventListener('change',()=>{if(reduced.matches&&(quick||inspector))stop()});
$('position').oninput=()=>{stop();if(mode==='end')view('cut');else draw()};
for(const id of ['cut','end','ride'])$(id).onclick=()=>view(id);
$('scan').onclick=()=>{
 view('scan');
 if(!reduced.matches)$('play').click()
};
switchView.onclick=()=>{
 if(!inspector){
   if(mode!=='end')view('end');
   else {view('ride');if(!reduced.matches)$('play').click()}
   return
 }
 outside=!outside;
 yaw=outside?1.08:0;tilt=outside ? .13 : 0;zoom=1;
 rebuild()
};
canvas.onkeydown=e=>{
 if(!inspector||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(e.key))return;
 e.preventDefault();
 if(e.key==='Home'){yaw=outside?1.08:0;tilt=outside ? .13 : 0;zoom=1;controls.reset()}
 else{
   yaw+=(e.key==='ArrowLeft'?1:e.key==='ArrowRight'?-1:0)*.14;
   tilt+=(e.key==='ArrowUp'?1:e.key==='ArrowDown'?-1:0)*.14
 }
 draw()
};
for(const el of [...inputs,$('bot'),$('crew')])el.oninput=rebuild;
$('sizes').onsubmit=e=>e.preventDefault();
$('mid').onclick=()=>{$('feed').value=$('length').valueAsNumber/2;rebuild()};
function load(){
 selection=null;services=options($('scenario').value);
 const gas=$('scenario').value==='gas';
 $('crew').disabled=gas;
 if(gas)$('crew').checked=false;
 table();rebuild()
}
$('scenario').onchange=load;
$('reset').onclick=()=>{stop();$('sizes').reset();$('scenario').value='all';load();view('cut')};
for(const id of ['choose','none'])$(id).onclick=()=>{
 for(const o of services)o.count=id==='none'?0:o.count||(o.name==='Heat supply & return'?2:1);
 selection=null;table();rebuild()
};
let start,previous;
canvas.onpointerdown=e=>{
 if(!e.isPrimary)return;
 canvas.setPointerCapture(e.pointerId);start=previous=[e.clientX,e.clientY]
};
canvas.onpointermove=e=>{
 if(!previous||!canvas.hasPointerCapture(e.pointerId)||!scanInside())return;
 yaw+=(e.clientX-previous[0])*.009;tilt=Math.max(-1.5,Math.min(2.4,tilt+(e.clientY-previous[1])*.009));
 previous=[e.clientX,e.clientY];draw()
};
canvas.onpointercancel=()=>{start=previous=null};
canvas.onpointerup=e=>{
 if(!e.isPrimary)return;
 previous=null;
 if(!start||Math.hypot(e.clientX-start[0],e.clientY-start[1])>5)return;
 const rect=canvas.getBoundingClientRect(),ray=new T.Raycaster();
 ray.setFromCamera({x:2*(e.clientX-rect.x)/rect.width-1,y:1-2*(e.clientY-rect.y)/rect.height},camera);
 const hit=ray.intersectObjects(pipes.filter(p=>p.g.visible).map(p=>p.g))[0];
 highlight(pipes.find(p=>p.g===hit?.object.parent)?.o.id)
};
const controls=sceneControls(T,canvas,{camera,base:middle,root:()=>scene,active:()=>!scanInside(),keys:false,
 scale:k=>{const next=Math.max(.02,Math.min(3,zoom*k)),done=next/zoom;zoom=next;return done},
 turn:(dx,dy)=>{if(mode==='end')return;yaw-=dx*.009;tilt=Math.max(-1.5,Math.min(1.5,tilt+dy*.009));draw()},
 unit:()=>2*far*Math.tan(camera.fov*Math.PI/360)/Math.max(1,canvas.clientHeight),changed:()=>draw(),home:()=>{zoom=1;controls.reset();draw()}});
// Inside the panorama the wheel changes the lens instead.
canvas.addEventListener('wheel',e=>{if(!scanInside())return;zoom=Math.max(.26,Math.min(3,zoom*Math.exp(e.deltaY*.001)));draw()},{passive:true});
const edgeId=new URLSearchParams(location.hash.slice(1)).get('edge');
function span(){
 const net=validate(JSON.parse(localStorage.getItem(key))),e=net.edges.find(e=>e.id===edgeId);
 if(!e)throw Error();
 return {net,e}
}
new ResizeObserver(()=>draw()).observe(canvas);
let saved;
if(params.has('robot')){
 $('crew').checked=false;$('bore').value=1.5;$('cutSize').value=1.8
}
if(edgeId){
 try{
   const {net,e}=span(),{length}=measure(net,e);
   saved=e.section;
   $('builder').href='smbi-builder.html#edge='+edgeId;
   $('length').defaultValue=Math.max(1,+length.toFixed(3));
   $('applySpan').hidden=false;
   $('spanInfo').textContent=fmt(length)+' m of tunnel · '+(saved?'editing saved section':'trial section');
   if(saved){
     $('scenario').value=saved.scenario;$('crew').checked=saved.crew;
     $('bot').checked=!!saved.robot;$('robot').value=saved.robot||400;
     for(const id of ['gap','wall','bore'])$(id).value=saved[id];
     $('cutSize').value=saved.cut
   }
 }catch{$('spanInfo').textContent='Span unavailable in this browser. Standalone view.'}
}
load();
if(saved){
 services.forEach((o,i)=>{o.od=saved.items[i][1];o.count=saved.items[i][2]});table()
}
view(['ride','end','scan'].includes(params.get('view'))&&($('crew').checked||params.get('view')==='end')?params.get('view'):'cut');
if(quick||inspector){
 stop();
 if(mode==='end'){
   canvas.style.cursor='pointer';canvas.style.touchAction='pan-y';
   canvas.setAttribute('aria-label','Service tunnel cross-section. Select a pipe to identify it.')
 }else if(!reduced.matches)$('play').click()
}
$('applySpan').onclick=()=>{
 if(!$('sizes').reportValidity())return;
 rebuild();
 if(!layout.fits||!($('cutSize').valueAsNumber>$('bore').valueAsNumber)){
   $('spanInfo').textContent='Resolve the bore fit and check the cut exceeds the clear diameter.';return
 }
 try{
   const {net,e}=span();
   if(JSON.stringify(saved)!==JSON.stringify(e.section))throw Error();
   e.section={scenario:$('scenario').value,crew:$('crew').checked,robot:$('bot').checked?+$('robot').value:0,
     bore:+$('bore').value,gap:+$('gap').value,wall:+$('wall').value,cut:+$('cutSize').value,
     items:services.map(o=>[o.id,o.od,o.count])};
   localStorage.setItem(key,JSON.stringify(validate(net)));
   location.href=$('builder').href
 }catch{$('spanInfo').textContent='Could not save. Check storage or reopen the span from the builder.'}
};
