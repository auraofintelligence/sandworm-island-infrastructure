const test=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {sectionLining}=require('../public/section-lining.js');
const {atTime}=require('../public/section-path.js');
const {start,step,trip,cycle,pieces,operation}=require('../public/section-cycle.js');

function replay(){
 const {group,update}=sectionLining(T);
 function seek(t){
   const op=operation(t);
   update(atTime(t).s,op,op.ring-1);
   group.updateMatrixWorld(true);
   return op
 }
 seek(start);
 const find=name=>group.getObjectByName(name);
 function meshes(name){
   const list=[];
   find(name).traverse(o=>{if(o.isMesh)list.push(o)});
   return list
 }
 return {find,seek,sectors:pieces.map(p=>find(p.name)),frame:meshes('Overhead transfer frame'),
   trolley:meshes('Hoist trolley'),saddle:meshes('Receiving saddle'),arm:meshes('Rotary erector')}
}
const bounds=o=>new T.Box3().setFromObject(o);
const separated=(a,b)=>a.max.x<=b.min.x+1e-6||a.min.x>=b.max.x-1e-6||
  a.max.y<=b.min.y+1e-6||a.min.y>=b.max.y-1e-6||
  a.max.z<=b.min.z+1e-6||a.min.z>=b.max.z-1e-6;

// Shoot from opposite sides of each interface. This checks the faceted
// concrete and the actual rubber, including the pockets in the cast face.
function contact(pad,sector,up){
 const b=bounds(pad),centre=b.getCenter(new T.Vector3()),span=b.getSize(new T.Vector3());
 const direction=new T.Vector3(0,up,0);
 for(const x of [-.42,0,.42])for(const z of [-.43,0,.43]){
   const point=centre.clone().add(new T.Vector3(x*span.x,0,z*span.z));
   const a=new T.Raycaster(point.clone().addScaledVector(direction,-.4),direction).intersectObject(pad,false)[0];
   const b=new T.Raycaster(point.addScaledVector(direction,.4),direction.clone().negate()).intersectObject(sector,false)[0];
   assert.ok(a&&b,pad.name+' must bear on concrete');
   const gap=up*(a.point.y-b.point.y);
   assert.ok(gap>=-1e-6&&gap<.00025,pad.name+' gap at '+sector.name+' = '+gap)
 }
}

test('Each sector meets four inner grip pads and two outer saddle pads at handoff',()=>{
 const {seek,trolley,saddle,sectors}=replay();
 const grips=trolley.filter(o=>o.name==='Inside grip pad');
 const supports=saddle.filter(o=>o.name==='Outer saddle pad');
 assert.equal(grips.length,4);
 assert.equal(supports.length,2);
 for(const [i,sector] of sectors.entries()){
   for(const phase of [.12,.18,.23,.28,.34,.43,.5]){
     seek(start+trip+(i+phase)*step);
     if(phase<=.34)for(const pad of grips)contact(pad,sector,1);
     if(phase>=.34)for(const pad of supports)contact(pad,sector,-1)
   }
 }
});

// A rectangular member may sit inside the bounding box of the curved
// sector without touching it. Resolve these cases in the member's local
// frame against the sector triangles, including both end faces.
function intersects(sector,member){
 const m=new T.Matrix4().copy(member.matrixWorld).invert().multiply(sector.matrixWorld);
 const box=member.geometry.boundingBox;
 const {attributes:{position},index}=sector.geometry;
 const tri=new T.Triangle();
 for(let i=0;i<(index?.count??position.count);i+=3){
   tri.a.fromBufferAttribute(position,index?index.getX(i):i).applyMatrix4(m);
   tri.b.fromBufferAttribute(position,index?index.getX(i+1):i+1).applyMatrix4(m);
   tri.c.fromBufferAttribute(position,index?index.getX(i+2):i+2).applyMatrix4(m);
   if(box.intersectsTriangle(tri))return true
 }
 return false
}

test('Posts, folding lift and receiving bed clear the EV, all six sectors and the rotating arm',()=>{
 const {find,seek,frame,trolley,saddle,sectors,arm}=replay();
 const structure=[...frame,...trolley,...saddle];
 const wheels=trolley.filter(o=>o.name==='Runway roller');
 assert.equal(wheels.length,4);
 for(let j=0;j<2*cycle*4;j++){
   const t=start+j/4,op=seek(t);
   const car=bounds(find('EV '+String(op.id).padStart(2,'0')));
   const casings=sectors.map(bounds),supports=frame.map(bounds),tool=arm.map(bounds);
   for(const part of structure){
     const b=bounds(part);
     assert.ok(separated(b,car),'EV interference at '+t);
     assert.ok(tool.every(box=>separated(b,box)),'Erector interference at '+t);
     if(trolley.includes(part)){
       assert.ok(supports.every(box=>separated(b,box)),'Trolley strikes a support at '+t);
       if(wheels.includes(part))assert.ok(supports.some(box=>
         Math.abs(box.max.y-b.min.y)<1e-6&&box.min.x<=b.min.x&&box.max.x>=b.max.x&&
         box.min.z<=b.min.z&&box.max.z>=b.max.z),'Wheel left the runway')
     }
     for(const [i,sector] of sectors.entries()){
       // Only the active sector meets the two contoured interfaces tested
       // above. The remaining stacks must clear even the full pad bounds.
       if(i===op.i&&(part.name==='Inside grip pad'||part.name==='Outer saddle pad'))continue;
       if(!separated(b,casings[i]))assert.ok(!intersects(sector,part),
         (part.name||part.parent.name)+' strikes '+sector.name+' at '+t)
     }
   }
 }
});

test('The parked lift leaves room above both stacks on each loaded approach',()=>{
 const {seek,sectors,find}=replay();
 for(const offset of [0,cycle]){
   seek(start+offset+trip);
   const grip=bounds(find('Lifting frame'));
   for(const sector of sectors){
     const load=bounds(sector);
     assert.ok(grip.min.y>load.max.y,sector.name+' must pass beneath the parked lift')
   }
 }
});
