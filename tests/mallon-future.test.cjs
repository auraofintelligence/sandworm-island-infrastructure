const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {northSite,southSite}=require('../public/mallon-layout.js');
const {mallonAxis,mallonSouthAxis}=require('../public/station-axis.js');
const {mallonRoute,mallonStudy}=require('../public/mallon-route.js');
const {straddieStart}=require('../public/straddie-start.js');
const {trace}=require('../public/tunnel-plan.js');
const {proposedStation,siteRoutes,stationFootprint}=require('../public/mallon-future.js');
const {fitsRect}=require('../public/mallon-campus.js');
const {stopFor}=require('../public/tour-scenes.js');

test('Mallon time steps keep both island-tour sites and use no parking still for the aerial',()=>{
 const site=stopFor('#site');
 for(const key of ['before','north','after','south-before','south','south-after'])assert.equal(stopFor('#site/'+key),site);
 assert.deepEqual(site.views.map(v=>v.label),['Before works','Launch yard','After works']);
 assert.match(site.views[0].action,/view=site&aerial=1/);
 assert.match(site.views[2].action,/view=site&after=1/);
 assert.ok(site.views.every(v=>!v.image));
 assert.match(stopFor('#dive/hopper').views.find(v=>v.key==='hopper').action,/view=launch&step=hopper/);
});
for(const [choice,parcel,datum,bearing] of [['shared-north',northSite,mallonAxis,38.264],['south',southSite,mallonSouthAxis,34.268]]){
 test(choice+' solar study fits the parcel and shares the station bearing and all three mapped approaches',()=>{
   const route=mallonRoute(T,undefined,choice),axis=datum(T,route);
   const plan=proposedStation(T,parcel,axis),[x,z]=parcel.origin;
   assert.ok(fitsRect(parcel,plan.userData.plan));
   assert.ok(Math.abs(axis.bearing-bearing)<.001);
   assert.equal(plan.position.x+x,axis.x);assert.equal(plan.position.z+z,axis.z);
   assert.equal(plan.rotation.y,axis.yaw);
   assert.equal(stationFootprint(parcel,{...axis,z:axis.z+500}),null);
   const model=siteRoutes(T,parcel,axis,route,choice);
   const project=mallonStudy(T,straddieStart(),choice);
   for(const name of ['Dunwich','Bummiera line','Airport line']){
     const link=project.lines.find(line=>line.name===name);
     const projected=model.getObjectByName(name).geometry.attributes.position;
     const path=trace(T,link).path.filter(p=>Math.abs(p.x-x)<=230&&Math.abs(p.z-z)<=230);
     assert.ok(projected.count>=6);
     for(let i=0;i<projected.count;i+=6){
       const p=path[i/6];
       assert.ok(Math.abs((projected.getX(i)+projected.getX(i+2))/2+x-p.x)<.00003);
       assert.ok(Math.abs((projected.getZ(i)+projected.getZ(i+2))/2+z-p.z)<.00003)
     }
   }
 })
}
