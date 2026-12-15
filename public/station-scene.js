import {layout} from './station-layout.js?v=gallery';
import {pavilion} from './station-pavilion.js?v=gallery';
import {grounds} from './station-garden.js';
import {below} from './station-below.js?v=site';
import {life} from './station-life.js';

// Each assembly owns its meshes and textures. A plot edit leaves the pod fleet
// alone, and a change to the platform length does not regrow the trees.
function release(group){
 if(!group)return;
 group.removeFromParent();
 const assets=new Set();
 group.traverse(o=>{
   if(o.isInstancedMesh)assets.add(o);
   if(o.geometry)assets.add(o.geometry);
   for(const m of [].concat(o.material||[])){
     assets.add(m);if(m.map)assets.add(m.map)
   }
 });
 assets.forEach(a=>a.dispose())
}

// Batch repeated timber fins, rails and tile details within a layer.
function batch(T,group){
 const batches=new Map();
 group.updateWorldMatrix(true,true);
 const inv=group.matrixWorld.clone().invert();
 group.traverse(o=>{
   if(!o.isMesh||Array.isArray(o.material)||o.material.transparent)return;
   const k=o.geometry.uuid+o.material.uuid;
   if(!batches.has(k))batches.set(k,[]);
   batches.get(k).push(o)
 });
 for(const items of batches.values()){
   if(items.length<4)continue;
   const first=items[0],mesh=new T.InstancedMesh(first.geometry,first.material,items.length);
   items.forEach((o,i)=>{
     mesh.setMatrixAt(i,new T.Matrix4().multiplyMatrices(inv,o.matrixWorld));o.removeFromParent()
   });
   mesh.castShadow=first.castShadow;mesh.receiveShadow=true;group.add(mesh)
 }
}

