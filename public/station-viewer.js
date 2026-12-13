import {surface} from './station-surface.js';
import {railway} from './station-rail.js';
import {life} from './station-life.js';
const T=window.THREE, $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
const canvas=$('canvas'), stage=$('main'), status=$('#info'), params=new URLSearchParams(location.search);
let site=['mallon','north','junner'].includes(params.get('site'))?params.get('site'):'one', mode='block';
const meta={
 junner:['Junner Street','Government layout · Proposed station below','Berths','The surface follows the Queensland concept drawing. Its barge lanes lead to the existing ramps. The public jetty stays beside them. The eastern hall connects to a new passenger pontoon. The curved roof and underground station are Luke Hayes’ design study.'],
 one:['One Mile','Yabby Street · Stradbroke Flyer Gold Cat','Jetty','The proposed station replaces the public toilet and adjoining grass on the inland side of Yabby Street. The crossing leads to the gangway. The nearby bus shelters face Yabby Street.'],
 mallon:['Mallon Street','South · 300 spaces · 12,025 m² outline','Parking','The 300-space layout uses 12 rows of 26 positions. One strip per row stays clear for access. The driveways face Mallon Street. The site has very little room to spare.'],
 north:['Mallon Street','North · 492 spaces · 45,850 m² outline','Parking','The 492-space layout uses 12 rows of 42 positions. One strip per row stays clear for access. The wooded reserve extends towards Mitchell Crescent. The model tests a possible footprint and access from the west.']
};
const options=['shelter','verandah','market'];
const descriptions=['The entrance shelters the lift and stairs under one roof.','A covered path runs from the crossing to a deep verandah with seating.','A café and gift counter fit under twin solar roofs. The centre stays open for passengers.'];
let choice=Math.max(0,options.indexOf(params.get('design'))),variants=[];
function writeLink(){history.replaceState(null,'','?site='+site+'&design='+(site==='junner'?'government':options[choice])+(showArt?'&view=still':''))}
function design(index){
 choice=index;
 variants.forEach((node,i)=>node.visible=i===index);
 all('[data-design]').forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===index)));
 $('#designInfo').textContent=site==='junner'?'The scale comes from matching the shoreline and ramps to the aerial. Read the dimensions as approximate until a survey is available.':descriptions[index];
 renderer.shadowMap.needsUpdate=true;dirty=true;start()
}
for(let el of all('[data-design]'))el.onclick=()=>{design(options.indexOf(el.dataset.design));writeLink()};
let parkingData,solarOn=true;
function roofVisibility(){
 if(!parkingData)return;
 parkingData.canopy.visible=solarOn;
 $('#roofs').textContent=solarOn?'Lift solar roofs':'Show solar roofs';
 $('#roofs').setAttribute('aria-pressed',String(!solarOn));
 renderer.shadowMap.needsUpdate=true;dirty=true;start()
}
$('#roofs').onclick=()=>{solarOn=!solarOn;roofVisibility()};
let scene,camera,renderer,world,clock=0,rail,land,actors,freeze=matchMedia('(prefers-reduced-motion: reduce)').matches,ready=false,showArt=false;
let dirty=true, frame=0,old=0,goal={},state={},active=0,speed=1;
const viewState={block:[-.29,.402,0,-3,1,92],street:[-.38,.13,0,2.28,18,20],lift:[0,.011,0,-4.5,17.7,32],train:[.22,.07,-5,-10.9,22,15],platform:[-1.86,-.062,1,-11.45,21.9,13],local:[-.83,.56,-19,.5,-9,38],plan:[0,1.565,0,0,0,84]};
const movement=matchMedia('(prefers-reduced-motion: reduce)').matches;
const clip=(v,a,b)=>Math.min(b,Math.max(a,v));
function setScene(){
 const [name,where,last,description]=meta[site];
 $('#station').textContent=name;$('#subtitle').textContent=where;$('#detail').textContent=description;$('#local').textContent=last;
 $('#back').href='gumpi-access.html?lot='+site+'#stations';$('#number').textContent=site==='one'?'01':site==='junner'?'02':site==='north'?'B':'A';
 $('#render').hidden=showArt&&!ready;
 $('#roofs').hidden=site==='one'||site==='junner'||showArt;
 $('#designs').hidden=site==='junner'||showArt;$('#study').hidden=site!=='junner'||showArt;
 $('#method').hidden=site!=='junner';
 $('#capacity').hidden=site==='one'||site==='junner';$('#capacity').href='gumpi-access.html?lot='+site+'#capacity';
 const art=$('#photo');art.src='images/gumpi-'+(site==='one'?'one':site+'-site')+'.webp';art.alt=name+' architectural cutaway concept';$('#original').href=art.src;$('#caption').textContent=site==='one'?'One Mile · AI architectural concept':site==='junner'?'Junner Street · 3D view':site==='mallon'?'South · 300 spaces · 3D view':'North · 492 spaces · 3D view';
 for(let b of all('[data-site]'))b.setAttribute('aria-pressed',b.dataset.site===site);
 document.title=name+' · Gumpi underground';
 canvas.setAttribute('aria-label','3D cutaway of '+name+' station. Drag to rotate, pinch or scroll to zoom. Use arrow keys to turn and tilt. Space pauses activity.');
}
function setArt(art){
 showArt=art;$('#roofs').hidden=site==='one'||site==='junner'||art;$('#still').hidden=!art;canvas.hidden=art;$('#tools').hidden=art;
 $('#render').textContent=art?'Explore 3D':'Concept still';$('#render').hidden=false;$('#render').setAttribute('aria-pressed',art);
 $('#hint').hidden=art;$('#more').hidden=art;$('#designs').hidden=art||site==='junner';$('#study').hidden=art||site!=='junner';
 if(!art){old=0;resize();dirty=true;start()}
}
function batch(root){
 root.updateWorldMatrix(true,true);
 const batches=new Map(),q=[root];
 while(q.length){
  const node=q.pop();if(node.userData.dynamic||node.isInstancedMesh)continue;
  if(!node.isMesh||!node.geometry.isBufferGeometry||Array.isArray(node.material)){q.push(...node.children);continue}
  const m=node.material;
  if(!batches.has(m))batches.set(m,[]);
  batches.get(m).push(node)
 }
 for(const [m,nodes] of batches){
  if(nodes.length<2)continue;
  let v=0;for(let n of nodes)v+=n.geometry.index?.count??n.geometry.attributes.position.count;
  const geom=new T.BufferGeometry();
  const keys=['position','normal','uv','color'].filter(k=>nodes.every(n=>n.geometry.attributes[k]));
  for(const k of keys)geom.setAttribute(k,new T.BufferAttribute(new Float32Array(v*nodes[0].geometry.attributes[k].itemSize),nodes[0].geometry.attributes[k].itemSize));
  let pos=0,cast=false;
  for(const n of nodes){
   let g=n.geometry.index?n.geometry.toNonIndexed():n.geometry.clone();g.applyMatrix4(n.matrixWorld);
   for(const k of keys)geom.attributes[k].array.set(g.attributes[k].array,pos*geom.attributes[k].itemSize);
   pos+=g.attributes.position.count;cast=cast||n.castShadow;n.removeFromParent();g.dispose();
  }
  const mesh=new T.Mesh(geom,m);mesh.castShadow=cast&&!m.transparent;mesh.receiveShadow=true;root.add(mesh)
 }
}
function release(){
 if(!world)return;
 const resources=new Set();
 world.traverse(o=>{if(o.geometry)resources.add(o.geometry);if(o.isInstancedMesh)resources.add(o);
 for(let m of [].concat(o.material||[])){resources.add(m);for(let key in m)if(m[key]?.isTexture)resources.add(m[key])}});
 for(const res of resources)res.dispose();
 scene.remove(world)
}
function build(){
 release();
 const sun=scene.children.find(l=>l.isDirectionalLight&&l.castShadow);
 const big=site==='north',r=site==='junner'?223:big?171:site==='mallon'?102:63;
 const mid=site==='junner'?-70:big?-80:site==='mallon'?-20:0;
 const bias=r/63;
 sun.position.set(-35*bias,70*bias,mid+37*bias);sun.target.position.set(0,0,mid);
 Object.assign(sun.shadow.camera,{left:-r,right:r,bottom:-r,top:r,near:3,far:180*bias});
 sun.shadow.camera.updateProjectionMatrix();
 actors=life(T);world=new T.Group();
 const sky=new T.Group(),below=new T.Group();world.add(sky,below);scene.add(world);
 rail=railway(T,below,site==='north'?'mallon':site,actors.addPerson);land=surface(T,sky,site,actors);
 land(0);actors.update(0);
 parkingData=sky.userData.parking;
 if(parkingData){batch(parkingData.canopy);parkingData.canopy.userData.dynamic=true;roofVisibility()}
 variants=sky.userData.options;
 for(let part of variants){batch(part);part.userData.dynamic=true}
 batch(sky);batch(below);design(choice);
 clock=0;dirty=true;choose('block',true);
 renderer.shadowMap.needsUpdate=true;
}
function choose(key,immediate=false){
 mode=key;
 const north=site==='north';
 const views=site==='one'?{}:site==='junner'?{
  block:[-.46,.53,30,-9,-71,319],
  street:[-.29,.18,0,2.8,17.9,35],
  local:[-1.37,.59,-50,1,-56,178],
  plan:[-Math.PI/2,1.5707,42,0,-70,423],
  hall:[-.93,.56,-2,1,-1,89],
  section:[-.15,.17,0,-5,13,66]
 }:{
   local:[.38,.9,39,.5,north?-34:-13,57],
   block:north?[-.19,.53,5,-2,-60,212]:[-.27,.44,0,-3,-13,137],
   plan:north?[0,1.569,0,0,-82,316]:[0,1.569,0,0,-20,146]
 };
 const [a,b,x,y,z,h]=views[key]||viewState[key];
 goal={a,b,x,y,z,h,f:key==='platform'?68:23};
 if(immediate||movement||key==='platform'||key==='lift'||state.f===68)state={...goal};
 else state.a=a+Math.atan2(Math.sin(state.a-a),Math.cos(state.a-a));
 for(const b of all('[data-cam]'))b.setAttribute('aria-pressed',b.dataset.cam===key);
 for(const b of all('[data-jump]'))b.setAttribute('aria-pressed',b.dataset.jump===key);
 dirty=true;start()
}
function init(){
 if(!T)throw Error('3D library unavailable');
 renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.95;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 scene=new T.Scene();camera=new T.PerspectiveCamera(23,1,.18,5200);
 const sun=new T.DirectionalLight(0xffedd3,2.62);
 sun.position.set(-35,70,37);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
 Object.assign(sun.shadow.camera,{left:-60,right:60,bottom:-56,top:56,near:8,far:176});
 sun.shadow.normalBias=.044;sun.shadow.bias=-.00016;sun.shadow.camera.updateProjectionMatrix();
 const rim=new T.DirectionalLight(0xa5dfff,.23);rim.position.set(24,22,-50);
 scene.add(sun,sun.target,rim,new T.HemisphereLight(0xe4f5ff,0xc6a480,.58));
 const env=new T.Scene();
 env.add(new T.Mesh(new T.SphereGeometry(50,32,16),new T.ShaderMaterial({
 side:T.BackSide,vertexShader:'varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec3 v;void main(){vec3 n=normalize(v);float l=max(dot(n,normalize(vec3(-.6,.68,.42))),0.);vec3 sky=mix(vec3(1.,1.18,1.49),vec3(.075,.24,.45),pow(max(n.y,0.),.55));vec3 col=mix(vec3(.17,.13,.09),sky,smoothstep(-.23,0.,n.y));gl_FragColor=vec4((col+4.*pow(l,32.)+8.*pow(l,550.))*.38,1.);}'
 })));
 const pm=new T.PMREMGenerator(renderer);scene.environment=pm.fromScene(env,.02,.1,100).texture;pm.dispose();
 resize();build();ready=true;toggleTime(freeze);start()
}
function resize(){
 if(!renderer)return;
 const w=stage.clientWidth,h=stage.clientHeight;
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.7,Math.sqrt(2680000/(w*h))));renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();dirty=true;start()
}
function pose(){
 let moving=false;
 for(let key in goal){
  let delta=goal[key]-state[key];
  if(Math.abs(delta)<.0006||movement)state[key]=goal[key];
  else{state[key]+=delta*.16;moving=true}
 }
 const {a,b,x,y,z,h}=state;
 if(camera.fov!==state.f){camera.fov=state.f;camera.updateProjectionMatrix()}
 const viewH=h*(mode==='platform'?1:Math.max(1,1.51/camera.aspect))*(stage.clientHeight<=510&&mode==='block'?1.1:1);
 const dist=viewH/(2*Math.tan(camera.fov*Math.PI/360));
 camera.near=mode==='lift'?Math.max(.1,dist-4.67):Math.max(.065,dist*.012);camera.far=dist+520;camera.updateProjectionMatrix();
 camera.position.set(x+Math.sin(a)*Math.cos(b)*dist,y+Math.sin(b)*dist,z+Math.cos(a)*Math.cos(b)*dist);
 camera.lookAt(x,y,z);return moving
}
function start(){if(!frame&&ready&&!showArt&&!document.hidden)frame=requestAnimationFrame(draw)}
function draw(now){
 frame=0;if(document.hidden||showArt)return;
 if(!dirty&&!active&&!freeze&&now-old<30){start();return}
 const dt=old?Math.min(.25,(now-old)/1000):0;old=now;
 if(!freeze){clock+=dt*speed;land(clock);rail(clock);actors.update(clock)}
 dirty=pose();renderer.render(scene,camera);
 if(!stage.classList.contains('ready')){stage.classList.add('ready');status.hidden=true;setTimeout(()=>$('#hint').classList.add('out'),4800)}
 if(dirty||!freeze)start()
}
function toggleTime(v){
 freeze=v;old=0;$('#pause').textContent=v?'▶ Play':'Ⅱ Pause';$('#pause').setAttribute('aria-pressed',v);dirty=true;start()
}
function zoom(k){goal.h=clip(goal.h*k,4.1,660);dirty=true;start()}
function orbit(dx,dy){goal.a-=dx*.008;goal.b=clip(goal.b+dy*.006,-.12,1.55);dirty=true;start()}
function pan(dx,dy){
 const m=goal.h/Math.min(innerHeight,innerWidth/1.3),c=Math.cos(goal.a),s=Math.sin(goal.a);
 goal.x=clip(goal.x-m*(dx*c+dy*s*Math.sin(goal.b)),-124,210);
 goal.z=clip(goal.z+m*(dx*s-dy*c*Math.sin(goal.b)),-215,75);
 goal.y=clip(goal.y+m*dy*Math.cos(goal.b),-14,12);dirty=true;start()
}
function fail(e){
 console.warn(e);ready=false;setArt(true);$('#render').hidden=true;status.hidden=false;status.textContent='The interactive model needs WebGL. You can still explore the architectural views.';stage.classList.add('ready')
}
function changeSite(v){
 if(v===site)return;
 if(showArt&&ready)setArt(false);
 site=v;setScene();writeLink();
 if(ready){try{build()}catch(e){fail(e)}}
}
for(const b of all('[data-site]'))b.onclick=()=>changeSite(b.dataset.site);
for(const b of all('[data-cam]'))b.onclick=()=>choose(b.dataset.cam);
 for(const b of all('[data-jump]'))b.onclick=()=>choose(b.dataset.jump);
