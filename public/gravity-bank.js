// Six parallel runways. All dimensions here belong to the 20 m illustration.
// The solver supplies each block bottom and each spreader underside.
const sides=[-1,1],pitch=3.8,axle=33.68,radius=.34;
const home=Array.from({length:6},()=>({
 blocks:[0,2,4,6].map(y=>({y,z:4.5})),hook:{y:8,z:4.5},attached:false
}));
const digits=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg'];

export function gravityBank(T){
 const part=(parent,name,x=0,y=0,z=0)=>{
   const child=new T.Group();child.name=name;
   child.position.set(x,y,z);parent?.add(child);return child
 };
 const group=part(null,'Gravity battery bank'),tower=part(group,'Storage tower');
 const deck=part(group,'Raised storage'),ways=part(group,'Overhead runway');
 const black=0x10202e,dark=0x21384c,slate=0x476472,grey=0x829da5,white=0xd0ded9,
   gold=0xffad20,rust=0xd9760b,teal=0x088781,ivory=0xfff6da,sand=0xe4ae64;
 const cube=new T.BoxGeometry(),cyl=new T.CylinderGeometry(1,1,1,24);
 const metal=new T.MeshStandardMaterial({roughness:.51,metalness:.24});
 const led=new T.MeshBasicMaterial({color:0x8de3da});
 const batches=new Map(),pose=new T.Object3D(),vertical=new T.Vector3(0,1,0);
 const axial=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),Math.PI/2);
 // Batch the details of every rigid part in local coordinates so that
 // storing a frame preserves the individually numbered, movable objects.
 function add(g,geo,col,x,y,z,w,h,d,q){
   const mat=col===led?led:metal,key=geo.id+':'+mat.id;
   if(!batches.has(g))batches.set(g,new Map());
   const sets=batches.get(g);
   if(!sets.has(key))sets.set(key,{geo,mat,items:[]});
   pose.position.set(x,y,z);pose.scale.set(w,h,d);
   if(q?.isQuaternion)pose.quaternion.copy(q);else pose.rotation.set(0,0,q||0);
   pose.updateMatrix();sets.get(key).items.push([pose.matrix.clone(),col])
 }
 const box=(g,...args)=>add(g,cube,...args);
 const disc=(g,c,x,y,z,r,w)=>add(g,cyl,c,x,y,z,r,w,r,axial);
 function beam(g,c,a,b,w,d=w){
   const p=new T.Vector3(...a),v=new T.Vector3(...b).sub(p),l=v.length();
   p.addScaledVector(v,.5);
   add(g,cube,c,p.x,p.y,p.z,w,l,d,new T.Quaternion().setFromUnitVectors(vertical,v.normalize()))
 }
 function number(g,n,y,z,k){
   for(const [i,key] of String(n).padStart(2,'0').split('').entries()){
     const x=(i-.5)*.62*k;
     for(const letter of digits[+key]){
       const [dx,dy,w,h]={
         a:[0,.42,.44,.089],b:[.205,.21,.086,.34],c:[.205,-.21,.086,.34],
         d:[0,-.42,.44,.089],e:[-.205,-.21,.086,.34],f:[-.205,.21,.086,.34],g:[0,0,.44,.086]
       }[letter];
       box(g,ivory,x+k*dx,y+k*dy,z,k*w,k*h,.014)
     }
   }
 }
 // Bolted vertical bents flank the outside of the six swept bays.
 box(tower,black,0,-.30,0,28.2,.4,16.4);
 box(tower,slate,0,-.05,0,28.1,.1,16.3);
 for(const s of sides){
   box(tower,gold,0,.02,7.94*s,27.76,.036,.096);
   const x=s*12.62;
   for(const k of sides){
     const z=k*7.09;
     box(tower,grey,x,.32,z,1.97,.64,1.62);
     box(tower,black,x,.725,z,1.71,.17,1.44);
     box(tower,dark,x,17.43,z,.57,33.26,.61);
     for(const u of sides)box(tower,grey,x+u*.298,17.43,z,.084,33.26,.84);
     for(let j=0;j<=5;j++){
       const y=1.22+j*6.51;
       box(tower,black,x,y,z,.83,.64,.92);
       box(tower,j===3?gold:teal,x,y+.064,z,.86,.31,.94);
       for(const side of sides)box(tower,white,x+side*.27,y+.06,z+k*.486,.084,.084,.038)
     }
     box(tower,led,x,34.96,z,.38,.21,.39)
   }
   for(let j=0;j<=5;j++){
     const y=1.22+j*6.51;
     box(tower,slate,x,y,0,.32,.37,14.15);
     if(j===5)break;
     for(const k of sides)
       beam(tower,grey,[x,y+.05,k*6.9],[x,y+6.4,0],.25,.25)
   }
   box(tower,slate,x,17.44,0,.34,32.87,.34);
   for(const z of [-7.09,7.09]){
     beam(tower,slate,[x,29.64,z],[8.81*s,32.99,z],.38,.34)
   }
   // Truss headers carry the trolley rails above both stack faces.
   const z=s*7.09;
   box(ways,slate,0,33.12,z,25.28,.32,.47);
   box(ways,white,0,34.56,z,25.95,.37,.64);
   for(let j=0;j<24;j++){
     const a=(j-12)*1.04,b=j%2?34.44:33.23;
     beam(ways,grey,[a,b,z],[a+1.04,67.67-b,z],.149,.2)
   }
 }
 // Rear-only columns, a deep transverse truss and six bearing pads.
 box(deck,slate,0,19.75,-4.5,23.8,.47,4.5);
 for(const z of [-6.39,-2.61]){
   box(deck,dark,0,19.32,z,24.96,.42,.41);
   box(deck,teal,0,17.86,z,24.96,.28,.38);
   for(let j=0;j<12;j++){
     const x=(j-6)*1.9;
     beam(deck,grey,[x,17.96,z],[x+.95,19.25,z],.167,.21);
     beam(deck,grey,[x+.95,19.25,z],[x+1.9,17.96,z],.167,.21)
   }
   for(let j=0;j<4;j++){
     const x=(j-1.5)*7.6;
     box(deck,slate,x,9.07,z,.57,18.14,.51);
     box(deck,grey,x,.42,z,1.43,.84,1.43);
     if(j===3)continue;
     for(let i=0;i<2;i++){
       const h=i*8.65+1;
       box(deck,dark,x+3.8,h,z,7.62,.28,.27);
       beam(deck,slate,[x,h,z],[x+7.6,h+8.46,z],.245,.246);
       beam(deck,slate,[x,h+8.46,z-.26],[x+7.6,h,z-.26],.245,.246)
     }
   }
 }
 box(deck,gold,0,19.79,-2.245,23.78,.163,.045);
 for(let i=0;i<6;i++){
   const x=(i-2.5)*pitch;
   box(deck,grey,x,19.9925,-4.5,3.48,.015,3.49);
   for(const s of sides){
     box(tower,white,x+s*1.702,.019,4.5,.069,.038,3.59);
     box(tower,gold,x+s*1.465,.025,6.32,.52,.045,.084);
     box(deck,white,x+s*1.6,19.78,-2.21,.23,.177,.06);
     const u=x+s*1.51;
     box(ways,dark,u,34.36,0,.236,.81,13.54);
     box(ways,grey,u,34.753,0,.342,.086,14.02);
     box(ways,white,u,34.86,0,.152,.128,13.86);
     for(const k of sides)box(ways,gold,u,35,k*6.34,.37,.48,.19)
   }
 }
 function block(id,x){
   const g=part(group,'Block '+String(id).padStart(2,'0'),x);
   // Recovered sand inside the cassette. The 2 m pitch includes the
   // interlocking corner feet and flat seats for the lifting frame.
   box(g,sand,0,1.07,0,2.94,1.38,2.94);
   box(g,black,0,.27,0,3.07,.26,3.07);
   box(g,slate,0,1.839,0,3.08,.162,3.08);
   for(const s of sides){
     box(g,grey,0,.45,s*1.499,3.04,.101,.079);
     box(g,teal,0,1.661,s*1.497,3.05,.132,.068);
     box(g,slate,s*1.49,1.06,0,.093,.152,3.05);
     for(const k of sides){
       const X=s*1.35,Z=k*1.35;
       box(g,grey,X,.08,Z,.4,.16,.4);
       box(g,dark,s*1.421,1.06,k*1.421,.238,1.4,.238);
       box(g,gold,X,1.96,Z,.4,.08,.4);
       box(g,slate,s*.74,1.06,k*1.48,.122,1.37,.096);
       box(g,grey,s*1.504,1.06,k*.66,.079,1.35,.112);
       box(g,gold,s*1.419,1.435,k*1.54,.236,.154,.019)
     }
   }
   box(g,black,0,1.026,1.49,1.21,1.024,.091);
   number(g,id,1.03,1.542,.877);
   return g
 }
 const lines=new T.InstancedMesh(cyl,new T.MeshStandardMaterial({color:0xc6d7e0,metalness:.34}),24);
 lines.name='Suspension lines';lines.frustumCulled=false;group.add(lines);
 const lanes=home.map((_,i)=>{
   const x=(i-2.5)*pitch,car=part(group,'Hoist '+(i+1),x,axle);
   const hook=part(group,'Spreader '+(i+1),x);
   const blocks=Array.from({length:4},(_,k)=>block(i*4+k+1,x));
   const spools=[],wheels=[],locks=[];
   box(car,gold,0,1.88,0,3.52,.54,2.87);
   box(car,dark,0,2.188,0,2.8,.188,2.43);
   box(car,teal,0,2.41,0,1.82,.271,2.09);
   box(car,black,0,1.84,1.456,1.12,.522,.066);
   number(car,i+1,1.85,1.5,.484);
   for(const s of sides){
     for(const k of sides){
       const wheel=part(car,'Rail wheel',s*1.51,1.426,k*.979);
       wheels.push(wheel);
       disc(wheel,black,0,0,0,.182,.211);
       disc(wheel,white,s*.117,0,0,.12,.045);
       box(car,slate,s*1.33,1.51,k*.979,.114,.34,.28);
       box(car,led,s*1.4,1.82,k*1.447,.35,.135,.044);
       // The landing pads clear the tops of all previously stowed blocks.
       box(hook,black,s*1.35,.063,k*1.35,.363,.126,.363);
       box(hook,teal,s*1.35,.21,k*1.35,.373,.175,.357);
       box(hook,grey,s*1.062,.46,k*1.04,.184,.193,.184);
       const latch=part(hook,'Lifting lock',s*1.35,.43,k*1.35);
       box(latch,led,0,0,0,.268,.063,.079);locks.push(latch)
     }
     box(car,slate,s*.75,.903,0,.204,1.354,1.829);
     box(hook,gold,0,.245,s*1.04,2.94,.312,.439);
     box(hook,gold,s*1.25,.245,0,.356,.31,2.89);
     box(hook,black,0,.246,s*1.268,1.11,.213,.034);
     box(hook,led,0,.246,s*1.29,.8,.082,.021);
     // Each axle pays out two lines. The forward and rear drums rotate
     // in opposite directions to put all four lines on outer tangents.
     const spool=part(car,'Cable drum',0,0,s*.70);spools.push(spool);
     disc(car,slate,0,0,s*.7,.395,1.003);
     for(const k of sides){
       disc(car,teal,k*.57,0,s*.7,.337,.189);
       disc(car,grey,k*.761,0,s*.7,.171,.226);
       disc(spool,slate,k*1.062,0,0,radius-.043,.392);
       for(const a of sides)disc(spool,gold,k*1.062+a*.216,0,0,.398,.047);
       for(let j=-2;j<=2;j++)disc(spool,grey,k*1.062+j*.072,0,0,radius-.013,.045);
       box(spool,white,k*1.062,.338,0,.362,.021,.074)
     }
   }
   return {x,car,blocks,hook,spools,wheels,locks}
 });
 for(const [g,sets] of batches)for(const {geo,mat,items} of sets.values()){
   const batch=new T.InstancedMesh(geo,mat,items.length);
   items.forEach(([m,c],i)=>{batch.setMatrixAt(i,m);if(mat===metal)batch.setColorAt(i,new T.Color(c))});
   batch.castShadow=batch.receiveShadow=mat===metal;g.add(batch)
 }
 function update({lanes:state=home,mode='hold'}={}){
   led.color.setHex(mode==='charge'?0xffb333:mode==='discharge'?0x48ffc4:0x90cbdf);
   pose.rotation.set(0,0,0);
   let index=0;
   lanes.forEach(({x,car,blocks,hook,spools,wheels,locks},i)=>{
     const lane=state[i],{y,z}=lane.hook;
     blocks.forEach((b,j)=>b.position.set(x,lane.blocks[j].y,lane.blocks[j].z));
     car.position.z=z;hook.position.set(x,y,z);
     for(const latch of locks)latch.rotation.y=lane.attached?Math.PI/2:0;
     for(const wheel of wheels)wheel.rotation.x=(4.5-z)/.182;
     for(const spool of spools)spool.rotation.x=-Math.sign(spool.position.z)*y/radius;
     const start=y+.51;
     pose.scale.set(.044,axle-start,.044);
     for(const s of sides)for(const k of sides){
       pose.position.set(x+s*1.062,(start+axle)/2,z+k*1.04);
       pose.updateMatrix();lines.setMatrixAt(index++,pose.matrix)
     }
   });
   lines.instanceMatrix.needsUpdate=true
 }
 update();return {group,update}
}
