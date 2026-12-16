const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {trace,local}=require('../public/tunnel-plan.js');
const {straddieStart}=require('../public/straddie-start.js');
const {yardLayout,yardLoad,yardStudy,sites}=require('../public/island-yards.js');
const routes=straddieStart().lines.map(l=>{
 const r=trace(T,l);
 return {...r,name:l.name,points:r.anchors.map((p,i)=>({...p,name:l.points[i].name}))}
});
const grid=require('../public/yard-terrain.json');
const close=(v,expected,precision=.01)=>assert.ok(Math.abs(v-expected)<precision,v+' vs '+expected);

test('Flinders launch follows the saved curve and Main Beach stays at the airport junction',()=>{
 const before=JSON.stringify(routes);
 const study=yardStudy(routes,'hq');
 close(study.axis.distance,136.31);
 close(study.axis.miss,.105);
 close(study.airportGap,1487.09);
 assert.equal(study.airport.name,'Dunwich Airport');
 assert.deepEqual(study.drives.map(r=>r.name),['Flinders loop','Main Beach']);
 close(yardLayout(study).hectares,6.6);
 close(yardLayout(study,true).hectares,3.696);
 const big=yardLoad(study.drives,4.5),small=yardLoad(study.drives,1.5);
 close(big.metres,96830.92);
 close(big.volume,small.volume*9);
 close(big.dry,big.volume*1.6);
 assert.equal(JSON.stringify(routes),before)
});

test('Industry Court is a bidirectional launch with space for a depot on either side',()=>{
 const study=yardStudy(routes,'depot'),a=study.axis;
 close(a.distance,0,.001);
 close(a.miss,1.64);
 close(a.at,1757.02);
 close(study.route.length-a.at,14747.77);
 const station=study.route.points.find(p=>p.name==='Industry Court');
 close(a.x,station.x);close(a.z,station.z);
 for(const side of [1,-1]){
   const {hub,width,plots,transfer}=yardLayout(study,false,side);
   const across=(hub[1]-a.z)*Math.cos(a.theta)-(hub[0]-a.x)*Math.sin(a.theta);
   close(across,side*58);
   assert.ok(Math.abs(across)-width/2>6);
   assert.equal(plots.length,3);
   assert.equal(transfer[0],plots[2][0]);
   const [x,z]=transfer[1];
   close((z-a.z)*Math.cos(a.theta)-(x-a.x)*Math.sin(a.theta),0);
   close(Math.hypot(transfer[0][0]-x,transfer[0][1]-z),34)
 }
});

test('moving or omitting a line never relocates the nominated study point',()=>{
 const line=straddieStart().lines.find(l=>l.name==='North link');
 line.points.forEach(p=>p.lon+=.015);
 const study=yardStudy([{...trace(T,line),name:line.name}],'depot');
 assert.deepEqual(study.centre,local(sites.depot.centre));
 assert.ok(study.axis.distance>500);
 assert.equal(yardLayout(study),null);
 assert.equal(yardStudy([],'depot').axis,null);
 assert.equal(yardLayout(yardStudy(routes,'mallon')),null)
});

test('the 25 ground samples at each site are centred on the marked location',()=>{
 for(const [name,range] of [['hq',5.4],['depot',10]]){
   const {grid:key,centre}=sites[name],g=grid[key],m=g.metres.flat();
   close(g.lon[2],centre[0],1e-7);close(g.lat[2],centre[1],1e-7);
   assert.equal(m.length,25);
   close(Math.max(...m)-Math.min(...m),range)
 }
});
