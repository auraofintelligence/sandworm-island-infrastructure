import {gravityBank} from './gravity-bank.js';

// Reuse the complete moving assemblies. Each runway has its own radial
// coordinate system, with the same 9 m traverse and 20 m storage lift.
const arms=6,turn=Math.PI/3,centre=11.5,sides=[-1,1];
export function gravityTower(T){
 const bank=gravityBank(T),{group}=bank;
 group.name='Radial gravity tower';
 const named=name=>group.getObjectByName(name);
 for(const name of ['Storage tower','Raised storage','Overhead runway'])group.remove(named(name));
 const ropes=named('Suspension lines'),matrix=new T.Matrix4();
 const lanes=Array.from({length:arms},(_,i)=>{
   const a=i*turn,car=named('Hoist '+(i+1)),hook=named('Spreader '+(i+1));
   const blocks=Array.from({length:4},(_,j)=>named('Block '+String(i*4+j+1).padStart(2,'0')));
   const bodies=[car,hook,...blocks];
   for(const mesh of bodies)mesh.rotation.y=a;
   // Map the original cable endpoints in the parallel rack into this arm.
   const frame=new T.Matrix4().makeRotationY(a).multiply(new T.Matrix4().makeTranslation(-car.position.x,0,centre));
   return {bodies,frame,sin:Math.sin(a),cos:Math.cos(a)}
 });
 const dark=0x162939,steel=0x436575,grey=0x88a6b1,white=0xcbdcdc,
   yellow=0xffb21d,ochre=0xc66c10,teal=0x008882;
 const paint=new T.MeshStandardMaterial({roughness:.49,metalness:.29});
 const lamp=new T.MeshBasicMaterial({color:0x90cbdf});
 const box=new T.BoxGeometry(),tube=new T.CylinderGeometry(1,1,1,12),
   slab=new T.CylinderGeometry(1,1,1,96);
 const batches=new Map(),pose=new T.Object3D(),up=new T.Vector3(0,1,0);
 const radial=new T.Matrix4();
 function place(section,geometry,color,x,y,z,w,h,d,q){
   const mat=color===lamp?lamp:paint,key=[section,geometry.id,mat.id].join('/');
   if(!batches.has(key))batches.set(key,{section,geometry,mat,items:[]});
   pose.position.set(x,y,z);pose.scale.set(w,h,d);
   if(q)pose.quaternion.copy(q);else pose.quaternion.identity();
   pose.updateMatrix();
   batches.get(key).items.push([pose.matrix.clone().premultiply(radial),color])
 }
 const bar=(section,...args)=>place(section,box,...args);
 const disc=(section,col,y,h,r)=>place(section,slab,col,0,y,0,r,h,r);
 function beam(section,col,a,b,width,round=false){
   const p=new T.Vector3(...a),v=new T.Vector3(...b).sub(p);
   p.addScaledVector(v,.5);
   place(section,round?tube:box,col,p.x,p.y,p.z,width,v.length(),width,
     new T.Quaternion().setFromUnitVectors(up,v.normalize()))
 }
 const base='Landing pad',deck='Circular deck',mast='Tower mast',boom='Radial booms';
 // Both landing surfaces finish exactly at the solver's storage datums.
 disc(base,dark,-.32,.36,19.5);
 disc(base,steel,-.08,.12,19.42);
 disc(base,yellow,-.016,.008,19.22);
 disc(base,dark,-.008,.008,19.1);
 disc(deck,dark,19.42,.48,9.33);
 disc(deck,yellow,19.69,.14,9.39);
 disc(deck,steel,19.867,.236,9.36);
 disc(deck,teal,17.34,.32,8.75);
 disc(mast,dark,.52,1.04,3.45);
 disc(mast,teal,1.04,.28,3.11);
 disc(mast,steel,31.7,.65,3.84);
 disc(mast,ochre,32.15,.29,3.75);
 disc(mast,dark,33.35,2.16,3.55);
 disc(mast,yellow,34.59,.4,3.82);
 disc(mast,steel,34.88,.22,3.13);
 disc(mast,teal,42.3,.47,2.53);
 disc(mast,yellow,42.68,.3,1.88);
 disc(mast,dark,43.1,.54,1.13);
 disc(mast,lamp,43.685,.63,.37);
 // Braced circular drum below the raised deck. Alternating diagonals
 // connect twelve columns, with a separate radial tie under each bay.
 for(let i=0;i<12;i++){
   radial.makeRotationY(i*Math.PI/6);
   bar(deck,grey,0,.41,8.33,1.13,.82,1.22);
   bar(deck,steel,0,9.06,8.33,.41,16.68,.46);
   for(const h of [1.04,6.43,11.82,17.21]){
     bar(deck,dark,0,h,8.33,.59,.53,.59);
     const end=[4.165,h,8.33*Math.cos(Math.PI/6)];
     beam(deck,h===17.21?teal:steel,[0,h,8.33],end,.26);
     if(h<17)beam(deck,grey,[0,h+5.39,8.33],end,.178);
   }
   bar(deck,steel,0,18.78,5.67,.45,.85,6.35);
   beam(deck,steel,[0,15.31,8.33],[0,18.66,5.01],.37);
   for(let j=0;j<4;j++){
     const v=j*Math.PI/24,w=(j+1)*Math.PI/24;
     beam(deck,grey,[8.61*Math.sin(v),j%2?19.24:17.4,8.61*Math.cos(v)],
       [8.61*Math.sin(w),j%2?17.4:19.24,8.61*Math.cos(w)],.2)
   }
 }
 const levels=[1.18,6.78,12.38,17.98,22.5,27.17,31.71,34.85,38.53,42.3];
 for(let i=0;i<arms;i++){
   radial.makeRotationY(i*turn);
   // Hexagonal crane mast. The angled stays land on the outer crosshead,
   // outside the swept envelopes of the trolley caps.
   const r=2.27;
   bar(mast,grey,0,21.68,r,.39,41.14,.39);
   levels.forEach((y,k)=>{
     const point=[r*Math.sin(turn),y,r/2];
     bar(mast,k%2?teal:yellow,0,y,r,.47,.43,.47);
     beam(mast,steel,[0,y,r],point,.29);
     if(k&&k!==7)beam(mast,grey,[0,levels[k-1],r],point,.18)
   });
   bar(base,steel,0,-.002,16,3.81,.004,3.93);
   bar(deck,grey,0,19.9925,7,3.55,.015,3.55);
   for(const s of sides){
     bar(base,white,1.75*s,.008,16,.085,.016,3.78);
     bar(base,yellow,1.5*s,.009,17.83,.58,.018,.114);
     bar(deck,yellow,1.71*s,20.009,7,.08,.018,3.56);
     bar(deck,lamp,.49*s,19.46,9.34,.8,.12,.08);
     const x=s*1.51;
     // Track head at 34.924 m, tangent to the existing rail wheels.
     bar(boom,white,x,34.86,10.8,.152,.128,15.42);
     bar(boom,yellow,x,34.753,10.8,.342,.086,15.42);
     bar(boom,ochre,x,34.55,10.8,.265,.338,15.42);
     bar(boom,yellow,x,31.74,10.8,.31,.33,15.42);
     for(let k=0;k<12;k++){
       const a=3.39+1.24*k;
       beam(boom,yellow,[x,k%2?34.49:31.74,a],[x,k%2?31.74:34.49,a+1.24],.165);
       if(k%2===0)bar(boom,steel,x,33.15,a,.17,2.8,.18)
     }
     for(const z of [4.81,18.13]){
       bar(boom,dark,x,33.28,z,.33,3.46,.3);
       bar(boom,yellow,x,35.03,z,.43,.48,.29);
       bar(boom,lamp,x,35.33,z,.19,.14,.19)
     }
     beam(boom,white,[s*.85,42.47,1.71],[s*2.46,34.64,18.27],.065,true);
     beam(boom,grey,[s*.65,42.17,1.79],[s*2.37,34.64,12.44],.052,true);
     bar(boom,steel,s*1.98,34.58,12.44,1.03,.22,.27);
     bar(boom,steel,s*2,34.58,18.27,1.12,.25,.33)
   }
   for(const z of [4.81,18.27]){
     bar(boom,ochre,0,31.74,z,3.32,.37,.35);
     bar(boom,yellow,0,34.54,z,3.32,.33,.35);
     for(const s of sides)beam(boom,steel,[s*1.51,31.74,z],[0,34.54,z],.19)
   }
   bar(boom,dark,0,31.76,18.47,1.77,.46,.11);
   bar(boom,lamp,0,31.76,18.54,1.46,.115,.035)
 }
 for(const {section,geometry,mat,items} of batches.values()){
   let node=named(section);
   if(!node){node=new T.Group();node.name=section;group.add(node)}
   const mesh=new T.InstancedMesh(geometry,mat,items.length);
   items.forEach(([m,c],j)=>{mesh.setMatrixAt(j,m);if(mat===paint)mesh.setColorAt(j,new T.Color(c))});
   mesh.castShadow=mesh.receiveShadow=mat===paint;node.add(mesh)
 }
 function update(state={}){
   bank.update(state);
   lamp.color.setHex(state.mode==='charge'?0xffb333:state.mode==='discharge'?0x48ffc4:0x90cbdf);
   lanes.forEach(({bodies,frame,sin,cos},i)=>{
     for(const body of bodies){
       const r=centre+body.position.z;
       body.position.set(sin*r,body.position.y,cos*r)
     }
     for(let j=4*i;j<4*i+4;j++){
       ropes.getMatrixAt(j,matrix);
       ropes.setMatrixAt(j,matrix.premultiply(frame))
     }
   });
   ropes.boundingBox=ropes.boundingSphere=null
 }
 update();return {group,update}
}
