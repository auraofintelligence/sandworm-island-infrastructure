const {test}=require('node:test');
const assert=require('node:assert/strict');
const {straddieStart}=require('../public/straddie-start.js');
const {stationStorage,stationDefaults}=require('../public/station-storage.js');
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' vs '+b);

test('The terrain snapshot covers all V11 stations including the three lookout examples',()=>{
 const rows=stationStorage(require('../public/station-terrain.json'));
 assert.equal(rows.length,60);
 assert.ok(rows.every(r=>r.source==='terrain'&&Number.isFinite(r.kwh)));
 for(const [name,ground] of [['Illawong Crescent',99.5],['Rainbow Crescent',65.6],['East Coast Road',91.3]]){
   const row=rows.find(r=>r.name===name);
   near(row.ground,ground);
   near(row.travel,ground-row.platform-row.reserve)
 }
 const total=field=>rows.reduce((sum,row)=>sum+row[field],0);
 near(total('volume'),18000);
 near(total('kwh'),2234.2579748971693);
 near(total('kwh')/total('charge'),.9*.85)
});

test('V11 uses one bank at each of 60 distinct named stops and retains alternate and manual platform levels',()=>{
 const rows=stationStorage(null);
 assert.equal(rows.length,60);
 assert.equal(new Set(rows.map(r=>r.name)).size,60);
 assert.equal(rows.reduce((sum,r)=>sum+r.lines.length,0),74);
 const mallon=rows.find(r=>r.name==='Mallon Street Park & Ride');
 assert.equal(mallon.shared,true);
 assert.deepEqual(mallon.levels,[-22,-14]);
 assert.equal(mallon.platform,-22);
 assert.deepEqual(rows.filter(r=>r.manual).map(r=>r.name),['Junner Street','One Mile']);
 assert.ok(rows.every(r=>r.kwh===null&&r.depth===null&&r.travel===null));
 const first=straddieStart().lines[0].points.find(p=>p.name===mallon.name);
 assert.equal(mallon.lon,first.lon);
 assert.equal(mallon.lat,first.lat)
});

test('Six weights share 300 m³ and use the whole available drop after body, hoist and landing space',()=>{
 const terrain={points:{'153.415175,-27.496819':100,'153.411989,-27.497863':60,'153.465405,-27.436451':90}};
 const rows=stationStorage(terrain);
 assert.deepEqual(rows.slice(0,3).map(r=>r.name),['Illawong Crescent','East Coast Road','Rainbow Crescent']);
 const top=rows[0];
 assert.equal(top.depth,114);
 assert.equal(top.volume,300);
 near(top.body,50/(Math.PI*1.75**2)+.4);
 near(top.travel,114-top.body-2-1);
 near(top.stored,480000*9.81*top.travel/3600000);
 near(top.kwh,top.stored*.85);
 near(top.kwh/top.charge,.90*.85);
 const doubled=stationStorage(terrain,{count:stationDefaults.count*2})[0];
 near(doubled.body,top.body);
 near(doubled.kwh,2*top.kwh);
 const heavier=stationStorage(terrain,{mass:160})[0];
 assert.ok(heavier.body>top.body&&heavier.travel<top.travel);
 near(heavier.volume,2*top.volume)
});

test('Ground overrides stay separate, inadequate travel gives zero and missing values stay unknown',()=>{
 const terrain={points:{'153.415175,-27.496819':null,'153.411989,-27.497863':0,'153.465405,-27.436451':80}};
 const rows=stationStorage(terrain,{grounds:{'Illawong Crescent':130,'East Coast Road':-10}});
 assert.equal(rows[0].name,'Illawong Crescent');
 assert.equal(rows[0].source,'assumed');
 assert.ok(rows[0].travel>130);
 assert.equal(rows[1].name,'Rainbow Crescent');
 assert.equal(rows[1].ground,0);
 assert.equal(rows[2].kwh,0);
 assert.equal(rows[2].source,'assumed');
 assert.equal(rows[3].kwh,null);
 assert.equal(stationStorage(terrain)[0].ground,80);
 for(const bad of [{count:1.5},{density:0},{diameter:0},{head:-1},{motor:0},{generator:101},{grounds:{'East Coast Road':NaN}}]){
   assert.throws(()=>stationStorage(terrain,bad),RangeError)
 }
});
