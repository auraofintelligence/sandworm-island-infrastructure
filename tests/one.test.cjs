'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {bankHeight}=require('../public/one-bank.js');
const {at,bays,coast,landing,pontoonCentre,ramp,roadAxis,shuttleRoute,trafficPhases}=require('../public/one-layout.js');

// Model coordinates are in metres, with positive z inland at the crossing.
test('The Yabby Street station pad stays flat and the cemetery rises above it',()=>{
 for(let x=-14;x<=14;x+=.25)for(let z=10;z<=26.5;z+=.25)assert.equal(bankHeight(x,z),0);
 for(let x=14;x<=100;x+=.25){
   assert.equal(bankHeight(x,10.2),0);
   assert.equal(bankHeight(x,roadAxis(x)+4),0);
   if(x<21)continue;
   const low=bankHeight(x,12),mid=bankHeight(x,15),high=bankHeight(x,28);
   assert.ok(low>=0&&low<mid&&mid<high&&high>=3&&high<4,'Bank profile at x='+x);
 }
 assert.ok(bankHeight(0,32)>3);
});

function contains(points,x,z){
 let inside=false;
 for(let i=0,j=points.length-1;i<points.length;j=i++){
   const [a,b]=points[i],[c,d]=points[j];
   if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)inside=!inside;
 }
 return inside
}

test('One Mile separates the Gold Cat landing, public jetty, club lawns and inlet',()=>{
 const land=[...coast,[1704,64.2],[1704,1224.2],[370,1224.2],[370,1340.2],[10.4,1340.2]];
 assert.deepEqual(at(544,853),[0,0]);
 assert.deepEqual(landing,[577,789]);
 assert.deepEqual(pontoonCentre,[342,530]);
 assert.ok(contains(land,...landing));
 assert.ok(!contains(land,...pontoonCentre));
 const [x,z]=at(...landing),[u,v]=at(...pontoonCentre);
 assert.ok(u<x&&v<z&&Math.abs(Math.hypot(x-u,z-v)-30.15)<.4);
 for(const [i,j] of [[238,781],[858,254],[1310,247],[1440,440]])assert.ok(!contains(land,i,j),'Expected water at '+[i,j]);
 for(const [i,j] of [[1084,348],[1113,635],[1542,792],[543,1015]])assert.ok(contains(land,i,j),'Expected ground at '+[i,j]);
});

// Half lengths and half widths rounded above the vehicle models, including mirrors.
const sizes={bus:[5.9,1.50],car:[2.30,1.11],suv:[2.50,1.18]};
function box(type,x,z,u,v){
 const [l,w]=sizes[type];
 return {type,x,z,u,v,l,w}
}
function parked(){
 return bays.map(([x,z,type])=>box(type,x,z,0,1))
}

test('The One Mile boat ramp cuts through the shoreline beside the ferry parking',()=>{
 const start=coast.findIndex(([u,v])=>u===ramp[0][0]&&v===ramp[0][1]);
 assert.deepEqual(coast.slice(start,start+4),ramp);
 const [a,b,c,d]=ramp.map(p=>at(...p));
 const dist=([x,z],[u,v])=>Math.hypot(u-x,v-z);
 for(const width of [dist(a,d),dist(b,c)])assert.ok(width>7&&width<7.5);
 for(const length of [dist(a,b),dist(c,d)])assert.ok(length>8&&length<9);
 assert.ok(a[0]<b[0]&&a[1]<b[1]&&c[1]<0);
 const opening={
   type:'ramp',x:(a[0]+c[0])/2,z:(a[1]+c[1])/2,
   u:(b[0]-a[0])/dist(a,b),v:(b[1]-a[1])/dist(a,b),
   l:dist(a,b)/2,w:dist(a,d)/2
 };
 for(const p of parked()){
   checkGap(p,opening);
   assert.ok(p.z+p.l<roadAxis(p.x)-4,'Car in traffic lane at '+p.x);
 }
});

// Separating axes of the two oriented rectangles include the full overhang at turns.
function checkGap(a,b){
 const dx=b.x-a.x,dz=b.z-a.z;
 if(dx*dx+dz*dz>160)return;
 const c=Math.abs(a.u*b.u+a.v*b.v),s=Math.abs(a.u*b.v-a.v*b.u);
 const gap=Math.max(
   Math.abs(dx*a.u+dz*a.v)-a.l-b.l*c-b.w*s,
   Math.abs(dx*a.v-dz*a.u)-a.w-b.w*c-b.l*s,
   Math.abs(dx*b.u+dz*b.v)-b.l-a.l*c-a.w*s,
   Math.abs(dx*b.v-dz*b.u)-b.w-a.w*c-a.l*s
 );
 if(gap<.1)assert.fail('Clearance '+gap.toFixed(3)+' m between '+a.type+' at '+[a.x,a.z]+' and '+b.type+' at '+[b.x,b.z]);
}
test('One Mile bus, car and SUV clear one another and the parked cars through a full circuit',()=>{
 const curve=shuttleRoute(T),fixed=parked();
 assert.deepEqual(trafficPhases.map(([type])=>type).sort(),['bus','car','suv']);
 const steps=Math.ceil(curve.getLength()/.025);
 assert.ok(fixed.length>=3&&steps>9000);
 for(const [i,a] of fixed.entries())for(const b of fixed.slice(i+1))checkGap(a,b);
 for(let i=0;i<steps;i++){
   const others=fixed.slice();
   for(const [type,offset] of trafficPhases){
     const phase=(i/steps+offset)%1;
     const {x,z}=curve.getPointAt(phase);
     if(x>=93.5)continue;
     const tangent=curve.getTangentAt(phase);
     const a=box(type,x,z,tangent.x,tangent.z);
     for(const b of others)checkGap(a,b);
     others.push(a)
   }
 }
});
