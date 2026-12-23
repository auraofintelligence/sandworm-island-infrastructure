// +Z runs along the bore. The local arc faces +X. Reflect the carriage and
// all three guides for the left track. A single pod can extend beyond x=0.
const {PI,sin,cos}=Math;
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
import {seatMockup} from './brisbane-links.js'
import {toolbox,workGear,daypack,cargoModule,carriers} from './pod-kits.js';
import {wheelchair,walker} from './pod-mobility.js';
import {sceneControls} from './scene-controls.js';
const {width:seatWidth,bottom:seatBottom,top:seatTop}=seatMockup;

// The requested clear rectangle can fit even when the actual seat cannot.
// Keep the same full-size mock-up for every diameter and both directions.
function seatPosition({p,f,width,height,skin=.04,boxX=f+skin,fits}){
 if(!fits||![boxX,width,height].every(Number.isFinite))return null;
 const half=height/2,inner=p-skin,eps=1e-8;
 if(width+eps<seatWidth||height+eps<seatTop-seatBottom)return null;
 if(boxX<f+skin-eps||Math.hypot(Math.max(Math.abs(boxX),Math.abs(boxX+width)),half)>inner+eps)return null;
 return {x:boxX+width/2,y:clamp(0,-half-seatBottom,half-seatTop)};
}

export function releasePods(root){
 const assets=new Set();
 root.traverse(o=>{
   if(o.isInstancedMesh)assets.add(o);
   if(o.geometry)assets.add(o.geometry);
   for(const mat of [].concat(o.material||[])){
     assets.add(mat);
     if(mat.map)assets.add(mat.map);
   }
 });
 assets.forEach(asset=>asset.dispose());
}

// Both Brisbane and the SMBI service pod run on these same wall guides.
// Coordinates use the caller's units (metres or millimetres).
export function podParts(T){
 function part(parent,geo,material,x=0,y=0,z=0){
   const mesh=new T.Mesh(geo,material);
   mesh.position.set(x,y,z);parent.add(mesh);return mesh;
 }
 const cube=new T.BoxGeometry();
 function box(parent,mat,x,y,z,w,d,l){
   const obj=part(parent,cube,mat,x,y,z);
   obj.scale.set(w,d,l);return obj;
 }
 function radial(parent,a){
   const group=new T.Group();parent.add(group);group.rotation.z=a;return group;
 }
 function solid(shape,length){
   return new T.ExtrudeGeometry(shape,{depth:length,bevelEnabled:false,curveSegments:40});
 }
 function band(inner,outer,a,b,length){
   const shape=new T.Shape();
   shape.absarc(0,0,outer,a,b,false);shape.absarc(0,0,inner,b,a,true);
   shape.closePath();return solid(shape,length);
 }
 return {part,box,radial,solid,band};
}

export function wallGuides(T,track,pod,{r,p,f,contactAngle,end,stations=[0]},{iron,steel,rubber,amber,gasket}){
 const {radial,part,band,box}=podParts(T),gap=r-p,wheels=[];
 // The rail running surface and the wheel meet at exactly p + .78 gap.
 // A radial bracket holds a transverse axle. No cross-bore supports.
 const wheelRadius=.305*gap,tread=p+.78*gap,axle=tread-wheelRadius;
 for(const a of [-contactAngle,0,contactAngle]){
   const guide=radial(track,a);
   guide.name=a===0?'Side guide':a>0?'Top guide':'Bottom guide';
   const w=Math.min(.095*p,.81*gap,(p*cos(a)-f)*1.35);
   const railWidth=Math.max(.001,w);
   const theta=Math.atan(railWidth*.5/r);
   part(guide,band(r-gap*.065,r,-theta,theta,end*2),iron,0,0,-end);
   box(guide,iron,r-.116*gap,0,0,.11*gap,.37*railWidth,end*2);
   box(guide,steel,r-.195*gap,0,0,.05*gap,.88*railWidth,end*2).name='Running face';
   const treadGeo=new T.CylinderGeometry(wheelRadius,wheelRadius,railWidth*.54,40);
   for(const z of stations){
     const truck=radial(pod,a);
     truck.name='Roller carriage';truck.position.z=z;
     const wheel=part(truck,treadGeo,rubber,axle,0,0);wheel.name='Roller';wheels.push(wheel);
     const pad=Math.atan(railWidth*.5/p);
     part(truck,band(p,p+.14*gap,-pad,pad,.94*gap),amber,0,0,-.47*gap);
     for(const s of [-1,1]){
       box(truck,amber,p+.346*gap,s*.393*railWidth,0,.413*gap,.17*railWidth,.369*gap);
       part(truck,new T.CylinderGeometry(.148*gap,.148*gap,.18*railWidth,16),steel,axle,s*.402*railWidth);
       part(wheel,new T.CylinderGeometry(.218*gap,.218*gap,.025*railWidth,24),iron,0,s*.281*railWidth);
       box(wheel,steel,.158*gap,s*.30*railWidth,0,.058*gap,.012*railWidth,.047*gap);
     }
     part(truck,new T.CylinderGeometry(.079*gap,.079*gap,1.08*railWidth,6),gasket,axle);
   }
 }
 return {wheels,wheelRadius,sideRailX:tread};
}

// Round the edges of a full-size box without changing its envelope.
// Each face has two bevel strips on either side of its flat centre.
function pad(T,parent,mat,x,y,z,w,h,d,r,name=''){
 const g=new T.BoxGeometry(2,2,2,5,5,5);
 const {position,normal}=g.attributes,n=new T.Vector3(),q=new T.Vector3();
 for(let i=0;i<position.count;i++){
   q.fromBufferAttribute(position,i);
   const sx=Math.sign(q.x),sy=Math.sign(q.y),sz=Math.sign(q.z);
   n.set(q.x-sx*.2,q.y-sy*.2,q.z-sz*.2).normalize();
   position.setXYZ(i,sx*(w/2-r)+r*n.x,sy*(h/2-r)+r*n.y,sz*(d/2-r)+r*n.z);
   normal.setXYZ(i,n.x,n.y,n.z);
 }
 const obj=new T.Mesh(g,mat);
 obj.name=name;obj.position.set(x,y,z);parent.add(obj);
 return obj;
}

