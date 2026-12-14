const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {workshop,workshopSite,inserts,gauge,apron}=require('../public/mallon-workshop.js');
const {fits,spine}=require('../public/mallon-layout.js');
const {comparison,pattern}=require('../public/mallon-production.js');
const {linerKit}=require('../public/mallon-liners.js');
const d={...comparison(),diameter:4.2672,linerTrial:true};
const r=d.inner/2;
const p={parts:pattern(d),thickness:(d.outer-d.inner)/2,width:.914178};
const choices=inserts(p,r);
test('Workshop abuts the production apron, flips at the boundary and packs into the site',()=>{
 for(const [x,z,sign] of [[-70,-16,1],[-70,-82,-1]]){
   const {dx,dz,sign:facing}=workshopSite(x,z,5);
   assert.equal(facing,sign);
   assert.ok(fits(x+dx,z+dz,apron.width/2,apron.depth/2));
   assert.equal(Math.abs(dz),spine(5).height/2+apron.depth/2)
 }
 assert.equal(workshopSite(500,400,1),null);
 assert.equal(workshopSite(500,400,24,true).sign,1)
});
test('Envelope checks base, payload and overhead belt against the clear radius',()=>{
 assert.equal(gauge(r,choices.empty,1),null);
 assert.ok(Math.abs(gauge(r,choices.liner,1.2).margin-.00397124)<1e-7);
 assert.equal(gauge(r,choices.twin,.1).edge,'wet return');
 assert.ok(gauge(r,choices.twin,.1).margin<0);
 assert.equal(gauge(r,choices.pod,1.2).edge,'top');
 for(const info of Object.values(choices).filter(o=>o.width)){
   const {balanced}=gauge(r,info,1.2),best=gauge(r,info,balanced);
   for(let i=0;i<=1800;i++)assert.ok(gauge(r,info,i/1000).margin<=best.margin+1e-8);
   assert.ok(best.margin>0);
   assert.ok(gauge(.5,info,balanced).margin<0)
 }
});
test('Complete workshop scene swaps inserts and separates the TBM without replacing the shell',()=>{
 const old=global.document;
 global.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})};
 try{
   const parent=new T.Group(),lab=workshop(T,parent,workshopSite(-70,-16,5),d,p,linerKit(T,d,p));
   assert.ok(Math.abs(lab.length/p.width-Math.floor(28/p.width))<1e-9);
   const shell=parent.getObjectByProperty('type','Line');
   for(const ground of [true,false]){
     lab.pose('section',0,false,'twin',1.2,0,2,ground);
     assert.equal(parent.getObjectByName('Ground cradle').visible,ground);
     assert.equal(parent.getObjectByName('Raised supports').visible,!ground)
   }
   for(const view of ['yard','shed','cutter','test','section']){
     for(const key of Object.keys(choices)){
       for(const t of [0,1]){
         const result=lab.pose(view,t,t===1,key,1.2,t,4*t);
         assert.deepEqual(result,gauge(r,choices[key],1.2));
         assert.equal(parent.getObjectByProperty('type','Line'),shell);
         parent.updateMatrixWorld();
         parent.traverseVisible(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)))
       }
     }
   }
 }finally{if(old===undefined)delete global.document;else global.document=old}
});
