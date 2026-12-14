const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {trace}=require('../public/tunnel-plan.js');
const {straddieStart}=require('../public/straddie-start.js');
const {junctionGraph,compare}=require('../public/junction-model.js');
const M=require('../public/stage-model.js');
const {roadLinks}=require('../public/stage-roads.js');
global.window={};
require('../public/gumpi-geography.js');
const geo=window.GumpiGeography;
delete global.window;
const map=straddieStart();
const graph=junctionGraph(map.lines.map(l=>{
 const r=trace(T,l);
 return {...r,name:l.name,points:r.anchors.map((p,i)=>({...p,name:l.points[i].name}))}
}));
const demand=M.exampleTrips(graph,30000),yard=graph.stops.find(s=>s.name.startsWith('Mallon'));
const plan=M.programme(graph,demand,yard,'demand');
const adder=graph.stops.find(s=>s.name.startsWith('Adder Rock West'));
const vote={lines:[1,4],stations:[adder.id,graph.origin.id],east:50,north:0};
const priorities=M.tally([vote]);
test('Ranked votes tally separately, ties retain the map and shared station edits move every line together',()=>{
 const tie=M.tally([vote,{lines:[4,1],stations:[adder.id],east:0}]);
 assert.deepEqual(tie.lines,[[1,5],[4,5]]);
 assert.equal(tie.shifts.size,0);
 const revised=M.refined(T,graph,map.lines,priorities.shifts);
 assert.equal(revised.stops.length,graph.stops.length);
 for(const [i,p] of adder.ports){
   assert.ok(Math.abs(revised.stops[adder.id].ports.get(i).point.x-p.point.x-50)<1e-6)
 }
 assert.deepEqual(map,straddieStart());
 assert.deepEqual(M.exampleTrips(revised,30000).map(t=>[t.from.id,t.to.id,t.n,t.t]),demand.map(t=>[t.from.id,t.to.id,t.n,t.t]))
});
test('Line and station votes change the order without inventing or omitting tunnel length',()=>{
 const days=[];
 for(const rule of ['lines','stations','short','demand']){
   const p=M.programme(graph,demand,yard,rule,priorities);
   assert.equal(p.excluded,0);assert.equal(new Set(p.steps.map(s=>s.block)).size,graph.blocks.length);
   assert.ok(Math.abs(p.length-graph.lines.reduce((n,l)=>n+l.length,0))<1e-6);
   const reached=new Set([yard]);
   for(const s of p.steps){assert.ok(reached.has(s.from));reached.add(s.to)}
   days.push(p.steps.find(s=>s.to===adder).end)
 }
 assert.ok(days[1]<days[0])
});
test('Only completed sections connect a trip. The stage junction test gets the same bookings',()=>{
 const first=plan.steps[0].end;
 assert.equal(M.progress(plan,first-.01,1).opened.size,0);
 assert.equal(M.progress(plan,first,1).opened.size,1);
 const {opened}=M.progress(plan,365,20);
 const result=M.reachable(graph,demand,opened);
 for(const wave of result.waves){
   assert.equal(wave.requested,3000);
   for(const t of wave.trips)if(t.route)assert.ok(t.route.every(e=>opened.has(e.block)))
 }
 const active=M.openGraph(graph,opened),days=[[],result.bookings];
 const testRun=compare(active,undefined,[],days);
 assert.equal(testRun.mix.peak.total.passengers,result.waves.reduce((n,w)=>n+w.connected,0));
 assert.equal(testRun.mix.normal.total.passengers,0)
});
test('Surface mode counts each traveller once and only sends tunnel movements to junctions',()=>{
 const roads=roadLinks(graph,geo);
 for(const day of [0,365,7000]){
   const {opened}=M.progress(plan,day,20);
   const plain=M.reachable(graph,demand,opened),dual=M.reachable(graph,demand,opened,roads);
   for(const [i,w] of dual.waves.entries()){
     assert.equal(w.tunnel,plain.waves[i].connected);
     assert.equal(w.connected,w.tunnel+w.mixed+w.road);
     assert.ok(w.connected<=w.requested);
     if(day===7000)assert.equal(w.tunnel,w.requested);
     if(!day)assert.equal(w.connected,w.road)
   }
   if(day===365)assert.ok(dual.waves[0].mixed&&dual.waves[0].road);
   assert.equal(dual.bookings.reduce((n,t)=>n+t.n,0),dual.waves.reduce((n,w)=>n+w.mixed+w.tunnel,0))
 }
});
test('A track, footpath or disconnected street never completes a surface journey',()=>{
 const a={x:0,z:0,edges:[]},b={x:600,z:0,edges:[]};
 const {lonLat}=require('../public/tunnel-plan.js');
 const road=(kind,x,y)=>['',kind,[lonLat([x,0]),lonLat([y,0])]];
 const island={roads:[road('secondary',0,150),road('secondary',450,600),road('track',150,450),road('footway',150,450)]};
 const links=roadLinks({stops:[a,b]},{town:{roads:[]},island});
 assert.equal(links.paths.get(a).size,0)
});
test('Excavation, recovery, release limit and all six allocations conserve volume',()=>{
 for(const cap of [0,250,99999])for(const shares of [[],[10,10,5,5,10,40],[20,10,30,15,10,15]]){
   const m=M.ledger(7300,map.dig,365,cap,shares);
   assert.ok(m.available<=cap*365);
   assert.ok(Math.abs(m.rest+m.stock+m.allocated.reduce((a,b)=>a+b,0)-m.gross)<1e-6)
 }
 assert.throws(()=>M.ledger(7300,map.dig,365,250,[100,1]),RangeError)
});

