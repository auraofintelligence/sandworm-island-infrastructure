const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {linerOrder,design}=require('../public/mallon-production.js');
const {linerKit}=require('../public/mallon-liners.js');
const {stackPitch,unloadOrder}=require('../public/mallon-stacks.js');
const {face}=require('../public/mallon-equipment.js');
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b);
const at=o=>o.getWorldPosition(new T.Vector3());

function fixture(width,overrides={}){
 const d={...linerOrder({metres:602},width),...overrides},p=design(d);
 const root=new T.Group(),tick=face(T,root,linerKit(T,d,p),d,p);
 const active=[{drive:1,stage:'install',start:0,end:p.pieces},{stage:'queue',queue:0}];
 const seek=(t,done=0)=>{tick({active,t,history:Array(done).fill({drive:1})},1);root.updateMatrixWorld(true)};
 const cart=root.getObjectByName('Tunnel trolley'),queue=root.getObjectByName('Waiting trolley');
 const panels=p.parts.map((_,i)=>cart.getObjectByName('Segment '+i));
 return {root,p,d,cart,queue,panels,seek}
}

test('Queued and working trolleys each carry two inline stacks of three with the concave face up',()=>{
 for(const width of [.9144,1.524,2]){
   const {p,root,panels,cart,queue,seek}=fixture(width);
   const order=unloadOrder(p);
   assert.deepEqual(order,[0,5,1,4,2,3]);
   assert.deepEqual(order.map(i=>p.parts[i].type),['A','B','B','B','B','A']);
   seek(.1);
   for(const trolley of [cart,queue]){
     assert.ok(trolley.visible);
     assert.equal(trolley.getObjectsByProperty('name','Trolley wheel').length,8);
     order.forEach((i,step)=>{
       const panel=trolley.getObjectByName('Segment '+i);
       near(panel.rotation.z,0);
       near(panel.position.y,.12+(2-step%3)*stackPitch(p));
       near(panel.position.z,-Math.floor(step/3)*(p.width+.14));
     })
   }
   assert.ok(new T.Box3().setFromObject(queue).max.z<new T.Box3().setFromObject(cart).min.z);
   const installed=root.getObjectsByProperty('name','Installed lining');
   for(const [step,i] of order.entries()){
     seek(step+.16);
     assert.equal(panels.filter(o=>o.visible).length,6-step);
     assert.equal(installed.filter(o=>o.visible).length,step);
     const start=at(panels[i]);
     seek(step+.26);
     const raised=at(panels[i]);
     near(raised.z,start.z);near(raised.x,start.x);assert.ok(raised.y>start.y);
     seek(step+.8);
     assert.ok(at(panels[i]).length()<1e-6);
     near(Math.cos(panels[i].rotation.z-p.parts[i].angle),1);
     seek(step+1);
     assert.ok(installed[i].visible&&!panels[i].visible)
   }
   assert.ok(at(cart).z>10);
   seek(.8,1);
   near(panels[0].rotation.z,0);
   assert.equal(installed.filter(o=>o.visible).length,6);
   seek(5.8,1);
   near(panels[3].rotation.z,Math.PI);
   seek(.1);
   near(at(cart).z,0);
   assert.equal(installed.filter(o=>o.visible).length,0);
 }
});

test('At the assembly rig the grip stays registered and the sector clears the frame and adjacent concrete',()=>{
 const inverse=new T.Matrix4(),local=new T.Matrix4(),v=new T.Vector3(),bounds=new T.Box3(),candidate=new T.Box3();
 for(const width of [.9144,1.524,2]){
   const {p,d,root,panels,seek}=fixture(width);
   const r=d.inner/2,R=d.outer/2,order=unloadOrder(p),pin=root.getObjectByName('Pickup pin');
   root.traverse(o=>{if(o.isMesh&&!o.geometry.boundingBox)o.geometry.computeBoundingBox()});
   for(const [step,i] of order.entries()){
     const panel=panels[i];
     for(let n=0;n<100;n++){
       seek(step+n/100);
       inverse.copy(panel.matrixWorld).invert();
       bounds.copy(panel.geometry.boundingBox).applyMatrix4(panel.matrixWorld);
       if(n>=16&&n<=87){
         const end=pin.localToWorld(v.set(0,-.5,0)).applyMatrix4(inverse);
         near(end.x,0);near(end.z,0);near(end.y,-r-.03)
       }
       root.traverseVisible(o=>{
         if(!o.isMesh||o===panel||o===pin||o.name==='Bolt tool')return;
         candidate.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
         if(!candidate.intersectsBox(bounds))return;
         local.multiplyMatrices(inverse,o.matrixWorld);
         const vertices=o.geometry.attributes.position;
         for(let j=0;j<vertices.count;j++){
           v.fromBufferAttribute(vertices,j).applyMatrix4(local);
           if(Math.abs(v.z)>=p.width/2-.004-1e-6||Math.abs(Math.atan2(v.x,-v.y))>=p.parts[i].half-.004/r)continue;
           const radius=Math.hypot(v.x,v.y);
           if(radius>r+.0001&&radius<R-.0001)assert.fail((o.name||o.geometry.type)+' overlaps segment '+i+' at '+(step+n/100))
         }
       })
     }
   }
 }
});

test('Other segment counts retain every component, including a partial last bay',()=>{
 for(const k of [3,5,7,12]){
   const {p,panels,seek}=fixture(.9144,{linerTrial:false,pieces:k,inner:2.2,outer:2.48});
   const order=unloadOrder(p);
   assert.equal(new Set(order).size,k);
   for(const [step,i] of order.entries()){
     seek(step+.14);
     near(panels[i].position.z,-Math.floor(step/3)*(p.width+.14));
     assert.equal(panels.filter(o=>o.visible).length,k-step);
     seek(step+.78);
     assert.ok(at(panels[i]).length()<1e-6)
   }
 }
});
