const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createRun,advance,ledger,design,work}=require('../public/mallon-production.js');
const {pads,spine,placement}=require('../public/mallon-layout.js');
const {example,trace}=require('../public/tunnel-plan.js');
const T=require('../public/three.min.js');
const trial={metres:trace(T,example()).length,inner:4,outer:4.2672,diameter:4.2672,density:1.6,
 width:1,pieces:6,water:25,inSpeed:1,outSpeed:1.5,wetRate:60,lead:40,spacing:0,
 advance:45.72,bays:5,hours:24,workDays:7,machines:1,batchRate:6,pick:2,cureHours:8,cureArea:80,yield:90};
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b);
test('Full Dunwich order conserves sectors, mix and outbound tonnes until the final return',()=>{
 const s=createRun(trial),p=s.plan;
 assert.equal(p.rings,3326);assert.equal(p.bays,5);
 advance(s,Infinity);
 const a=ledger(s);
 assert.equal(s.done,p.rings);
 assert.equal(new Set(s.history.map(j=>j.id)).size,3326);
 assert.ok(s.history.every(j=>j.load>=j.ready&&j.ready-j.cure>479.9999&&j.finish>j.install&&j.arrival>j.finish));
 assert.equal(a.installed,19956);assert.equal(a.inTransit,0);
 near(a.volume,trial.metres*Math.PI*(trial.outer**2-trial.inner**2)/4);
 near(a.received,trial.metres*p.wet);assert.equal(a.energy,null);assert.ok(a.check);
});
test('Missing moisture or a stopped belt retains the waiting inventory and blocks cutting',()=>{
 for(const patch of [{water:null},{inSpeed:0},{outSpeed:0},{wetRate:0}]){
   const s=createRun({...trial,...patch});advance(s,Infinity);
   assert.equal(s.done,0);assert.equal(s.shipped,0);assert.ok(ledger(s).loaded>0);
   const ready=createRun({...trial,enableAt:s.t});advance(ready,s.t);
   assert.equal(ready.started,s.started);assert.ok(ready.shipped>0);
   near(ledger(s).volume,ledger(ready).volume)
 }
});
test('Partial shifts, weekends, two faces and intermediate events balance on replay',()=>{
 const d={...trial,hours:9,workDays:5.5,machines:2,metres:70.5,wetRate:12};
 const s=createRun(d);let count=0,last=0,wet=0;
 while(Number.isFinite(s.next)){
   advance(s,s.next);const a=ledger(s);
   assert.ok(a.check);assert.ok(a.received>=-1e-6);
   near(a.received+a.inTransit,a.wet);
   const clock=work(s.t,d);
   assert.ok(a.wet-wet<=(clock-last)/60*d.wetRate+1e-6);
   last=clock;wet=a.wet;
   assert.ok(++count<2000)
 }
 assert.equal(s.done,71);
 const r=createRun(d);advance(r,s.t);assert.deepEqual(ledger(r),ledger(s))
});
test('Energy uses set-km and wet tonne-km, excluding unmeasured electricity',()=>{
 const d={...trial,metres:3,basePower:0,inPower:2,outPower:.3,tariff:.2};
 const s=createRun(d);advance(s,Infinity);const a=ledger(s);
 near(a.setKm,.123);near(a.tonneKm,.123*s.plan.wet);
 near(a.cost,(a.setKm*2+a.tonneKm*.3)*.2)
});
test('One plant with additional mould banks fits the provisional pilot',()=>{
 const shape=spine(5);
 assert.equal(shape.beds.length,5);
 assert.equal(shape.area,63*44);
 assert.throws(()=>design({...trial,outer:5}));
 assert.equal(design({...trial,cureArea:0}).beds,0)
});

test('A shared mixer and hoist reserve only received stock, with no duplicate allocation',()=>{
 const d={...trial,metres:125,sandDose:1,bulk:1.5,paths:[49,49,59,59,69],returnLead:36};
 const s=createRun(d);
 assert.equal(s.active.length,1);
 assert.equal(s.reuse,0);near(s.imported,s.plan.volume);
 while(Number.isFinite(s.next)){
   advance(s,s.next);const a=ledger(s);
   assert.ok(s.active.filter(j=>j.stage==='load').length<=1);
   assert.ok(s.active.filter(j=>j.stage==='mix').length<=1);
   assert.ok(a.surplus>=-1e-6);
   near(a.received,a.waterOut+a.reject+s.reuse+a.surplus);
   near(s.reuse+s.imported,s.plan.volume*s.started);
 }
 assert.ok(s.reuse>0);
 assert.ok(ledger(s).overflow>0);
 assert.equal(s.history[0].distance,49);
 assert.equal(s.history[0].returnDistance,36)
});

