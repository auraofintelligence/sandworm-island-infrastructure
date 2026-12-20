const test=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {south,west,cols,height,cells}=require('../public/point-lookout-grid.js');
const {lookout,minimumKm,pointAt}=require('../public/spaceport.js');
const {depthAt,locationFromLookout,seabed,footprint,sketch,barrier,exampleSite,exampleBearing}=require('../public/offshore-depth.js');
const {local,lonLat,limits,studyLimits,inStudy,trace}=require('../public/tunnel-plan.js');
const {initial,concept,encode,decode,loadDraft}=require('../public/tunnel-concept.js');
const {shareHash,readHash}=require('../public/tunnel-links.js');
const {straddieStations}=require('../public/straddie-station-data.js');
const {newStation,stationReference,exportDesign,parseDesign}=require('../public/station-design.js');
const {stationPin}=require('../public/station-site.js');

const near=(a,b,tolerance=1e-7)=>assert.ok(Math.abs(a-b)<tolerance,a+' differs from '+b);
const centre=(i,j)=>[west+i/240,south+j/240];

test('NOAA 15 arc-second grid retains signed relief and nearest-cell coverage at the edges',()=>{
 assert.deepEqual([cols,height,cells.length],[457,398,457*398]);
 // Rows run from south to north. Positive terrain elevations are not water depths.
 assert.equal(depthAt(centre(0,0)),-245);
 assert.equal(depthAt(centre(cols-1,0)),3177);
 assert.equal(depthAt(centre(0,height-1)),-74);
 assert.equal(depthAt(centre(cols-1,height-1)),4650);
 assert.equal(depthAt(centre(.49,0)),-245);
 assert.equal(depthAt(centre(.51,0)),-226);
 for(const p of [[-.51,0],[0,-.51],[cols,0],[0,height]])assert.equal(depthAt(centre(...p)),null);
 assert.equal(depthAt(exampleSite),255);
 assert.equal(depthAt(pointAt(40,90)),775)
});

test('Seabed raster is north up and covers the outer half-cell margins',t=>{
 const original=global.document;
 t.after(()=>{if(original===undefined)delete global.document;else global.document=original});
 let pixels,rect;
 global.document={createElement:()=>({getContext:()=>({
   createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
   putImageData:img=>{pixels=img.data}
 })})};
 seabed({drawImage:(canvas,...bounds)=>{rect=bounds}});
 assert.equal(pixels.length,cols*height*4);
 // North-east is underwater (blue), south-west is land (green).
 const sw=4*cols*(height-1);
 assert.ok(pixels[(cols-1)*4+2]>pixels[(cols-1)*4+1]&&pixels[sw+1]>pixels[sw+2]);
 assert.equal(pixels[3],255);
 const [x,z,w,h]=rect;
 const [a,b]=local(centre(-.5,height-.5)),[c,d]=local(centre(cols-.5,-.5));
 near(x,a);near(z,b);near(x+w,c);near(z+h,d)
});

test('The measured stroke uses the Point Lookout shoreline and a 40 km inclusive minimum',()=>{
 near(lookout[0],153+32.78/60);near(lookout[1],-27-26.06/60);
 assert.equal(minimumKm,40);
 const measured=locationFromLookout(exampleSite);
 near(measured.km,40.45);near(measured.bearing,Math.atan2(197,295)*180/Math.PI);
 near(exampleBearing,measured.bearing);
 for(const bearing of [0,exampleBearing,45,67.5,90]){
   for(const km of [39.999,40,40.001,47]){
     const p=pointAt(km,bearing),result=locationFromLookout(p);
     near(result.km,km);near(result.bearing,bearing);
     assert.equal(result.eligible,km>=40);
     assert.ok(inStudy(...p))
   }
 }
});

test('Only eligible sea cells contribute to volume, with km² converted to m²',()=>{
 const point=centre(cols-1,height-1);
 const cell=[[1,1],[1,-1],[-1,-1],[-1,1]].map(([x,y])=>[point[0]+x/480,point[1]+y/480]);
 const result=footprint(cell);
 near(result.area,(6371.0088*Math.PI/180/240)**2*Math.cos(point[1]*Math.PI/180));
 near(result.volume/result.area,4650*1e6,.00001);
 assert.equal(result.min,4650);assert.equal(result.max,4650);
 const rough=footprint(sketch);
 assert.ok(sketch.some(p=>!locationFromLookout(p).eligible));
 near(rough.whole,76.62,.01);near(rough.area,53.13,.01);
 near(rough.volume/1e9,13.513,.001);
 assert.deepEqual([rough.min,rough.max],[228,285])
});