export function studioScene(canvas){
 const T=window.THREE;
 if(!T)throw Error('3D library unavailable');
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(29,1,.14,800),focus=new T.Vector3();
 const sun=new T.DirectionalLight(0xffedd3,2.55);
 sun.position.set(-35,62,38);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
 sun.shadow.normalBias=.032;sun.shadow.bias=-.00012;
 const rim=new T.DirectionalLight(0xaceaff,.48);rim.position.set(24,22,-50);
 scene.add(sun,sun.target,rim,new T.HemisphereLight(0xe4f5ff,0xe1bfaa,1.08));
 const sky=new T.Scene();
 sky.add(new T.Mesh(new T.SphereGeometry(50,32,16),new T.ShaderMaterial({
   side:T.BackSide,vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec3 v;void main(){vec3 n=normalize(v);float l=max(dot(n,normalize(vec3(-.6,.68,.42))),0.);vec3 sky=mix(vec3(1.,1.18,1.49),vec3(.075,.24,.45),pow(max(n.y,0.),.55));vec3 col=mix(vec3(.17,.13,.09),sky,smoothstep(-.23,0.,n.y));gl_FragColor=vec4((col+4.*pow(l,32.)+8.*pow(l,550.))*.38,1.);}'
 })));
 const pm=new T.PMREMGenerator(renderer),environment=pm.fromScene(sky,.02,.1,100);
 scene.environment=environment.texture;pm.dispose();release(sky);

 let l,train,shell,garden,crowd,view='surface',marks=false,name,active=true,paused=false;
 let yaw,pitch,scale,panX,panY,distance,dirty=true,time=2,last=0,frame;
 const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
 function frameView(){
   if(!l)return;
   if(view==='bay'){
     focus.set(l.centre+4.3+l.roomWidth/2,-10.88,2.5-l.room/2);
     distance=Math.max((l.roomWidth+3.25)/camera.aspect,Math.max(6.6,l.room*.74+3.8)*(canvas.clientHeight<430?1.49:1.24))*1.97;
     dirty=true;return
   }
   const lower=view==='platform',section=view==='cut',all=section||lower;
   // Keep the indoor cut centred on the well even on portrait screens.
   const well=section&&l.kind==='indoor';
   const width=lower?l.length:well?16:section?Math.max(l.length,l.width,(l.length+l.keep+l.width)/2):l.width;
   const depth=lower?10+Math.max(4,l.room):l.depth;
   // Keep the taller roofs clear of the view controls even when comparing
   // all three concepts on a small plot.
   const rise=({grove:2.65,tide:1.65,dune:0,entry:0,indoor:0,bank:0})[l.kind]*clamp((35-l.depth)/16,0,1);
   const h=lower?4:well?20.5:section?23:view==='plan'?5:7.1+rise;
   const x=lower?l.centre:section?(Math.min(-l.width/2,l.centre-l.length/2)+Math.max(l.width/2,l.centre+l.length/2))/2:0;
   const front=['entry','bank','indoor'].includes(l.kind)?.35:1.1;
   focus.set(x,lower?-10.6:well?-4.8:section?-2.62:view==='plan'?0:1.8+rise*.78,lower?4.3-Math.max(0,l.room-6)/2:section?1:front);
   const horiz=Math.abs(Math.cos(yaw))*width+Math.abs(Math.sin(yaw))*depth;
   const z=Math.abs(Math.sin(yaw))*width+Math.abs(Math.cos(yaw))*depth;
   const vert=Math.sin(pitch)*z+Math.cos(pitch)*h;
   const factor=1/(2*Math.tan(camera.fov*Math.PI/360));
   const height=canvas.clientHeight;
   const margin=height<430?1.34:1.17;
   distance=Math.max(horiz*(all?1.1:1.075)/camera.aspect,vert*margin)*factor;
   dirty=true
 }
 function layers(){
   const top=view!=='platform'&&view!=='bay',under=view==='cut'||!top;
   // Remove the parts outside a section plane, including the well under
   // the street edge and the pod lane in front of a close-up of the bay.
   const floor=new T.Plane(new T.Vector3(0,1,0),view==='plan'?4.5:.61);
   const ceiling=new T.Plane(new T.Vector3(0,-1,0),-8.5);
   const front=new T.Plane(new T.Vector3(0,0,-1),2.52);
   renderer.clippingPlanes=!under?[floor]:top?[]:view==='bay'?[ceiling,front]:[ceiling];
   shell.floor.visible=shell.hall.visible=shell.above.visible=top;
   shell.roof.visible=top&&view!=='plan';
   garden.visible=!under;
   shell.bay.visible=shell.below.visible=train.platform.visible=under;
   shell.marks.visible=marks&&top;shell.lowMarks.visible=marks&&under;
   // A cut model needs light on the concourse beneath the paving.
   shell.floor.traverse(o=>{if(o.isMesh)o.castShadow=!under});
   sun.intensity=under?1.85:2.55;
   const range=Math.max(l.width,l.depth,under?l.length:0)*.74+8;
   Object.assign(sun.shadow.camera,{left:-range,right:range,bottom:-range,top:range,near:5,far:168});
   sun.shadow.camera.updateProjectionMatrix();renderer.shadowMap.needsUpdate=true;dirty=true
 }
 function reset(key=view){
   view=key;scale=1;panX=panY=0;
   [yaw,pitch]=({surface:[.39,.37],plan:[.09,1.13],cut:[.29,.15],platform:[.22,.72],bay:[.17,.62]})[key];
   if(l)layers();frameView()
 }
 function build(model,label){
   const old=l;l=layout(model);
   const entry=['entry','bank','indoor'].includes(l.kind);
   if(!old||old.kind!==l.kind||old.depth!==l.depth||old.width!==l.width){
     release(garden);garden=entry?new T.Group():grounds(T,l);scene.add(garden)
   }
   if(!old||old.length!==l.length||!!old.room!==!!l.room||name!==label){
     release(train?.shaft);release(train?.platform);
     train=below(T,{name:label,length:l.length,room:l.room});scene.add(train.shaft,train.platform)
   }
   name=label;train.shaft.position.x=train.platform.position.x=l.centre;
   if(shell)Object.values(shell).forEach(release);
   shell=pavilion(T,l,label);
   for(const g of Object.values(shell)){batch(T,g);scene.add(g)}
   crowd=life(T);
   const outside=shell.hall,people=new T.Group();people.position.x=l.centre;shell.bay.add(people);
   const lanes=entry?[-2.73,1.85]:[-2.73,1.85,-1.66];
   for(const [i,x] of lanes.entries())
     crowd.addPerson(outside,x,0,l.depth/2-(entry?.58:.35),x,2.73,i+21);
   for(let i=0;!entry&&i<Math.floor(l.span/5);i++)
     crowd.addPerson(outside,-l.span*.42,0,l.run*.357+i%3*.71,l.span*.42,l.run*.357+i%3*.71,52+i);
   for(let i=0;i<Math.ceil(l.length/7);i++){
     const x=(i%2?1:-1)*l.length*.39,z=4.45+i%3*.55;
     crowd.addPerson(people,x,-12,z,-x,z,9+i)
   }
   layers();frameView()
 }
 function resize(){
   const w=canvas.clientWidth,h=canvas.clientHeight;
   if(!w||!h)return;
   renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.65));
   renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();frameView()
 }
 function draw(now){
   frame=requestAnimationFrame(draw);
   if(!active||!l||document.hidden||(!dirty&&(paused||now-last<33)))return;
   if(!paused)time+=Math.min(.1,(now-last)/1000);
   last=now;dirty=false;
   const d=distance/scale;
   const target=focus.clone().add(new T.Vector3(Math.cos(yaw)*panX,panY,-Math.sin(yaw)*panX));
   camera.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(d).add(target);
   camera.lookAt(target);train.tick(time);crowd.update(time);renderer.render(scene,camera)
 }
 function zoom(n){scale=clamp(scale*n,.55,5);dirty=true}
 function move(dx,dy,pan){
   if(pan){
     const r=distance/scale*.52/Math.max(canvas.clientHeight,1);
     panX-=dx*r;panY+=dy*r
   }else{
     yaw-=dx*.009;pitch=clamp(pitch+dy*.007,.03,1.55)
   }
   dirty=true
 }
 const points=new Map();
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);points.set(e.pointerId,e)};
 const pinch=()=>{const [a,b]=points.values();return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)};
 canvas.onpointermove=e=>{
   const prior=points.get(e.pointerId);if(!prior)return;
   const span=points.size===2?pinch():0;points.set(e.pointerId,e);
   if(span)zoom(pinch()/span);
   move(e.clientX-prior.clientX,e.clientY-prior.clientY,span||e.shiftKey||e.buttons===2)
 };
 canvas.oncontextmenu=e=>e.preventDefault();
 canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>points.delete(e.pointerId);
 canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0012))};
 canvas.onkeydown=e=>{
   const delta={ArrowLeft:[-10,0],ArrowRight:[10,0],ArrowUp:[0,10],ArrowDown:[0,-10]}[e.key];
   if(delta)move(...delta,e.shiftKey);
   else if(e.key==='Home')reset();
   else if(['+','=','-'].includes(e.key))zoom(e.key==='-'?.8:1.25);
   else return;
   e.preventDefault()
 };
 const observer=new ResizeObserver(resize);observer.observe(canvas);
 resize();reset();frame=requestAnimationFrame(draw);
 return {build,reset,zoom,mark(v){marks=v;layers()},pause(v){paused=v;dirty=true},
   active(v){active=v;if(v)resize()},
   dispose(){cancelAnimationFrame(frame);observer.disconnect();release(scene);sun.shadow.dispose();environment.dispose();renderer.dispose()}
 }
}
