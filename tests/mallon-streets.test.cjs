const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const T=require('../public/three.min.js');
const {local}=require('../public/tunnel-plan.js');
const {centralSite}=require('../public/mallon-layout.js');
const {mallonAxis}=require('../public/station-axis.js');
const {mallonRoute,mallonDatum}=require('../public/mallon-route.js');
const {entryPlan,rear}=require('../public/mallon-entry.js');
const {campusLayout,fitsRect,overlapsRect,padConflict}=require('../public/mallon-campus.js');
const {centralFrontage}=require('../public/mallon-haul.js');
const {northTransferReserve}=require('../public/mallon-recovery.js');
const {stationFootprint,parkingAccess,proposedStation}=require('../public/mallon-future.js');
const {streets,streetLines,streetEnds,staffDrive,staffReserve}=require('../public/mallon-streets.js');
const route=mallonRoute(T,undefined,'central');
const drives=parkingAccess(stationFootprint(centralSite,mallonAxis(T,route)));
const names=['Mallon Street','Mitchell Crescent','Finnegan Street'];

test('All approaches meet the mapped streets used by the Gumpi map',()=>{
 const text=readFileSync(require.resolve('../public/gumpi-geography.js'),'utf8');
 const roads=JSON.parse(text.slice(text.indexOf('window.GumpiGeography=')+'window.GumpiGeography='.length,text.lastIndexOf(';'))).town.roads;
 for(const [i,name] of names.entries()){
   const source=roads.filter(row=>row[0]===name).flatMap(row=>row[2])
     .map(p=>local(p).map((n,j)=>n-centralSite.origin[j]));
   const line=streetLines[i],point=new T.Vector3(...streetEnds[i],0);
   for(const p of line){
     assert.ok(source.slice(1).some((b,j)=>{
       const span=new T.Line3(new T.Vector3(...source[j],0),new T.Vector3(...b,0));
       const v=new T.Vector3(...p,0);
       return span.closestPointToPoint(v,true,new T.Vector3()).distanceTo(v)<1e-6
     }),name)
   }
   assert.ok(line.slice(1).some((p,j)=>{
     const span=new T.Line3(new T.Vector3(...line[j],0),new T.Vector3(...p,0));
     return span.closestPointToPoint(point,true,new T.Vector3()).distanceTo(point)<1e-6
   }),name);
   assert.deepEqual(drives[i*2][1],drives[i*2+1][0]);
   assert.deepEqual(drives[i*2+1][1],streetEnds[i])
 }
 assert.deepEqual(staffDrive.at(-1),streetEnds[1]);
 assert.ok(staffDrive.at(-1)[1]+3<8);
});

test('Both walking approaches cross the direct Finnegan frontage and stay clear of the recessed corner',()=>{
 assert.equal(streetLines[2].at(-1)[0],-190);
 const x=streetEnds[2][0];
 assert.equal(x,-124);
 assert.equal(drives.at(-1)[0][0],x);
 assert.equal(staffReserve.at(-1).x,x);
 for(let z=-125;z<=-49;z++)assert.ok(centralSite.fits(x,z,2,.2));
});

test('Staff access leaves the haul loop, workshop, office, garden and all twelve factory sizes clear',()=>{
 const pad=rear(mallonDatum(T,route),false);
 assert.ok(fitsRect(centralSite,staffReserve[0]));
 for(let banks=1;banks<=centralSite.maxBays;banks++){
   const entry=entryPlan(centralSite,pad,banks,'central');
   const fixed=[entry.bed,northTransferReserve(entry),...centralFrontage];
   const reserved=[...fixed,...staffReserve];
   const campus=campusLayout(entry.hub.x,entry.hub.z,banks,entry.site,reserved,centralSite,entry.pins);
   assert.equal(padConflict(reserved,campus),false);
   assert.equal(campus.zones.length,6);
   for(const key of ['office','garden'])assert.deepEqual([campus[key].x,campus[key].z],entry.pins[key]);
   for(const b of [...fixed,...entry.site.lanes])assert.ok(!staffReserve.some(a=>overlapsRect(a,b)))
 }
});

test('Both phases render the pedestrian link and keep the turning lane unique',()=>{
 for(const build of [true,false]){
   const model=streets(T,build,drives);
   assert.ok(model.isGroup);
   for(const name of names)assert.ok(model.getObjectByName(name));
   assert.ok(model.getObjectByName('Finnegan Street · Pedestrian access only'));
   assert.equal(!!model.getObjectByName('Staff parking and office walk'),build);
   assert.equal(!!model.getObjectByName('Mitchell Crescent · Station entry'),!build);
   const road=new T.Box3().setFromObject(model.getObjectByName('Mallon Street'));
   assert.ok(build?road.min.x>20:road.min.x< -190);
   model.traverse(m=>{
     if(!m.isMesh)return;
     for(const attribute of Object.values(m.geometry.attributes))
       assert.ok(attribute.array.every(Number.isFinite),m.name)
   })
 }
});

test('The station rotation preserves Mitchell and Finnegan in yard coordinates',()=>{
 const yard=streets(T,true);
 const after=proposedStation(T,centralSite,mallonAxis(T,route));
 after.updateMatrixWorld(true);
 for(const name of names.slice(1)){
   const a=new T.Box3().setFromObject(yard.getObjectByName(name));
   const b=new T.Box3().setFromObject(after.getObjectByName(name));
   assert.ok(a.min.distanceTo(b.min)<1e-6&&a.max.distanceTo(b.max)<1e-6,name)
 }
});
