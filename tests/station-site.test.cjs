const test=require('node:test');
const assert=require('node:assert/strict');
const {local}=require('../public/tunnel-plan.js');
const {measure,outline,distance,siteNote,stationPin}=require('../public/station-site.js');
const {entrance}=require('../public/station-layout.js');
const {heightsIn}=require('../public/station-parcels.js');
const {stationReference,newStation,exportDesign,parseDesign,asMarkdown}=require('../public/station-design.js');
const {mapCopy,siteMap}=require('../public/station-map.js');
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
 for(const [name,key] of [['One Mile','one'],['The Straddie Hotel','hotel'],['Amity Village · Library','amity'],['Junner Street','junner'],['Mallon Street Park & Ride','mallon']]){
   const {lon,lat}=points.find(p=>p.name===name);
   assert.equal(siteNote(local([lon,lat])).key,key);
   assert.notEqual(siteNote(local([lon+.001,lat])).key,key)
 }
 assert.match(siteNote(local([153.5301267,-27.427004])).text,/car park and bottle shop/);
 assert.match(siteNote(local([153.403241889,-27.493514634])).text,/toilet block/)
});

test('Regional station pins extend the editor while keeping the SMBI site extent',()=>{
 assert.equal(siteNote(stationPin(153.38219,-27.645901)).key,'russell');
 assert.deepEqual(stationPin(153.21,-27.83),local([153.21,-27.83]));
 for(const p of [[153.91676,-27.29626],[153.94808,-27.43383],[154.4,-26.85]]){
   const note=siteNote(stationPin(...p));
   assert.equal(note.key,'offshore');
   assert.doesNotMatch(note.text,/buildings|roofs|trees/)
 }
 for(const p of [[154.401,-27.4],[153.91,-26.849],[NaN,-27.4],[153.25,-26.99]])assert.equal(stationPin(...p),null)
});

test('The offshore grid draws without requesting land data and restores the local map on return',t=>{
 let next,view;
 const requests=[],labels=[],controls=new Map();
 const context=new Proxy({measureText:s=>({width:s.length*7}),fillText:s=>labels.push(s)},
   {get:(o,k)=>o[k]??(()=>{})});
 const root={querySelector(selector){
   if(!controls.has(selector))controls.set(selector,{style:{},clientWidth:620,clientHeight:440,
     getContext:()=>context,getAttribute:()=>'Station aerial',setAttribute(k,v){this[k]=v}});
   return controls.get(selector)
 }};
 const mocks={location:{search:''},devicePixelRatio:1,ResizeObserver:class{observe(){}disconnect(){}},
   requestAnimationFrame:fn=>{next=fn;return 1},cancelAnimationFrame(){},
   Image:class{set src(v){requests.push(v)}},fetch:async url=>{requests.push(url);return {ok:false}}};
 const previous=Object.keys(mocks).map(key=>[key,global[key]]);
 t.after(()=>{
   view?.dispose();
   for(const [key,old] of previous)if(old===undefined)delete global[key];else global[key]=old
 });
 Object.assign(global,mocks);
 view=siteMap(root,()=>{});
 const draft=newStation('Straddie','Trial');
 const offshore={lon:153.94808,lat:-27.43383};
 assert.equal(view.show(draft,offshore).key,'offshore');
 next();view.zoom(1.7);next();
 assert.ok(labels.some(s=>s.includes('Offshore grid')));
 assert.equal(requests.length,0);
 assert.match(controls.get('#sd-where').textContent,/no imagery/);
 assert.equal(view.example(),null);
 const hidden=['#sd-draw','#sd-loading','#sd-credit','.sd-gallery','.sd-layers'];
 for(const key of hidden)assert.equal(controls.get(key).hidden,true);
 view.show(newStation('SMBI','Russell'),{lon:153.38219,lat:-27.645901});
 assert.ok(requests.includes('images/smbi-qsat.jpg'));
 for(const key of hidden)assert.equal(controls.get(key).hidden,false);
 requests.length=0;
 view.show(draft,offshore);next();
 assert.equal(requests.length,0)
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
