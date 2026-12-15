import {profile} from './station-profile.js';
import {berthState} from './pod-service.js?v=pods';

// Local model coordinates only. The surface is y=0 and the section opens
// towards +z. The twelve metre drop is independent of the map's trial levels.
export function below(T,{name,length,room=0}){
 const shaft=new T.Group(),platform=new T.Group();
 shaft.name='Stair and lift well';platform.name='Passenger station';
 const floor=-12,z=9,pz=z-profile.spacing,half=length/2,r=profile.diameter/2;
 const rear=pz-profile.platformWidth/2,front=pz+profile.platformWidth/2;
 const axle=floor+profile.trainHeight/2-profile.carrier;
 const fit=length<30?{count:2,size:3}:length<40?{count:3,size:4.5}:{count:4,size:6};
 const pitch=(length-10)/(fit.count-1);
 const positions=Array.from({length:fit.count},(_,i)=>(i-(fit.count-1)/2)*pitch);
 const finish=(color,metalness=.08,roughness=.64)=>new T.MeshStandardMaterial({
   color,metalness,roughness,emissive:color,emissiveIntensity:.13,side:T.DoubleSide
 });
 const bright=color=>new T.MeshBasicMaterial({color,toneMapped:false,side:T.DoubleSide});
 const glass=new T.MeshStandardMaterial({color:0x8ad4ce,transparent:true,opacity:.22,metalness:.18,roughness:.17,depthWrite:false,side:T.DoubleSide});
 const white=finish(0xf6ead3),sand=finish(0xd9c6a2),stone=finish(0xadae9e),rubber=finish(0x0f2126),
  teal=finish(0x006c72),base=finish(0x204251),brass=finish(0xc79557,.38,.33),oak=finish(0xbc7339),
  steel=finish(0x61777c,.4,.35),amber=bright(0xffba57),glow=bright(0xffefbd),ice=bright(0x98ffeb);
 const cube=new T.BoxGeometry(),tube=new T.CylinderGeometry(1,1,1,8),up=new T.Vector3(0,1,0);
 const dummy=new T.Object3D();
 // One instance buffer per geometry and finish, with no per-frame allocation.
 function build(group){
   const sets=new Map();
   function add(shape,m){
     const key=shape.id+'/'+m.id;
     if(!sets.has(key))sets.set(key,{shape,m,transforms:[]});
     dummy.updateMatrix();
     sets.get(key).transforms.push(dummy.matrix.clone())
   }
   function box(x,y,z,w,h,d,m){
     dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.quaternion.identity();add(cube,m)
   }
   function rod(a,b,radius,m){
     const p=new T.Vector3(...a),q=new T.Vector3(...b);
     dummy.position.addVectors(p,q).multiplyScalar(.5);
     dummy.scale.set(radius,p.distanceTo(q),radius);
     dummy.quaternion.setFromUnitVectors(up,q.sub(p).normalize());add(tube,m)
   }
   function end(){
     for(const {shape,m,transforms} of sets.values()){
       const inst=new T.InstancedMesh(shape,m,transforms.length);
       transforms.forEach((matrix,i)=>inst.setMatrixAt(i,matrix));
       inst.receiveShadow=!m.isMeshBasicMaterial&&!m.transparent;
       inst.castShadow=inst.receiveShadow&&group===shaft;
       group.add(inst)
     }
     sets.clear()
   }
   return {box,rod,end}
 }
 function moving(parent,title){
   const g=new T.Group();g.name=title;g.userData.dynamic=true;parent.add(g);return g
 }
 function sign(parent,x,y,z,w,h,words,tint='#f4f5df'){
   if(typeof document==='undefined')return;
   const c=document.createElement('canvas');c.width=1024;c.height=Math.round(1024*h/w);
   const ctx=c.getContext('2d');ctx.fillStyle='#062d37';ctx.fillRect(0,0,c.width,c.height);
   ctx.fillStyle='#73efd5';ctx.fillRect(0,0,17,c.height);ctx.fillRect(22,0,4,c.height);
   ctx.fillStyle=tint;ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.font='bold '+Math.floor(c.height*.65)+'px "Segoe UI",sans-serif';
   ctx.fillText(words,519,c.height*.48,958);
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
   const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,toneMapped:false}));
   mesh.position.set(x,y,z);parent.add(mesh)
 }

 const stairs=build(shaft),{box,rod}=stairs;
 // Paired flights turn back on the full-width landings. Top and bottom
 // openings are on opposite sides of the central handrail.
 function guard(a,b,posts=3){
   const [x,y,z]=a,[dx,dy,dz]=b.map((c,i)=>c-a[i]);
   const at=(t,h)=>[x+t*dx,y+t*dy+h,z+t*dz];
   for(const h of [.38,.68,1.02])rod(at(0,h),at(1,h),h===1.02?.043:.018,h===1.02?oak:steel);
   for(let i=0;i<=posts;i++)rod(at(i/posts,-.035),at(i/posts,1.02),.029,base)
 }
 const x0=-3.55,x1=-.25;
 guard([x0,0,2.1],[x0,0,-3.45],6);
 guard([x1,0,2.1],[x1,0,-3.45],6);
 guard([x0,0,-3.45],[x1,0,-3.45],4);
 guard([-1.9,0,2.1],[x1,0,2.1],2);
 for(const x of [x0,x1])for(const back of [-3.42,2.02]){
   box(x,-6,back,.09,12,.12,base);
   box(x+.048,-6,back,.018,11.98,.056,brass)
 }
 for(let k=0;k<4;k++){
   const dir=k%2?1:-1,x=dir===1?-1.08:-2.72,y=-3*k,n=17;
   const height=3/n,tread=4.2/n;
   for(let j=0;j<n;j++){
     const Y=y-height*(j+1),Z=dir*((j+.5)*tread-2.1);
     box(x,Y-height/2,Z,1.63,height,tread+.002,white);
     box(x,Y-.045,Z-dir*(tread/2-.016),1.59,.075,.035,oak);
     box(x,Y+.003,Z-dir*(tread/2-.06),1.6,.008,.024,brass)
   }
   for(const side of [-1,1]){
     const X=x+side*.76;
     guard([X,y-.09,-dir*2.1],[X,y-3.09,dir*2.1],5);
     rod([X,y-.26,-dir*2.1],[X,y-3.26,dir*2.1],.097,base);
     rod([X+side*.095,y-.23,-dir*2.1],[X+side*.095,y-3.23,dir*2.1],.02,glow)
   }
   if(k===3)continue;
   const end=dir*3.44;
   box(-1.9,y-3.11,dir*2.78,3.38,.22,1.36,sand);
   box(-1.9,y-3.16,end,3.38,.11,.085,base);
   box(-1.9,y-3.06,end,3.38,.03,.093,glow);
   guard([x0,y-3,end],[x1,y-3,end]);
   for(const X of [x0,x1])guard([X,y-3,end],[X,y-3,dir*2.1],1)
 }

 const liftX=1.85,liftZ=.35;
 // A glazed shaft, fixed guide rails and sliding gates at both landings.
 for(let j=0;j<12;j++)box(.59+j*.228,-4.45,-1,.115,15.06,.07,oak);
 for(const side of [-1,1]){
   for(const end of [-1,1]){
     box(liftX+side*1.34,-4.46,liftZ+end*1.33,.105,15.08,.12,base);
     if(end>0)box(liftX+side*1.34,-4.5,1.75,.03,15,.025,glow)
   }
   box(liftX+side*1.37,-4.48,liftZ,.028,15.01,2.63,glass);
   box(liftX+side*1.26,-5,liftZ,.062,14,.083,steel)
 }
 box(liftX,-4.63,1.7,2.63,9.202,.036,glass);
 for(let j=1;j<=4;j++)box(liftX,-9.3+2.32*j,1.69,2.66,.065,.064,base);
 for(const [Y,h,w,m] of [[2.9,.15,2.8,base],[3.004,.062,2.79,glow],[3.11,.15,2.8,teal]]){
   box(liftX,Y,liftZ,w,h,2.8,m)
 }
 const gates=[];
 for(const y of [0,floor]){
   for(const side of [-1,1]){
     box(liftX+side*1.072,y+1.22,1.69,.455,2.44,.092,teal);
     box(liftX+side*.855,y+1.22,1.75,.056,2.44,.064,brass);
     const gate=moving(shaft,y?'Platform lift gate':'Surface lift gate');
     gate.position.set(liftX+side*.415,y,1.61);
     const b=build(gate);
     b.box(0,1.19,0,.818,2.38,.04,glass);
     b.box(-side*.38,1.19,.038,.05,2.38,.04,steel);
     for(const h of [.13,1.01,2.3])b.box(0,h,.036,.816,.059,.025,teal);
     b.end();gates.push({gate,y,side})
   }
   box(liftX,y+2.6,1.68,2.69,.385,.14,base);
   box(liftX+1.03,y+1.19,1.75,.17,.34,.056,rubber);
   box(liftX+1.03,y+1.21,1.78,.105,.109,.008,ice);
   sign(shaft,liftX,y+2.61,1.756,1.72,.342,y?'Lift to street':'Lift to pods');
   box(liftX,y+2.42,1.78,1.7,.034,.044,glow)
 }
 const lift=moving(shaft,'Glass lift car'),cab=build(lift);
 lift.position.set(liftX,0,liftZ);
 cab.box(0,-.10,0,2.42,.2,2.43,base);
 cab.box(0,2.47,0,2.42,.09,2.4,glow);
 cab.box(0,2.57,0,2.42,.13,2.43,teal);
 cab.box(0,1.2,-1.13,2.3,2.4,.085,sand);
 for(const side of [-1,1]){
   cab.box(side*1.14,1.25,0,.044,2.5,2.33,glass);
   cab.box(side*1.18,1.24,1.16,.073,2.46,.08,brass);
   cab.box(side*1.06,.94,0,.043,.064,2.03,steel)
 }
 cab.box(0,.94,-.99,2.16,.064,.043,steel);
 cab.box(0,-.083,1.22,2.35,.078,.03,ice);
 cab.end();stairs.end();

 const hall=build(platform);
 const tile=hall.box;
 // Back landing, platform and gate thresholds all use a single floor level.
 tile(0,floor-.15,(rear-3.5)/2,7.3,.3,rear+3.5,sand);
 tile(0,floor-.19,pz,length,.38,profile.platformWidth,white);
 tile(0,floor-.34,pz,length+.05,.11,profile.platformWidth+.03,base);
 for(const x of [-3.45,-.04,3.42])tile(x,floor+.003,-.05,.03,.008,6.76,brass);
 for(const x of [-2,1.85])tile(x,floor+.006,2.85,1.49,.013,.244,amber);
 tile(0,floor+.008,front-.24,length,.017,.11,amber);
 tile(0,floor+.008,front-.36,length,.017,.042,teal);
 for(let x=-half+.02;x<half;x+=1.4)tile(x,floor+.005,pz,.019,.011,profile.platformWidth-.04,stone);
 tile(0,floor-.53,z,length,.46,2.5,base);
 for(let x=-half+.25;x<half;x+=.72)tile(x,floor-.49,z,.16,.19,2.54,steel);
 for(const s of [-1,1]){
   tile(0,floor-.36,z+s*.68,length,.116,.1,rubber);
   tile(0,floor-.313,z+s*.68,length,.025,.118,stone);
   tile(0,floor-.647,z+s*1.26,length,.075,.056,amber)
 }
 // Open the front and top of the tubes for a camera above the forecourt.
 // The cut ring ends show the lined bore and deck at their different heights.
 const pi=Math.PI;
 function arc(from,to,y,z,a,b,radius,m){
   const steps=Math.ceil(Math.abs(b-a)*14),v=[],idx=[];
   for(let i=0;i<=steps;i++){
     const angle=a+(b-a)*i/steps;
     for(const x of [from,to])v.push(x,y+Math.sin(angle)*radius,z+Math.cos(angle)*radius);
     if(i){const j=i*2;idx.push(j-2,j-1,j,j,j-1,j+1)}
   }
   const geom=new T.BufferGeometry();
   geom.setAttribute('position',new T.Float32BufferAttribute(v,3));geom.setIndex(idx);geom.computeVertexNormals();
   const band=new T.Mesh(geom,m);band.receiveShadow=true;platform.add(band)
 }
 for(const [Y,Z] of [[axle,z],[floor+profile.floorDrop,pz]]){
   arc(-half,half,Y,Z,pi+.72,pi*2-.79,r,stone);
   for(const s of [-1,1]){
     const edge=s*half;
     arc(edge,edge-s*1.82,Y,Z,0,pi*2,r,sand);
     arc(edge,edge-s*1.82,Y,Z,0,pi*2,r+.13,steel);
     const rim=new T.RingGeometry(r,r+.132,88);
     for(const x of [edge,edge-s*1.82]){
       const cap=new T.Mesh(rim,white);cap.rotation.y=pi/2;cap.position.set(x,Y,Z);platform.add(cap)
     }
     arc(edge-s*.14,edge-s*.22,Y,Z,0,pi*2,r-.025,glow)
   }
 }
 for(const s of [-1,1]){
   const stop=half-1.82;
   // Open the platform wall where the adjoining room meets the platform.
   const start=s===1&&room?3.65+(stop-3.65)*.65:3.65,mid=s*(start+stop)/2,span=stop-start;
   arc(s*start,s*stop,floor+profile.floorDrop,pz,pi-.85,pi+.74,r,stone);
   tile(mid,floor+1.2,rear-.076,span,profile.ceiling,.15,teal);
   tile(mid,floor+2.33,rear+.052,span,.074,.16,glow);
   tile(mid,floor+.16,rear+.015,span,.32,.046,base);
   const n=Math.floor(span/.24);
   for(let i=0;i<n;i++){
     const X=mid+span*((i+.5)/n-.5);
     tile(X,floor+1.28,rear+.02,.14,2.05,.054,i%3?oak:brass)
   }
   const bench=Math.min(3.5,span-.1);
   tile(mid,floor+.436,rear+.34,bench,.123,.59,oak);
   tile(mid,floor+.783,rear+.157,bench,.51,.083,sand);
   for(const side of [-1,1])tile(mid+side*bench*.4,floor+.2,rear+.34,.075,.4,.46,steel);
   tile(mid,floor+1.69,rear+.09,bench,.69,.111,base);
   sign(platform,mid,floor+1.69,rear+.156,bench-.05,.66,name);
   tile(s*(half-.79),floor+1.2,pz,.12,profile.ceiling,profile.platformWidth,teal)
 }
 // An illuminated soffit traces the platform without hiding the arrival well.
 tile(0,floor+profile.ceiling+.081,front-.245,length-.4,.162,.62,base);
 tile(0,floor+profile.ceiling+.054,front+.071,length-.44,.042,.02,glow);
 for(const x of positions){
   tile(x,floor-.107,(front+z-profile.trainWidth/2)/2,2.236,.214,z-front-profile.trainWidth/2-.046,white);
   for(const side of [-1,1]){
     tile(x+side*1.14,floor+1.17,front,.089,2.34,.14,base);
     tile(x+side*1.14,floor+1.39,front+.08,.042,1.56,.023,ice)
   }
   tile(x,floor+2.28,front,2.32,.165,.16,teal);
   tile(x,floor+2.25,front+.084,2.06,.046,.012,amber)
 }
 let last=-half+.25;
 for(const next of [...positions.map(x=>x-1.18),half-.25]){
   const mid=(last+next)/2,w=next-last;
   tile(mid,floor+.24,front,w,.51,.11,teal);
   tile(mid,floor+1.43,front,w,1.84,.065,glass);
   const panes=Math.ceil(w/1.56);
   for(let i=1;i<panes;i++)tile(last+i*w/panes,floor+1.4,front,.061,1.96,.104,steel);
   tile(mid,floor+.94,front,w,.054,.11,brass);
   last=next+2.36
 }
 const signW=Math.min(8,length*.31);
 tile(0,floor+2.97,front-.045,signW,.734,.153,base);
 sign(platform,0,floor+2.97,front+.041,signW-.04,.681,name);
 for(const s of [-1,1])tile(s*(signW/2-.21),floor+2.63,front-.06,.09,.48,.11,brass);
 hall.end();

 // Rounded shells use the same height, width and carriage datum as the
 // passenger fit tool. Pack the differently coloured bands in a single mesh.
 const pod=new T.Group(),positions3=[],colours=[];
 const halfLength=fit.size/2,W=profile.trainWidth/2-.057,H=profile.trainHeight-profile.carrier;
 const skin=[[0,-.14],[.88,-.14],[.98,.024],[1,.44],[1,.52],[1,.78],[1,1.89],[.96,2.02],[.81,H-.084],[.56,H],[0,H]];
 const livery=[0x1b343e,0x007377,0xe9ede5,0xffbb4c,0xe9ede5,0x123848,0x007377,0xe9ede5,0xf5f1dd,0xf5f1dd];
 const sections=[[-halfLength,.65],[-halfLength+.13,.83],[-halfLength+.33,.95],[-halfLength+.54,1],[-.72,1],[.72,1],[halfLength-.54,1],[halfLength-.33,.95],[halfLength-.13,.83],[halfLength,.65]];
 function face(col,a,b,c,d){
   for(const p of [a,b,c,c,d,a]){
     positions3.push(...p);colours.push(col.r,col.g,col.b)
   }
 }
 function point([x,k],i,side){
   const [width,h]=skin[i];
   return [x,.98+(h-.98)*k,width*k*W*side]
 }
 for(const [i,shade] of livery.entries()){
   const col=new T.Color(shade);
   for(const s of [-1,1]){
     for(let j=1;j<sections.length;j++){
       if(s<0&&j===5&&i>0&&i<7)continue;
       const a=sections[j-1],b=sections[j];
       face(col,point(a,i,s),point(b,i,s),point(b,i+1,s),point(a,i+1,s))
     }
     const e=s<0?sections[0]:sections.at(-1);
     face(col,point(e,i,-1),point(e,i,1),point(e,i+1,1),point(e,i+1,-1))
   }
 }
 const shell=new T.BufferGeometry();
 shell.setAttribute('position',new T.Float32BufferAttribute(positions3,3));
 shell.setAttribute('color',new T.Float32BufferAttribute(colours,3));shell.computeVertexNormals();
 pod.add(new T.Mesh(shell,new T.MeshStandardMaterial({vertexColors:true,roughness:.24,metalness:.13,side:T.DoubleSide})));
 const trim=build(pod);
 trim.box(0,-.069,0,fit.size-.68,.14,2,base);
 trim.box(0,1.06,.89,1.6,2.095,.046,teal);
 trim.box(0,.032,-.48,1.5,.062,1.13,white);
 for(const s of [-1,1]){
   trim.box(s*halfLength,.92,0,.025,.46,1.27,rubber);
   trim.box(s*halfLength,.73,0,.036,.041,1.28,s===1?ice:amber);
   trim.box(s*.35*fit.size,-.115,0,.44,.19,1.65,rubber);
   for(const a of [-1,1]){
     trim.box(s*.735,1.33,a*W,.055,1.132,.031,teal);
     trim.box(s*(halfLength-.555),1.33,a*W,.057,1.132,.031,teal);
     trim.rod([s*.35*fit.size,-.15,a*.55],[s*.35*fit.size,-.15,a*.79],.15,rubber)
   }
 }
 trim.end();
 const panes=[-1,1].map(s=>{
   const leaf=moving(pod,'Sliding pod door'),b=build(leaf);
   b.box(0,1.012,-1.063,.72,2.024,.032,teal);
   b.box(0,1.319,-1.084,.626,1.13,.01,base);
   b.box(s*-.325,1.01,-1.093,.026,1.91,.01,ice);
   b.end();return leaf
 });
 // Clip vehicles at the exposed ends of this model, even when the entire
 // station is moved by the surrounding viewer. Keep platform materials shared.
 const inverse={value:new T.Matrix4()},limit={value:half-.002},vehicleOnly=new Map();
 pod.traverse(o=>{
   if(!o.isMesh)return;
   const original=o.material;
   if(!vehicleOnly.has(original)){
     const m=original.clone();
     m.onBeforeCompile=shader=>{
       shader.uniforms.stationInverse=inverse;shader.uniforms.stationEnd=limit;
       shader.vertexShader='uniform mat4 stationInverse;varying float vStationX;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
         vec4 localPoint=vec4(transformed,1.0);
         #ifdef USE_INSTANCING
           localPoint=instanceMatrix*localPoint;
         #endif
         vStationX=(stationInverse*modelMatrix*localPoint).x;`);
       shader.fragmentShader='uniform float stationEnd;varying float vStationX;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n if(abs(vStationX)>stationEnd)discard;')
     };
     m.customProgramCacheKey=()=> 'stationSketchPod';
     vehicleOnly.set(original,m)
   }
   o.material=vehicleOnly.get(original)
 });
 const fleet=positions.map((x,i)=>{
   const car=pod.clone();
   car.userData.dynamic=true;car.name='Passenger pod '+(i+1);
   platform.add(car);
   return {x,car,leaves:panes.map(p=>car.children[pod.children.indexOf(p)])}
 });
 const ease=t=>{const v=Math.max(0,Math.min(1,t));return v*v*(3-2*v)};
 function tick(seconds){
   const phase=((seconds+2)%28+28)%28;
   lift.position.y=floor*(ease((phase-5)/9)-ease((phase-19)/9));
   for(const {gate,y,side} of gates){
     const delta=y?phase-14:phase;
     const open=ease(delta/.9)*ease((5-delta)/.9);
     gate.position.x=liftX+side*(.415+.55*open)
   }
   platform.updateWorldMatrix(true,false);inverse.value.copy(platform.matrixWorld).invert();
   for(const [i,{x,car,leaves}] of fleet.entries()){
     const state=berthState(seconds,fit.count,fit.count===2?i+1:i);
     car.position.set(x+state.offset,floor,z);
     car.visible=Math.abs(car.position.x)<half+halfLength;
     leaves[0].position.x=-.36-.735*state.door;
     leaves[1].position.x=.36+.735*state.door
   }
 }
 tick(0);
 return {shaft,platform,tick}
}
