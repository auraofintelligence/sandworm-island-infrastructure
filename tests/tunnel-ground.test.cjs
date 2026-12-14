'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {satelliteGrid,aerialGrid,basemap}=require('../public/tunnel-ground.js');
const {limits,local,projection}=require('../public/tunnel-plan.js');

test('The native QSat grid covers the entire editable area with overlapping PNGs',()=>{
 for(const step of [1,4]){
   const tiles=satelliteGrid(step),cols=Math.ceil(10/step);
   const first=tiles[0],last=tiles.at(-1);
   assert.equal(tiles.length,step===1?210:18);
   assert.ok(first.x<limits[0][0]&&first.z<limits[0][1]);
   assert.ok(last.x+last.w>limits[1][0]&&last.z+last.h>limits[1][1]);
   for(const [i,t] of tiles.entries()){
     const fd=fs.openSync(path.join(__dirname,'../public',t.file),'r');
     const header=Buffer.alloc(24);
     try{fs.readSync(fd,header)}finally{fs.closeSync(fd)}
     assert.equal(header.toString('ascii',1,4),'PNG');
     assert.equal(header.readUInt32BE(16),1026);
     assert.equal(header.readUInt32BE(20),1026);
     if(i%cols)assert.ok(tiles[i-1].x+tiles[i-1].w>t.x);
     if(i>=cols)assert.ok(tiles[i-cols].z+tiles[i-cols].h>t.z)
   }
 }
});

test('Aerial grid covers the three ferry views and reaches the same scale island-wide',()=>{
 for(const [lon,lat,scale] of [[153.4010548,-27.5033695,10.8],[153.4020563,-27.5031064,3.6],
  [153.4031819,-27.493342,7.8],[153.539,-27.429,10.8],[153.44113,-27.40139,10.8],[153.426,-27.737,10.8]]){
   const [x,z]=local([lon,lat]),dx=950/scale,dz=500/scale;
   const grid=aerialGrid(x-dx,z-dz,x+dx,z+dz,scale);
   for(const a of [x-dx,x,x+dx])for(const b of [z-dz,z,z+dz]){
     const t=grid.find(t=>a>=t.x&&a<t.x+t.w&&b>=t.z&&b<t.z+t.h);
     assert.ok(t&&t.w/1026<=(scale>7?.101:.201));
     const url=new URL(t.file);
     assert.equal(url.hostname,'spatial-img.information.qld.gov.au');
     assert.ok(url.searchParams.get('bbox').split(',').map(Number).every(Number.isFinite))
   }
 }
});

test('Native imagery reaches the whole viewport after panning, rotating and tilting',t=>{
 const pending=[],painted=[];
 const previous=global.Image;
 global.Image=class{set src(url){this.file=url;pending.push(this)}};
 t.after(()=>{if(previous)global.Image=previous;else delete global.Image});
 const ctx=new Proxy({
   getTransform:()=>({a:1}),
   drawImage:(img,x,z,w,h)=>{if(/^images\/qsat\/\d/.test(img.file))painted.push({x,z,w,h})}
 },{get:(o,k)=>o[k]??(()=>{})});
 const empty={roads:[],places:[],land:[[]]};
 const draw=basemap({island:empty,town:empty},()=>{});
 const targets=[[153.404,-27.497],[153.44113,-27.40139],[153.53324,-27.43131],
   [153.46,-27.54],[153.444,-27.645],[153.426,-27.737]];
 for(const pt of targets)for(const [yaw,pitch] of [[0,0],[-.45,.75],[1.2,1.2]]){
   const view=projection(...local(pt),500,360,.49,yaw,pitch,1);
   for(let pass=0;pass<30;pass++){
     painted.length=0;
     draw(ctx,1000,720,.49,view,true,[]);
     if(!pending.length)break;
     for(const img of pending.splice(0)){img.naturalWidth=1026;img.onload()}
   }
   assert.ok(painted.length>0&&painted.length<30);
   for(let u=0;u<=1000;u+=40)for(let v=0;v<=720;v+=40){
     const [a,b]=view.ground(u,v);
     if(a<limits[0][0]||b<limits[0][1]||a>limits[1][0]||b>limits[1][1])continue;
     assert.ok(painted.some(({x,z,w,h})=>a>=x&&a<=x+w&&b>=z&&b<=z+h),'Gap at '+pt+' screen '+[u,v])
   }
 }
});
