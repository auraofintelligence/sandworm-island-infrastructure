// Each cut is a comparison using the measured two-track section. Seats,
// mobility aids and baggage stay at their physical size across all trials.
import {section} from './brisbane-links.js';
import {sceneControls} from './scene-controls.js';
import {sceneTools} from './scene-tools.js';
import {buildPodTunnel,movePod,releasePods,lookInside,podParts} from './brisbane-3d.js';

const carrier=(id,label,description)=>({id,label,cut:4.5,width:1.45,height:1.9,carrier:true,description});
export const layouts=[
 {id:'solo',label:'Solo',cut:3,description:'One seat. A suitcase goes on the bottom shelf and the shopping sits above it.'},
 {id:'work',label:'Work',cut:3,description:'A toolbox down low, a drill and hard hat in the middle, and a daypack on top.'},
 {id:'family',label:'Family',cut:4.5,width:1.45,height:1.9,description:'Four seats face each other. Two backpacks fit above the shopping and a case.'},
 {id:'easy',label:'Easy entry',cut:3.3,width:.9,height:1.5,description:'A higher seat and two handholds help with standing. A folded walker has its own space behind the seat.'},
 {id:'wheelchair',label:'Wheelchair',cut:4.5,width:1.45,height:1.9,description:'A wheelchair bay with a side rail and four floor straps leaves the rear shelves clear for bags.'},
 carrier('camp','Camping','Two seats, four packs and space underneath for a rolled tent and sleeping mats. Test loading and escape with the gear secured.'),
 carrier('goods','Goods','Nine strapped crates on three levels. Check weight, balance and loading time before assigning a delivery slot.'),
 carrier('chilled','Chilled','A dedicated refrigerated cabinet for chilled deliveries. Record temperature from loading to handover and test power loss.'),
 carrier('frozen','Frozen','Two insulated freezer compartments. Test the warmest parcel through delays and door openings before carrying food.'),
 carrier('waste','Waste','A separate vehicle with sealed bins and a spill tray. Plan a dedicated loading bay, cleaning and leak checks. No food or passengers.')
];

// A separate display of the same parts lets us cut away the near wall and
// roof without changing the enclosed car, the guides or the animated ride.
function displayParts(T,car,nose){
 const cut=car.interior.clone(),rack=cut.getObjectByName('Rear shelves').clone();
 const lamp=cut.getObjectByName('Ceiling light');
 if(lamp)cut.remove(lamp.parent);
 const {box}=podParts(T);
 const floor=cut.getObjectByName('Cabin floor'),x=car.door-.02;
 const deck=floor.position.y+.017,H=1.44;
 const jamb=cut.getObjectByName('Door jamb');
 jamb.position.y=deck+H/2;jamb.scale.y=H;
 const trim=new T.MeshStandardMaterial({color:0x518a92});
 const light=new T.MeshBasicMaterial({color:0xcafff5});
 const glass=new T.MeshStandardMaterial({color:0x497988,transparent:true,opacity:.36,side:T.DoubleSide});
 box(cut,glass,x,deck+H/2,0,.014,H,nose*2);
 for(const z of [nose-.027,-nose+.027])box(cut,trim,x,deck+H/2,z,.05,H,.054);
 box(cut,trim,x,deck+H,0,.049,.062,nose*2);
 box(cut,light,x+.026,deck+H-.012,0,.004,.012,nose*1.94);
 // Show where the shell has been sliced, with two curved end ribs
 // following the inside radius and a slim illuminated threshold.
 const gold=new T.MeshStandardMaterial({color:0xffac31,metalness:.24});
 const {part,band}=podParts(T);
 const bottom=Math.asin(deck/car.inner),top=Math.asin((deck+H)/car.inner);
 const reach=Math.sqrt(car.inner**2-(deck+H)**2);
 for(const z of [-nose,nose-.045]){
   part(cut,band(car.inner,car.inner+.047,bottom,top,.045),trim,0,0,z);
   part(cut,band(car.inner+.047,car.inner+.05,bottom,top,.021),gold,0,0,z+.012);
   box(cut,trim,(x+reach)/2,deck+H,z+.023,reach-x,.043,.045);
 }
 const edge=floor.position.x+floor.scale.x/2;
 box(cut,trim,floor.position.x,deck-.062,0,floor.scale.x,.064,nose*2);
 box(cut,gold,edge+.003,deck-.037,0,.01,.032,nose*2);
 return {cut,rack};
}

