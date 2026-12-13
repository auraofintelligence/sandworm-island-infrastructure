'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {at,junnerShore}=require('../public/junner-site.js');
const {alignment,platformSite,railPoint,walk}=require('../public/junner-rail.js');

const land=junnerShore().map(([u,v])=>at(u,v));
const curve=new T.CatmullRomCurve3(alignment.map(([x,z])=>new T.Vector3(x,0,z)));
const route=curve.getPoints(1000);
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

test('Both Junner approaches bend back inland and stay under the island',()=>{
 // Sample the actual curve drawn by the viewer, including the bends between knots.
 for(const {x,z} of route)inland(x,z);
 const {x,z}=platformSite;
 const a=curve.getPoint(0),b=curve.getPoint(1);
 assert.ok(a.x>x+90&&b.x>x+90&&a.z>z&&b.z<z);
 assert.ok(curve.getTangent(0).x<-.9&&curve.getTangent(1).x>.9);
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
