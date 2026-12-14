const {test}=require('node:test');
const assert=require('node:assert/strict');
const {service,sizes,podBend,berthState,shuttlePosition}=require('../public/pod-service.js');
const {trace,example}=require('../public/tunnel-plan.js');
const T=require('../public/three.min.js');
const base={...sizes[6],people:10,rider:85,speed:36,rolling:.005,regen:50,aux:2};
const run=trace(T,example());
const quote=opts=>service(run,run.anchors[4],run.anchors[8],{...base,...opts});

test('Each departure covers the same demand including the last partial pod',()=>{
 for(const people of [0,1,8,9,25,32,33,144]){
   const q=quote({people});
   assert.equal(q.runs,Math.ceil(people/8));
   assert.equal(q.waves,Math.ceil(people/32));
   assert.ok(q.fixed>=q.kWh);
   assert.equal(q.fixed===q.kWh,q.runs%4===0);
   assert.equal(q.loaded,q.back);
   assert.ok(q.loaded<=run.length/2);
   assert.equal(q.emptyKm,q.runs*q.back/1000);
   assert.equal(q.tonneKm,(q.runs*base.empty*(q.loaded+q.back)+people*85*q.loaded)/1e6);
 }
 assert.equal(quote({people:0}).kWh,0);
 assert.equal(quote({seats:0}),null);
 assert.ok(quote({regen:0}).kWh>quote({}).kWh);
 assert.ok(quote({empty:3500}).kWh>quote({}).kWh);
 assert.ok(quote({people:3,...sizes[3]}).kWh<quote({people:3}).kWh);
 assert.ok(quote({people:8,...sizes[3]}).kWh>quote({people:8}).kWh)
});
test('Open lines and loops can return over the same track',()=>{
 const route=trace(T,{...example(),loop:false});
 const [a,b]=[route.anchors[4],route.anchors[8]];
 for(const q of [service(route,a,b,base),service(route,b,a,base)]){
   assert.equal(q.loaded,q.back);assert.ok(q.kWh>0)
 }
 assert.equal(service(run,run.anchors[8],run.anchors[4],base).loaded,quote({}).back);
 assert.equal(service(run,a,a,base),null)
});
test('Open-line pods stay between the selected stops and turn at either terminus without wrapping',()=>{
 const line=require('../public/straddie-start.js').straddieStart().lines.find(l=>l.name==='North link');
 const route=trace(T,line);
 assert.equal(route.loop,false);
 const stop=name=>route.anchors[line.points.findIndex(p=>p.name===name)];
 const first=route.anchors[0],last=route.anchors.at(-1);
 const court=stop('Industry Court'),park=stop('Myora Park');
 assert.equal(last.at,route.length);
 for(const [a,b] of [[court,park],[first,park],[court,last],[first,last]]){
   for(const [from,to] of [[a,b],[b,a]]){
     const trip=service(route,from,to,base);
     const sign=Math.sign(to.at-from.at);
     for(const phase of [0,.5,1,1.5,2]){
       const p=shuttlePosition(trip,route.length,phase*trip.loaded,route.loop);
       const expected=from.at+(to.at-from.at)*Math.min(phase,2-phase);
       assert.ok(Math.abs(p.at-expected)<1e-6);
       assert.equal(p.dir,phase>=1&&phase<2?-sign:sign);
     }
   }
 }
});
test('Dunwich trips take the shorter arc to either ferry and reverse at the destination',()=>{
 const line=require('../public/straddie-start.js').straddieStart().lines[0];
 const route=trace(T,line);
 const stop=name=>route.anchors[line.points.findIndex(p=>p.name===name)];
 const mallon=stop('Mallon Street Park & Ride'),one=stop('One Mile'),junner=stop('Junner Street');
 for(const [a,b,dir,metres] of [[mallon,one,-1,1407],[mallon,junner,1,784],[junner,one,1,1188]]){
   for(const [from,to,sign] of [[a,b,dir],[b,a,-dir]]){
     const trip=service(route,from,to,base);
     assert.equal(trip.dir,sign);
     assert.equal(Math.round(trip.loaded),metres);
     assert.equal(trip.back,trip.loaded);
     assert.ok(trip.kWh>0);
     for(const [phase,target,direction] of [[0,from,sign],[1,to,-sign],[2,from,sign]]){
       const p=shuttlePosition(trip,route.length,trip.loaded*phase);
       const delta=Math.abs(p.at-target.at);
       assert.ok(Math.min(delta,route.length-delta)<1e-6);
       assert.equal(p.dir,direction)
     }
   }
 }
});
test('Shortening pivot spacing with pod length reduces swing on a shared radius',()=>{
 for(const radius of [10,25,130]){
   const [a,b,c]=[3,4.5,6].map(n=>podBend(n,radius));
   assert.ok(a.gap>b.gap&&b.gap>c.gap);
   assert.ok(c.inner>b.inner&&c.outer>b.outer)
 }
 assert.equal(podBend(6,2),null)
});
test('Independent pods open only at their assigned berth and keep separation',()=>{
 const docks=[-15.41,-4.27,4.27,15.41];
 for(let n=1;n<=4;n++)for(let i=0;i<640;i++){
   const x=[];
   docks.forEach((dock,index)=>{
     const p=berthState(i/20,n,index);if(!p)return;
     if(p.door>0)assert.equal(Math.abs(p.offset),0);
     if(Math.abs(dock+p.offset)<48)x.push(dock+p.offset)
   });
   if(!i)assert.equal(x.length,n);
   x.sort((a,b)=>a-b);
   for(let k=1;k<x.length;k++)assert.ok(x[k]-x[k-1]>6)
 }
});