// The seat stays within the same 560 × 991 mm mock-up as the section
// study. Chair-local +Z faces the windscreen, on either track.
function passengerSeat(T,parent,seat,{iron,steel,gasket,amber,paint,lamp}){
 const {box,part}=podParts(T);
 const chair=new T.Group();parent.add(chair);
 chair.name='Seat';chair.position.set(seat.x,seat.y,.14);
 const fabric=color=>new T.MeshStandardMaterial({color,roughness:.88});
 const weave=fabric(0x247484),piping=fabric(0xb4e1d3),shell=fabric(0x12323d);
 const fibres=new Uint8Array(128*128*4);
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){
   const n=(x+y*128)*4,shade=(x+y)%4===0?133:211+(x*11+y*29)%45;
   fibres[n]=fibres[n+1]=fibres[n+2]=shade;fibres[n+3]=255;
 }
 weave.map=new T.DataTexture(fibres,128,128);
 weave.map.wrapS=weave.map.wrapT=T.RepeatWrapping;
 weave.map.repeat.set(3,3);weave.map.magFilter=T.LinearFilter;
 weave.map.generateMipmaps=true;weave.map.minFilter=T.LinearMipmapLinearFilter;
 weave.map.needsUpdate=true;
 const leather=fabric(0xe1ae74),edge=fabric(0x925430);
 const block=(...args)=>pad(T,...args);
 block(chair,iron,0,-.364,0,.50,.054,.445,.024,'Seat base');
 block(chair,shell,0,-.332,.017,.527,.06,.488,.029);
 block(chair,weave,0,-.274,.032,.436,.109,.46,.051,'Seat cushion');
 const back=new T.Group();
 chair.add(back);back.position.set(0,.054,-.191);back.rotation.x=-.145;
 block(back,shell,0,.006,-.037,.526,.726,.095,.047,'Reclining shell');
 block(back,shell,0,.023,.025,.346,.625,.07,.034);
 block(back,weave,0,.025,.019,.333,.616,.078,.038,'Back cushion');
 // Lumbar support, stitched ribs and adjustable head pad.
 for(let i=0;i<6;i++){
   const bulge=i===0?.022:i===1?.012:0;
   block(back,weave,0,-.167+i*.086,.049+bulge,.309,.084,.058,.028);
 }
 for(const s of [-1,1]){
   block(back,weave,.198*s,.028,.022,.098,.607,.142,.048,'Side bolster').rotation.y=-s*.16;
   block(back,piping,.159*s,.028,.079,.005,.526,.006,.002);
   block(chair,weave,s*.202,-.261,.021,.062,.112,.438,.03);
   box(back,steel,s*.078,.367,-.04,.023,.114,.018);
   block(back,paint,s*.261,.09,-.024,.007,.409,.031,.003);
 }
 block(chair,shell,0,.484,-.248,.377,.214,.123,.058);
 block(chair,edge,0,.496,-.211,.36,.208,.111,.052);
 block(chair,leather,0,.496,-.182,.352,.196,.119,.056,'Headrest');
 // The two ends of a lap belt meet on the empty cushion.
 const belt=fabric(0x182630);
 for(const s of [-1,1]){
   const web=block(chair,belt,s*.117,-.2,.005,.186,.006,.046,.003);
   web.rotation.z=s*.096;
 }
 block(chair,steel,0,-.207,.005,.077,.017,.052,.007,'Lap buckle');
 block(chair,belt,.013,-.201,.005,.055,.024,.06,.01);
 block(chair,amber,.013,-.188,.005,.031,.005,.031,.002);
 for(const s of [-1,1]){
   const x=s*.246;
   block(chair,iron,x,-.177,-.032,.047,.291,.109,.021).rotation.x=-.21;
   block(chair,shell,x,-.052,.044,.068,.074,.394,.031);
   block(chair,leather,x,-.018,.005,.067,.047,.313,.022,'Armrest');
   if(s===1){
     // Recessed help and reading light buttons at the end of one arm.
     const control=block(chair,gasket,x,-.015,.206,.061,.031,.1,.012,'Passenger controls');
     for(const [m,z] of [[lamp,-.021],[amber,.021]]){
       part(control,new T.CylinderGeometry(.016,.016,.004,18),steel,0,.016,z);
       part(control,new T.CylinderGeometry(.012,.012,.005,18),m,0,.018,z);
     }
   }else block(chair,leather,x,-.02,.195,.063,.043,.083,.02);
 }
 return chair;
}

// A shallow shelf behind the seat leaves the footwell clear. All loads
// are full size and use the seat's checked cross-section, even in a
// smaller one-way bore. The belt runs around the case or shopping tote.
function luggage(T,parent,grocery,palette){
 const {box,part}=podParts(T);
 const {gasket,steel,iron,amber}=palette;
 const paint=color=>new T.MeshStandardMaterial({color,roughness:.68});
 const bag=new T.Group();bag.name=grocery?'Grocery tote':'Cabin case';
 parent.add(bag);
 const strap=paint(0x143844),web=paint(0x1c7760),fabric=paint(0xe5ab60);
 pad(T,bag,iron,0,.005,0,.512,.036,.422,.014,'Luggage tray');
 for(const side of [-1,1]){
   pad(T,bag,steel,0,.053,side*.202,.512,.067,.018,.008);
   pad(T,bag,steel,side*.247,.041,0,.018,.042,.386,.008);
 }
 const tube=(material,path,size)=>{
   const curve=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)));
   part(bag,new T.TubeGeometry(curve,16,size,8),material);
 };
 if(grocery){
   // Open canvas tote with folded hem, apples, oranges, greens and bread.
   pad(T,bag,fabric,0,.04,0,.42,.034,.294,.016);
   for(const s of [-1,1]){
     pad(T,bag,fabric,s*.198,.184,0,.024,.302,.294,.011);
     pad(T,bag,fabric,0,.184,s*.136,.394,.302,.022,.01);
     pad(T,bag,web,s*.201,.33,0,.02,.026,.30,.008);
     pad(T,bag,web,0,.33,s*.141,.39,.026,.019,.008);
     const x=s*.214;
     tube(web,[[x,.132,-.076],[x,.32,-.076],[x*.9,.413,-.059],[x*.86,.44,0],
       [x*.9,.413,.059],[x,.32,.076],[x,.132,.076]],.011);
   }
   const sphere=new T.SphereGeometry(1,16,12);
   function oval(m,x,y,z,w,h,d,tilt=0){
     const item=part(bag,sphere,m,x,y,z);
     item.scale.set(w,h,d);item.rotation.x=tilt;
   }
   const fruit=[paint(0xdd381e),paint(0x98c73b),paint(0xff8b15)];
   const leaf=paint(0x398743),crust=paint(0xc87622),flour=paint(0xffdf98);
   box(bag,strap,0,.298,0,.38,.04,.26);
   for(let i=0;i<5;i++){
     const x=[-.105,-.035,.09,.118,.01][i],z=[.05,-.043,.086,-.048,.049][i];
     oval(fruit[i%3],x,.353,z,.046,.052,.047);
     oval(leaf,x,.405,z+.01,.012,.005,.025,.35);
   }
   oval(crust,-.113,.418,-.067,.044,.167,.046,-.32);
   for(let n=0;n<3;n++)oval(flour,-.081,.454+n*.034,-.075-n*.011,.014,.011,.028,.13);
   for(let n=0;n<5;n++)oval(n%2?leaf:fruit[1],.04,.417,.057,.021,.115,.025,-.73+n*.36);
 }else{
   const caseBlue=paint(0x197695);
   pad(T,bag,caseBlue,0,.243,0,.344,.44,.276,.036);
   for(const side of [-1,1]){
     pad(T,bag,strap,side*.164,.249,0,.018,.44,.286,.009);
     for(const z of [-.102,-.054,.054,.102])pad(T,bag,caseBlue,side*.179,.24,z,.015,.38,.029,.007);
     for(const z of [-.146,.146])box(bag,strap,side*.146,.237,z,.041,.429,.018);
     box(bag,steel,.08*side,.489,0,.018,.055,.031);
   }
   box(bag,gasket,0,.52,0,.19,.025,.042);
 }
 const depth=grocery?.161:.166;
 for(const side of [-1,1]){
   box(bag,strap,0,.169,side*depth,.46,.047,.014);
   box(bag,strap,side*.223,.169,0,.014,.047,2*depth);
   box(bag,amber,side*.235,.169,0,.011,.066,.085);
   box(bag,gasket,side*.242,.169,0,.005,.028,.051);
   for(const z of [-depth,depth])box(bag,strap,side*.223,.089,z,.014,.134,.014);
 }
 return bag;
}

