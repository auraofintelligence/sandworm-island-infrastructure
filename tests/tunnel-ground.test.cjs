'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {satelliteGrid,aerialGrid,satelliteLayer,basemap}=require('../public/tunnel-ground.js');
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
     const packed=fs.readFileSync(path.join(__dirname,'../public',t.webp));
     assert.match(packed.toString('ascii',8,16),/^WEBPVP8[ X]$/);
     assert.equal(packed.readUInt32LE(4)+8,packed.length);
     // Extended WebP files store canvas dimensions minus one in 24 bits.
     const extended=packed.toString('ascii',12,16)==='VP8X';
     const size=axis=>extended?1+packed.readUIntLE(24+3*axis,3):packed.readUInt16LE(26+2*axis)&0x3fff;
     assert.deepEqual([size(0),size(1)],[1026,1026],t.webp);
     if(i%cols)assert.ok(tiles[i-1].x+tiles[i-1].w>t.x);
     if(i>=cols)assert.ok(tiles[i-cols].z+tiles[i-cols].h>t.z)
   }
 }
});

test('The overview covers wide views and local detail fills progressively with a PNG fallback',t=>{
 const previous=global.Image,requested=[],painted=[];
 global.Image=class{
   set src(file){this.file=file;requested.push(this)}
   removeAttribute(name){if(name==='src')this.cancelled=true}
 };
 t.after(()=>{if(previous)global.Image=previous;else delete global.Image});
 t.mock.timers.enable({apis:['setTimeout']});
 const draw=satelliteLayer(()=>{},()=>{}),ctx={drawImage:img=>painted.push(img.file)};
 const render=scale=>draw(ctx,1014,900,scale,projection(...local([153.404,-27.497]),507,450,scale,0,0,1),false);
 render(.049);
 assert.deepEqual(requested.map(img=>img.file),['images/straddie-qsat.webp']);
 requested.shift().onload();
 render(.4);
 assert.ok(requested.length>1&&requested.every(img=>img.file.endsWith('.webp')));
 const first=requested.shift(),fallback=requested.shift();
 first.onload();render(.4);
 assert.deepEqual(painted,[first.file]);
 const png=fallback.file.replace(/\.webp$/,'.png');
 fallback.onerror();
 assert.equal(fallback.file,png);
 fallback.onload();render(.4);
 assert.ok(painted.includes(png));
 render(.03);
 assert.ok(requested.some(img=>img.cancelled));
 assert.ok(requested.filter(img=>img.cancelled).every(img=>!img.onload&&!img.onerror));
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

function mapView(t){
 const localImages=[],requests=[],painted=[];
 const previous=global.Image;
 global.Image=class{
   set src(url){this.file=url;(url.startsWith('https:')?requests:localImages).push(this)}
 };
 t.after(()=>{if(previous)global.Image=previous;else delete global.Image});
 t.mock.timers.enable({apis:['setTimeout']});
 let label;
 const draw=satelliteLayer(()=>{},s=>{label=s});
 const ctx={drawImage:img=>painted.push(img.file)};
 function render(scale=.4,online=true){
   const view=projection(...local([153.404,-27.497]),507,450,scale,0,0,1);
   do{
     painted.length=0;
     draw(ctx,1014,900,scale,view,online);
     if(!localImages.length)break;
     for(const img of localImages.splice(0)){img.naturalWidth=1026;img.onload()}
   }while(true);
   const aerial=painted.filter(p=>p.startsWith('https:'));
   const native=painted.filter(p=>p.startsWith('images/qsat/'));
   return {label,aerial,native}
 }
 return {render,requests,tick:ms=>t.mock.timers.tick(ms)}
}

test('Dunwich keeps a complete image until the last visible aerial tile arrives',t=>{
 const {render,requests,tick}=mapView(t);
 const original=render();
 assert.ok(original.native.length);
 // Repeated redraws must not starve imagery requests during a simulation.
 for(let n=0;n<5;n++){tick(30);render()}
 assert.equal(requests.length,6);
 const last=requests.pop();
 for(const img of requests.splice(0))img.onload();
 assert.deepEqual(render(),original);
 last.onload();
 const town=render();
 assert.equal(town.aerial.length,6);
 assert.equal(town.label,'Aerial · © Queensland');
 const zoom=render(.8);
 assert.ok(zoom.aerial.length&&zoom.aerial.every(file=>town.aerial.includes(file)));
 tick(130);
 assert.equal(requests.length,6);
 requests[0].onload();
 assert.deepEqual(render(.8),zoom);
 for(const img of requests.slice(1))img.onload();
 assert.deepEqual(render(.8).aerial.sort(),requests.map(img=>img.file).sort());
 assert.equal(render(.8,false).aerial.length,0)
});

test('An unresponsive aerial request falls back to QSat and retries the missing cell',t=>{
 const {render,requests,tick}=mapView(t);
 const original=render();
 tick(130);
 const stalled=requests.pop();
 for(const img of requests.splice(0))img.onload();
 tick(15000);
 const fallback=render();
 assert.match(fallback.label,/QSat.*unavailable/);
 assert.deepEqual(fallback.native,original.native);
 assert.equal(fallback.aerial.length,0);
 tick(30000);render();tick(130);
 assert.deepEqual(requests.map(img=>img.file),[stalled.file]);
 requests[0].onload();
 assert.equal(render().aerial.length,6)
});
