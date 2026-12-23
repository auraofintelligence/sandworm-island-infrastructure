const {test}=require('node:test');
const assert=require('node:assert/strict');
const {borerCapacity,borerDefaults}=require('../public/borer-capacity.js');
const {supply}=require('../public/loop-supply.js');
const {linerOrder}=require('../public/mallon-production.js');

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8*Math.max(1,Math.abs(b)),a+' vs '+b);

test('three miles in 30 days belongs to a pair of independent drives',()=>{
 const b=borerCapacity({yards:4});
 close(b.pace,80.4672);
 close(b.theoretical*30,4828.032);
 close(b.rate,b.theoretical);
 close(b.days,30);
 assert.equal(b.bottleneck,'Boring machines');
 const one=borerCapacity({yards:4,machines:32,drives:1});
 assert.equal(one.active,1);
 assert.equal(one.bottleneck,'Available drives');
 close(one.days,60);
 close(one.shared,b.shared);
 close(one.rate,b.rate/2);
});

test('wet return limits one Mallon yard and extra machines need extra supply',()=>{
 const base=borerCapacity(),solo=borerCapacity({machines:1});
 assert.equal(base.bottleneck,'Wet return');
 assert.equal(base.usefulPerYard,1);
 close(base.rate,solo.rate);
 close(base.wetTonnes,base.days*24*base.wetRate);
 close(base.days,106.64795997067809);
 const twin=borerCapacity({yards:2});
 close(twin.shared,2*base.shared);
 close(twin.rate,2*base.rate);
 close(twin.days,base.days/2);
 assert.equal(twin.rings,base.rings);
 assert.equal(twin.dryTonnes,base.dryTonnes);
});

test('steady-state limits match the full Mallon order and bound its actual schedule',()=>{
 const b=borerCapacity({metres:3380,wetRate:120});
 const order=linerOrder({metres:b.metres,diameter:b.diameter,lead:20,wetRate:b.wetRate,washRate:b.washRate});
 const run=supply(order,1,b.install);
 assert.equal(b.rings,run.p.rings);
 assert.equal(b.bays,order.bays);
 assert.equal(b.limits.length,run.limits.length-1);
 assert.ok(b.days<run.end/1440);
 for(const [name,rings] of run.limits){
   const rate=name==='Ring installation'?b.installRate:b.limits.find(l=>l.name===name).rate;
   close(rate,rings*run.p.width);
 }
 assert.equal(b.bottleneck,'Moulds & curing');
 assert.equal(borerCapacity({wetRate:120,bays:10}).bottleneck,'Mixer');
 assert.equal(borerCapacity({washRate:30}).bottleneck,'Washing and sorting');
 assert.ok(borerCapacity({cureHours:12}).rate<b.rate);
});

test('installation is per machine and cannot throttle the independent yard rating',()=>{
 // Longer rings mean fewer lifts, so moulds now hold up the yard before the hoist.
 const plant={wetRate:240,washRate:240,bays:18,batchRate:30};
 const normal=borerCapacity(plant);
 assert.equal(normal.bottleneck,'Moulds & curing');
 assert.equal(normal.usefulPerYard,2);
 const single=borerCapacity({...plant,machines:1,install:30});
 const pair=borerCapacity({...plant,install:30});
 assert.equal(pair.bottleneck,'Ring installation');
 close(pair.yardRate,normal.yardRate);
 close(pair.rate,single.rate*2);
 close(pair.rate,2*1440*pair.width/30);
 close(pair.rate,borerCapacity({...plant,install:30,yards:32}).rate);
 assert.equal(pair.usefulPerYard,3);
});

test('cut mass and annulus use diameter squared, wet mass includes added water exactly once',()=>{
 for(const diameter of [1,1.5,3,4.2672,4.5]){
   const b=borerCapacity({metres:128008.13,diameter,machines:32,drives:32,yards:32});
   assert.ok(b.rings>80000);
   assert.equal(b.rings,Math.ceil(b.metres/1.524));
   assert.equal(b.pieces,b.rings*6);
   close(b.rings*b.width,b.metres);
   close(b.dryTonnes,Math.PI*(diameter/2)**2*b.metres*1.6);
   close(b.wetTonnes,b.dryTonnes*1.25);
   close(b.scale,Math.min(1,diameter/4.2672));
   assert.ok(b.inner>0&&b.inner<b.outer&&b.outer<diameter);
   close(b.linerVolume,b.metres*Math.PI*(b.outer**2-b.inner**2)/4);
   close(b.days*b.rate,b.metres);
 }
});

test('reject impossible counts, missing rates and out-of-fleet bores',()=>{
 for(const key of Object.keys(borerDefaults)){
   for(const value of [NaN,Infinity,0,-1,null,'2'])assert.throws(()=>borerCapacity({[key]:value}),RangeError);
 }
 for(const key of ['drives','yards','machines','bays']){
   for(const value of [1.5,33])assert.throws(()=>borerCapacity({[key]:value}),RangeError);
 }
 for(const diameter of [.99,4.51])assert.throws(()=>borerCapacity({diameter}),RangeError);
 assert.throws(()=>borerCapacity({bays:23}),RangeError);
});
