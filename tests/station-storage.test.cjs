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

test('The tour scales the weight, compares the same six shafts and changes power without changing energy',async t=>{
 const {showStorage}=require('../public/tour-storage.js');
 const terrain=require('../public/station-terrain.json');
 const makeButton=()=>({
   setAttribute(key,value){this[key]=value},
   addEventListener(type,handler){this[type]=handler}
 });
 const previous=global.document;
 global.document={createElement:makeButton};
 t.after(()=>{if(previous===undefined)delete global.document;else global.document=previous});
 t.mock.method(global,'fetch',async()=>new Response(JSON.stringify(terrain)));
 async function render(mode){
   const picker={children:[],append(b){this.children.push(b)}},hill={},readout={},maths={};
   const hours=Array.from({length:3},makeButton);
   const nodes={'.pick-site':picker,'.shaft-hours':{children:hours},'.hill':hill,'.hill-readout':readout,'.shaft-maths':maths};
   const host={querySelector:key=>nodes[key]};
   await showStorage(host,mode,new AbortController().signal);
   return {html:host.innerHTML,sites:picker.children,hours,hill,readout,maths}
 }
 const {html,sites,hours,hill,readout,maths}=await render('shafts');
 for(const label of ['4.5 m trial bore','0.5 m each side','3.5 m inside','5.6 m tall','1.8 m person','80 t','50 m³']){
   assert.ok(html.includes(label),label)
 }
 assert.equal(sites.length,4);
 assert.equal((hill.innerHTML.match(/class="shaft-weight"/g)||[]).length,6);
 assert.match(hill.innerHTML,/113\.5 m deep.*104\.9 metres/s);
 assert.match(maths.innerHTML,/5\.2 m of sand plus 0\.4 m/);
 assert.match(readout.innerHTML,/152\.5 kWh.*116\.6 kWh.*58\.3 kW.*11 h 40 min/s);
 assert.equal(hours[1]['aria-pressed'],'true');
 sites[1].click();
 assert.match(hill.innerHTML,/East Coast Road.*105\.3 m deep.*96\.7 metres/s);
 for(const [i,power] of ['107.5','53.8','26.9'].entries()){
   hours[i].click();
   assert.equal(hours[i]['aria-pressed'],'true');
   assert.match(readout.innerHTML,/140\.5 kWh.*107\.5 kWh.*10 h 45 min/s);
   assert.ok(readout.innerHTML.includes(power+' kW</b>'))
 }
 sites[3].click();
 assert.match(readout.innerHTML,/23\.9 kWh.*6 kW.*2 h 23 min/s);
 const network=await render('network');
 assert.match(network.html,/360 shafts at 60 stops.*2\.23 MWh/);
 const rows=stationStorage(terrain);
 for(const row of rows){
   assert.ok(network.hill.innerHTML.includes(row.name));
   assert.ok(network.readout.innerHTML.includes((row.kwh/2).toLocaleString('en-AU',{maximumFractionDigits:1})+' kW</b>'));
   network.sites[2].click()
 }
 assert.ok(network.hill.innerHTML.includes(rows[0].name))
});
