const {test}=require('node:test');
const assert=require('node:assert/strict');
const {initial,encode,concept}=require('../public/tunnel-concept.js');
const {readHash,shareHash}=require('../public/tunnel-links.js');
const {pack,access,options}=require('../public/smbi-corridor.js');
const {split,blank,addNode,end,measure,merge,validate,connect}=require('../public/smbi-network.js');
test('Compressed links, existing links and local snapshots retain full precision',async()=>{
 const p=initial();p.title='Island 🚇';p.lines[0].points[0].lat=-27.49288892000243;
 const fresh=await shareHash(p),old=encode(p);
 assert.ok(fresh.length<old.length);
 for(const hash of [fresh,'route='+old,'local=1122334455667788'])
   assert.deepEqual(await readHash(hash,{getItem:()=>JSON.stringify(p)}),concept(p));
 await assert.rejects(readHash(fresh.slice(0,-5)));
 await assert.rejects(readHash('local=1122334455667788',{getItem:()=>null}))
});
test('Split interpolates shared elevations and preserves lengths, services and unique edges',()=>{
 const net=blank(),start=addNode(net,153.36,-27.64,-6,'Start'),finish=addNode(net,153.38,-27.645,-9,'Finish');
 const e=connect(net,start.id,finish.id),total=()=>net.edges.reduce((s,l)=>measure(net,l).length+s,0);
 e.section={scenario:'wet',crew:false,robot:400,bore:1.5,cut:1.8,gap:25,wall:45,items:options('wet').map(o=>[o.id,o.od,o.count])};
 const before=total(),n=split(net,e,.25);
 assert.equal(n.z,-6.75);assert.ok(Math.abs(before-total())<1e-6);
 assert.deepEqual(net.edges.at(-1).section,e.section);
 assert.equal(connect(net,n.id,e.a),undefined);
 n.devices=['Pump'];merge(net,n.id,e.a);
 assert.ok(end(net,e.a).devices.includes('Pump'));
 assert.deepEqual(validate(JSON.parse(JSON.stringify(net))),net);
 net.edges[0].a='bad';assert.throws(()=>validate(net))
});
test('Service dimensions and robot or crew clearances for all arrangements',()=>{
 const all=options('all');
 assert.equal(all.find(o=>o.name==='Stormwater').od,343);
 assert.equal(all.find(o=>o.name==='Grid feeder').od,140.9);
 assert.equal(pack(all,1500,400,25,45).list.length,22);
 assert.equal(pack(all,1500,access(true,400,25).diameter,25,45).fits,false);
 assert.ok(pack([],300,0,0,0).fits);
 for(const scenario of ['dry','wet','gas','all'])for(const crew of [true,false]){
   const lanes=access(crew,400,25),p=pack(options(scenario),3000,lanes.diameter,25,45);
   assert.ok(p.fits);
   for(const a of p.list){
     assert.ok(Math.hypot(a.x,a.y)+a.r<=p.radius-45+1e-6);
     assert.ok(Math.hypot(a.x,a.y)-a.r>=lanes.diameter/2+25-1e-6);
     for(const b of p.list)if(a!==b)assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>=a.r+b.r+25-1e-6)
   }
 }
});

test('Street network matches source vertices and nearest address projections',()=>{
 const {streets,segments,branches}=require('../public/smbi-coverage.js');
 const net=validate(streets(require('../public/smbi-roads.json')));
 const spans=segments(net),dots=branches(spans,require('../public/smbi-points.json'));
 assert.equal(dots.length,16786);assert.equal(dots.filter(d=>d.distance<=40).length,14090);
 assert.equal(spans.length,2490);
 assert.ok(dots.every(d=>d.t>=0&&d.t<=1&&Number.isFinite(d.distance)));
 assert.deepEqual(branches([],[[153.38,-27.64]]),[])
});
