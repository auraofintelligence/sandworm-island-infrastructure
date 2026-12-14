import {createLaunch,launchCut} from './mallon-launch.js';
import {fits,spine} from './mallon-layout.js';
import {design,linerOrder} from './mallon-production.js?v=2';
import {ranges} from './tunnel-concept.js?v=production1';

const $=id=>document.getElementById(id);
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const headCount=drive=>drive==='both'?2:1;

export function yardSettings(args){
 const overrides={};
 for(const [key,[min,max,integer]] of Object.entries({
   ...ranges,metres:[.1,1e6],diameter:[1,6],yield:[0,100],machines:[...ranges.machines,true],
   pitch:[.2,2],bays:[1,22,true],reserve:[1,66,true],finishMin:[.01,1440],
   pick:[.01,1440],water:[0,1000],inSpeed:[0,100],outSpeed:[0,100],wetRate:[0,1e6],
   sandDose:[0,10],bulk:[.01,10],spacing:[0,1000],lead:[1,1e5],
   inner:[.5,6],outer:[.5,6],pieces:[3,12,true],curedDensity:[.01,12]
 })){
   const v=Number(args.get(key));
   if(key!=='method'&&args.get(key)?.trim()&&v>=min&&v<=max&&(!integer||Number.isInteger(v)))overrides[key]=v
 }
 return overrides
}

// The Studio supplies a trial, never a replacement for a saved production run.
export function readLaunchOrder(base,overrides,drive){
 const {pitch,inner,outer,pieces,...settings}=overrides;
 const machines=overrides.machines??(drive?headCount(drive):base.machines);
 const d=linerOrder({...base,machines},pitch);
 if(!d)return null;
 Object.assign(d,settings);
 d.closest=settings.lead==null;
 d.width=pitch??d.width;
 d.reserve=Math.min(d.reserve,d.bays*3);
 const trial={...d,inner:inner??d.inner,outer:outer??d.outer,pieces:pieces??d.pieces};
 try{design(trial);return trial}catch{return d}
}

export function startLaunch(book,d){
 // A reload should resume the same launch, never a warmed-up yard example.
 // Match the whole order because the launch direction can change drive count.
 const order=JSON.stringify(d);
 const existing=book.pilot.findIndex(run=>run.launch&&JSON.stringify(run.d)===order);
 book.chosen[0]=existing<0?book.pilot.push({d,t:0,launch:true})-1:existing;
 book.cleared=false
}

