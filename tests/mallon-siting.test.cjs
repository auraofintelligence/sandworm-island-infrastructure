const test=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {northSite,southSite}=require('../public/mallon-layout.js');
const {campusLayout,padConflict}=require('../public/mallon-campus.js');
const {mallonRoute,mallonReserve}=require('../public/mallon-route.js');
const {siteHub,siteLimit}=require('../public/mallon-siting.js');

for(const choice of ['original','shared-north','north','south','both']){
 test('Production, test shed and crew buildings stay clear of the '+choice+' alignment',()=>{
   const route=mallonRoute(T,undefined,choice);
   for(const parcel of [northSite,southSite]){
     const south=!!parcel.compact;
     const limit=siteLimit(T,parcel,route);
     assert.equal(limit,south&&(choice==='south'||choice==='both')?6:parcel.maxBays);
     assert.equal(siteHub(T,parcel,route,limit+1),null);
     const pads=mallonReserve(T,route,south),start=siteHub(T,parcel,route,5);
     // Check the whole assembled launch area, including when the opposite
     // site's single-stop line was saved as the current route.
     for(const {x,z,w,d,angle} of pads)for(const i of [-1,1])for(const j of [-1,1]){
       const corner=new T.Vector3(i*w/2,0,j*d/2).applyAxisAngle(new T.Vector3(0,1,0),angle);
       assert.ok(parcel.fits(x+corner.x,z+corner.z,0,0));
     }
     if(choice==='original')assert.deepEqual(start,south?parcel.hub:[-59.738,-24.215]);
     for(let count=1;count<=limit;count++){
       const hub=siteHub(T,parcel,route,count);
       assert.deepEqual(hub,start,'Keep the plant in place as banks are added');
       const plan=campusLayout(...hub,count,undefined,pads,parcel);
       assert.equal(plan.occupied.length,4);
       assert.ok(plan.office&&plan.garden);
       assert.equal(plan.zones.length,south?0:6);
       assert.equal(padConflict(pads,plan),false);
       for(const a of plan.occupied){
         assert.ok(parcel.fits(a.x,a.z,a.width/2,a.depth/2));
       }
     }
   }
 });
}

test('Testing a different line or moving an accepted point does not mutate the saved site',()=>{
 const draft=mallonRoute(T,undefined,'original');
 const hub=siteHub(T,southSite,draft,5);
 hub[0]=999;
 assert.deepEqual(siteHub(T,southSite,draft,5),southSite.hub);
 draft.points=mallonRoute(T,draft,'both').points;
 assert.notDeepEqual(siteHub(T,southSite,draft,5),southSite.hub);
 assert.equal(siteLimit(T,southSite,draft),6);
});
