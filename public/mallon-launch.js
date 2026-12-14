import {linerKit} from './mallon-liners.js';
import {pattern} from './mallon-production.js?v=2';

// A movable launch study. Local metres, rear of apron at zero, travel along −X.
// The short curve shows the start of the dive. It is independent of the survey
// datum, the final station level and the production clock.
export const launchCut={minX:-55,maxX:-20,halfWidth:5};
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
   paving=mat(0x969d99),sand=mat(0xc18e63,0),sandstone=mat(0x98684b,0);
 const cube=new T.BoxGeometry(),tube=new T.CylinderGeometry(1,1,1,16),drum=new T.CylinderGeometry(1,1,1,64);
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
 function disc(g,m,x,w,r){
   const o=mesh(g,drum,m,x,0,0);o.scale.set(r,w,r);o.rotation.z=pi/2
 }
 function hoop(g,m,x,r,t){
   mesh(g,new T.TorusGeometry(r,t,8,64),m,x,0,0).rotation.y=pi/2
 }
 // Batch the stationary details of each independently moving assembly.
 function batch(g){
   for(const geo of [cube,tube,drum]){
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
 // Circular transitions at either end of a straight decline. Measure along
 // the centreline so the shield, drive and trailing gantry can articulate.
 const radius=36,arc=12,angle=arc/radius,level=8;
 function track(s){
   const a=clamp((s+launchCut.maxX)/arc)*angle,u=Math.max(s+launchCut.maxX-arc,0);
   const b=Math.min(u,level),v=Math.max(0,u-level),c=angle-clamp(v/arc)*angle;
   const x=Math.min(s,-launchCut.maxX)+radius*(Math.sin(a)+Math.sin(angle)-Math.sin(c))+b*Math.cos(angle)+Math.max(0,v-arc);
   const y=axis-radius*(1-Math.cos(a)+Math.cos(c)-Math.cos(angle))-b*Math.sin(angle);
   return {x:-x,y,tilt:u>level?c:a}
 }
 function along(g,s){
   const p=track(s);
   g.position.set(p.x,p.y,0);g.rotation.z=p.tilt;
   return p
 }
 box(apron,paving,-10,.08,0,19.96,.16,11.8);
 for(const sign of [-1,1]){
   box(apron,gold,-10,.17,sign*3.45,19.9,.025,.12);
   box(apron,steel,-10,.29,sign*R*.46,19.9,.25,.22);
   box(apron,silver,-10,.44,sign*R*.46,19.9,.065,.32);
   for(let i=0;i<24;i++){
     const x=-.5-i*.82,z=sign*.46*R;
     rod(apron,steel,[x,.54,z-.25],[x,.54,z+.25],.15);
     box(apron,white,x,.175,sign*3.87,.36,.035,.06)
   }
 }
 // Open portal crane, with the cutter suspended while the shield is aligned.
 const top=2*R+3.4;
 for(const sign of [-1,1]){
   const z=sign*3.91;
   for(const x of [-19.7,-12]){
     box(apron,steel,x,top/2,z,.34,top,.34);
     box(apron,gold,x,.65,z,.48,.97,.48);
     rod(apron,silver,[x,top-1.65,z],[x+(x< -16?1.5:-1.5),top,z],.115)
   }
   box(apron,steel,-15.84,top,z,8.22,.38,.31)
 }
 const bridge=part(group,'Bridge hoist'),lift=part(group,'Cutter sling');
 box(bridge,gold,0,top+.34,0,.68,.56,8.56);
 box(bridge,dark,0,top,0,.82,.45,1.5);
 const ropes=[-1,1].map(k=>box(bridge,silver,0,0,k*.44,.042,1,.042));
 box(lift,gold,0,0,0,.46,.26,1.35);
 box(lift,steel,.1,-.15,0,.23,.22,.32);
 // Two curved stacks, using the same segment geometry as the 3D liner bench.
 const parts=pattern({pieces,linerTrial}),kit=linerKit(T,{inner,outer},{width,thickness:(outer-inner)/2});
 const concrete=kit.material(),unit=kit.make(parts[1],true,false);
 const stackSpan=outer*Math.sin(parts[1].half);
 for(const x of [-3,-6.3]){
   box(apron,blue,x,.34,4.54,width+.45,.31,Math.min(2.68,stackSpan+.28));
   for(const sign of [-1,1])box(apron,steel,x,.55,4.54+sign*stackSpan*.21,width+.2,.14,.16);
   for(let j=0;j<3;j++){
     const o=mesh(apron,unit,concrete,x,outer/2+.59+j*((outer-inner)/2+.055),4.54);
     o.rotation.y=pi/2
   }
 }
 // The section opens as the machine leaves the flat apron. Keep the viewing
 // side open. Soil bands on the far face give a clear ground-level reference.
 let depth=0;
 for(const [h,m] of [[.58,steel],[1.32,sand],[.38,sandstone],[3.08,sand],[.79,sandstone],[4.65,sand]]){
   box(ramp,m,-37.5,-depth-h/2,-4.94,35,h,.24);
   box(ramp,m,-54.97,-depth-h/2,0,.18,h,10);
   depth+=h
 }
 box(ramp,dark,-37.5,-depth,0,35,.1,10);
 for(const sign of [-1,1]){
   box(ramp,paving,-37.5,.04,sign*5.36,35,.08,.78);
   box(ramp,gold,-37.5,.09,sign*5.18,35,.03,.13);
   for(let i=0;i<18;i++){
     box(ramp,white,-20.5-2*i,.1,sign*5.49,.09,.04,.26);
     if(sign<0)box(ramp,steel,-20.5-2*i,-4,-4.74,.18,8,.21)
   }
 }
 for(let i=0;i<35;i++){
   const p=track(20.5+i);
   const deck=box(ramp,steel,p.x,p.y-axis-.1,0,1.04,.25,diameter+1.4);
   deck.rotation.z=p.tilt;
   for(const sign of [-1,1]){
     const rail=box(ramp,silver,p.x,p.y-axis+.29,sign*R*.46,1.03,.55,.22);
     rail.rotation.z=p.tilt;
     if(!(i%2))box(ramp,dark,p.x,p.y-axis+.04,sign*(R+.35),.66,.07,.22)
     if(i%4===1){
       const bottom=p.y-axis-.16;
       box(ramp,steel,p.x,(bottom-depth)/2,sign*(R+.29),.27,depth+bottom,.31);
       rod(ramp,silver,[p.x,bottom-1,sign*(R+.29)],[p.x,-depth,0],.091)
     }
   }
 }
 // The launch unit has a short articulated backup so the leading modules
 // can dip while the trailing rollers are still on the surface.
 const nose=part(group,'Cutter cassette'),wheel=part(nose,'Cutter wheel'),
   shield=part(group,'Shield'),drive=part(group,'Thrust cylinders'),
   erector=part(group,'Ring erector'),backup=part(group,'Backup conveyor');
 disc(nose,blue,.27,.49,R*.94);disc(nose,dark,0,.14,R*.964);
 hoop(wheel,gold,-.22,.947*R,.048*R);
 hoop(wheel,silver,-.19,.61*R,.033*R);
 for(let i=0;i<12;i++){
   const a=pi*i/6,c=Math.cos(a),s=Math.sin(a);
   box(wheel,i%2?red:gold,-.23,.56*R*c,.56*R*s,.21,.79*R,.13*R).rotation.x=a;
   for(let k=0;k<5;k++){
     const r=R*(.27+.155*k),t=(k%2?1:-1)*R*.039;
     const y=r*c-t*s,z=r*s+t*c;
     box(wheel,steel,-.36,y,z,.12,R*.11,R*.1).rotation.x=a;
     box(wheel,silver,-.435,y,z,.046,R*.094,R*.044).rotation.x=a+.4
   }
   const y=R*.795*c,z=R*.795*s;
   rod(drive,gold,[-1.2,y,z],[.21,y,z],R*.079);
   rod(drive,silver,[.21,y,z],[1.18,y,z],R*.045);
   rod(erector,steel,[-.85,y,z],[.85,y,z],R*.036)
 }
 disc(wheel,red,-.27,.31,.244*R);disc(wheel,silver,-.46,.12,.156*R);
 disc(shield,white,0,4.59,R*.956);
 for(const k of [-1,1]){
   disc(shield,blue,k*1.91,.38,R*.963);disc(shield,steel,k*2.25,.14,R*.97);
   disc(shield,silver,k*2.32,.03,R*.9);
   hoop(drive,steel,k*1.16,R*.775,R*.08);
   hoop(erector,blue,k*.82,R*.77,R*.075);
   for(const x of [-.72,.16,.99]){
     const mark=box(shield,blue,x,.93*R,k*.146*R,.19,.088*R,.32*R);
     mark.rotation.order='XYZ';mark.rotation.x=k*.151;mark.rotation.y=k*.46
   }
   for(let j=-3;j<=3;j++){
     box(shield,blue,j*.37,.07*R,k*.956*R,.23,.14*R,.023).rotation.z=.42;
     box(shield,steel,j*.37,.54*R,k*.791*R,.17,.073*R,.045).rotation.x=-k*.61
   }
 }
 disc(drive,dark,0,2.43,.43*R);
 const arm=part(erector,'Segment lift');
 hoop(arm,gold,0,R*.715,.058*R);
 rod(arm,blue,[0,-.37*R,0],[0,.64*R,0],.108*R);
 box(arm,gold,0,.61*R,0,.64,.16*R,.38*R);
 const H=inner*.26;
 for(const sign of [-1,1]){
   for(const y of [-H,H])box(backup,blue,0,y,sign*H*.72,4.42,.115,.12);
   for(let i=0;i<5;i++){
     const x=-2.13+1.06*i;
     box(backup,steel,x,0,sign*.72*H,.085,2*H,.09);
     if(i<4)rod(backup,silver,[x,-H,sign*.72*H],[x+1.06,H,sign*.72*H],.044)
   }
 }
 box(backup,dark,0,H,0,4.42,.14,H*1.28);
 for(let i=0;i<16;i++)rod(backup,silver,[-2.07+i*.27,H+.09,-H*.65],[-2.07+i*.27,H+.09,H*.65],.057);
 box(backup,blue,0,-.31*H,0,3.93,H*1.22,H*1.19);
 // Travelling supports carry the separate modules during assembly. The
 // saddles lower onto the apron as the coupled machine feeds onto the ramp.
 const skids=[];
 for(const [module,span,bottom,station,gap,start] of [
     [shield,3,axis-.94*R,15.3,0,0],[drive,1.93,axis-.77*R,11.62,1.26,.14],
     [erector,1.48,axis-.72*R,9.36,2.52,.22],[backup,3.44,axis-H-.06,6.16,3.51,.30]]){
   const skid=part(group,'Assembly cradle');
   for(const sign of [-1,1]){
     const x=sign*span/2;
     box(skid,red,x,.035,0,.36,.12,1.28*R);
     for(const side of [-1,1]){
       const topY=bottom-.67;
       box(skid,gold,x,topY/2,side*R*.29,.21,topY,.16);
       rod(skid,steel,[x,.04,side*.54*R],[x,topY,side*R*.29],.067)
     }
   }
   batch(skid);skids.push({module,skid,station,gap,start})
 }
 for(const g of [apron,ramp,shield,wheel,drive,erector,backup])batch(g);
 // Precompute the fitted pieces once, in installation order. Scrubbing the
 // timeline backwards restores the same view without rebuilding meshes.
 const segments=new Map(),pitch=width;
 const total=Math.floor((42.4+launchCut.maxX)/pitch+1e-8);
 const pose=new T.Object3D(),orient=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),pi/2);
 for(let i=0;i<total;i++){
   const p=track(-launchCut.maxX+(i+.5)*pitch);
   for(const piece of parts){
     const geo=kit.make(piece,true,false);
     if(!segments.has(geo))segments.set(geo,[]);
     pose.position.set(p.x,p.y,0);pose.rotation.set(0,0,p.tilt);pose.quaternion.multiply(orient);
     pose.rotateZ(piece.angle+(i%2?pi/pieces:0));
     pose.scale.set(1,1,.96);pose.updateMatrix();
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
 function update(progress){
   const t=clamp(progress),run=ease((t-.4)/.6)*34;
   const front=along(nose,18.24+.74*(1-ease(t/.08))+run);
   nose.position.y+=1.12*(1-ease((t-.06)/.09));
   for(const {module,skid,station,gap,start} of skids){
     const s=station-gap*(1-ease((t-start)/.1));
     along(module,s+run);
     skid.position.set(-s,.67,0);
     skid.scale.y=1-.96*ease((t-.4)/.08)
   }
   bridge.position.x=lift.position.x=-18.24-.74*(1-ease(t/.08))+5*ease((t-.22)/.17);
   const hook=nose.position.y+R+.16;
   lift.position.y=t<.16?hook:axis+R+.16+1.37*ease((t-.16)/.06);
   for(const cable of ropes){
     cable.position.y=(top+lift.position.y)/2;cable.scale.y=top-lift.position.y
   }
   wheel.rotation.x=run*1.35;arm.rotation.x=run*2*pi/pitch;
   ramp.visible=t>.4;
   const rings=Math.min(total,Math.max(0,Math.floor((8.4+run+launchCut.maxX)/pitch+1e-8)));
   for(const {set,perRing} of shells)set.count=rings*perRing;
   focus.set(front.x+5.6,front.y+.5,0)
 }
 update(0);
 return {group,update,focus,get cutOpen(){return ramp.visible}}
}
