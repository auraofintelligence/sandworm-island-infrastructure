'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {profile}=require('../public/station-profile.js');
const {railway}=require('../public/station-rail.js');
const {junner}=require('../public/junner-path.js');
const {at,junnerShore}=require('../public/junner-site.js');
const {platformSite,railPoint,walk,toRailCamera,junnerLink}=require('../public/junner-rail.js');

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} vs ${b}`);
const land=junnerShore().map(([u,v])=>at(u,v));
function inland(x,z){
 let inside=false;
 for(let i=0,j=land.length-1;i<land.length;j=i++){
   const [a,b]=land[i],[c,d]=land[j];
   if((b>z)!==(d>z)&&x<a+(z-b)*(c-a)/(d-b))inside=!inside;
 }
 assert.ok(inside,`Outside Junner land at (${x.toFixed(2)}, ${z.toFixed(2)})`);
}

test('Junner rail crosses the central car park across the width of the forecourt',()=>{
 // The two public parking rows span u=1050..1108 on the Queensland concept.
 const [x,z]=railPoint(0);
 const [x0,z0]=at(1050,721),[x1,z1]=at(1108,510);
 assert.ok(x>x0&&x<x1&&z>z0&&z<z1);
 for(const offset of [-34,0,34]){
   const [a,b]=railPoint(offset);
   assert.ok(Math.abs(x-a)<.01&&Math.abs(z-b-offset)<.01);
   const [,,camX,,camZ]=toRailCamera([0,0,offset,0,profile.trackZ,12]);
   near(camX,a);near(camZ,b);
 }
 near(z-junner.half,platformSite.westZ);near(z+junner.half,platformSite.eastZ);
 for(let i=-junner.half;i<=junner.half;i++)inland(...railPoint(i));
});

test('The level transfer walk runs from the hall lift to the platform on land',()=>{
 const [u,v]=walk[0];
 assert.ok(Math.hypot(u-3.1,v-17.2)<.01,'The walk must start at the passenger lift');
 const {backX,westZ,eastZ,x}=platformSite;
 const [a,b]=walk.at(-1);
 near(a,x-profile.spacing);near(b,platformSite.z-junner.landing);
 near(walk.at(-2)[0],backX);near(walk.at(-2)[1],b);
 near(a-backX,profile.platformWidth/2);
 assert.ok(a>=backX&&a<x&&b>westZ&&b<eastZ,'The walk must reach the platform');
 for(let i=1;i<walk.length;i++){
   const [x0,z0]=walk[i-1],[x1,z1]=walk[i];
   for(let j=0;j<=100;j++)inland(x0+(x1-x0)*j/100,z0+(z1-z0)*j/100);
 }
});
test('The rendered Junner cutaway has two passenger bores and the hall passage meets the platform',()=>{
 const old=global.document;
 global.document={createElement:()=>({getContext:()=>({
   fillRect(){},fillText(){},beginPath(){},moveTo(){},lineTo(){},arc(){},fill(){},
   createRadialGradient:()=>({addColorStop(){}})
 })})};
 try{
   const platform=new T.Group(),below=new T.Group(),addPerson=()=>{};
   below.add(platform);
   const tick=railway(T,platform,'junner',addPerson,below);
   junnerLink(T,below,{addPerson});
   const holes=platform.getObjectByName('Exposed station section').geometry.parameters.shapes.holes;
   assert.equal(holes.length,2);
   const [foot,track]=holes.map(h=>h.curves[0]);
   for(const bore of [foot,track]){
     near(bore.xRadius,profile.diameter/2);
     near(bore.yRadius,profile.diameter/2)
   }
   near(-track.aX,profile.trackZ);near(foot.aX-track.aX,profile.spacing);
   near(track.aY,profile.deck+profile.trainHeight/2-profile.carrier);
   near(foot.aY,profile.deck+profile.floorDrop);

   platform.position.set(platformSite.x-profile.trackZ,0,platformSite.z);
   platform.rotation.y=Math.PI/2;
   const landing=platform.localToWorld(new T.Vector3(junner.landing,profile.deck,-foot.aX));
   near(landing.x,walk.at(-1)[0]);near(landing.z,walk.at(-1)[1]);
   for(const count of [1,2,3,4]){
     tick(0,count);
     const pods=platform.children.filter(o=>o.visible&&o.name.startsWith('Autonomous pod'));
     assert.equal(pods.length,count);
     for(const pod of pods){
       near(pod.position.z,-track.aX);near(pod.position.y,profile.deck)
     }
   }
 }finally{if(old===undefined)delete global.document;else global.document=old}
});