$('#pause').onclick=()=>toggleTime(!freeze);$('#minus').onclick=()=>zoom(1.22);$('#plus').onclick=()=>zoom(.82);
$('#speed').onclick=()=>{speed=speed===1?.5:speed===.5?2:1;$('#speed').textContent=speed+'×'};
$('#reset').onclick=()=>choose('block');$('#render').onclick=()=>{setArt(!showArt);writeLink()};
$('#full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await stage.requestFullscreen()}catch{status.textContent='Use the fullscreen option in your browser.';status.hidden=false}};
if(!stage.requestFullscreen)$('#full').hidden=true;
document.addEventListener('fullscreenchange',()=>{$('#full').textContent=document.fullscreenElement?'Exit full screen':'Full screen';resize()});
const fingers=new Map();let d0=null;
canvas.addEventListener('pointerdown',e=>{canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);fingers.set(e.pointerId,[e.clientX,e.clientY]);active=fingers.size;d0=null});
for(const k of ['lostpointercapture','pointercancel','pointerup'])canvas.addEventListener(k,e=>{fingers.delete(e.pointerId);active=fingers.size;d0=null});
canvas.addEventListener('pointermove',e=>{
 const p=fingers.get(e.pointerId);if(!p)return;
 const dx=e.clientX-p[0],dy=e.clientY-p[1];fingers.set(e.pointerId,[e.clientX,e.clientY]);
 if(fingers.size===2){const [a,b]=[...fingers.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(d0&&d>5)zoom(d0/d);d0=d;pan(dx*.5,dy*.5)}
 else if(e.shiftKey||e.buttons===2)pan(dx,dy);else orbit(dx,dy)
});
canvas.oncontextmenu=e=>e.preventDefault();
canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(clip(e.deltaY*(e.deltaMode===1?.033:.0012),-.45,.45)))},{passive:false});
window.addEventListener('keydown',e=>{
 if(e.target.closest('button,a,summary')||showArt||!ready)return;
 const keys={' ':()=>toggleTime(!freeze),'+':()=>zoom(.82),'=':()=>zoom(.82),'-':()=>zoom(1.22),'ArrowLeft':()=>orbit(-14,0),'ArrowRight':()=>orbit(14,0),'ArrowUp':()=>orbit(0,14),'ArrowDown':()=>orbit(0,-14),'Home':()=>choose('block')};
 if(keys[e.key]){e.preventDefault();keys[e.key]()}
});
document.addEventListener('visibilitychange',()=>{old=0;start()});
window.addEventListener('resize',resize);
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fail('Graphics context lost')});
setScene();try{init();if(params.get('view')==='still')setArt(true)}catch(e){fail(e)}