test('The smoothed island shoreline, including the closing edge, stays beyond 40 km',()=>{
 assert.ok(barrier.length>sketch.length);
 barrier.forEach((a,i)=>{
   const b=barrier[(i+1)%barrier.length];
   // Distance to the nearest endpoint is at most half of this short edge.
   const halfLength=distanceKm(a,b)/2;
   const start=locationFromLookout(a).km,end=locationFromLookout(b).km;
   assert.ok(Math.min(start,end)-halfLength>=40,'Edge '+i+' lacks clearance')
 });
 const island=footprint(barrier);
 assert.equal(island.area,island.whole);
 near(island.area,21.02,.01);
 assert.ok(island.volume>island.area*island.min*1e6&&island.volume<island.area*island.max*1e6)
});
function distanceKm(a,b){
 const k=Math.PI/180;
 const d=Math.sin((a[1]-b[1])*k/2)**2+Math.cos(a[1]*k)*Math.cos(b[1]*k)*Math.sin((a[0]-b[0])*k/2)**2;
 return 12742.0176*Math.asin(Math.sqrt(d))
}

test('The offshore editor extends west around Mulgumpin, north and east independently of the island imagery limits',()=>{
 assert.deepEqual(limits,[local([153.364,-27.363]),local([153.583,-27.761])]);
 assert.deepEqual(studyLimits,[local([153.30,-26.85]),local([154.4,-27.761])]);
 for(const lon of [153.30,154.4])for(const lat of [-27.761,-26.85]){
   assert.equal(inStudy(lon,lat),true);
   assert.deepEqual(stationPin(lon,lat),local([lon,lat]));
   const [x,y]=lonLat(local([lon,lat]));near(x,lon);near(y,lat)
 }
 for(const [lon,lat] of [[153.29999,-27.4],[154.40001,-27.4],[154,-26.84999],[154,-27.76101],[NaN,-27]]){
   assert.equal(inStudy(lon,lat),false);
   const draft=initial();Object.assign(draft.lines[0].points[0],{lon,lat});
   assert.throws(()=>concept(draft))
 }
});

test('Offshore lines and their selected station survive draft, JSON and shared-link round trips',async()=>{
 const draft=initial();
 const points=[lookout,exampleSite,[154.4,-26.85]].map(([lon,lat],i)=>({
   lon,lat,name:['Point Lookout','Offshore trial','Outer limit'][i],depth:18+i,levelSet:true
 }));
 Object.assign(draft.lines[0],{name:'Regional trial',loop:false,points});
 const json=JSON.stringify(draft);
 assert.deepEqual(loadDraft({getItem:key=>key==='sandworm.tunnel.v2'?json:null}),draft);
 assert.deepEqual(concept(JSON.parse(json)),draft);
 assert.deepEqual(decode(encode(draft)),draft);
 const copy=await readHash(await shareHash(draft));
 assert.deepEqual(copy,draft);
 const route=trace(T,copy.lines[0]);
 assert.ok(route.length>90000);
 route.points=route.anchors.map((p,i)=>({...p,name:points[i].name}));
 const table=straddieStations(copy.lines,[route],copy.title,0,1);
 const station=table.stations[table.selected];
 const base=newStation(table.network,station.name),ref=stationReference(copy.title,station);
 const file=parseDesign(JSON.stringify(exportDesign(base,'',ref)));
 const [port]=file.mapSketch.ports;
 assert.equal(port.marker,'Offshore trial');
 assert.deepEqual([port.previous,port.next,port.levelM],['Point Lookout','Outer limit',-19]);
 assert.deepEqual([port.lon,port.lat],exampleSite);
 assert.deepEqual(stationPin(port.lon,port.lat),local(exampleSite));
 assert.deepEqual(exportDesign(file,''),base)
});
