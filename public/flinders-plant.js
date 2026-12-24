import {createPlant} from './flinders-plant-model.js';
import {sceneControls} from './scene-controls.js';
import {sceneTools} from './scene-tools.js';

const $=id=>document.getElementById(id);
const views={
 plant:['Whole plant','Four parallel wash lines','Each line repeats the equipment from Mallon North. Follow the sand from the brown feed bays to the pale graded stock. Line D keeps a possible sports batch separate.',[0,3,0,.10,.71,228,115]],
 feed:['Raw sand','Keep the batches separate','Record where each load came from before it joins a feed bay. Sample the material and keep unsuitable loads out of the wash circuit. Stockpile shapes show the layout only.',[-61,3,36,-.27,.52,47,27]],
 rinse:['Rinse','Wash each batch before grading','Spray bars rinse the moving screen. Water and smaller grains fall into the sump. Oversize pieces slide into a separate skip, away from the sand bound for the next stage.',[-23.5,3.3,39,-.51,.49,12,7.6]],
 grade:['Grading','Separate, drain and sample','The cyclones separate sand from finer material. A vibrating deck drains the sand before the belt takes it to stock. The spiral sends a small sample for mineral testing.',[-17,3.42,40,.26,.45,14.6,10]],
 water:['Water loop','Recover water and collect fines','The clarifier settles fine particles. Blue pipes return water to the sprays. The press removes more water from the fines. Losses, treatment and make-up water still need a site water balance.',[-18,2.5,34.4,2.98,.68,19,11]],
 stock:['Stock bays','Keep each grade traceable','The stackers discharge into separate bays. Each lot stays identifiable while samples are checked against its intended use. The bulk route and court trial have separate pickup points.',[18,3,0,.29,.93,69,85]],
 dispatch:['Bulk loading','Load from the silos','On line B a bucket elevator feeds two tall silos. The short hopper over the tipper only directs the flow. The working stock stays in the silos between visits.',[65,8,-13,.31,.4,64,33]],
 sport:['Court sand','Hold the batch for court testing','Line D washes and grades candidate sand for beach sports. Check grain size, shape, salt, contaminants and drainage before a trial patch. Washing alone cannot clear a batch for play. No sand source is assumed.',[48,3,41,.04,.65,96,36]]
};
const keys=Object.keys(views);
const framing=()=>release?[77,3.2,39,.18,.45,32,16]:views[selected][3];
let selected,release=false,playing=!matchMedia('(prefers-reduced-motion: reduce)').matches;
let yaw,tilt,zoom,redraw=true,plant,canvas=$('model'),renderer,camera;
const T=window.THREE,target=T&&new T.Vector3();
const pins=[];
const tools=sceneTools($('viewport'),{canvas,about:'Wash plant',from:$('views'),changed:()=>{redraw=true}});
tools.key([{kind:'area',colour:'#b67e4c',text:'Raw sand'},{kind:'area',colour:'#edd09c',text:'Washed sand'},{kind:'area',colour:'#3caae1',text:'Water'}]);
function reset(){
 const [x,y,z,a,h]=framing();
 controls?.stop();yaw=a;tilt=h;zoom=1;target?.set(x,y,z);redraw=true
}
function show(key){
 if(!Object.hasOwn(views,key))key='plant';
 selected=key;release=false;
 const [,title,caption]=views[key];
 $('heading').textContent=title;$('caption').textContent=caption;
 $('hold').hidden=key!=='sport'||$('hold').disabled;$('hold').textContent='Preview a release';
 $('tag').textContent=key==='plant'?'204 × 128 m · Concept':key==='sport'?'Line D · On hold':views[key][0]+' · Concept';
 for(const b of $('views').children)b.setAttribute('aria-pressed',String(key===b.dataset.key));
 $('pins').hidden=key!=='plant';tools.naming(key==='plant');
 $('next').textContent=key==='sport'?'Sports grounds →':views[keys[keys.indexOf(key)+1]][0]+' →';
 reset()
}
function go(key){
 history.replaceState(null,'','#'+key);show(key)
}
for(const key of keys){
 const b=document.createElement('button');
 b.dataset.key=key;b.textContent=views[key][0];b.onclick=()=>go(key);$('views').append(b)
}
for(const [key,title,x,y,z] of [
 ['feed','Feed',-69,6,-15],['rinse','Wash',-19,8,16],['stock','Graded',19,8,-15],
 ['dispatch','Silos',63,20,-13],['sport','Court lot',45,6,41]
]){
 const b=document.createElement('button');b.textContent=title;b.onclick=()=>go(key);
 $('pins').append(b);pins.push({b,x,y,z})
}
$('next').onclick=()=>{
 if(selected==='sport')location.href='tunnel-studio.html?service=yards&phase=club';
 else go(keys[keys.indexOf(selected)+1])
};
$('hold').onclick=()=>{
 if(release){show('sport');return}
 release=true;reset();
 $('hold').textContent='Return to hold';
 $('tag').textContent='Line D · Example release';
 $('heading').textContent='If a batch passed the checks';
 $('caption').textContent='This example opens the dedicated belt to a separate truck. Keep the batch ID with the load through delivery and trial placement. The animation represents a possible handover, with no test result or approval implied.'
};
function play(){ $('play').textContent=playing?'Pause':'Play' }
$('play').onclick=()=>{playing=!playing;play();redraw=true};
let controls;
const magnify=scale=>controls?.zoom(1/scale);
$('plus').onclick=()=>magnify(1.3);$('minus').onclick=()=>magnify(1/1.3);$('reset').onclick=reset;
function steer(){
 controls=sceneControls(T,canvas,{camera,centre:target,root:()=>plant.scene,
  scale:k=>{const next=Math.max(.65,Math.min(zoom/k,26)),done=zoom/next;zoom=next;return done},
  turn:(dx,dy)=>{yaw-=dx*.009;tilt=Math.min(1.56,Math.max(.03,tilt+dy*.008));redraw=true},
  unit:()=>(camera.top-camera.bottom)/canvas.clientHeight,changed:()=>{redraw=true},home:reset})
}
window.onhashchange=()=>show(location.hash.slice(1));
show(location.hash.slice(1));play();

