import {ringOffset} from './section-cycle.js';
import {bridgeExtra} from './cutterhead-train.js';

// Station, elevation, minimum frame width and default yaw in degrees.
// Each view follows its assembly as the replay advances.
export const areas={
 train:['Whole train',6.14,0,16,17,'Inspect the full train, then choose a mechanism or double-click a part to centre the view.'],
 shield:['Cutter drive',1.26,0,4.6,24,'The shield encloses the drive. Open the cover or move a section plane through the drum.'],
 sensors:['Pressure sensors',.56,0,3.25,16,'Cyan caps mark proposed pressure pickups on the fixed bulkhead. Locations are illustrative. No live pressure data.'],
 thrust:['Thrust cylinders',2.18,0,4.5,-32,'Gold sleeves clear the segment bay. Silver pistons follow the lining face, with extra travel on bends. The displayed strokes are model assumptions.'],
 lining:['Ring erector',ringOffset+.24,-.035,3.9,-30,'Follow the slides from their mounting on the slew bearing to the pickup shoe. Use the time slider to check the swing.'],
 joint:['Ring joint',ringOffset-.17,-.73,1.98,5,'Inspect the lower joint as the shoes press the segment back onto the pins. The joint diagram shows the recessed bolt.'],
 hoist:['Transfer hoist',ringOffset+1.25,-.05,3.35,12,'The overhead trolley lowers a panel onto the saddle, then clears the pickup path.'],
 ev:['Segment EV',null,-.23,3.94,21,'The carrier runs on rubber tyres on the concrete deck. The model tilts the tops of the tyres 4° inwards. The outer rails carry the gantries.'],
 hydraulics:['Hydraulics',7.65+bridgeExtra,.16,4.76,16,'The first gantry carries accumulators. The next holds the pumps and reservoir. Supply routes to the rams are still conceptual.'],
 power:['Power supply',11.23+bridgeExtra,.21,3.18,-18,'The rear gantry carries the electrical cabinets and service reel. Cable runs and loads have yet to be specified.'],
 belt:['Belt transfer',11.63+bridgeExtra,.11,6.75,17,'The short belt discharges to the suspended tunnel belt. Turn the view below the rollers to inspect the return run.'],
 freeze:['Ground freezing',-.16,0,4.96,23,'Study only. The cyan outline marks wet ground to investigate ahead of the cutter. A separate refrigeration plant and freeze pipes would need a site study of groundwater flow, salinity and freeze time.']
};
const tags={
 shield:[['Cutterhead',.04,.45,.87],['Drive',.78,-.26,.55,1]],
 sensors:[['Pressure pickup',.318,.46,.797],['Fixed bulkhead',.39,-.46,.797,1]],
 hydraulics:[['Accumulators',6.888+bridgeExtra,.17,.421],['Pump',8.09+bridgeExtra,.144,.292,1],['Reservoir',9.11+bridgeExtra,.30,.17]],
 power:[['Switchgear',10.803+bridgeExtra,.23,.494],['Service reel',11.827+bridgeExtra,.21,.40,1]],
 thrust:[['Cylinder barrel',1.66,.60,.61],['Thrust sleeve',2.18,.23,.84,1],['Thrust shoes',ringOffset-.25,-.88,.23,1]],
 hoist:[['Trolley rail',ringOffset+1.62,.42,.31],['Saddle',ringOffset+.59,-.56,.29,1]],
 joint:[['Last ring',ringOffset+.44,-.94,.25,1],['Thrust leg',ringOffset-.86,-.83,.22]],
 freeze:[['Cutter face',.04,.45,.75],['Study zone',-.97,-.56,.69,1]]
};
const layers={lining:'Tunnel lining',panels:'Fitted panels',rails:'EV road & gantry rails',drive:'Shield & drive',hoist:'Hoist & saddle',rotor:'Erector',thrust:'Thrust legs',ev:'Carrier',belts:'Conveyors',gantries:'Gantries',cradles:'Cradles'};
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
export const directions={side:[0,0,-1],far:[0,0,1],top:[0,-1,0],bottom:[0,1,0],front:[-1,0,0],rear:[1,0,0]};

// Keep review links local. Only camera controls and visibility are encoded.
// Reading a viewpoint never edits the scene or the operating sequence.
export function viewParams(view){
 return [view.yaw,view.pitch,view.zoom,...view.pan.toArray(),view.depth].map(v=>
   Number(v.toFixed(5))).concat([view.plane,[...view.hidden].join('.')]).join(',')
}
export function readView(raw,view){
 const parts=(raw||'').split(',');
 const [yaw,pitch,zoom,x,y,z,depth]=parts.slice(0,7).map(Number);
 if(parts.length!==9||![yaw,pitch,zoom,x,y,z,depth].every(Number.isFinite))return;
 if(Math.abs(yaw)>360||Math.abs(pitch)>89||zoom<.4||zoom>16||Math.abs(depth)>100||Math.hypot(x,y,z)>150)return;
 const plane=parts[7];
 if(plane&&!Object.hasOwn(directions,plane))return;
 view.pan.set(x,y,z);
 Object.assign(view,{yaw,pitch,zoom,plane,depth,hidden:new Set(parts[8].split('.').filter(key=>Object.hasOwn(layers,key)))})
}

