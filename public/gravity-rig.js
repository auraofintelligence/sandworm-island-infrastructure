// Display coordinates are metres on the illustrated 20 m test stand. The
// experiment owns the physical mass, lift and speed. Changing the trial
// rescales the drawing, never the energy in the experiment.
const travel=20, bottom=3.1, eye=2.64, crown=27.92, drumY=2.3;
const drumX=7.15, radius=1.15, lead=.144/(2*Math.PI), winding=Math.hypot(radius,lead);
const tau=2*Math.PI, quarter=Math.PI/2;
const sides=[-1,1];
export function gravityRig(T){
 const node=(parent,name,x=0,y=0,z=0)=>{
   const o=new T.Group();o.name=name;o.position.set(x,y,z);parent?.add(o);return o
 };
 const group=node(null,'Gravity battery');
 const tower=node(group,'Tower',-2.6);
 const frame=node(tower,'Braced headframe'),stand=node(tower,'Machine deck');
 const cage=node(tower,'Ballast cage',0,bottom);
 const drive=node(tower,'Motor and generator',drumX,drumY);
 const slate=0x274055,shadow=0x122536,ink=0x101c28,web=0x526d7d,
   silver=0xb3c9ce,white=0xe1ebe6,teal=0x097c79,glass=0x6fa6a9,
   gold=0xffad27,rust=0xc4600e,sand=0xe2b66f,rope=0xb8ccd4;
 const metal=new T.MeshStandardMaterial({roughness:.46,metalness:.29});
 const lamp=new T.MeshBasicMaterial({color:0x8de9e2});
 const solid=new T.BoxGeometry(),round=new T.CylinderGeometry(1,1,1,24);
 const pin=new T.CylinderGeometry(1,1,1,10),drum=new T.CylinderGeometry(1,1,1,56);
 const up=new T.Vector3(0,1,0),p=new T.Object3D(),batches=new Map(),rings=new Map();
 // Batch by rigid body, material and primitive. All moving pivots remain
 // separate, and the entire assembly survives a Three.js JSON round trip.
 function add(parent,geo,c,x,y,z,w,h,d,rotation){
   const mat=c===lamp?lamp:metal;
   if(!batches.has(parent))batches.set(parent,new Map());
   const items=batches.get(parent),key=geo.id+':'+mat.id;
   if(!items.has(key))items.set(key,{geo,mat,items:[]});
   p.position.set(x,y,z);p.scale.set(w,h,d);
   if(rotation?.isQuaternion)p.quaternion.copy(rotation);
   else p.rotation.set(0,0,rotation||0);
   p.updateMatrix();
   items.get(key).items.push([p.matrix.clone(),c])
 }
 const box=(g,c,...a)=>add(g,solid,c,...a);
 const az=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),quarter);
 const disc=(g,c,x,y,z,r,d,geo=round)=>add(g,geo,c,x,y,z,r,d,r,az);
 function ring(g,c,x,y,z,r,t,angle=tau,start=0){
   const key=[r,t,angle].join();
   if(!rings.has(key))rings.set(key,new T.TorusGeometry(r,t,9,Math.ceil(56*angle/tau),angle));
   add(g,rings.get(key),c,x,y,z,1,1,1,start)
 }
 function beam(g,c,a,b,w,d=w,geo=solid){
   const from=new T.Vector3(...a),v=new T.Vector3(...b).sub(from),h=v.length();
   from.addScaledVector(v,.5);
   add(g,geo,c,from.x,from.y,from.z,w,h,d,new T.Quaternion().setFromUnitVectors(up,v.normalize()))
 }
 // Deck, cast plinths, rail buffers and base bolts.
 box(stand,ink,2.6,.12,0,19,.24,11);
 box(stand,web,2.6,.265,0,18.92,.05,10.94);
 for(let i=0;i<6;i++)for(let j=0;j<4;j++)
   box(stand,slate,-5.25+i*3.14,.31,(j-1.5)*2.71,3.11,.04,2.68);
 for(const s of sides){
   box(stand,gold,2.6,.34,5.15*s,18.45,.018,.067);
   box(stand,silver,2.6,.17,5.505*s,18.65,.048,.018);
   for(let i=0;i<11;i++)box(stand,white,-6.53,.344,(i-5)*.96,.17,.025,.36);
   for(const k of sides){
     const x=4.08*s,z=2.88*k;
     box(stand,web,x,.52,z,1.56,.38,1.5);
     box(stand,silver,x,.765,z,1.4,.11,1.34);
     for(const u of sides)for(const v of sides)
       add(stand,pin,shadow,x+u*.52,.88,z+v*.5,.089,.12,.089);
     box(stand,ink,s*2.66,.48,k*1.84,.82,.30,.74);
     const pad=(bottom-1.98-.63)/4;
     for(let i=0;i<4;i++)add(stand,round,i%2?shadow:gold,s*2.66,.63+pad*(i+.5),k*1.84,.23,pad,.23)
   }
 }
 // The front bay stays open. Side braces, rear cross ties and the guide
 // rail fixings all sit outside the swept box of the ballast carriage.
 for(const s of sides){
   const x=s*4.08;
   for(const k of sides){
     const z=2.88*k;
     box(frame,slate,x,13.45,z,.38,25.26,.43);
     for(const b of sides)box(frame,k===1?silver:web,x,13.45,z+b*.249,.54,25.26,.075);
     for(let j=0;j<=5;j++){
       const y=1.1+j*4.95;
       box(frame,shadow,x,y,z,.59,.43,.64);
       box(frame,teal,x,y+.04,z,.61,.22,.65);
       for(const a of sides)disc(frame,white,x+.19*a,y+.04,z+.35,.046,.064,pin)
     }
     box(frame,shadow,s*3.83,13.34,k*1.35,.25,25.36,.24);
     box(frame,white,s*3.67,13.34,k*1.35,.085,25.36,.22)
   }
   for(let j=0;j<6;j++){
     const y=1.1+j*4.95;
     box(frame,web,x,y,0,.26,.26,5.35);
     for(const k of sides)box(frame,slate,s*3.97,y,k*1.35,.35,.33,.38);
     if(j===5)break;
     const dz=j%2===0?2.67:-2.67;
     beam(frame,web,[x,y+.07,-dz],[x,y+4.89,dz],.23,.24)
   }
 }
 for(let j=0;j<6;j++){
   const y=1.1+j*4.95;
   box(frame,slate,0,y,-2.88,8.1,.3,.27);
   if(j<5)for(const s of sides)
     beam(frame,web,[s*3.96,y,-2.88],[0,y+4.89,-2.88],.22,.22)
 }
 // Fixed scale and illuminated lift indicator.
 box(frame,ink,-4.08,13.1,3.25,.72,20.84,.13);
 for(let i=0;i<=40;i++)
   box(frame,i%10?white:gold,-3.82-(i%10?.106:.23),bottom+i*.5,3.328,i%10?.212:.46,i%10?.055:.12,.022);
 const gauge=new T.Mesh(solid,lamp);gauge.name='Charge bar';
 gauge.position.set(-4.356,bottom,3.328);tower.add(gauge);
 // A glazed sand hopper framed with two end yokes and external rollers.
 const vessel=node(cage,'Sand hopper');
 for(const s of sides){
   box(vessel,gold,0,s*1.775,0,6.76,.35,4.64);
   box(vessel,shadow,0,s*1.965,0,6.65,.03,4.49);
   for(const k of sides){
     box(vessel,rust,s*3.22,0,k*2.105,.27,3.33,.31);
     box(vessel,ink,s*3.29,0,k*1.35,.14,3.3,.34);
     for(const i of sides){
       disc(vessel,shadow,s*3.475,i*1.38,k*1.35,.15,.24);
       disc(vessel,silver,s*3.475,i*1.38,k*1.35,.076,.27);
       box(vessel,slate,s*3.39,i*1.38,k*1.35+.16,.27,.22,.055);
       disc(vessel,gold,s*3.475,i*1.38,k*1.35+.197,.063,.038)
     }
   }
   for(let j=0;j<=6;j++){
     const x=(j-3)*1.07;
     box(vessel,shadow,x,0,2.196*s,.114,3.24,.16);
     box(vessel,white,x,0,2.29*s,.07,3.16,.049);
     for(const k of sides)disc(vessel,slate,x,1.76*k,s*2.329,.067,.032,pin)
   }
   for(let j=-1;j<=1;j++)box(vessel,slate,s*3.244,0,j*.945,.16,3.33,.12);
   for(const k of sides)for(let j=0;j<4;j++)
     box(vessel,ink,s*(2.11+j*.245),1.78*k,2.325,.114,.333,.02,-.46);
   box(vessel,silver,0,-.53,2.23*s,6.5,.099,.095)
 }
 for(const k of sides){
   box(vessel,shadow,k*2,2.057,0,.38,.17,4.55);
   box(vessel,gold,k*2,2.175,-k*1.15,.57,.17,.67);
   for(const s of sides){
     box(vessel,slate,k*2,2.35,-k*1.15+.145*s,.29,.32,.087);
     disc(vessel,slate,k*2,2.5,-k*1.15+.145*s,.145,.087)
   }
   disc(vessel,silver,k*2,2.48,-k*1.15,.092,.42);
   add(vessel,round,ink,k*2,2.60,-k*1.15,.1,.12,.1)
 }
 // Deterministic strata and a gently ridged surface. Assemble the sand in
 // one mesh so grain variation is legible even when the camera is close.
 {
   let seed=27;
   const random=()=>((seed=seed*16807%2147483647)/2147483647);
   const points=[],colours=[],tri=(a,b,c,color)=>{
     const tone=new T.Color(color).multiplyScalar(.82+random()*.31).toArray();
     points.push(...a,...b,...c);colours.push(...tone,...tone,...tone)
   };
   const nx=30,nz=22;
   const rows=Array.from({length:nz+1},(_,j)=>Array.from({length:nx+1},(_,i)=>{
     const x=(i/nx-.5)*6.21,z=(j/nz-.5)*4.18;
     return [x,1.23+.095*Math.cos(1.92*x+z)+.11*Math.sin(3*z)+random()*.12,z]
   }));
   for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
     const a=rows[j],b=rows[j+1];
     tri(a[i],b[i],a[i+1],sand);tri(b[i],b[i+1],a[i+1],sand)
   }
   for(const edge of [rows[0],rows[nz],rows.map(r=>r[0]),rows.map(r=>r[nx])]){
     let low=edge.map(([x,,z])=>[x,-1.6,z]);
     for(let j=0;j<10;j++){
       const high=j===9?edge:edge.map(([x,,z])=>[x,-1.32+.272*j+.074*Math.sin(x*2+z+j*.46)+random()*.032,z]);
       const tone=[0xd69a58,0xe0a961,0xe3b269,0xdba362,0xe7b766][j%5];
       for(let i=1;i<edge.length;i++){
         tri(low[i-1],high[i-1],high[i],tone);tri(high[i],low[i],low[i-1],tone)
       }
       low=high
     }
   }
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
   geo.setAttribute('color',new T.Float32BufferAttribute(colours,3));geo.computeVertexNormals();
   const fill=new T.Mesh(geo,new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.98,vertexColors:true}));
   fill.name='Recovered sand';fill.castShadow=fill.receiveShadow=true;vessel.add(fill);
   const pane=new T.Mesh(solid,new T.MeshStandardMaterial({color:glass,transparent:true,opacity:.1,depthWrite:false}));
   pane.scale.set(6.25,3.2,4.21);vessel.add(pane)
 }
 box(cage,shadow,0,.27,2.355,2.0,1.42,.085);
 for(const y of [-.21,.75])box(cage,white,-.39,y,2.408,.53,.124,.048);
 for(const x of [-.65,-.13,.53])box(cage,white,x,.27,2.408,.13,1.08,.048);
 box(cage,white,.41,.69,2.408,.37,.126,.048,.62);
 box(cage,lamp,0,-.32,2.409,1.56,.069,.045);
 // Open crown. Four saddle bearings leave the two parallel cable tracks
 // free right through the upper deck.
 const wheels=[],falls=[],markers=[];
 for(const s of sides){
   box(frame,slate,.64,26.12,s*2.88,10.82,.69,.54);
   box(frame,white,.64,26.48,s*2.88,10.82,.12,.64);
   box(frame,gold,.64,26.015,s*3.163,10.78,.148,.04);
   beam(frame,teal,[4.08,23.9,s*2.88],[5.75,25.84,s*2.88],.25,.26)
 }
 for(const x of [-1,3,5.17]){
   box(frame,slate,x,26.29,0,.47,.46,5.64)
 }
 for(const x of [-4.08,4.08]){
   for(const s of sides){
     const z=s*2.88;
     box(frame,slate,x,28.28,z,.25,3.52,.29);
     box(frame,white,x,30.06,z,.61,.17,.61);
     add(frame,round,lamp,x,30.27,z,.146,.25,.146);
     beam(frame,web,[x,27.93,z],[x+Math.sign(-x)*1.29,29.75,z],.17,.22)
   }
   box(frame,slate,x,29.9,0,.29,.28,6.18)
 }
 for(const s of sides){
   box(frame,web,0,29.9,s*2.88,8.42,.31,.3);
   box(frame,white,0,30.049,s*2.88,8.52,.043,.34);
   for(const x of [-3,0,3])box(frame,lamp,x,29.88,s*3.043,1.47,.106,.045)
 }
 function sheave(x,z,r,exit){
   const y=crown+1-r;
   const wheel=node(tower,exit?'Return sheave':'Lift sheave',x,y,z);
   wheels.push({wheel,r});
   for(const s of sides){
     const offset=z+s*.409;
     for(const u of sides)
       beam(frame,web,[x+u*.18,26.51,offset],[x,y,offset],.17,.19);
     disc(frame,slate,x,y,offset,.27,.23);
     disc(frame,silver,x,y,offset+.123,.126,.04);
     ring(wheel,exit?teal:gold,0,0,s*.14,r-.063,.073);
     disc(wheel,shadow,0,0,s*.071,.249,.095)
   }
   ring(wheel,shadow,0,0,0,r-.135,.068);
   for(let j=0;j<8;j++){
     const angle=j*tau/8;
     box(wheel,j?web:white,.56*r*Math.cos(angle),.56*r*Math.sin(angle),0,.74*r,.099,.179,angle)
   }
   disc(wheel,white,0,0,0,.138,.82)
 }
 for(const s of sides){
   const x=s*2,z=-s*1.15,to=x+1,exit=5.17;
   const r=drumX-radius-exit,h=crown+1;
   const lift=new T.Mesh(pin,metal.clone());lift.material.color.setHex(rope);
   lift.name='Lift rope';lift.position.set(x,0,z);tower.add(lift);
   const first=bottom+eye;
   falls.push(lift);
   sheave(to,z,1,false);
   // The second sheave has a smaller radius and a higher centreline.
   sheave(exit,z,r,true);
   ring(frame,rope,to,crown,z,1,.063,quarter,quarter);
   ring(frame,rope,exit,h-r,z,r,.063,quarter);
   beam(frame,rope,[to,h,z],[exit,h,z],.063,.063,pin);
   beam(frame,rope,[6,drumY,z],[6,h-r,z],.063,.063,pin);
   // Flow dashes travel with the cable, including both 90-degree arcs.
   const a=crown-first,b=a+quarter,c=b+exit-to,d=c+quarter*r,end=d+h-r-drumY;
   function path(m,q){
     let px=x,py=first+q,t=0;
     if(q>d){px=6;py=h-r-q+d;t=-Math.PI}
     else if(q>c){
       const u=(q-c)/r;px=exit+r*Math.sin(u);py=h-r+r*Math.cos(u);t=-quarter-u
     }else if(q>b){px=to+q-b;py=h;t=-quarter}
     else if(q>a){px=to-Math.cos(q-a);py=crown+Math.sin(q-a);t=a-q}
     m.position.set(px,py,z);m.rotation.set(0,0,t)
   }
   for(let q=.6;q<end;q+=3.7)markers.push({q,end,path})
 }
 // A common shaft turns both drums. A small axial translation keeps the
 // arriving cable at a fixed tangent as successive turns wind on.
 const wheel=node(drive,'Winding drums');
 disc(drive,shadow,0,0,0,.252,5.5);
 const coils=[],steps=52,da=tau/steps,reserve=1.25*tau;
 for(const s of sides){
   const z=s*1.15;
   disc(wheel,web,0,0,z-.1,radius-.066,.99,drum);
   for(const k of sides){
     const plane=z-.1+.51*k;
     disc(wheel,slate,0,0,plane,1.34,.083,drum);
     ring(wheel,gold,0,0,plane,1.313,.059);
     disc(wheel,teal,0,0,plane+.06,.67,.079);
     for(let j=0;j<8;j++){
       const a=j*tau/8;
       box(wheel,j?web:white,.92*Math.cos(a),.92*Math.sin(a),plane+.06,.47,.117,.039,a)
     }
   }
   const n=Math.ceil((reserve+travel/winding)/da);
   const line=new T.InstancedMesh(pin,new T.MeshStandardMaterial({color:rope,metalness:.28}),n);
   const point=a=>new T.Vector3(-radius*Math.cos(a),-radius*Math.sin(a),z+lead*a);
   for(let i=0;i<n;i++){
     const from=point(i*da),to=point((i+1)*da),v=to.clone().sub(from);
     p.position.lerpVectors(from,to,.5);p.scale.set(.063,v.length()+.009,.063);
     p.quaternion.setFromUnitVectors(up,v.normalize());p.updateMatrix();line.setMatrixAt(i,p.matrix)
   }
   line.computeBoundingSphere();line.name='Cable on drum';coils.push(line);drive.add(line)
 }
 box(stand,shadow,drumX,.51,.8,3.73,.36,7.77);
 box(stand,web,drumX,.74,.8,3.52,.101,7.58);
 for(const z of [-2.22,2.24]){
   for(const s of sides)beam(drive,web,[s*1.17,-1.51,z],[0,.03,z],.39,.23);
   disc(drive,white,0,0,z,.43,.29);
   disc(drive,shadow,0,0,z,.24,.34)
 }
 // Motor ribs, coupling, fan guard and switch cabinet.
 box(drive,teal,0,-1.23,3.49,1.94,.58,1.85);
 disc(drive,gold,0,0,2.57,.56,.32);
 disc(drive,teal,0,0,3.57,1.09,1.72,drum);
 for(let j=0;j<32;j++){
   const a=j*tau/32;
   box(drive,teal,1.126*Math.cos(a),1.126*Math.sin(a),3.57,.13,.06,1.29,a)
 }
 for(const z of [2.83,4.32])disc(drive,silver,0,0,z,1.19,.155,drum);
 disc(drive,shadow,0,0,4.455,.984,.087,drum);
 const fan=node(drive,'Motor rotor',0,0,4.551);
 for(let j=0;j<9;j++){
   const a=j*tau/9;
   box(fan,j?silver:gold,.565*Math.cos(a),.565*Math.sin(a),0,.59,.146,.078,a+.35)
 }
 disc(fan,slate,0,0,0,.33,.159);
 ring(drive,lamp,0,0,4.472,1.061,.052);
 for(const r of [.38,.64,.88])ring(drive,ink,0,0,4.66,r,.031);
 for(let i=0;i<6;i++)box(drive,ink,0,0,4.68,2.01,.036,.052,i*tau/12);
 box(stand,ink,10.5,.51,2.66,2.43,.36,2.93);
 box(stand,silver,10.5,2.19,2.66,2.27,3,2.77);
 box(stand,shadow,10.5,2.2,4.061,2.04,2.74,.082);
 box(stand,teal,10.5,3.76,2.66,2.39,.17,2.92);
 for(let i=0;i<6;i++)box(stand,web,10.5,1.16+i*.182,4.15,1.67,.083,.138);
 for(let i=0;i<4;i++)box(stand,lamp,9.88+i*.415,3.03,4.111,.27,.318,.031);
 box(stand,gold,10.5,2.47,4.121,1.62,.11,.061);
 for(const z of [3.34,3.69])beam(stand,ink,[8.23,2.3,z],[9.42,2.3,z],.143,.143,pin);
 for(const [parent,sets] of batches)for(const {geo,mat,items} of sets.values()){
   const batch=new T.InstancedMesh(geo,mat,items.length);
   items.forEach(([matrix,c],i)=>{batch.setMatrixAt(i,matrix);if(mat===metal)batch.setColorAt(i,new T.Color(c))});
   batch.castShadow=batch.receiveShadow=mat===metal;parent.add(batch)
 }
 const pulse=new T.InstancedMesh(pin,lamp,markers.length);pulse.name='Cable flow';
 pulse.frustumCulled=false;tower.add(pulse);
 function update({fraction=0,velocity=0,mode='hold'}={}){
   const lift=Math.min(1,Math.max(0,fraction))*travel;
   cage.position.y=bottom+lift;
   gauge.scale.set(.109,Math.max(.01,lift),.036);gauge.position.y=bottom+lift/2;
   for(const line of falls){
     const start=cage.position.y+eye;
     line.position.y=(crown+start)/2;line.scale.set(.063,crown-start,.063)
   }
   for(const {wheel,r} of wheels)wheel.rotation.z=-lift/r;
   wheel.rotation.z=fan.rotation.z=lift/winding;
   wheel.position.z=lead*wheel.rotation.z;
   for(const coil of coils)coil.count=Math.round((reserve+wheel.rotation.z)/da);
   lamp.color.setHex(mode==='charge'?0xffb333:mode==='discharge'?0x48ffc4:0x90cbdf);
   pulse.count=0;
   if(velocity&&mode!=='hold'){
     p.scale.set(.093,.43,.093);
     for(const m of markers){
       if(m.q+lift>m.end-.23)continue;
       m.path(p,m.q+lift);p.updateMatrix();pulse.setMatrixAt(pulse.count++,p.matrix)
     }
     pulse.instanceMatrix.needsUpdate=true
   }
 }
 update();return {group,update}
}
