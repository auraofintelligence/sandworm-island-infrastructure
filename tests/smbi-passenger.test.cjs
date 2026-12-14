const test=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {initial,model,roadIndex,trip,key,islands,upgrade,russellReach}=require('../public/smbi-passenger.js');
const roads=roadIndex([...require('../public/smbi-roads.json'),...require('../public/coochi-roads.json')]);
const run=p=>model(T,p,roads);
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b);
test('Coochi adds a shuttle with one shared station and a separate cut',()=>{
 const p=initial(roads),m=run(p);
 assert.deepEqual(m.places,new Set(islands));
 assert.equal(m.count,14);
 assert.equal(m.spur.points[0],p.main.find(s=>s.hub));
 assert.equal(m.spur.stations.get(3).island,'Coochiemudlo');
 const off=run({...p,include:false});
 assert.equal(off.places.size,4);assert.equal(off.count,11);
 near(m.length-off.length,m.spur.route.length);
 near(m.cut-off.cut,m.spur.cut);
 near(m.recovered,m.length*Math.PI*2.5**2*.9);
 near(off.spur.route.length,m.spur.route.length);
 assert.equal(JSON.parse(JSON.stringify(p)).format,key);
 assert.notEqual(key,require('../public/smbi-network.js').key)
});
test('A transfer depth edit updates both profiles, and adding a bend does not add a stop',()=>{
 const p=initial(roads);
 p.main.find(s=>s.hub).depth=55;
 p.spur.splice(1,0,{lon:153.356,lat:-27.59,depth:44,name:''});
 const m=run(JSON.parse(JSON.stringify(p)));
 assert.equal(m.main.route.anchors[2].d,55);
 assert.equal(m.spur.route.anchors[0].d,55);
 assert.equal(m.spur.time.legs.length,6);
 assert.equal(m.count,14);
 assert.equal(m.main.time.legs.length,4)
});
test('Imported alignments cannot introduce a mainland or Straddie station, or a remote bend',()=>{
 for(const [lon,lat] of [[153.404,-27.5],[153.31,-27.59],[153.48,-27.65],[153.38,-27.32]]){
   const p=initial(roads);Object.assign(p.main[0],{lon,lat});
   assert.throws(()=>run(p))
 }
 const p=initial(roads);
 p.spur.splice(0,0,{lon:153.46,lat:-27.6,depth:20,name:''});assert.throws(()=>run(p));
 assert.throws(()=>run({...initial(roads),format:'utility'}));
 assert.throws(()=>run({...initial(roads),dwell:-1}));
 assert.throws(()=>run({...initial(roads),bore:NaN}));
 assert.throws(()=>run({...initial(roads),kph:0}));
 assert.throws(()=>run({...initial(roads),yield:101}))
});
test('Shuttle dwells, reverses and returns. Closing the loop counts the final leg once',()=>{
 const p=initial(roads),m=run(p),s=m.spur.time;
 near(s.locate(s.journey+10).at,m.spur.route.length);
 near(s.locate(s.cycle).at,0);
 near(s.cycle,2*(s.journey+p.dwell));
 near(m.main.time.cycle,m.main.time.journey+p.dwell);
 const open=run({...p,loop:false});
 assert.equal(open.main.time.legs.length,6);
 near(open.main.time.cycle,2*(open.main.time.journey+p.dwell));
 for(const length of [25,2500]){
   const leg=trip(length,72);
   near(leg.at(leg.seconds/2),length/2);
   near(leg.at(leg.seconds+20),length)
 }
});

test('Russell local uses a single shared stop in either direction and excludes disabled bores',()=>{
 const p=initial(roads),m=run(p);
 const loop=run({...p,include:false,localOn:false}),off=run({...p,localOn:false});
 assert.equal(loop.count,4);assert.equal(off.count,7);
 assert.equal(m.russell.stations.size,8);
 assert.equal(m.russell.points[0],p.main[0]);
 assert.equal(m.russell.time.legs.length,14);
 near(m.length-off.length,m.russell.route.length);
 near(m.cut-off.cut,m.russell.cut);
 p.main[0].depth=42;p.main.reverse();
 assert.equal(run(p).russell.route.anchors[0].d,42);
 assert.equal(run(p).russell.points[0],p.main.at(-1));
 Object.assign(p.russell[1],p.spur[0]);
 assert.throws(()=>run(p),/Russell/)
});
test('Older drafts retain edits and acquire the local line once, using actual island membership',()=>{
 const p=initial(roads);delete p.main[0].russellHub;delete p.russell;delete p.localOn;
 p.main[0].name='My junction';p.main[0].depth=36;p.include=false;
 const old=structuredClone(p),m=run(upgrade(p,roads));
 assert.equal(m.russell.points[0].name,'My junction');assert.equal(m.russell.points[0].depth,36);
 assert.equal(m.active.length,2);
 p.russell[0].name='Edited';p.localOn=false;
 const saved=upgrade(JSON.parse(JSON.stringify(p)),roads);
 assert.equal(saved.russell[0].name,'Edited');assert.equal(saved.localOn,false);
 old.main.shift();assert.equal(run(upgrade(old,roads)).russell,null)
});
test('Nearby addresses count once, even when station circles overlap',()=>{
 const p=initial(roads),m=run(p),a=m.russell.route.anchors;
 const positions=[a[0],a[1],a[2]].map(s=>[s.x,s.z]);
 positions.push([1e6,1e6]);
 assert.deepEqual(russellReach(m,positions),{existing:1,extra:2,total:4})
});
