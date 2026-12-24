import {createJoint} from './section-joint.js';
import {createSection} from './section-scene.js';
import {sections,clipSeconds,clipTime} from './section-cameras.js';
import {mountBanks} from './tbm-banks.js';
import {beats as baseBeats,duration as baseDuration,shotAt as baseShot,sequence,reuseView} from './mallon-story.js';
import {gumpiLoop} from './straddie-start.js';
import {islandMap,mallonRoute,yardVariant} from './mallon-route.js';
import {connectTrialLinks,trialHref,yardContext,yardRunKey} from './mallon-links.js';
import {mountConsole} from './tbm-console.js';
import {controller} from './tbm-gamepad.js';
import {instruments,instrumentFrame} from './tbm-instruments.js';
import {trace} from './tunnel-plan.js';
import {createTunnel} from './mallon-tunnel.js';
import {createTransfer} from './mallon-transfer.js';
import {createErector} from './mallon-erector.js';
import {createDock} from './mallon-dock.js';
import {design,linerOrder} from './mallon-production.js';
import {yardSettings,readLaunchOrder,yardLoop} from './mallon-preview.js';
import {defaultDig} from './tunnel-concept.js';
import {sceneTools} from './scene-tools.js';

const beats=[...baseBeats,...sections.map((_,i)=>baseDuration+i*clipSeconds)];
const duration=baseDuration+sections.length*clipSeconds;
const shotAt=t=>t<baseDuration?baseShot(t):Math.min(beats.length-1,baseBeats.length+Math.floor((t-baseDuration)/clipSeconds));
const $=id=>document.getElementById(id),url=new URL(location.href);
const pad=n=>String(n).padStart(2,'0');
const {south,linked,choice}=yardContext(url.searchParams);
connectTrialLinks(url);
if(south){
 document.querySelector('.kicker').textContent='Mallon North · Reference simulation for South';
 $('yard').textContent='Back to South';
 $('reuse').textContent='North reuse';
 $('ledger').textContent='South yard ledger'
}
if(south||!linked)$('wash').textContent='See the wash plant on the North entry layout →';
$('about').onclick=()=>$('info').showModal();
function study(){
 // The yard cameras show North. Keep South's order for the return links only.
 const route=south?mallonRoute(window.THREE,gumpiLoop(),'central'):mallonRoute(window.THREE,yardLoop(),choice);
 const settings=yardSettings(new URLSearchParams(south?'':location.hash.slice(1)));
 if(!south)try{
   const key=yardRunKey(false,linked,yardVariant(route),location.hash);
   const book=JSON.parse(localStorage.getItem(key));
   const d=book.pilot[book.chosen[0]].d;
   if(!book.cleared&&d.inner>0&&d.pieces<=12&&d.pieces>=3&&design(d).rings>0)
     return {d,label:'Saved yard trial'}
 }catch{}
 const base={...defaultDig,machines:1,metres:settings.metres||trace(window.THREE,route).length,diameter:settings.diameter||islandMap().dig.diameter};
 const d=readLaunchOrder(base,settings)||linerOrder({...base,diameter:defaultDig.diameter},1.524);
 return {d,label:'Example lining'}
}
function boot(){
 const T=window.THREE,{d,label}=study(),p=design(d);
 const screen=$('screen'),renderer=new T.WebGLRenderer({canvas:screen,antialias:true,alpha:false});
 const views=[],camera=new T.PerspectiveCamera(55,16/9,.012,250);
 const tunnel=createTunnel(T,d,p),handover=createTransfer(T,d,p);
 const axial=createJoint($('axial'));
 const dock=createDock(T);
 const shots=sequence(tunnel,createErector(T,d,p),dock,reuseView(T,d),d);
 shots.push(...sections);
 let section;
 const angles={
   5:[...handover.cameras.map((v,i)=>({...v,set:handover,id:i?'transfer':'machine',label:i?'Handover':'Machine belt'})),{...shots[5],id:'tunnel',label:'Tunnel belt'}],
   7:[{...shots[7],id:'underside',label:'From below'},{...tunnel.side,set:tunnel,id:'side',label:'Side view'}],
   9:[{...shots[9],id:'bridge',label:'Transfer bridge'},{...dock.wide,set:dock,id:'plant',label:'Wash to truck'}]
 };
 let selected=null,shown=null;
 function angleFor(){
   if(!angles[current])return views[current];
   const list=angles[current];
   if(tour)return list[Math.min(list.length-1,Math.max(0,Math.floor((elapsed-beats[current])/4)))];
   return list.find(v=>v.id===selected)||list.find(v=>v.name===views[current].name)
 }
 function caption(){
   const v=angleFor();
   if(v===shown)return;
   shown=v;
   $('axial').hidden=!v.clip?.joint;
   $('title').textContent=v.name;$('detail').textContent=(tour&&v.copy)||v.description;
   $('extension').hidden=current!==5&&current!==7;
   $('wash').hidden=current<9||current>12;
   $('cycle').hidden=!v.clip&&(current<1||current>4);
   const stage=current===1?'delivery':'lining';
   $('cycle').textContent=v.clip?'Inspect this stage in the side cutaway →':'Watch the EV unload and the ring close →';
   $('cycle').href=trialHref('tbm-section.html?stage='+stage,url);
   const group=$('belt-views');
   group.hidden=!angles[current];
   if(group.dataset.camera!==String(current)){
     group.dataset.camera=current;
     group.replaceChildren();
     for(const item of angles[current]||[]){
       const btn=document.createElement('button');btn.textContent=item.label;
       btn.onclick=()=>select(current,false,item.id);group.append(btn)
     }
   }
   Array.from(group.children).forEach((btn,i)=>btn.setAttribute('aria-pressed',String(angles[current][i]===v)))
 }
 const readouts=instruments($('cutter'),$('hydraulics'),$('trend'));
 const showConsole=mountConsole($('signals'));
 const count=Math.max(1,Math.min(32,Math.trunc(d.machines)||1));
 let machine=Math.min(count,Math.max(1,parseInt(url.searchParams.get('tbm'),10)||1)),lastStatus=-1;
 const stations=[];
 const machineLabel=()=>count>1?'TBM '+pad(machine):'TBM';
 const phase=i=>(i-1)*3.27;
 const gamepad=controller(id=>{
   if((id==='zoom'||id==='reset')&&wall)return;
   if(id==='zoom'&&zoom>=3)id='reset';
   $(id).click()
 },active=>$('padInfo').hidden=!active);
 const example='Cut diameter '+fmtNum(d.diameter)+' m · Dry density '+fmtNum(d.density)+' t/m³. ';
 function fmtNum(n){return Number(n.toFixed(3))}
 const fmt=n=>Number(n.toFixed(3));
 $('model').textContent=label+' · '+fmt(d.inner)+' m clear · '+p.pieces+' segments per ring';
 $('motion').textContent=example+'Illustrative movement in the bore uses '+fmt(d.inSpeed??1)+' m/s for the carrier and '+fmt(d.outSpeed??1.5)+' m/s for the belt. Unloading and surface transfer repeat independently of the production run.';
 const queued=new Set();
 let tour=!url.searchParams.has('camera'),wall=false,zoom=1,shape=16/9,current=0,elapsed=0,last=0,frameAt=-1e6,thumbAt=-1e6,
   playing=!matchMedia('(prefers-reduced-motion: reduce)').matches,refresh=true,turn=0;
 if(count>1){
   $('machines').hidden=false;
   for(let i=1;i<=count;i++){
     const button=document.createElement('button'),meter=document.createElement('span');
     button.append('TBM '+pad(i),meter);button.setAttribute('aria-pressed',String(i===machine));
     button.onclick=()=>{
       machine=i;url.searchParams.set('tbm',String(i));history.replaceState(null,'',url);
       stations.forEach(({button},j)=>button.setAttribute('aria-pressed',String(machine===j+1)));
       annotate();refresh=true
     };
     stations.push({button,meter});$('machines').append(button)
   }
 }
 function annotate(){
   $('tag').textContent=(views[current]?.clip?'Cutaway':current>=9?'Yard':machineLabel())+' · Cam '+pad(current+1);
   $('signals-title').textContent=count>1?machineLabel()+' signals':'Machine signals'
 }
 for(const v of shots){
   const i=views.length,button=document.createElement('button');
   button.className='cam';
   const tile=document.createElement('canvas'),b=document.createElement('b'),span=document.createElement('span');
   tile.width=352;tile.height=198;tile.setAttribute('aria-hidden','true');
   b.textContent=pad(i+1);span.textContent=v.name;
   button.append(tile,b,span);button.onclick=()=>{select(i);if(wall)toggleWall();if(innerWidth<=1000)$('monitor').scrollIntoView({block:'nearest'})};
   $('angles').append(button);
   views.push({...v,button,ctx:tile.getContext('2d')});queued.add(i)
 }
 const banks=mountBanks($('angles'));
 const windowStart=()=>!tour&&views[current].clip?beats[current]:0;
 const windowSize=()=>tour?duration:views[current].clip?clipSeconds:baseDuration;
 function select(n,automatic=false,angle=null){
   if(!automatic)tour=false;
   current=(n+views.length)%views.length;zoom=1;
   selected=angle;shown=null;
   $('seek').max=windowSize();
   caption();
   $('tour').setAttribute('aria-pressed',String(tour));$('tour').textContent=tour?'Restart tour':'Play tour';
   banks(current,wall);annotate();
   views.forEach(({button},i)=>button.setAttribute('aria-pressed',String(i===current)));
   if(!automatic){
     const idx=angles[current]?.findIndex(v=>v===angleFor())??0;
      elapsed=beats[current]+idx*4+.05;
      if(angle)url.searchParams.set('belt',angle);else url.searchParams.delete('belt');
     views.forEach((_,i)=>queued.add(i));
     url.searchParams.set('camera',current+1);history.replaceState(null,'',url)
   }
   refresh=true
 }
 function toggleWall(){
   wall=!wall;banks(current,wall);$('desk').classList.toggle('wall',wall);
   $('wall').setAttribute('aria-pressed',String(wall));
   $('wall').textContent=wall?'Single view':'Camera wall';
   $('zoom').hidden=$('reset').hidden=wall;
   if(wall)url.searchParams.set('view','wall');else url.searchParams.delete('view');
   history.replaceState(null,'',url);
   views.forEach((_,i)=>queued.add(i));
   resize()
 }
 function playback(active){
   playing=active;
   $('state').textContent=active?'Simulation':'Paused';
   $('play').textContent=active?'Pause':'Play';
   if(!active)views.forEach((_,i)=>queued.add(i));
   refresh=true
 }
 $('wall').onclick=toggleWall;
 $('tour').onclick=()=>{
   tour=true;elapsed=0;select(0,true);playback(true);
   url.searchParams.delete('camera');url.searchParams.delete('belt');history.replaceState(null,'',url);
   if(wall)toggleWall()
 };
 $('play').onclick=()=>{if(elapsed>=windowStart()+windowSize()){
   elapsed=windowStart();if(tour)select(0,true)
 }playback(!playing)};
 $('seek').oninput=e=>{elapsed=windowStart()+Number(e.target.value);if(tour)select(shotAt(elapsed),true);playback(false);views.forEach((_,i)=>queued.add(i))};
 $('zoom').onclick=()=>{zoom=Math.min(3,zoom+.5);refresh=true};
 $('reset').onclick=()=>{zoom=1;refresh=true};
 $('next').onclick=()=>select(current+1);$('prev').onclick=()=>select(current-1);
 document.addEventListener('keydown',e=>{
   if($('info').open||e.target.tagName==='INPUT'||e.ctrlKey||e.altKey||e.metaKey)return;
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();select(current+(e.key==='ArrowLeft'?-1:1))}
 });
 function resize(){
   // A tall phone screen gets a taller picture. The small previews stay 16:9.
   const wide=screen.clientWidth||$('monitor').clientWidth;shape=screen.clientHeight?wide/screen.clientHeight:16/9;
   const w=Math.max(352,Math.round(Math.min(1760,Math.max(1,devicePixelRatio)*wide)/16)*16);
   renderer.setSize(w,Math.max(198,Math.round(w/shape)),false);refresh=true
 }
 function draw(v,large){
   const width=large?screen.width:352,height=large?screen.height:198;
   renderer.setViewport(0,0,width,height);
   renderer.setScissor(0,0,width,height);renderer.setScissorTest(true);
   if(v.clip){
     section??=createSection(T,renderer);
     const clock=large&&!tour&&elapsed===windowStart()+windowSize()?v.clip.to:clipTime(v.clip,elapsed-baseDuration);
     const info=section.draw(clock,{push:'tandem',clip:v.clip,yaw:v.clip.yaw,open:true,zoom:large?zoom:1},large?shape:16/9);
     if(large){
       if(v.clip.joint)axial(info.op.joint,info.tool.stroke,'tandem');
       const target=trialHref('tbm-section.html?at='+clock.toFixed(2)+'&inspect='+v.clip.area,url);
       if($('cycle').getAttribute('href')!==target)$('cycle').setAttribute('href',target)
     }
     if(!large)v.ctx.drawImage(screen,0,screen.height-height,width,height,0,0,width,height);
     return
   }
   // Move the delivery camera down the bore to meet the carrier at its cue.
   // All views of a machine must see the same pose at the same replay time.
   const offset=v.name==='Segment delivery'?Math.min(9,(d.inSpeed??1)*beats[1]*3.6576/d.inner):0;
   camera.position.set(v.eye[0],v.eye[1],v.eye[2]-offset);
   camera.lookAt(v.target[0],v.target[1],v.target[2]-offset);
   // In a narrow picture, open the lens a little and let the sides go a little.
   camera.aspect=large?shape:16/9;
   camera.fov=2*Math.atan(Math.tan(v.fov*Math.PI/360)*Math.sqrt(Math.max(1,16/9/camera.aspect)))*180/Math.PI;
   camera.zoom=large?zoom:1;camera.updateProjectionMatrix();
   v.set.update(elapsed,d.outSpeed!==0&&d.wetRate!==0);
   renderer.render(v.set.scene,camera);
   if(!large)v.ctx.drawImage(screen,0,screen.height-height,width,height,0,0,width,height)
 }
 function tick(now){
   requestAnimationFrame(tick);
   gamepad(!document.hidden&&document.hasFocus()&&!$('info').open);
   if(document.hidden||$('info').open){last=now;return}
   if(playing&&last){
     const linerCamera=current>=1&&current<=4;
     elapsed+=Math.min(.25,(now-last)/1000)*(linerCamera?.4:1);
     if(tour){
       if(elapsed>=duration){elapsed=duration;playback(false)}
       if(current!==shotAt(elapsed))select(shotAt(elapsed),true)
     }else if(elapsed>=windowStart()+windowSize())elapsed=windowStart()
   }
   last=now;
   if(!refresh&&!queued.size&&(!playing||now-frameAt<33))return;
   if(queued.size||playing&&now-thumbAt>(wall?30:180)){
     const count=wall?3:1;
     for(let j=0;j<count&&(queued.size||playing);j++){
     const i=queued.size?queued.values().next().value:turn++%views.length;
     queued.delete(i);draw(views[i],false);thumbAt=now
     }
   }
   caption();if(!wall)draw(shown,true);
   readouts(elapsed,refresh,phase(machine));showConsole(elapsed+phase(machine));
   if(refresh||Math.floor(elapsed*4)!==lastStatus){
     lastStatus=Math.floor(elapsed*4);
     stations.forEach(({meter},i)=>{
       const [face,hydraulic]=instrumentFrame(elapsed+phase(i+1)).levels;
       meter.textContent='Face '+face+' · Hydraulics '+hydraulic
     })
   }
   $('seek').value=elapsed-windowStart();$('time').textContent=Math.floor(elapsed-windowStart())+' s';
   $('reset').textContent=zoom+'×';$('zoom').disabled=zoom>=3;
   $('loading').hidden=true;frameAt=now;refresh=false
 }
 const tools=sceneTools($('deck'),{canvas:screen,about:'Tunnel machine cameras',changed:()=>refresh=true});
 tools.naming(false);
 new ResizeObserver(()=>{if(!wall)resize()}).observe(screen);
 const n=Number(url.searchParams.get('camera'));
 tour=!(Number.isInteger(n)&&n>=1&&n<=views.length);
 select(tour?0:n-1,tour,url.searchParams.get('belt'));playback(playing);
 if(url.searchParams.get('view')==='wall')toggleWall();else resize();
 requestAnimationFrame(tick)
}
try{boot()}catch(err){
 $('loading').textContent='The 3D views could not start. Check that WebGL is available or return to the yard.';
 console.error(err)
}
