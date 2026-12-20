import {createLaunch,launchCut} from './mallon-launch.js?v=lot2';
import {mallonDatum} from './mallon-route.js?v=lot2';
import {trace} from './tunnel-plan.js';
import {northSite,centralSite,southSite} from './mallon-layout.js?v=lot2';
import {fitsRect} from './mallon-campus.js?v=7';
import {islandDraft} from './island-draft.js';
import {gumpiLoop} from './straddie-start.js?v=12';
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
   pick:[.01,1440],water:[0,1000],inSpeed:[0,100],outSpeed:[0,100],wetRate:[0,1e6],washRate:[.001,1e6],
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

// Only a route-sized order should follow a map edit. Keep explicit Studio
// orders and manual lengths intact. Translate the origin under a fixed hub.
export function revisedOrder(d,exit,metres,explicit,comparison){
 if(!d.campusLayout)return null;
 const follows=!explicit&&(d.followLoop??comparison);
 const resize=follows&&Math.abs(d.metres-metres)>.01;
 const move=d.exit.some((v,i)=>Math.abs(v-exit[i])>.01);
 if(!resize&&!move)return null;
 const offset=move?d.offset.map((v,i)=>v+d.exit[i]-exit[i]):d.offset;
 return {...d,metres:resize?metres:d.metres,followLoop:follows,exit,offset,enableAt:0}
}

export function startLaunch(book,d){
 // A reload should resume the same launch, never a warmed-up yard example.
 // Match the whole order because the launch direction can change drive count.
 const order=JSON.stringify(d);
 const existing=book.pilot.findIndex(run=>run.launch&&JSON.stringify(run.d)===order);
 book.chosen[0]=existing<0?book.pilot.push({d,t:0,launch:true})-1:existing;
 book.cleared=false
}

export function yardLoop(storage){
 try{
   const saved=islandDraft(storage??window.localStorage)?.lines.find(l=>l.name==='Dunwich'&&l.loop&&l.points.some(p=>p.name.startsWith('Mallon')));
   if(saved)return saved
 }catch{} // Protected storage or an unreadable draft leaves the published map intact.
 return gumpiLoop()
}

export function railOffsets(T,route,angle,distance){
 const index=route.points.findIndex(p=>p.name.startsWith('Mallon Street'));
 if(index<0)return null;
 const {anchors,sample,length}=trace(T,route),a=anchors[index];
 if(length<=distance*2)return null;
 const c=Math.cos(angle),s=Math.sin(angle);
 const ends=[-1,1].map(sign=>{
   const p=sample((a.at+sign*distance+length)%length),dx=p.x-a.x,dz=p.z-a.z;
   return {along:dz*s-dx*c,offset:Math.abs(dx*s+dz*c)}
 }).sort((u,v)=>v.along-u.along);
 return {forward:ends[0].offset.toFixed(1),reverse:ends[1].offset.toFixed(1)}
}

