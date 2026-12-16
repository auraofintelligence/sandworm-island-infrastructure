const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {gravityShaft}=require('../public/gravity-shaft.js');
const near=(a,b)=>assert.ok(Math.abs(a-b)<4e-6,a+' vs '+b);
const by=(g,name)=>g.getObjectByName(name);

test('The six sand weights clear every liner, guide rail and the upper and lower seats',()=>{
 const {group,update}=gravityShaft(T);
 const p=new T.Vector3(),m=new T.Matrix4();
 for(let i=0;i<6;i++){
   const weight=by(group,'Sand weight '+(i+1));
   near(weight.position.x,(i-2.5)*5.2);
   near(weight.position.z,0);
   // Check the actual vertices, not the corners of an enclosing cuboid.
   // All motion is axial, so this cross-section bounds the full sweep.
   weight.traverse(mesh=>{
     if(!mesh.isInstancedMesh)return;
     const points=mesh.geometry.attributes.position;
     for(let n=0;n<mesh.count;n++){
       mesh.getMatrixAt(n,m);
       for(let k=0;k<points.count;k++){
         p.fromBufferAttribute(points,k).applyMatrix4(m);
         assert.ok(Math.hypot(p.x,p.z)<2.18,'liner');
         assert.ok(Math.abs(p.x)<1.9865,'guide rail');
         assert.ok(p.y>=-1e-6&&p.y+20<26,'end clearance')
       }
     }
   })
 }
 for(const fraction of [-1,1.2]){
   update({lanes:Array(6).fill({fraction})});
   for(let i=0;i<6;i++){
     const y=fraction<0?0:20,b=new T.Box3().setFromObject(by(group,'Sand weight '+(i+1)));
     near(b.min.y,y);near(b.max.y,y+4.58)
   }
 }
});

test('Four variable falls run from every lift eye to the outside tangent of the corresponding drum',()=>{
 const {group,update}=gravityShaft(T);
 const lines=by(group,'Hoist ropes'),m=new T.Matrix4();
 assert.equal(lines.count,24);
 for(let t=0;t<=100;t++){
   const lanes=Array.from({length:6},(_,i)=>({fraction:(1-Math.cos(Math.PI*t/50+i))/2}));
   update({lanes,mode:t<50?'charge':'discharge'});
   lanes.forEach(({fraction},i)=>{
     const weight=by(group,'Sand weight '+(i+1));
     near(weight.position.y,20*fraction);
     const ends=new Set();
     for(let k=0;k<4;k++){
       lines.getMatrixAt(4*i+k,m);
       const [x,y,z]=m.elements.slice(12,15),length=m.elements[5];
       const drum=by(group,'Drum '+(i+1)+(z<0?' rear':' front'));
       near(Math.abs(z-drum.position.z),.43);
       near(drum.rotation.x,-Math.sign(z)*weight.position.y/.43);
       near(Math.abs(x-weight.position.x),1.055);
       near(y+length/2,drum.position.y);
       near(y-length/2,weight.position.y+4.58);
       ends.add(x+','+z)
     }
     assert.equal(ends.size,4)
   })
 }
});

test('An archived shaft bank restores all positions, coloured strata and service gallery',()=>{
 const {group,update}=gravityShaft(T);
 update({lanes:Array.from({length:6},(_,i)=>({fraction:i/5}))});
 group.updateMatrixWorld(true);
 const restored=new T.ObjectLoader().parse(group.toJSON());
 near(by(restored,'Sand weight 4').position.y,12);
 assert.ok(by(restored,'Cut earth').geometry.attributes.color.count>100);
 assert.ok(new T.Box3().setFromObject(by(restored,'Service tunnel')).max.y<0);
 assert.equal(by(restored,'Hoist ropes').count,24)
});
