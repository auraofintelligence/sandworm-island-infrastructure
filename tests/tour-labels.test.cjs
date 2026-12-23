const {test}=require('node:test');
const assert=require('node:assert/strict');
const {straddieStart,islandLabels}=require('../public/straddie-start.js');
const {islandMap}=require('../public/mallon-route.js');
const {islandDraft,islandKey}=require('../public/island-draft.js');
const {mapFrame,short,tourNetwork}=require('../public/tour-straddie.js');
const {stopFor}=require('../public/tour-scenes.js');
const {local}=require('../public/tunnel-plan.js');
const T=require('../public/three.min.js');

const lineNames=['Dunwich','Flinders loop','Bummiera line','Airport line',
 'North link','Main Beach','Lookout Ridge','Four Beaches','Adder Rock link'];
const hotel='The Straddie Hotel',club='Main Beach · Surf Club';

test('The eight named lines and Adder Rock link keep the two Rainbow stops distinct',()=>{
 const {routes,trips}=tourNetwork();
 assert.deepEqual(routes.map(r=>r.name),lineNames);
 assert.deepEqual(routes[2].stops.map(s=>s.name),
   ['Bummiera · Brown Lake Drive','Illawong Crescent','Rainbow Crescent','Mallon Street North']);
 assert.deepEqual(routes[3].stops.map(s=>s.name),
   ['Dunwich Airport','Rainbow Crescent South','Mallon Street North']);
 assert.deepEqual(routes[3].stops[1].point,local([153.41362213665766,-27.503381049043817]));
 assert.equal(routes[7].stops[0].name,hotel);
 assert.equal(routes[7].stops.at(-1).name,club);
 assert.match(routes[3].description,/Rainbow Crescent South/);
 assert.match(routes[7].description,/The Straddie Hotel/);
 assert.match(routes[8].description,/Lookout Ridge/);
 const trip=name=>trips.find(t=>t.name===name).legs;
 assert.equal(trip('Bummiera').at(-1).line,2);
 assert.equal(trip('Airport').at(-1).line,3);
 assert.equal(trip('Gorge Walk').at(-1).stops[0].name,club);
 assert.equal(trip('Main Beach camp').at(-1).stops.at(-1).name,'Main · Campground')
});

test('Transfers share a station name but preserve both original platform positions',()=>{
 const {routes,stations}=tourNetwork(T);
 for(const [name,platforms] of [
   [hotel,[[1,153.53012670873514,-27.427004035901856],[7,153.53013101913206,-27.42703327500975]]],
   [club,[[4,153.54133133697368,-27.437453224076474],[7,153.54147120168776,-27.437267925768065]]]
 ]){
   const matches=stations.filter(s=>s.name===name);
   assert.equal(matches.length,1);
   assert.deepEqual(matches[0].lines,platforms.map(([i])=>i));
   for(const [i,lon,lat] of platforms){
     const marker=routes[i].markers.find(m=>m.station===matches[0]);
     assert.deepEqual([marker.x,marker.z],local([lon,lat]),name+' on '+routes[i].name)
   }
 }
});

test('Opening a V11 draft updates old defaults and moves only the untouched Dunwich approaches to Centred North',()=>{
 // Recreate the old labels in a working copy, independent of local recovery files.
 const expected={...straddieStart(),lines:islandMap().lines},archive=straddieStart();
 const old=new Map([['Bummiera line','Mallon north'],['Airport line','Mallon south'],
   ['Lookout Ridge','Lookout inland'],['Four Beaches','Lookout coast'],
   [hotel,'Point Lookout Hotel'],[club,'South Gorge · Surf Club'],['Rainbow Crescent South','Brown Lake Walk']]);
 for(const line of archive.lines){
   line.name=old.get(line.name)??line.name;
   for(const point of line.points)point.name=old.get(point.name)??point.name
 }
 const bytes=JSON.stringify(archive);
 for(const key of [islandKey,'sandworm.tunnel.v2']){
   const storage={getItem:k=>k===key?bytes:null};
   const restored=islandDraft(storage);
   assert.deepEqual(restored,expected);
   assert.deepEqual(islandLabels(restored),expected);
   assert.deepEqual(JSON.parse(storage.getItem(key)),archive)
 }
});

test('Local edits and unrelated places with similar names survive label updates',()=>{
 const edited=straddieStart();
 edited.lines[3].name='Airport via the ridge';
 edited.lines[3].points.find(p=>p.name==='Rainbow Crescent South').name='South entrance';
 edited.lines[0].points[0].name='Point Lookout Hotel';
 edited.lines[0].points[1].lon+=.00031;
 edited.lines[0].points[2].depth=17;
 edited.lines[0].name='Lookout coast';
 const before=structuredClone(edited);
 assert.deepEqual(islandLabels(edited),before)
});

test('Short map labels distinguish the hotel, Gorge Walk, surf club and beach tracks',()=>{
 assert.equal(short('Point Lookout'),'Point Lookout');
 assert.equal(short('Point Lookout Hotel'),'Point Lookout Hotel');
 assert.equal(short(hotel),hotel);
 assert.equal(short('Point Lookout · Gorge Walk'),'Gorge Walk');
 assert.equal(short(club),'Main Beach');
 assert.equal(short('Main · Tracks 4–5'),'Tracks 4–5');
 assert.equal(short('Main · Campground'),'Campground');
 assert.equal(short('Flinders · East camp'),'East camp');
 assert.equal(short('Rainbow Crescent South'),'Rainbow Crescent South')
});

test('Portrait and landscape map frames put north up with the same scale on both axes',()=>{
 const {routes}=tourNetwork(T);
 const points=routes.flatMap(r=>r.path);
 for(const [w,h] of [[320,513],[900,470]]){
   for(const area of [points,routes[0].path,routes[5].path]){
     const {view,scale}=mapFrame(area,w,h);
     const [x,y]=view.screen(0,0),east=view.screen(100,0),north=view.screen(0,-100);
     assert.ok(scale>0&&east[0]>x&&north[1]<y);
     assert.equal(east[1],y);
     assert.equal(north[0],x);
     assert.ok(Math.abs(east[0]-x-100*scale)<1e-9);
     assert.ok(Math.abs(y-north[1]-100*scale)<1e-9);
     for(const p of area){
       const [u,v]=view.screen(p.x,p.z);
       assert.ok(u>=0&&u<=w&&v>=0&&v<=h)
     }
   }
 }
});

test('Shared journey links resolve each numbered line, the connector and the trip view',()=>{
 const island=stopFor('#straddie');
 assert.equal(island.id,'straddie');
 for(let i=1;i<=8;i++)assert.equal(stopFor('#straddie/line-'+i),island);
 for(const key of ['adder-link','places'])assert.equal(stopFor('#straddie/'+key),island);
 for(const key of ['line-0','line-9','line-11','line-3/extra','adder-link/extra'])
   assert.equal(stopFor('#straddie/'+key),undefined)
});
