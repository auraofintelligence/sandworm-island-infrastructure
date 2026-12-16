import {parkedTBM} from './garden-machine.js';

const {sin,cos,PI}=Math;
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));

function canvasMap(T,w,h,draw){
 const canvas=document.createElement('canvas');
 canvas.width=w;canvas.height=h;
 draw(canvas.getContext('2d'),w,h);
 const texture=new T.CanvasTexture(canvas);
 texture.colorSpace=T.SRGBColorSpace;
 return texture;
}

// A continuous horizon doubles as an environment map on the machined parts.
function horizon(T){
 const sky=canvasMap(T,2048,1024,(ctx,w,h)=>{
   const wash=ctx.createLinearGradient(0,0,0,h);
   for(const [at,colour] of [[0,'#33649d'],[.32,'#7baad1'],[.463,'#c8deed'],[.5,'#ffedce'],[.51,'#b89068'],[1,'#e5c397']]){
     wash.addColorStop(at,colour);
   }
   ctx.fillStyle=wash;ctx.fillRect(0,0,w,h);
   const glare=ctx.createRadialGradient(790,463,3,790,463,240);
   glare.addColorStop(0,'#fffce7');glare.addColorStop(.15,'#ffecb6b0');glare.addColorStop(1,'#ffe29600');
   ctx.fillStyle=glare;ctx.fillRect(0,0,w,h);
   ['#e3c3a1','#cda480','#c89b6c','#d6ad7c'].forEach((colour,i)=>{
     ctx.beginPath();ctx.moveTo(0,h);
     for(let x=0;x<=w;x++){
       const t=x*2*PI/w+i*1.7;
       const ridge=8*sin(t*8)+6*sin(t*15+.6)+3*cos(t*25)+1.7*sin(t*42);
       const rock=(3-i)*.21*(sin(t*133)+.5*sin(t*235)+.45*cos(t*370));
       ctx.lineTo(x,h/2-19+i*9+ridge*(1-i*.21)+rock);
     }
     ctx.lineTo(w,h);ctx.fillStyle=colour;ctx.fill();
   });
 });
 sky.mapping=T.EquirectangularReflectionMapping;
 return sky;
}