// Keep each item at its measured size. The lower shelf is just above
// the deck. The upper tray rests directly on the crossbar of the rack.
function storage(T,interior,layout,seat,deck,nose,side,palette){
 const {box}=podParts(T),{iron,amber,steel,gasket}=palette;
 const work=layout==='work',family=layout==='family';
 const z=family||layout==='wheelchair'?-nose+.335:layout==='easy'?-.83:-.53;
 const rack=new T.Group();rack.name='Rear shelves';interior.add(rack);
 rack.position.set(seat.x,deck,z);
 const columns=family?[-.303,.303]:[0];
 const levels=work?[.036,.41,.784]:[.036,seat.y-deck-.013];
 const width=family?1.19:.58;
 const frame=new T.Group();frame.name='Luggage support';rack.add(frame);
 for(const y of levels){
   box(frame,iron,0,y-.018,0,width,.036,.49).name='Shelf';
   for(const s of [-1,1])box(frame,amber,s*(width/2-.005),y-.01,0,.012,.013,.475);
 }
 for(const x of [-(width/2-.016),width/2-.016])for(const end of [-1,1]){
   const height=levels.at(-1);
   box(frame,steel,x,height/2,end*.228,.03,height,.03);
 }
 let load;
 for(const [i,y] of levels.entries())for(const x of columns){
   const pack=family?i===1:side<0&&i===0;
   const kit=work?[toolbox,workGear,daypack][i]:pack?daypack:null;
   if(kit){
     load=kit(T,rack);
     load.position.set(x,y,0);
     for(const s of [-1,1]){
       box(rack,gasket,x+s*.216,y+.112,0,.015,.044,.402).name='Retaining strap';
       box(rack,amber,x+s*.226,y+.112,0,.011,.05,.072);
       for(const end of [-1,1])box(rack,steel,x+s*.216,y+.06,end*.203,.019,.12,.018);
     }
   }else{
     load=luggage(T,rack,i===1?side>0:family&&x>0,palette);
     load.position.set(x,y+.013,0);
   }
 }
 return load;
}

function mobilityBay(T,interior,layout,seat,deck,palette){
 const {box,part}=podParts(T),{iron,amber,gasket}=palette;
 const x=seat.x;
 if(layout==='easy'){
   walker(T,interior).position.set(x,deck,-.351);
   for(const side of [-1,1]){
     const grip=x+side*.339;
     box(interior,iron,grip,deck+.27,.36,.041,.54,.041);
     pad(T,interior,amber,grip,deck+.783,.36,.042,.59,.042,.02,'Standing grip');
     pad(T,interior,gasket,grip,deck+.023,.36,.09,.046,.1,.018);
   }
 }else{
   wheelchair(T,interior).position.set(x,deck,.05);
   for(const s of [-1,1])for(const end of [-1,1]){
     const anchor=new T.Vector3(x+s*.402,deck+.012,.05+end*.544);
     const pickup=new T.Vector3(x+s*.226,deck+.28,.05+(end<0?-.21:.185));
     const strap=part(interior,new T.TubeGeometry(new T.LineCurve3(anchor,pickup),1,.015,8),amber);
     strap.name='Wheelchair tie-down';
     box(interior,iron,anchor.x,anchor.y,anchor.z,.111,.024,.09);
   }
   for(const z of [-.58,.68])box(interior,iron,x+.52,deck+.47,z,.045,.94,.045);
   pad(T,interior,amber,x+.52,deck+.94,.05,.05,.05,1.36,.025,'Support rail');
   box(interior,amber,.193,deck+.004,.05,.038,.008,1.42).name='Door edge';
 }
}

// Roll about a transverse axle at the running speed of each carriage.
export function movePod(car,z){
 car.pod.position.z=z;
 for(const wheel of car.wheels)wheel.rotation.y=z/car.wheelRadius;
}

