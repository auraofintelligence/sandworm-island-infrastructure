// Viewer for the Amity yards. Mount it in any box and pass a plan. Pictures
// are drawn only when something moves, so an idle phone stays cool.
import {createYard} from './amity-yard-3d.js'
import {steps,liftPose,buildStep} from './launch-lift.js'
import {direction,turn} from './yard-launcher.js'
import {sceneControls,seatZoom,hint} from './scene-controls.js'

const views={yard:'Whole yard',cast:'Segments',lift:'The lift',cut:'Cutaway',tunnel:'In the tunnel',top:'From above'}
const opened=['cut','tunnel']
export const seconds=72
export function yardViewer(T,host,{names={},onPick=()=>{},online=true}={}){
 host.classList.add('yard3d')
 host.innerHTML='<canvas tabindex="0" role="img" aria-label="3D model of the possible yard. '+hint().replaceAll(' ·',',')+'. Arrow keys turn, plus and minus zoom."></canvas><div class="y3Pins"></div>'+
  '<div class="y3Views" role="group" aria-label="Choose a 3D view">'+Object.entries(views).map(([k,v])=>'<button type="button" data-y3="'+k+'">'+v+'</button>').join('')+'</div>'+
  '<div class="y3Bar"><p class="y3Step" aria-live="polite"></p><div class="y3Row"><button type="button" class="y3Play">Play launch</button><input class="y3Time" type="range" min="0" max="1" step=".002" value="0" aria-label="Launch steps"><button type="button" class="y3Sink" aria-pressed="false">Future: self-sinking deck</button></div></div><p class="y3Wait" role="status">Building the 3D yard…</p>'
 const q=s=>host.querySelector(s),canvas=q('canvas'),pinBox=q('.y3Pins'),play=q('.y3Play'),slider=q('.y3Time'),sink=q('.y3Sink'),caption=q('.y3Step'),wait=q('.y3Wait')
 const renderer=new T.WebGLRenderer({canvas,antialias:true})
 const small=Math.min(innerWidth,innerHeight)<700
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,small?1.5:1.75))
 renderer.localClippingEnabled=true
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,1,900)
 scene.background=new T.Color(0x0b2530)
 scene.add(new T.HemisphereLight(0xe4f2ff,0x8b8267,1.75))
 const sun=new T.DirectionalLight(0xfff0d2,2.6);sun.castShadow=true
 sun.shadow.mapSize.set(small?1536:2048,small?1536:2048);sun.shadow.bias=-.0004;sun.shadow.normalBias=.12
 Object.assign(sun.shadow.camera,{left:-62,right:62,top:62,bottom:-62,near:10,far:280});scene.add(sun,sun.target)
 const fill=new T.DirectionalLight(0xbfe6ff,.8);scene.add(fill,fill.target)
 let yard,signature,view='yard',key,t=0,aim=0,from=0,playing=false,clock=0,dirty=true,frame=0,last=0,seenFace=null
 let yaw=0,pitch=.6,range=90
 const centre=new T.Vector3(),pins=[]
 // The part of the picture that the buttons and play bar leave free.
 function free(){
  const b=canvas.getBoundingClientRect(),h=b.height||1
  const top=Math.max(0,q('.y3Views').getBoundingClientRect().bottom-b.top),low=Math.max(0,b.bottom-q('.y3Bar').getBoundingClientRect().top)
  return {top,low,room:Math.max(.4,(h-top-low)/h)}
 }
 const drive=()=>yard.drives.find(d=>d.key===key)||yard.drives[0]
 function preset(){
  if(!yard)return
  const {origin:[x,,z],angle,side}=yard,d=drive(),{room}=free(),aspect=(canvas.clientWidth||1)/(canvas.clientHeight||1),tall=Math.max(.86/room,1.35/aspect)
  const [wx,wz]=yard.works.wash
  if(view==='yard'){const [cx,cz]=yard.works.cast;centre.set(x+(wx-x)*.3+(cx-x)*.36,-4,z+(wz-z)*.3+(cz-z)*.36);yaw=angle+side*1.9;pitch=.78;range=150*tall}
  else if(view==='cut'){centre.set(x+Math.cos(d.angle)*11,-7,z+Math.sin(d.angle)*11);yaw=d.angle+Math.PI/2;pitch=.15;range=80*tall}
  else if(view==='tunnel'){const wide=aspect>1?12.5:7.8;yaw=d.angle+Math.PI/2-.3;pitch=.13;range=Math.max(wide/aspect,4.2/room)*yard.r/.573;follow(true)}
  else if(view==='cast'){const [cx,cz]=yard.works.cast,[lx,lz]=yard.works.lane;centre.set((cx*.55+lx*.45),1,(cz*.55+lz*.45));yaw=angle+(yard.plan.flip>0?Math.PI+side*.5:-side*.5);pitch=.62;range=66*tall}
  else if(view==='lift'){centre.set(x,-1.5,z);yaw=angle+side*.95;pitch=.72;range=46*tall}
  else{centre.set(x+(wx-x)*.4,0,z+(wz-z)*.4);yaw=Math.PI/2;pitch=1.53;range=165*tall}
  dirty=true
 }
 // Stay with the back of the machine, where the wall is built.
 // Ride along by the distance it moved, so a close-up stays on its part.
 function follow(first){
  const d=drive(),c=Math.cos(d.angle),s=Math.sin(d.angle)
  if(first||seenFace===null){const at=yard.face-(canvas.clientWidth>canvas.clientHeight?4.6:3.5)*yard.r;centre.set(yard.origin[0]+c*at,-yard.depth+.3,yard.origin[2]+s*at)}
  else{const by=yard.face-seenFace;centre.x+=c*by;centre.z+=s*by}
  seenFace=yard.face
 }
 function choose(next){
  view=next
  // There is no tunnel to look into until the machine has built some.
  if(view==='tunnel'&&yard&&!playing&&t<steps[buildStep][2]){t=steps[buildStep][2]+.1;clock=t*seconds;label()}
  for(const b of host.querySelectorAll('[data-y3]'))b.setAttribute('aria-pressed',b.dataset.y3===view)
  preset();pose();kick()
 }
 function pose(){
  if(!yard)return
  const {down,aim:part,out,build,step}=liftPose(t),d=drive()
  // The deck parks towards the plant and turns to its station at the bottom.
  const start=direction(from),delta=turn(from,d.bearing)*Math.PI/180
  aim=part>=1?d.angle:start+delta*part
  yard.set({key:d.key,down,out,build,angle:aim,time:clock,cut:opened.includes(view)})
  if(view==='tunnel')follow()
  const [name,text]=steps[step],future=yard.lift.sinking&&step===1
  const line=(step+1)+' · '+name+'. '+(future?'The deck cuts its own shaft and builds the wall as it sinks.':text.replace('the chosen station',names[d.key]||'the chosen station'))
  if(caption.textContent!==line)caption.textContent=line
  slider.value=t;slider.setAttribute('aria-valuetext',name)
  renderer.shadowMap.needsUpdate=true;dirty=true
 }
 function place(){
  const w=canvas.clientWidth,h=canvas.clientHeight,used=[],v=new T.Vector3()
  // Keep labels clear of the buttons above and the play bar below.
  const edge=free(),top=edge.top+3,low=edge.low+30,area=canvas.getBoundingClientRect();seatZoom(host,edge)
  const zoom=host.querySelector('.sceneZoom')?.getBoundingClientRect()
  // The zoom buttons are always on top, so no label may sit behind them.
  if(zoom)used.push([zoom.left-area.left,zoom.top-area.top,zoom.right-area.left,zoom.bottom-area.top])
  for(const p of pins){
   v.set(...(typeof p.at==='function'?p.at(drive()):p.at)).project(camera)
   if(p.label){const text=p.label(drive());if(p.b.textContent!==text)p.b.textContent=text}
   const hide=v.z>1||p.views&&!p.views.includes(view)||p.when&&!p.when()||Math.abs(v.x)>1.02||Math.abs(v.y)>.98
   if(hide){p.b.hidden=true;continue}
   p.b.hidden=false
   const bw=p.b.offsetWidth,bh=p.b.offsetHeight
   const x=Math.max(5,Math.min(w-bw-5,(v.x+1)*w/2-bw/2));let y=(1-v.y)*h/2-bh-6
   const box=[x,y,x+bw,y+bh]
   if(used.some(u=>box[0]<u[2]+3&&box[2]>u[0]-3&&box[1]<u[3]+3&&box[3]>u[1]-3)||y<top||y>h-low){p.b.hidden=true;continue}
   used.push(box);p.b.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px)'
  }
 }
 function draw(){
  dirty=false
  const c=Math.cos(pitch)
  camera.position.set(centre.x+Math.cos(yaw)*c*range,centre.y+Math.sin(pitch)*range,centre.z+Math.sin(yaw)*c*range)
  const {top,low}=free(),w=canvas.clientWidth,h=canvas.clientHeight
  camera.near=Math.max(.05,Math.min(1,range*.02));camera.setViewOffset(w,h,0,(low-top)/2,w,h);camera.lookAt(centre);camera.updateMatrixWorld();renderer.render(scene,camera);place()
 }
 function tick(now){
  frame=0
  if(!host.isConnected||!canvas.clientWidth){playing=false;label();return}
  // Thirty pictures a second is plenty on a phone.
  if(playing&&small&&now-last<30){frame=requestAnimationFrame(tick);return}
  const dt=Math.min(.1,(now-last)/1000||0);last=now
  if(playing){
   t=Math.min(1,t+dt/seconds);clock+=dt
   if(t>=1){playing=false;label()}
   pose()
  }
  if(dirty)draw()
  if(playing)frame=requestAnimationFrame(tick)
 }
 function kick(){if(!frame){last=performance.now();frame=requestAnimationFrame(tick)}}
 function label(){play.textContent=playing?'Pause':t>=1?'Play again':t>0?'Continue':'Play launch'}
 function pick(next){
  if(!yard||next===key)return
  from=yard.plan.axis.bearing;key=next;t=0;playing=false;label()
  for(const p of pins)if(p.key)p.b.setAttribute('aria-pressed',p.key===key)
  if(opened.includes(view))preset()
  pose();kick();onPick(next)
 }
 play.onclick=()=>{
  if(!yard)return
  playing=!playing
  if(playing&&t>=1)t=0
  if(playing&&!opened.includes(view)&&view!=='lift'&&view!=='cast')choose('cut')
  label();kick()
 }
 slider.oninput=()=>{playing=false;t=slider.valueAsNumber;clock=t*seconds;label();pose();kick()}
 sink.onclick=()=>{
  const on=!yard.lift.sinking;yard.lift.setSinking(on);sink.setAttribute('aria-pressed',on)
  if(on){t=.17;if(view!=='cut')choose('cut')}
  playing=false;label();pose();kick()
 }
 for(const b of host.querySelectorAll('[data-y3]'))b.onclick=()=>choose(b.dataset.y3)
 const leafy=/^(Gum|Bush|Trunks|Conveyed|Ring belt sand)/
 const controls=sceneControls(T,canvas,{camera,centre,root:()=>yard?.scene,active:()=>!!yard,skip:m=>leafy.test(m.name),buttons:host,
  // Closest view is about a metre, so a single bolt pattern can fill the screen.
  scale:k=>{const next=Math.max(1.1,Math.min(330,range*k)),done=next/range;range=next;return done},
  turn:(dx,dy)=>{yaw+=dx*.007;pitch=Math.max(opened.includes(view)?-.35:.04,Math.min(1.54,pitch+dy*.006));dirty=true;kick()},
  unit:()=>2*range*Math.tan(camera.fov*Math.PI/360)/(canvas.clientHeight||1),
  changed:()=>{dirty=true;kick()},home:()=>{preset();kick()}})
 const resize=()=>{
  const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return
  const was=camera.aspect;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()
  if(Math.abs(was-camera.aspect)>.05)preset();dirty=true;kick()
 }
 const watch=new ResizeObserver(resize);watch.observe(canvas)
 function clear(){
  if(!yard)return
  scene.remove(yard.scene)
  yard.scene.traverse(o=>{if(!o.isMesh)return;o.geometry.dispose();for(const m of [].concat(o.material)){m.map?.dispose();m.dispose()}if(o.isInstancedMesh)o.dispose()})
  yard=null;pins.length=0;pinBox.replaceChildren()
 }
 function pin(text,at,options={}){
  const b=document.createElement('button');b.type='button';b.textContent=text;b.hidden=true
  if(!options.key){b.className='y3Look';b.title='Go closer';b.onclick=()=>{const p=pins.find(q=>q.b===b),v=new T.Vector3(...(typeof p.at==='function'?p.at(drive()):p.at));if(p.look)v.set(...p.look(drive()));controls.fly(v,Math.min(1,(p.close||14)/range))}}
  if(options.key){b.style.setProperty('--line',options.colour);b.setAttribute('aria-pressed',options.key===key);b.onclick=()=>pick(options.key)}
  pinBox.append(b);pins.push({b,at,...options})
 }
 function show(plan,routes,wanted=plan.arm){
  const next=[plan.site.yard,plan.arm,plan.axis?.bearing,plan.axis?.origin,plan.issues.length,...routes.map(r=>r.colour+r.length)].join()
  if(!plan.parts||plan.issues.length){clear();signature='';wait.textContent='3D view on hold. Review the site checks.';wait.hidden=false;return}
  if(next===signature){pick(wanted);kick();return}
  clear();signature=next;wait.textContent='Building the 3D yard…';wait.hidden=false
  yard=createYard(T,plan,routes,{detail:small?.4:1})
  yard.scene.traverse(o=>{if(o.isMesh)for(const m of [].concat(o.material))if(m.clippingPlanes?.length)m.clipShadows=true})
  scene.add(yard.scene)
  key=yard.drives.some(d=>d.key===wanted)?wanted:plan.arm;from=plan.axis.bearing;t=0;playing=false
  sink.setAttribute('aria-pressed',false)
  const [x,,z]=yard.origin
  sun.target.position.set(x+(yard.works.wash[0]-x)*.4,0,z+(yard.works.wash[1]-z)*.4);sun.position.copy(sun.target.position).add(new T.Vector3(-62,110,58))
  fill.target.position.copy(sun.target.position);fill.position.copy(sun.target.position).add(new T.Vector3(70,40,-60))
  for(const d of yard.drives)pin(names[d.key]||d.key,d.end,{key:d.key,colour:d.colour,views:['yard','top','lift']})
  const along=(d,s,y)=>[x+Math.cos(d.angle)*s,y,z+Math.sin(d.angle)*s]
  const spot=(place,y)=>[place[0],y,place[1]]
  pin('',d=>along(d,Math.min(34,d.length*.4),-yard.depth+2.2),{views:['cut'],label:d=>'To '+(names[d.key]||d.key)+' →'})
  pin(Math.round(yard.depth)+' m down',d=>along(d,13,-yard.depth/2),{views:['cut'],look:d=>along(d,0,-yard.depth+.5),close:34})
  pin('Ground level',d=>along(d,22,.2),{views:['cut'],close:34})
  pin('Machine',d=>{const s=yard.face-5*yard.r;return along(d,s,-yard.depth-3.4*yard.r)},{views:['cut'],look:d=>along(d,yard.face-4.6*yard.r,-yard.depth),close:15*yard.r})
  // The working parts, named where they are at that moment.
  const near=(back,up,over=.5)=>d=>{const s=yard.face-back*yard.r,q=over*yard.r;return [x+Math.cos(d.angle)*s-Math.sin(d.angle)*q,-yard.depth+up*yard.r,z+Math.sin(d.angle)*s+Math.cos(d.angle)*q]}
  const job=()=>{const a=yard.action;return a?'Segment '+(a.i+1)+' of 6 · '+a.action:'Next ring goes here'}
  pin('',near(3.55,1.12,0),{views:['tunnel'],label:job,look:near(3.3,0,0),close:5*yard.r})
  pin('Cutter',near(.1,1.12,0),{views:['tunnel'],look:near(.4,0,0),close:5*yard.r})
  pin('Rams',near(2.35,-1.45,0),{views:['tunnel'],look:near(2.35,-.2,0),close:4.4*yard.r})
  pin('',near(5.385,-1.45,0),{views:['tunnel'],look:near(5.2,-.45,0),close:4.4*yard.r,when:()=>yard.action,label:()=>yard.action?'Carrier · '+yard.action.onboard+' segments to go':''})
  pin('Sand screw',near(4.6,1.12,0),{views:['tunnel'],look:near(3.9,.3,0),close:4.8*yard.r})
  pin('Sand belt',near(7.4,1.12,0),{views:['tunnel'],look:near(7.4,.3,0),close:4.8*yard.r})
  pin('Bucket elevator',yard.elevator,{views:['cut','lift'],close:20})
  pin('Turning lift',[x,11.5,z],{views:['yard'],look:()=>[x,0,z],close:36})
  pin('Wash plant',[yard.works.wash[0],9,yard.works.wash[1]],{views:['yard','top'],look:()=>spot(yard.works.wash,3),close:36})
  pin('Sand bays',[yard.works.bins[0],6.5,yard.works.bins[1]],{views:['yard','top'],look:()=>spot(yard.works.bins,1.5),close:28})
  pin('Wall segments',[yard.works.bench[0],3,yard.works.bench[1]],{views:['yard','top','lift','cast'],look:()=>spot(yard.works.bench,.8),close:22})
  pin('Segment casting',[yard.works.cast[0],9,yard.works.cast[1]],{views:['yard','top','cast'],look:()=>spot(yard.works.cast,2),close:36})
  pin('Reef blocks',[yard.works.rack[0],3.4,yard.works.rack[1]],{views:['yard','top'],look:()=>spot(yard.works.rack,1),close:22})
  if(online)new T.TextureLoader().load(yard.photo,map=>{
   if(!yard)return
   map.colorSpace=T.SRGBColorSpace;map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
   yard.ground.map=map;yard.ground.needsUpdate=true;dirty=true;kick()
  })
  wait.hidden=true;label();choose(view)
 }
 return {show,pick,choose,stop(){playing=false;label()},get ready(){return !!yard},get drawn(){const {triangles,calls}=renderer.info.render;return {triangles,calls}},
  // Checks and picture sheets can jump to an exact moment.
  seek(value,name){if(name)choose(name);playing=false;t=value;clock=t*seconds;label();pose();draw()},
  dispose(){watch.disconnect();controls.dispose();clear();renderer.dispose();host.replaceChildren()}}
}