// Tileable aggregate and fine pitting, with independent UV scale on each surface.
function aggregate(T){
 const n=512,pixels=new Uint8Array(n*n*4);
 let seed=62117;
 function noise(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 for(let y=0;y<n;y++){
   const v=2*PI*y/n;
   for(let x=0;x<n;x++){
     const u=2*PI*x/n,i=(y*n+x)*4;
     const patch=sin(3*u+sin(5*v))*cos(6*v)+.65*cos(11*u+9*v+sin(24*u))+sin(32*u-27*v)*.24;
     const grit=(noise()-.5)*37-(noise()<.035?72*noise():0);
     const value=clamp(222+13*patch+grit,0,255);
     pixels[i]=pixels[i+1]=pixels[i+2]=value; pixels[i+3]=255;
   }
 }
 const map=new T.DataTexture(pixels,n,n);
 map.wrapS=map.wrapT=T.RepeatWrapping;map.generateMipmaps=true;
 map.minFilter=T.LinearMipmapLinearFilter;map.anisotropy=4;map.needsUpdate=true;
 return map;
}

// Paint wear follows the circumference. Long marks run along the shield,
// with shorter chips around the two joints as well as grime at the invert.
function shieldFinish(T){
 const patina=canvasMap(T,2048,512,(ctx,w,h)=>{
   let seed=14631;
   function pick(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
   const dust=ctx.createLinearGradient(0,0,w,0);
   for(const [t,c] of [[0,'#c8b396'],[.17,'#eae4d9'],[.4,'#fafaf6'],[.64,'#fefdfa'],[.84,'#ece8db'],[1,'#c8b396']])dust.addColorStop(t,c);
   ctx.fillStyle=dust;ctx.fillRect(0,0,w,h);
   for(let i=0;i<1800;i++){
     const x=pick()*w, y=pick()*h, l=pick()**3*158;
     ctx.fillStyle='rgba(119,88,51,'+(.025+pick()*.13)+')';
     ctx.fillRect(x,y,1+pick()**4*12,l)
   }
   for(let i=0;i<40000;i++){
     const x=pick()*w,y=i%4?pick()*h:(i%8===0?pick()**3*h:h-pick()**3*h);
     const d=pick()**7;
     ctx.fillStyle='rgba(63,52,42,'+(.06+pick()**3*.62)+')';
     ctx.fillRect(x,y,.6+d*2,.6+d*pick()**3*17)
   }
 });
 patina.anisotropy=8;
 return patina
}

// Keep the actual machine in metres on its own supports. Only the camera
// stage changes coordinates, with the cut side facing +X and head at +Z.
const face=6.31;
export function inspectionMachine(T){
 const machine=parkedTBM(T,'tandem'),stage=new T.Group();
 const radius=machine.scale.x;
 const head=machine.getObjectByName('Cutterhead · rollerCross');
 const axis=head.getWorldPosition(new T.Vector3()).y/radius;
 stage.name='Tandem inspection';
 stage.add(machine);
 stage.rotation.y=PI/2;
 stage.scale.setScalar(1/radius);
 stage.position.set(0,1-axis,face);
 stage.updateMatrixWorld(true);
 return stage;
}

export function display(T,world){
 const stage=inspectionMachine(T),skin=new T.Group();
 const deck=stage.position.y;
 skin.name='Removable shield skin';
 world.add(stage,skin);
 const map=aggregate(T);
 function material(color,metalness,roughness,options){
   return new T.MeshStandardMaterial({color,metalness,roughness,...options});
 }
 const steel=material(0x8996a1,.8,.37),coal=material(0x24313b,.55,.51);
 const rubber=material(0x18191d,.04,.97),yellow=material(0xf9af20,.28,.48);
 const white=material(0xf3f1eb,.28,.56,{map:shieldFinish(T),roughnessMap:map,bumpMap:map,bumpScale:.0012});
 const cube=new T.BoxGeometry();
 function add(parent,geometry,mat,x,y,z){
   const obj=new T.Mesh(geometry,mat);
   obj.position.set(x,y,z);obj.castShadow=obj.receiveShadow=true;
   parent.add(obj);return obj;
 }
 function box(parent,mat,x,y,z,w,h,d){
   const mesh=add(parent,cube,mat,x,y,z);
   mesh.scale.set(w,h,d);return mesh;
 }
 // The articulated shield runs from station .237 to 2.18. Stop the
 // removable paint panels at its rear, clear of the tandem ram shoes.
 // Leave the underside open where both cradle pads bear on fixed rims.
 const clearance=.56;
 for(const [a,b,mat,r] of [
   [4.13,4.176,steel,1],[4.176,4.281,yellow,.999],[4.281,4.317,coal,1],
   [4.317,4.532,white,.998],[4.532,4.546,rubber,.995],[4.546,5.68,white,.998],
   [5.68,5.695,rubber,.995],[5.695,5.944,white,.998],[5.944,5.986,steel,1],
   [5.986,6.051,yellow,.999],[6.051,6.073,coal,.998]
 ]){
   const shell=new T.CylinderGeometry(r,r,b-a,128,1,true,clearance,2*(PI-clearance));
   shell.rotateX(PI/2);
   add(skin,shell,mat,0,1,(a+b)/2);
 }
 // End faces close the thickness of the skin around the exposed train.
 for(const z of [face-2.18,face-.237]){
   const rim=new T.RingGeometry(.991,1,128,1,clearance-PI/2,2*(PI-clearance));
   add(skin,rim,steel,0,1,z).rotation.y=z<5?PI:0;
 }
 const boltGeometry=new T.CylinderGeometry(.015,.015,.011,6);
 const fasteners=new T.InstancedMesh(boltGeometry,steel,80);
 const pose=new T.Object3D();
 for(let i=0;i<80;i++){
   const a=(i%40+.5)*(PI-clearance)/20+clearance-PI/2;
   pose.position.set(cos(a),1+sin(a),i<40?4.572:5.65);
   pose.rotation.set(0,0,a-PI/2);pose.updateMatrix();
   fasteners.setMatrixAt(i,pose.matrix);
 }
 fasteners.castShadow=true;skin.add(fasteners);

 const artwork=canvasMap(T,1024,256,ctx=>{
   ctx.fillStyle='#132d42';ctx.font='900 152px Arial, sans-serif';
   ctx.textAlign='center';ctx.fillText('SANDWORM',512,172,981);
   ctx.fillStyle='#e7a321';ctx.fillRect(24,200,165,18);
   ctx.fillStyle='#132d42';ctx.fillRect(206,200,791,18);
 });
 artwork.anisotropy=4;
 const ink=material(0xffffff,.14,.56,{map:artwork,alphaTest:.38});
 for(const side of [1,-1]){
   const label=new T.PlaneGeometry(1.01,.253,1,24);
   const pos=label.attributes.position;
   for(let i=0;i<pos.count;i++){
     const x=pos.getX(i),a=pos.getY(i)+.105;
     pos.setXYZ(i,side*.999*cos(a),.999*sin(a),-side*x);
   }
   label.computeVertexNormals();
   add(skin,label,ink,0,1,5.11).castShadow=false;
 }
 const eye=new T.Shape();
 eye.moveTo(-.098,0);eye.lineTo(-.055,.086);
 eye.absarc(0,.067,.058,PI-.34,.34,true);eye.lineTo(.098,0);eye.closePath();
 const hole=new T.Path();hole.absarc(0,.066,.029,0,PI*2,false);eye.holes.push(hole);
 const lug=new T.ExtrudeGeometry(eye,{depth:.03,bevelSize:.002,bevelThickness:.003,bevelSegments:2});
 for(const z of [4.423,5.802]){
   box(skin,steel,0,2,z,.146,.018,.218);
   add(skin,lug,yellow,-.015,2.009,z).rotation.y=PI/2;
 }

 const base=map.clone();base.repeat.set(1.5,5.4);
 const concrete=material(0xbeb5a7,.04,.92,{map:base,bumpMap:base,bumpScale:.004});
 const sand=map.clone();sand.repeat.set(35,35);
 const earth=material(0xd6ad7c,.01,1,{map:sand,bumpMap:sand,bumpScale:.003});
 const floor=add(world,new T.PlaneGeometry(160,160),earth,0,-.37,0);
 floor.rotation.x=-PI/2;floor.castShadow=false;
 const pad=box(world,concrete,0,(deck-.37)/2,0,3.8,deck+.37,14.6);
 pad.name='Inspection slab';
 const paint=material(0xe4a333,.05,.85,{map});
 for(const side of [-1,1]){
   box(world,paint,side*1.69,deck+.001,0,.045,.002,14.2);
 }
 for(const z of [-4.8,-2.4,0,2.4,4.8])for(const side of [-1,1]){
   box(world,coal,side*1.565,deck+.0005,z,.67,.001,.008).castShadow=false;
 }
 // The display yard uses one unit per cutter radius.
 // Keep the storage racks outside the swept views of the machine.
 const graphite=material(0x3d474c,.64,.43);
 const masonry=material(0xc6b8aa,.03,.93,{map});
 const pipe=new T.CylinderGeometry(.55,.55,1.24,48,1,true);
 const liner=new T.CylinderGeometry(.461,.461,1.24,48,1,true);
 const inside=material(0x635849,.01,.96,{map,side:T.BackSide});
 const rim=new T.RingGeometry(.461,.55,48);
 for(let n=0;n<9;n++){
   const z=-7+n*1.33, x=-6.4;
   for(const sign of [-1,1])box(world,graphite,x+sign*.29,-.299,z,.22,.142,1.04);
   for(const [shape,finish] of [[pipe,masonry],[liner,inside]])add(world,shape,finish,x,.292,z).rotation.z=PI/2;
   for(const sign of [-1,1])add(world,rim,masonry,x+sign*.62,.292,z).rotation.y=sign*PI/2
 }
 // Wind screens catch the low sun. The darker gaps reveal their panel joints.
 const screenMat=material(0x62757a,.29,.69,{map});
 for(let n=0;n<24;n++){
   box(world,screenMat,-11,.29,2*n-24,.045,1.32,1.976);
   box(world,graphite,-10.97,.31,2*n-23,.066,1.36,.04)
 }
 const mast=new T.CylinderGeometry(.023,.045,3.83,10);
 const light=material(0xf2ede0,.2,.36);
 for(const z of [-13,1,11]){
   add(world,mast,steel,-9,1.545,z);
   box(world,graphite,-9,3.49,z,.082,.072,.94);
   for(const dz of [-.33,0,.33]){
     box(world,graphite,-9,3.61,z+dz,.145,.22,.302);
     box(world,light,-8.925,3.61,z+dz,.01,.18,.26)
   }
 }
 return skin;
}

export const views=[
 {name:'Cutterhead',yaw:.79,pitch:.155,front:face+.18,back:face-2.15},
 {name:'Open shield',yaw:1.48,pitch:.16,open:true,front:face+.16,back:face-2.18},
 {name:'Thrust',yaw:1.77,pitch:.20,open:true,front:face-1.16,back:face-3.46},
 {name:'Full machine',yaw:1.08,pitch:.24,full:true,front:face+.32,back:face-12.62}
];

// Fit a cylinder to the clear area above the controls. The near end of the
// train is larger in perspective, so simply aiming at its midpoint crops it.
export function composition(T,view,yaw,pitch,zoom,w,h){
 const inset=h<330?48:60;
 const tan=Math.tan(16*PI/180),tx=tan*.91*w/h,ty=tan*.93*(h-inset*1.7)/h;
 const narrow=w<h*1.25;
 const {front,full}=views[view];
 const back=view===0&&narrow?face-.89:views[view].back;
 const aim=new T.Vector3(0,full?.88:1,(front+back)/2);
 const right=new T.Vector3(cos(yaw),0,-sin(yaw));
 const toward=new T.Vector3(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch));
 const up=new T.Vector3().crossVectors(toward,right);
 let maxX=-Infinity,maxY=-Infinity,minY=Infinity,minX=Infinity;
 const point=new T.Vector3();
 for(const z of [front,back]){
   for(let i=0;i<(full?42:40);i++){
     if(i>=40)point.set(i===40?-1.23:1.23,-1.12,z-aim.z);
     else point.set(cos(i*PI/20),sin(i*PI/20)+(full?.12:0),z-aim.z);
     const x=point.dot(right),y=point.dot(up),d=point.dot(toward);
     maxX=Math.max(maxX,x+tx*d);minX=Math.min(minX,x-tx*d);
     maxY=Math.max(maxY,y+ty*d);minY=Math.min(minY,y-ty*d);
   }
 }
 aim.addScaledVector(right,(maxX+minX)/2);
 aim.addScaledVector(up,(maxY+minY)/2);
 const distance=Math.max((maxX-minX)/(2*tx),(maxY-minY)/(2*ty));
 return {aim,yaw,pitch,distance:Math.max(2.7,distance/zoom)};
}

function lighting(T,scene){
 scene.background=scene.environment=horizon(T);
 scene.fog=new T.Fog(0xe6c49f,25,68);
 scene.add(new T.HemisphereLight(0xe3efff,0x9a714d,.69));
 const sun=new T.DirectionalLight(0xffe5ba,2.6);
 sun.position.set(4,7,9);sun.castShadow=true;
 Object.assign(sun.shadow.camera,{left:-8,right:8,bottom:-8,top:8,near:.2,far:30});
 sun.shadow.camera.updateProjectionMatrix();
 sun.shadow.mapSize.set(2048,2048);
 sun.shadow.bias=-.00013;sun.shadow.normalBias=.006;
 const rim=new T.DirectionalLight(0xb4dafe,1.5);
 rim.position.set(-3,2,-5);
 const fill=new T.DirectionalLight(0xe5f4ff,.9);
 fill.position.set(6,1,0);
 scene.add(sun,rim,fill);
}

export async function inspectBorer(host,signal){
 if(!window.THREE&&document.readyState==='loading'){
   await new Promise(resolve=>document.addEventListener('DOMContentLoaded',resolve,{once:true}));
 }
 if(signal?.aborted)return;
 const T=window.THREE;
 if(!T)throw new Error('3D inspection unavailable');
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.045,120);
 const root=document.createElement('div');
 root.className='borer-inspector';
 let renderer,observer,frame,closed=false;
 function dispose(){
   if(closed)return;
   closed=true;
   observer?.disconnect();cancelAnimationFrame(frame);
   signal?.removeEventListener('abort',dispose);
   const resources=new Set([scene.environment]);
   scene.traverse(o=>{
     if(o.isInstancedMesh)resources.add(o);
     if(o.geometry)resources.add(o.geometry);
     if(o.shadow)resources.add(o.shadow);
     for(const m of [].concat(o.material||[])){
       resources.add(m);
       for(const v of Object.values(m))if(v?.isTexture)resources.add(v);
     }
   });
   for(const item of resources)item?.dispose?.();
   renderer?.dispose();renderer?.forceContextLoss?.();root.remove();
 }
 try{
   renderer=new T.WebGLRenderer({antialias:true});
   renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.94;
   renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
   renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
   const canvas=renderer.domElement;
   canvas.tabIndex=0;
   canvas.setAttribute('role','img');
   canvas.setAttribute('aria-label','Sandworm tandem tunnel boring machine. Drag or use the arrow keys to turn the view. Use plus or minus to zoom.');
   const skin=display(T,scene);
   lighting(T,scene);
   const bar=document.createElement('div'),zoomBar=document.createElement('div');
   bar.className='borer-views';zoomBar.className='borer-zoom';
   bar.setAttribute('role','group');bar.setAttribute('aria-label','Inspection angle');
   root.append(canvas,bar,zoomBar);host.append(root);
   let view=0,yaw,pitch,zoom,w=1,h=1,pose,transition,drag;
   const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
   function draw(now){
     frame=0;if(closed)return;
     let next=composition(T,view,yaw,pitch,zoom,w,h);
     if(transition){
       const {from,start}=transition;
       const t=clamp((now-start)/650,0,1),s=t*t*(3-2*t);
       next.aim.lerp(from.aim,1-s);
       for(const key of ['yaw','pitch','distance'])next[key]=from[key]*(1-s)+next[key]*s;
       if(t<1)invalidate();else transition=null;
     }
     pose=next;
     const {aim,yaw:a,pitch:p,distance:d}=pose;
     camera.position.set(sin(a)*cos(p)*d,sin(p)*d,cos(a)*cos(p)*d).add(aim);
     camera.lookAt(aim);
     renderer.render(scene,camera);
   }
   function invalidate(){if(!closed&&!frame)frame=requestAnimationFrame(draw)}
   function setZoom(n){
     const limit=views[view].full?1.45:1.8;
     zoom=clamp(n,.7,limit);
     minus.disabled=zoom<=.7;plus.disabled=zoom>=limit;invalidate();
   }
   function select(i,animate=true){
     view=i;
     buttons.forEach((button,j)=>button.setAttribute('aria-pressed',i===j?'true':'false'));
     if(skin.visible!==!views[i].open){
       skin.visible=!views[i].open;renderer.shadowMap.needsUpdate=true;
     }
     yaw=views[i].yaw;pitch=views[i].pitch;
     if(views[i].full&&w<h*1.25){yaw=.76;pitch=.52}
     transition=animate&&pose&&!reduced.matches?{from:pose,start:performance.now()}:null;
     if(transition)transition.from.yaw=yaw+Math.atan2(sin(pose.yaw-yaw),cos(pose.yaw-yaw));
     setZoom(1);
   }
   function button(parent,title,label,action){
     const b=document.createElement('button');b.type='button';
     b.textContent=title;b.setAttribute('aria-label',label);
     b.addEventListener('click',action);parent.append(b);return b;
   }
   const buttons=views.map(({name},i)=>button(bar,name,name,()=>select(i)));
   const minus=button(zoomBar,'−','Zoom out',()=>setZoom(zoom-.15));
   const plus=button(zoomBar,'+','Zoom in',()=>setZoom(zoom+.15));
   function orbit(dx,dy){
     transition=null;
     yaw+=dx;
     if(!views[view].full)yaw=views[view].open?clamp(yaw,.5,2.57):clamp(yaw,-1.52,1.75);
     pitch=clamp(pitch+dy,.04,1.34);
     invalidate();
   }
   canvas.addEventListener('pointerdown',e=>{
     if(!e.isPrimary||e.button!==0)return;
     canvas.setPointerCapture(e.pointerId);
     drag=e;
   });
   canvas.addEventListener('pointermove',e=>{
     if(drag?.pointerId!==e.pointerId)return;
     orbit((drag.clientX-e.clientX)*4/w,(e.clientY-drag.clientY)*2.1/h);
     drag=e;
   });
   canvas.addEventListener('lostpointercapture',()=>{drag=null});
   canvas.addEventListener('keydown',e=>{
     switch(e.key){
       case 'ArrowLeft':orbit(-.12,0);break;
       case 'ArrowRight':orbit(.12,0);break;
       case 'ArrowUp':orbit(0,.09);break;
       case 'ArrowDown':orbit(0,-.09);break;
       case '+':case '=':setZoom(zoom+.15);break;
       case '-':setZoom(zoom-.15);break;
       case 'Home':select(view);break;
       default:return;
     }
     e.stopPropagation();e.preventDefault();
   });
   function resize(){
     w=Math.max(1,root.clientWidth);h=Math.max(120,root.clientHeight);
     renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1,Math.sqrt(2100000/(w*h))));
     renderer.setSize(w,h,false);
     camera.setViewOffset(w,h,0,8,w,h);
     invalidate();
   }
   resize();select(0,false);
   cancelAnimationFrame(frame);draw(performance.now());
   observer=new ResizeObserver(resize);observer.observe(root);
   signal?.addEventListener('abort',dispose,{once:true});
 }catch(error){dispose();throw error}
}