// Look back from inside the front window. Transform from the chair's
// local axes so this also works on the mirrored, reversible carriage.
export function lookInside(T,camera,car,aspect,turn=0,tilt=0){
 if(carriers.includes(car.layout)&&car.layout!=='camp'){
   const rack=car.interior.getObjectByName('Rear shelves')
   // The camera looks across the free end of the dedicated cargo bay.
   const target=rack.localToWorld(new T.Vector3(0,.58,.55))
   const x=clamp(.34+turn,-.48,.61),y=clamp(.83+tilt,.22,1.2)
   camera.position.copy(rack.localToWorld(new T.Vector3(x,y,1.36)))
   camera.fov=82;camera.clearViewOffset();camera.aspect=aspect;camera.updateProjectionMatrix()
   camera.up.set(0,1,0);camera.lookAt(target);return
 }
 const accessible=car.layout==='wheelchair',family=car.layout==='family'||car.layout==='camp';
 const chair=car.interior.getObjectByName(accessible?'Wheelchair':'Seat');
 const lift=accessible?.49:.02,offset=family?.303:0;
 const yaw=clamp(.26+turn,-.26,.54),pitch=clamp(.17+tilt,-.19,.47),d=car.layout==='camp'?.84:accessible?1.27:family?1.07:.86;
 const aim=chair.localToWorld(new T.Vector3(offset,lift,0));
 // Keep the lens inside the glass even on the smallest seat trials.
 const y=lift+d*sin(pitch),x=chair.position.x+offset;
 const reach=Math.sqrt((car.inner-.04)**2-(chair.position.y+y)**2);
 const dx=clamp(d*sin(yaw)*cos(pitch),Math.max(-reach,car.door+.04)-x,reach-x);
 camera.position.copy(chair.localToWorld(new T.Vector3(offset+dx,y,d*cos(yaw)*cos(pitch))));
 camera.fov=2*Math.atan(Math.max(.9,.58/aspect)/d)*180/PI;
 camera.clearViewOffset();camera.aspect=aspect;camera.updateProjectionMatrix();
 camera.up.set(0,1,0);camera.lookAt(aim);
}

