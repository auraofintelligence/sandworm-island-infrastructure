const {test}=require('node:test');
const assert=require('node:assert/strict');
const {straddieStart}=require('../public/straddie-start.js');
const {tourNetwork}=require('../public/tour-straddie.js');
const {network}=require('../public/island-dispatch.js');
const {local,trace}=require('../public/tunnel-plan.js');
const T=require('../public/three.min.js');

test('The eight route drawings and the extra Adder Rock link match Studio V11',()=>{
 const {routes,stations}=tourNetwork(),{lines}=straddieStart();
 assert.equal(routes.length,9);
 assert.equal(routes[8].name,'Adder Rock link');
 assert.equal(stations.length,60);
 assert.equal(new Set(stations.map(s=>s.point.join(','))).size,stations.length);
 const drawn=lines.map(line=>{
   const path=trace(T,line);
   return {...path,points:line.points.map((p,j)=>({...p,...path.anchors[j]}))}
 });
 const graph=network(drawn);
 assert.equal(graph.markers,74);
 assert.equal(graph.stops.length,stations.length);
 for(const {name,point,lines:servedBy} of stations){
   const first=lines[servedBy[0]].points.find(p=>p.name===name);
   assert.deepEqual(point,local([first.lon,first.lat]),name);
   assert.deepEqual(new Set(servedBy),graph.stops.find(s=>s.name===name).lines,name)
 }
 routes.forEach(({name,colour,loop,stops,description},i)=>{
   assert.equal(name,lines[i].name);
   assert.equal(colour,lines[i].colour);
   assert.equal(loop,lines[i].loop);
   assert.deepEqual(stops.map(s=>s.name),lines[i].points.filter(p=>p.name).map(p=>p.name));
   assert.ok(description.length>0)
 })
});

test('The tour retains every Studio bend and each line’s own platform coordinates',()=>{
 const {routes}=tourNetwork(T),{lines}=straddieStart();
 routes.forEach(({name,path,markers,stops},i)=>{
   const studio=trace(T,lines[i]);
   assert.equal(path.length,studio.path.length,name);
   path.forEach((p,j)=>assert.deepEqual(p,studio.path[j],name+' sample '+j));
   const platforms=studio.anchors.filter((_,j)=>lines[i].points[j].name);
   assert.equal(markers.length,platforms.length,name);
   markers.forEach(({station,x,z,at},j)=>{
     assert.equal(station,stops[j]);
     const expected=platforms[j];
     assert.deepEqual([x,z,at],[expected.x,expected.z,expected.at],name+' · '+station.name)
   })
 })
});

test('Trips follow the sampled curves in order, including reverse travel and loop closures',()=>{
 const {trips,routes}=tourNetwork(T);
 for(const {name,legs} of trips)for(const {line,stops,path,direction} of legs){
   const route=routes[line],samples=route.path;
   const index=stop=>samples.findIndex(p=>p.at===route.markers[route.stops.indexOf(stop)].at);
   let cursor=index(stops[0]);
   const end=index(stops.at(-1));
   const message=name+' via '+route.name;
   assert.ok(cursor>=0&&end>=0&&path.length>1,message);
   assert.ok(direction===1||direction===-1,message);
   // The first and last samples of a closed line describe the same position.
   const positions=path.filter((p,i)=>!i||p.x!==path[i-1].x||p.z!==path[i-1].z);
   const span=(end-cursor)*direction;
   assert.ok(span>0||route.loop,message);
   assert.equal(positions.length,1+span+(span<0?samples.length-1:0),message);
   for(const {x,z} of positions){
     assert.deepEqual([x,z],[samples[cursor].x,samples[cursor].z],message);
     cursor+=direction;
     if(cursor===samples.length)cursor=1;
     if(cursor<0)cursor=samples.length-2
   }
 }
});

test('Every suggested trip follows adjacent stops and changes only at a shared station',()=>{
 const {trips,routes}=tourNetwork();
 assert.equal(new Set(trips.map(t=>t.name)).size,8);
 for(const {name,legs} of trips){
   assert.equal(legs[0].stops[0].name,'Junner Street');
   legs.forEach(({line,stops},i)=>{
     const route=routes[line];
     if(i)assert.equal(legs[i-1].stops.at(-1),stops[0],name);
     assert.ok(stops.length>=2);
     stops.forEach((s,j)=>{
       assert.ok(s.lines.includes(line),s.name);
       if(!j)return;
       const step=Math.abs(route.stops.indexOf(s)-route.stops.indexOf(stops[j-1]));
       assert.ok(step===1||(route.loop&&step===route.stops.length-1),name)
     })
   })
 }
 const arrivals=trips.map(t=>t.legs.at(-1).stops.at(-1).name);
 assert.deepEqual(arrivals,['One Mile','Mallon Street Park & Ride','Bummiera · Brown Lake Drive','Dunwich Airport',
   'Amity Point · Campground','Adder Rock West · Beach Access','Point Lookout · Gorge Walk','Main · Campground'])
});
