import {areas,createInspector} from './section-inspect.js';
import {createSection} from './section-scene.js';
import {duration,stages} from './section-path.js';
import {patterns} from './cutterhead-library.js';
import {operation,pieces,start,trip,step,cycle,ringOffset,radiusMetres,stackCentre} from './section-cycle.js';
import {createJoint} from './section-joint.js';
import {bridgeExtra} from './cutterhead-train.js';
import {connectTrialLinks,yardContext} from './mallon-links.js';
import {sceneTools} from './scene-tools.js';

const $=id=>document.getElementById(id);
const canvas=$('canvas'),image=$('picture'),url=new URL(location.href);
let manualAngle=false,inspector;
function cameraFocus(){
 if(state.focus==='auto'){
   const op=operation(t);
   return op?(op.working?'lining':'ev'):'train'
 }
 return state.focus==='ev'&&!operation(t)?'train':state.focus
}
const push=$('push');
if(url.searchParams.get('push')==='nested')push.value='nested';
const state={push:push.value,focus:'auto',yaw:17,open:true};
const format=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
const delivery=start+trip*.68,lining=start+trip+step*2.66;
const jumps=[...stages.slice(0,2),{key:'drive',time:start-7},{key:'delivery',time:delivery},{key:'lining',time:lining},...stages.slice(3)];
const initial=url.searchParams.get('stage'),focus=url.searchParams.get('focus');
let t=jumps.find(st=>st.key===initial)?.time??(focus==='ev'?delivery:focus==='lining'?lining:0);
const playhead=Number(url.searchParams.get('at'));
if(url.searchParams.has('at')&&playhead>=0&&playhead<=duration)t=playhead;
let playing=false,stamp=0,aspect=2,dirty=true,drag=null;
if(['shield','belt','ev','lining','train'].includes(focus))state.focus=focus;
if(url.searchParams.get('open')==='0'){state.open=false;$('open').setAttribute('aria-pressed','false')}
connectTrialLinks(url);
if(yardContext(url.searchParams).south){
 $('control').textContent='24 cameras · North';
 $('yard').textContent='South launch'
}
const jump=jumps.map((stage,i)=>{
 const button=document.createElement('button');
 const titles=['Assembled','Launch','Drive','Delivery','Lining','Return','Cradle','Clear'];
 button.innerHTML='<b>0'+(i+1)+'</b> '+titles[i];
 button.onclick=()=>{
   select('auto');seek(stage.time);
   if(inspector?.active)inspector.focus(cameraFocus());
   url.searchParams.set('stage',stage.key);
   url.searchParams.delete('focus');history.replaceState(null,'',url)
 };
 $('stagebar').append(button);
 return button
});
for(const [key,name] of Object.entries(patterns))$('pattern').add(new Option(name,key));
$('pattern').value=Object.hasOwn(patterns,url.searchParams.get('head'))?url.searchParams.get('head'):'rollerCross';
function pause(){
 playing=false;stamp=0;$('play').textContent=t===duration?'↺ Replay':'▶ Play'
}
function play(){
 if(playing){pause();return}
 if(t===duration)t=0;
 url.searchParams.delete('stage');url.searchParams.delete('at');history.replaceState(null,'',url);
 playing=true;dirty=true;stamp=0;$('play').textContent='Ⅱ Pause'
}
function seek(time){url.searchParams.delete('at');t=Math.max(0,Math.min(duration,time));pause();dirty=true}
function select(focus){
 state.focus=focus;dirty=true;
 for(const button of $('focus').children)button.setAttribute('aria-pressed',String(focus===button.dataset.focus))
}
$('play').onclick=play;
$('restart').onclick=()=>jump[0].click();
$('time').max=duration;
$('time').oninput=()=>seek(+$('time').value);
$('time').onchange=()=>{url.searchParams.set('at',t.toFixed(2));history.replaceState(null,'',url)};
for(const button of $('focus').children)button.onclick=()=>{
 const lens=button.dataset.focus;
 if(lens==='ev'&&!operation(t))seek(delivery);
 if(lens==='lining'&&!operation(t)?.working)seek(lining);
 select(lens);
 url.searchParams.set('at',t.toFixed(2));
 url.searchParams.set('focus',state.focus);history.replaceState(null,'',url)
};
select(state.focus);
$('open').onclick=()=>{
 state.open=!state.open;$('open').setAttribute('aria-pressed',String(state.open));dirty=true
};
const tools=sceneTools($('viewer'),{canvas,about:'Tunnel machine cutaway',from:$('stagebar'),changed:()=>dirty=true});
function turn(angle,manual=true){
 manualAngle=manual;
 $('yaw').value=angle;state.yaw=+$('yaw').value;dirty=true
}
$('yaw').oninput=()=>turn(+$('yaw').value);
$('reset').onclick=()=>{
 turn(17,false);select('auto');url.searchParams.delete('focus');history.replaceState(null,'',url)
};
canvas.onpointerdown=e=>{
 if(inspector?.active)return;
 canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,yaw:state.yaw}
};
canvas.onpointermove=e=>{if(!inspector?.active&&drag)turn(drag.yaw+(drag.x-e.clientX)*.18)};
canvas.onlostpointercapture=()=>drag=null;
canvas.onkeydown=e=>{
 if(e.key===' ')play();
 else if(e.key==='ArrowRight'||e.key==='ArrowLeft')seek(t+(e.key==='ArrowRight'?.25:-.25));
 else return;
 e.preventDefault()
};
document.addEventListener('visibilitychange',()=>stamp=0);
const pins=Array.from({length:6},()=>{
 const el=document.createElement('span');el.className='pin';$('pins').append(el);return el
});
function annotate({s,op,tool,project},focus){
 const w=image.clientWidth,h=image.clientHeight;
 const detail=focus==='shield',belt=focus==='belt',small=w<670;
 const ev=focus==='ev'&&op,lining=focus==='lining';
 const off=op?s-op.u:0;
 const id=op?'EV 0'+op.id:'';
 const list=inspector.view?.tags??(focus==='ev'&&!op?[]:ev?
  [[id,off,-.66,.33,1],...(op.onboard?[['Stack A',off-stackCentre,-.13,.2],['Stack B',off+stackCentre,-.13,.2]].slice(op.onboard<=3?1:0):[])]:
  lining?[['Slew bearing',2.14,.52,.42],['Thrust legs',1.73,-.64,.54,1],
    op?.working&&op.phase<.435?['Hoist',ringOffset-tool.hoist.x,.25,.32]:
      ['Pickup shoe',ringOffset-tool.x,(-tool.r+.15)*Math.cos(tool.angle),tool.r*Math.sin(tool.angle),1],
    op&&[op.onboard?'Precast segments':'Carrier',off+stackCentre,op?.onboard?-.21:-.64,.32,1]]:
  detail?[['Cutterhead',.04,.41,.48],state.open?['Drive motors',.78,-.26,.55,1]:['Shield',1.35,-.08,.98,1],['Transfer screw',3.64,.38,.05],['Ring erector',2.05,-.57,.32,1]]:
  belt?[['Machine belt',9.48+bridgeExtra,.56,.25],['Power',10.73+bridgeExtra,.19,.5,1],['Discharge',12.37+bridgeExtra,.52,.13],...(s>14.6?[['Tunnel belt',13.7+bridgeExtra,.55,.15,1]]:[])]:
  [['Cutterhead',.08,.51,.4],['Shield',1.24,-.72,.55,1],['Transfer screw',3.67,.42,.07],op?[id,off,-.65,.39,1]:['Hydraulics',6.61+bridgeExtra,.08,.45,1],['Machine belt',8.6+bridgeExtra,.56,.25],['Power',10.89+bridgeExtra,.14,.52,1]]);
 const crowded=small||Math.abs(inspector.view?.yaw??state.yaw)>32;
 const boxes=[],busy=tools.blocked(),hidden=inspector.view?.hidden;
 const excluded=label=>{
   if(!hidden?.size)return false;
   if(/Slew|Pickup/.test(label))return hidden.has('rotor');
   if(/Thrust|Cylinder/.test(label))return hidden.has('thrust');
   if(/Hoist|Trolley|Saddle/.test(label))return hidden.has('hoist');
   if(/EV |Carrier|Stack|Precast/.test(label))return hidden.has('ev');
   if(/Hydraulics|Power|Switchgear|Service reel|Pump|Reservoir|Accumulators/.test(label))return hidden.has('gantries');
   if(/belt|Discharge/.test(label))return hidden.has('belts');
   if(/ring/.test(label))return hidden.has('lining');
   if(label==='Cradle')return hidden.has('cradles');
   return label!=='Study zone'&&hidden.has('drive')
 };
 for(const [i,el] of pins.entries()){
   const item=focus==='train'&&i===1&&(s<.1||s>=79.96)?['Cradle',1.37,-.79,1.06,1]:list[i];
   if(!tools.names||!item||excluded(item[0])||(crowded&&detail&&i===3)||(small&&focus==='train'&&(i===1||i===2||i===5))){el.hidden=true;continue}
   let [label,u,y,z,below]=item;
   if(label==='Thrust sleeve'){
     if(state.push==='tandem')label='Second cylinder bank';
     u='Thrust sleeves';y=tool.stroke.instance
   }
   if(label==='Thrust shoes'){u=label;y=tool.stroke.instance|1}
   if(label==='Cylinder barrel')u=state.push==='tandem'?.94:1.66;
   const q=project(u,y,z);
   el.hidden=false;
   if(el.textContent!==label)el.textContent=label;
   el.classList.toggle('below',!!below);
   const half=el.offsetWidth/2,hh=el.offsetHeight/2;
   const x=(1+q.x)*w/2,point=(1-q.y)*h/2;
   const reach=Math.min(h*.21,Math.max(34,w*(detail||belt?.078:.054)));
   const top=Math.min(h-hh-(inspector.active?(small?56:40):8),Math.max(hh+8,point+(below?1:-1)*(reach+hh)));
   const size=Math.abs(top-point)-hh;
   if((below?point>top:point<top)||point<0||point>h||q.clipped||x<half+4||x>w-half-4||size<8||boxes.some(([a,b,c])=>Math.abs(x-a)<half+b+8&&Math.abs(c-top)<hh*2+5)||busy.some(([l,t,r,b])=>x+half>l-4&&x-half<r+4&&top+hh>t-4&&top-hh<b+4)){
     el.hidden=true;continue
   }
   boxes.push([x,half,top]);
   el.style.left=x+'px';el.style.top=top+'px';el.style.setProperty('--lineH',size+'px')
 }
}
// The end view reads the same angles and item state as the 3D work face.
const jointView=createJoint($('joint'));
function inspect(time){
 select('auto');seek(time);
 if(inspector?.active&&['train','ev'].includes(inspector.view.area)&&operation(t)?.working)inspector.focus('lining');
 url.searchParams.delete('focus');
 url.searchParams.set('stage',operation(t)?.working?'lining':'delivery');
 url.searchParams.set('at',t.toFixed(2));history.replaceState(null,'',url)
}
function pieceTime(i,phase){
 return start+cycle*((operation(t)?.id??1)-1)+trip+(i+phase)*step
}
const segments=pieces.map(({name,angle,half},i)=>{
 const pt=(r,a)=>[r*Math.sin(a),r*Math.cos(a)].join(' ');
 const a=angle-half+.022,b=angle+half-.022;
 const arc=document.createElementNS('http://www.w3.org/2000/svg','path');
 arc.setAttribute('d','M'+pt(50,a)+' A50 50 0 0 0 '+pt(50,b)+' L'+pt(31,b)+' A31 31 0 0 1 '+pt(31,a)+'Z');
 $('endview').append(arc);
 const button=document.createElement('button');
 button.textContent=i+1;button.title=name;button.setAttribute('aria-label','Segment '+(i+1)+' · '+name);
 button.onclick=()=>inspect(pieceTime(i,.66));$('segments').append(button);
 return {arc,button}
});
for(const b of document.querySelectorAll('[data-trip]'))b.onclick=()=>inspect(delivery+(+b.dataset.trip-1)*cycle);
push.onchange=()=>{
 pause();state.push=push.value;dirty=true;
 url.searchParams.set('push',state.push);url.searchParams.set('at',t.toFixed(2));
 history.replaceState(null,'',url)
};
for(const [key,phase] of [['holdOld',.39],['openBay',.68],['seatNew',.88]]){
 $(key).onclick=()=>inspect(pieceTime(operation(t)?.i??0,phase))
}
function showStrokes({tool,op},focus){
 const review=inspector.active&&['lining','thrust','joint'].includes(focus);
 $('pushReview').hidden=!review;
 if(!review)return;
 const {outer,inner,firstLimit,secondLimit}=tool.stroke,tandem=state.push==='tandem';
 const metres=x=>(x*radiusMetres).toFixed(3);
 for(const [i,label,stroke,limit] of [[1,tandem?'Front':'Sleeve',outer,firstLimit],[2,tandem?'Rear':'Piston',inner,secondLimit],
   [3,'Total',outer+inner,firstLimit+secondLimit]]){
   change(i===3?'combined':'stage'+i,label+' '+metres(stroke)+' / '+metres(limit)+' m');
   const m=$('travel'+i);m.value=stroke/limit;m.setAttribute('aria-label',label+' extension')
 }
 if(focus==='thrust')change('systemCopy',tandem?
   'The front rams move the split gold rings. The blue cylinders between them drive the shoes. Two 1.70 m strokes give 3.40 m of travel. The machine advances 1.524 m per ring.':
   areas.thrust[5]);
 $('strokes').title=(op?.working?pieces[op.i].name:'Reference pair')+' · simulated travel / limit';
}
$('closeup').onclick=()=>inspect(pieceTime(operation(t).i,.82));
const change=(id,value)=>{if($(id).textContent!==value)$(id).textContent=value};
let lastCue;
function updateStory({stage,op,tool}){
 const chapter=op?(op.working?4:3):stage+(stage>2?2:0);
 if(lastCue!==chapter){
   jump.forEach((button,i)=>button.setAttribute('aria-pressed',String(chapter===i)));
   lastCue=chapter
 }
 $('work').hidden=!op;
 if(!op){
   change('name',stages[stage].title);change('story',stages[stage].copy);return
 }
 const {id,ring,i,placed,onboard,inHand,working,inbound,action}=op;
 change('car','EV 0'+id+'  ·  Ring '+ring);
 change('load',onboard+' aboard  /  '+Number(inHand)+' in transfer  /  '+placed+' fitted');
 change('name',working?pieces[i].name+' · '+action:action);
 change('story',inbound?'One battery carrier brings six curved segments in two stacks of three. It runs beneath the back-up gantries and stops under the erector.':
   !working?'The crown closes the ring. The empty EV reverses along the same lane. The next advance waits for the lane to clear.':
   op.phase<.435?'A folding hoist lifts the top segment off the EV. Its trolley follows two overhead rails to a saddle, sets the segment down and moves clear.':
   op.phase<.71?'A separate pickup pin engages the segment on the saddle. Paired slides draw it forward, clear of the installed panels. The bearing turns it into position.':
   'The shoes press the segment onto the locator pins. The bolt engages while the shoes hold it. Neighbouring shoes return as the joint closes.');
 for(const [j,{arc,button}] of segments.entries()){
   arc.setAttribute('fill',j<placed?'#8be6cf':j===i&&inHand?'#ffb762':'#3e5861');
   button.setAttribute('aria-pressed',String(working&&i===j));
   button.classList.toggle('done',j<placed)
 }
 for(const b of $('trips').querySelectorAll('[data-trip]'))b.setAttribute('aria-pressed',String(+b.dataset.trip===id));
 jointView(op.joint,tool.stroke,state.push)
}
function boot(){
 const T=window.THREE;
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,preserveDrawingBuffer:true});
 const scene=createSection(T,renderer);
 function resize(){
   const w=image.clientWidth,h=image.clientHeight;
   aspect=w/h;renderer.setPixelRatio(Math.min(2,devicePixelRatio));renderer.setSize(w,h,false);dirty=true
 }
 resize();
 new ResizeObserver(resize).observe(image);
 $('pattern').onchange=()=>{
   scene.pattern($('pattern').value);dirty=true;
   url.searchParams.set('head',$('pattern').value);history.replaceState(null,'',url)
 };
 if($('pattern').value!=='rollerCross')scene.pattern($('pattern').value);
 inspector=createInspector(T,canvas,scene,{
   pause,invalidate:()=>dirty=true,
   current:()=>({area:cameraFocus(),yaw:state.yaw}),
   save:(area,pose)=>{
     if(pose)url.searchParams.set('pose',pose);
     else url.searchParams.delete('pose');
     if(state.open)url.searchParams.delete('open');else url.searchParams.set('open','0');
     url.searchParams.set('at',t.toFixed(2));
     if(area)url.searchParams.set('inspect',area);
     else url.searchParams.delete('inspect');
     history.replaceState(null,'',url);
     return url.href
   }
 });
 function frame(now){
   if(playing&&!document.hidden&&stamp){
     t=Math.min(duration,t+Math.min(.25,(now-stamp)/1000)*Number($('speed').value));
     if(t===duration)pause();
     dirty=true
   }
   stamp=now;
   if(dirty){
     dirty=false;
     const focus=inspector.view?.area??cameraFocus();
     if(!manualAngle&&!inspector.active){
       const angle=focus==='lining'?-30:17;
       if(angle!==state.yaw)turn(angle,false)
     }
     const info=scene.draw(t,{...state,focus,inspect:inspector.view},aspect);
     updateStory(info);showStrokes(info,focus);
     $('time').value=t;
     $('clock').textContent=format(t)+' / '+format(duration);
     annotate(info,focus)
   }
   requestAnimationFrame(frame)
 }
 const requested=url.searchParams.get('inspect');
 if(requested==='1'||Object.hasOwn(areas,requested))inspector.toggle(true,requested==='1'?cameraFocus():requested,url.searchParams.get('pose'));
 frame(performance.now());$('status').hidden=true
}
try{boot()}catch(e){
 console.error(e);
 $('status').textContent='The 3D replay could not start. Check WebGL and reload the page.'
}
