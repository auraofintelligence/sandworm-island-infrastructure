const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {southSite}=require('../public/mallon-layout.js');
const {mallonRoute,mallonDatum,mallonReserve,yardVariant}=require('../public/mallon-route.js');
const {entryPlan,rear}=require('../public/mallon-entry.js');
const {campusLayout,fitsRect,overlapsRect}=require('../public/mallon-campus.js');
const {southEntry}=require('../public/mallon-south-entry.js');

function launch(option){
 // A Studio adoption reopens under the default URL with the saved geometry.
 const draft=mallonRoute(T,undefined,option),snapshot=structuredClone(draft);
 const route=mallonRoute(T,draft,'original');
 assert.equal(yardVariant(route),option);
 const datum=mallonDatum(T,route,true),{x,z,turn:angle}=datum;
 const pad={x:x+27.5*Math.cos(angle),z:z-27.5*Math.sin(angle),angle};
 assert.deepEqual(route,snapshot);
 assert.deepEqual(draft,snapshot);
 return {pad,datum,reserve:mallonReserve(T,route,true)}
}
const world=(frame,{x,z,angle=0})=>({
 x:frame.x+x*Math.cos(frame.angle)+z*Math.sin(frame.angle),
 z:frame.z-x*Math.sin(frame.angle)+z*Math.cos(frame.angle),
 angle:frame.angle+angle
});
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} vs ${b}`);

// Bank limits are for the linked yard. Record the gate-to-bay run in metres
// and the intended fixtures so an automatic relocation cannot conceal a clash.
const layouts=[
 ['original',6,49.243,[-50,-16],[-47,27],[-24,-36]],
 ['shared-north',6,42.557,[-50,-16],[-47,27],[-24,-36]],
 ['north',6,42.126,[-50,-16],[-47,27],[-24,-36]],
 ['south',8,42.634,[50,-17],[31,26],[-60,-36]],
 ['both',8,42.815,[51,-17.5],[30,26],[-60,-36]]
];
for(const [option,max,metres,shopCentre,garden,office] of layouts){
 test('South approach on '+option+' connects the feed gate to the open end of the launch shed',()=>{
   const {pad,datum,reserve}=launch(option);
   const full=southEntry(southSite,pad,max,option);
   assert.ok(full);
   const {hub,shop,lanes,pins,length,point}=full;
   assert.equal(+length.toFixed(3),metres);
   assert.deepEqual(pins,{garden,office});
   assert.deepEqual([shop.x,shop.z],shopCentre);
   const linked=entryPlan(southSite,rear(datum,true),max,option);
   near(linked.length,length);
   near(linked.bed.x,reserve[0].x);near(linked.bed.z,reserve[0].z);
   near(linked.bed.angle,reserve[0].angle);
   const start=world(pad,point(0)),gate=world(hub,{x:-8,z:0});
   near(start.x,gate.x);near(start.z,gate.z);near(start.angle,gate.angle);
   near(point(2.5).x,point(0).x+2.5);near(point(2.5).z,point(0).z);
   near(point(length-2.5).angle,0);
   near(point(length).x,0);near(point(length).z,0);near(point(length).angle,0);
   for(let bays=1;bays<=max;bays++){
     const layout=southEntry(southSite,pad,bays,option);
     assert.deepEqual(layout.hub,hub);
     assert.deepEqual(layout.shop,shop);
     assert.deepEqual(layout.pins,pins);
     near(layout.length,length);
     const site={plantYaw:hub.angle,shopYaw:shop.angle,shopWidth:shop.width,shopDepth:shop.depth,
       dx:shop.x-hub.x,dz:shop.z-hub.z,lanes};
     const plan=campusLayout(hub.x,hub.z,bays,site,reserve,southSite,pins);
     for(const k of ['garden','office'])assert.deepEqual([plan[k].x,plan[k].z],pins[k]);
     const rectangles=[...plan.occupied,...lanes];
     for(const [i,a] of rectangles.entries()){
       assert.ok(fitsRect(southSite,a));
       assert.ok(![...reserve,...rectangles.slice(i+1)].some(b=>overlapsRect(a,b)))
     }
     const obstacles=[...plan.occupied.slice(1),...plan.solar,...plan.roads,...plan.zones,
       ...plan.trees.map(([x,z,r])=>({x,z,width:2*r,depth:2*r}))];
     // Sweep every 5 cm with a further 5 cm on each side of the EV.
     // Half a vehicle spans the gate at each end of the approach.
     for(let s=0;s<length;s+=.05){
       const p=point(s),q=point(s+.000001),car={...world(pad,p),width:4.6,depth:2.52};
       near((q.x-p.x)*1e6,-Math.cos(p.angle));
       near((q.z-p.z)*1e6,Math.sin(p.angle));
       assert.ok(fitsRect(southSite,car));
       if(s>=car.width/2)assert.ok(!overlapsRect(car,plan.occupied[0]));
       if(s<=length-car.width/2)assert.ok(!overlapsRect(car,reserve[0]));
       assert.ok(!obstacles.some(a=>overlapsRect(a,car)));
       const road={...car,width:.05,depth:4.6};
       assert.ok(fitsRect(southSite,road));
       assert.ok(!obstacles.some(a=>overlapsRect(a,road)));
       if(s>.03)assert.ok(!overlapsRect(road,plan.occupied[0]));
       if(s<length-.03)assert.ok(!overlapsRect(road,reserve[0]))
     }
   }
   for(let bays=max+1;bays<=southSite.maxBays;bays++){
     assert.equal(southEntry(southSite,pad,bays,option),null);
     assert.equal(entryPlan(southSite,pad,bays,option),null)
   }
   assert.equal(southEntry(southSite,{...pad,x:pad.x+100},max,option),null)
 })
}