test('Every island strategy completes the Dunwich loop before any other line, including a remote first vote',()=>{
 const line=M.dunwichLine(graph.lines);
 const planned=graph.blocks.filter(b=>b.line===line);
 for(const rule of ['demand','short','lines','stations']){
   const p=M.programme(graph,demand,yard,rule,priorities);
   let here=yard;
   for(const step of p.steps.slice(0,planned.length)){
     assert.equal(step.block.line,line);
     assert.equal(step.from,here);
     here=step.to
   }
   assert.equal(here,yard);
   assert.ok(Math.abs(p.trialLength-line.length)<1e-6);
   const last=M.cuttingDay(p,p.trialLength,20);
   const before=M.progress(p,last-1,20),end=M.progress(p,last,20);
   assert.equal(M.loopCheck(graph,before.opened),false);
   assert.ok(M.loopCheck(graph,end.opened));
   assert.equal(end.opened.size,planned.length);
   assert.equal(end.partial,0);
   assert.notEqual(end.next.block.line,line);
   assert.equal(M.progress(p,last+1,20).metres,p.trialLength+20)
 }
});
test('The standalone pilot stops at the yard and an unclosed pilot cannot start expansion',()=>{
 const line=M.dunwichLine(graph.lines),local=junctionGraph([line]);
 const p=M.programme(local,[],local.stops.find(s=>s.name===yard.name),'demand');
 const finished=M.progress(p,M.cuttingDay(p,p.length,20),20);
 assert.equal(finished.next,undefined);
 assert.ok(M.loopCheck(local,finished.opened));
 const broken=junctionGraph([{...line,loop:false},...graph.lines.slice(1)]);
 const blocked=M.programme(broken,[],broken.origin,'stations',priorities);
 assert.equal(blocked.steps.length,0);
 assert.equal(blocked.unfinished,true)
});

test('Annual TBM output counts each size separately from machines on site',()=>{
 const rows=[{diameter:5,rate:2},{diameter:3.3,rate:3},{diameter:1,rate:0}];
 assert.deepEqual(M.workshopOutput(rows,5),{annual:5,total:25,bySize:[10,15,0]});
 assert.equal(M.workshopOutput([...rows,rows[0]],5),null);
 for(const rate of [-1,2.5,NaN])assert.equal(M.workshopOutput([{diameter:5,rate}],5),null);
 assert.equal(M.workshopOutput(rows,0),null)
});

test('Workshops supply separate parallel trials without changing the cut volume',()=>{
 const pilot=M.fleetTrial(3379,5,20,2,2,250,5);
 assert.equal(pilot.finish,147);
 assert.equal(M.fleetTrial(3379,5,20,0,2,250,5).finish,169);
 assert.equal(pilot.gross,3379*Math.PI*25/4);
 const mains=M.fleetTrial(208731,3.3,20,2,4,250,5);
 assert.deepEqual(mains.timeline,[7500,25000,45000,65000,85000]);
 assert.equal(mains.finish,null);
 assert.equal(mains.peak,4);
 assert.equal(M.fleetTrial(20,3,20,2,0,250,5),null)
});
