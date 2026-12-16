const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {sectionLining}=require('../public/section-lining.js');
const {operation,start,trip,step,cycle,ringWidth}=require('../public/section-cycle.js');
const {atTime}=require('../public/section-path.js');
const {createJoint}=require('../public/section-joint.js');

function drawing(){
 const parts={};
 const update=createJoint({
   set innerHTML(html){
     for(const [,key] of html.matchAll(/data-part="([^"]+)"/g))
       parts[key]={setAttribute(k,v){this[k]=v}}
   },
   querySelector(selector){return parts[selector.split('"')[1]]}
 });
 return {parts,update}
}
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-5,x+' vs '+y);

test('The axial schematic uses both 3D strokes and keeps the pin, bolt and shoe clear through both trips',()=>{
 const {parts,update}=drawing(),x=name=>Number(parts[name].transform.match(/translate\(([^ ]+)/)[1]);
 for(const mode of ['tandem','nested']){
   const lining=sectionLining(T,mode);
   function check(t){
     const op=operation(t),tool=lining.update(atTime(t).s,op,op.ring-1);
     update(op.joint,tool.stroke,mode);
     const shoe=x('shoe'),base=x('mount'),rod=parts['rod-top'].width,stage=parts['stage-top'].width;
     const [left,y,k]=parts.sector.transform.match(/[\d.]+/g).map(Number);
     const scale=(132*k+5)/ringWidth;
     near(rod,tool.stroke.rod*scale);
     near(stage,tool.stroke.sleeve*scale);
     near(shoe+26+rod,mode==='nested'?x('stage'):x('barrels'));
     near(x('stage')+stage,mode==='nested'?x('barrels'):base);
     assert.equal(parts.rings.display,mode==='nested'?'none':'inline');
     assert.ok(base<453&&shoe>=103-1e-6&&shoe+18>117);
     if(op.inbound)near(shoe,103);
     if(op.joint.radial===0)return;
     assert.ok(left+132*k<=shoe+1e-6);
     if(y>0)assert.ok(left>117);
     if(op.joint.contact===1)near(left+132*k,shoe);
     const tip=left+(x('bolt')-30)*k;
     if(op.joint.bolt===0)assert.ok(tip>103);
     if(op.joint.bolt===1)assert.ok(tip<103&&tip>67);
   }
   for(const offset of [0,cycle]){
     for(const t of [0,trip/2,trip,cycle-.01])check(start+offset+t);
     for(let i=0;i<=250;i++)check(start+offset+trip+step*i/250);
     check(start+offset+trip+.75*step);
     check(start+offset+trip+.32*step)
   }
 }
});
