import {validate,key,measure} from './smbi-network.js';
import {options,pack,access} from './smbi-corridor.js';
import {maintenance} from './smbi-rail.js';
const T=window.THREE,$=id=>document.getElementById(id),canvas=$('scene');
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true});
renderer.setPixelRatio(Math.min(2,devicePixelRatio));
const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,1,150000);
const sun=new T.DirectionalLight(0xffefd7,2.25),fill=new T.DirectionalLight(0xb4e6ff,1.1);
sun.position.set(4,6,4);fill.position.set(-4,1,-1);
const root=new T.Group();scene.add(root,new T.HemisphereLight(0xf2fcff,0x839399,1.75),sun,fill);
const fmt=v=>v.toLocaleString('en-AU',{maximumFractionDigits:3});
let yaw=1.02,tilt=.28,zoom=1,mode='cut',services,selection,layout,shell,cart,L,pipes,playing=false,sign=1,frame;
const inputs=[...document.querySelectorAll('#sizes input[type=number]')];
for(const el of inputs)el.step='any';
const params=new URLSearchParams(location.search),link=params.get('run');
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
function geometry(d,lanes){
 root.traverse(m=>{m.geometry?.dispose();m.material?.dispose()});root.clear();
 const R=layout.radius,cut=mode!=='end',alpha=cut?1.46:0;
 L=mode==='end'?R*.55:Math.max($('crew').checked?6700:0,3.65*R);
 shell=new T.Group();root.add(shell);
 const shape=new T.Shape(),end=2*Math.PI-alpha;
 shape.absarc(0,0,R*1.065,alpha,end,false);shape.absarc(0,0,R,end,alpha,true);shape.closePath();
 mesh(shell,new T.ExtrudeGeometry(shape,{depth:L,curveSegments:64,bevelEnabled:false}),0x425b6a,0,0,-L/2);
 for(let j=0;j<=6;j++){
   const ring=mesh(shell,new T.TorusGeometry(R*.993,R*.009,8,96,end-alpha),0x99b4b9,0,0,L*(j/6-.5));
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
 if((d.robot||$('crew').checked)&&tie>0){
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
 cart=maintenance(T,root,L,$('crew').checked,d.robot,lanes.robotX,mount,layout.core,d.gap);
 if(!layout.fits)mesh(root,new T.TorusGeometry(d.bore*500,10,8,96),0xff5631,0,0,L/2+10)
}
function draw(){
 if(!shell)return;
 const small=innerWidth<=880,w=small?innerWidth:innerWidth-402,h=Math.max(100,small?innerHeight*.54-111:innerHeight-155);
 if(canvas.clientWidth!==w||Math.abs(canvas.clientHeight-h)>1)renderer.setSize(w,h);
 canvas.style.left=small?'0':'402px';canvas.style.top=small?'65px':'85px';
 camera.aspect=w/h;camera.updateProjectionMatrix();
 const R=layout.radius,dist=zoom*(mode==='end'?4.1*R:mode==='ride'?5200:3.55*Math.hypot(1.08*R,L/2))*Math.max(mode==='cut'?.8:1,1/camera.aspect);
 cart.position.z=mode==='end'?0:($('position').value/1000-.5)*(L-2680);
 const target=mode==='ride'?cart.position:new T.Vector3();
 camera.position.set(Math.sin(yaw)*Math.cos(tilt),Math.sin(tilt),Math.cos(yaw)*Math.cos(tilt)).multiplyScalar(dist).add(target);
 camera.lookAt(target);
 const front=Math.atan2(camera.position.y,camera.position.x);
 shell.rotation.z=front;
 for(const m of root.children)if(m.userData.supportAngle!==undefined)m.visible=mode==='end'||Math.cos(m.userData.supportAngle-front)<Math.cos(1.46);
 const chosen=services.find(o=>o.id===selection&&o.count);
 for(const {g,o,main} of pipes){
   const traced=chosen?.id===o.id;
   g.visible=mode==='end'||traced||Math.cos(o.a-front)<Math.cos(1.37);
   main.material.emissive.set(traced?o.tint:0);main.material.emissiveIntensity=.48
 }
 $('selection').textContent=chosen?chosen.name+' · '+chosen.count+' × '+fmt(chosen.od)+' mm OD':
   !layout.fits?'Orange ring · requested bore too small':mode==='ride'?'Two seats · tool chest · side rail':layout.list.length+' pipes & ducts · '+fmt(2*R/1000)+' m clear Ø';
 $('guide').textContent=mode==='end'?'Select a service to trace it · Scroll to zoom':'Near side cut away · Drag to orbit · Scroll to zoom';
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
 const crew=$('crew').checked,lanes=access(crew,d.robot,d.gap);
 $('ride').disabled=!crew;$('travel').hidden=$('safety').hidden=!crew;
 if(!crew){stop();if(mode==='ride')return view('cut')}
 layout=pack(services,1000*d.bore,lanes.diameter,d.gap,d.wall);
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
 geometry(d,lanes);draw()
}
function view(next){
 mode=next;zoom=1;yaw=next==='end'?0:next==='ride'?1.18:1.02;tilt=next==='end'?0:.24;
 for(const id of ['cut','end','ride'])$(id).setAttribute('aria-pressed',id===next);
 if(next==='end')stop();
 rebuild()
}
function stop(){playing=false;cancelAnimationFrame(frame);$('play').textContent='Run trolley'}
$('play').onclick=()=>{
 if(playing)return stop();
 if(mode==='end')view('cut');
 playing=true;$('play').textContent='Pause trolley';let prev=performance.now();
 function move(now){
   let t=+$('position').value+sign*Math.min(100,now-prev)/8;prev=now;
   if(t>=1000||t<=0)sign*=-1;
   $('position').value=t;draw();frame=requestAnimationFrame(move)
 }
 frame=requestAnimationFrame(move)
};
$('position').oninput=()=>{stop();if(mode==='end')view('cut');else draw()};
for(const id of ['cut','end','ride'])$(id).onclick=()=>view(id);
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
let start;
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);start=[e.clientX,e.clientY]};
canvas.onpointermove=e=>{
 if(!canvas.hasPointerCapture(e.pointerId)||mode==='end')return;
 yaw-=e.movementX*.009;tilt=Math.max(-1.5,Math.min(1.5,tilt+e.movementY*.009));draw()
};
canvas.onpointerup=e=>{
 if(!start||Math.hypot(e.clientX-start[0],e.clientY-start[1])>5)return;
 const rect=canvas.getBoundingClientRect(),ray=new T.Raycaster();
 ray.setFromCamera({x:2*(e.clientX-rect.x)/rect.width-1,y:1-2*(e.clientY-rect.y)/rect.height},camera);
 const hit=ray.intersectObjects(pipes.filter(p=>p.g.visible).map(p=>p.g))[0];
 highlight(pipes.find(p=>p.g===hit?.object.parent)?.o.id)
};
canvas.onwheel=e=>{zoom=Math.max(.26,Math.min(3,zoom*Math.exp(e.deltaY*.001)));draw()};
const edgeId=new URLSearchParams(location.hash.slice(1)).get('edge');
function span(){
 const net=validate(JSON.parse(localStorage.getItem(key))),e=net.edges.find(e=>e.id===edgeId);
 if(!e)throw Error();
 return {net,e}
}
window.onresize=draw;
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
view(['ride','end'].includes(params.get('view'))&&($('crew').checked||params.get('view')==='end')?params.get('view'):'cut');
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
