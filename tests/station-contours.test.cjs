const test=require('node:test');
const assert=require('node:assert/strict');
const {local}=require('../public/tunnel-plan.js');
const {loadContours}=require('../public/station-contours.js');

const source='Qld_25cm LiDAR Contours_Redlands_2022';
const feature=(height,coordinates,type='LineString')=>({
 properties:{elevation_m:height,elevation_source:source},geometry:{type,coordinates}
});
const response=(features,extra={})=>({ok:true,json:async()=>({type:'FeatureCollection',features,...extra})});

test('Contours use the parcel grid, preserve zero AHD and separate multipart lines',async t=>{
 const a=[[153.439,-27.396],[153.440,-27.395]];
 const b=[[153.440,-27.397],[153.442,-27.398]];
 t.mock.method(global,'fetch',async(url,options)=>{
   const query=new URL(url);
   assert.equal(query.pathname,'/arcgis/rest/services/Elevation/Contours/MapServer/30/query');
   assert.equal(query.searchParams.get('geometry'),'153.436,-27.400,153.444,-27.392');
   assert.equal(query.searchParams.get('outFields'),'elevation_m,elevation_source');
   assert.equal(query.searchParams.get('outSR'),'4326');
   assert.equal(options.credentials,'omit');
   assert.equal(options.referrerPolicy,'no-referrer');
   return response([feature(0,[a,b],'MultiLineString')])
 });
 const data=await loadContours(153.440776603,-27.395412647);
 assert.deepEqual(data,[a,b].map(points=>({height:0,source,line:points.map(local)})));
 assert.equal(await loadContours(153.4409,-27.3954),data);
 assert.equal(global.fetch.mock.callCount(),1)
});

test('Clip crossings at cell edges without joining distant sections of the same contour',async t=>{
 const points=[[153.37,-27.492],[153.43,-27.492],[153.43,-27.49],[153.4,-27.49],[153.4,-27.48]];
 t.mock.method(global,'fetch',async()=>response([feature(3,points)]));
 const data=await loadContours(153.4,-27.492);
 assert.deepEqual(data.map(c=>c.line),[
   [[153.396,-27.492],[153.404,-27.492]].map(local),
   [[153.404,-27.49],[153.4,-27.49],[153.4,-27.488]].map(local)
 ])
});

test('Missing coverage stays empty and failed or cancelled requests can be retried',async t=>{
 const point=[153.38,-27.648];
 const control=new AbortController();
 t.mock.method(global,'fetch',async(url,{signal})=>new Promise((resolve,reject)=>{
   signal.addEventListener('abort',()=>reject(signal.reason))
 }));
 const pending=loadContours(...point,control.signal);
 control.abort();
 await assert.rejects(pending,{name:'AbortError'});
 await assert.rejects(loadContours(...point,control.signal),{name:'AbortError'});
 for(const [res,error] of [
   [{ok:false},/unavailable/],
   [response([],{properties:{exceededTransferLimit:true}}),/Incomplete/],
   [response([feature(null,[])]),/height/],
   [response([feature(1,[[0,0],[null,0]])]),/geometry/],
   [{ok:true,headers:new Headers({'content-length':'19000000'})},/too large/]
 ]){
   global.fetch.mock.mockImplementation(async()=>res);
   await assert.rejects(loadContours(...point),error)
 }
 global.fetch.mock.mockImplementation(async()=>response([]));
 assert.deepEqual(await loadContours(...point),[])
});
