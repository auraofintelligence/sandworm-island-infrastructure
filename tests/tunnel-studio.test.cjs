'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {example,valid,local,lonLat,projection,trace,nearest}=require('../public/tunnel-plan.js');
function close(a,b,tolerance=1e-6){assert.ok(Math.abs(a-b)<tolerance,a+' vs '+b)}

test('A tilted map and depth handles project back to the same geographic point',()=>{
 for(const pos of [[153.40314,-27.49356],[153.44113,-27.40139],[153.43227,-27.72944]]){
   const [x,z]=local(pos);
   for(const pitch of [0,.7,1.22])for(const yaw of [-2.8,0,1.1])for(const d of [0,25]){
     const v=projection(454,-175,740,520,.48,yaw,pitch,6);
     const [lon,lat]=lonLat(v.ground(...v.screen(x,z,d),d));
     close(lon,pos[0]);close(lat,pos[1])
   }
 }
});
test('Curve, playback and depth profile agree at control points and loop closure',()=>{
 const draft=example(),r=trace(T,draft);
 assert.equal((r.length/1000).toFixed(2),'3.33');
 assert.equal(draft.points.length,10);
 assert.deepEqual(draft.points.filter(p=>p.name).map(p=>p.name),['One Mile','Yuli-Moopi','Mallon Street Park & Ride','QUAMPI','Junner Street','Sandy Screen']);
 for(const anchor of r.anchors){
   const p=r.sample(anchor.at);
   for(const key of ['x','z','d'])close(p[key],anchor[key])
 }
 for(const key of ['x','z','d'])close(r.sample(0)[key],r.sample(r.length)[key]);
 for(const p of r.path){
   const a=r.anchors[p.part].d,b=r.anchors[(p.part+1)%r.anchors.length].d;
   assert.ok(p.d>=Math.min(a,b)&&p.d<=Math.max(a,b))
 }
});
test('Insert on the closing span via the visible tube or its surface trace',()=>{
 const r=trace(T,example()),v=projection(0,0,650,500,.5,-.4,.8,6);
 const sample=r.sample(r.length-149);
 for(const below of [true,false]){
   const hit=nearest(r.path,v.screen,...v.screen(sample.x,sample.z,below?sample.d:0),below);
   assert.equal(hit.index,r.anchors.length);close(hit.distance,0);
   for(const key of ['x','z','d'])close(hit.point[key],sample[key])
 }
});
test('An empty route, a single point and an open two-stop line work',()=>{
 const draft=example();draft.loop=false;
 draft.points.length=2;
 const r=trace(T,draft);
 assert.ok(r.length>0);close(r.sample(r.length).x,r.anchors[1].x);
 for(const n of [1,0]){
   draft.points.length=n;const empty=trace(T,draft);
   assert.equal(empty.length,0);assert.equal(empty.path.length,0);assert.equal(empty.anchors.length,n)
 }
});
test('Only valid local route drafts can be restored',()=>{
 const draft=example();assert.ok(valid(JSON.parse(JSON.stringify(draft))));
 for(const value of [{lat:null},{depth:0},{lon:-27.5},{name:123},{depth:500}]){
   assert.ok(!valid({...draft,points:[{...draft.points[0],...value}]}))
 }
 assert.ok(!valid(null));assert.ok(!valid({loop:true,points:[]}))
});

const {concept,loadDraft,initial,encode,decode,takeoff}=require('../public/tunnel-concept.js');
test('A previous single-line draft opens as drawn, without rewriting it',()=>{
 const data=example();data.points[0].lon+=.002;data.points[1].name='My stop';data.loop=false;
 const old=JSON.stringify(data),draft=loadDraft({getItem:k=>k.endsWith('v1')?old:null});
 assert.deepEqual(draft.lines[0].points,data.points);assert.equal(draft.lines[0].loop,false);
 assert.equal(draft.lines.length,1)
});
test('Sharing preserves multiple coloured lines, coordinates, depths, map and material choices',()=>{
 const model=initial();
 model.lines.push({...example(),colour:'#ed428a',name:'Inland → North',loop:false});
 model.lines[1].points[1].lat=-27.494814367891;
 model.active=1;model.dig={diameter:4.5,yield:70,all:false};model.view.sat=false;model.view.speed=3;
 model.title='Test & compare 🌏';
 const token=encode(model);assert.match(token,/^[\w-]+$/);
 const copy=decode(token);assert.deepEqual(copy,model);assert.deepEqual(concept(JSON.parse(JSON.stringify(model))),model);
 copy.lines[0].points.pop();assert.equal(model.lines[0].points.length,10)
});
test('Reject invalid files or links before changing the open route',()=>{
 const x=initial();
 for(const value of [null,{...x,version:3},{...x,active:-1},{...x,lines:[]},{...x,lines:[{...x.lines[0],colour:'red'}]},
  {...x,dig:{diameter:4,yield:150,all:true}},{...x,view:{...x.view,exag:0}}]){
   assert.throws(()=>concept(value))
 }
 assert.throws(()=>decode('bad!'));assert.throws(()=>decode(encode(x).slice(0,-4)))
});
test('Spoil quantities use true 3D length, circular cut and adjustable usable percentage',()=>{
 const input=trace(T,example()).length,values=takeoff(input,{diameter:4.5,yield:30});
 close(values.gross,input*Math.PI*2.25**2);close(values.usable,values.gross*.30);close(values.rest+values.usable,values.gross);
 close(takeoff(input,{diameter:2,yield:0}).usable,0);
 close(takeoff(input,{diameter:2,yield:100}).rest,0)
});
