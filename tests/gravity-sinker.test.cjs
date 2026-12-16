const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {gravitySinker}=require('../public/gravity-sinker.js');
const near=(v,t)=>assert.ok(Math.abs(v-t)<4e-6,v+' vs '+t);

test('Cutting tips stay at the uncut face, with lining following the shield shoulder',()=>{
 const {group,update}=gravitySinker(T);
 const shield=group.getObjectByName('Descending shield'),head=group.getObjectByName('Cutterhead');
 const core=group.getObjectByName('Uncut core'),lining=group.getObjectByName('Shaft lining');
 for(let t=0;t<=400;t++){
   update({fraction:t/400,mode:'sink'});
   const depth=t*.05,face=26-depth;
   near(shield.position.y,face);near(head.rotation.y,depth*Math.PI*4.5);
   let top=3;
   for(const p of core.children)if(p.visible){
     near(p.position.y,top);
     top+=p.scale.z
   }
   near(top,face);
   let bottom=26;
   for(const band of lining.children)if(band.visible){
     const seam=bottom-band.position.y-band.scale.z;
     assert.ok(seam>=0&&seam<=.012001);
     bottom=band.position.y
   }
   near(bottom,Math.min(26,face+2.13))
 }
 update({fraction:-1});near(shield.position.y,26);
 update({fraction:1.5});near(shield.position.y,6)
});

test('The cutter fits the 1.8 m cut and the eyes fit the 1.5 m clear lining',()=>{
 const {group,update}=gravitySinker(T);
 update({fraction:.5});
 const machine=group.getObjectByName('Descending shield');
 const v=new T.Vector3(),m=new T.Matrix4();
 let lowest=Infinity,outer=0;
 // Rotation about the shaft centre preserves the radial clearance of every vertex.
 machine.traverse(mesh=>{
   if(!mesh.isInstancedMesh)return;
   const vertices=mesh.geometry.attributes.position;
   for(let i=0;i<mesh.count;i++){
     mesh.getMatrixAt(i,m);
     for(let k=0;k<vertices.count;k++){
       v.fromBufferAttribute(vertices,k).applyMatrix4(m);
       const radius=Math.hypot(v.x,v.z);
       assert.ok(radius<(v.y>2.13001?.75:.9),'radius '+radius+' at '+v.y);
       outer=Math.max(outer,radius);lowest=Math.min(lowest,v.y)
     }
   }
 });
 near(lowest,0);assert.ok(outer>.89)
});

test('Suspension and riser meet their moving and fixed ends through the stroke',()=>{
 const {group,update}=gravitySinker(T);
 const lines=group.getObjectByName('Suspension lines'),riser=group.getObjectByName('Return riser');
 const m=new T.Matrix4();
 for(let n=0;n<=100;n++){
   update({fraction:n/100});
   const y=26-n*.2;
   for(let i=0;i<2;i++){
     lines.getMatrixAt(i,m);
     const x=m.elements[12],mid=m.elements[13],z=m.elements[14],length=m.elements[5];
     const spool=group.getObjectByName('Winch '+(i?'R':'L'));
     near(x,spool.position.x);near(z-spool.position.z,.32);
     near(mid-length/2,y+2.54);near(mid+length/2,spool.position.y);
     near(spool.rotation.x*.32,26-y)
   }
   near(riser.position.y-riser.scale.y/2,y+2.4735);
   near(riser.position.y+riser.scale.y/2,31.56)
 }
 group.updateMatrixWorld(true);
 const restored=new T.ObjectLoader().parse(group.toJSON());
 near(restored.getObjectByName('Descending shield').position.y,6);
 assert.equal(restored.getObjectByName('Suspension lines').count,2)
});
