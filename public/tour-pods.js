// The public ride uses the same measured section and carriages as the
// Brisbane study. Only the camera and the demonstration clock differ.
import {section} from './brisbane-links.js?v=threefleets';
import {buildPodTunnel,movePod,releasePods} from './brisbane-3d.js?v=ride1';

export function ridePods(host,signal){
 if(signal?.aborted)return;
 const T=window.THREE;
 if(!T)throw Error('3D unavailable');
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.025,65);
 const root=document.createElement('div');
 root.style.cssText='position:relative;width:100%;height:100%;overflow:hidden;background:#092831';
 let renderer,observer,raf=0,gone=false;
 function dispose(){
   if(gone)return;
   gone=true;cancelAnimationFrame(raf);observer?.disconnect();
   signal?.removeEventListener('abort',dispose);
   releasePods(scene);renderer?.dispose();renderer?.forceContextLoss?.();root.remove();
 }
 try{
   renderer=new T.WebGLRenderer({antialias:true});
   renderer.toneMapping=T.ACESFilmicToneMapping;
   renderer.toneMappingExposure=1.03;
   const canvas=renderer.domElement;
   canvas.style.cssText='display:block;width:100%;height:100%;touch-action:none;cursor:grab';
   canvas.tabIndex=0;canvas.setAttribute('role','img');
   const bar=document.createElement('div');
   bar.style.cssText='position:absolute;bottom:14px;left:50%;transform:translateX(-50%);display:flex;gap:3px;align-items:center;padding:4px;border:1px solid #c6f1ed52;border-radius:30px;background:#04242bee;box-shadow:0 3px 10px #0003;white-space:nowrap';
   bar.setAttribute('role','group');bar.setAttribute('aria-label','Personal pod views');
   root.append(canvas,bar);host.append(root);
   scene.background=new T.Color(0x092831);
   scene.fog=new T.FogExp2(0x092831,.029);
   const daylight=new T.DirectionalLight(0xffedd2,2.25),rim=new T.DirectionalLight(0xb7ddff,1.85);
   daylight.position.set(3,5,4);rim.position.set(-3,3,-4);
   scene.add(daylight,rim,new T.HemisphereLight(0xe7f6ff,0x98b7bb,1.54));
   const data=section({cut:3,lanes:2}),model=buildPodTunnel(T,scene,data);
   let elapsed=0,prev=0,paused=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
   let bag=0,turn=0,tilt=0,drag;
   function button(){
     const b=document.createElement('button');
     b.type='button';
     b.style.cssText='min-height:36px;padding:6px clamp(10px,2vw,16px);font:650 13px/1.1 system-ui;border-radius:24px;border:0;color:white;background:transparent;cursor:pointer';
     bar.append(b);return b;
   }
   const controls=[button(),button(),button()];
   function refresh(){
     const labels=bag?['Groceries','Suitcase','Back to ride']:[paused?'Play':'Pause','Replay','Bags'];
     controls.forEach((b,i)=>{
       const active=bag?i===(bag>0?0:1):i===0;
       b.textContent=labels[i];b.style.background=active?'#9cf0dc':'transparent';
       b.style.color=active?'#08282c':'white';
     });
     canvas.setAttribute('aria-label',bag?'A '+(bag>0?'grocery bag':'carry-on case')+' secured behind the seat.':
       'Two personal pods travel in opposite directions on guides along the tunnel walls. Drag to turn.');
     prev=0;invalidate();
   }
   function select(i){
     if(bag){bag=[1,-1,0][i];turn=tilt=0}
     else if(i===0)paused=!paused;
     else if(i===1){elapsed=0;turn=tilt=0;paused=false}
     else{bag=1;turn=tilt=0}
     refresh();
   }
   controls.forEach((b,i)=>b.onclick=()=>select(i));
   function invalidate(){if(!gone&&!raf)raf=requestAnimationFrame(draw)}
   function draw(now){
     raf=0;if(gone)return;
     if(!paused&&!bag){
       if(prev)elapsed+=Math.min(.12,(now-prev)*.001);
       prev=now;invalidate();
     }
     const phase=elapsed*Math.PI/5+.65;
     for(const {side,wall} of model.halves)wall.visible=side!== (bag||1);
     for(const car of model.train){
       const dir=car.side;
       movePod(car,-dir*2.35*Math.cos(phase));
       for(const {light,sign} of car.lamps)light.color.setHex(sign*dir*Math.sin(phase)>0?0xe2ffff:0xff3822);
     }
     const side=bag||1,aspect=camera.aspect;
     const a=side*((bag?1.82:.82)+turn),b=(bag?.21:.23)+tilt;
     const aim=new T.Vector3(0,-.06,0);
     const slope=Math.tan(camera.fov*Math.PI/360);
     let d;
     if(bag){
       const car=model.train.find(c=>c.side===bag);
       car.load.getWorldPosition(aim);aim.y+=.24;
       d=Math.max(1.18,1.48/aspect)/(2*slope);
     }else{
       // Frame both moving cars in perspective. The nearer end needs
       // more room on screen, especially in a square phone viewport.
       const sx=.91*aspect*slope,top=.94*slope;
       const base=Math.max(.5,1-124/Math.max(root.clientHeight,1))*slope;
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
     camera.position.set(Math.sin(a)*Math.cos(b)*d,Math.sin(b)*d,Math.cos(a)*Math.cos(b)*d).add(aim);
     camera.lookAt(aim);renderer.render(scene,camera);
   }
   function resize(){
     const w=Math.max(root.clientWidth,1),h=Math.max(root.clientHeight,1);
     renderer.setPixelRatio(Math.min(2,devicePixelRatio||1,Math.sqrt(1600000/(w*h))));
     renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();invalidate();
   }
   function orbit(x,y){
     turn=Math.min(.49,Math.max(-.49,turn+x));
     tilt=Math.min(.37,Math.max(-.32,tilt+y));invalidate();
   }
   canvas.onpointerdown=e=>{if(e.isPrimary&&e.button===0){drag=e;canvas.setPointerCapture(e.pointerId)}};
   canvas.onpointermove=e=>{
     if(e.pointerId!==drag?.pointerId)return;
     orbit((drag.clientX-e.clientX)*.005,(e.clientY-drag.clientY)*.004);drag=e;
   };
   canvas.onlostpointercapture=()=>drag=null;
   canvas.onkeydown=e=>{
     if(e.key==='ArrowLeft')orbit(-.1,0);
     else if(e.key==='ArrowRight')orbit(.1,0);
     else if(e.key==='ArrowUp')orbit(0,.1);
     else if(e.key==='ArrowDown')orbit(0,-.1);
     else if(e.key===' ')select(bag?2:0);
     else return;
     e.preventDefault();e.stopPropagation();
   };
   refresh();resize();
   observer=new ResizeObserver(resize);observer.observe(root);
   signal?.addEventListener('abort',dispose,{once:true});
   return dispose;
 }catch(error){dispose();throw error}
}