export function inspectionView(T,camera,centre,baseWidth,view,aspect){
 const {yaw,pitch,pan,zoom,plane,depth}=view;
 const a=yaw*Math.PI/180,b=pitch*Math.PI/180;
 const direction=new T.Vector3(Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b));
 const target=centre.clone().add(pan);
 camera.position.copy(target).addScaledVector(direction,48);
 const width=baseWidth/zoom,height=width/aspect;
 camera.left=-width/2;camera.right=width/2;camera.top=height/2;camera.bottom=-height/2;
 camera.lookAt(target);camera.updateProjectionMatrix();camera.updateMatrixWorld();
 const planes=[];
 if(plane){
   const normal=new T.Vector3(...directions[plane]);
   const reach=normal.x?Math.max(1.22,baseWidth*.55):1.35;
   const point=centre.clone().addScaledVector(normal,depth*reach/100);
   planes.push(new T.Plane().setFromNormalAndCoplanarPoint(normal,point))
 }
 return {target,width,planes}
}

export function createInspector(T,canvas,scene,{pause,invalidate,current,save}){
 const $=id=>document.getElementById(id);
 const view={yaw:17,pitch:4,pan:new T.Vector3(),zoom:1,plane:'',depth:0,hidden:new Set()};
 const pointers=new Map();
 let active=false,panning=false,previous=null;
 for(const [key,[label]] of Object.entries(areas))$('area').add(new Option(label,key));
 for(const [key,name] of Object.entries(layers)){
   const b=document.createElement('button');
   b.textContent=name;b.setAttribute('aria-pressed','true');b.dataset.layer=key;
   b.onclick=()=>{
     if(view.hidden.has(key))view.hidden.delete(key);else view.hidden.add(key);
     b.setAttribute('aria-pressed',String(!view.hidden.has(key)));invalidate()
   };
   $('layerlist').append(b)
 }
 const pressed=(id,value)=>$(id).setAttribute('aria-pressed',String(value));
 function layersOpen(open){
   $('layerlist').hidden=!open;$('layers').setAttribute('aria-expanded',String(open))
 }
 function change(){
   $('scale').textContent=Number(view.zoom.toFixed(1))+'×';
   $('in').disabled=view.zoom>=16;$('out').disabled=view.zoom<=.4;
   invalidate()
 }
 function focus(area,initial=false,restoring=false){
   const [name,,,,yaw,copy]=areas[area];
   view.area=area;view.tags=tags[area];$('area').value=area;
   view.pan.set(0,0,0);view.zoom=1;view.pitch=4;view.yaw=initial?current().yaw:yaw;
   view.plane=$('plane').value='';view.depth=0;$('depth').value=0;$('depth').disabled=true;
   $('systemTitle').textContent=name;$('systemCopy').textContent=copy;
   $('studySource').hidden=area!=='freeze';
   view.hidden.clear();
   for(const b of $('layerlist').children)b.setAttribute('aria-pressed','true');
   panning=false;pressed('pan',false);
   if(area==='freeze')pause();
   change();if(!restoring)save(area)
 }
 function toggle(on,area,restore){
   pause();active=on;pointers.clear();previous=null;
   document.body.classList.toggle('inspecting',on);
   $('inspect').textContent=on?'Exit 3D':'Inspect 3D';$('inspect').setAttribute('aria-expanded',String(on));
   $('inspector').hidden=$('inspectHint').hidden=$('systemNote').hidden=!on;
   layersOpen(false);
   if(on){
     focus(area||current().area,!area,!!restore);
     if(restore){
       readView(restore,view);
       $('plane').value=view.plane;
       $('depth').value=view.depth;$('depth').disabled=!view.plane;
       for(const b of $('layerlist').children)b.setAttribute('aria-pressed',String(!view.hidden.has(b.dataset.layer)));
       change()
     }
   }
   else{save(null);invalidate()}
 }
 $('inspect').onclick=()=>toggle(!active);
 $('area').onchange=()=>focus($('area').value);
 let feedback;
 $('copyView').onclick=async()=>{
   pause();
   const link=save(view.area,viewParams(view));
   const button=$('copyView');
   try{
     await navigator.clipboard.writeText(link);
     button.textContent='Copied'
   }catch{button.textContent='Copy URL above'}
   clearTimeout(feedback);
   feedback=setTimeout(()=>button.textContent='Copy view',2300)
 };
 $('fit').onclick=()=>focus(view.area);
 $('endOn').onclick=()=>{
   // The full tail and back-up train would block an axial line of sight.
   // Start the cut just behind the selected bay. Keep user cuts adjustable.
   view.yaw=-90;view.pitch=0;view.pan.set(0,0,0);
   if(!view.plane){
     const margin={lining:0,joint:-18,ev:-39,hoist:-36,shield:-22,sensors:-6,thrust:-23,train:50,freeze:4};
     view.plane=$('plane').value='rear';
     view.depth=margin[view.area]??-28;
     $('depth').disabled=false;$('depth').value=view.depth
   }
   change()
 };
 $('layers').onclick=()=>layersOpen($('layerlist').hidden);
 $('plane').onchange=()=>{
   view.plane=$('plane').value;
   $('depth').disabled=!view.plane;
   view.depth=0;$('depth').value=0;invalidate()
 };
 $('depth').oninput=()=>{view.depth=+$('depth').value;invalidate()};
 $('pan').onclick=()=>{panning=!panning;pressed('pan',panning)};
 function pan(dx,dy){
   const {camera,width}=scene.frame();
   const rate=width/canvas.clientWidth;
   const offset=new T.Vector3(-dx*rate,dy*rate,0).applyQuaternion(camera.quaternion);
   view.pan.add(offset);change()
 }
 function zoom(factor,x=0,y=0){
   const next=clamp(view.zoom*factor,.4,16);
   const delta=1-view.zoom/next;
   view.zoom=next;pan(-x*delta,-y*delta)
 }
 $('in').onclick=()=>zoom(1.3);$('out').onclick=()=>zoom(1/1.3);
 canvas.addEventListener('wheel',e=>{
   if(!active)return;
   e.preventDefault();
   zoom(Math.exp(-clamp(e.deltaY*(e.deltaMode?16:1),-150,150)*.0025),e.offsetX-canvas.clientWidth/2,e.offsetY-canvas.clientHeight/2)
 },{passive:false});
 function gesture(){
   const [a,b]=pointers.values();
   if(!a)return null;
   return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,span:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}:a
 }
 const point=e=>({x:e.clientX,y:e.clientY});
 canvas.addEventListener('pointerdown',e=>{
   if(!active)return;
   canvas.setPointerCapture(e.pointerId);
   pointers.set(e.pointerId,point(e));previous=gesture()
 });
 canvas.addEventListener('pointermove',e=>{
   if(!active||!pointers.has(e.pointerId))return;
   pointers.set(e.pointerId,point(e));
   const now=gesture(),dx=now.x-previous.x,dy=now.y-previous.y;
   if(now.span){
     const box=canvas.getBoundingClientRect();
     pan(dx,dy);zoom(now.span/previous.span,now.x-box.left-box.width/2,now.y-box.top-box.height/2)
   }else if(panning||e.shiftKey||e.buttons===2)pan(dx,dy);
   else{
     view.yaw=(view.yaw-dx*.35)%360;
     view.pitch=clamp(view.pitch+dy*.35,-89,89);change()
   }
   previous=now
 });
 for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>{
   const was=pointers.delete(e.pointerId);previous=gesture();
   // Double-tap flies in, the same as a double-click.
   if(!was||event!=='pointerup'||e.pointerType==='mouse'||pointers.size)return;
   const now=performance.now(),box=canvas.getBoundingClientRect();
   if(tapped&&now-tapped[2]<330&&Math.hypot(e.clientX-tapped[0],e.clientY-tapped[1])<28){tapped=null;closer(e.clientX-box.left,e.clientY-box.top)}
   else tapped=[e.clientX,e.clientY,now]
 });
 canvas.oncontextmenu=e=>{if(active)e.preventDefault()};
 let tapped=null;
 function closer(x,y){
   const {target}=scene.frame(),hit=scene.pick(2*x/canvas.clientWidth-1,1-2*y/canvas.clientHeight);
   if(hit){view.pan.add(hit.sub(target));zoom(2)}
 }
 canvas.ondblclick=e=>{if(active&&e.pointerType!=='touch')closer(e.offsetX,e.offsetY)};
 canvas.addEventListener('keydown',e=>{
   if(!active)return;
   if(['+','='].includes(e.key))zoom(1.3);
   else if(e.key==='-')zoom(1/1.3);
   else if(e.key==='Escape')toggle(false);
   else if(e.key==='Home')focus(view.area);
   else if(e.key==='ArrowUp'||e.key==='ArrowDown'){
     view.pitch=clamp(view.pitch+(e.key==='ArrowUp'?5:-5),-89,89);change()
   }else if(e.shiftKey&&['ArrowLeft','ArrowRight'].includes(e.key)){
     view.yaw+=e.key==='ArrowRight'?5:-5;change()
   }else return;
   e.preventDefault();e.stopImmediatePropagation()
 },true);
 if(matchMedia('(pointer: coarse)').matches)$('inspectHint').textContent='Drag to turn · Pinch to zoom · Two fingers to slide · Double-tap to go closer';
 return {get active(){return active},get view(){return active?view:null},toggle,focus}
}
