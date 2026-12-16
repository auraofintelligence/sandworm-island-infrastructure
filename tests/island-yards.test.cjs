const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {trace,local}=require('../public/tunnel-plan.js');
const {straddieStart}=require('../public/straddie-start.js');
const {closestLaunch,yardLoad,yardStudy,sites}=require('../public/island-yards.js');
const routes=straddieStart().lines.map(l=>{
 const r=trace(T,l);
 return {...r,name:l.name,points:r.anchors.map((p,i)=>({...p,name:l.points[i].name}))}
});
const {fieldGrid,launchPoint,plantTarget,busTarget,readLots,contains,area,stripInLot,routeOption,sportsAreas,plantPad,rect}=require('../public/yard-plans.js');
const lots=readLots(require('../public/depot-parcels.json'));
const estate=readLots(require('../public/flinders-footprint.json'));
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
 const big=yardLoad(study.drives,4.5),small=yardLoad(study.drives,1.5);
 close(big.metres,96830.92);
 close(big.volume,small.volume*9);
 close(big.dry,big.volume*1.6);
 assert.equal(JSON.stringify(routes),before)
});

test('The aerial perimeter includes two reserves, the irrigation point and both phases',()=>{
 const site=yardStudy(routes,'hq'),point=fieldGrid(site.centre),edge=estate[0].ring;
 close(area(edge)/1e4,17.804);
 assert.deepEqual([...new Set(estate.slice(1).map(p=>p.lotplan))],['67SP104056','123SP311721']);
 assert.ok(contains(edge,local([153.42437,-27.506])));
 const sport=sportsAreas();
 assert.equal(sport.courts.length,32);assert.equal(sport.fields.length,2);
 close(sport.volume,6182.4);
 for(const pad of [plantPad,...sport.courts,...sport.fields]){
   assert.ok(rect(point,...pad).every(p=>contains(edge,p)))
 }
 const line=straddieStart().lines[1],axis=closestLaunch(site.route,launchPoint(site.centre));
 const proposal=routeOption(T,line,site.route,axis);
 assert.equal(proposal.plan.points[proposal.index].name,'Sandy Sports Club');
 assert.ok(contains(edge,launchPoint(site.centre)));
 assert.ok(Math.abs(proposal.delta)<10);
 assert.ok(!line.points.some(p=>p.name==='Sandy Sports Club'));
 assert.equal(routeOption(T,proposal.plan,proposal.route,axis),null);
 assert.deepEqual(proposal.plan.points.filter(p=>p.name&&p.name!==proposal.name),line.points.filter(p=>p.name))
});

test('Both North Link trials are anchored inside their own recorded lots with the earlier line preserved',()=>{
 const original=straddieStart().lines[4],before=JSON.stringify(original);
 for(const [site,id,length,change] of [[plantTarget,'137SL11490',39.75,-9.68],[busTarget,'99SP128334',80,76.06]]){
   const lot=lots.find(l=>l.lotplan===id);
   assert.ok(contains(lot.ring,site));
   close(area(lot.ring),lot.areaM2,25);
   const plan=routeOption(T,original,routes[4],closestLaunch(routes[4],site),site);
   const axis=closestLaunch(plan.route,site);
   close(axis.distance,0);close(plan.delta,change);
   const strip=stripInLot(lot.ring,site,axis.theta);
   close(strip.length,length);
   assert.ok(strip.ring.every(p=>contains(lot.ring,p)));
   assert.ok(plan.plan.points.every((p,i)=>i===2||p===original.points[i]));
   assert.equal(JSON.stringify(original),before);
   assert.equal(routeOption(T,plan.plan,plan.route,axis,site),null)
 }
});

test('moving or omitting a line never relocates the nominated study point',()=>{
 const line=straddieStart().lines.find(l=>l.name==='North link');
 line.points.forEach(p=>p.lon+=.015);
 const study=yardStudy([{...trace(T,line),name:line.name}],'depot');
 assert.deepEqual(study.centre,local(sites.depot.centre));
 assert.ok(study.axis.distance>500);
 assert.equal(yardStudy([],'depot').axis,null);
});

test('the 25 ground samples at each site are centred on the marked location',()=>{
 for(const [name,range] of [['hq',5.4],['depot',10]]){
   const {grid:key,centre}=sites[name],g=grid[key],m=g.metres.flat();
   close(g.lon[2],centre[0],1e-7);close(g.lat[2],centre[1],1e-7);
   assert.equal(m.length,25);
   close(Math.max(...m)-Math.min(...m),range)
 }
});

test('The HQ plan draws the four feed and hold areas on the same centres as the 3D plant',()=>{
 const {plot}=require('../public/flinders-plant-model.js');
 const {drawHQ}=require('../public/yard-drawing.js');
 const site=yardStudy(routes,'hq'),point=fieldGrid(site.centre);
 const [x,y,width,depth]=plantPad;
 assert.deepEqual([width,depth],[plot.width,plot.depth]);
 const pads=[],labels=[];
 const draw=club=>drawHQ({...site,land:estate,mode:'plan',club,scale:1,
   axis:closestLaunch(site.route,launchPoint(site.centre)),
   path:(polygon,edge,weight,fill)=>{if(fill)pads.push(polygon)},
   label:(pos,text)=>labels.push(text),dot:()=>{}});
 draw(false);
 for(const z of plot.rows)for(const u of [plot.feed,plot.sorted]){
   const pad=rect(point,x+u,y+z,20,18);
   assert.ok(pads.some(p=>JSON.stringify(p)===JSON.stringify(pad)))
 }
 assert.ok(labels.includes('Launch'));
 pads.length=0;draw(true);
 assert.ok(labels.includes('Sandy Sports'));
 assert.ok(!pads.some(p=>JSON.stringify(p)===JSON.stringify(rect(point,...plantPad))))
});