export function launchPreview(T,{scene,dirty,focus,inventory,newRun}){
 const slots=[new T.Vector4(),new T.Vector4()];
 const cutBounds=new T.Vector3(launchCut.minX,launchCut.maxX,launchCut.halfWidth);
 const requested=new URLSearchParams(location.search).get('drive');
 const menu=$('heads'),slider=$('dive'),roll=$('roll');
 let machines=[],playing=false,wide=false,position,turn=0,progress=0,active=false,production;
 function showCount(){
   const count=headCount(menu.value);
   $('machineNote').textContent='Production paused · '+production+' machine'+(production===1?'':'s')+'.';
   $('matchHeads').hidden=count===production;
   $('matchHeads').textContent='Use a separate run with '+count+' machine'+(count===1?'':'s')
 }
 $('matchHeads').onclick=()=>newRun(headCount(menu.value));
 function shade(shader){
   shader.uniforms.ramps={value:slots};
   shader.uniforms.rampBounds={value:cutBounds};
   shader.fragmentShader='uniform vec4 ramps[2];uniform vec3 rampBounds;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
     for(int i=0;i<2;i++){
       vec4 r=ramps[i];
       vec2 rel=yardXZ-r.xy;
       float x=dot(rel,vec2(r.z,-r.w));
       float z=dot(rel,r.wz);
       if(x>rampBounds.x && x<rampBounds.y && abs(z)<rampBounds.z)discard;
     }`);
 }
 function reset(cfg,width,hub){
   for(const m of machines){
     const assets=new Set();
     m.group.traverse(o=>{
       if(o.isInstancedMesh)o.dispose();
       if(o.geometry)assets.add(o.geometry);
       if(o.material)assets.add(o.material)
     });
     for(const obj of assets)obj.dispose();
     scene.remove(m.group)
   }
   machines=[];position=hub;
   if(!menu.dataset.ready){
     menu.value=['forward','reverse','both'].includes(requested)?requested:cfg.machines>1?'both':'forward';
     menu.dataset.ready='yes'
   }
   production=cfg.machines;showCount();
   // Illustrative staging space beside the mould banks. Keep the underground
   // station and transfer point fixed while experimenting with the apron.
   $('padEast').value=spine(cfg.bays).width+5;
   $('padNorth').value=$('padAngle').value=slider.value=0;progress=0;wide=false;
   for(let i=0;i<2;i++){
     const m=createLaunch(T,{...cfg,width});
     m.group.visible=false;scene.add(m.group);machines.push(m)
   }
 }
 function update(){
   if(!position)return;
   const x=position[0]+clamp(+$('padEast').value,-240,240),z=position[1]-clamp(+$('padNorth').value,-240,240);
   const angle=+$('padAngle').value;
   $('degrees').value=angle+'°';
   turn=(menu.value==='reverse'?-90:90)*Math.PI/180-angle*Math.PI/180;
   const dual=menu.value==='both';
   let outside=false;
   for(let i=0;i<2;i++){
     const m=machines[i],r=turn+i*Math.PI,c=Math.cos(r),s=Math.sin(r);
     slots[i].set(0,0,0,0);
     if(!m)continue;
     m.group.visible=active&&(i===0||dual);
     if(!m.group.visible)continue;
     m.group.position.set(x,0,z);m.group.rotation.y=r;
     m.update(progress);
     if(m.cutOpen)slots[i].set(x,z,c,s);
     for(const d of [0,20,55])for(const side of [-6,6]){
       if(!fits(x-d*c+side*s,z+d*s+side*c,0,0))outside=true
     }
   }
   $('padNote').textContent=outside?'Part of this trial extends beyond the study area.':'The outline is approximate. Clearances are untested.';
   $('launchStep').textContent=progress<.4?'Assemble the machine':progress<.7?'Roll onto the ramp':progress<1?'Dive and fit the walls':'First rings in place';
   $('toMap').href='tunnel-studio.html?start=straddie&service=excavate&drive='+menu.value;
   $('overview').textContent=wide?'Follow cutter':'Wide view';
   roll.textContent=playing?'Pause':progress===1?'Replay':'Play';
   dirty()
 }
 function camera(){
   const m=machines[0],mid=m.group.position.clone();
   if(wide){
     if(menu.value!=='both')mid.add(new T.Vector3(-26*Math.cos(turn),0,26*Math.sin(turn)));
     return [mid.x,0,mid.z,turn,.95,menu.value==='both'?93:62]
   }
   const p=m.focus.clone().applyQuaternion(m.group.quaternion).add(mid);
   return [p.x,p.y,p.z,turn-.55,.51+.44*clamp((progress-.54)/.32,0,1),23]
 }
 function show(enabled){
   active=enabled;playing=false;
   $('launchPanel').hidden=!active;
   document.body.classList.toggle('launching',active);
   update()
 }
 function tick(elapsed){
   if(!active||!playing)return;
   progress=Math.min(1,progress+elapsed/20);
   if(progress===1)playing=false;
   slider.value=Math.round(progress*1000);update()
 }
 roll.onclick=()=>{
   if(progress===1)progress=0;
   playing=!playing;update()
 };
 slider.oninput=()=>{playing=false;progress=+slider.value/1000;update();focus()};
 $('overview').onclick=()=>{wide=!wide;update();focus()};
 for(const id of ['padNorth','padEast','padAngle','heads'])$(id).oninput=()=>{
   playing=false;wide=true;showCount();update();focus()
 };
 $('toStock').onclick=()=>{playing=false;update();inventory()};
 return {reset,shade,show,tick,camera,get playing(){return playing},get active(){return active}}
}
