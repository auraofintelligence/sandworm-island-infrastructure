const test=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {sections,clipSeconds,clipTime}=require('../public/section-cameras.js');
const {atTime,track,duration}=require('../public/section-path.js');
const {sectionLining}=require('../public/section-lining.js');
const {operation,pieces,trip,step,start,cycle,ringWidth,ringOffset,inner,dock,saddle}=require('../public/section-cycle.js');
const {areas}=require('../public/section-inspect.js');
const {beats}=require('../public/mallon-story.js');

test('Cutaway windows cover launch to recovery and each inspection lands on its event',()=>{
 assert.equal(beats.length+sections.length,24);
 assert.equal(new Set(sections.map(v=>v.name)).size,sections.length);
 for(const [index,{name,clip}] of sections.entries()){
   assert.ok(Object.hasOwn(areas,clip.area),name);
   assert.ok(clip.from>=0&&clip.to>clip.from&&clip.to<=duration,name);
   assert.equal(clipTime(clip,-clipSeconds),clip.from);
   assert.equal(clipTime(clip,clipSeconds),clip.from);
   const mid=clipTime(clip,clipSeconds/2),work=operation(mid);
   assert.equal(Boolean(work),index>=2&&index<=8,name);
   if(clip.offset==='ev')assert.equal(work.onboard,6);
   if(clip.joint)assert.ok(work.joint.press>0&&work.joint.bolt===0);
   if(name==='Saddle handoff')assert.equal(work.action,'Releasing lift');
   if(name==='Crown closure')assert.equal(work.i,5);
   for(const t of [clip.from,mid,clip.to]){
     const u=clip.offset==='ev'?operation(t).u:atTime(t).s-clip.offset;
     const p=track(u);assert.ok([p.x,p.y,clip.yaw,clip.width,clip.h].every(Number.isFinite))
   }
 }
});
test('One set of sectors passes between the EV, hoist, fixed saddle, pickup and wall without jumping',()=>{
 const {group,update}=sectionLining(T);
 const saddleFront=saddle.x+.22,saddleBack=saddle.x-.22;
 assert.ok(ringOffset-dock+.889<saddleBack);
 assert.ok(saddleFront<-ringWidth/2);
 const samples=(t,i)=>{
   const op=operation(t),s=atTime(t).s;
   const tool=update(s,op,op.ring-1);
   group.updateMatrixWorld(true);
   const sector=group.getObjectByName(pieces[i].name);
   const point=sector.getWorldPosition(new T.Vector3());
   const axis=track(s-ringOffset);
   point.sub(new T.Vector3(axis.x,axis.y,0));
   return {point,tool}
 };
 for(const base of [start+trip,start+cycle+trip])for(let i=0;i<6;i++){
   const sample=phase=>samples(base+(i+phase)*step,i);
   for(const phase of [.12,.34,.5,.915]){
     const before=sample(phase-.000001),after=sample(phase+.000001);
     assert.ok(before.point.distanceTo(after.point)<1e-6,pieces[i].name+' at '+phase)
   }
   const resting=sample(.407).point;
   assert.ok(resting.distanceTo(new T.Vector3(saddle.x,-saddle.r,0))<1e-6);
   const held=sample(.66),shoe=group.getObjectByName('Pickup shoe');
   assert.ok(Math.abs(shoe.getWorldPosition(new T.Vector3()).distanceTo(
     group.getObjectByName(pieces[i].name).getWorldPosition(new T.Vector3()))-(1-inner))<1e-6);
   const final=sample(.99);
   assert.ok(Math.abs(final.point.length()-1)<1e-6);
   assert.ok(held.point.distanceTo(sample(.66).point)<1e-6)
 }
});
