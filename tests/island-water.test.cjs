const assert=require('node:assert/strict');
const test=require('node:test');
const {waterReview,readAssets}=require('../public/island-water.js');
const {cells,shore}=require('../public/island-water-data.js');
const route=(...xy)=>({path:xy.map(([x,z])=>({x,z}))});
test('Lake screening catches a long crossing and enclosed route, even with no marker at the shore',()=>{
 const x=shore.reduce((s,p)=>s+p[0],0)/shore.length,z=shore.reduce((s,p)=>s+p[1],0)/shore.length;
 assert.equal(waterReview([route([x-3000,z],[x+3000,z])]).shoreGap,0);
 assert.equal(waterReview([route([x,z],[x+5,z])]).shoreGap,0);
 assert.ok(waterReview([route([x-3000,z],[x-2000,z])]).shoreGap>0);
 assert.equal(waterReview([]).shoreGap,Infinity)
});
test('Count each registered square only once across lines and ignore empty routes',()=>{
 const [i,j]=cells[0],x=i*250,z=j*250;
 const t=route([x+5,z+5],[x+245,z+245]);
 assert.equal(waterReview([t,t]).touched.size,1);
 assert.equal(waterReview([]).touched.size,0)
});
const layer=(...items)=>({type:'FeatureCollection',features:items.map(geometry=>({type:'Feature',geometry}))});
test('Pump separation is measured to the segment and pipe intersections are counted once per line',()=>{
 const assets=readAssets(layer({type:'Point',coordinates:[153.405,-27.4981]},
   {type:'LineString',coordinates:[[153.406,-27.499],[153.406,-27.497]]}));
 const t=route([0,0],[300,0]);
 const {pumpGap,pipeHits}=waterReview([t,t],assets);
 assert.equal(pipeHits,1);assert.ok(Math.abs(pumpGap-11.12)<.01);
 assert.equal(waterReview([route([0,0],[20,0])],assets).pipeHits,0)
});
test('Reject invalid or out-of-area assets without partial results',()=>{
 for(const g of [{type:'Point',coordinates:[-27,153]},{type:'LineString',coordinates:[[153.405,-27.498]]},
   {type:'Polygon',coordinates:[]},{type:'Point',coordinates:[null,null]}])assert.throws(()=>readAssets(layer(g)));
 assert.throws(()=>readAssets(layer()))
});

test('Removing an imported plan clears pipe and pump results',()=>{
 const result=waterReview([route([0,0],[500,0])],null);
 assert.equal(result.pipeHits,0);
 assert.equal(result.pumpGap,Infinity);
 assert.ok(Number.isFinite(result.shoreGap))
});
