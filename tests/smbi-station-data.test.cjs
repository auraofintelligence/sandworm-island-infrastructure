const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {initial,model,roadIndex}=require('../public/smbi-passenger.js');
const {smbiStationData}=require('../public/smbi-station-data.js');
const roads=roadIndex([...require('../public/smbi-roads.json'),...require('../public/coochi-roads.json')]);
const run=plan=>model(T,plan,roads);

test('SMBI exports each shared station once with all active passenger connections',()=>{
 const m=run(initial(roads)),data=smbiStationData(m,m.spur.points[0]);
 assert.equal(data.network,'SMBI');
 assert.equal(data.stations.length,m.count);
 assert.equal(m.count,14);
 const hub=data.stations[data.selected];
 assert.equal(data.selected,smbiStationData(m,m.main.points[2]).selected);
 assert.equal(hub.name,'Macleay South');
 assert.match(hub.context,/Macleay Island/);
 assert.deepEqual(hub.ports.map(p=>[p.line,p.previous,p.next]),[
   ['Island line','Karragarra','Lamb'],['Coochi shuttle',null,'Macleay Central']
 ]);
 const local=smbiStationData(m,m.russell.points[0]);
 assert.equal(local.selected,0);
 assert.deepEqual(local.stations[0].ports.map(p=>[p.line,p.previous,p.next]),[
   ['Island line','Lamb','Karragarra'],['Russell local',null,'Laurel Street']
 ]);
 assert.equal(data.stations.at(-1).name,'Coochiemudlo');
 assert.equal(data.stations.at(-1).ports[0].next,null)
});

test('Inactive lines leave no stations or transfer ports and cannot be selected',()=>{
 for(const include of [true,false])for(const localOn of [true,false]){
   const m=run({...initial(roads),include,localOn}),data=smbiStationData(m);
   assert.equal(data.selected,0);
   assert.equal(data.stations.length,4+(include?3:0)+(localOn?7:0));
   assert.equal(data.stations.some(s=>s.name==='Coochiemudlo'),include);
   assert.equal(data.stations[2].ports.length,include?2:1);
   assert.equal(data.stations[0].ports.length,localOn?2:1);
   if(!include)assert.equal(smbiStationData(m,m.spur.points.at(-1)),null);
   if(!localOn)assert.equal(smbiStationData(m,m.russell.points[1]),null)
 }
});

test('Reversed edits, trial levels and bends stay distinct in an independent snapshot',()=>{
 const plan=initial(roads);
 plan.main[0].name='My interchange';plan.main[0].depth=42.5;
 plan.main[1].name='My interchange';plan.main[1].depth=0;
 plan.main.reverse();plan.loop=false;
 plan.spur.splice(1,0,{lon:153.356,lat:-27.59,depth:44,name:''});
 const m=run(plan),saved=structuredClone(plan);
 const data=smbiStationData(m,m.russell.points[0]);
 assert.equal(data.selected,3);
 const station=data.stations[data.selected];
 assert.equal(data.stations.filter(s=>s.name==='My interchange').length,2);
 assert.equal(station.ports[0].next,null);
 assert.equal(data.stations[0].ports[0].previous,null);
 assert.equal(data.stations[2].ports[0].levelM,0);
 for(const port of station.ports){
   assert.equal(port.levelM,-42.5);
   assert.equal(port.datum,'SMBI trial zero');
   assert.equal(port.lon,plan.main[3].lon);
   assert.equal(port.lat,plan.main[3].lat)
 }
 assert.equal(smbiStationData(m,m.spur.points[2]),null);
 assert.equal(data.stations.some(s=>!s.name),false);
 assert.equal(data.stations.find(s=>s.name==='Macleay Central').ports[0].next,'Macleay North');
 station.name='A separate design';station.ports[0].lat=0;
 assert.deepEqual(plan,saved)
});
