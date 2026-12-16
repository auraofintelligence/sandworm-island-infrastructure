const test=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {cradle}=require('../public/section-cradle.js');
const {breaks}=require('../public/cutterhead-train.js');
const {track,landing,returnAt,joint}=require('../public/section-path.js');

// Sample each contact facet as well as its edges. A whole-saddle bounding
// box would fill in the curved space reserved for the shield.
const axis=track(0).y,parts=[],near=new Map();
for(const mesh of cradle(T).children){
 const {attributes,index}=mesh.geometry,matrix=new T.Matrix4();
 for(let i=0;i<mesh.count;i++){
   mesh.getMatrixAt(i,matrix);
   const box=new T.Box3(),points=[];
   for(let j=0;j<attributes.position.count;j++){
     const v=new T.Vector3().fromBufferAttribute(attributes.position,j).applyMatrix4(matrix);
     points.push(v);box.expandByPoint(v)
   }
   parts.push(box);
   const at=k=>points[index?index.getX(k):k];
   for(let j=0;j<(index?.count??points.length);j++){
     const a=at(j),b=at(j%3===2?j-2:j+1);
     for(const p of [a,a.clone().lerp(b,.5)]){
       if(Math.hypot(p.y-axis,p.z)<1.10)
         near.set(p.toArray().map(v=>v.toFixed(5)).join(','),p)
     }
   }
 }
}

test('The skids rest on the apron and straddle both sliding rails',()=>{
 assert.ok(Math.abs(Math.min(...parts.map(p=>p.min.y))-.008)<1e-6);
 for(const side of [-1,1]){
   const rail=new T.Box3().setFromCenterAndSize(
     new T.Vector3(2,.034,side*1.038),new T.Vector3(4,.053,.156));
   for(const part of parts)assert.ok(!part.intersectsBox(rail))
 }
});

test('Shield, cutting rim and trailing bogies clear the saddles while pitching and sliding',()=>{
 assert.ok(near.size>100);
 // Use the moving scene's module chords. At the receiving end the bed
 // travels with the shield as soon as it has passed both saddles.
 for(const returning of [false,true]){
   let closest=Infinity;
   for(let step=-80;step<=1300;step++){
     const s=(returning?returnAt:0)+step/100;
     const bed=returning?landing+Math.max(0,s-returnAt-3.2):-4;
     for(let i=0;i<breaks.length-1;i++){
       const a=joint(s,breaks[i],breaks[i+1]),half=(breaks[i+1]-breaks[i])/2;
       if(a.x+half+.2<bed||a.x-half-.2>bed+4)continue;
       const c=Math.cos(a.angle),h=Math.sin(a.angle);
       for(const p of near.values()){
         const x=p.x+bed-a.x,y=p.y-a.y;
         const u=half-(x*c+y*h);
         if(u<-.03||u>2*half)continue;
         // Outer cutter radius, closed shield, then a conservative envelope
         // spanning the transfer bridge and all three wheeled gantries.
         const radius=i===0?(u<.133?1:.995):.90;
         const gap=Math.hypot(y*c-x*h,p.z)-radius;
         if(gap<0)assert.fail('Module '+i+' intersects cradle at station '+s);
         if(i===0)closest=Math.min(closest,gap)
       }
     }
   }
   assert.ok(closest<.01,'Shield remains close to the bearing pads')
 }
});
