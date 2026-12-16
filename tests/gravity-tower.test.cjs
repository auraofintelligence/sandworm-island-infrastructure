const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {gravityTower}=require('../public/gravity-tower.js');
const {bankCycle}=require('../public/gravity-dispatch.js');
const near=(a,b)=>assert.ok(Math.abs(a-b)<5e-6,a+' vs '+b);
const block=(g,n)=>g.getObjectByName('Block '+String(n+1).padStart(2,'0'));

test('Each arm stacks four blocks on its own bearing pads at either end',()=>{
 const {group,update}=gravityTower(T),solver=bankCycle({},'tower');
 for(const raised of [false,true]){
   if(raised){solver.command('charge');update(solver.advance(2000))}
   group.updateMatrixWorld(true);
   const deck=new T.Box3().setFromObject(group.getObjectByName(raised?'Circular deck':'Landing pad'));
   const radius=raised?7:16,level=raised?20:0;
   // The outer corners are inside the inradius of the faceted deck.
   assert.ok(Math.hypot(radius+1.55,1.55)<deck.max.x*Math.cos(Math.PI/96));
   for(let n=0;n<24;n++){
     const obj=block(group,n),a=Math.floor(n/4)*Math.PI/3;
     near(obj.rotation.y,a);
     near(obj.position.x,Math.sin(a)*radius);
     near(obj.position.z,Math.cos(a)*radius);
     const b=new T.Box3().setFromObject(obj);
     near(b.min.y,level+2*(raised?3-n%4:n%4));
     near(b.max.y-b.min.y,2)
   }
 }
 const restored=new T.ObjectLoader().parse(group.toJSON());
 near(block(restored,23).position.y,20);
 assert.equal(restored.getObjectByName('Suspension lines').count,24)
});

test('The moving trolley, ropes, spreader and block clear the fixed truss and the next lane',()=>{
 const {group}=gravityTower(T);
 group.updateMatrixWorld(true);
 // Subdivide angled crane stays into conservative short envelopes so a
 // swept trolley can pass below them without intersecting the test box.
 function members(node){
   const parts=[];
   node.traverse(o=>{
     if(!o.isInstancedMesh)return;
     const m=new T.Matrix4();
     o.geometry.computeBoundingBox();
     for(let i=0;i<o.count;i++){
       o.getMatrixAt(i,m);m.premultiply(o.matrixWorld);
       const count=o.geometry.parameters.radialSegments===12?64:1;
       for(let j=0;j<count;j++){
         const b=o.geometry.boundingBox.clone();
         b.min.y=j/count-.5;b.max.y=(j+1)/count-.5;
         parts.push(b.applyMatrix4(m))
       }
     }
   });
   return parts
 }
 const solids=['Radial booms','Circular deck','Landing pad','Tower mast']
   .flatMap(name=>members(group.getObjectByName(name)));
 // Six identical sectors, tested down the +Z axis. The lower stack only
 // moves vertically. Lateral transfers take place above the upper deck.
 const volumes=[
   new T.Box3(new T.Vector3(-1.55,0,14.45),new T.Vector3(1.55,31.4,17.55)),
   new T.Box3(new T.Vector3(-1.55,20,5.45),new T.Vector3(1.55,31.4,17.55)),
   new T.Box3(new T.Vector3(-1.11,31.4,5.90),new T.Vector3(1.11,33.68,17.1))
 ];
 for(const b of members(group.getObjectByName('Hoist 1'))){
   b.min.z-=9;volumes.push(b)
 }
 for(const v of volumes){
   assert.ok(Math.max(-v.min.x,v.max.x)<Math.tan(Math.PI/6)*v.min.z);
   v.expandByScalar(-.0001);
   for(const s of solids)if(v.intersectsBox(s))assert.fail(JSON.stringify({v,s}))
 }
});

test('Four lines per trolley stay on their radial spreaders throughout a reversible cycle',()=>{
 const {group,update}=gravityTower(T),solver=bankCycle({},'tower');
 const ropes=group.getObjectByName('Suspension lines'),m=new T.Matrix4();
 solver.command('cycle');
 let done=false;
 for(let tick=0;tick<1500&&!done;tick++){
   const state=solver.advance(.41);
   update(state);done=state.complete;
   state.lanes.forEach(({blocks,hook,attached},i)=>{
     const a=i*Math.PI/3,s=Math.sin(a),c=Math.cos(a),r=11.5+hook.z;
     const drive=group.getObjectByName('Hoist '+(i+1)),h=group.getObjectByName('Spreader '+(i+1));
     near(h.position.x,r*s);near(h.position.z,r*c);near(h.position.y,hook.y);
     near(drive.position.x,h.position.x);near(drive.position.z,h.position.z);
     for(let j=0;j<4;j++){
       const b=block(group,4*i+j),radius=11.5+blocks[j].z;
       near(b.position.x,radius*s);near(b.position.z,radius*c);near(b.position.y,blocks[j].y);
       ropes.getMatrixAt(4*i+j,m);
       const dx=m.elements[12]-h.position.x,dz=m.elements[14]-h.position.z;
       near(Math.abs(dx*c-dz*s),1.062);near(Math.abs(dx*s+dz*c),1.04);
       near(m.elements[13]+m.elements[5]/2,drive.position.y);
       near(m.elements[13]-m.elements[5]/2,hook.y+.51)
     }
     if(attached)assert.ok(blocks.some(b=>b.z===hook.z&&Math.abs(b.y+2-hook.y)<1e-6))
   })
 }
 assert.ok(done)
});
