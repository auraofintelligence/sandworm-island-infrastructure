const test=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {campusLayout,createCampus,padConflict,overlapsRect,fitsRect}=require('../public/mallon-campus.js');
const {northSite,southSite,spine}=require('../public/mallon-layout.js');
const {mallonReserve,mallonRoute}=require('../public/mallon-route.js');
const route=mallonRoute(T);
const northPads=mallonReserve(T,route),southPads=mallonReserve(T,route,true);
const site={dx:2,dz:-60,sign:-1,shopWidth:34,shopDepth:20,plantYaw:.37,shopYaw:-.47,
 lanes:[{x:16,z:-22,w:55,d:7,angle:-.27}]};
const offset=(point,u,v)=>new T.Vector3(u,0,v)
 .applyAxisAngle(new T.Vector3(0,1,0),point.angle)
 .add(new T.Vector3(point.x,0,point.z));

test('A rotated rectangle can cross the North notch even with all four corners inside',()=>{
 const rect={x:-22,z:-69,width:30,depth:7,angle:.26};
 for(const u of [-15,15])for(const v of [-3.5,3.5]){
   const {x,z}=offset(rect,u,v);
   assert.ok(northSite.fits(x,z,0,0));
 }
 assert.equal(fitsRect(northSite,rect),false);
 assert.equal(fitsRect(northSite,{...rect,z:0}),true);
 assert.equal(fitsRect(northSite,{...rect,angle:NaN}),false);
});

test('An oriented pad checks both sets of axes and permits touching edges',()=>{
 const a={x:2,z:-4,width:30,depth:5,angle:Math.PI/3};
 const {x,z}=offset(a,0,4);
 const b={x,z,w:22,d:3,angle:a.angle};
 assert.equal(overlapsRect(a,b),false);
 assert.equal(overlapsRect(b,a,.1),true);
 assert.equal(overlapsRect(a,{...b,angle:-.57}),true);
 const plan={occupied:[a],roads:[],zones:[],trees:[],solar:[]};
 assert.equal(padConflict([b],plan),false);
 assert.equal(padConflict([{...b,angle:-.57}],plan),true);
});

function verify(parcel,plan,pads,lanes){
 assert.ok(plan.garden&&plan.office);
 assert.equal(padConflict(pads,plan),false);
 // Access lanes are allowed into the two working pads, nowhere else.
 assert.equal(padConflict(lanes,{...plan,occupied:plan.occupied.slice(2)}),false);
 const fixed=[...plan.occupied,...plan.zones,...plan.roads,...plan.solar];
 fixed.forEach((a,i)=>{
   assert.ok(fitsRect(parcel,a));
   assert.ok(!fixed.slice(i+1).some(b=>overlapsRect(a,b)));
 });
 for(const [x,z,r] of plan.trees){
   assert.ok(!fixed.some(a=>overlapsRect(a,{x,z,w:2*r,d:2*r})));
 }
}

test('Plant rotates about transfer, shop about its own centre, reuse roads stay connected',()=>{
 const [x,z]=[-45,-5],p=campusLayout(x,z,5,site,northPads,northSite);
 const [plant,shop]=p.occupied,centre=offset({x,z,angle:site.plantYaw},spine(5).centre,0);
 assert.ok(Math.hypot(plant.x-centre.x,plant.z-centre.z)<1e-8);
 assert.equal(plant.angle,site.plantYaw);
 assert.deepEqual(shop,{x:x+site.dx,z:z+site.dz,width:34,depth:20,angle:site.shopYaw});
 assert.equal(p.zones.length,6);
 verify(northSite,p,northPads,site.lanes);
 const connected=new Set([plant,shop]);
 for(let i=0;i<p.roads.length;i++)for(const r of p.roads){
   if([...connected].some(a=>overlapsRect(a,r,.001)))connected.add(r);
 }
 assert.ok(p.roads.every(r=>connected.has(r)));
 assert.ok(p.zones.every(a=>p.roads.some(r=>overlapsRect(a,r,.001))));
});

test('A reserved lane displaces a mobile office, a garden, and movable plantings',()=>{
 const lane={x:35,z:44,w:60,d:8,angle:.14};
 const plan=campusLayout(-45,-5,5,{...site,lanes:[lane]},northPads,northSite,
   {garden:[48,44],office:[15,44]});
 verify(northSite,plan,northPads,[lane]);
 assert.equal(plan.zones.length,6);
});

test('South uses the compact working shed and omits the reuse pads after independent rotations',()=>{
 const compact={dx:20,dz:-41,sign:1,shopWidth:34,shopDepth:20,plantYaw:.08,shopYaw:-.22,
   lanes:[{x:25,z:31,w:36,d:6,angle:.11}]};
 const p=createCampus(T,new T.Group(),-56,19,5,compact,southPads,southSite);
 verify(southSite,p,southPads,compact.lanes);
 assert.equal(p.zones.length,0);
});
