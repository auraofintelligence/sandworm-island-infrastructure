const test=require('node:test');
const assert=require('node:assert/strict');
const {tunnelFit}=require('../public/station-fit.js');
const {profile}=require('../public/station-profile.js');

test('Shuttle and platform rectangles stay inside their separate clear circles',()=>{
 const f=tunnelFit();
 assert.equal(f.radius,profile.diameter/2);
 assert.equal(f.width,profile.trainWidth);
 assert.equal(f.height,profile.trainHeight);
 assert.ok(f.delta>0);
 const top=profile.ceiling-profile.floorDrop;
 for(const y of [top,profile.floorDrop])assert.ok(Math.hypot(profile.platformWidth/2,y)<f.radius);
 assert.ok(profile.spacing>profile.diameter);
});

test('full-width skate changes the minimum diameter, including for a high cube',()=>{
 const standard=tunnelFit('standard'),high=tunnelFit('high');
 assert.equal(Math.round(standard.delta*500),109);
 assert.equal(Math.round(high.delta*500),-10);
 assert.ok(tunnelFit('standard',profile.diameter,0).delta>0);
 assert.ok(tunnelFit('high',profile.diameter,0).delta>0);
 assert.ok(tunnelFit('high',5).delta>0);
 assert.equal(tunnelFit('high',5,.55).diagonal,Math.hypot(2.438,2.896+.55));
 assert.equal(tunnelFit('shuttle',3,.55).carrier,0);
});
