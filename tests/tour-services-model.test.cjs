const {test}=require('node:test');
const assert=require('node:assert/strict');
const {serviceMap,sewerComparison}=require('../public/tour-services-model.js');
const roads=require('../public/smbi-roads.json');
const points=require('../public/smbi-points.json');

test('Street proximity agrees with the four-island builder and leaves branches out of main lengths',()=>{
  const model=serviceMap(roads,points);
  assert.equal(model.limit,40);
  assert.equal(model.addresses,16786);
  assert.equal(model.near,14090);
  assert.equal(model.far,2696);
  assert.equal(model.km.toFixed(3),'208.731');
  assert.equal(model.branchKm.toFixed(3),'346.887');
  assert.deepEqual(model.islands.map(r=>[r.id,r.name,r.near,r.far]),[
    ['R','Russell',9052,2230],['M','Macleay',3938,365],['L','Lamb',843,65],['K','Karragarra',257,36]
  ]);
  for(const island of model.islands){
    assert.equal(island.points.length,island.addresses);
    assert.equal(island.points.filter(p=>p[2]).length,island.near);
    assert.ok(island.paths.length>0)
  }
});

test('Use only roads on the same island and do not count reversed street spans twice',()=>{
  const names=['Russell','Macleay','Lamb','Karragarra'];
  const trial=names.map((name,i)=>{
    const y=-27.6-i*.001;
    const path=[[153.38,y],[153.39,y]];
    return ['Road',name+' Island','Local',[path,[...path].reverse()]]
  });
  // Russell's trial address sits directly on Macleay's line, 111 m from its own.
  const addresses=names.map((name,i)=>[153.385,-27.6-Math.max(i,1)*.001,name[0]]);
  const strict=serviceMap(trial,addresses);
  assert.equal(strict.near,3);
  assert.ok(strict.km>3.9&&strict.km<4);
  assert.equal(strict.islands[0].points[0][2],false);
  const wider=serviceMap(trial,addresses,120);
  assert.equal(wider.near,4);
  assert.equal(wider.km,strict.km);
  assert.ok(wider.branchKm>.11&&wider.branchKm<.12);
  assert.throws(()=>serviceMap(trial,addresses,NaN),RangeError);
  assert.throws(()=>serviceMap(trial.slice(1),addresses),/Russell/)
});

test('Sewerage sensitivity changes only the loading on the paper’s 11,507 lots',()=>{
  assert.deepEqual(sewerComparison(),{
    lots:11507,rate:66000,loading:40,base:759462000,extra:303784800,total:1063246800,
    baseline:1063246800,delta:0,perLot:92400,deltaPerLot:0
  });
  const lower=sewerComparison(30);
  assert.equal(lower.delta,75946200);
  assert.equal(lower.deltaPerLot,6600);
  assert.equal(lower.total,987300600);
  assert.equal(sewerComparison(50).delta,-lower.delta);
  assert.equal(sewerComparison(0).delta,303784800);
  assert.equal(sewerComparison(39.9).deltaPerLot,66);
  for(const invalid of [-1,Infinity,NaN,112,1.23])assert.throws(()=>sewerComparison(invalid),RangeError)
});
