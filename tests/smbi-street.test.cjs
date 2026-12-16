const {test}=require('node:test');
const assert=require('node:assert/strict');
const {streetStudy,boreQuantities}=require('../public/smbi-street.js');
const {branches}=require('../public/smbi-coverage.js');
const {lonLat}=require('../public/tunnel-plan.js');
const roads=require('../public/smbi-roads.json');
const addresses=require('../public/smbi-points.json');
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} vs ${b}`);

test('Bamboo Road keeps the main and the straight offsets separate',()=>{
 const s=streetStudy(roads,addresses);
 assert.deepEqual([s.island,s.street,s.limit],['Russell','Bamboo Road',40]);
 assert.equal(s.spans.length,8);
 close(s.length,405.86011949);
 assert.deepEqual([s.drops.length,s.near.length,s.far.length],[29,22,7]);
 assert.equal(new Set(s.drops.map(d=>[d.x,d.y].join(','))).size,29);
 close(s.branchLength,545.13171486);
 for(const d of s.drops){
   assert.equal(d.island,'R');
   assert.ok(s.spans.includes(d.s)&&s.context.includes(d.s));
   close(d.distance,Math.hypot(d.x-d.u,d.y-d.v));
   assert.equal(s.near.includes(d),d.distance<=40);
   assert.equal(s.far.includes(d),d.distance>40)
 }
 // Eight other points within this radius are closer to neighbouring streets.
 const local=addresses.filter(p=>p[2]==='R');
 assert.equal(branches(s.spans,local).filter(d=>d.distance<=40).length,30)
});

test('An island and street choice counts each road segment once and includes the limit',()=>{
 const a=lonLat([0,0]),b=lonLat([100,0]),c=lonLat([100,100]),d=lonLat([0,100]);
 const streets=[
   ['First','Lamb Island','Local',[[a,b],[b,a]]],
   ['Other','Lamb Island','Local',[[b,c]]],
   ['First','Russell Island','Local',[[d,c]]]
 ];
 const points=[[...lonLat([10,20]),'L'],[...lonLat([95,30]),'L'],[...a,'R']];
 const choice={island:'Lamb',street:'First'};
 const s=streetStudy(streets,points,choice);
 assert.equal(s.context.length,2);assert.equal(s.spans.length,1);close(s.length,100);
 assert.equal(s.drops.length,1);close(s.branchLength,20);
 const limit=s.drops[0].distance;
 assert.equal(streetStudy(streets,points,{...choice,limit}).near.length,1);
 const narrow=streetStudy(streets,points,{...choice,limit:limit-1});
 assert.equal(narrow.far.length,1);assert.equal(narrow.branchLength,0);
 close(narrow.length,s.length);
 assert.throws(()=>streetStudy(streets,points,{...choice,limit:NaN}),RangeError);
 assert.throws(()=>streetStudy(streets,points,{...choice,street:'Missing'}),RangeError)
});

test('Bore volumes use diameters and only the supplied length',()=>{
 const q=boreQuantities(10,4,2);
 close(q.excavation,40*Math.PI);close(q.annulus,30*Math.PI);
 assert.equal(boreQuantities(10,3,3).annulus,0);
 assert.deepEqual(boreQuantities(0,4,2),{excavation:0,annulus:0});
 for(const args of [[10,2,3],[-10,4,2],[10,0,0],[10,4,-2],[NaN,4,2],[10,Infinity,2]])
   assert.throws(()=>boreQuantities(...args),RangeError)
});
