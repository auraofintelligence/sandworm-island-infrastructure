const {test}=require('node:test');
const assert=require('node:assert/strict');
const {newStation,stationReference,exportDesign,fileName,asMarkdown,parseDesign}=require('../public/station-design.js');
const {straddieStations}=require('../public/straddie-station-data.js');
const {straddieStart}=require('../public/straddie-start.js');
const {trace}=require('../public/tunnel-plan.js');
const T=require('../public/three.min.js');

function data(map,active=0,j=0){
 const lines=map.lines;
 const traces=lines.map(l=>{
   const t=trace(T,l);
   return {...t,points:t.anchors.map((p,i)=>({...p,name:l.points[i].name}))}
 });
 return straddieStations(lines,traces,map.title,active,j)
}
test('V11 keeps every station marker including each leg of a provisional junction',()=>{
 const map=straddieStart(),original=structuredClone(map);
 const out=data(map,0,5);
 assert.equal(out.stations.length,60);
 assert.equal(out.stations.flatMap(s=>s.ports).length,74);
 const s=out.stations[out.selected];
 assert.equal(s.name,'Mallon Street Park & Ride');
 assert.ok(s.ports.length>1);
 assert.equal(s.ports[0].previous,'Yuli-Moopi');
 assert.equal(s.ports[0].next,'QUAMPI');
 assert.equal(s.ports[0].levelM,-22);
 assert.equal(data(map,0,1).selected,-1);
 assert.equal(out.stations[0].ports[0].previous,'Sandy Screen');
 assert.deepEqual(map,original)
});
test('A design starts with a name. Neither format needs or includes the map by default',()=>{
 const map=straddieStart();
 map.lines[0].points[0].name='My place';
 map.lines[0].points[0].depth=39;
 const out=data(map),s=out.stations[out.selected];
 const d=newStation(out.network,s.name);
 assert.deepEqual(d.units.map(u=>u.id),['surface','shaft','station']);
 const ref=stationReference(out.title,s),both=exportDesign(d,'',ref);
 assert.equal(both.mapSketch.ports[0].levelM,-39);
 assert.equal(both.mapSketch.ports[0].marker,'My place');
 assert.match(asMarkdown(both),/guesses/);
 assert.match(asMarkdown(both),/mean sea level/);
 assert.deepEqual(parseDesign(JSON.stringify(both)),both);
 const plain=exportDesign(both,'');
 for(const text of [JSON.stringify(plain),asMarkdown(plain)]){
   assert.match(text,/My place/);
   assert.doesNotMatch(text,/mapSketch|-39|Sandy Screen|Dunwich|153\.40|levelM/)
 }
 assert.deepEqual(plain,d);
 assert.ok(both.mapSketch)
});
test('Take the shaft alone, keep both interfaces and extend JSON without changing the original',()=>{
 const d=newStation('SMBI','Russell');
 d.units[1].idea='A garden\nand a spot to read';
 d.units[1].other={drawing:'garden'};
 d.title='Test / ?* <script>';
 const one=exportDesign(d,'shaft');
 assert.equal(one.units.length,1);
 assert.equal(one.interfaces.length,2);
 const md=asMarkdown(one);
 assert.match(md,/garden/);
 assert.doesNotMatch(md,/<script>/);
 assert.doesNotMatch(fileName(one),/[\\/:*?"<>|]/);
 const copy=parseDesign(JSON.stringify(one));
 assert.deepEqual(copy,one);
 copy.units[0].other.drawing='another';
 assert.equal(d.units[1].other.drawing,'garden');
 assert.throws(()=>parseDesign(JSON.stringify({...d,units:[]})));
 assert.throws(()=>parseDesign(JSON.stringify(straddieStart())));
 assert.throws(()=>exportDesign(d,'other'))
});