function frame(){
 const aspect=canvas.clientWidth/canvas.clientHeight;
 const [,,,,,w,h]=framing();
 const height=Math.max(w/aspect,h)/zoom;
 camera.top=height/2;camera.bottom=-height/2;camera.right=height*aspect/2;camera.left=-camera.right;
 camera.updateProjectionMatrix();
 const dist=selected==='plant'?360:Math.max(35,Math.max(w,h)*1.6);
 camera.position.set(Math.sin(yaw)*Math.cos(tilt),Math.sin(tilt),Math.cos(yaw)*Math.cos(tilt))
   .multiplyScalar(dist).add(target);
 camera.lookAt(target);camera.updateMatrixWorld();
 if(selected==='plant')for(const {b,x,y,z} of pins){
   const v=new T.Vector3(x,y,z).project(camera);
   b.hidden=Math.abs(v.x)>.9||Math.abs(v.y)>.82||zoom<.9;
   b.style.left=(1+v.x)*50+'%';b.style.top=(1-v.y)*50+'%'
 }
}
function resize(){
 renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);redraw=true
}
function boot(){
 renderer=new T.WebGLRenderer({canvas,antialias:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
 camera=new T.OrthographicCamera(-1,1,1,-1,.1,900);
 plant=createPlant(T);steer();
 new ResizeObserver(resize).observe(canvas);resize();
 $('notice').hidden=true;
 let previous=0,t=0;
 function tick(now){
   requestAnimationFrame(tick);
   if(document.hidden){previous=now;return}
   const dt=now-previous;
   if(!redraw&&(!playing||dt<32))return;
   if(playing)t+=Math.min(.06,dt/1000);
   previous=now;
   plant.update(t,release,selected==='dispatch');
   if(redraw)frame();
   renderer.render(plant.scene,camera);
   redraw=false
 }
 requestAnimationFrame(tick)
}
try{boot()}catch(error){
 console.error(error);
 $('notice').textContent='The 3D model needs WebGL. You can still explore each process below.';
 $('pins').replaceChildren();$('play').hidden=$('hold').hidden=true;
 $('hold').disabled=true
}
