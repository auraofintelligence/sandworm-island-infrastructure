const test=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {campusLayout,createCampus,padConflict}=require('../public/mallon-campus.js');
const {mallonAxis,mallonSouthAxis}=require('../public/station-axis.js');
const {fits,origin,southSite}=require('../public/mallon-layout.js');

const {x,z,yaw}=mallonAxis(T);
const hub=[x-origin[0]+44,z-origin[1]];
// The two 55 m launch beds share a back edge 37 m along the mapped axis.
const pads=[1,-1].map(sign=>{
 const offset=37-sign*27.5;
 return {x:x-origin[0]+offset*Math.cos(yaw),z:z-origin[1]-offset*Math.sin(yaw),
   angle:yaw+(sign<0?Math.PI:0),w:55,d:12}
});
const overlaps=(a,b)=>Math.abs(a.x-b.x)<(a.width+b.width)/2-1e-6&&
 Math.abs(a.z-b.z)<(a.depth+b.depth)/2-1e-6;

function check(plan){
 const {occupied,office,garden,roads,zones,solar,trees}=plan;
 assert.equal(occupied.length,4);
 assert.deepEqual([office.width,office.depth,garden.width,garden.depth],[16,11,38,30]);
 assert.ok(occupied.includes(office)&&occupied.includes(garden));
 assert.equal(zones.length,6);
 assert.ok(roads.length&&solar.length&&trees.length);
 const all=[...occupied,...roads,...zones,...solar];
 for(const a of all)assert.ok(fits(a.x,a.z,a.width/2,a.depth/2));
 for(const a of occupied){
   assert.ok(!all.some(b=>a!==b&&overlaps(a,b)));
   assert.ok(!trees.some(([x,z,r])=>overlaps(a,{x,z,width:r*2,depth:r*2})))
 }
 assert.equal(padConflict(pads,plan),false);
}

test('Mallon factory keeps both mapped drives clear with all 22 bank counts',()=>{
 for(let count=1;count<=22;count++){
   const plan=campusLayout(...hub,count,undefined,pads);
   check(plan);
   const {office,garden,occupied:[,shed]}=plan;
   assert.equal(garden.x,shed.x);
   assert.ok(garden.z+garden.depth/2<shed.z-shed.depth/2);
   assert.ok(office.x-office.width/2>shed.x+shed.width/2);
   assert.ok(office.z+office.depth/2<hub[1]-22);
 }
});

test('The rendered campus accepts the same reserves and detects shifted pads at every development',()=>{
 const plan=createCampus(T,new T.Group(),...hub,6,undefined,pads);
 check(plan);
 const [x,z]=plan.trees[0];
 for(const a of [...plan.occupied,plan.roads[0],plan.zones[0],plan.solar[0],{x,z}]){
   assert.equal(padConflict([{...pads[0],x:a.x,z:a.z}],plan),true)
 }
});

test('Slanted pad checks use Three.js yaw and do not exclude the whole bounding box',()=>{
 const pad={x:0,z:0,w:55,d:12,angle:Math.PI/4};
 const plan={occupied:[],zones:[],solar:[],roads:[],trees:[[16,16,1]]};
 assert.equal(padConflict([pad],plan),false);
 plan.trees=[[16,-16,1]];
 assert.equal(padConflict([pad],plan),true);
 plan.trees=[];
 plan.roads=[{x:0,z:14,width:70,depth:3}];
 assert.equal(padConflict([pad],plan),true);
 assert.equal(padConflict([pad],null),false);
});

test('A moved or flipped shed still has a clear office and archive site',()=>{
 for(const [x,z,n] of [[-45,28,5],[-70,30,16],[30,0,4]]){
   const plan=campusLayout(x,z,n,undefined,pads);
   check(plan);
 }
});

test('A manually placed plant remains fixed and blocks any conflicting launch',()=>{
 const plan=campusLayout(-70,-82,5,undefined,pads);
 assert.equal(plan.occupied[0].z,-82);
 assert.equal(padConflict(pads,plan),true);
 assert.equal(padConflict(pads,{...plan,occupied:plan.occupied.slice(1)}),false)
});

const axis=mallonSouthAxis(T);
const southPads=[{x:axis.x-southSite.origin[0],z:axis.z-southSite.origin[1],angle:axis.yaw,w:55,d:12}];

test('The compact South pilot fits its own traced boundary and either launch direction',()=>{
 assert.equal(southSite.maxBays,10);
 for(let n=1;n<=southSite.maxBays;n++){
   const plan=campusLayout(...southSite.hub,n,undefined,southPads,southSite);
   assert.equal(plan.occupied.length,4);
   assert.ok(plan.office&&plan.garden);
   assert.ok(plan.solar.length&&plan.trees.length>50);
   assert.equal(plan.zones.length,0);
   const fixed=[...plan.occupied,...plan.solar,...plan.roads];
   for(const a of fixed){
     assert.ok(southSite.fits(a.x,a.z,a.width/2,a.depth/2));
     assert.ok(!fixed.some(b=>a!==b&&overlaps(a,b)))
   }
   for(const [x,z,r] of plan.trees){
     assert.ok(southSite.fits(x,z,r,r));
     assert.ok(!fixed.some(a=>overlaps(a,{x,z,width:r*2,depth:r*2})))
   }
   assert.equal(padConflict(southPads,plan),false);
   assert.equal(padConflict([{...southPads[0],angle:axis.yaw+Math.PI}],plan),false)
 }
});

test('Garden and office can move separately and keep their local South positions after redraw',()=>{
 const pins={garden:[12,-20.5],office:[48,30]};
 const campus=createCampus(T,new T.Group(),...southSite.hub,10,undefined,southPads,southSite,pins);
 assert.match(campus.root.name,/South/);
 const moved=campusLayout(-54,20,10,undefined,southPads,southSite,pins);
 for(const p of [campus,moved]){
   for(const key of Object.keys(pins))assert.deepEqual([p[key].x,p[key].z],pins[key]);
   assert.equal(padConflict(southPads,p),false);
   assert.ok(!p.solar.some(a=>overlaps(a,p.office)))
 }
});

test('Invalid site pins fall back without hiding the launch, buildings or equipment',()=>{
 const plan=campusLayout(...southSite.hub,10,undefined,southPads,southSite,
    {garden:[southPads[0].x,southPads[0].z],office:[-39,-20.5]});
 assert.equal(plan.occupied.length,4);
 assert.equal(padConflict(southPads,plan),false);
 assert.ok(!overlaps(plan.office,plan.occupied[1]));
 assert.ok(!overlaps(plan.office,plan.garden));
});