export function launchPreview(T,{scene,dirty,focus,inventory,newRun,checkPads,south=false,storage,route=yardLoop(storage),alignment='original',variant=alignment,mapped}){
 const parcel=south?southSite:variant==='central'?centralSite:northSite;
 // Use the same launch datum for the comparison view and the saved yard,
 // including the revision where the rails meet at the stop itself.
 const length=-launchCut.minX;
 const start=mapped??mallonDatum(T,route,south),datum=[start.x,start.z];
 // The hand-placed guides describe a curve, whereas assembly rails are
 // straight. Show its cross-track offset without moving any route handle.
 const offsets=variant==='shared-north'&&!south?railOffsets(T,route,start.turn,length):null;
 const padKey='sandworm.launch.v1.'+(south?'south':'north')+(variant==='original'?'':'.'+variant);
 const slots=[new T.Vector4(),new T.Vector4()];
 const cutBounds=new T.Vector4(),diveCurve=new T.Vector3();
 const requested=new URLSearchParams(location.search).get('drive');
 const menu=$('heads'),slider=$('dive'),roll=$('roll');
 if(south&&menu.options){
   for(const o of Array.from(menu.options)){
     if(o.value==='both')o.remove();
     if(o.value==='reverse'&&variant!=='south')o.textContent='One · towards Mallon North'
   }
 }
 if(!south&&variant==='both'&&menu.options){
   for(const o of Array.from(menu.options))if(o.value==='forward')o.textContent='One · via Mallon South'
 }
 let machines=[],playing=false,wide=false,position,turn=0,progress=0,active=false,staged=false,production;
 let section=false,roofOpen=true,stageProgress=.4,stageOpen=0,linked=null,priorDrive;
 const padInputs=['padNorth','padEast','padAngle','heads'];
 const forward=Array.from(menu.options??[]).find(o=>o.value==='forward'),forwardTitle=forward?.textContent;
 function pose(m,t,open){
   m.setShed(open);m.update(t)
 }
 function place(x,z,angle){
   $('padEast').value=clamp(x-position[0],-240,240).toFixed(2);
   $('padNorth').value=clamp(position[1]-z,-240,240).toFixed(2);
   $('padAngle').value=angle
 }
 function pivot(){
   return [position[0]+clamp(+$('padEast').value,-240,240),position[1]-clamp(+$('padNorth').value,-240,240)]
 }
 function remember(){
   const [x,z]=pivot();
   // Save offsets from the mapped axis, independent of the factory hub.
   try{(storage??window.localStorage).setItem(padKey,JSON.stringify([x-datum[0],z-datum[1],+$('padAngle').value]))}catch{}
 }
 function restore(){
   try{
     const [dx,dz,angle]=JSON.parse((storage??window.localStorage).getItem(padKey));
     if([dx,dz,angle].every(Number.isFinite)&&Math.abs(angle)<=180)return place(datum[0]+dx,datum[1]+dz,angle)
   }catch{}
   place(...datum,0)
 }
 function alignPad(){
   if(!position||linked)return;
   playing=false;
   try{(storage??window.localStorage).removeItem(padKey)}catch{}
   place(...datum,0);update()
 }
 function turnPad(angle){
   if(!position||linked||!Number.isFinite(angle))return;
   playing=false;$('padAngle').value=clamp(angle,-180,180);
   remember();update()
 }
 function movePad(x,z){
   if(!position||linked||!Number.isFinite(x)||!Number.isFinite(z))return;
   const {turn}=pad(),offset=south||menu.value==='both'?0:length/2;
   playing=false;
   place(x+offset*Math.cos(turn),z-offset*Math.sin(turn),+$('padAngle').value);
   remember();update()
 }
 function showCount(){
   const count=headCount(menu.value);
   $('machineNote').textContent='Production paused · '+production+' machine'+(production===1?'':'s')+'.';
   $('matchHeads').hidden=!!linked||count===production;
   $('matchHeads').textContent='Use a separate run with '+count+' machine'+(count===1?'':'s')
 }
 $('matchHeads').onclick=()=>newRun(headCount(menu.value));
 function shade(shader){
   shader.uniforms.ramps={value:slots};
   shader.uniforms.rampBounds={value:cutBounds};
   shader.uniforms.diveCurve={value:diveCurve};
   shader.fragmentShader='uniform vec4 ramps[2];uniform vec4 rampBounds;uniform vec3 diveCurve;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
     for(int i=0;i<2;i++){
       vec4 r=ramps[i];
       vec2 delta=yardXZ-r.xy;
       float x=-dot(delta,vec2(r.z,-r.w));
       float z=dot(delta,r.wz);
       if(x>rampBounds.x && x<rampBounds.y && abs(z)<rampBounds.z){
         float dx=x-diveCurve.x;
         float sn=min(dx,diveCurve.z)/diveCurve.y;
         float c=sqrt(1.-sn*sn);
         float h=rampBounds.w-diveCurve.y*(1.-c)-max(0.,dx-diveCurve.z)*sn/c;
         float rise=max(0.,h*c);
         if(z*z+rise*rise<rampBounds.z*rampBounds.z)discard;
       }
     }`);
 }
 function expose(i,m){
   // The production view, scrubber and growth chapters share the same
   // aperture. Both drives use the same diameter and progress.
   if(!m.cutOpen){slots[i].set(0,0,0,0);return}
   const {x,z}=m.group.position,r=m.group.rotation.y;
   slots[i].set(x,z,Math.cos(r),Math.sin(r));
   const c=m.cut;
   cutBounds.set(c.start,c.end,c.radius,c.axis);
   diveCurve.set(-launchCut.maxX,c.curveRadius,c.bendEnd)
 }
 function reset(cfg,width,hub,linkedPad=null){
   for(const m of machines){
     const assets=new Set();
     m.group.traverse(o=>{
       if(o.isInstancedMesh)o.dispose();
       if(o.geometry)assets.add(o.geometry);
       if(o.material)assets.add(o.material);
       if(o.material?.map)assets.add(o.material.map)
     });
     for(const obj of assets)obj.dispose();
     scene.remove(m.group)
   }
   machines=[];position=hub;section=false;
   for(const slot of slots)slot.set(0,0,0,0);
   if(!menu.dataset.ready){
     menu.value=south?(requested==='reverse'?'reverse':'forward'):
       ['forward','reverse','both'].includes(requested)?requested:cfg.machines>1?'both':'forward';
     menu.dataset.ready='yes'
   }
   // The linked layout supplies the exact rear rail end, even at South.
   // Keep any free-placement trial intact for when the link is removed.
   if(!linked)priorDrive=menu.value;
   linked=linkedPad;
   menu.value=linked?'forward':priorDrive;
   if(forward)forward.textContent=linked?'One · first drive':forwardTitle;
   for(const id of [...padInputs,'padReset'])$(id).disabled=!!linked;
   if(linked){
     const trim=mappedYaw()-linked.angle;
     place(linked.x,linked.z,Math.atan2(Math.sin(trim),Math.cos(trim))*180/Math.PI)
   }else restore();
   production=cfg.machines;showCount();
   slider.value=0;progress=0;wide=false;
   for(let i=0;i<(south||linked?1:2);i++){
     const m=createLaunch(T,{...cfg,width});
     m.group.visible=false;scene.add(m.group);machines.push(m)
   }
 }
 function mappedYaw(){return start.turn}
 function pad(mapped=false){
   if(linked)return {x:linked.x,z:linked.z,reverse:false,turn:linked.angle};
   if(!mapped&&!position)return null;
   const [x,z]=mapped?datum:pivot();
   const reverse=!mapped&&menu.value==='reverse';
   const turn=(mappedYaw())-(reverse?Math.PI:0)-(mapped?0:+$('padAngle').value)*Math.PI/180;
   const offset=south?length/2:0;
   return {x:x+offset*Math.cos(turn),z:z-offset*Math.sin(turn),reverse,turn}
 }
 function footprints(mapped=false){
   if(!mapped&&!position)return [];
   const {x,z,turn}=pad(mapped),w=length,count=south||linked?1:mapped?2:headCount(menu.value);
   return Array.from({length:count},(_,i)=>{
     const angle=turn+i*Math.PI;
     return {x:x-w/2*Math.cos(angle),z:z+w/2*Math.sin(angle),w,d:12,angle}
   })
 }
 function update(){
   if(!position)return;
   const {x,z,turn:heading}=pad();
   const angle=+$('padAngle').value;
   $('degrees').value=angle+'°';
   // Local −X heads towards QUAMPI. A zero trim follows the station axis.
   turn=heading;
   const dual=!linked&&menu.value==='both';
   const beds=active||staged?footprints():[];
   const reason=(active||staged)&&checkPads?.(beds);
   if(reason){
     playing=false;
     if(section){section=false;machines[0].setSection(false)}
   }
   roll.disabled=slider.disabled=!!reason;
   // A recessed boundary can cut through a rail bed between sample points.
   const outside=beds.some(({x,z,w,d,angle})=>!fitsRect(parcel,{x,z,width:w,depth:d,angle}));
   for(let i=0;i<2;i++){
     const m=machines[i],r=turn+i*Math.PI;
     slots[i].set(0,0,0,0);
     if(!m)continue;
     m.group.visible=(active||staged)&&!reason&&(i===0||dual);
     m.group.position.set(x,0,z);m.group.rotation.y=r;
     if(!m.group.visible)continue;
     pose(m,active?progress:stageProgress,active?+roofOpen:stageOpen);
     expose(i,m);
   }
   const [px,pz]=pivot(),offset=Math.hypot(px-datum[0],pz-datum[1]);
   const aligned=offset<.008&&!angle;
   const bearing=offset=>((270-turn*180/Math.PI+offset+360)%360).toFixed(1)+'°';
   const bend=offsets&&(aligned||linked)?' · Curve offset at '+length+' m ≈ '+(dual?offsets.forward+' / '+offsets.reverse:offsets[menu.value])+' m':'';
   $('padNote').textContent=reason||((linked?'Linked first drive':aligned?(south?'Mallon South · Dunwich loop':'Mallon loop axis'):'Manual alignment · '+offset.toFixed(1)+' m from start')+' · '+bearing(0)+(dual?' / '+bearing(180):'')+bend+
     (outside?' · Part of this trial extends beyond the study area.':''));
   $('launchStep').textContent=reason?'Check launch clearance':progress<.4?'Assemble on launch rails':
     !machines[0].cutOpen?'Roll to first contact':!machines[0].rings?'Cut the entry':
     machines[0].rings+' rings behind the shield';
   const studio=$('studioMap');
   if(studio?.href){
     const next=new URL(studio.href);
     next.searchParams.set('drive',menu.value);studio.href=next.href;
     next.searchParams.set('start','straddie');
     $('toMap').href=next.href
   }else $('toMap').href='tunnel-studio.html?start=straddie&service=excavate&drive='+menu.value+(south?'&site=south':'&site=north')+(alignment==='original'?'':'&alignment='+alignment);
   $('canopy').textContent=roofOpen?'Show roof':'Open roof';
   $('canopy').setAttribute?.('aria-pressed',String(roofOpen));
   $('relocation').textContent=reason?'Held for clearance':linked||aligned?'Same rails · 0 m cross-yard transfer':'Same rails · Off the mapped line';
   $('overview').textContent=wide?'Follow cutter':'Wide view';
   roll.textContent=playing?'Pause':progress===1?'Replay':'Play';
   dirty()
 }
 function setSection(enabled){
   const next=Boolean(enabled&&active&&machines[0]?.group.visible);
   wide=false;
   if(next===section)return;
   section=next;
   machines[0].setSection(next);dirty()
 }
 function camera(){
   const m=machines[0],mid=m.group.position.clone();
   if(section){
     // Keep the same first drive in view in either direction. Follow its
     // moving middle so both the cutting wheel and the tail stay visible.
     const p=wide?new T.Vector3(-27,1.35,0):m.focus.clone();
     if(!wide)p.y+=.25;
     p.applyQuaternion(m.group.quaternion).add(mid);
     return [p.x,p.y,p.z,turn,.064,wide?59:31]
   }
   if(wide){
     if(menu.value!=='both')mid.add(new T.Vector3(-26*Math.cos(turn),0,26*Math.sin(turn)));
     return [mid.x,0,mid.z,turn,.95,menu.value==='both'?119:62]
   }
   const p=m.focus.clone().applyQuaternion(m.group.quaternion).add(mid);
   const assembling=1-clamp((progress-.4)/.23,0,1);
   p.lerp(new T.Vector3(launchCut.maxX/2,2.3,0).applyQuaternion(m.group.quaternion).add(mid),assembling);
   return [p.x,p.y,p.z,turn-.55,.45+.08*assembling+.59*clamp((progress-.54)/.32,0,1),37+2*assembling]
 }
 function show(enabled,showStatic=false,open=0){
   stageOpen=open;stageProgress=.4;
   if(!enabled)setSection(false);
   active=enabled;staged=showStatic;playing=false;
   $('launchPanel').hidden=!active;
   document.body.classList.toggle('launching',active);
   update()
 }
 function cue(t){
   progress=clamp(t,0,1);slider.value=Math.round(progress*1000);
   wide=false;roofOpen=true;playing=false
 }
 function illustrate(t,open){
   if(!staged||active)return;
   if(t===stageProgress&&open===stageOpen)return;
   stageProgress=t;stageOpen=open;
   for(const [i,m] of machines.entries()){
     if(!m.group.visible)continue;
     pose(m,t,open);
     expose(i,m)
   }
 }
 $('canopy').onclick=()=>{roofOpen=!roofOpen;update()};
 function tick(elapsed){
   if(!active||!playing)return;
   progress=Math.min(1,progress+elapsed/52);
   if(progress===1)playing=false;
   slider.value=Math.round(progress*1000);update()
 }
 roll.onclick=()=>{
   if(progress===1)progress=0;
   playing=!playing;update()
 };
 slider.oninput=()=>{playing=false;progress=+slider.value/1000;update();focus()};
 $('overview').onclick=()=>{wide=!wide;update();focus()};
 if($('padReset'))$('padReset').onclick=()=>{wide=true;alignPad();focus()};
 for(const id of padInputs)$(id).oninput=()=>{
   if(linked){menu.value='forward';return}
   playing=false;wide=true;showCount();if(id!=='heads')remember();update();focus()
 };
 $('toStock').onclick=()=>{playing=false;update();inventory()};
 return {reset,shade,show,cue,illustrate,tick,camera,setSection,get section(){return section},movePad,turnPad,alignPad,get spoil(){return machines[0]?.spoil},get progress(){return progress},get pad(){return pad()},get mappedPad(){return pad(true)},
   get footprints(){return footprints()},get reserve(){return footprints(true)},
   get linked(){return !!linked},get playing(){return playing},get active(){return active}}
}
