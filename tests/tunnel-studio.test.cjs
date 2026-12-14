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
test('Changing the closing bend depth keeps the whole surface route fixed above the tunnel',()=>{
 const plan=example(),before=trace(T,plan);
 const view=projection(0,0,400,450,.58,-.38,.75,6);
 assert.equal(plan.points.at(-1).depth,19);
 plan.points.at(-1).depth=42;
 const after=trace(T,plan);
 assert.notEqual(after.length,before.length);
 assert.equal(after.path.length,before.path.length);
 after.path.forEach(({x,z,d},i)=>{
   const top=view.screen(x,z),bottom=view.screen(x,z,d);
   assert.deepEqual(top,view.screen(before.path[i].x,before.path[i].z));
   close(top[0],bottom[0]);close(bottom[1]-top[1],.58*d*6*Math.sin(.75))
 })
});
test('Curve, playback and depth profile agree at control points and loop closure',()=>{
 const draft=example(),r=trace(T,draft);
 assert.equal((r.length/1000).toFixed(2),'3.33');
 assert.equal(draft.points.length,12);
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
 for(const value of [{lat:null},{depth:-301},{depth:0.1},{lon:-27.5},{name:123},{depth:500}]){
   assert.ok(!valid({...draft,points:[{...draft.points[0],...value}]}))
 }
 assert.ok(!valid(null));assert.ok(!valid({loop:true,points:[]}))
});

const {concept,loadDraft,initial,encode,decode,takeoff}=require('../public/tunnel-concept.js');
const {production}=require('../public/tunnel-concept.js');
test('Bend comparison measures horizontal radius and includes the closing join',()=>{
 const {tightestBend}=require('../public/tunnel-plan.js');
 const path=Array.from({length:61},(_,i)=>({x:150*Math.cos(i*Math.PI/30),z:150*Math.sin(i*Math.PI/30),d:i}));
 close(tightestBend({path,loop:true}),150);
 assert.equal(tightestBend({path:[{x:0,z:0},{x:1,z:0},{x:2,z:0}]}),Infinity);
 assert.equal(tightestBend({path:[{x:0,z:0},{x:1,z:0},{x:0,z:0}]}),0)
});
test('New drafts open top down with no offset or Junner lock',()=>{
 const model=initial();
 assert.equal(model.view.pitch,0);
 assert.equal(model.view.exag,1);
 const v=projection(0,0,400,450,.58,-.38,model.view.pitch,model.view.exag);
 for(const {x,z} of trace(T,model.lines[0]).path){
   for(const depth of [1,19,100])assert.deepEqual(v.screen(x,z),v.screen(x,z,depth))
 }
 assert.deepEqual(model.lines[0].points,example().points);
 const line=model.lines[0],old=trace(T,line);
 assert.equal(old.length.toFixed(0),'3326');
 line.points[8].lat+=.001;
 const moved=trace(T,decode(encode(model)).lines[0]);
 close(moved.sample(moved.anchors[8].at).z,old.anchors[8].z-111.19508,.001)
});
test('Old Junner drafts, files and links keep edited points but drop the rigid approaches',()=>{
 const expected=initial(),line=expected.lines[0];
 line.points[8].lat+=.00035;line.points[9].lon+=.00021;line.points[8].depth=34;
 const old=structuredClone(expected);old.lines[0].points[8].junner=true;
 const rows=JSON.parse(Buffer.from(encode(expected),'base64url').toString());
 rows[5][0][3][8].push(true);
 const token=Buffer.from(JSON.stringify(rows)).toString('base64url');
 const saved=JSON.stringify(old);
 const draft=loadDraft({getItem:key=>key.endsWith('v2')?saved:null});
 for(const model of [draft,concept(old),decode(token),decode(encode(old))])assert.deepEqual(model,expected);
 assert.deepEqual(trace(T,old.lines[0]).path,trace(T,line).path);
 assert.equal(JSON.stringify(old),saved);
});
test('Both Junner approaches accept ordinary bends and deleting them restores the line',()=>{
 const plan=example(),base=trace(T,plan),v=projection(0,0,400,450,.5,-.38,0,1);
 for(const index of [8,9]){
   const p=base.sample((base.anchors[index-1].at+base.anchors[index].at)/2);
   const hit=nearest(base.path,v.screen,...v.screen(p.x,p.z));
   assert.equal(hit.index,index);
   const [lon,lat]=lonLat([p.x+25,p.z]);
   plan.points.splice(index,0,{lon,lat,depth:33,name:''});
   const moved=trace(T,plan);
   close(moved.sample(moved.anchors[index].at).d,33);
   plan.points.splice(index,1);
   assert.deepEqual(trace(T,plan).path,base.path)
 }
 plan.points.splice(8,1);
 const removed=trace(T,plan);
 assert.equal(removed.anchors.length,11);
 assert.ok(removed.length<base.length);
 for(const a of removed.anchors)for(const key of ['x','z','d'])close(removed.sample(a.at)[key],a[key])
});
test('Excavation balances dry solids and energy at every distance without treating grade as recovery',()=>{
 const model=initial(),dig=model.dig={diameter:5,yield:50,all:true,density:1.6,advance:20,quartz:99,cutPower:10,prepPower:5,paving:60};
 assert.deepEqual(decode(encode(model)).dig,dig);
 for(const m of [0,100,3607.074]){
   const p=production(m,dig);
   close(p.gross,m*Math.PI*6.25);close(p.days,m/20);
   close(p.quartz,p.mass*.99);close(p.recovered,p.mass*.5);
   close(p.feed+p.storage+p.unallocated,p.mass);close(p.energy,p.gross*10+p.recovered*5)
 }
 const blank=production(100,{diameter:4,yield:50});
 assert.equal(blank.energy,null);assert.equal(blank.mass,null);
 const zero=production(100,{...dig,yield:0,prepPower:undefined});
 close(zero.energy,zero.cut);close(zero.unallocated,zero.mass);
 for(const invalid of [{density:-1},{advance:0},{quartz:101},{prepPower:Infinity},{cutPower:'10'},{paving:null}]){
   assert.throws(()=>concept({...model,dig:{...dig,...invalid}}))
 }
});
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
 copy.lines[0].points.pop();assert.equal(model.lines[0].points.length,12)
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

