// One viewer for any 3D scene with a story to play. Give it the views, the
// steps and a scene, and it adds the camera, labels, play bar and controls.
// Pictures are drawn only when something moves, so an idle phone stays cool.
//
// `stops` adds a row of moments to jump to: [{at,text}]. The scene moves there.
// `toggles` adds switches beside Names, Key and Full screen: {key,text,on(),set(on)}.
// scene-tools.js draws those and lays everything out on a phone.
// `choices` are buttons in the play bar. One with `menu` is a list with an arrow each
// side instead, for many places in a row: options may hold groups, {group:{key:text}}.
// `wake(view)` runs before the story plays or a view opens, for a scene that can also
// stand still, like a place as it is today.
//
// A scene ("world") offers:
//   scene       a T.Group
//   set({t,clock,view,cut})   puts everything where it belongs at time t, 0 to 1
//   view(name,{room,aspect})  → {centre:[x,y,z],yaw,pitch,range}
//   pins        [{text,at,views,look,close,size,from,pick,when,label,tone}] with at a point or a
//               function. title replaces the "Go closer" tip. look is the exact thing named, size its radius in metres and
//               from:'side' suits a tall thing. scene-labels.js finds each label a seat.
//               A pin with pick() calls that instead of moving in. phone lists the
//               views that show it on a phone, where only a few names fit
// and may offer: key() → rows for the legend, as scene-tools.js describes,
// avoid(name) → [[point,size]], things no label should cover,
// caption(step) → words that replace the whole line under the scene,
// ride(name) → a moving point to stay with, tour [[time,view]],
// poster, the moment to stand still on until someone plays, so the scene opens on its best picture,
// mood(name) → {sky,fog,sun,fill}, sun:{target,size,from}, sunFor(name) → the same for one view,
// near, far and reach for a long scene, flat (true while a map is showing, so a drag slides it),
// grips() → spots a visitor can drag over the ground: [{key,kind,at,title,text,drag(x,z),drop(),step(dx,dz)}],
// tick(dt) → true while it still has something to finish, dispose(), photos:[[url,material or materials]], where url can be a function that
// paints a canvas, leafy, drawn().
import {sceneControls,seatZoom,hint} from './scene-controls.js'
import {sceneLabels} from './scene-labels.js'
import {sceneTools} from './scene-tools.js'

