const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {trace}=require('../public/tunnel-plan.js');
const {network,lesson,control}=require('../public/island-dispatch.js');
const {camps,accessReport}=require('../public/beach-access.js');
function line(points){
 const route=trace(T,{points,loop:false});
 return {...route,points:route.anchors.map((a,i)=>({...a,name:points[i].name}))}
}
const beach=camps.map(c=>({...c,depth:14}));
test('Grouped stops reference all 15 inland access ends within 300 m',()=>{
 const groups=accessReport([line(beach)]);
 assert.equal(groups.length,14);
 assert.equal(groups.flatMap(c=>c.refs).filter(r=>r.label.startsWith('Track ')).length,15);
 assert.ok(groups.every(c=>c.best.max<300))
});
test('Interchanges connect across lines, keeping remote stops excluded',()=>{
 const g=network([line(beach.slice(0,3)),line(beach.slice(2,6)),line(beach.slice(-2))]);
 assert.equal(g.markers,9);assert.equal(g.stops.length,8);
 assert.equal(g.targets.length,5);assert.equal(g.unreachable.length,2)
});
test('A reversing section drains until the final pod clears',()=>{
 const b={queues:[[{since:0}],[{since:2}]],dir:0,phase:0,moving:[{dir:0}],next:0,switches:0};
 assert.equal(control(b,130,true,120),undefined);assert.equal(b.drain,true);
 b.moving=[];assert.equal(control(b,135,true,120).since,2);assert.equal(b.dir,1)
});
for(const pop of [2200,30000])test('Fleet conserves passengers and waste through a full lesson at '+pop,()=>{
 const g=network([line(beach.slice(0,5)),line(beach.slice(4))]);
 const l=lesson(g,pop),s=l.sim;
 for(let i=0;i<2400&&!l.finished();i++){
   l.advance(60);const a=s.status();
   assert.equal(a.aboard+a.waiting+s.delivered,s.arrivals);
   assert.equal(a.bins+a.carried+s.removed,s.waste);
   assert.ok(a.wasteBusy<=6&&a.busy<=160);
   for(const b of s.blocks.values())assert.ok(b.moving.every(v=>v.dir===b.dir))
 }
 assert.ok(l.finished());assert.equal(s.delivered,pop*.3);
 assert.equal(s.removed,pop*.02)
});
