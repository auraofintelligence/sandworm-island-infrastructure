const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {straddieStart}=require('../public/straddie-start.js');
const {trace}=require('../public/tunnel-plan.js');
const {concept,encode,decode}=require('../public/tunnel-concept.js');
const {shareHash,readHash}=require('../public/tunnel-links.js');
const {junctionGraph,defaults,compare,manifest,run,lifecycle}=require('../public/junction-model.js');
function routes(map){
 return map.lines.map(l=>{
   const r=trace(T,l);
   return {...r,name:l.name,colour:l.colour,points:r.anchors.map((a,i)=>({...a,name:l.points[i].name}))}
 })
}
test('Ferry stops are jointly lowest. Trial heights above and at zero survive both share formats',async()=>{
 const map=straddieStart(),points=map.lines.flatMap(l=>l.points);
 assert.deepEqual(points.filter(p=>p.depth>=25).map(p=>p.name),['One Mile','Junner Street']);
 assert.equal(points.filter(p=>p.levelSet&&p.depth===25).length,2);
 points[2].depth=0;points[2].levelSet=true;points[3].depth=-43;
 for(const m of [concept(map),decode(encode(map)),await readHash(await shareHash(map))])assert.deepEqual(m,map);
 assert.equal(routes(map)[0].points[3].d,-43)
});
test('All ten interchanges keep the actual line ports and provisional level differences',()=>{
 const g=junctionGraph(routes(straddieStart()));
 assert.equal(g.hubs.length,10);
 assert.equal(g.hubs.find(h=>h.name==='Yuli-Moopi').span,6);
 assert.deepEqual([...g.stops.find(s=>s.name==='Fishermans Junction').lines],[4,8]);
 const access=g.stops.find(s=>s.name==='Adder Rock West · Beach Access');
 assert.deepEqual([...access.lines],[6,8]);
 const edge=access.edges.find(e=>e.to.name==='Fishermans Junction');
 assert.equal(Math.round(edge.block.length),2485);
 const m=g.hubs.find(h=>h.name.startsWith('Mallon'));
 assert.equal(m.span,8);
 assert.deepEqual(m.ports.map(p=>p.name),['Dunwich','Bummiera line','Airport line']);
 assert.equal(g.hubs.find(h=>h.name.endsWith('Gorge Walk')).ports.length,4)
});
test('Same parties reach every destination under all three designs. Junction counts include both directions',()=>{
 const g=junctionGraph(routes(straddieStart()));
 const result=compare(g);
 for(const [day,n] of [['normal',660],['peak',9000]]){
   for(const design of [result.change,result.merge,result.mix]){
     const d=design[day];
     assert.equal(d.total.passengers,n);
     assert.equal(d.rideSeconds,result.change[day].rideSeconds);
     assert.equal(d.affected,result.change[day].affected);
     let seconds=0,changes=0;
     for(const [id,site] of d.sites){
       assert.equal([...site.pairs.values()].reduce((a,b)=>a+b,0),site.passengers);
       if(design.design.get(id)==='change')changes+=site.passengers;
       seconds+=site.seconds
     }
     assert.equal(d.transfers,changes);
     assert.ok(Math.abs(d.total.seconds-seconds)<1e-5)
   }
 }
 assert.equal(result.mix.misses,0);
 assert.ok(result.mix.cost<result.merge.cost);
 assert.ok(result.change.misses>0);
 assert.ok([...result.mix.sites.values()].every(s=>s.used));
 assert.equal(result.merge.peak.transfers,0)
});
test('Merge contention is shared while transfers have separate departure queues',()=>{
 const graph={hubs:[{id:0}]};
 const changes=[{hub:0,at:0,gap:0,exit:1,from:0,to:1}];
 const party={t:0,n:8,travel:0,changes},other={...party,changes:[{...changes[0],exit:2}]};
 const calc=(mode,b)=>run(graph,[party,b],new Map([[0,mode]]),defaults).total;
 assert.equal(calc('merge',other).p95,24);
 assert.equal(calc('change',other).p95,90);
 assert.equal(calc('change',party).p95,120)
});
test('Cycle-limited package renewals exclude exact end of study and respond to traffic',()=>{
 const h={ports:[{},{}],span:0};
 const cfg={...defaults,years:50,merge:{...defaults.merge,cycles:36500,life:25}};
 assert.equal(lifecycle(h,'merge',0,0,cfg).renewals,1);
 const s=lifecycle(h,'merge',10,10,cfg);
 assert.equal(s.life,10);assert.equal(s.renewals,4)
});
test('No disconnected trips are fabricated and aligning levels leaves edited points untouched',()=>{
 const lines=routes(straddieStart()),before=JSON.stringify(lines);
 const g=junctionGraph(lines);
 const flat=compare(g,{...defaults,level:true});
 assert.equal(before,JSON.stringify(lines));
 assert.equal(flat.mix.sites.get(g.hubs.find(h=>h.name==='Yuli-Moopi').id).mode,'change');
 const empty=junctionGraph([]);
 assert.deepEqual(manifest(empty,30000),[]);
 assert.equal(compare(empty).mix.cost,0)
});

test('A 15 s comparison reruns both queues and rechecks each junction after mixing',()=>{
 const g=junctionGraph(routes(straddieStart()));
 const cfg={...defaults,change:{...defaults.change,spacing:15},merge:{...defaults.merge,spacing:15}};
 const {change,mix,exact}=compare(g,cfg);
 assert.equal(exact,true);
 assert.equal(mix.misses,0);
 assert.equal([...mix.design.values()].filter(m=>m==='merge').length,1);
 const id=g.hubs.find(h=>h.name.startsWith('Mallon')).id;
 assert.ok(change.sites.get(id).worst>cfg.target);
 assert.ok(mix.sites.get(id).worst<=cfg.target)
});

test('Keeping riders aboard on Adder Rock preserves demand while removing the two changes',()=>{
 const g=junctionGraph(routes(straddieStart()));
 const ends=g.hubs.filter(h=>h.ports.some(p=>p.line===8)).map(h=>h.id);
 assert.equal(ends.length,2);
 const base=compare(g).mix,keep=compare(g,defaults,ends).mix;
 const count=base.peak.through.get([8,...ends].join(','));
 assert.ok(count>0);
 assert.ok(ends.every(id=>keep.design.get(id)==='merge'));
 assert.equal(keep.peak.through.get([8,...ends].join(',')),count);
 assert.equal(keep.peak.total.passengers,base.peak.total.passengers);
 assert.ok(keep.peak.multiple<base.peak.multiple);
 assert.ok(keep.cost>=base.cost);
 assert.equal(keep.misses,0)
});
