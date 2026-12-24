import {track} from './section-path.js';
import {stackCentre} from './section-cycle.js';

export const roadTop=-.784;
// The cast slab the carriers drive on, one unit long.
export function roadSection(T){
 const profile=[[-.394,roadTop],[.394,roadTop],[.394,-.791],[.19,-.863],[-.19,-.863],[-.394,-.791]];
 const shape=new T.Shape(profile.map(p=>new T.Vector2(...p)));
 return new T.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false})
   .translate(0,0,-.5).rotateY(Math.PI/2)
}
// Uncrewed battery shuttle. Origin at the bore axis, nose along +X.
// The load belongs to the replay so it can be lifted off independently.
export function createEV(T,id){
 const group=new T.Group(),number=String(id).padStart(2,'0');
 group.name='EV '+number;
 // Match the yard's illustrative 4° inward lean. Contact is at the inner
 // shoulder, so the hub sits slightly higher than the tread radius.
 const pi=Math.PI,axles=[-.681,-.459,.459,.681],radius=.074,shoulder=.034;
 const camber=4*pi/180,offset=.32,hub=roadTop+radius*Math.cos(camber)+shoulder*Math.sin(camber);
 const teal=0x078d89,deep=0x07514f,mint=0x66edd6,coal=0x19232c,
   black=0x0c1219,tread=0x29323b,metal=0xb8c6c6,iron=0x576570,
   yellow=0xffab37,red=0xff4436,ice=0xe9fffa;
 const enamel=new T.MeshStandardMaterial({roughness:.42,metalness:.21});
 const alloy=new T.MeshStandardMaterial({roughness:.32,metalness:.48});
 const dull=new T.MeshStandardMaterial({roughness:.83,metalness:.04});
 const decals=new T.MeshBasicMaterial({toneMapped:false});
 const cube=new T.BoxGeometry(),round=new T.CylinderGeometry(1,1,1,24).rotateX(pi/2),
   hex=new T.CylinderGeometry(1,1,1,6).rotateX(pi/2);
 const pose=new T.Object3D(),batches=new Map(),rotating=[];
 function put(g,m,c,x,y,z,w=1,h=1,d=1,a=0,axle=null){
   const side=axle===null?0:Math.sign(z);
   pose.position.set(x,y,z-side*offset);pose.scale.set(w,h,d);pose.rotation.set(0,0,a);
   pose.updateMatrix();
   const key=g.id+'/'+m.id+'/'+(axle!==null);
   if(!batches.has(key))batches.set(key,{g,m,items:[],axle});
   batches.get(key).items.push([pose.matrix.clone(),c,axle,side])
 }
 const box=(c,x,y,z,w,h,d,m=enamel,a=0)=>put(cube,m,c,x,y,z,w,h,d,a);
 const disk=(c,x,z,r,d)=>put(round,alloy,c,0,0,z,r,r,d,0,x);
 // Recessed corners on the battery housing, underframe and end bumpers.
 const outline=new T.Shape([[-.5,-.21],[-.414,-.5],[.414,-.5],[.5,-.21],
   [.5,.28],[.441,.5],[-.441,.5],[-.5,.28]].map(p=>new T.Vector2(...p)));
 const casing=new T.ExtrudeGeometry(outline,{depth:1,bevelEnabled:false}).translate(0,0,-.5);
 box(coal,0,-.668,0,1.681,.113,.472,dull);
 box(teal,0,-.590,0,1.736,.054,.803);
 box(iron,0,-.561,0,1.724,.012,.784,alloy);
 box(deep,0,-.622,0,1.595,.023,.531);
 put(casing,enamel,teal,0,-.668,0,.727,.174,.799);
 box(coal,0,-.757,0,.58,.011,.637,dull);
 // Two pairs of pads. The curved upper surfaces reach y=-.539
 // at |z|=.18 and follow the underside of a segment over the flat bed.
 const profile=[[.085,0],[.18,0]];
 for(let j=0;j<=8;j++){
   const z=.18-j*.095/8;
   profile.push([z,1.0205-Math.sqrt(1.0205**2-z*z)])
 }
 const pad=new T.ExtrudeGeometry(new T.Shape(profile.map(p=>new T.Vector2(...p))),
   {depth:.369,bevelEnabled:false}).translate(0,0,-.1845).rotateY(-pi/2);
 const farPad=pad.clone().rotateY(pi);
 for(const x of [-stackCentre,stackCentre])for(const s of [-1,1]){
   put(s===1?pad:farPad,dull,black,x,-.555,0);
   box(black,x,-.558,.308*s,.363,.005,.079,dull);
 }
 // Wide, high contrast stencil constructed in the side plane. This
 // stays available in an offscreen renderer without fonts or a DOM.
 const strokes={
   E:[[[.96,1],[0,1],[0,0],[.96,0]],[[0,.5],[.79,.5]]],
   V:[[[0,1],[.44,0],[.56,0],[1,1]]],
   0:[[[.19,0],[0,.13],[0,.87],[.19,1],[.81,1],[1,.87],[1,.13],[.81,0],[.19,0]]],
   1:[[[.12,.78],[.51,1],[.51,0]],[[.07,0],[.93,0]]],
   2:[[[0,.83],[.18,1],[.82,1],[1,.84],[1,.69],[0,.06],[0,0],[1,0]]],
   3:[[[0,1],[1,1],[.45,.57],[.82,.55],[1,.42],[1,.13],[.81,0],[.19,0],[0,.13]]],
   4:[[[.72,0],[.72,1],[0,.32],[1,.32]]],
   5:[[[.95,1],[.06,1],[0,.56],[.81,.58],[1,.44],[1,.13],[.81,0],[0,0]]],
   6:[[[.88,1],[.25,1],[0,.7],[0,.13],[.19,0],[.81,0],[1,.13],[1,.42],[.81,.55],[0,.5]]],
   7:[[[0,1],[1,1],[.36,0]]],
   8:[[[.19,.53],[0,.66],[0,.87],[.19,1],[.81,1],[1,.87],[1,.66],[.81,.53],[.19,.53],[0,.4],[0,.13],[.19,0],[.81,0],[1,.13],[1,.4],[.81,.53]]],
   9:[[[.12,0],[.75,0],[1,.3],[1,.87],[.81,1],[.19,1],[0,.87],[0,.58],[.19,.45],[1,.5]]]
 };
 function stencil(side){
   const letters='EV'+number;
   for(let i=0;i<letters.length;i++){
     const glyph=strokes[letters[i]];
     if(!glyph)continue;
     const x=[-.173,-.089,.033,.115][i];
     for(const line of glyph)for(let j=1;j<line.length;j++){
       const [a,b]=line[j-1],[c,d]=line[j];
       const dx=(c-a)*.059,dy=(d-b)*.087;
       box(ice,side*(x+.0295*(a+c)),-.704+.0435*(b+d),side*.412,
           Math.hypot(dx,dy)+.008,.014,.003,decals,Math.atan2(dy,side*dx))
     }
   }
 }
 const tyre=new T.LatheGeometry([[.038,-.047],[.058,-.047],[.07,-.043],[radius,-shoulder],
   [radius,-.016],[.071,-.014],[.071,-.012],[radius,-.01],[radius,.01],
   [.071,.012],[.071,.014],[radius,.016],[radius,shoulder],[.07,.043],[.058,.047],
   [.038,.047],[.038,-.047]].map(p=>new T.Vector2(...p)),28).rotateX(pi/2);
 for(const s of [-1,1]){
   // Deck flange, battery isolator cover and stacked cooling vents.
   box(mint,0,-.574,s*.403,1.722,.012,.007);
   box(black,0,-.66,s*.404,.394,.132,.012,dull);
   stencil(s);
   for(const sign of [-1,1]){
     const x=sign*.254;
     box(deep,x,-.672,s*.405,.088,.114,.012);
     for(let j=0;j<5;j++)box(black,x,-.635-j*.018,s*.413,.071,.009,.007,dull);
     for(const y of [-.621,-.702])put(hex,alloy,metal,sign*.323,y,s*.403,.008,.008,.012);
     box(iron,sign*.57,-.61,s*.328,.396,.02,.116,alloy);
     box(black,sign*.57,-.639,s*.334,.078,.048,.119,dull);
     box(mint,sign*.57,-.629,s*.4,.075,.018,.006);
     for(let j=0;j<3;j++)box(ice,sign*(.403+j*.04),-.593,s*.407,.018,.023,.004,decals,-.36*sign)
   }
   box(black,0,-.737,s*.392,.161,.015,.034,dull);
   for(let j=0;j<5;j++)box(j===4?yellow:mint,-.058+.029*j,-.736,s*.412,.022,.009,.004,decals);
   for(const x of axles){
     const z=s*offset;
     put(tyre,dull,black,0,0,z,1,1,1,0,x);
     disk(iron,x,z,.046,.096);
     disk(metal,x,z+s*.05,.048,.008);
     disk(deep,x,z+s*.055,.04,.004);
     disk(iron,x,z+s*.062,.017,.011);
     // Tread marks and hub hardware rotate about each axle. The tyre
     // profile is axially symmetric and stays tangent to the road.
     for(let j=0;j<12;j++){
       const a=pi*j/6,dx=Math.cos(a),dy=Math.sin(a);
       put(cube,dull,tread,.062*dx,.062*dy,z+s*.046,.014,.005,.004,a,x);
       if(j%2)continue;
       put(cube,alloy,j===0?mint:metal,.026*dx,.026*dy,z+s*.058,.026,.008,.005,a,x);
       put(hex,alloy,metal,.014*dx,.014*dy,z+s*.069,.003,.003,.004,a,x)
     }
     put(hex,enamel,teal,0,0,z+s*.071,.011,.011,.008,0,x)
   }
 }
 // The nose has a recessed sensor strip and paired headlamps. The tail
 // has red markers. Bumpers and service covers remain below the load.
 for(const end of [-1,1]){
   put(casing,enamel,teal,end*.819,-.644,0,.113,.131,.788);
   box(iron,end*.838,-.709,0,.079,.024,.732,alloy);
   box(black,end*.878,-.645,0,.016,.083,.612,dull);
   box(metal,end*.883,-.665,0,.01,.014,.424,alloy);
   for(const s of [-1,1]){
     box(black,end*.824,-.651,s*.397,.089,.052,.011,dull);
     box(end>0?ice:red,end*.829,-.648,s*.406,.064,.022,.009,decals);
     box(end>0?ice:red,end*.885,-.633,s*.257,.008,.028,.075,decals);
     box(0x457a9c,end*.885,-.638,s*.074,.007,.017,.038,alloy)
   }
 }
 for(const {g,m,items,axle} of batches.values()){
   const mesh=new T.InstancedMesh(g,m,items.length);
   items.forEach(([matrix,c],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,new T.Color(c))});
   if(axle!==null){
     mesh.name=g===tyre?'Tyres':'Wheel detail';
     mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
     rotating.push({mesh,items,spin:g!==tyre&&g!==round})
   }
   mesh.castShadow=mesh.receiveShadow=true;group.add(mesh)
 }
 const poses=new Map(axles.map(x=>[x,[-1,1].map(side=>({
   side,tilt:new T.Matrix4().makeRotationX(-side*camber),centre:new T.Matrix4(),turn:new T.Matrix4()
 }))]));
 const transformed=new T.Matrix4(),spinAngle=new T.Matrix4();
 function roll(distance){
   const p=track(distance),cx=Math.cos(p.angle),cy=Math.sin(p.angle);
   // Keep the deck rigid. Each axle moves vertically in the body frame
   // until the tyre is tangent to the road, even across a grade change.
   for(const [x,wheels] of poses){
     let q=distance+x,h=hub,angle=p.angle;
     for(let i=0;i<6;i++){
       const a=track(q);
       angle=a.angle;
       const dx=a.x-p.x-hub*Math.sin(angle),dy=a.y-p.y+hub*Math.cos(angle);
       h=dy*cx-dx*cy;
       const correction=x-dx*cx-dy*cy;
       if(Math.abs(correction)<1e-9)break;
       q+=correction
     }
     // Pitch the axle with the surface, then spin about each tilted spindle.
     spinAngle.makeRotationZ(-(q-x-hub*angle)/radius-angle);
     for(const {side,tilt,centre,turn} of wheels){
       centre.makeRotationZ(angle-p.angle).multiply(tilt).setPosition(x,h,side*offset);
       turn.multiplyMatrices(centre,spinAngle)
     }
   }
   for(const {mesh,items,spin} of rotating){
     items.forEach(([base,,x,side],i)=>{
       const pose=poses.get(x)[side>0?1:0];
       mesh.setMatrixAt(i,transformed.multiplyMatrices(spin?pose.turn:pose.centre,base))
     });
     mesh.instanceMatrix.needsUpdate=true
   }
 }
 roll(0);
 return {group,roll}
}
