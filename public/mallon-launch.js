import {launchSection} from './mallon-section.js';
import {launchSpoil} from './mallon-spoil.js';
import {parkedTBM} from './garden-machine.js';
import {sectionBelts} from './section-belts.js';
import {radiusMetres} from './section-cycle.js';
import {breaks,bridgeExtra} from './cutterhead-train.js';
import {tail as shieldTail} from './section-cycle.js';
import {linerKit} from './mallon-liners.js';
import {loadOrder} from './mallon-loading.js';
import {stackPitch} from './mallon-stacks.js';
import {pattern} from './mallon-production.js';

// A movable launch study. Local metres, rear of apron at zero, travel along −X.
// The short curve shows the start of the dive. It is independent of the survey
// datum, the final station level and the production clock.
import {launchCut} from './mallon-layout.js';
export {launchCut};
const clamp=x=>Math.min(1,Math.max(0,x));
function ease(x){
 const t=clamp(x);
 return t*t*(3-2*t)
}

export function createLaunch(T,options={}){
 const {diameter=5,outer=diameter*.84,inner=outer*.89,width=1,pieces=6,linerTrial=true}=options;
 if(!(diameter>=1&&diameter<=6&&outer<=diameter&&outer>inner&&inner>0&&width>=.1&&width<=2&&
   Number.isInteger(pieces)&&pieces>=3&&pieces<=12))throw RangeError('Check the launch and lining dimensions.');
 const R=diameter/2,axis=R+.68,pi=Math.PI;
 const group=new T.Group(),focus=new T.Vector3();
 group.name='Launch apron';
 function part(parent,name){
   const g=new T.Group();g.name=name;parent.add(g);return g
 }
 const apron=part(group,'Assembly rails'),ramp=part(group,'Ramp cutaway');
 const mat=(color,metalness=.18)=>new T.MeshStandardMaterial({color,metalness,roughness:.52});
 const dark=mat(0x162b38),steel=mat(0x365367,.42),silver=mat(0xbcd0d9,.48),
   white=mat(0xf4f5ef),gold=mat(0xffac13),red=mat(0xd93724),blue=mat(0x0476a1),
   paving=mat(0x969d99),sand=mat(0xc18e63,0);
 const cube=new T.BoxGeometry(),tube=new T.CylinderGeometry(1,1,1,16);
 function mesh(g,geo,m,x,y,z){
   const o=new T.Mesh(geo,m);o.position.set(x,y,z);g.add(o);
   o.castShadow=o.receiveShadow=true;return o
 }
 function box(g,m,x,y,z,w,h,d){
   const o=mesh(g,cube,m,x,y,z);o.scale.set(w,h,d);return o
 }
 function rod(g,m,a,b,r){
   const v=new T.Vector3(...b).sub(new T.Vector3(...a));
   const o=mesh(g,tube,m,...a);o.position.addScaledVector(v,.5);
   o.scale.set(r,v.length(),r);
   o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize())
 }
 // Batch the stationary details of each independently moving assembly.
 function batch(g){
   for(const geo of [cube,tube]){
     const byMaterial=new Map();
     for(const o of g.children)if(o.geometry===geo){
       if(!byMaterial.has(o.material))byMaterial.set(o.material,[]);
       byMaterial.get(o.material).push(o)
     }
     for(const [m,items] of byMaterial)if(items.length>1){
       const set=new T.InstancedMesh(geo,m,items.length);
       items.forEach((o,i)=>{o.updateMatrix();set.setMatrixAt(i,o.matrix);g.remove(o)});
       set.castShadow=set.receiveShadow=true;g.add(set)
     }
   }
 }
 // A circular transition into a straight decline. Measure along
 // the centreline so the shield, drive and trailing gantry can articulate.
 const lip=-launchCut.maxX,stand=lip-1.76,finish=54+bridgeExtra*Math.min(radiusMetres,R),radius=36,arc=12,angle=arc/radius;
 function track(s){
   const a=clamp((s-lip)/arc)*angle,run=Math.max(0,s-lip-arc);
   return {x:-Math.min(s,lip)-radius*Math.sin(a)-run*Math.cos(angle),
     y:axis-radius*(1-Math.cos(a))-run*Math.sin(angle),tilt:a}
 }
 const middle=-lip/2;
 box(apron,paving,middle,.08,0,lip-.04,.16,11.8);
 const rearRollers=part(group,'Removable rear rollers');
 for(const sign of [-1,1]){
   box(apron,gold,middle,.17,sign*3.45,lip-.1,.025,.12);
   box(apron,steel,middle,.29,sign*R*.46,lip-.1,.25,.22);
   box(apron,silver,middle,.44,sign*R*.46,lip-.1,.065,.32);
   // Inboard wear strips keep the saddle supported between individual
   // rollers. The rear lengths lift out with them before the EV arrives.
   const landing=sign*(.46*R-.30);
   for(const [support,start,end] of [[rearRollers,0,28.05],[apron,28.05,lip]]){
     const x=-(start+end)/2;
     box(support,steel,x,.409,landing,end-start,.498,.072);
     box(support,silver,x,.674,landing,end-start,.032,.083)
   }
   // Paint the actual drive direction on each side of the assembly apron.
   for(const x of [5.6-lip,4.4-lip,3.2-lip])for(const k of [-1,1]){
     const stripe=box(apron,white,x,.176,sign*4.8+k*.25,.82,.022,.18);
     stripe.rotation.y=-k*.70
   }
   for(let i=0;i<36;i++){
     const x=-.5-i*.82,z=sign*.46*R;
     rod(x+.15>=-28?rearRollers:apron,steel,[x,.54,z-.25],[x,.54,z+.25],.15);
     box(apron,white,x,.175,sign*3.87,.36,.035,.06)
   }
 }
 // Open portal crane, with the cutter suspended while the shield is aligned.
 const top=2*R+3.4;
 for(const sign of [-1,1]){
   const z=sign*3.91;
   for(const x of [.3-lip,8-lip]){
     box(apron,steel,x,top/2,z,.34,top,.34);
     box(apron,gold,x,.65,z,.48,.97,.48);
     rod(apron,silver,[x,top-1.65,z],[x+(x<4-lip?1.5:-1.5),top,z],.115)
   }
   box(apron,steel,4.16-lip,top,z,8.22,.38,.31)
 }
 const bridge=part(group,'Bridge hoist'),lift=part(group,'Cutter sling');
 // Wheels run on top of the two crane rails. The crossbeam and its
 // work lights sit inside the clear opening of the folding shed.
 box(bridge,gold,0,top+.56,0,.68,.56,8.56);
 box(bridge,dark,0,top+.05,0,.82,.46,1.5);
 const lamp=new T.MeshBasicMaterial({color:0xfff9e5,toneMapped:false});
 for(const s of [-1,1]){
   for(const x of [-.245,.245])rod(bridge,dark,[x,top+.235,s*3.8],[x,top+.235,s*4.02],.045);
   box(bridge,steel,0,top+.23,s*2.65,.4,.1,1.12);
   box(bridge,lamp,0,top+.155,s*2.65,.33,.05,.99);
   const light=new T.PointLight(0xfff5df,13,9);
   light.position.set(0,top+.10,s*2.65);bridge.add(light)
 }
 const ropes=[-1,1].map(k=>box(bridge,silver,0,0,k*.44,.042,1,.042));
 box(lift,gold,0,0,0,.46,.26,1.35);
 box(lift,steel,.1,-.145,0,.23,.03,.32);
 // Turn the pair of stacks lengthways on the far side. The canopy's
 // rolling columns need a continuous track outside the liner racks.
 const parts=pattern({pieces,linerTrial}),kit=linerKit(T,{inner,outer},{width,thickness:(outer-inner)/2});
 const concrete=kit.material(),order=loadOrder({parts,pieces});
 const stackSpan=outer*Math.sin(parts[1].half);
 const levels=stackPitch({parts,thickness:(outer-inner)/2,chord:stackSpan});
 const racks=part(apron,'Liner racks'),rackWidth=stackSpan+.2;
 for(let b=0;b<2;b++){
   const x=-.4-rackWidth/2-b*(rackWidth+.2),z=-4.17;
   box(racks,blue,x,.32,z,rackWidth,.32,width+.24);
   const offset=stackSpan*.21,edge=Math.max(0,offset-.05);
   const seat=.59+outer/2-Math.sqrt((outer/2)**2-edge**2);
   for(const sign of [-1,1])box(racks,steel,x+sign*offset,(seat+.48)/2,z,.10,seat-.48,width+.14);
   for(const [j,i] of order.slice(b*3,b*3+3).entries()){
     mesh(racks,kit.make(parts[i],true,false),concrete,x,outer/2+.59+j*levels,z)
   }
 }
 batch(racks);
 // A rolling concertina workshop shares the launch axis. Both ends are
 // open. Only the shelter retracts, leaving the lifting bridge on its
 // own rails and the coupled machine pointing straight into the dive.
 const shed=part(group,'Folding assembly shed');
 const tracks=part(shed,'Canopy tracks'),portals=part(shed,'Rolling trusses');
 const bays=12,half=5.62,post=.12,rear=-.28,extended=(lip-.56)/bays,packed=.24;
 const tie=top+1.34,eave=top+2.04,rise=1.26;
 const rib=new T.Group();
 box(rib,steel,0,tie,0,post,.15,2*half);
 for(const side of [-1,1]){
   const z=side*half;
   box(tracks,dark,middle,.19,z,lip-.12,.06,.34);
   box(tracks,silver,middle,.235,z,lip-.12,.03,.115);
   for(const x of [.13-lip,-.13])box(tracks,gold,x,.315,z,.08,.13,.20);
   // Bogies retain their true width even when the frames are parked.
   for(const x of [-.056,.056])rod(rib,dark,[x,.296,z-.076],[x,.296,z+.076],.046);
   box(rib,steel,0,.398,z,.206,.112,.24);
   box(rib,steel,0,(eave+.334)/2,z,post,eave-.574,.14);
   box(rib,gold,0,.85,z,post,.79,.17);
   box(rib,dark,0,1.16,z,post,.08,.176);
   const pitch=Math.atan(rise/half);
   box(rib,steel,0,eave+rise/2-.06,z/2,post,.12,Math.hypot(half,rise)).rotation.x=side*pitch;
   // Warren truss across the clear span, plus kneebraces outside
   // the envelope swept by the crane bridge.
   rod(rib,silver,[0,tie-1.1,z],[0,tie,side*4.64],.043);
   for(let i=0;i<6;i++){
     const a=z*i/6,b=z*(i+1)/6;
     const upper=f=>eave+rise*(1-f/6)-.116;
     rod(rib,silver,[0,i%2?upper(i):tie+.06,a],[0,i%2?tie+.06:upper(i+1),b],.031)
   }
   box(rib,lamp,0,tie-.103,side*2.85,.093,.056,1.53)
 }
 rod(rib,silver,[0,tie,0],[0,eave+rise-.116,0],.039);
 batch(tracks);
 // Every portal is rigid. Draw repeated posts, chords and braces in
 // batches, changing only their longitudinal positions when opening.
 const sets=new Map();
 for(const item of rib.children){
   item.updateMatrix();
   const key=item.geometry.id+'/'+item.material.id;
   if(!sets.has(key))sets.set(key,[]);
   sets.get(key).push(item)
 }
 const frames=Array.from(sets.values(),items=>{
   const {geometry,material}=items[0];
   const frame=new T.InstancedMesh(geometry,material,items.length*(bays+1));
   frame.castShadow=frame.receiveShadow=true;portals.add(frame);
   return {frame,local:items.map(o=>o.matrix)}
 });
 const cloth=part(shed,'Pleated roof and walls');
 const canvas=mat(0xf2f0e6,0),trim=mat(0x126670),stripe=mat(0xf9b739);
 const glass=new T.MeshStandardMaterial({color:0x80c3d0,roughness:.25,transparent:true,opacity:.47,depthWrite:false});
 // Each strip follows a cross-section. Its two edges fold outwards at
 // the eaves and upwards over the ridge. The steel posts occupy the
 // intervening 120 mm so adjacent bays never fold through one another.
 const skins=[],folds=4,faces=2*folds;
 function strip(name,material,lines){
   material.side=T.DoubleSide;
   const geometry=new T.BufferGeometry();
   const position=new T.BufferAttribute(new Float32Array(lines.length*bays*faces*6*3),3);
   geometry.setAttribute('position',position.setUsage(T.DynamicDrawUsage));
   mesh(cloth,geometry,material,0,0,0).name=name;
   skins.push({geometry,position,lines})
 }
 const sides=[-1,1],edge=(s,y)=>[y,s*half,0,s],ridge=[eave+rise,0,1,0];
 const band=(a,b)=>sides.map(s=>[edge(s,a),edge(s,b)]);
 strip('Canvas roof',canvas,sides.map(s=>[edge(s,eave),ridge]));
 strip('Canvas curtains',canvas,band(1.54,top-.82));
 strip('Clerestory windows',glass,band(top-.82,top+.88));
 strip('Eaves and skirts',trim,[...band(.53,1.41),...band(top+.88,eave)]);
 strip('Safety stripe',stripe,band(1.41,1.54));
 let lastOpening;
 const transform=new T.Matrix4();
 function setShed(openAmount){
   const open=clamp(openAmount);
   if(open===lastOpening)return;
   lastOpening=open;
   const step=extended+(packed-extended)*open;
   for(const {frame,local} of frames){
     let index=0;
     for(let i=0;i<=bays;i++)for(const matrix of local){
       transform.makeTranslation(rear-i*step,0,0).multiply(matrix);
       frame.setMatrixAt(index++,transform)
     }
     frame.instanceMatrix.needsUpdate=true;frame.computeBoundingSphere();frame.boundingBox=null
   }
   const span=(step-post)/faces,panel=(extended-post)/faces;
   const bulge=Math.sqrt(Math.max(0,panel*panel-span*span));
   for(const {geometry,position,lines} of skins){
     let index=0;
     for(const [a,b] of lines)for(let i=0;i<bays;i++){
       const start=rear-i*step-post/2;
       const put=(j,[y,z,dy,dz])=>{
         const f=j%2?bulge:0;
         position.setXYZ(index++,start-j*span,y+dy*f,z+dz*f)
       };
       for(let j=0;j<faces;j++){
         put(j,a);put(j+1,a);put(j,b);
         put(j+1,a);put(j+1,b);put(j,b)
       }
     }
     position.needsUpdate=true;geometry.computeVertexNormals();geometry.computeBoundingSphere();geometry.boundingBox=null
   }
 }
 setShed(1);
 // The cutter opens a viewing section only through the ground it has
 // reached. Each column follows the lower half of the swept cutting circle.
 // No prebuilt trench, underground deck or rail extends beyond the face.
 const bed=part(ramp,'Excavated ground');
 const soil=new T.BufferGeometry(),steps=80,divisions=26;
 const vertices=new T.BufferAttribute(new Float32Array((steps+1)*(divisions+1)*3),3);
 soil.setAttribute('position',vertices.setUsage(T.DynamicDrawUsage));
 const triangles=[];
 for(let i=0;i<steps;i++)for(let j=0;j<divisions;j++){
   const k=i*(divisions+1)+j,n=k+divisions+1;
   triangles.push(k,k+1,n,k+1,n+1,n)
 }
 soil.setIndex(triangles);sand.side=T.DoubleSide;
 mesh(bed,soil,sand,0,0,0);
 const bendEnd=radius*Math.sin(angle);
 // At a vertical slice x, the inclined cutting circle has a vertical
 // semi-axis of R / cos(tilt). Use the same section for ground clipping.
 function column(x){
   const dx=x-lip,a=Math.asin(Math.min(dx,bendEnd)/radius);
   return {h:axis-radius*(1-Math.cos(a))-Math.max(0,dx-bendEnd)*Math.tan(angle),c:Math.cos(a)}
 }
 let lo=lip,hi=lip+bendEnd;
 for(let i=0;i<30;i++){
   const mid=(lo+hi)/2,{h,c}=column(mid);
   if(h*c>R)lo=mid;else hi=mid
 }
 const contact=hi;
 const cut={start:contact,end:contact,radius:R,bendEnd,axis,curveRadius:radius};
 function excavate(edge){
   const end=Math.max(contact,edge);
   ramp.visible=end>contact;
   if(cut.end===end)return;
   cut.end=end;
   if(!ramp.visible)return;
   let k=0;
   for(let i=0;i<=steps;i++){
     const x=contact+i/steps*(end-contact),{h,c}=column(x);
     const sweep=Math.acos(clamp(h*c/R)),half=R*Math.sin(sweep);
     vertices.setXYZ(k++,-x,0,-half);
     for(let j=1;j<divisions;j++){
       const theta=(2*(j-1)/(divisions-2)-1)*sweep;
       vertices.setXYZ(k++,-x,Math.min(0,h-R*Math.cos(theta)/c),R*Math.sin(theta))
     }
     vertices.setXYZ(k++,-x,0,half)
   }
   vertices.needsUpdate=true;soil.computeVertexNormals();soil.computeBoundingSphere();soil.boundingBox=null
 }

 // Take the full set of modules from the same tandem machine as the
 // inspection bench. Use its longitudinal station spacing. A wider cutter
 // changes cutting diameter, never the length of the backup equipment.
 const tandem=parkedTBM(T,'tandem'),pick=name=>tandem.getObjectByName(name);
 const A=Math.min(radiusMetres,R),rearRadius=Math.min(A,inner/2/.865);
 const nose=part(group,'Cutter cassette'),front=part(group,'Tandem shield'),
   backup=part(group,'Backup conveyor'),wheel=pick('Cutterhead · rollerCross');
 const ring=pick('Working ring');
 tandem.scale.setScalar(1);tandem.position.y=-ring.position.y;
 tandem.updateMatrixWorld(true);
 nose.attach(wheel);backup.attach(pick('Bridge'));
 for(const name of ['Overhead transfer frame','Hoist trolley','Receiving saddle']){
   backup.attach(pick(name))
 }
 front.attach(pick('Shield'));front.attach(ring);
 const bodies=[front,backup];
 for(const name of ['Hydraulic gantry','Pumps','Power gantry']){
   const bogie=part(group,name+' chassis');
   bogie.attach(pick(name));bodies.push(bogie)
 }
 for(const [i,body] of bodies.entries()){
   for(const child of body.children)child.position.x-=breaks[i];
   const r=i?rearRadius:R;
   body.scale.set(A,r,r)
 }
 nose.scale.copy(front.scale);

 // A single flexible belt follows all three rigid gantries. Re-evaluate
 // the original belt model on the launch curve instead of stretching a
 // straight display belt through the deck as the gantries articulate.
 // Lift the last belt section on the power gantry as the transfer
 // extends. Keep the machine and its running gear at the track level.
 const hinge=breaks.at(-2),discharge=12.4+bridgeExtra;
 const riser=part(group,'Discharge lift');
 const braces=[-1,1].map(side=>{
   const z=side*.207*rearRadius;
   return {beam:box(riser,steel,0,0,z,1,.056,.081),
     jack:box(riser,gold,0,0,z,.09,1,.077)}
 });
 let tip=stand,gap=0,beltStation=0,beltRise=0;
 const belt=sectionBelts(T,u=>{
   const station=beltStation-u,p=track(tip-station*A);
   const dy=beltRise*clamp((station-hinge)/(discharge-hinge));
   return {x:-(p.x+gap)/A,y:(p.y+dy)/rearRadius,angle:-p.tilt}
 });
 belt.group.scale.set(-A,rearRadius,rearRadius);group.add(belt.group);
 const conveyor=launchSpoil(T,{apron,part,mat,mesh,box,rod,batch,cut,column,A,rearRadius});
 let spoil;

 // Each assembly cradle travels on its rollers to the lip. The rear
 // bogie can remain supported beyond the 28 m EV transfer point.
 // A transverse steel saddle carries each pair of telescoping supports.
 // Sample the curved floor across its whole width and both ends. This
 // keeps the bearing face seated even at the first installed ring.
 function saddle(half){
   const count=16,g=new T.BufferGeometry(),indices=[];
   const v=new T.BufferAttribute(new Float32Array((count+1)*12),3);
   for(let i=0;i<count;i++)for(let j=0;j<4;j++){
     const a=4*i+j,b=4*i+(j+1)%4;
     indices.push(a,b,a+4,b,b+4,a+4)
   }
   indices.push(0,2,1,0,3,2);
   const end=count*4;indices.push(end,end+1,end+2,end,end+2,end+3);
   g.setAttribute('position',v.setUsage(T.DynamicDrawUsage));g.setIndex(indices);
   const o=mesh(group,g,steel,0,0,0);
   o.name='Curved launch saddle';o.frustumCulled=false;
   function floor(d,z){
     if(d<=lip)return .69;
     if(d<=contact)return 0;
     const {h,c}=column(d);
     const shoulder=Math.sqrt(Math.max(0,(outer/2)**2-z*z));
     if(rings&&d>=lip+bendEnd-shoulder*Math.sin(angle))
       return h-Math.sqrt(Math.max(0,(inner/2)**2-z*z))/c;
     return Math.min(0,h-Math.sqrt(R*R-z*z)/c)
   }
   return (x,y,tilt)=>{
     // The upper bearing is parallel to the bogie, including the
     // instant its forward end first crosses the edge of a ring.
     const offset=.17*Math.tan(tilt);
     o.position.x=x;
     let base=-Infinity;
     for(let i=0;i<=count;i++){
       const z=half*(2*i/count-1),left=floor(-x+.17,z),right=floor(-x-.17,z);
       base=Math.max(base,left+offset,right-offset);
       const k=i*4;
       v.setXYZ(k,-.17,left,z);v.setXYZ(k+1,.17,right,z);
       v.setXYZ(k+2,.17,0,z);v.setXYZ(k+3,-.17,0,z)
     }
     o.visible=y>base;
     if(!o.visible)return base;
     base+=Math.min(.067,(y-base)*.25);
     for(let i=0;i<=count;i++){
       v.setY(4*i+2,base+offset);v.setY(4*i+3,base-offset)
     }
     v.needsUpdate=true;g.computeVertexNormals();g.boundingBox=null;
     return base
   }
 }
 const cradles=[];
 const supports=[[.435,.93],[1.24,.93],[4.35,.57],[5.46,.57],
   [6.0,.57],[7.026,.57],[7.76,.57],[9.536,.57],[10.27,.57],[12.046,.57]];
 for(const [station,h] of supports){
   const back=station>breaks[1];
   const shoeZ=back?Math.min(.46*R,.53*rearRadius):.46*R,shoeWidth=back?.105*rearRadius:.39*R;
   const skid=part(group,'Assembly cradle'),height=axis-h*(back?rearRadius:R)-.704;
   const head=back?part(group,'Bogie crossheads'):null;
   const sole=back?part(group,'Saddle pads'):null;
   for(const side of [-1,1]){
     const z=side*(back?.60*rearRadius:.32*R);
     if(back)box(sole,red,0,.5,side*shoeZ,.312,1,shoeWidth);
     else box(skid,red,0,.028,side*shoeZ,.34,.056,shoeWidth);
     rod(skid,steel,[0,back?0:.035,side*shoeZ],[0,height,z],back?.076:.047);
     if(back){
       box(head,steel,0,-.58,z,.336*A,.84,.102*rearRadius);
       box(head,gold,0,-.08,z,.336*A,.16,.096*rearRadius)
     }else box(skid,gold,0,height-.019,z,.155,.036,.054*R)
   }
   const section=breaks.findIndex(s=>s>station)-1;
   const seat=back?saddle(shoeZ+shoeWidth/2):null;
   batch(skid);if(head){batch(head);batch(sole)}
   cradles.push({skid,station,back,section,height,head,seat,sole})
 }
 batch(apron);batch(rearRollers);
 // Precompute the fitted pieces once, in installation order. Scrubbing the
 // timeline backwards restores the same view without rebuilding meshes.
 const segments=new Map(),pitch=width;
 // Start the lining on the straight grade. Every full ring remains at
 // its actual width and must be completely behind the rearmost ram shoes.
 const liningStart=lip+arc,clearance=(shieldTail+.036)*A+width;
 const total=Math.floor((finish-clearance-liningStart)/pitch+1e-8);
 const pose=new T.Object3D(),orient=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),pi/2);
 for(let i=0;i<total;i++){
   const p=track(liningStart+(i+.5)*pitch);
   for(const piece of parts){
     const geo=kit.make(piece,true,false);
     if(!segments.has(geo))segments.set(geo,[]);
     pose.position.set(p.x,p.y,0);pose.rotation.set(0,0,p.tilt);pose.quaternion.multiply(orient);
     pose.rotateZ(piece.angle+(i%2?pi/pieces:0));
     pose.updateMatrix();
     segments.get(geo).push(pose.matrix.clone())
   }
 }
 const shells=[];
 for(const [geo,matrices] of segments){
   const set=new T.InstancedMesh(geo,concrete,matrices.length);
   matrices.forEach((m,i)=>set.setMatrixAt(i,m));
   set.castShadow=set.receiveShadow=true;
   set.computeBoundingSphere();ramp.add(set);
   shells.push({set,perRing:matrices.length/total})
 }
 let rings=0,section;
 function setSection(enabled){
   if(!enabled&&!section)return;
   section??=launchSection(T,{group,apron,shed,concrete,sand,cut,column,nose,teeth:.144*A,
     liner:{total,outer,inner,pitch,track,liningStart,count:()=>rings}});
   section.show(enabled)
 }
 function update(progress){
   const t=clamp(progress),run=ease((t-.4)/.6)*(finish-stand);
   tip=stand+run;
   gap=.73*(1-ease((t-.20)/.18));
   // The successive chords meet at their shared articulation. Keep the
   // back-up horizontal until its first bogie arrives at the transition.
   for(const [i,body] of bodies.entries()){
     const p=track(tip-breaks[i]*A),q=track(tip-breaks[i+1]*A);
     body.position.set(p.x+(i?gap:0),p.y,0);
     body.rotation.z=Math.atan2(q.y-p.y,q.x-p.x)
   }
   const tilt=front.rotation.z;
   nose.position.copy(front.position);
   nose.position.x-=.94*(1-ease((t-.11)/.075));
   nose.position.y+=1.12*(1-ease(t/.11));
   nose.rotation.z=tilt;
   bridge.position.x=lift.position.x=-stand-.94*(1-ease((t-.11)/.075))+5*ease((t-.26)/.13);
   const hook=nose.position.y+R+.16;
   lift.position.y=t<.19?hook:axis+R+.16+1.37*ease((t-.19)/.065);
   for(const cable of ropes){
     const upper=top-.18,lower=lift.position.y+.13;
     cable.position.y=(upper+lower)/2;cable.scale.y=upper-lower
   }
   wheel.rotation.z=run*1.35;
   // Project the leading edge at the ground plane, limited by the
   // cutter radius when the face is wholly underground.
   const c=Math.cos(tilt),sn=Math.sin(tilt),teeth=.144*A;
   const edge=-nose.position.x+teeth*c-Math.max(-R,Math.min(R,(nose.position.y-teeth*sn)/c))*sn;
   excavate(nose.position.y-teeth*sn>R*c?contact:edge);
   rearRollers.visible=tip-breaks.at(-1)*A<=28;
   const cutDistance=cut.end-contact;
   const recovery=conveyor.update({tail:track(tip-discharge*A)});
   spoil=recovery.state;beltRise=recovery.rise;
   riser.visible=beltRise>.005;
   if(riser.visible){
     const power=bodies.at(-1),angle=power.rotation.z;
     const x=power.position.x-rearRadius*.41*Math.sin(angle);
     const y=power.position.y+rearRadius*.41*Math.cos(angle);
     const dx=(discharge-hinge)*A*Math.cos(angle),dy=dx*Math.tan(angle)+beltRise;
     for(const {beam,jack} of braces){
       beam.position.x=x+dx/2;beam.position.y=y+dy/2;
       beam.scale.x=Math.hypot(dx,dy);beam.rotation.z=Math.atan2(dy,dx);
       jack.position.x=x+.92*dx;jack.position.y=y+.92*(dy-beltRise/2);
       jack.scale.y=.92*beltRise
     }
   }
   beltStation=cutDistance>0?12.25:0;
   belt.update(beltStation,recovery.travel/A,{rate:1,filled:recovery.reach/A});
   rings=Math.min(total,Math.max(0,Math.floor((tip-clearance-liningStart)/pitch+1e-8)));
   for(const {set,perRing} of shells)set.count=rings*perRing;
   for(const {skid,station,back,section,height,head,seat,sole} of cradles){
     const s=tip-station*A-(back?gap:0);
     // The shield releases its apron saddles. Each backup axle stays
     // supported down the grade by an adjustable shoe, bearing first
     // on sand and then on the inside of the first installed ring.
     if(!back){
       skid.position.set(-s,.69,0);
       skid.scale.y=1-.98*ease((s-lip+1.55)/1.25);
       skid.visible=s<lip-.3;
       continue
     }
     const body=bodies[section],a=body.rotation.z,d=(station-breaks[section])*A;
     const x=body.position.x+d*Math.cos(a)+rearRadius*.57*Math.sin(a);
     const y=body.position.y+d*Math.sin(a)-rearRadius*.57*Math.cos(a);
     const base=seat(x,y,a),clear=Math.max(0,y-base)*Math.cos(a);
     const thickness=Math.min(.086,clear*.32),pad=Math.min(.055,clear*.22);
     head.position.set(x,y,0);head.rotation.z=a;head.scale.y=thickness;head.visible=y>base;
     sole.position.set(x,base,0);sole.rotation.z=a;sole.scale.y=pad;sole.visible=y>base;
     skid.position.set(x,base+pad*.5/Math.cos(a),0);
     skid.scale.y=Math.max(.001,(clear-thickness-.5*pad)/(Math.cos(a)*height));
     skid.visible=y>base
   }
   section?.update();
   const tail=bodies.at(-1).position;
   focus.set((front.position.x+tail.x)/2+1.1*A,(front.position.y+tail.y)/2+.5,0)
 }
 update(0);
 return {group,update,focus,setShed,setSection,cut,get spoil(){return spoil},get rings(){return rings},get cutOpen(){return ramp.visible}}
}
