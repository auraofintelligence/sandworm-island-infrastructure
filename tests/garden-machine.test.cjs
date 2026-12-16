const test=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {parkedTBM}=require('../public/garden-machine.js');
const {radiusMetres:R,ringWidth,ringOffset}=require('../public/section-cycle.js');
const {track}=require('../public/section-path.js');
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,a+' vs '+b);
const bounds=(g,name)=>new T.Box3().setFromObject(name?g.getObjectByName(name):g);
// JSON stores −0 as 0. Keep exact numeric equality for every buffer element.
function same(a,b){
 assert.equal(a.length,b.length);
 assert.ok(a.every((value,i)=>value===b[i]))
}

for(const mode of ['tandem','nested']){
 test(mode+' display keeps the complete trial train at scale on the exhibition bed',()=>{
   const model=parkedTBM(T,mode),b=bounds(model);
   const axis=track(0).y*R;
   near(b.min.y,0);
   assert.ok(b.min.x>-.75&&b.max.x<=26&&b.min.z>=-2.6&&b.max.z<=2.6);
   const head=model.getObjectByName('Cutterhead · rollerCross');
   const p=head.getWorldPosition(new T.Vector3());
   near(p.x,0);near(p.y,axis);near(p.z,0);
   near(head.getWorldDirection(new T.Vector3()).x,-1);
   near(head.localToWorld(new T.Vector3(1,0,0)).z,R);
   const railTop=bounds(model,'Display bed').max.y;
   near(railTop,axis-.57*R);
   for(const part of ['Overhead transfer frame','Hydraulic gantry','Pumps','Power gantry']){
     near(bounds(model,part).min.y,railTop)
   }
   near(bounds(model,'Receiving saddle').min.y,axis-.784*R);
   assert.ok(bounds(model,'Short machine belt').max.x>12*R);
   for(const absent of ['Delivery lane','Previous ring','Long tunnel belt','Wet spoil']){
     assert.equal(model.getObjectByName(absent),undefined)
   }
   const ram=bounds(model,'Hydraulic thrust legs'),sleeve=bounds(model,'Thrust sleeves');
   const piston=bounds(model,'Thrust pistons'),shoe=bounds(model,'Thrust shoes');
   near(ram.min.x,1.32*R);
   near(piston.max.x,shoe.min.x);
   near(shoe.max.x,(ringOffset+ringWidth/2)*R);
   if(mode==='tandem'){
     const guides=bounds(model,'Thrust rings');
     assert.equal(model.getObjectByName('Thrust rings').count,24);
     near(guides.min.x,ram.max.x);near(guides.max.x,piston.min.x);
     assert.ok(sleeve.min.x>guides.min.x&&sleeve.max.x<guides.max.x)
   }else{
     assert.equal(model.getObjectByName('Thrust rings'),undefined);
     near(ram.max.x,sleeve.min.x);near(sleeve.max.x,piston.min.x)
   }
 })
}
test('The archived model retains transformed geometry, machine finishes and instance colours',()=>{
 const source=parkedTBM(T),record=JSON.stringify(source.toJSON());
 const copy=new T.ObjectLoader().parse(JSON.parse(record));
 copy.updateMatrixWorld(true);
 const serialised=new Map(),checked=new Set();
 source.traverse(o=>{if(o.isMesh)serialised.set(o.uuid,o)});
 copy.traverse(o=>{
   if(!o.isMesh)return;
   const original=serialised.get(o.uuid);
   o.matrixWorld.elements.forEach((n,i)=>near(n,original.matrixWorld.elements[i]));
   if(o.isInstancedMesh){
     assert.equal(o.instanceMatrix.count,o.count);
     same(o.instanceMatrix.array,original.instanceMatrix.array);
     if(original.instanceColor)same(o.instanceColor.array,original.instanceColor.array)
   }
   if(!checked.has(o.geometry.uuid)){
     checked.add(o.geometry.uuid);
     for(const [key,attr] of Object.entries(original.geometry.attributes)){
       same(o.geometry.attributes[key].array,attr.array)
     }
   }
   serialised.delete(o.uuid)
 });
 assert.equal(serialised.size,0);
 const texture=g=>g.getObjectByName('Cutterhead · rollerCross').children.find(m=>m.material.map).material.map;
 assert.deepEqual(texture(copy).image.data,texture(source).image.data)
});
