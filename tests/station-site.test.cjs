const test=require('node:test');
const assert=require('node:assert/strict');
const {local}=require('../public/tunnel-plan.js');
const {measure,outline,distance,siteNote}=require('../public/station-site.js');
const {entrance}=require('../public/station-layout.js');
const {heightsIn}=require('../public/station-parcels.js');
const {stationReference,newStation,exportDesign,parseDesign,asMarkdown}=require('../public/station-design.js');
const {mapCopy}=require('../public/station-map.js');
const {straddieStart}=require('../public/straddie-start.js');

test('Sketching measures an edge and perpendicular depth in either direction without rotating the route',()=>{
 const points=[[0,0],[12,16],[-8,6]];
 const box=measure(points);
 assert.equal(box.width,20);
 assert.equal(box.depth,10);
 assert.equal(box.area,200);
 assert.deepEqual(box.corners,[[0,0],[12,16],[4,22],[-8,6]]);
 assert.deepEqual(points,[[0,0],[12,16],[-8,6]]);
 assert.equal(measure([[0,0],[12,16],[8,-6]]).area,200);
 assert.equal(measure([[1,1],[1,1]]),null);
 const [a,b,c]=outline(box,entrance(box.width,box.depth));
 assert.ok(Math.abs(distance(a,b)-14)<1e-6);
 assert.ok(Math.abs(distance(b,c)-10)<1e-6)
});

test('Only report contour levels that intersect the outline, including a line wholly inside it',()=>{
 const box=measure([[0,0],[12,16],[-8,6]]);
 const levels=heightsIn([
   {height:10,line:[[-10,8],[30,8]]},{height:4,line:[[2,9],[3,9]]},
   {height:4,line:[[0,10],[4,10]]},{height:17,line:[[-10,-3],[3,-3]]}
 ],box.corners);
 assert.deepEqual(levels,[4,10]);
 assert.deepEqual(heightsIn([],box.corners),[])
});

test('Local observations follow the original markers only, including the two exceptions',()=>{
 const points=straddieStart().lines.flatMap(l=>l.points);
 for(const [name,key] of [['One Mile','one'],['Point Lookout Hotel','hotel'],['Amity Village · Library','amity'],['Junner Street','junner'],['Mallon Street Park & Ride','mallon']]){
   const {lon,lat}=points.find(p=>p.name===name);
   assert.equal(siteNote(local([lon,lat])).key,key);
   assert.notEqual(siteNote(local([lon+.001,lat])).key,key)
 }
 assert.match(siteNote(local([153.5301267,-27.427004])).text,/car park and bottle shop/);
 assert.match(siteNote(local([153.403241889,-27.493514634])).text,/toilet block/)
});

test('Measurements round-trip only with opted-in map data. Standalone sketches omit all coordinates.',()=>{
 const d=newStation('Straddie','Amity');
 d.model3d=entrance(18,13);
 const reference=stationReference('Trial',{ports:[{lat:-27.3954,lon:153.4407,line:'One',levelM:null,datum:'Trial'}]});
 reference.siteMeasure=[[153.44071,-27.395],[153.44062,-27.3954],[153.44083,-27.3955]];
 const opened=parseDesign(JSON.stringify(exportDesign(d,'',reference)));
 assert.deepEqual(mapCopy(opened,opened.mapSketch),reference);
 assert.match(asMarkdown(opened),/153\.44071/);
 const plain=exportDesign(opened,'');
 assert.deepEqual(plain,d);
 assert.doesNotMatch(asMarkdown(plain),/153\.4407|siteMeasure|Latitude/);
 opened.mapSketch.siteMeasure=[null];
 assert.throws(()=>parseDesign(JSON.stringify(opened)))
});