export function buildPodTunnel(T,root,data,layout='solo'){
 const carrier=carriers.includes(layout),camp=layout==='camp',cargo=carrier&&!camp;
 const family=layout==='family',accessible=layout==='wheelchair',easy=layout==='easy';
 const {r,p,f,h,lanes,contactAngle,outer=r+.12,skin=.04}=data;
 const seat=carrier&&(data.cut!==4.5||data.width<1.45||data.height<1.9||lanes!==2)?null:seatPosition(data);
 // Each end adds 0.137 p for taper, 0.016 p for the headlight centre
 // and half the 0.009 p lens. Keep service variants at 3 m overall.
 const edge=Math.acos(f/p),end=Math.max(4.7,6.2*p),nose=carrier?1.5-.1575*p:Math.max(1,.86*p);
 const mat=(color,metalness=.12,roughness=.45)=>new T.MeshStandardMaterial({color,metalness,roughness});
 const pearl=mat(0xe7eff1,.28,.31),steel=mat(0xa5b7c1,.65,.31),iron=mat(0x344752,.62,.42);
 const gasket=mat(0x0c2028,.16,.67),rubber=mat(0x0d141b,.05,.94),amber=mat(0xf8a626,.27,.35);
 const lamp=new T.MeshBasicMaterial({color:0xe2ffff});
 const glass=mat(0x143646,.42,.19),sill=mat(0x285368,.48,.24);
 // The window outlines and paint share the body surface like decals.
 for(const [i,m] of [gasket,glass,sill].entries()){
   m.polygonOffset=true;m.polygonOffsetFactor=-1-i;m.polygonOffsetUnits=-2-i*3;
 }
 const concrete=mat(0xb3b8b5,.04,.9),joint=mat(0x424f55,.11,.78);
 const pixels=new Uint8Array(256*256*4);
 let seed=651;
 for(let i=0;i<pixels.length;i+=4){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   const k=seed>>>24;
   pixels[i]=pixels[i+1]=pixels[i+2]=k<5?135:205+(k>>3);pixels[i+3]=255;
 }
 const map=new T.DataTexture(pixels,256,256);
 map.wrapS=map.wrapT=T.RepeatWrapping;map.needsUpdate=true;
 map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;
 concrete.map=concrete.bumpMap=map;concrete.bumpScale=.003;
 const {part,box,radial,solid,band}=podParts(T);
 // Split the wall at the crown and invert. Only the near half is lifted
 // out for inspection. The unbroken longitudinal tracks stay in place.
 const halves=[],train=[];
 const pitch=end*2/14;
 const segment=band(r,outer,-PI/6+.003,PI/6-.003,pitch-.009*p);
 const seam=band(r+.006*p,outer-.006*p,-PI/2,PI/2,2*end-.03*p);
 const rim=band(r,outer,-PI/2,PI/2,.033*p);
 for(const side of [-1,1]){
   const wall=radial(root,0);wall.scale.x=side;
   halves.push({side,wall});
   part(wall,seam,joint,0,0,-end+.015*p);
   for(const angle of [-PI/3,0,PI/3]){
     const row=radial(wall,angle);
     const cast=new T.InstancedMesh(segment,concrete,14);
     for(let i=0;i<14;i++)cast.setMatrixAt(i,new T.Matrix4().makeTranslation(0,0,-end+pitch*i+.0045*p));
     row.add(cast);
   }
   for(const z of [-end-.033*p,end])part(wall,rim,steel,0,0,z);
 }

 // Every axial section of the body is a circular segment. At scale 1 its
 // outer edge is exactly p and the chord is x=f from -h to h.
 const cx=(p+f)/2;
 function profile(scale){
   const x=cx*(1-scale),s=new T.Shape();
   s.moveTo(x+scale*f,-scale*h);
   s.absarc(x,0,p*scale,-edge,edge,false);s.closePath();return s;
 }
 function bevel(a,b,z0,z1){
   const coords=[],indices=[];
   for(const [scale,z] of [[a,z0],[b,z1]]){
     for(let i=0;i<=72;i++){
       const angle=edge*(2*i/72-1);
       coords.push(cx+(p*cos(angle)-cx)*scale,p*sin(angle)*scale,z);
     }
   }
   for(let i=0;i<73;i++){
     const j=(i+1)%73;
     indices.push(i,j,j+73,i,j+73,i+73);
   }
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(coords,3));
   g.setIndex(indices);g.computeVertexNormals();return g;
 }
 // Sample the lining's inner arc explicitly so the pedestal foot lands
 // on the actual polygon edges, even when it straddles the bottom point.
 const inner=p-skin,innerEdge=Math.acos((f+skin)/inner);
 const innerArc=Array.from({length:161},(_,i)=>{
   const a=innerEdge*(i/80-1);
   return new T.Vector2(inner*cos(a),inner*sin(a));
 });
 const bowl=innerArc.slice(0,81);
 function floorAt(x){
   const i=bowl.findIndex(pt=>pt.x>=x);
   if(i<0)return bowl.at(-1).y;
   if(i===0)return bowl[0].y;
   const l=bowl[i-1],r=bowl[i];
   return l.y+(r.y-l.y)*(x-l.x)/(r.x-l.x);
 }
 function carriage(side){
   const track=radial(root,0);track.scale.x=side;
   const pod=radial(track,0),lamps=[],caps=[];
   const stripeColour={camp:0xd27828,goods:0x009b87,chilled:0x0fa9c5,frozen:0x3156bd,waste:0xb13726}[layout];
   const paint=mat(stripeColour??(side<0?0x049a9a:0xf19325),.32,.28);
   paint.polygonOffset=true;paint.polygonOffsetFactor=-1;paint.polygonOffsetUnits=-2;
   // The swept D section is unchanged. Glazed apertures now continue
   // through both skins, so luggage and the seat can be seen side-on.
   const pane=mat(0x5fc6db,.15,.21);
   pane.transparent=true;pane.opacity=.18;pane.depthWrite=false;pane.side=T.DoubleSide;
   pane.forceSinglePass=true;
   const gap=r-p,truckZ=nose-.61*gap,pillar=truckZ-.51*gap;
   const lower=accessible||family||carrier?-.643:-.38*h,upper=.73*h;
   const base=Math.asin(lower/p),top=Math.asin(upper/p);
   function shellBand(a,b,m,z0,z1){
     const geo=band(p-skin,p,a,b,z1-z0);
     part(pod,geo,m,0,0,z0);
   }
   // From the curved front back to the chord. The roof and sill finish
   // on the same verticals as the insulated flat door frame.
   for(const [sign,angle,level] of [[1,top,upper],[-1,-base,-lower]]){
     const a=angle+.038,s=new T.Shape();
     s.absarc(0,0,p,a,edge,false);
     s.lineTo(f,level);s.lineTo(f+skin,level);
     s.absarc(0,0,inner,innerEdge,a,true);
     s.closePath();
     part(pod,solid(s,2*nose),pearl,0,0,-nose).scale.y=sign;
     const frame=radial(pod,0);frame.scale.y=sign;
     part(frame,band(inner,p,angle,a,2*nose),gasket,0,0,-nose);
     box(frame,gasket,f+skin/2,level-.017*p,0,skin,.034*p,2*nose);
   }
   const outer=(a,b,m,z0,z1)=>{
     const geo=new T.CylinderGeometry(p,p,z1-z0,56,1,true,PI/2+a,b-a);
     const mesh=part(pod,geo,m,0,0,(z0+z1)/2);
     mesh.rotation.x=PI/2;
     return mesh;
   };
   for(const side of [-1,1]){
     const middle=(nose+pillar)*side/2;
     shellBand(base,top,pearl,middle-(nose-pillar)/2,middle+(nose-pillar)/2);
     box(pod,pearl,f+skin/2,(upper+lower)/2,middle,skin,upper-lower,nose-pillar);
   }
   const mid=-side*(accessible?.77:family?.53:.19);
   const paneHeight=upper-lower-.068*p;
   for(const [a,b] of [[-pillar,mid],[mid,pillar]]){
     const frame=.019*p;
     for(const z of [a,b-frame]){
       shellBand(base,top,gasket,z,z+frame);
       box(pod,gasket,f+skin/2,(upper+lower)/2,z+frame/2,skin,paneHeight,frame);
     }
     outer(base,top,pane,a+frame,b-frame).name='Side glazing';
     const door=part(pod,new T.PlaneGeometry(b-a-2*frame,paneHeight),pane,f,(upper+lower)/2,(a+b)/2);
     door.rotation.y=PI/2;door.name='Flat door glazing';
   }
   outer(base-.19,base-.065,paint,-nose,nose).renderOrder=1;
   box(pod,paint,f+.004*p,-.55*h,0,.008*p,.096*h,nose*2);
   let load,interior,hasFloor=false;
   if(seat){
     interior=radial(pod,0);interior.scale.z=side;
     interior.name=cargo?'Dedicated cargo bay':'Passenger cabin';
     const deck=seat.y-.643;
     hasFloor=Math.max(floorAt(seat.x-.291),floorAt(seat.x+.291))<deck-.034;
     function pedestal(top,z,length,name,x=seat.x){
       if(hasFloor){
         const w=name==='Seat pedestal'?.29:.384;
         pad(T,interior,iron,x,(deck+top)/2,z,w,top-deck,length,.026,name);
         pad(T,interior,gasket,x,deck+.014,z,w+.048,.028,length+.043,.013);
         return;
       }
       const post=new T.Shape(),l=seat.x-.035,u=seat.x+.035;
       post.moveTo(l,top);post.lineTo(l,floorAt(l));
       for(const q of bowl)if(q.x>l&&q.x<u)post.lineTo(q.x,q.y);
       post.lineTo(u,floorAt(u));post.lineTo(u,top);post.closePath();
       part(interior,solid(post,length),iron,0,0,z-length/2).name=name;
     }
     const palette={iron,steel,gasket,amber,paint,lamp};
     if(!accessible&&!cargo){
       const y=seat.y+(easy?.102:0);
       for(const x of family||camp?[seat.x-.303,seat.x+.303]:[seat.x]){
         for(const z of family?[-.726,.726]:[.14]){
           const chair=passengerSeat(T,interior,{x,y},palette);
           chair.position.z=z;
           if(family&&z>0)chair.rotation.y=PI;
           pedestal(y+seatBottom,z,.24,'Seat pedestal',x);
         }
       }
     }
     // Reserve space down to the deck throughout the footwell. Some
     // smaller study sections can show the chair but lack this depth.
     if(hasFloor){
       const reach=Math.sqrt(inner**2-(deck-.034)**2)-.002;
       const left=Math.max(f+skin,-reach);
       box(interior,mat(0x48575b,.08,.94),(left+reach)/2,deck-.017,0,reach-left,.034,nose*2).name='Cabin floor';
       if(!accessible&&!family&&!carrier){
         pad(T,interior,rubber,seat.x,deck+.006,.65,.49,.012,.404,.005,'Footrest');
         for(let i=-5;i<=5;i++)box(interior,iron,seat.x,deck+.013,.65+i*.034,.443,.002,.008);
       }
       load=carrier?cargoModule(T,interior,layout,seat,deck,nose):storage(T,interior,layout,seat,deck,nose,side,palette);
       if(easy||accessible)mobilityBay(T,interior,layout,seat,deck,palette);
       for(const x of [left+.015,reach-.015]){
         box(interior,steel,x,deck+.018,0,.029,.036,nose*2);
         box(interior,lamp,x,deck+.037,0,.011,.003,nose*1.86).name='Floor light';
       }
     }else{
       pedestal(seat.y-.013,-.53,.25,'Luggage support');
       load=luggage(T,interior,side>0,palette);
       load.position.set(seat.x,seat.y,-.53);
     }
     // Tight sections need the grip on the front jamb. When the seat
     // clears it, mount the handle on the door by the armrest.
     const x=f+skin,bySeat=seat.x-seatWidth/2>x+.084;
     const frameZ=carrier?.61:accessible?.81:family?.457:easy?.52:bySeat?.238:(nose+pillar)/2,gripTop=Math.min(.43,upper-.04);
     if(bySeat)box(interior,gasket,x+.006,(upper+lower)/2,frameZ,.012,upper-lower,.052).name='Door jamb';
     if(!cargo){
       pad(T,interior,amber,x+.063,(gripTop-.07)/2,frameZ,.035,gripTop+.104,.035,.017,'Grab handle');
       for(const y of [-.07,gripTop]){
         pad(T,interior,amber,x+.04,y,frameZ,.08,.034,.034,.016);
         box(interior,iron,x+.009,y,frameZ,.018,.065,.054);
       }
     }
     // Follow the curved ceiling so a smaller study can't put the lamp
     // through the lining or inside the checked seat envelope.
     const a=(top+.038+innerEdge)/2;
     if(a>top+.098&&inner*sin(a-.055)>seat.y+seatTop+.04){
       const cove=radial(interior,a);
       box(cove,gasket,inner-.012,0,0,.018,.104,nose*1.74);
       box(cove,lamp,inner-.023,0,0,.006,.065,nose*1.69).name='Ceiling light';
     }
   }
   const edgeShape=profile(1);
   edgeShape.holes.push(new T.Path(innerArc));
   const endTrim=new T.ShapeGeometry(edgeShape,40);
   if(seat){
     const reading=new T.PointLight(0xffecce,.63,2.9,1.4);
     reading.position.set(seat.x,seat.y+.66,-.16*side);
     pod.add(reading);
   }
   for(const sign of [1,-1]){
     part(pod,endTrim,steel,0,0,sign*nose).scale.z=sign;
     const cap=radial(pod,0);cap.scale.z=sign;
     caps.push({cap,sign});
     const light=lamp.clone();
     if(lanes===2&&sign!==side)light.color.setHex(0xff4532);
     lamps.push({light,sign});
     const taper=(a,b,z0,z1,mat)=>part(cap,bevel(a,b,nose+z0*p,nose+z1*p),mat);
     taper(1,.994,0,.052,pearl);
     taper(.994,.967,.052,.101,steel);
     taper(.967,.915,.101,.137,paint);
     const z=nose+.137*p;

     // A wraparound tinted windscreen, deep lower valance and running lights.
     const windowShape=new T.Shape();
     const radius=.76*p,dx=cx*(1-.76),a=.986*edge;
     windowShape.moveTo(dx+radius*cos(a),radius*sin(a));
     // A major circular segment has a shorter flat chord as it widens.
     // Keep the windscreen above the sill and lights for either chord.
     const bottom=-.286*h;
     windowShape.absarc(dx,0,radius,a,Math.asin(bottom/radius),true);
     windowShape.lineTo(dx+radius*cos(a),bottom);
     windowShape.closePath();
     const surround=profile(.915),seal=profile(.835);
     surround.holes.push(windowShape);seal.holes.push(windowShape);
     const endHousing=new T.ShapeGeometry(surround,48);
     part(cap,endHousing,pearl,0,0,z);
     if(seat){
       const lining=mat(0x325460,.08,.77);lining.side=T.BackSide;
       part(cap,endHousing,lining,0,0,z-.002*p);
     }
     part(cap,new T.ShapeGeometry(seal,48),gasket,0,0,z+.002*p);
     part(cap,new T.ShapeGeometry(windowShape,48),seat?pane:glass,0,0,z+.004*p);
     const trim=band(.78*p,.796*p,-.24*edge,.89*edge,.002*p);
     part(cap,trim,sill,cx*(1-.796),0,z+.004*p);
     const stripe=band(.816*p,.839*p,-.73*edge,.73*edge,.004*p);
     part(cap,stripe,light,cx*(1-.839),0,z+.006*p);
     const width=p-f;
     box(cap,paint,cx-.035*width,-.353*h,z+.007*p,.48*width,.049*h,.009*p);
     for(const j of [-1,1]){
       const x=cx-.055*width+.177*width*j;
       box(cap,steel,x,-.465*h,z+.009*p,.116*width,.055*h,.012*p);
       box(cap,light,x,-.465*h,z+.016*p,.087*width,.032*h,.009*p);
     }
     for(let j=0;j<3;j++)box(cap,iron,cx-.075*width,(-.558-j*.036)*h,z+.006*p,.219*width,.013*h,.005*p);
   }

   // Two moving roller sets bear on continuous rails. Colour along the
   // stationary webs and repeated wall shoes give the eye a speed reference.
   const {wheels,wheelRadius}=wallGuides(T,track,pod,{r,p,f,contactAngle,end,stations:[-truckZ,truckZ]},
     {iron,steel,rubber,amber,gasket});
   for(const wheel of wheels){
     for(const i of [-1,1]){
       for(let j=0;j<3;j++){
         const spoke=radial(wheel,0);spoke.rotation.y=2*PI*j/3;
         const w=wheel.geometry.parameters.height/.54;
         box(spoke,pearl,.185*gap,i*.301*w,0,.073*gap,.014*w,.063*gap);
       }
     }
   }
   for(const guide of track.children.filter(child=>child!==pod)){
     const face=guide.getObjectByName('Running face');
     const width=face.scale.y/.88;
     for(const s of [-1,1]){
       box(guide,paint,r-.115*gap,s*.22*width,0,.097*gap,.07*width,2*end);
     }
     // Fasteners are on the wall side of the running face. Keep each
     // flange inside the lining and the swept path of every roller clear.
     const clamps=new T.InstancedMesh(new T.BoxGeometry(.051*gap,1.46*width,.138),iron,13);
     const markers=new T.InstancedMesh(new T.BoxGeometry(.018*gap,.141*width,.081),lamp,26);
     const pose=new T.Matrix4();
     for(let i=0;i<13;i++){
       const z=pitch*(i-6);
       clamps.setMatrixAt(i,pose.makeTranslation(r-.096*gap,0,z));
       for(let j=0;j<2;j++)markers.setMatrixAt(2*i+j,pose.makeTranslation(r-.131*gap,(2*j-1)*.604*width,z));
     }
     guide.add(clamps,markers);
   }
   train.push({side,layout,pod,wheels,wheelRadius,lamps,caps,load,truckZ,interior,hasFloor,inner,door:f+skin});
 }
 carriage(-1);
 if(lanes===2)carriage(1);
 return {halves,train,seat,end,nose};
}

