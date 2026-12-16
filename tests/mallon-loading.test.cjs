const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {linerOrder,createRun,advance,stockPoint,ledger}=require('../public/mallon-production.js');
const {equipment}=require('../public/mallon-equipment.js');
const {linerKit}=require('../public/mallon-liners.js');
const {spine}=require('../public/mallon-layout.js');
const {loadOrder,loadingPose,handlingDistance,loadingMinutes,berthOffset,saddlePitch,entry}=require('../public/mallon-loading.js');
const {stackPitch,unloadOrder}=require('../public/mallon-stacks.js');
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b);
const widths=[.9144,1.524,2];

function yard(width){
 const d=linerOrder({metres:width*25,diameter:5,lead:22},width);
 d.reserve=1;
 d.paths=spine(d.bays).beds.map(([x])=>x+d.lead);
 return createRun(d)
}
function until(s,stage){
 while(Number.isFinite(s.next)&&!s.active.some(j=>j.stage===stage))advance(s,s.next);
 const j=s.active.find(j=>j.stage===stage);
 assert.ok(j,stage);
 return {...j}
}
test('Roll the front stack aboard, index one saddle, then roll on the rear stack from either side',()=>{
 for(const width of widths)for(const sign of [-1,1]){
   const p=yard(width).plan,x=27,pitch=saddlePitch(p);
   const order=loadOrder(p);
   assert.deepEqual(order,[1,5,0,3,2,4]);
   assert.deepEqual([...order.slice(0,3).reverse(),...order.slice(3).reverse()],unloadOrder(p));
   near(handlingDistance(p),(berthOffset(p,0)+pitch+berthOffset(p,1))/2);
   near(loadingMinutes(p,x,1)*60,x-entry+pitch+2.53+5.03+4);
   for(let j=0;j<=1000;j++){
     const f=j/1000,{front,stacks:[a,b]}=loadingPose(p,f,x,sign);
     assert.ok(Math.abs(b.x-a.x)>=p.width+.095-1e-7||Math.abs(b.z-a.z)>=p.chord-1e-7,'trays overlap at '+f);
     if(f<=.35){near(a.z,sign*2.53);near(a.x,x)}
     if(f>=.35&&f<=.55)near(front,x);
     if(f>=.55){near(a.z,0);near(a.x,front)}
     if(f<=.685)near(b.z,sign*5.03);
     else{near(front,x-pitch);near(b.x,front+pitch)}
     if(f>=.955)near(b.z,0)
   }
 }
});

test('The six gantry lifts fill two three-level trays with retracting supports that follow the concrete',t=>{
 const previous=global.document;
 global.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})};
 t.after(()=>{global.document=previous});
 for(const width of widths){
   const s=yard(width),p=s.plan,d=s.d,root=new T.Group();
   const tick=equipment(T,root,false,linerKit(T,d,p),d,p);
   const cart=root.getObjectByName('Tunnel trolley');
   const trays=()=>root.children.filter(o=>o.visible&&o.name.startsWith('Transfer tray '));
   const panels=o=>o.children.filter(m=>m.visible&&m.name.startsWith('Tray segment '));
   const seek=(j,f)=>{
     advance(s,j.start+f*(j.end-j.start));tick(s);
     assert.ok(ledger(s).check);
     return trays()
   };
   const load=until(s,'load');
   for(let i=0;i<6;i++){
     const pair=seek(load,(i+.87)/6);
     assert.equal(pair.length,2);
     assert.equal(pair.flatMap(panels).length,i);
     assert.equal(cart.visible,false);
     pair.forEach((g,b)=>{
       assert.equal(g.userData.fingers.length,8);
       for(const {tab,l} of g.userData.fingers){
         const edge=Math.abs(tab.position.x)-tab.scale.x/2;
         if(i<3*b+l)assert.ok(edge>p.width/2,'support blocks descent');
         else assert.ok(edge<p.width/2,'shelf not extended')
       }
     })
   }
   const feed=until(s,'feed');
   near(feed.start,load.start+p.load+d.finishMin);
   const [x,z]=stockPoint(feed.buffer,feed.slot);
   near(feed.end-feed.start,loadingMinutes(p,x,d.inSpeed));
   for(const f of [0,.35,.434,.55,.62,.685,.82,.96]){
     const pair=seek(feed,f),pose=loadingPose(p,f,x,Math.sign(z));
     assert.equal(pair.length,2);
     assert.ok(cart.visible);
     near(cart.position.x,pose.front);
     pair.forEach((g,i)=>{
       near(g.position.x,pose.stacks[i].x);
       near(g.position.z,pose.stacks[i].z);
       const stack=panels(g);
       assert.equal(stack.length,3);
       stack.forEach((panel,l)=>{
         assert.equal(panel.name,'Tray segment '+(loadOrder(p)[i*3+l]+1));
         near(panel.position.y+g.position.y,1.065+d.outer/2+l*stackPitch(p));
         near(panel.rotation.y,-Math.PI/2)
       })
     })
   }
   const out=until(s,'out');
   const pair=seek(out,.1);
   near(cart.position.x,x-saddlePitch(p)-out.distance*.1);
   for(const [i,g] of pair.entries()){
     near(g.position.z,0);
     near(g.position.x,cart.position.x+i*saddlePitch(p))
   }
 }
});

