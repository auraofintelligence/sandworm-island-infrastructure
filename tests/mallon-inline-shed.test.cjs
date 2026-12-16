const test=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {createLaunch,launchCut}=require('../public/mallon-launch.js');

const box=o=>new T.Box3().setFromObject(o);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,a+' versus '+b);

test('Rolling shelter opens back from the dive end, with rigid frames and folding panels',()=>{
 const {group,setShed,update}=createLaunch(T);
 const get=name=>group.getObjectByName(name);
 const frames=get('Rolling trusses'),roof=get('Canvas roof'),side=get('Canvas curtains');
 const machine=get('Cutter cassette'),start=machine.position.clone();
 const open=box(frames);
 assert.ok(open.min.x>-3.3);
 const mesh=frames.children[0],matrix=new T.Matrix4();
 let edge;
 for(const f of [0,.25,.5,.75,1,.5,0]){
   setShed(f);group.updateMatrixWorld(true);
   const span=box(frames);
   close(span.max.x,open.max.x);
   close(span.min.x,launchCut.maxX+.177+26.56*f);
   const centres=new Set();
   for(let i=0;i<mesh.count;i++){
     mesh.getMatrixAt(i,matrix);
     centres.add(matrix.elements[12])
   }
   const xs=[...centres].sort((a,b)=>a-b);
   assert.equal(xs.length,13);
   for(let i=1;i<xs.length;i++)assert.ok(xs[i]-xs[i-1]>.206,'Adjacent bogies have room to roll');
   for(const skin of [roof,side]){
     const v=skin.geometry.attributes.position;
     const len=new T.Vector3().fromBufferAttribute(v,0).distanceTo(new T.Vector3().fromBufferAttribute(v,1));
     edge??=len;
     close(edge,len)
   }
   close(machine.position.distanceTo(start),0);
 }
 update(.4);
 const assembled=machine.position.clone();
 setShed(1);
 assert.deepEqual(box(frames),open);
 close(machine.position.distanceTo(assembled),0);
 for(let i=1;i<=40;i++){
   update(.4+i*.015);
   assert.ok(machine.position.x<assembled.x);
   close(machine.position.z,assembled.z);
   assert.deepEqual(box(frames),open)
 }
 assert.ok(machine.position.y<0)
});

// Projected bounding boxes for each rigid member and each fabric triangle.
// A single box around both side walls would include the entire working bay.
function checkShelter(root,visit){
 const local=new T.Matrix4(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
 root.traverse(o=>{
   if(!o.geometry)return;
   if(o.isInstancedMesh){
     if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
     for(let i=0;i<o.count;i++){
       o.getMatrixAt(i,local);
       local.premultiply(o.matrixWorld);
       visit(o.geometry.boundingBox.clone().applyMatrix4(local),o.parent.name)
     }
   }else{
     const v=o.geometry.attributes.position;
     for(let i=0;i<v.count;i+=3){
       a.fromBufferAttribute(v,i);b.fromBufferAttribute(v,i+1);c.fromBufferAttribute(v,i+2);
       visit(new T.Box3().setFromPoints([a,b,c]).applyMatrix4(o.matrixWorld),o.name)
     }
   }
 })
}

test('Posts, bracing, roof and curtains stay inside the apron and outside the complete crane and TBM sweep',()=>{
 for(const options of [{diameter:1},{diameter:4.2672,outer:4.1148,inner:3.6576,width:.9144},
   {diameter:6,outer:6,inner:5.48,pieces:3,width:2}]){
   const {group,update,setShed}=createLaunch(T,options);
   const shed=group.getObjectByName('Folding assembly shed');
   const equipment=group.children.filter(c=>c!==shed&&!['Assembly rails','Ramp cutaway'].includes(c.name));
   const swept=new T.Box3();
   for(let i=0;i<=100;i++){
     update(i/100);group.updateMatrixWorld(true);
     for(const item of equipment)swept.union(box(item))
   }
   swept.expandByScalar(.20);
   const racks=box(group.getObjectByName('Liner racks')).expandByScalar(.1);
   assert.ok(swept.min.x<launchCut.maxX&&swept.max.y>options.diameter+4);
   for(let j=0;j<=8;j++){
     setShed(j/8);group.updateMatrixWorld(true);
     checkShelter(shed,(bounds,name)=>{
       assert.ok(bounds.min.x>=launchCut.maxX&&bounds.max.x<=0,name+' stays above the level apron');
       assert.ok(bounds.min.z>=-6&&bounds.max.z<=6,name+' fits the 12 m pad');
       assert.ok(!bounds.intersectsBox(swept),name+' clears the full machine envelope by 200 mm');
       assert.ok(!bounds.intersectsBox(racks),name+' clears the liner racks')
     })
   }
 }
});
