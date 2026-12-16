const test=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {buildHead}=require('../public/cutterhead-model.js');

// Probe through the geometry from the camera side. A dark surface drawn
// across a slot would block the ray just like the surrounding metal.
function opening(head,r,degrees){
 const a=degrees*Math.PI/180;
 const from=new T.Vector3(r*Math.cos(a),r*Math.sin(a),1);
 const ray=new T.Raycaster(from,new T.Vector3(0,0,-1));
 return ray.intersectObject(head,true).length===0
}
test('Nine faces share a centred unit-radius envelope with eight base opening layouts',()=>{
 const matrix=new T.Matrix4(),v=new T.Vector3(),signatures=new Set();
 for(const pattern of ['cross','rollerCross','spokes','slots','disc','hybrid','clusters','compact','radial']){
   const head=buildHead(T,pattern);
   assert.ok(head.isGroup&&head.position.length()===0);
   head.updateMatrixWorld();
   let radius=0,back=Infinity,front=-Infinity;
   head.traverse(o=>{
     if(!o.isMesh)return;
     const {position,normal}=o.geometry.attributes;
     assert.ok(normal.array.every(Number.isFinite),pattern);
     for(let j=0;j<(o.isInstancedMesh?o.count:1);j++){
       if(o.isInstancedMesh)o.getMatrixAt(j,matrix);else matrix.identity();
       matrix.premultiply(o.matrixWorld);
       for(let i=0;i<position.count;i++){
         v.fromBufferAttribute(position,i).applyMatrix4(matrix);
         radius=Math.max(radius,v.x*v.x+v.y*v.y);
         back=Math.min(back,v.z);front=Math.max(front,v.z)
       }
     }
   });
   assert.ok(Math.abs(Math.sqrt(radius)-1)<1e-6,pattern);
   assert.ok(back<-.10&&front>.10,pattern);
   const holes=[[.6,0],[.6,11],[.6,22.5],[.45,8],[.75,45],[.8,15],[.78,0]].map(p=>opening(head,...p));
   assert.ok(holes.some(Boolean),pattern);
   if(pattern!=='rollerCross')signatures.add(holes.join(','));
   if(pattern==='cross'||pattern==='rollerCross')for(let a=0;a<360;a+=90){
     assert.ok(!opening(head,.6,a)&&!opening(head,.6,a+45));
     assert.ok(opening(head,.6,a+22.5)&&opening(head,.6,a-22.5))
   }
   if(pattern==='clusters')for(let a=15;a<360;a+=60){
     assert.ok(opening(head,.8,a),'Outer clearance at '+a+' degrees');
     assert.ok(!opening(head,.8,a+30),'A plate supports each roller pair');
     assert.ok(!opening(head,.5,a),'Continuous centre plate')
   }
   if(pattern==='compact')for(let a=0;a<360;a+=90){
     assert.ok(opening(head,.78,a),'Radial clearance at '+a+' degrees');
     assert.ok(!opening(head,.78,a+22.5),'Outer roller socket');
     assert.ok(!opening(head,.78,a-22.5),'Outer roller socket')
   }
   if(pattern==='radial')for(let i=0;i<14;i++){
     const a=i*360/14;
     assert.ok(!opening(head,.33,a),'Solid hub');
     assert.ok(opening(head,.48,a)&&opening(head,.79,a),'Open tapered window');
     assert.ok(!opening(head,.89,a),'Continuous outer band');
     assert.ok(!opening(head,.64,a+180/14),'Tool support between adjacent windows')
   }
 }
 assert.equal(signatures.size,8);
 assert.throws(()=>buildHead(T,'unknown'),RangeError)
});

test('The quarter-turn arms carry four rolling edges each, with recessed axles and visible pockets',()=>{
 const head=buildHead(T,'rollerCross');
 head.updateMatrixWorld();
 const ray=new T.Raycaster();
 for(const angle of [0,Math.PI/2,Math.PI,3*Math.PI/2]){
   const c=Math.cos(angle),s=Math.sin(angle);
   function height(r,y=0){
     ray.set(new T.Vector3(r*c-y*s,r*s+y*c,1),new T.Vector3(0,0,-1));
     return ray.intersectObject(head,true)[0].point.z
   }
   for(const r of [.373,.53,.687,.844]){
     const face=height(r+.078),axle=height(r+.047);
     assert.ok(height(r)>face+.05,'Cutting rim above beam');
     assert.ok(axle<face&&axle>0,'Inset axle');
     assert.ok(height(r+.047,.048)<0,'Pocket behind the wheel')
   }
 }
});
