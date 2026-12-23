const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {trace}=require('../public/tunnel-plan.js');
const {straddieStart}=require('../public/straddie-start.js');
const {junctionGraph}=require('../public/junction-model.js');
const {programme,progress,cuttingDay,loopCheck,fleetTrial}=require('../public/stage-model.js');
const {supply,yardInputs,cutLoop,readPilot,launchOrder,yardHref}=require('../public/loop-supply.js');
const map=straddieStart(),line=map.lines.find(l=>l.name==='Dunwich');
const r=trace(T,line);
const g=junctionGraph([{...r,name:line.name,points:r.anchors.map((a,i)=>({...a,name:line.points[i].name}))}]);
const home=g.stops.find(s=>s.name.startsWith('Mallon'));
const plan=programme(g,[],home,'demand'),d=yardInputs(plan.length,map.dig);
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,[a,b].join(' vs '));
test('Studio returns to the selected Mallon site with the exact order and isolated pilot settings',()=>{
 const order=launchOrder(supply(d,1,12));
 const store={
   'mallon.loop.pilot':JSON.stringify({...d,bays:6}),
   'mallon.south.pilot':JSON.stringify({...d,bays:2}),
   'mallon.south.v1.':JSON.stringify({pilot:[{d:{...d,bays:4}}],chosen:[0]})
 };
 const storage={getItem:key=>store[key]};
 for(const south of [false,true]){
   assert.equal(readPilot(storage,south).bays,south?2:6);
   for(const mode of [undefined,'forward','reverse']){
     const url=new URL(yardHref(south,order,mode),'https://example.test/');
     assert.equal(url.pathname,'/mallon-yard.html');
     assert.equal(url.searchParams.get('site'),south?'south':null);
     assert.equal(url.searchParams.get('view'),mode?'launch':null);
     assert.equal(url.searchParams.get('drive'),mode??null);
     assert.equal(url.hash.slice(1),String(order))
   }
 }
 delete store['mallon.south.pilot'];
 assert.equal(readPilot(storage,true).bays,4);
 delete store['mallon.south.v1.'];
 assert.equal(readPilot(storage,true),null);
 assert.equal(yardHref(false),'mallon-yard.html');
 assert.equal(yardHref(true),'mallon-yard.html?site=south')
});
test('The selected pilot supplies plant settings, the drawing supplies the ring order',()=>{
 const saved={...d,batchRate:3,metres:700,width:2,advance:1};
 const store={getItem:key=>key==='mallon.shared.v1.'?JSON.stringify({pilot:[{d:saved}],chosen:[0]}):null};
 const fromYard=yardInputs(plan.length,map.dig,readPilot(store));
 assert.equal(fromYard.batchRate,3);
 assert.equal(fromYard.metres,plan.length);
 const s=supply(fromYard,1,12);
 assert.equal(s.p.rings,Math.ceil(plan.length/2));
 near(s.end,supply({...fromYard,advance:200},1,12).end);
 assert.ok(s.end>supply({...fromYard,batchRate:8},1,12).end);
});
test('Every metre needs a complete installed ring and two drives share the wet belt',()=>{
 const one=supply(d,1,12),pair=supply(d,2,12);
 near(one.end,pair.end);
 assert.equal(pair.p.rings,2218);
 assert.equal(pair.p.rings*pair.p.pieces,13308);
 assert.equal(pair.at(0).installed,0);
 assert.ok(pair.at(1).counts.every(n=>n>0));
 assert.ok(pair.end>=pair.p.wet*plan.length/d.wetRate*60);
 for(let day=0;day<=pair.days;day++){
   const a=pair.at(day);
   near(a.metres,a.installed*pair.p.width);
   assert.ok(a.stored>=0&&a.stored<=d.bays*3);
   assert.ok(a.ready>=a.installed+a.stored)
 }
});
test('Casting ahead separates preparation, running time and the first pour clock',()=>{
 const fast={...d,wetRate:200};
 const now=supply(fast,2,12),batch=supply(fast,2,12,1200),all=supply(fast,2,12,now.p.rings);
 assert.ok(batch.first>now.first);
 assert.ok(batch.end-batch.first<now.end-now.first);
 assert.ok(batch.waiting<now.waiting);
 assert.ok(all.end>now.end);
 assert.equal(all.extra,all.p.rings-d.bays*3);
 assert.equal(all.at(Math.floor(all.first/1440)).metres,0);
 assert.ok(supply(fast,1,60).end>supply(fast,2,60).end);
 assert.ok(supply({...d,workDays:5,hours:10},2,12).end>now.end);
 assert.ok(supply({...d,cutRate:.5},1,12).days>now.days);
 assert.throws(()=>supply({...d,wetRate:0},2,12));
 assert.throws(()=>supply({...d,batchRate:0},1,12));
});
test('Either direction or both can start at Mallon and meet inside a section',()=>{
 for(const [n,reverse] of [[1,true],[1,false],[2,false]]){
   const run=supply(d,n,12),clock=cutLoop(plan,run,reverse);
   assert.equal(clock.directed[0].from,home);
   if(n===1)assert.equal(clock.directed[0].to.name,reverse?'Yuli-Moopi':'QUAMPI');
   else assert.ok(clock.directed.some(t=>t.meet));
   for(let day=0;day<=run.days;day++){
     const state=clock.progress(day);
     const sum=[...state.opened].reduce((v,b)=>v+b.length,0);
     near(sum+state.partials.reduce((v,p)=>v+p.to-p.from,0),state.metres);
     assert.equal(loopCheck(g,state.opened),day===run.days);
     if(state.next)assert.ok(state.next.day>day)
   }
 }
});
test('Island expansion inherits loop completion and the fleet respects shared supply',()=>{
 const s=supply(d,2,12);
 const full={...plan,length:plan.length+500,pilotDays:s.days};
 assert.equal(cuttingDay(full,plan.length,s.average),s.days);
 near(progress(full,s.days,s.average).metres,plan.length);
 near(progress(full,s.days+1,s.average).metres,plan.length+s.average);
 const cap=fleetTrial(1e5,5,40,4,2,250,2,45);
 assert.equal(cap.timeline[0],63*40+187*45);
});

test('Studio sends the active order and the shared yard limits to the launch preview',()=>{
 for(const n of [1,2]){
   const run=supply({...d,bays:5,width:1.524,wetRate:87},n,12,100);
   const url=launchOrder(run);
   assert.equal(+url.get('machines'),n);
   assert.equal(+url.get('metres'),plan.length);
   assert.equal(+url.get('pitch'),1.524);
   assert.equal(+url.get('bays'),5);
   assert.equal(+url.get('wetRate'),87);
   assert.equal(+url.get('reserve'),15);
   assert.equal(url.has('offset'),false);
   assert.equal(url.has('advance'),false)
 }
});