export function mountPods(host){
 const T=window.THREE;
 if(!T)throw Error('The 3D engine is unavailable');
 const renderer=new T.WebGLRenderer({antialias:true});
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.025,120);
 const frame=document.createElement('div'),canvas=renderer.domElement;
 frame.style.cssText='position:relative;width:100%;height:100%;overflow:hidden;background:#061e25;border-radius:inherit';
 canvas.style.cssText='display:block;width:100%;height:100%;touch-action:none;cursor:grab;outline-offset:-4px';
 canvas.tabIndex=0;canvas.setAttribute('role','img');
 canvas.setAttribute('aria-label','Wall-guided pods. Drag to turn the cutaway, scroll or pinch to zoom, or use the arrow keys. Home restores the front view.');
 scene.background=new T.Color(0x08232b);
 scene.fog=new T.FogExp2(0x08232b,.028);
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.03;
 scene.add(new T.HemisphereLight(0xc7edff,0x658194,1.22));
 const key=new T.DirectionalLight(0xffedcb,2.65),rim=new T.DirectionalLight(0x93daff,2.25);
 key.position.set(3,4,7);rim.position.set(-2,4,-3);scene.add(key,rim);
 const fill=new T.PointLight(0x9ce1ff,4,0,1.5);scene.add(fill);
 const controls=document.createElement('div');
 controls.style.cssText='position:absolute;bottom:9px;left:50%;transform:translateX(-50%);display:flex;align-items:stretch;gap:3px;width:max-content;max-width:97%;background:#031d26ed;border:1px solid #c0e9ea66;border-radius:25px;padding:3px;box-shadow:0 1px 8px #0118';
 frame.append(canvas,controls);host.append(frame);
 let root,model,data,w,h,yaw=0,tilt=0,seconds=0,playing=false,mode='front',drag,last=0,raf=0,gone=false,closer=1,reach=5,mover;
 const base=new T.Vector3();
 function control(title,click){
   const button=document.createElement('button');button.type='button';button.textContent=title;
   button.style.cssText='font:600 clamp(11px,3.5vw,13px)/1.15 system-ui;min-height:39px;padding:5px clamp(4px,1.4vw,12px);color:white;border:0;border-radius:22px;cursor:pointer;background:transparent;touch-action:manipulation';
   button.addEventListener('click',click);controls.append(button);return button;
 }
 let focus=0;
 const points=document.createElement('div'),notice=document.createElement('div');
 points.style.cssText='position:absolute;top:10px;left:50%;transform:translateX(-50%);display:flex;gap:3px;background:#031d26ed;border:1px solid #c0e9ea66;border-radius:25px;padding:3px';
 points.setAttribute('role','group');points.setAttribute('aria-label','Inspect one contact');
 notice.style.cssText='position:absolute;top:8px;left:50%;transform:translateX(-50%);width:max-content;max-width:96%;padding:5px 11px;border-radius:18px;color:#fff;background:#031d26ed;border:1px solid #c0e9ea66;font:600 12px/1.25 system-ui;text-align:center;pointer-events:none';
 notice.setAttribute('role','status');
 notice.hidden=true;
 frame.append(points,notice);
 const focuses=['Top','Outer side','Bottom'].map((label,i)=>{
   const btn=control(label,()=>{focus=1-i;select('roller')});
   points.append(btn);return btn;
 });
 const front=control('Front',()=>select('front'));
 const cut=control('Cutaway',()=>select('cut'));
 const cabin=control('Cabin',()=>select('cabin'));
 const roller=control('Roller',()=>select('roller'));
 const play=control('Pass',()=>{
   if(mode!=='pass')select('pass');
   playing=!playing;last=0;refresh();
 });
 function select(value){
   closer=1;mover?.reset();mode=value;playing=false;seconds=0;
   const single=data?.lanes===1;
   if(mode==='front'||mode==='cabin'){yaw=0;tilt=0}
   else if(mode==='roller'){yaw=.74;tilt=1.03}
   else if(mode==='cut'){yaw=single ? -.25 : .91;tilt=single ? .11 : .21}
   else{yaw=single?-1.17:1.17;tilt=.21}
   refresh();
 }
 function refresh(){
   points.hidden=mode!=='roller';
   canvas.setAttribute('aria-label',mode==='cabin'?
     'Inside the pod, facing the seat and armrest controls. Drag or use the arrow keys to look around. Home restores the front view.':
     'Wall-guided pods. Drag to turn the cutaway, or use the arrow keys. Home restores the front view.');
   for(const [i,btn] of focuses.entries()){
     const active=focus===1-i;
     btn.setAttribute('aria-pressed',String(active));
     btn.style.background=active?'#ffcc71':'transparent';btn.style.color=active?'#06282d':'#fff';
   }
   cabin.hidden=!model.seat;
   for(const [btn,active] of [[front,mode==='front'],[cut,mode==='cut'],[cabin,mode==='cabin'],[roller,mode==='roller'],[play,mode==='pass']]){
     btn.style.background=active?'#97f1d9':'transparent';btn.style.color=active?'#06282d':'#fff';
     if(btn!==play)btn.setAttribute('aria-pressed',String(active));
   }
   play.textContent=playing?'Pause':mode==='pass'?'Resume':data?.lanes===1?'Round trip':'Pass pods';
   request();
 }
 function request(){if(!raf&&!gone&&model)raf=requestAnimationFrame(draw)}
 function draw(now){
   raf=0;
   if(gone||!model)return;
   if(playing){
     if(last)seconds+=Math.min(.1,(now-last)/1000);
     last=now;request();
   }
   const {p,r,lanes}=data,passing=mode==='pass',straight=mode==='front';
   const single=lanes===1;
   const centre=straight?model.end-model.nose-.19*p:0;
   // One car pauses for one second at each end. The running lights swap
   // ends without turning the body around or changing any of its guides.
   const leg=seconds%9,stopped=leg>=8,direction=seconds%18<9?1:-1;
   const shuttle=-direction*cos(Math.min(8,leg)*PI/8);
   for(const car of model.train){
     const {side,lamps,caps}=car;
     const movement=single?shuttle:side*cos(seconds*PI/8);
     movePod(car,centre+(passing?3.96*p*movement:0));
     if(single){
       for(const {sign,light} of lamps){
         const colour=!passing?0xe2ffff:stopped?0xffb444:sign===direction?0xe2ffff:0xff3822;
         light.color.setHex(colour);
       }
       for(const {sign,cap} of caps)cap.visible=mode!=='cut'||sign*cos(yaw)<=0;
     }
   }
   let message='';
   if(single&&passing)message=!playing?'Paused':stopped?'Stopped · reversing':direction>0?'Outbound':'Return · same guides';
   else if(model.seat&&!model.train[0].hasFloor&&mode!=='roller')message='Seat fits, but the footwell needs more room.';
   else if(!model.seat&&mode!=='roller'&&typeof data.fits==='boolean'){
     message=data.fits?'Shell only · Try another seat or interior size':'Shell only · Check the measured section';
   }
   if(notice.textContent!==message){notice.textContent=message;notice.hidden=!message}
   if(mode==='cabin'){
     for(const {wall} of model.halves)wall.visible=true;
     lookInside(T,camera,model.train.at(-1),w/h,yaw,tilt);
     fill.position.copy(camera.position);fill.intensity=.36;
     renderer.render(scene,camera);return;
   }
   if(camera.fov!==32){camera.fov=32;camera.setViewOffset(w,h,0,22,w,h)}
   const close=mode==='roller',sign=close&&data.lanes===1?-1:1;
   for(const {side,wall} of model.halves)wall.visible=straight||side*sign*sin(yaw)<0;
   const aspect=w/h,tan=Math.tan(camera.fov*PI/360);
   const length=(passing?3.96*p:0)+model.nose+.16*p;
   const width=straight?1.09*data.outer:1.23*r+Math.abs(sin(yaw))*length;
   const height=straight?1.09*data.outer:1.24*r+Math.abs(sin(tilt)*cos(yaw))*length;
   const distance=close?3.85*(r-p)/Math.min(1,aspect):Math.max(width/aspect,height*h/(h-77))/tan+
     (straight?1.81*p:r*.62+length*Math.abs(cos(yaw))*.74);
   // Move the close-up around the bore. Keep the axle and wheel in frame.
   const angle=close?sign*focus*data.contactAngle:0;
   const axle=close?sign*(p+.475*(r-p)):0;
   const x=axle*cos(angle),y=axle*sin(angle),z=close?model.train[0].truckZ:centre;
   // At the crown approach from the outside of the selected half. A
   // positive local Y there would place the camera behind the other wall.
   const dx=sign*distance*sin(yaw)*cos(tilt),dy=(close&&focus===1?-1:1)*distance*sin(tilt);
   camera.up.set(-sin(angle),cos(angle),0);
   base.set(x,y,z);const aim=base.clone();if(mover)aim.add(mover.offset);reach=distance*closer;
   camera.position.set(dx*cos(angle)-dy*sin(angle),dx*sin(angle)+dy*cos(angle),distance*cos(yaw)*cos(tilt)).multiplyScalar(closer).add(aim);
   camera.lookAt(aim);
   fill.position.copy(camera.position);fill.intensity=distance**1.5*.56;
   renderer.render(scene,camera);
 }
 function resize(){
   w=Math.max(1,frame.clientWidth);h=Math.max(120,frame.clientHeight);
   renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1,Math.sqrt(1900000/(w*h))));
   renderer.setSize(w,h,false);camera.setViewOffset(w,h,0,22,w,h);request();
 }
 function orbit(dx,dy){
   if(mode==='front'){mode='cut';refresh()}
   if(mode==='cabin'){
     yaw=clamp(yaw+dx,-.52,.28);tilt=clamp(tilt+dy,-.36,.3);request();return;
   }
   if(mode==='roller'){
     yaw=clamp(yaw+dx,.12,PI-.12);tilt=clamp(tilt+dy,.57,1.47);request();return;
   }
   yaw+=dx;tilt=clamp(tilt+dy,-.88,.88);request();
 }
 mover=sceneControls(T,canvas,{camera,base,root:()=>scene,active:()=>mode!=='cabin',keys:false,
   scale:k=>{const next=clamp(closer*k,.08,1.6),done=next/closer;closer=next;return done},
   turn:(dx,dy)=>orbit(-dx*4/w,dy*2/h),unit:()=>2*reach*Math.tan(camera.fov*PI/360)/h,
   changed:()=>{if(mode==='front'){mode='cut';refresh()}request()},home:()=>select('front')});
 // Inside the cabin a drag looks around instead.
 canvas.addEventListener('pointerdown',e=>{
   if(mode!=='cabin'||e.button!==0||!e.isPrimary)return;
   canvas.setPointerCapture(e.pointerId);drag=e;canvas.style.cursor='grabbing';
 });
 canvas.addEventListener('pointermove',e=>{
   if(e.pointerId!==drag?.pointerId)return;
   orbit((drag.clientX-e.clientX)*4/w,(e.clientY-drag.clientY)*2/h);drag=e;
 });
 canvas.addEventListener('lostpointercapture',()=>{drag=null;canvas.style.cursor='grab'});
 canvas.addEventListener('keydown',e=>{
   switch(e.key){
     case 'Home':select('front');break;
     case 'ArrowLeft':orbit(-.15,0);break;
     case 'ArrowRight':orbit(.15,0);break;
     case 'ArrowUp':orbit(0,.12);break;
     case 'ArrowDown':orbit(0,-.12);break;
     case '+':case '=':mover.zoom(.8);break;
     case '-':mover.zoom(1.25);break;
     case ' ':play.click();break;
     default:return;
   }
   e.preventDefault();e.stopPropagation();
 });
 const observer=new ResizeObserver(resize);observer.observe(frame);resize();
 return {
   update(next){
     if(gone)return;
     const fields=['r','outer','p','f','h','lanes','contactAngle','fits','skin','boxX','width','height'];
     const nextData={...next,outer:next.outer||next.r+.12};
     if(data&&fields.every(k=>data[k]===nextData[k]))return;
     const changedLanes=data&&data.lanes!==next.lanes;
     if(root){scene.remove(root);releasePods(root)}
     root=new T.Group();scene.add(root);data=nextData;
     model=buildPodTunnel(T,root,data);
     if((changedLanes&&mode==='cut')||(mode==='cabin'&&!model.seat))select('cut');
     else{
       if(changedLanes&&mode==='pass'){seconds=0;last=0;yaw=data.lanes===1?-1.17:1.17}
       refresh();
     }
   },
   dispose(){
     if(gone)return;
     gone=true;cancelAnimationFrame(raf);observer.disconnect();
     if(root)releasePods(root);
     renderer.dispose();renderer.forceContextLoss?.();frame.remove();
   }
 };
}
