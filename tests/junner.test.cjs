'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {junner,carrierAt,gapAt,railAt,routeFit,extent}=require('../public/junner-path.js');
const {containerLength,highCube}=require('../public/station-sweep.js');
const {at,junnerShore}=require('../public/junner-site.js');
const {alignment,platformSite,railPoint,walk}=require('../public/junner-rail.js');

const land=junnerShore().map(([u,v])=>at(u,v));
const route=alignment.map(([x,z])=>({x,z}));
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
   assert.ok(route.some(p=>Math.hypot(p.x-a,p.z-b)<.6),'Route misses the platform');
 }
 for(let i=-45;i<=45;i++)inland(...railPoint(i));
});

test('Both approaches leave the sheet and ease into 150 m curves with inland tangents',()=>{
 const {x,z}=platformSite;
 const a=route[0],b=route.at(-1);
 assert.ok(a.x>x+180&&b.x>x+180&&a.z>z+200&&b.z<z-200);
 assert.ok(route[1].x<a.x&&route.at(-2).x<b.x);
 assert.equal(route[1].z,a.z);assert.equal(route.at(-2).z,b.z);
 for(let m=-45;m<=45;m++)assert.deepEqual(railAt(m),railPoint(m));
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 let min=Infinity,last=0;
 for(let i=1;i<route.length-1;i++){
   const [p,q,r]=route.slice(i-1,i+2);
   const cross=(q.x-p.x)*(r.z-p.z)-(q.z-p.z)*(r.x-p.x);
   const k=2*cross/(dist(p,q)*dist(q,r)*dist(r,p));
   assert.ok(Math.abs(k-last)<.00029,'Abrupt curvature at point '+i);
   min=Math.min(min,1/Math.abs(k));last=k
 }
 assert.ok(Math.abs(min-150)<.0001)
});

test('40 ft rigid carrier clears straights, transitions and both arcs at Junner',()=>{
 const {diameter,pivots,edge,railDrop}=junner;
 assert.equal(containerLength,12.192);assert.equal(pivots,8.6);
 assert.equal(Math.round(routeFit.gap*1000),102);
 assert.equal(routeFit.radius,diameter/2);
 assert.ok(edge-highCube.width/2>.1);
 // Independent closest-point check along the rendered alignment. Sample
 // the two side midpoints and intermediate sections as well as all corners.
 const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
 let min=Infinity;
 for(let m=-extent+7;m<=extent-7;m+=.5){
   const pose=carrierAt(m);
   const live=gapAt(m,pose);
   assert.ok(live>=routeFit.gap-.00001&&live<=routeFit.straightGap+.00001);
   if(!m||Math.abs(m)<37)assert.ok(Math.abs(live-routeFit.straightGap)<1e-8);
   assert.ok(Math.abs(Math.hypot(...sub(pose.front,pose.rear))-pivots)<1e-8);
   const points=Array.from({length:65},(_,i)=>railAt(m-8+i*.25));
   for(let j=-4;j<=4;j++)for(const side of [-1,1]){
     const p=pose.at(containerLength*j/8,side*highCube.width/2);
     let best=Infinity;
     for(let i=1;i<points.length;i++){
       const d=sub(points[i],points[i-1]),v=sub(p,points[i-1]);
       const t=Math.max(0,Math.min(1,dot(d,v)/dot(d,d)));
       best=Math.min(best,Math.hypot(v[0]-d[0]*t,v[1]-d[1]*t))
     }
     min=Math.min(min,diameter/2-Math.hypot(best,Math.max(railDrop,routeFit.height-railDrop)))
   }
 }
 assert.ok(min>.10&&Math.abs(min-routeFit.gap)<.0001,'Sampled radial gap '+min);
});

test('The level transfer walk runs from the hall lift to the platform on land',()=>{
 const [u,v]=walk[0];
 assert.ok(Math.hypot(u-3.1,v-17.2)<.01,'The walk must start at the passenger lift');
 const {backX,westZ,eastZ,x}=platformSite;
 const [a,b]=walk.at(-1);
 assert.ok(a>=backX&&a<x&&b>westZ&&b<eastZ,'The walk must reach the platform');
 for(let i=1;i<walk.length;i++){
   const [x0,z0]=walk[i-1],[x1,z1]=walk[i];
   for(let j=0;j<=100;j++)inland(x0+(x1-x0)*j/100,z0+(z1-z0)*j/100);
 }
});
