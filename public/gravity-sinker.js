// Concept section of the SMBI robot bore, pointed down. In the original
// 20 m display, cutter tips move from the collar at y=26 to y=6.
const surface=26,defaultDepth=20,cut=.9,clear=.75,shoulder=2.13;
export function shaftDepth(value){
 const n=Number(value);
 return Number.isFinite(n)?Math.max(8,Math.min(10000,n)):defaultDepth
}
const drumY=30.84,drumR=.32,eyeY=2.54,pipeY=31.56;
const sides=[-1,1],pi=Math.PI,tau=pi*2;
export function gravitySinker(T){
 const part=(p,name,x=0,y=0,z=0)=>{
   const g=new T.Group();g.name=name;g.position.set(x,y,z);p?.add(g);return g
 };
 const group=part(null,'SMBI vertical study'),ground=part(group,'Section through ground'),
   core=part(group,'Uncut core'),plant=part(group,'Surface equipment'),
   gantry=part(group,'Portal hoist'),machine=part(group,'Descending shield'),
   head=part(machine,'Cutterhead'),lining=part(group,'Shaft lining');
 const black=0x101d28,navy=0x203445,slate=0x415d70,grey=0x88a2ac,white=0xdce5de,
   teal=0x028681,gold=0xffad26,red=0xe35731,orange=0xd97724;
 const steel=new T.MeshStandardMaterial({roughness:.42,metalness:.31});
 const earth=new T.MeshStandardMaterial({roughness:1});
 const concrete=new T.MeshStandardMaterial({roughness:.85});
 const lamp=new T.MeshBasicMaterial({color:0x9ae1ff});
 const light=new T.MeshBasicMaterial({color:0xfff2be});
 const cube=new T.BoxGeometry(),round=new T.CylinderGeometry(1,1,1,36),rod=new T.CylinderGeometry(1,1,1,10);
 const up=new T.Vector3(0,1,0),axis=new T.Vector3(0,0,1),pose=new T.Object3D();
 const turn=(a,r)=>new T.Quaternion().setFromAxisAngle(a,r);
 const transverse=turn(axis,-pi/2),flat=turn(new T.Vector3(1,0,0),-pi/2);
 function extrude(shape){
   return new T.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false,curveSegments:32})
 }
 function hoop(inner,outer,open=false){
   const shape=new T.Shape();
   if(open){
     shape.moveTo(outer,0);shape.absarc(0,0,outer,0,pi,false);
     shape.lineTo(-inner,0);shape.absarc(0,0,inner,pi,0,true);shape.closePath()
   }else{
     shape.absarc(0,0,outer,0,tau,false);
     const hole=new T.Path();hole.absarc(0,0,inner,0,tau,true);shape.holes.push(hole)
   }
   return extrude(shape)
 }
 const batches=new Map();
 function add(g,geo,c,x,y,z,w,h,d,q,mat=steel){
   if(c===lamp||c===light)mat=c;
   const key=geo.id+'-'+mat.id;
   if(!batches.has(g))batches.set(g,new Map());
   const list=batches.get(g);
   if(!list.has(key))list.set(key,{geo,mat,items:[]});
   pose.position.set(x,y,z);pose.scale.set(w,h,d);
   if(q)pose.quaternion.copy(q);else pose.rotation.set(0,0,0);
   pose.updateMatrix();list.get(key).items.push([pose.matrix.clone(),c])
 }
 const box=(g,...args)=>add(g,cube,...args);
 const disk=(g,c,x,y,z,r,h,q)=>add(g,round,c,x,y,z,r,h,r,q);
 function beam(g,c,a,b,w,d=w,geo=cube){
   const p=new T.Vector3(...a),v=new T.Vector3(...b).sub(p),h=v.length();
   p.addScaledVector(v,.5);
   add(g,geo,c,p.x,p.y,p.z,w,h,d,turnTo(v.normalize()))
 }
 const turnTo=v=>new T.Quaternion().setFromUnitVectors(up,v);
 const pipe=(g,c,a,b,w)=>beam(g,c,a,b,w,w,rod);
 // The fixed earth has a half-round recess. Matching plugs fill it up to
 // the face, preserving each layer's original thickness below the cutter.
 const section=new T.Shape();
 section.moveTo(-6.8,0);section.lineTo(-cut,0);section.absarc(0,0,cut,pi,0,true);
 section.lineTo(6.8,0);section.lineTo(6.8,4.5);section.lineTo(-6.8,4.5);section.closePath();
 const plug=new T.Shape();plug.absarc(0,0,cut,0,pi,false);plug.closePath();
 const bed=extrude(section),fill=extrude(plug);
 const levels=[3,5.3,5.63,7.2,9.1,9.26,11,12.4,12.6,14.56,15,17.2,19.64,19.9,22,23.5,25.33,25.73,26];
 const colours=[0x5d504c,0x776355,0x665349,0x73594b,0x9d7051,0x825a47,0x906447,0x664f43,0x9e7154,
   0x755749,0x946d54,0xb48c66,0x997752,0xbf9567,0xc69f79,0xba8b5c,0x79593f,0x526853];
 const plugs=[];
 for(let n=0;n<colours.length;n++){
   const h=levels[n+1]-levels[n];
   add(ground,bed,colours[n],0,levels[n],0,1,1,h,flat,earth);
   const m=new T.Mesh(fill,new T.MeshStandardMaterial({color:colours[n],roughness:1}));
   m.name='Bed '+n;m.position.y=levels[n];m.quaternion.copy(flat);core.add(m);plugs.push(m)
 }
 for(let j=0;j<380;j++){
   const x=(j%2?1:-1)*(1.45+(j*.618034%1)*5.17),y=3.2+22.43*(j*.414214%1);
   box(ground,j%3?0x896549:0xd9ad7a,x,y,.002,.04+.22*(j%13)/13,.015+.026*(j%5)/5,.004,turn(axis,.14*Math.cos(j)),earth)
 }
 for(let i=0;i<=40;i++){
   const long=i%10===0;
   box(ground,long?gold:white,long?-1.21:-1.11,surface-i/2,.011,long?.412:.206,long?.063:.028,.015)
 }
 // A bored collar surrounds the machine even at the start of the study.
 add(plant,hoop(.958,1.74),grey,0,surface,0,1,1,.265,flat,concrete);
 add(plant,hoop(.959,1.29),navy,0,26.265,0,1,1,.116,flat);
 add(plant,hoop(.962,1.11),gold,0,26.381,0,1,1,.038,flat);
 for(let j=0;j<24;j++){
   const a=j*tau/24;disk(plant,white,1.194*Math.cos(a),26.418,1.194*Math.sin(a),.033,.075)
 }
 // A real opening through the shield reveals the pump and drive assembly.
 const shell=hoop(.805,.876,true);
 add(machine,shell,grey,0,.39,0,1,1,1.64,flat);
 for(const h of [.40,.71,1.82,2.01])disk(machine,h===.71?teal:navy,0,h,0,.883,.11);
 disk(machine,white,0,2.096,0,.88,.068);
 disk(machine,slate,0,.572,0,.785,.235);
 disk(machine,teal,0,1.27,0,.381,1.08);
 for(let j=0;j<16;j++){
   const a=j*tau/16,dx=Math.cos(a),dz=Math.sin(a);
   disk(machine,grey,dx*.392,1.28,dz*.392,.026,.69);
   if(j%2===0)disk(machine,white,dx*.655,.632,dz*.655,.043,.19)
 }
 for(const side of sides){
   const x=side*.56;
   disk(machine,slate,x,1.186,.19,.143,.78);
   for(const y of [.843,1.526])disk(machine,gold,x,y,.19,.159,.073);
   disk(machine,white,x,1.687,.19,.075,.249);
   pipe(machine,red,[x,.92,.34],[x,.92,.49],.028);
   pipe(machine,red,[x,.92,.49],[x,1.734,.49],.028);
   pipe(machine,red,[x,1.734,.49],[x,1.734,.19],.028);
   box(machine,lamp,side*.42,1.822,.72,.126,.049,.044);
   box(machine,navy,side*.465,2.263,.16,.267,.266,.269);
   disk(machine,gold,side*.465,2.405,.16,.113,.18);
   disk(machine,white,side*.465,2.495,.16,.064,.09)
 }
 disk(machine,slate,0,2.279,-.30,.188,.298);
 disk(machine,teal,0,2.434,-.30,.154,.079);
 // Cutter crown and alternating arms. Lowest tooth touches the rock plane.
 disk(head,navy,0,.245,0,.88,.159);
 disk(head,slate,0,.323,0,.77,.036);
 disk(head,white,0,.116,0,.217,.18);
 for(let n=0;n<16;n++){
   const a=n*tau/16,r=turn(up,a),dx=Math.sin(a),dz=Math.cos(a);
   box(head,n%2?red:gold,.833*dx,.189,.833*dz,.157,.259,.122,r);
   box(head,white,.823*dx,.042,.823*dz,.119,.084,.116,r);
   if(n%2)continue;
   box(head,slate,.497*dx,.122,.497*dz,.117,.101,.553,r);
   for(const radius of [.321,.51,.701])box(head,gold,radius*dx,.048,radius*dz,.082,.096,.105,r)
 }
 // The exposed half of a continuous lining is drawn as one-metre bands.
 // A partial leading band follows the shoulder as the machine descends.
 const liner=hoop(clear,.895,true),rings=[];
 for(let i=0;i<defaultDepth;i++){
   const ring=new T.Mesh(liner,new T.MeshStandardMaterial({color:i%2?0x9fb0b4:0x889da4,roughness:.75}));
   ring.name='Lining band '+(i+1);
   ring.quaternion.copy(flat);ring.receiveShadow=true;lining.add(ring);rings.push(ring)
 }

 // Surface A-frames carry two independent winches on either side of a
 // central return riser. No drive axle crosses the path of that riser.
 const drums=[];
 for(const s of sides){
   const x=s*2.22;
   box(plant,grey,s*4.275,26.13,-.69,5.05,.26,4.96,null,concrete);
   for(const k of sides){
     box(gantry,navy,x,26.358,k*1.29,.776,.196,.749);
     beam(gantry,teal,[x,26.44,k*1.29],[x,30.73,k*.42],.257,.257);
     beam(gantry,slate,[x,28.73,k*.834],[s*1.19,30.51,k*.598],.13,.129);
     box(gantry,gold,x,26.63,k*1.243,.289,.215,.317)
   }
   for(let j=0;j<4;j++)box(gantry,slate,x,27.23+j*.96,0,.137,.122,2.29-j*.391);
   box(gantry,slate,0,30.59,s*.715-.16,4.88,.286,.237);
   box(gantry,white,0,30.766,s*.715-.16,4.93,.067,.281);
   box(gantry,navy,s*1.45,30.447,-.16,1.431,.148,1.53);
   box(gantry,grey,x,30.98,-.16,.49,.482,1.59);
   box(gantry,lamp,x,31.26,-.16,.254,.104,.251);
   disk(gantry,teal,s*1.498,drumY,-.16,.345,.918,transverse);
   for(let j=0;j<7;j++)disk(gantry,navy,s*(1.18+j*.109),drumY,-.16,.372,.044,transverse);
   disk(gantry,white,s*.858,drumY,-.16,.175,.393,transverse);
   disk(gantry,slate,s*.685,drumY,-.16,.082,.918,transverse);
   box(gantry,navy,s*.209,30.72,-.16,.058,.457,1.32);
   const spool=part(gantry,'Winch '+(s===1?'R':'L'),s*.465,drumY,-.16);drums.push(spool);
   disk(spool,slate,0,0,0,drumR-.016,.352,transverse);
   for(const k of sides)disk(spool,gold,k*.189,0,0,.371,.041,transverse);
   for(let j=-3;j<=3;j++)disk(spool,grey,j*.048,0,0,drumR-.007,.023,transverse);
   box(spool,white,0,.313,0,.254,.026,.035)
 }
 // A surface receiver and a dry control cabinet complete the display.
 box(plant,navy,-4.54,26.39,-.957,2.66,.26,3.12);
 box(plant,white,-4.54,27.42,-.957,2.51,1.82,2.932);
 box(plant,teal,-4.54,28.37,-.957,2.641,.136,3.081);
 box(plant,navy,-4.54,27.464,.531,2.268,1.457,.058);
 for(let n=0;n<3;n++){
   box(plant,lamp,-5.199+n*.642,27.943,.576,.486,.132,.032);
   for(let k=0;k<5;k++)box(plant,slate,-5.199+n*.642,26.96+k*.15,.574,.54,.061,.037)
 }
 disk(plant,navy,4.57,26.43,-.84,1.3,.34);
 disk(plant,teal,4.57,27.71,-.84,1.167,2.223);
 for(const h of [26.67,27.27,28.42,28.833])disk(plant,grey,4.57,h,-.84,1.203,.083);
 disk(plant,white,4.57,28.932,-.84,.881,.136);
 disk(plant,slate,4.57,29.109,-.30,.263,.258);
 pipe(plant,slate,[0,pipeY,-.30],[4.57,pipeY,-.30],.105);
 for(const x of [0,4.57])disk(plant,gold,x,pipeY,-.30,.143,.26);
 pipe(plant,slate,[4.57,29.16,-.30],[4.57,pipeY,-.30],.105);
 for(const x of [1.37,2.22,3.11])disk(plant,orange,x,pipeY,-.30,.13,.139,transverse);
 box(plant,slate,2.22,31.32,-.30,.22,.228,.247);
 let ticks;
 for(const [g,list] of batches)for(const {geo,mat,items} of list.values()){
   const mesh=new T.InstancedMesh(geo,mat,items.length);
   if(g===ground&&geo===cube&&mat===steel)ticks=mesh;
   items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);if(typeof c==='number')mesh.setColorAt(i,new T.Color(c))});
   mesh.castShadow=mesh.receiveShadow=mat===steel;g.add(mesh)
 }
 const lines=new T.InstancedMesh(rod,new T.MeshStandardMaterial({color:0xe2e9eb,metalness:.32}),2);
 lines.name='Suspension lines';lines.frustumCulled=false;group.add(lines);
 const riser=new T.Mesh(round,new T.MeshStandardMaterial({color:0x297b87,metalness:.13}));
 riser.name='Return riser';group.add(riser);
 let travel=defaultDepth,position=0,status='hold',extension,extraTicks;
 const layers=levels.slice();
 function setDepth(value){
   const next=shaftDepth(value);
   if(next===travel)return;
   travel=next;
   // Only the illustrative beds adapt to depth. Keep the tool, casing
   // diameter and half-metre ruler at their actual display scale.
   const scale=(travel+3)/(defaultDepth+3);
   ground.scale.y=scale;
   ground.position.y=surface*(1-scale);
   ticks.scale.y=1/scale;
   ticks.position.y=surface*(1-1/scale);
   ticks.count=Math.min(41,Math.floor(2*travel)+1);
   for(let i=0;i<levels.length;i++)layers[i]=surface-(surface-levels[i])*scale;
   plugs.forEach((p,i)=>p.position.y=layers[i]);
   // Grow the pool lazily, retaining the original 20 m archival scene.
   // Deep sections use a continuous upper lining above the last 60 bands.
   while(rings.length<Math.min(60,Math.ceil(travel))){
     const band=rings[rings.length%2].clone();
     band.name='Lining band '+(rings.length+1);
     lining.add(band);rings.push(band)
   }
   if(travel>60&&!extension){
     extension=rings[0].clone();extension.name='Continuous upper lining';lining.add(extension)
   }
   if(travel>20&&!extraTicks){
     extraTicks=new T.InstancedMesh(cube,steel,80);
     extraTicks.name='Depth marks';extraTicks.frustumCulled=false;
     pose.rotation.set(0,0,0);
     for(let i=0;i<80;i++){
       const long=(i+1)%10===0;
       pose.position.set(long?-1.21:-1.11,surface-20-(i+1)/2,.011);
       pose.scale.set(long?.412:.206,long?.063:.028,.015);
       pose.updateMatrix();extraTicks.setMatrixAt(i,pose.matrix);
       extraTicks.setColorAt(i,new T.Color(long?gold:white))
     }
     group.add(extraTicks)
   }
   if(extraTicks)extraTicks.count=Math.max(0,Math.min(80,Math.floor(2*travel)-40));
   update({fraction:position,mode:status})
 }
 function update({fraction=0,mode='hold'}={}){
   position=Number.isFinite(fraction)?Math.min(1,Math.max(0,fraction)):0;
   status=mode;
   const depth=travel*position;
   const face=surface-depth;
   machine.position.y=face;head.rotation.y=depth*tau*2.25;
   lamp.color.setHex(mode==='hold'?0x9ae1ff:0xffc258);
   plugs.forEach((p,i)=>{
     const height=Math.max(0,Math.min(face,layers[i+1])-layers[i]);
     p.visible=height>0;p.scale.z=p.visible?height:1
   });
   const upper=Math.max(0,Math.ceil(depth-shoulder)-rings.length);
   if(extension){
     extension.visible=upper>0;
     extension.position.y=surface-upper;
     extension.scale.z=upper||1
   }
   if(extraTicks)extraTicks.position.y=-5*Math.max(0,Math.ceil((depth-60)/5));
   rings.forEach((ring,i)=>{
     const top=surface-upper-i,h=Math.max(0,Math.min(1,top-face-shoulder));
     ring.visible=h>1e-7;
     ring.position.y=top-h;
     ring.scale.z=ring.visible?h-Math.min(.012,h*.04):1
   });
   const base=face+eyeY;
   pose.rotation.set(0,0,0);
   pose.scale.set(.021,drumY-base,.021);
   sides.forEach((s,i)=>{
     pose.position.set(s*.465,(base+drumY)/2,.16);
     pose.updateMatrix();lines.setMatrixAt(i,pose.matrix);
     drums[i].rotation.x=depth/drumR
   });
   lines.instanceMatrix.needsUpdate=true;
   const start=face+2.4735;
   riser.position.set(0,(pipeY+start)/2,-.30);
   riser.scale.set(.102,pipeY-start,.102)
 }
 update();
 return {group,update,setDepth}
}