const {comparison,cassette,pattern}=require('../public/mallon-production.js');
const {linerKit}=require('../public/mallon-liners.js');
const pilot={...trial,...comparison(),linerTrial:true,finishMin:10,reserve:6,paths:[49,49,59,59,69],returnLead:36,sandDose:1};
test('Separate section and piece comparisons conserve spoil and the clear opening',()=>{
 const [thin,regular,section]=[8,9,10].map(inches=>design({...pilot,...comparison(inches)}));
 near(regular.thickness,.2286);near(section.thickness,.254);
 near(regular.dry,thin.dry);near(section.dry,regular.dry);
 near(regular.volume*regular.rings,trial.metres*Math.PI*(2.0574**2-1.8288**2));
 assert.equal(regular.rings,3638);
 assert.equal(regular.parts.reduce((v,o)=>v+o.degrees,0),360);
 assert.equal(regular.parts.filter(o=>o.type==='A').length,2);
 assert.ok(regular.volume>thin.volume&&section.volume>regular.volume);
 assert.equal(pattern(trial)[0].degrees,60);
 const kit=linerKit(T,pilot,regular);
 for(const part of regular.parts){
   const g=kit.make(part,true,true);
   g.computeBoundingBox();
   near(g.boundingBox.max.z-g.boundingBox.min.z,regular.width);
   assert.ok(g.boundingBox.max.x*2<=regular.chord);
   for(const value of g.attributes.position.array)assert.ok(Number.isFinite(value))
 }
});
test('One finishing resource, finite roller positions and a start buffer conserve every piece',()=>{
 const s=createRun({...pilot,metres:65,finishMin:42,workDays:5,hours:10});
 let dispatched=false;
 while(Number.isFinite(s.next)){
   assert.ok(s.t<100000);
   advance(s,s.next);
   const a=ledger(s);assert.ok(a.check);
   const held=s.active.filter(j=>['load','waiting','seal','stock','feed'].includes(j.stage));
   assert.equal(held.length,new Set(held.map(j=>j.buffer*3+j.slot)).size);
   assert.ok(held.length<=s.plan.slots);
   assert.ok(s.active.filter(j=>j.stage==='seal').length<=1);
   if(!dispatched&&s.active.some(j=>j.stage==='feed')){
     assert.equal(a.stock,5*6);dispatched=true
   }
 }
 assert.ok(dispatched);assert.equal(s.done,s.plan.rings);
 for(const j of s.history){
   assert.ok(j.waiting<=j.seal&&j.stock<=j.feed&&j.feed<j.out);
   near(work(j.stock,s.d)-work(j.seal,s.d),42)
 }
});
test('Blocked dispatch fills all berths and stops. A short final order can still clear',()=>{
 const s=createRun({...pilot,inSpeed:0});advance(s,Infinity);
 assert.equal(s.shipped,0);assert.equal(ledger(s).stock,s.plan.slots*6);
 assert.throws(()=>design({...pilot,reserve:16}));
 const tiny=createRun({...pilot,metres:4.7});advance(tiny,Infinity);assert.equal(tiny.done,6)
});
test('The full pilot installs 21,828 pieces and returns its final wet load',()=>{
 const s=createRun(pilot);advance(s,Infinity);
 const a=ledger(s);
 assert.equal(s.done,3638);assert.equal(a.installed,21828);assert.equal(a.inTransit,0);
 near(a.recovered,s.reuse+a.surplus);near(a.received,s.plan.wet*pilot.metres);
 // Three pieces travel from each roller berth. Only the front stack
 // travels the extra saddle pitch as the empty rear bay indexes in.
 const handling=(2.53+5.03+s.plan.width+.14)/2;
 near(a.setKm,s.history.reduce((v,j)=>v+j.distance+handling,0)/1000)
});
test('Return cassette pays out two belt metres per metre advanced',()=>{
 assert.equal(cassette(0).left,24);
 assert.equal(cassette(24).left,0);assert.equal(cassette(24).changes,0);
 assert.equal(cassette(25).changes,1);assert.equal(cassette(25).left,23)
});

test('Assemble and advance the Three.js plant and handling rig for both trial types',()=>{
 const {equipment,face}=require('../public/mallon-equipment.js');
 const old=global.document;
 global.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})};
 try{
   for(const d of [trial,pilot]){
     const run=createRun(d),root=new T.Group(),kit=linerKit(T,d,run.plan);
     const paint=equipment(T,root,false,kit,d,run.plan);
     const rig=face(T,root,kit,d,run.plan);
     for(const at of [0,510,525,660,740,1440]){
       advance(run,at);paint(run);rig(run,1);
       root.updateMatrixWorld();
       root.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)))
     }
   }
 }finally{if(old===undefined)delete global.document;else global.document=old}
});
test('The heaviest lift uses the wide arc and cured density, independent of in-place sand',()=>{
 assert.equal(design(pilot).peakLift,null);
 const p=design({...pilot,curedDensity:2.23}),thin=design({...pilot,...comparison(8),curedDensity:2.23});
 near(p.peakLift,p.volume*2.23*67.5/360);near(p.setMass,p.volume*2.23);
 near(p.dry,thin.dry);assert.ok(thin.peakLift<p.peakLift)
});
test('Two-metre rings occupy longer mould rows and conserve the full loop volume',()=>{
 const s=createRun({...pilot,width:2});
 assert.equal(s.plan.rings,1663);assert.equal(s.plan.beds,2);
 assert.equal(design({...pilot,width:1.524}).rings,2183);
 advance(s,Infinity);assert.equal(s.done,1663);
 near(ledger(s).volume,pilot.metres*Math.PI*(pilot.outer**2-pilot.inner**2)/4)
});
