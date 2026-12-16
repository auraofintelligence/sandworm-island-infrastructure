const {test}=require('node:test');
const assert=require('node:assert/strict');
const {roadTotals,samples}=require('../public/mallon-road.js');

test('Road width and installed rates are applied once, with separate approach and route quantities',()=>{
 const totals=roadTotals({...samples,width:3,gravel:20,rail:500},25,3200);
 assert.deepEqual(totals[0],{kind:'gravel',gate:2300,km:60000,loop:192000});
 assert.deepEqual(totals.at(-1),{kind:'rail',gate:12500,km:500000,loop:1600000});
 assert.deepEqual(totals.map(r=>r.kind),['gravel','asphalt','panels','rail']);
 for(const v of [{width:0},{rail:-1},{gravel:NaN},{asphalt:Infinity}])
   assert.equal(roadTotals({...samples,...v},25,3200),null)
});