// Frame the complete object from its eight bounding corners. Account for
// the depth of the nearest corner when turning on a narrow phone.
function frame(T,camera,bounds,yaw,pitch,{base,closer,offset}){
 const centre=bounds.getCenter(new T.Vector3()),half=bounds.getSize(new T.Vector3()).multiplyScalar(.5);
 const across=new T.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
 const toward=new T.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
 const up=toward.clone().cross(across);
 const slope=Math.tan(camera.fov*Math.PI/360)*.966;
 let distance=0;
 for(const x of [-half.x,half.x])for(const y of [-half.y,half.y])for(const z of [-half.z,half.z]){
   const v=new T.Vector3(x,y,z);
   distance=Math.max(distance,toward.dot(v)+Math.max(Math.abs(across.dot(v))/camera.aspect,Math.abs(up.dot(v)))/slope);
 }
 base.copy(centre);centre.add(offset);distance*=closer;
 camera.position.copy(centre).addScaledVector(toward,distance);
 camera.lookAt(centre);return distance
}

export function ridePods(host,signal,openLayout=false){
 if(signal?.aborted)return;
 const T=window.THREE;
 if(!T)throw Error('3D unavailable');
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.025,65);
 const root=document.createElement('div');
 root.className='pod-studio mapBox';
 root.innerHTML=`<div class="pod-options" role="group" aria-label="Choose a pod"></div>
  <div class="pod-window mapStage"><div class="pod-playback"></div></div>
  <div class="pod-caption" aria-live="polite"><strong></strong><p></p></div>
  <div class="pod-views mapTools" role="group" aria-label="Pod views"></div>`;
 const [options,viewport,caption,bar]=root.children,playback=viewport.firstElementChild;
 let renderer,observer,tools,raf=0,gone=false;
 function dispose(){
   if(gone)return;
   gone=true;cancelAnimationFrame(raf);observer?.disconnect();
   signal?.removeEventListener('abort',dispose);
   tools?.dispose();releasePods(scene);renderer?.dispose();renderer?.forceContextLoss?.();root.remove();
 }
 try{
   renderer=new T.WebGLRenderer({antialias:true});
   renderer.toneMapping=T.ACESFilmicToneMapping;
   renderer.toneMappingExposure=1.03;
   const canvas=renderer.domElement;
   canvas.tabIndex=0;canvas.setAttribute('role','img');
   viewport.prepend(canvas);host.append(root);
   tools=sceneTools(root,{canvas,about:'Pod layouts',from:bar});tools.naming(false);
   scene.background=new T.Color(0x092831);
   scene.fog=new T.FogExp2(0x092831,.029);
   const daylight=new T.DirectionalLight(0xffedd2,2.25),rim=new T.DirectionalLight(0xb7ddff,1.85);
   daylight.position.set(3,5,4);rim.position.set(-3,3,-4);
   scene.add(daylight,rim,new T.HemisphereLight(0xe7f6ff,0x98b7bb,1.54));
   let data,model,unit,track,cut,rack,bounds,layout;
   let elapsed=0,prev=0,paused=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
   let view=openLayout?'layout':'ride',turn=0,tilt=0,drag,closer=1,reach=5,mover;
   const base=new T.Vector3();
   function button(parent,label,action){
     const b=document.createElement('button');
     b.type='button';b.textContent=label;b.onclick=action;
     parent.append(b);return b;
   }
   const views={layout:'Layout',cabin:'Cabin',shelves:'Shelves',ride:'Ride'};
   const variants=layouts.map(spec=>button(options,spec.label,()=>{
     choose(spec,'layout');
     // Keep "Copy link" on the chosen load without reloading the 3D view.
     const url=new URL(location.href);
     url.searchParams.set('pod',spec.id);
     history.replaceState(history.state,'',url);
   }));
   const controls=Object.entries(views).map(([key,label])=>button(bar,label,()=>select(key)));
   const pause=button(playback,'Pause',()=>{paused=!paused;refresh()});
   button(playback,'Replay',()=>{elapsed=0;paused=false;select('ride')});
   function choose(spec,next){
     if(spec!==layout){
       if(unit){scene.remove(unit);releasePods(unit)}
       layout=spec;
       unit=new T.Group();track=new T.Group();scene.add(unit);unit.add(track);
       data=section(spec);model=buildPodTunnel(T,track,data,spec.id);
       ({cut,rack}=displayParts(T,model.train[1],model.nose));
       unit.add(cut,rack);
       bounds={layout:new T.Box3().setFromObject(cut,true),shelves:new T.Box3().setFromObject(rack,true)};
       variants.forEach((b,i)=>b.setAttribute('aria-pressed',String(layouts[i]===spec)));
       elapsed=0;
     }
     select(next);
   }
   function select(next){view=next;turn=tilt=0;closer=1;mover?.reset();refresh()}
   function refresh(){
     const riding=view==='ride';
     scene.background.setHex(view==='layout'||view==='shelves'?0x113940:0x092831);
     playback.hidden=!riding;pause.textContent=paused?'Play':'Pause';
     controls.forEach((b,i)=>b.setAttribute('aria-pressed',String(view===Object.keys(views)[i])));
     cut.visible=view==='layout';rack.visible=view==='shelves';track.visible=riding||view==='cabin';
     const cargo=layout.carrier&&layout.id!=='camp';
     views.shelves=layout.carrier?'Load':'Shelves';
     views.cabin=cargo?'Bay':'Cabin';
     controls[1].textContent=views.cabin;controls[2].textContent=views.shelves;
     const label=layout.label+' · '+layout.cut+' m bore'+(layout.carrier?' · 3 m pod':'');
     caption.firstElementChild.textContent=label+' · '+(view==='layout'?'Cutaway':views[view]);
     caption.lastElementChild.textContent=layout.description;
     canvas.setAttribute('aria-label',label+'. '+(riding?'Two enclosed pods pass on separate rails. ':layout.description)+' Drag or use the arrow keys to turn.');
     prev=0;invalidate();
   }
   function invalidate(){if(!gone&&!raf)raf=requestAnimationFrame(draw)}
   function draw(now){
     raf=0;if(gone)return;
     if(!paused&&view==='ride'){
       if(prev)elapsed+=Math.min(.12,(now-prev)*.001);
       prev=now;invalidate();
     }
     const phase=elapsed*Math.PI/5+.65;
     if(view==='layout'||view==='shelves'){
       const shelf=view==='shelves';
       camera.fov=25;camera.updateProjectionMatrix();
       reach=frame(T,camera,bounds[view],(shelf?1.26:1.11)+turn,(shelf?.12:.22)+tilt,{base,closer,offset:mover.offset});
       renderer.render(scene,camera);return;
     }
     for(const {side,wall} of model.halves)wall.visible=view==='cabin'||side!==1;
     for(const car of model.train){
       const dir=car.side;
       movePod(car,-dir*2.35*Math.cos(phase));
       for(const {light,sign} of car.lamps)light.color.setHex(sign*dir*Math.sin(phase)>0?0xe2ffff:0xff3822);
     }
     if(view==='cabin'){
       lookInside(T,camera,model.train[1],camera.aspect,turn,tilt);
       renderer.render(scene,camera);return;
     }
     if(camera.fov!==32){camera.fov=32;camera.updateProjectionMatrix()}
     const aspect=camera.aspect,a=.82+turn,b=.23+tilt;
     const aim=new T.Vector3(0,-.06,0);
     const slope=Math.tan(camera.fov*Math.PI/360);
     let d;
     {
       // Frame both moving cars in perspective. The nearer end needs
       // more room on screen, especially in a square phone viewport.
       const sx=.91*aspect*slope,top=.94*slope;
       const base=Math.max(.5,1-100/Math.max(viewport.clientHeight,1))*slope;
       const half=model.nose+.16*data.p;
       let l=Infinity,r=-Infinity,t=-Infinity,bottom=Infinity;
       for(const car of model.train)for(const w of [data.f,data.r]){
         const x=car.side*w;
         for(const z of [car.pod.position.z-half,car.pod.position.z+half]){
           const across=x*Math.cos(a)-z*Math.sin(a),along=x*Math.sin(a)+z*Math.cos(a);
           for(const y of [-data.r,data.r]){
             const depth=along*Math.cos(b)+y*Math.sin(b),up=y*Math.cos(b)-along*Math.sin(b);
             l=Math.min(l,across-depth*sx);r=Math.max(r,across+depth*sx);
             t=Math.max(t,up+depth*top);bottom=Math.min(bottom,up-depth*base);
           }
         }
       }
       d=Math.max(2.15/slope,(r-l)/(2*sx),(t-bottom)/(top+base));
       const centre=(r+l)/2,lift=Math.min(bottom+d*base,Math.max(t-d*top,-.12));
       aim.set(centre*Math.cos(a)-lift*Math.sin(a)*Math.sin(b),lift*Math.cos(b),
         -centre*Math.sin(a)-lift*Math.cos(a)*Math.sin(b));
     }
     base.copy(aim);aim.add(mover.offset);d*=closer;reach=d;
     camera.position.set(Math.sin(a)*Math.cos(b)*d,Math.sin(b)*d,Math.cos(a)*Math.cos(b)*d).add(aim);
     camera.lookAt(aim);renderer.render(scene,camera);
   }
   function resize(){
     const w=Math.max(viewport.clientWidth,1),h=Math.max(viewport.clientHeight,1);
     renderer.setPixelRatio(Math.min(2,devicePixelRatio||1,Math.sqrt(1600000/(w*h))));
     renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();invalidate();
   }
   function orbit(x,y){
     turn=view==='shelves'||view==='layout'?turn+x:Math.min(.49,Math.max(-.49,turn+x));
     tilt=Math.min(.72,Math.max(-.32,tilt+y));invalidate();
   }
   mover=sceneControls(T,canvas,{camera,base,root:()=>scene,active:()=>view!=='cabin',keys:false,
     scale:k=>{const next=Math.min(1.5,Math.max(.12,closer*k)),done=next/closer;closer=next;return done},
     turn:(dx,dy)=>orbit(-dx*.005,dy*.004),unit:()=>2*reach*Math.tan(camera.fov*Math.PI/360)/Math.max(1,viewport.clientHeight),
     changed:invalidate,home:()=>{closer=1;turn=tilt=0;mover.reset();invalidate()}});
   // Inside the cabin a drag looks around instead.
   canvas.addEventListener('pointerdown',e=>{if(view==='cabin'&&e.isPrimary&&e.button===0){drag=e;canvas.setPointerCapture(e.pointerId)}});
   canvas.addEventListener('pointermove',e=>{
     if(e.pointerId!==drag?.pointerId)return;
     orbit((drag.clientX-e.clientX)*.005,(e.clientY-drag.clientY)*.004);drag=e;
   });
   canvas.addEventListener('lostpointercapture',()=>{drag=null});
   canvas.onkeydown=e=>{
     if(e.key==='ArrowLeft')orbit(-.1,0);
     else if(e.key==='ArrowRight')orbit(.1,0);
     else if(e.key==='ArrowUp')orbit(0,.1);
     else if(e.key==='ArrowDown')orbit(0,-.1);
     else if('+=-'.includes(e.key))mover.zoom(e.key==='-'?1.25:.8);
     else if(e.key==='Home'){closer=1;turn=tilt=0;mover.reset();invalidate()}
     else if(e.key===' ')view==='ride'?pause.click():select('ride');
     else return;
     e.preventDefault();e.stopPropagation();
   };
   const requested=new URLSearchParams(location.search).get('pod');
   choose(layouts.find(l=>l.id===requested)||layouts[0],view);resize();
   observer=new ResizeObserver(resize);observer.observe(viewport);
   signal?.addEventListener('abort',dispose,{once:true});
   return dispose;
 }catch(error){dispose();throw error}
}
