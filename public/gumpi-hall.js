import {life} from './station-life.js';

// A small slice through the proposed terminal. The roof and near wall are
// omitted so a visitor can follow the changes down to the service passage.
export function hallSection(T,tenant){
 const cafe=tenant==='cafe',fish=tenant==='catch',pi=Math.PI;
 const building=new T.Group(),street=new T.Group(),passage=new T.Group(),joint=new T.Group();
 building.add(street,passage,joint);
 const person=life(T),materials=new Map(),cube=new T.BoxGeometry(),tube=new T.CylinderGeometry(1,1,1,20);
 const sea=0x036565,blue=0x10313c,light=0x80e1cd,brass=0xd4a563,timber=0xb97240,oak=0xe4ac6d,
       white=0xfff8e5,sand=0xd9c6ad,metal=0x879e9e,clay=0xcd5230,amber=0xffae2f;
 const glass=new T.MeshStandardMaterial({color:0x95eff7,transparent:true,opacity:.28,depthWrite:false,roughness:.21});
 const lamp=new T.MeshBasicMaterial({color:0xfff4d0});
 const vector=(...v)=>new T.Vector3(...v);
 function finish(color){
   if(color.isMaterial)return color;
   if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:color===metal?.26:.7,metalness:color===metal?.43:.03}));
   return materials.get(color)
 }
 function place(g,m,geo,x,y,z,w,h,d){
   const obj=new T.Mesh(geo,finish(m));
   obj.position.set(x,y,z);obj.scale.set(w,h,d);
   obj.castShadow=m!==glass&&m!==lamp;obj.receiveShadow=true;g.add(obj);return obj
 }
 function box(g,m,x,y,z,w,h,d){return place(g,m,cube,x,y,z,w,h,d)}
 function cyl(g,m,x,y,z,r,h){return place(g,m,tube,x,y,z,r,h,r)}
 function line(g,m,a,b,r){
   const p=vector(...a),q=vector(...b),mid=p.clone().lerp(q,.5);
   const mesh=cyl(g,m,mid.x,mid.y,mid.z,r,p.distanceTo(q));
   mesh.quaternion.setFromUnitVectors(vector(0,1,0),q.sub(p).normalize());return mesh
 }
 function sign(g,name,x,y,z,w,h,color=blue){
   box(g,color,x,y,z,w,h,.08);
   if(typeof document==='undefined')return;
   const c=document.createElement('canvas');c.width=1024;c.height=Math.ceil(1024*h/w);
   const ctx=c.getContext('2d');ctx.fillStyle='#'+color.toString(16).padStart(6,'0');ctx.fillRect(0,0,c.width,c.height);
   ctx.fillStyle='#fffae8';ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.font='bold '+Math.floor(c.height*.61)+'px "Segoe UI",sans-serif';ctx.fillText(name,c.width/2,c.height*.475,c.width*.9);
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
   const s=place(g,new T.MeshBasicMaterial({map,toneMapped:false}),new T.PlaneGeometry(w,h),x,y,z+.041,1,1,1);
   s.castShadow=false
 }
 function planter(x,z,scale){
   const leaf=new T.SphereGeometry(1,10,7);
   cyl(street,sea,x,scale*.24,z,scale*.29,scale*.48);
   cyl(street,blue,x,scale*.48,z,scale*.267,.05);
   for(let i=0;i<14;i++){
     const angle=2.4*i,h=.34+i%4*.08,dist=.24;
     const part=place(street,[0x356451,0x639a58,0x508157][i%3],leaf,
       x+Math.sin(angle)*scale*dist,(.59+.51*h)*scale,z+Math.cos(angle)*scale*dist,.085*scale,h*scale,.045*scale);
     part.rotation.order='YXZ';part.rotation.set(.63+i%3*.17,angle,0)
   }
 }
 function block(g,x,y,z,w=.98,d=.38){
   box(g,[0xdac5aa,0xeedcc4,0xe6cfb0][Math.abs(Math.round(3*x+2*y))%3],x,y,z,w,.482,d);
   // Exposed tongue along the top edge of a wall block.
   box(g,sand,x,y+.271,z,w*.63,.07,d*.44)
 }
 // The main cut section changes width, counter line and wall returns.
 const width=cafe?8:fish?6:7,edge=width/2;
 box(street,blue,0,-.22,.45,width+1.62,.31,5.76);
 for(let x=-edge-.45;x<edge+.6;x+=.7)for(let j=0;j<8;j++){
   const right=Math.min(x+.35,edge+.8),left=x-.35;
   if(right>left)box(street,(j+Math.floor(x*5))%3?0xe8d9bd:0xdac5a6,(right+left)/2,-.046,-2.07+j*.72,right-left-.009,.09,.711)
 }
 box(street,brass,0,.006,2.45,width+1.6,.012,.05);
 for(let i=0;i<width;i++)for(let j=0;j<7;j++)block(street,-edge+.5+i,.25+j*.5,-2.1);
 // Return walls can move from one side to the other with a new design.
 const side=fish?1:-1,courses=fish?3:cafe?2:1;
 for(let i=0;i<courses;i++)for(let j=0;j<7;j++)block(street,side*(edge-.21),.25+j*.5,-1.41+i,.38,.98);
 for(let j=0;j<7;j++)block(street,-side*(edge-.21),.25+j*.5,-1.41,.38,.98);
 for(const s of [-1,1]){
   for(const z of [1.32,-1.66]){
     box(street,sea,s*(edge-.2),1.75,z,.24,3.5,.24);
     box(street,brass,s*(edge-.2),.18,z,.28,.36,.28)
   }
   box(street,blue,s*(edge-.2),3.54,-.3,.26,.24,3.65);
   if(s!==side){
     box(street,glass,s*(edge-.19),1.49,.16,.06,2.92,2.16);
     for(let j=0;j<10;j++)box(street,oak,s*(edge-.12),1.7,-.87+.23*j,.135,3.4,.057).rotation.y=.35
   }
 }
 box(street,sea,0,3.42,-1.86,width,.42,.32);
 for(let i=0;i<width*4;i++)box(street,i%3?timber:oak,-edge+.1+i*.25,3.6,-1.42,.096,.2,1.46);
 box(street,lamp,0,3.42,-1.01,width-.38,.052,.11);
 box(street,oak,0,3.53,1.32,width,.23,.28);
 for(const x of [-1.13,1.13])cyl(street,blue,x,3.35,1.35,.018,.36);
 sign(street,cafe?'Island café':fish?'Local catch':'Island makers',0,2.99,1.38,3.4,.54);
 box(street,brass,0,2.715,1.39,3.36,.036,.09);
 function counter(x,z,w){
   box(street,sea,x,.503,z,w,.965,.84);
   for(let i=0;i<Math.floor(w/.12);i++)
     box(street,i%3?timber:oak,x-w/2+.07+i*.12,.54,z+.443,.079,.831,.065);
   box(street,blue,x,.084,z,w+.04,.14,.89);
   box(street,white,x,1.018,z,w+.125,.105,1.01)
 }
 function tap(x,y,z){
   line(street,metal,[x,y,z],[x,y+.46,z],.029);
   line(street,metal,[x,y+.46,z],[x,y+.46,z+.24],.033);
   box(street,metal,x,y,z+.24,.66,.044,.42);
   box(street,blue,x,y+.022,z+.24,.54,.02,.334)
 }
 if(cafe){
   counter(-.82,.65,4.21);
   box(street,blue,-.32,.47,-1.49,5.87,.94,.74);
   box(street,metal,-.32,.98,-1.49,5.93,.08,.8);tap(.04,1.02,-1.71);
   sign(street,'Coffee',-2.74,2.25,-1.855,1.32,.5,sea);
   box(street,metal,-1.77,1.37,.57,1.32,.58,.56);
   box(street,blue,-1.77,1.39,.845,1.24,.33,.05);
   for(const x of [-2.12,-1.77,-1.42]){
     cyl(street,white,x,1.73,.52,.09,.15);cyl(street,amber,x,1.445,.89,.041,.064).rotation.x=pi/2
   }
   for(const x of [-.52,-.26,0])cyl(street,white,x,1.27,.81,.09,.4);
   cyl(street,oak,2.49,.81,1.04,.73,.096);cyl(street,blue,2.49,.4,1.04,.105,.8);
   for(const x of [1.59,3.38]){cyl(street,sea,x,.45,1.54,.27,.11);cyl(street,blue,x,.21,1.54,.14,.42)}
   planter(2.91,-.62,1.52)
 }else if(fish){
   counter(.23,.53,4.13);
   box(street,glass,.23,1.38,.53,4.1,.66,.93);
   for(const x of [-1.8,2.26])box(street,metal,x,1.39,.53,.06,.69,.93);
   box(street,metal,.23,1.72,.53,4.1,.055,.93);
   box(street,light,.23,1.09,.53,4,.09,.81);
   for(let i=0;i<8;i++){
     const x=-1.43+i*.46;
     place(street,i%3?0x487f94:0xe27b55,new T.SphereGeometry(1,12,8),x,1.22,.5,.14,.111,.291).rotation.y=-.57
   }
   box(street,metal,0,.52,-1.54,4.83,1.04,.74);
   tap(.83,1.04,-1.72);tap(-.53,1.04,-1.72);
   sign(street,'Order pick-up',1.1,2.27,-1.864,2.13,.54,sea);
   for(let j=0;j<4;j++)box(street,j%2?sea:light,-2.24,.129+j*.263,-.56,.81,.237,.73)
 }else{
   counter(1.42,.69,2.33);

   for(let i=0;i<4;i++){
     const y=.43+.55*i;
     box(street,timber,-.4,y,-1.61,5.19,.092,.58);
     for(let j=0;j<13;j++){
       const x=-2.77+j*.397,h=.208+(i+j)%3*.071,m=[sea,clay,amber,blue,white][(i*3+j)%5];
       if((i+j)%3===0)box(street,m,x,y+.05+h/2,-1.56,.274,h,.277);
       else{
         cyl(street,m,x,y+.047+h*.42,-1.56,.118,h*.84);
         cyl(street,m,x,y+.047+h*.86,-1.56,.062,h*.28)
       }
     }
   }
   counter(-1.82,.07,1.67);
   for(let i=0;i<4;i++)cyl(street,[clay,sea,blue,amber][i],-2.36+i*.36,1.232,.18,.14,.32);
   planter(-2.78,1.48,1.26)
 }
 if(!fish){
   const x=cafe?.79:1.93;
   box(street,blue,x,1.21,.65,.117,.3,.123);
   box(street,blue,x,1.4,.65,.46,.32,.071).rotation.x=.16;
   box(street,light,x,1.4,.692,.404,.264,.011).rotation.x=.16
 }
 const host=person.addPerson(street,fish?.4:cafe?-.58:1.3,0,-.52);host.heading=-pi/2;host.gear=0;
 const guest=person.addPerson(street,fish?-1:cafe?.32:1.18,0,1.87);guest.heading=pi/2;guest.gear=0;
 // Channels climb through the floor into the rear service wall.
 const colours=[0x188fd7,0xe5a327,0x50babe,0xdc6f4e];
 const diameters=[.085,.055,.15,.064];
 const levels=[-1.93,-1.51,-.95,-2.31];
 const upX=edge-1.02;
 box(passage,sand,0,-3.47,.22,width+1.55,.26,4.4);
 box(passage,blue,0,-1.81,-1.98,width+1.55,3.1,.17);
 box(passage,sea,0,-3.21,-1.8,width+1.5,.15,.43);
 for(let i=0;i<4;i++){
   const y=levels[i],x=upX+(i-1.5)*.35,z=-1.57+i*.21,r=diameters[i];
   line(passage,colours[i],[-edge-.74,y,z],[edge+.74,y,z],r);
   for(let j=0;j<=width;j++)
     line(passage,metal,[j-edge-.04,y,z],[j-edge+.04,y,z],r+.028);
   line(passage,colours[i],[x,y,z],[x,-.56,z],r);
   line(passage,colours[i],[x,-.56,z],[x,-.56,-1.94],r);
   line(passage,colours[i],[x,-.56,-1.94],[x,2.46,-1.94],r);
   line(passage,colours[i],[x,2.46,-1.94],[x-.91,2.46,-1.94],r)
 }
 for(const x of [-edge+.15,-.45,edge-.14]){
   box(passage,metal,x,-1.08,-1.77,.071,1.38,.12);
   box(passage,white,x,-.55,.23,.12,.28,3.9);
   box(passage,lamp,x,-.71,.23,.096,.06,3.65)
 }
 sign(passage,'Pods  →',-edge+1.38,-.86,1.11,1.62,.42,sea);
 for(let i=0;i<4;i++)box(passage,amber,0,-3.335,1.32+i*.053,width+1.44,.016,.024);
 const tech=person.addPerson(passage,-.84,-3.33,.55);
 Object.assign(tech,{heading:pi/3,shirt:amber,hat:true,cap:true,brim:amber,gear:0});
 // Detail model of a service wall. Pull one course forward to see the keys.
 const shell=0xd0b99a;
 for(const s of [-1,1])for(let row=0;row<5;row++)block(joint,s*1.68,row*.5+.25,-.54,1.31,.68);
 for(let i=0;i<4;i++){
   const x=(i-1.5)*.45,r=diameters[i];
   line(joint,colours[i],[x,-.12,-.55],[x,2.66,-.55],r);
   for(const y of [.37,2.03])line(joint,metal,[x,y-.039,-.55],[x,y+.039,-.55],r+.03)
 }
 for(let row=0;row<5;row++){
   const y=row*.5+.25;
   box(joint,shell,0,y,-.85,2,.48,.14);
   if(row===2||row===3)continue;
   block(joint,0,y,-.21,2,.19)
 }
 for(const s of [-1,1])box(joint,brass,s*1.014,1.24,-.45,.034,2.47,.51);
 const pieces=[new T.Group(),new T.Group()];
 for(const piece of pieces){
   joint.add(piece);
   block(piece,0,0,0,1.98,.19)
 }
 for(let i=0;i<4;i++){
   const x=(i-1.5)*.45;
   box(pieces[0],blue,x,.239,0,.29,.04,.17);
   box(pieces[0],white,x,.316,0,.162,.142,.119)
 }
 function openWall(open){
   for(let i=0;i<pieces.length;i++){
     if(open)pieces[i].position.set(-1.23,.63+i*.92,1.15);
     else pieces[i].position.set(0,1.25+i*.5,-.21)
   }
 }
 openWall(true);
 person.update(0);
 return {building,street,passage,joint,width,openWall,pieces}
}

