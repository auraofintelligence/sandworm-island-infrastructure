const {test}=require('node:test');
const assert=require('node:assert/strict');
const {example,examples,validModel,layout,describeModel,maxStrip}=require('../public/station-layout.js');
const {newStation,stationReference,exportDesign,parseDesign,asMarkdown}=require('../public/station-design.js');

test('Each example round-trips independently of the optional map sketch',()=>{
 const ref=stationReference('Trial route',{ports:[{line:'Island loop',datum:'mean sea level',lat:-27.495,lon:153.401,levelM:-25}]});
 for(const kind of ['dune','tide','grove']){
   const d=newStation('Straddie','Junner Street');
   d.model3d=example(kind);
   const copy=parseDesign(JSON.stringify(exportDesign(d,'',ref)));
   assert.deepEqual(copy.model3d,d.model3d);
   assert.deepEqual(copy.mapSketch,ref);
   assert.match(asMarkdown(copy),/-25 m relative to mean sea level/);
   const plain=exportDesign(copy,'');
   assert.deepEqual(plain,d);
   const md=asMarkdown(plain);
   assert.ok(md.includes(examples[kind].name));
   assert.ok(describeModel(d.model3d).every(row=>md.includes(row)));
   assert.match(md,/12 m drop.*illustrative.*no site assessment/);
   for(const text of [md,JSON.stringify(plain)]){
     assert.doesNotMatch(text,/Trial route|Island loop|153\.401|mean sea level|mapSketch|levelM/);
   }
   plain.model3d.keep=0;
   assert.deepEqual(copy.model3d,d.model3d);
 }
});

test('Old designs and individual spaces work without a whole-station model',()=>{
 const d=newStation('SMBI','Russell');
 assert.deepEqual(parseDesign(JSON.stringify(d)),d);
 assert.doesNotMatch(asMarkdown(d),/3D station sketch|12 m drop/);
 d.model3d=example();
 for(const unit of d.units){
   const part=exportDesign(d,unit.id);
   assert.ok(!Object.hasOwn(part,'model3d'));
   assert.deepEqual(part.units,[unit]);
   assert.doesNotMatch(asMarkdown(part),/3D station sketch|12 m drop/);
   assert.deepEqual(parseDesign(JSON.stringify(part)),part);
   assert.deepEqual(parseDesign(JSON.stringify({...part,model3d:example()})),part);
 }
 assert.deepEqual(d.model3d,example());
});

test('Custom dimensions change the reserved spaces without changing the original settings',()=>{
 const model={...example(),width:25,depth:17,keep:5,length:31,room:4};
 const {groundM2,openM2,lowerM2}=layout(model);
 assert.deepEqual([groundM2,openM2,lowerM2],[425,85,42]);
 const d=Object.assign(newStation('SMBI','Russell'),{model3d:model});
 assert.match(asMarkdown(d),/5 × 17 m \(85 m²\)/);
 assert.match(asMarkdown(d),/10\.5 × 4 m \(42 m²\)/);
 model.keep=1;model.room=0;
 assert.match(asMarkdown(d),/No extra bay/);
 assert.match(asMarkdown(d),/above ground · Open\. Underground · Open/);
 assert.equal(model.above,'both');
 assert.equal(model.below,'art');
});

test('Only valid dimensions and known uses can open as a 3D station',()=>{
 const d=newStation('SMBI','Russell');
 assert.ok(validModel({...example(),width:16,keep:maxStrip(16),room:0}));
 for(const change of [{width:15},{depth:39},{keep:-1},{keep:maxStrip(30)+1},{length:23},
   {length:55},{length:'41'},{room:3.5},{room:13},{above:'constructor'},{below:'unknown'},{kind:'__proto__'}]){
   d.model3d={...example(),...change};
   assert.equal(validModel(d.model3d),false);
   assert.throws(()=>layout(d.model3d));
   assert.throws(()=>parseDesign(JSON.stringify(d)));
   assert.throws(()=>exportDesign(d,''));
 }
});