test('A loaded dispatch can leave the portal, ride a turntable, then scrub back without changing production',t=>{
 const previous=global.document;
 global.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})};
 t.after(()=>{global.document=previous});
 for(const width of widths){
   const s=yard(width),p=s.plan,d=s.d,root=new T.Group(),pitch=saddlePitch(p);
   const tick=equipment(T,root,false,linerKit(T,d,p),d,p);
   const cart=root.getObjectByName('Tunnel trolley');
   const trays=()=>root.children.filter(o=>o.visible&&o.name.startsWith('Transfer tray '));
   until(s,'load');tick(s);
   const pair=trays(),feed=until(s,'feed');
   advance(s,feed.start+.8*(feed.end-feed.start));tick(s);
   assert.equal(tick.dispatch(),false,'the rear stack is still loading');
   const before=structuredClone(s);
   const out=until(s,'out'),[x]=stockPoint(out.buffer,out.slot);
   advance(s,out.start+(x-pitch-2.34)/(60*d.inSpeed));tick(s);
   near(cart.position.x,2.34);
   const wheel=cart.children.find(o=>o.position.z===.84);
   const spin=wheel.rotation.y;
   assert.ok(tick.dispatch(2.34));near(wheel.rotation.y,spin);
   // Continue well past the ordinary removal of the rear saddle.
   advance(s,out.end);tick(s);assert.equal(cart.visible,false);
   const state=structuredClone(s);
   assert.ok(tick.dispatch());near(cart.position.x,entry);
   for(const yaw of [0,Math.PI/6,Math.PI/2,Math.PI]){
     tick(s);
     assert.ok(tick.dispatch(-12,4,yaw,.32,6.6));
     assert.equal(cart.visible,true);near(cart.rotation.y,yaw);
     near(wheel.rotation.y,12/wheel.scale.x);
     assert.equal(trays().length,2);
     trays().forEach((g,i)=>{
       assert.equal(g,pair[i]);
       assert.equal(g.children.filter(o=>o.visible&&o.name.startsWith('Tray segment ')).length,3);
       near(g.position.y,1.3);
       near(g.position.x,-12+Math.cos(yaw)*i*pitch);
       near(g.position.z,4-Math.sin(yaw)*i*pitch);
       near(g.quaternion.angleTo(cart.quaternion),0)
     })
   }
   assert.deepEqual(s,state);
   until(s,'feed');tick(s);
   assert.ok(tick.dispatch(),'the next feed must not interrupt the first replay');
   near(cart.position.x,entry);near(pair[1].position.x,entry+pitch);near(pair[1].position.z,0);
   tick(before);
   assert.equal(tick.dispatch(),false);
   near(cart.rotation.y,0);near(cart.position.z,0);near(cart.position.y,0);
   assert.ok(Math.abs(pair[1].position.z)>0);
   pair.forEach(g=>{near(g.quaternion.angleTo(cart.quaternion),0);near(g.position.y,.98)})
 }
});

test('The loaded trolley clears the dispatch walls and curved orange collar at rail height',t=>{
 const previous=global.document;
 global.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})};
 t.after(()=>{global.document=previous});
 // Include a tall stack near both the 2.43 m chord and 2.48 m stack limits.
 for(const s of [...widths.map(yard),createRun({...yard(2).d,outer:4.37,inner:3.01})]){
   const p=s.plan,d=s.d,root=new T.Group();
   const tick=equipment(T,root,false,linerKit(T,d,p),d,p);
   until(s,'out');tick(s);assert.ok(tick.dispatch(2.34));
   root.updateMatrixWorld();
   const arch=root.children.find(o=>o.position.x===2.34&&o.geometry?.type==='TorusGeometry');
   const {radius,tube,tubularSegments}=arch.geometry.parameters;
   const clearRadius=(radius-tube)*Math.cos(Math.PI/(2*tubularSegments));
   const point=new T.Vector3(),load=root.children.filter(o=>o.visible&&
     (o.name==='Tunnel trolley'||o.name.startsWith('Transfer tray ')));
   assert.equal(load.length,3);
   // Project all vertices onto the transverse plane for the full straight pass.
   let gap=Infinity;
   for(const object of load)object.traverseVisible(mesh=>{
     if(!mesh.isMesh)return;
     const vertices=mesh.geometry.attributes.position;
     for(let i=0;i<vertices.count;i++){
       point.fromBufferAttribute(vertices,i).applyMatrix4(mesh.matrixWorld);
       gap=Math.min(gap,1.57-Math.abs(point.z),
         clearRadius-Math.hypot(point.z,Math.max(0,point.y-arch.position.y)))
     }
   });
   assert.ok(gap>.2,'portal clearance '+gap+' m')
 }
});
