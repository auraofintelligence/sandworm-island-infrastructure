const test=require('node:test');
const assert=require('node:assert/strict');
const {tunnelFit}=require('../scripts/freight-study.mjs');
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

const {sweptFit,trialDiameter}=require('../scripts/freight-study.mjs');
test('40 ft high cube passes the trial turn but overlaps at the current station datum',()=>{
 const trial=sweptFit(tunnelFit('high',4.30),150,8.6);
 assert.equal(Math.round(trial.inner*1000),62);
 assert.equal(Math.round(trial.outer*1000),61);
 assert.equal(Math.round(trial.gap*1000),102);
 assert.equal(Math.round(trial.straightGap*1000),140);
 assert.equal(trialDiameter(trial,150,8.6),4.30);
 assert.equal(Math.round(sweptFit(tunnelFit('high'),150,8.6,profile.trainHeight/2).gap*1000),-309);
 assert.ok(sweptFit(trial,30,8.6).gap<0);
});
test('swept extremes agree with sampling the rigid box including the middle of both sides',()=>{
 for(const bend of [30,60,150,300])for(const spacing of [6,8.6,11]){
   const f=sweptFit(tunnelFit('high',4.3),bend,spacing);
   let worst=0;
   const offset=Math.sqrt(bend**2-(spacing/2)**2);
   for(let i=-100;i<=100;i++)for(const side of [-1,1]){
     const lateral=Math.hypot(f.length*i/200,offset+side*f.width/2)-bend;
     worst=Math.max(worst,Math.hypot(lateral,f.height/2));
   }
   assert.ok(Math.abs(f.required-2*worst)<1e-10);
 }
});
test('trial button rounds up and fits every slider limit with its requested gap',()=>{
 for(const vehicle of ['standard','high'])for(const carrier of [0,.3,.8])for(const bend of [30,150,300])for(const span of [6,8.6,11]){
   const d=trialDiameter(tunnelFit(vehicle,4,carrier),bend,span);
   const {gap}=sweptFit(tunnelFit(vehicle,d,carrier),bend,span);
   assert.ok(d>=3&&d<=5.5&&gap>=.1&&gap<.105);
 }
});