const {cos,sin,tan,max,min,abs,hypot,PI}=Math
const calm=()=>globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
export function scenePlayer(T,host,{about='3D model',views={},cuts=[],steps=[],seconds=70,play:playText='Play',choices=[],stops=[],toggles=[],online=true,onStep=()=>{},wake=()=>{},credit=''}={}){
 host.classList.add('yard3d')
 const button=(attr,key,text)=>'<button type="button" '+attr+'="'+key+'">'+text+'</button>'
 const choiceOf=(k,v)=>typeof v==='object'?'<optgroup label="'+k+'">'+Object.entries(v).map(e=>choiceOf(...e)).join('')+'</optgroup>':'<option value="'+k+'">'+v+'</option>',listed=o=>Object.entries(o).map(e=>choiceOf(...e)).join('')
 host.innerHTML='<canvas tabindex="0" role="img" aria-label="'+about+'. '+hint().replaceAll(' ·',',')+'. Arrow keys turn, plus and minus zoom."></canvas><div class="y3Pins"></div>'+
  '<div class="y3Views" role="group" aria-label="Choose a 3D view">'+Object.entries(views).map(([k,v])=>button('data-y3',k,v)).join('')+'</div>'+
  '<div class="y3Bar"><p class="y3Step" aria-live="polite"></p><div class="y3Row"><button type="button" class="y3Play"></button><input class="y3Time" type="range" min="0" max="1" step=".001" value="0" aria-label="Steps">'+
  choices.map(c=>c.menu?'<div class="y3Choice y3Menu" role="group" aria-label="'+c.label+'" data-choice="'+c.key+'"><button type="button" data-by="-1" aria-label="The one before">←</button><select aria-label="'+c.label+'">'+listed(c.options)+'</select><button type="button" data-by="1" aria-label="The next one">→</button></div>':'<div class="y3Choice" role="group" aria-label="'+c.label+'" data-choice="'+c.key+'">'+Object.entries(c.options).map(([k,v])=>button('data-value',k,c.short?.[k]?'<span class="y3Long">'+v+'</span><span class="y3Short">'+c.short[k]+'</span>':v)).join('')+'</div>').join('')+'</div>'+
  (stops.length?'<div class="y3Stops" role="group" aria-label="Jump to">'+stops.map((p,i)=>'<button type="button" data-stop="'+i+'"'+(p.title?' title="'+p.title+'"':'')+'>'+p.text+'</button>').join('')+'</div>':'')+'</div>'+
  (credit?'<p class="y3Credit">'+credit+'</p>':'')+'<p class="y3Wait" role="status">Building the 3D scene…</p>'
 const q=s=>host.querySelector(s),canvas=q('canvas'),pinBox=q('.y3Pins'),play=q('.y3Play'),slider=q('.y3Time'),caption=q('.y3Step'),wait=q('.y3Wait')
 const tools=sceneTools(host,{canvas,about,toggles,lines:steps.map(([name,text],i)=>(i+1)+' · '+name+'. '+text),changed:()=>{dirty=true;kick()}})
 const renderer=new T.WebGLRenderer({canvas,antialias:true}),small=min(innerWidth,innerHeight)<700
 renderer.setPixelRatio(min(devicePixelRatio||1,small?1.5:1.75));renderer.localClippingEnabled=true
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,1,1400),sky=new T.Color(0x0b2530)
 // Fog is always on, usually too thin to see, so going under water is only a
 // change of colour and never a wait for new shaders.
 scene.background=sky;scene.fog=new T.FogExp2(0x0b2530,1e-6)
 const fill=new T.HemisphereLight(0xe9f4ff,0x8b8267,1.7),sun=new T.DirectionalLight(0xfff0d2,2.6),soft=new T.DirectionalLight(0xbfe6ff,.7)
 sun.castShadow=true;sun.shadow.mapSize.set(small?1536:2048,small?1536:2048);sun.shadow.bias=-.0004;sun.shadow.normalBias=.1;scene.add(fill,sun,sun.target,soft,soft.target)
 let world=null,view=Object.keys(views)[0],t=0,clock=0,playing=false,guided=false,dirty=true,frame=0,last=0,step=-1,rode=null,flight=null,travel=null,stop=null,moved=false,fresh=true
 let yaw=0,pitch=.6,range=90
 const centre=new T.Vector3(),pins=[],{free}=tools
 const goal=name=>{const aspect=(canvas.clientWidth||1)/(canvas.clientHeight||1);return world.view(name,{...free(),aspect})}
 // Views are framed for a wide screen. A tall one steps back to fit.
 const fit=p=>p.range*(p.fixed?1:max(.86/free().room,1.35/((canvas.clientWidth||1)/(canvas.clientHeight||1))))
 function preset(glide=false){
  if(!world)return
  moved=false
  aim(world.sunFor?.(view)||world.sun)
  const p=goal(view),to={c:new T.Vector3(...p.centre),yaw:p.yaw,pitch:p.pitch,range:fit(p)};rode=null
  if(glide&&!calm()){
   while(to.yaw-yaw>PI)to.yaw-=2*PI;while(to.yaw-yaw<-PI)to.yaw+=2*PI
   flight={from:{c:centre.clone(),yaw,pitch,range},to,k:0}
  }else{flight=null;centre.copy(to.c);({yaw,pitch,range}=to)}
  dirty=true
 }
 // A long scene lights only the part in view, so shadows stay sharp.
 // `from` is where the sun stands. A scene can match it to its photo.
 function aim({target=[0,0,0],size=62,from=world?.sun?.from||[-46,118,-74]}={}){
  const [x,y,z]=target,k=max(1,size/110)
  Object.assign(sun.shadow.camera,{left:-size,right:size,top:size,bottom:-size,near:10,far:330*k});sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.1*max(1,k*.7)
  sun.target.position.set(x,y,z);sun.position.set(x+from[0]*k,y+from[1]*k,z+from[2]*k);soft.target.position.set(x,y,z);soft.position.set(x+50,y+46,z+76);renderer.shadowMap.needsUpdate=true
 }
 function mood(){
  const m=world?.mood?.(view)||{};sky.set(m.sky??0x0b2530);scene.fog.color.set(m.fog?.[0]??0x0b2530);scene.fog.density=m.fog?.[1]??1e-6;fill.intensity=m.fill??1.7;sun.intensity=m.sun??2.6
 }
 function choose(name,{glide=false,keep=false,stay=false}={}){
  if(!views[name])return
  view=name;if(!keep)guided=false
  for(const b of host.querySelectorAll('[data-y3]'))b.setAttribute('aria-pressed',b.dataset.y3===view)
  tools.view(view)
  const near=world?.start?.[name];if(near!==undefined&&!playing&&!keep&&(t<near[0]||t>near[1])){fresh=false;t=near[0];clock=t*seconds;label()}
  mood();if(stay){aim(world?.sunFor?.(view)||world?.sun);dirty=true}else preset(glide);pose();kick()
 }
 function pose(){
  if(!world)return
  world.set({t:fresh&&world.poster||t,clock,view,cut:cuts.includes(view)})
  const now=max(0,steps.findIndex(s=>t<s[3]||s[3]===1)),[name,text]=steps[now]
  const line=world.caption?.(now)||(stops.length?name+' · ':(now+1)+' · '+name+'. ')+(world.says?.(now)||text)
  if(caption.textContent!==line)caption.textContent=line
  slider.value=t;slider.setAttribute('aria-valuetext',name)
  if(stops.length){mark();tools.year(String(world.state?.year??name))}
  tools.key(world.key?.())
  if(now!==step){step=now;onStep(now)}
  const due=playing&&guided&&world.tour?.filter(k=>t>=k[0]).at(-1)?.[1]
  if(due&&due!==stop){stop=due;if(due!==view){choose(due,{glide:true,keep:true});return}}
  const at=world.ride?.(view);if(at){if(rode&&!flight){centre.x+=at[0]-rode[0];centre.y+=at[1]-rode[1];centre.z+=at[2]-rode[2]}else if(rode&&flight)flight.to.c.add(new T.Vector3(at[0]-rode[0],at[1]-rode[1],at[2]-rode[2]));rode=at}
  renderer.shadowMap.needsUpdate=true;dirty=true
 }
 // The chosen stop stays in view in its own row, and never scrolls the page.
 const row=q('.y3Stops')
 let marked=-1
 function mark(){
  const i=near();if(i===marked)return
  marked=i;for(const [k,b] of [...row.children].entries())b.setAttribute('aria-pressed',k===i)
  const b=row.children[i];row.scrollTo?.({left:b.offsetLeft-(row.clientWidth-b.offsetWidth)/2,behavior:calm()?'auto':'smooth'})
 }
 // Move through time to a moment, rather than jump there.
 function go(to){
  playing=fresh=false;label();if(calm()||abs(to-t)<1e-6){t=to;clock=t*seconds;pose();kick();return}
  travel={from:t,to,k:0,long:min(3.2,.9+abs(to-t)*4)};kick()
 }
 if(row)row.onclick=e=>{const b=e.target.closest('[data-stop]');if(b&&world)go(stops[b.dataset.stop].at)}
 const v=new T.Vector3(),spot=p=>typeof p==='function'?p():p,labels=sceneLabels(T,pinBox,camera)
 function place(){
  const edge=free(),blocked=tools.blocked(),seen=[]
  seatZoom(host,edge)
  // Labels never sit behind a button, the key or the photo credit. A phone has room
  // for a few names, and for numbers you can tap.
  for(const p of pins){
   const at=tools.names&&(!tools.phone||!p.phone||p.phone.includes(view))&&(!p.views||p.views.includes(view))&&(!p.when||p.when())&&spot(p.at)
   if(!at){p.b.hidden=true;continue}
   if(p.label){const text=p.label();if(p.b.textContent!==text)p.b.textContent=text}
   const look=p.look&&spot(p.look);seen.push({b:p.b,spot:look||at,seat:look&&at,close:p.close,size:p.size,from:p.from})
  }
  placeGrips()
  labels.place(seen,{most:tools.phone?4:99,w:canvas.clientWidth,h:canvas.clientHeight,top:edge.top+3,low:edge.low+6,blocked,avoid:world?.avoid?.(view)||[]})
 }
 // --- Spots to drag ---------------------------------------------------------------------
 // Each one is a real button, so arrow keys work too. Where they crowd together, the
 // one nearest the finger moves, not whichever is on top.
 const gripBox=document.createElement('div'),gripAt=new Map();gripBox.className='y3Grips';pinBox.after(gripBox)
 let held=null
 function placeGrips(){
  const list=world?.grips?.()||[],keys=new Set(list.map(g=>g.key)),w=canvas.clientWidth,h=canvas.clientHeight
  for(const [k,g] of gripAt)if(!keys.has(k)){g.b.remove();gripAt.delete(k)}
  for(const g of list){
   let q=gripAt.get(g.key)
   if(!q){const b=document.createElement('button');b.type='button';b.dataset.grip=g.key;b.innerHTML='<i></i>';gripBox.append(b);gripAt.set(g.key,q={b})}
   Object.assign(q,{g});q.b.className='y3Grip '+g.kind;if(q.b.title!==g.title){q.b.title=g.title;q.b.setAttribute('aria-label',g.title)}
   if(q.b.firstChild.textContent!==(g.text||''))q.b.firstChild.textContent=g.text||''
   v.set(...g.at).project(camera);q.x=(v.x+1)*w/2;q.y=(1-v.y)*h/2;q.b.hidden=v.z>1||q.x<-20||q.y<-20||q.x>w+20||q.y>h+20;q.b.style.left=q.x.toFixed(1)+'px';q.b.style.top=q.y.toFixed(1)+'px'
  }
 }
 // The point on the ground under a spot on the screen, at one height.
 function under(x,y,high){
  v.set(x/canvas.clientWidth*2-1,1-y/canvas.clientHeight*2,.5).unproject(camera).sub(camera.position).normalize()
  const far=(high-camera.position.y)/v.y;return far>0?[camera.position.x+v.x*far,camera.position.z+v.z*far]:null
 }
 gripBox.onpointerdown=e=>{
  const box=canvas.getBoundingClientRect(),x=e.clientX-box.left,y=e.clientY-box.top
  const q=[...gripAt.values()].filter(q=>!q.b.hidden).sort((a,b)=>hypot(a.x-x,a.y-y)-hypot(b.x-x,b.y-y))[0];if(!q)return
  e.preventDefault();e.stopPropagation();q.b.focus({preventScroll:true});gripBox.setPointerCapture(e.pointerId);held={q,id:e.pointerId,dx:q.x-x,dy:q.y-y,box};q.b.dataset.held=''
 }
 gripBox.onpointermove=e=>{
  if(held?.id!==e.pointerId)return
  e.stopPropagation();const p=under(e.clientX-held.box.left+held.dx,e.clientY-held.box.top+held.dy,held.q.g.at[1]);if(p){held.moved=true;held.q.g.drag(...p);pose();kick()}
 }
 gripBox.onpointerup=gripBox.onpointercancel=e=>{if(held?.id!==e.pointerId)return;const {q,moved}=held;held=null;delete q.b.dataset.held;if(moved){q.g.drop();pose();kick()}}
 gripBox.onkeydown=e=>{
  const q=gripAt.get(e.target.dataset?.grip),by={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!q||!by)return
  // Arrow keys follow the screen, whichever way the map is turned.
  e.preventDefault();e.stopPropagation();const s=e.shiftKey?25:5,c=cos(yaw+PI/2),n=sin(yaw+PI/2),[a,b]=by;q.g.step((-c*a+cos(yaw)*b)*s,(-n*a+sin(yaw)*b)*s);pose();kick()
 }
 function draw(){
  dirty=false
  const c=cos(pitch),{top,low}=free(),w=canvas.clientWidth,h=canvas.clientHeight
  camera.position.set(centre.x+cos(yaw)*c*range,centre.y+sin(pitch)*range,centre.z+sin(yaw)*c*range)
  camera.near=max(.05,min(world?.near||1,range*.02));camera.setViewOffset(w,h,0,(low-top)/2,w,h);camera.lookAt(centre);camera.updateMatrixWorld();renderer.render(scene,camera);place()
 }
 function tick(now){
  frame=0
  if(!host.isConnected||!canvas.clientWidth){playing=false;label();return}
  // Thirty pictures a second is plenty on a phone.
  if((playing||flight||travel)&&small&&now-last<30){frame=requestAnimationFrame(tick);return}
  const dt=min(.1,(now-last)/1000||0);last=now
  if(playing){t=min(1,t+dt/seconds);clock+=dt;if(t>=1){playing=false;label()}pose()}
  if(flight){
   flight.k=min(1,flight.k+dt/1.5);const e=flight.k**2*(3-2*flight.k),{from,to}=flight
   centre.lerpVectors(from.c,to.c,e);yaw=from.yaw+(to.yaw-from.yaw)*e;pitch=from.pitch+(to.pitch-from.pitch)*e;range=from.range*(to.range/from.range)**e
   if(flight.k===1)flight=null;dirty=true
  }
  if(travel){
   travel.k=min(1,travel.k+dt/travel.long);const e=travel.k**2*(3-2*travel.k);t=travel.from+(travel.to-travel.from)*e;clock+=dt
   if(travel.k===1){t=travel.to;clock=t*seconds;travel=null;label()}pose()
  }
  // A scene can have its own change to finish, like one picture fading into another.
  const busy=world?.tick?.(dt);if(busy)dirty=true
  if(dirty)draw()
  if(playing||flight||travel||busy)frame=requestAnimationFrame(tick)
 }
 function kick(){if(!frame){last=performance.now();frame=requestAnimationFrame(tick)}}
 function label(){play.textContent=playing?'Pause':t>=1?'Play again':t>0?'Continue':playText;play.dataset.on=playing}
 play.onclick=()=>{
  if(!world)return
  if(!playing)wake()
  playing=!playing;fresh=false;travel=null
  if(playing){guided=true;stop=null;if(t>=1)t=0;step=-1}
  label();kick()
 }
 slider.oninput=()=>{wake();playing=fresh=false;travel=null;t=slider.valueAsNumber;clock=t*seconds;label();pose();kick()}
 // With fixed moments, letting go settles on the nearest one and an arrow key
 // moves to the next.
 const near=()=>stops.reduce((a,p,i)=>abs(p.at-t)<abs(stops[a].at-t)?i:a,0)
 if(stops.length){
  slider.onpointerup=()=>setTimeout(()=>go(stops[near()].at))
  slider.onkeydown=e=>{const by={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[e.key];if(!by)return;e.preventDefault();go(stops[max(0,min(stops.length-1,near()+by))].at)}
 }
 for(const b of host.querySelectorAll('[data-y3]'))b.onclick=()=>{wake(b.dataset.y3);choose(b.dataset.y3,{glide:true})}
 const menuOf=key=>q('[data-choice="'+key+'"] select')
 const press=(key,value)=>{
  const menu=menuOf(key);if(menu){menu.value=value;const [a,b]=menu.parentNode.querySelectorAll('button');a.disabled=menu.selectedIndex<1;b.disabled=menu.selectedIndex>menu.options.length-2;return}
  for(const b of host.querySelectorAll('[data-choice="'+key+'"] button'))b.setAttribute('aria-pressed',b.dataset.value===value)
 }
 for(const c of choices){
  const take=value=>{press(c.key,value);c.pick(value);if(world){pose();if(c.look)choose(c.look,{glide:true});kick()}},menu=c.menu&&menuOf(c.key)
  press(c.key,c.value);if(menu)menu.onchange=()=>take(menu.value)
  q('[data-choice="'+c.key+'"]').onclick=e=>{const b=e.target.closest('button');if(!b)return;take(menu?menu.options[menu.selectedIndex+Number(b.dataset.by)].value:b.dataset.value)}
 }
 const controls=sceneControls(T,canvas,{camera,centre,root:()=>world?.scene,active:()=>!!world,skip:m=>world?.leafy?.test(m.name),buttons:host,
  // The first touch takes the camera from the guided tour.
  start:()=>{guided=false;flight=null;moved=true},
  scale:k=>{const next=max(1.1,min(world?.reach||460,range*k)),done=next/range;range=next;return done},
  // A flat map moves under your finger. Anything else turns.
  pans:()=>!!world?.flat,
  turn:(dx,dy)=>{yaw+=dx*.007;pitch=max(world?.lowest?.(view)??(cuts.includes(view)?-.35:.04),min(1.54,pitch+dy*.006));dirty=true;kick()},
  unit:()=>2*range*tan(camera.fov*PI/360)/(canvas.clientHeight||1),
  changed:()=>{dirty=true;kick()},home:()=>{preset(true);kick()}})
 const resize=()=>{
  const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return
  const was=camera.aspect;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()
  // A new shape frames the view again, unless the visitor has chosen their own.
  if(abs(was-camera.aspect)>.05&&!moved)preset();dirty=true;kick()
 }
 const watch=new ResizeObserver(resize);watch.observe(canvas)
 function clear(){
  if(!world)return
  scene.remove(world.scene);const seen=new Set()
  world.scene.traverse(o=>{if(!o.isMesh)return;o.geometry.dispose();for(const m of [].concat(o.material))if(!seen.has(m)){seen.add(m);m.map?.dispose();m.normalMap?.dispose();m.dispose()}if(o.isInstancedMesh)o.dispose()})
  world.dispose?.()
  world=null;pins.length=0;labels.clear();held=null;for(const {b} of gripAt.values())b.remove();gripAt.clear()
 }
 // `stay` keeps the camera where the visitor left it.
 function show(next,{at=0,look,stay=false}={}){
  clear();world=next;scene.add(world.scene);t=at;clock=t*seconds;playing=false;fresh=!at;step=-1
  world.scene.traverse(o=>{if(o.isMesh)for(const m of [].concat(o.material))if(m.clippingPlanes?.length)m.clipShadows=true})
  camera.far=world.far||1400;aim(world.sun)
  for(const p of world.pins||[]){
   const b=document.createElement('button');b.type='button';b.textContent=p.text||'';b.hidden=true;b.className='y3Look';b.title=p.title||'Go closer';if(p.title)b.setAttribute('aria-label',p.title);if(p.tone)b.style.borderColor=p.tone
   b.onclick=()=>{guided=false;if(p.pick)return p.pick();v.set(...spot(p.look||p.at));controls.fly(v.clone(),min(1,(p.close||14)/range))};pinBox.append(b);pins.push({b,...p})
  }
  if(online)for(const [url,skin] of world.photos||[]){
   const wear=map=>{
    if(world!==next)return map.dispose()
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=min(8,renderer.capabilities.getMaxAnisotropy());for(const s of [].concat(skin)){s.map=map;s.color.set(0xffffff);s.needsUpdate=true}dirty=true;kick()
   }
   if(typeof url==='function')url().then(c=>wear(new T.CanvasTexture(c))).catch(console.error);else new T.TextureLoader().load(url,wear)
  }
  wait.hidden=true;label();choose(look&&views[look]?look:view,{stay})
 }
 // Turn or tilt from wherever the visitor is now.
 function glideTo(to){
  const goal={c:to.centre?new T.Vector3(...to.centre):centre.clone(),yaw:to.yaw??yaw,pitch:to.pitch??pitch,range:to.range??range};rode=null
  while(goal.yaw-yaw>PI)goal.yaw-=2*PI;while(goal.yaw-yaw<-PI)goal.yaw+=2*PI
  if(calm()){centre.copy(goal.c);({yaw,pitch,range}=goal)}else flight={from:{c:centre.clone(),yaw,pitch,range},to:goal,k:0}
  dirty=true;kick()
 }
 return {show,choose,go,glideTo,busy(text='Building the 3D scene…'){wait.textContent=text;wait.hidden=false},press,
  // Fill a menu again, for a list that can grow or shrink.
  menu(key,options,value){menuOf(key).innerHTML=listed(options);press(key,value)},stop(){playing=false;label()},refresh(){pose();kick()},
  get ready(){return !!world},get time(){return t},
  // True once the visitor has moved the camera away from the chosen view.
  get moved(){return moved},get camera(){return {centre:centre.toArray(),yaw,pitch,range}},get view(){return view},get world(){return world},get drawn(){const {triangles,calls}=renderer.info.render;return {triangles,calls}},
  // Checks and picture sheets can jump to an exact moment.
  seek(value,name){playing=fresh=false;travel=null;t=value;clock=t*seconds;if(name)choose(name,{keep:true});label();pose();flight=null;draw()},
  tools,
  dispose(){watch.disconnect();tools.dispose();controls.dispose();clear();renderer.dispose();host.replaceChildren()}}
}