const descriptions={
 gifts:'Two low counters leave the middle open. Shelves run along the rear wall.',
 cafe:'A wider room makes space for a shared table. The left wall extends to shelter the kitchen.',
 catch:'A shorter frontage and a longer right wall enclose the wash bench and chilled display.',
 wall:'Two blocks pulled forward reveal the channels. Left to right, blue carries water, gold carries power, teal carries air and orange carries sensor cables.',
 services:'A technician can walk beside the pipes towards the pod lane. Individual connections rise through the floor into the shop walls.'
};

function mount(figure){
 const T=window.THREE,canvas=document.createElement('canvas');
 const key=figure.dataset.hallModel,tenant=key==='parts'?'gifts':key==='repair'?'cafe':key;
 let renderer;
 try{
   renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
 }catch{
   figure.querySelector('figcaption').append(' The 3D view needs WebGL.');
   return;
 }
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,80);
 const model=hallSection(T,tenant);
 scene.add(model.building);
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
 renderer.shadowMap.enabled=true;
 renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.toneMapping=T.ACESFilmicToneMapping;
 const sun=new T.DirectionalLight(0xffedd1,2.65);
 sun.castShadow=true;sun.position.set(-5,10,7);
 sun.shadow.mapSize.set(1024,1024);
 Object.assign(sun.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:.1,far:40});
 sun.shadow.camera.updateProjectionMatrix();
 sun.shadow.bias=-.00025;sun.shadow.normalBias=.018;
 const fill=new T.DirectionalLight(0xd0f8ff,1.16);
 fill.position.set(3,1,7);
 scene.add(sun,fill,new T.HemisphereLight(0xfffcf5,0xe5dcca,1.65));
 const toolbar=document.createElement('div'),caption=figure.querySelector('figcaption');
 toolbar.className='hall-tools';toolbar.setAttribute('role','group');toolbar.setAttribute('aria-label','3D views');
 canvas.tabIndex=0;canvas.setAttribute('role','img');
 caption.setAttribute('aria-live','polite');
 const toggle=document.createElement('button');
 toggle.type='button';toggle.className='hall-blocks';
 figure.prepend(toolbar,canvas,toggle);
 let yaw,pitch,view,drag,open;
 function draw(){
   const w=canvas.clientWidth,h=canvas.clientHeight;
   if(!w||!h)return;
   const wall=view==='wall',below=view==='services',aspect=w/h;
   const size=wall?Math.max(6.1/aspect,4.15):Math.max((model.width+3.42)/aspect,below?9.2:6.52);
   const focus=new T.Vector3(0,wall?1.24:below?.026:1.57,wall?0:.36);
   Object.assign(camera,{top:size/2,bottom:-size/2,right:size*aspect/2,left:-size*aspect/2});
   camera.position.setFromSphericalCoords(20,Math.PI/2-pitch,yaw).add(focus);
   camera.lookAt(focus);camera.updateProjectionMatrix();
   renderer.render(scene,camera)
 }
 function select(id){
   view=id;camera.zoom=1;
   const below=id==='services',wall=id==='wall';
   yaw=wall?.46:below?-.17:.22;
   pitch=wall?.31:below?.105:.21;
   model.street.visible=!wall;model.passage.visible=below;model.joint.visible=wall;
   for(const button of toolbar.querySelectorAll('[data-view]'))button.setAttribute('aria-pressed',button.dataset.view===id);
   toggle.hidden=!wall;
   describe(true)
 }
 function describe(showChannels){
   open=showChannels;
   model.openWall(open);
   toggle.textContent=open?'Put the blocks back':'Remove two blocks';
   const detail=open?(view==='shop'?model.width+' m frontage · ':'')+descriptions[view==='shop'?tenant:view]:'The blocks close over the channels. The water, power, air and sensor connections stay in the wall.';
   caption.textContent=detail;
   canvas.setAttribute('aria-label','3D concept. '+detail+' Drag or use arrow keys to turn. Use plus and minus to zoom. Home resets the view.');
   draw()
 }
 toggle.onclick=()=>describe(!open);
 for(const [id,label] of [['shop','Shop'],['wall','Wall detail'],['services','Below hall'],['reset','Reset']]){
   const button=document.createElement('button');
   button.type='button';button.textContent=label;
   if(id!=='reset')button.dataset.view=id;
   button.onclick=()=>select(id==='reset'?view:id);toolbar.append(button)
 }
 const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
 function orbit(x,y){
   yaw=clamp(yaw+x,-1.28,1.28);pitch=clamp(pitch+y,-.08,1.1);draw()
 }
 canvas.onpointerdown=e=>{
   if(e.button!==0||!e.isPrimary)return;
   canvas.setPointerCapture(e.pointerId);drag=e
 };
 canvas.onpointermove=e=>{
   if(drag?.pointerId!==e.pointerId)return;
   orbit((drag.clientX-e.clientX)*.008,(e.clientY-drag.clientY)*.006);drag=e
 };
 canvas.onlostpointercapture=()=>{drag=null};
 canvas.onkeydown=e=>{
   const delta={ArrowRight:[.12,0],ArrowLeft:[-.12,0],ArrowUp:[0,.1],ArrowDown:[0,-.1]}[e.key];
   if(delta)orbit(...delta);
   else if(e.key==='Home')select(view);
   else if(['+','=','-'].includes(e.key)){
     camera.zoom=clamp(camera.zoom*(e.key==='-'?1/1.2:1.2),.64,2.4);draw()
   }else return;
   e.preventDefault()
 };
 function resize(){
   if(!canvas.clientWidth||!canvas.clientHeight)return;
   renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);draw()
 }
 select(key==='parts'?'wall':key==='repair'?'services':'shop');
 new ResizeObserver(resize).observe(canvas);resize()
}

if(typeof document!=='undefined'){
 const observer=new IntersectionObserver(entries=>{
   for(const entry of entries)if(entry.isIntersecting){
     observer.unobserve(entry.target);mount(entry.target)
   }
 },{rootMargin:'180px'});
 document.querySelectorAll('[data-hall-model]').forEach(el=>observer.observe(el))
}