test('North-up Gumpi reference preserves all six markers and six white bends through tilt',()=>{
 const model=initial(),line=model.lines[0];
 assert.equal(model.view.turn,0);
 // Latest 1920 x 1032 reference. Calibrate to the Dunwich label and north-up scale.
 const [cx,cz]=local([153.40455,-27.49848]);
 const top=projection(cx,cz,1505,638,.47,0,0,1);
 const tilted=projection(cx,cz,1505,638,.47,0,.75,1);
 const target=[[1438,380],[1552,281],[1619,285],[1675,360],[1672,674],[1621,775],[1563,825],[1473,880],[1397,885],[1341,835],[1330,695],[1355,564]];
 assert.equal(line.points.length,target.length);
 trace(T,line).anchors.forEach(({x,z,d},i)=>{
   const [u,v]=top.screen(x,z,d);
   close(u,target[i][0],1);close(v,target[i][1],1);
   const [a,b]=tilted.ground(...tilted.screen(x,z,d),d);
   close(a,x);close(b,z)
 })
});

test('Nominal 14 ft cut, rate comparisons and simultaneous drives on a 57,253 m network',()=>{
 const {machine,schedule}=require('../public/tunnel-concept.js');
 const model=initial(),m=57253,dig=model.dig;
 close(dig.diameter,14*.3048);close(dig.advance,150*.3048);
 close(machine.low,100*.3048);close(machine.high,200*.3048);
 close(machine.target*7,1609.344);
 close(production(m,dig).gross,818793.0096409053);
 const one=schedule(m,dig);
 close(one.days,1252.2528433945756);close(one.elapsed,one.days);
 assert.equal(one.loose,null);assert.equal(one.dailyPower,null);
 Object.assign(dig,{machines:4,workDays:5,swell:20,density:1.6,cutPower:10});
 const many=schedule(m,dig);
 close(many.daily,4*one.daily);close(many.dryDaily,4*one.daily*1.6);
 close(many.days,one.days);close(many.elapsed,one.days*7/20);
 close(many.loose,818793.0096409053*1.2);
 close(many.dailyPower*24*many.days/4,production(m,dig).cut);
 assert.deepEqual(decode(encode(model)).dig,dig);
 for(const bad of [{machines:0},{machines:1.5},{workDays:8},{swell:-1},{diameter:4.26721}]){
   assert.throws(()=>concept({...model,dig:{...dig,...bad}}))
 }
});
