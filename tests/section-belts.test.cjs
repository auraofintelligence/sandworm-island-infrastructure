const test=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {track,joint}=require('../public/section-path.js');
const {sectionBelts}=require('../public/section-belts.js');
const {train,breaks,bridgeExtra}=require('../public/cutterhead-train.js');
const {createHoist}=require('../public/section-hoist.js');
const {ringOffset,pickup}=require('../public/section-cycle.js');

// Compare individual parts in the coordinates of each rigid module.
// For a belt web, take one span at a time to follow the curve.
function parts(group,visit,local=new T.Matrix4()){
 const m=new T.Matrix4(),p=new T.Vector3(),box=new T.Box3();
 group.updateMatrixWorld(true);
 group.traverseVisible(mesh=>{
   if(!mesh.isMesh)return;
   const a=mesh.geometry.attributes.position;
   const web=!mesh.isInstancedMesh&&Number.isFinite(mesh.geometry.drawRange.count);
   const count=web?mesh.geometry.drawRange.count/24:mesh.isInstancedMesh?mesh.count:1;
   for(let i=0;i<count;i++){
     if(mesh.isInstancedMesh)mesh.getMatrixAt(i,m);
     else m.identity();
     m.premultiply(mesh.matrixWorld).premultiply(local);
     if(mesh.isInstancedMesh&&m.elements[12]<-3)continue;
     box.makeEmpty();
     for(let k=0;k<(web?8:a.count);k++)
       box.expandByPoint(p.fromBufferAttribute(a,web?4*i+k:k).applyMatrix4(m));
     visit(box,mesh.name)
   }
 })
}

test('Above-ground supports land on the runner crown at both portals',()=>{
 const {group,update}=sectionBelts(T,track);
 update(90,0);
 const frames=group.getObjectByName('Hangers and roller mounts'),matrix=new T.Matrix4();
 let feet=0;
 for(let i=0;i<frames.count;i++){
   frames.getMatrixAt(i,matrix);
   const e=matrix.elements;
   if(Math.abs(e[14])<.6)continue;
   const floor=Math.hypot(e[4],e[5]),normal=Math.atan2(e[1],e[0]);
   if(floor>.2)assert.ok(Math.abs(e[14])-e[10]/2>.642,'Upright crosses gantry rail');
   if(Math.abs(floor-.04)>1e-5)continue;
   // Find the centreline station by projecting the foot onto the track.
   let u=e[12];
   for(let j=0;j<4;j++){
     const p=track(u);
     u+=(e[12]-p.x)*Math.cos(normal)+(e[13]-p.y)*Math.sin(normal)
   }
   const p=track(u),y=(e[13]-p.y)*Math.cos(normal)-(e[12]-p.x)*Math.sin(normal);
   assert.ok(Math.abs(y-floor/2+.57)<1e-5);
   assert.ok(Math.abs(e[14])-e[10]/2<.641);
   feet++
 }
 assert.ok(feet>=32)
});

test('The spoil leaves the moving screw lip and lands on the machine belt',()=>{
 const {group,update}=sectionBelts(T,track),spoil=group.getObjectByName('Wet spoil');
 const matrix=new T.Matrix4(),point=new T.Vector3();
 for(const s of [8,20,35,59,72]){
   const outlet=s-4.88-bridgeExtra;
   const t=(Math.ceil(outlet/.185)*.185-outlet+1e-6)/1.65;
   update(s,t);
   assert.ok(spoil.count>=6);
   // The last pair has just left the outlet. Two strides behind that,
   // the load has completed the drop to the carrying strand.
   spoil.getMatrixAt(spoil.count-2,matrix);
   const a=joint(s,breaks[1],breaks[2]);
   point.setFromMatrixPosition(matrix).sub(new T.Vector3(a.x,a.y,0))
     .applyAxisAngle(new T.Vector3(0,0,1),-a.angle);
   assert.ok(Math.abs(point.x+1.19+bridgeExtra/2)<1e-5&&Math.abs(point.y-.714)<1e-5);
   spoil.getMatrixAt(spoil.count-6,matrix);
   const p=track(outlet-.37-1e-6),e=matrix.elements;
   const h=(e[13]-p.y)*Math.cos(p.angle)-(e[12]-p.x)*Math.sin(p.angle);
   assert.ok(Math.abs(h-.582-.61*Math.hypot(e[4],e[5]))<1e-5)
 }
});

test('Belts, drums, stands and spoil clear the bridge, gantry decks and hoist through both bends',()=>{
 const {group,update}=sectionBelts(T,track),modules=train(T,new T.Group(),{articulated:true}).children;
 const hoist=new T.Group(),lift=createHoist(T,hoist);
 hoist.name='Transfer hoist';
 const bodies=modules.slice(1).map(body=>{
   body.position.set(0,0,0);body.scale.x=-1;body.rotation.y=Math.PI/2;
   return body
 });
 for(let s=0;s<=90;s+=1.5){
   update(s,s*.371);
   lift(pickup(s%3?0:5,s%6/6).hoist);
   for(const [i,body] of [...bodies,hoist].entries()){
     const pos=body===hoist?track(s-ringOffset):joint(s,breaks[i+1],breaks[i+2]);
     const inverse=new T.Matrix4().makeRotationZ(-pos.angle)
       .multiply(new T.Matrix4().makeTranslation(-pos.x,-pos.y,0));
     const solids=[];
     parts(body,b=>{if(b.max.y>.1)solids.push(b.clone().expandByScalar(-1e-5))});
     parts(group,(b,name)=>{
       if(b.max.x<-2.8||b.min.x>1.5)return;
       for(const solid of solids){
         if(b.intersectsBox(solid))assert.fail(name+' crosses '+body.name+' at '+s)
       }
     },inverse)
   }
 }
});
