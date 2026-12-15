const test=require('node:test');
const assert=require('node:assert/strict');
const {local}=require('../public/tunnel-plan.js');
const {loadParcels,classify,assessment}=require('../public/station-parcels.js');
const rect=(x,z,w,h)=>[[x,z],[x+w,z],[x+w,z+h],[x,z+h]];
const ring=(...args)=>{const points=rect(...args);return [...points,points[0]]};

test('Points and footprints distinguish a road, a lot edge, a hole and unmapped space',()=>{
 const data={
   lots:[[ring(0,0,20,20),ring(5,5,2,2)],[ring(20,0,5,20)]],
   roads:[[ring(12,-2,1,25)]]
 };
 assert.equal(classify(data,[1,1]),'lot');
 assert.equal(classify(data,[6,6]),'unknown');
 assert.equal(classify(data,[12,3]),'road');
 assert.equal(assessment(data,rect(2,2,2,2)),'lot');
 assert.equal(assessment(data,rect(4,4,5,5)),'crossing');
 assert.equal(assessment(data,rect(19,10,2,2)),'crossing');
 assert.equal(assessment(data,rect(19,10,1,1)),'crossing');
 assert.equal(assessment(data,rect(8,10,8,2)),'road');
 assert.equal(assessment(data,[[12,4],[14,6],[12,8],[10,6]]),'road');
 assert.equal(assessment(data,rect(-3,-3,1,1)),'unknown');
 assert.equal(assessment(data,rect(1,1,0,0)),'unknown');
 assert.equal(assessment(null,rect(1,1,2,2)),'unknown');
 assert.equal(assessment(data,rect(-30,-30,80,80)),'road');
});

test('A public grid square is fetched once, including polygons with multiple parts',async t=>{
 const area=[ring(153.440,-27.396,.002,.002)];
 const calls=[];
 t.mock.method(global,'fetch',async(url,options)=>{
   calls.push(new URL(url));
   assert.equal(options.referrerPolicy,'no-referrer');
   const geometry=url.includes('/120/')?{type:'MultiPolygon',coordinates:[area,[ring(153.441,-27.398,.001,.001)]]}:
     {type:'Polygon',coordinates:[ring(153.441,-27.397,.004,.0001)]};
   return {ok:true,json:async()=>({type:'FeatureCollection',features:[{geometry}]})}
 });
 const p=[153.44077660306544,-27.395412647323806];
 const data=await loadParcels(...p);
 assert.equal(data.lots.length,2);
 assert.equal(classify(data,local(p)),'lot');
 assert.equal(classify(data,local([153.4415,-27.39696])),'road');
 assert.equal(classify(data,local([153.4445,-27.39696])),'unknown');
 assert.deepEqual(await loadParcels(153.4409,-27.3954),data);
 assert.equal(calls.length,2);
 for(const url of calls){
   assert.equal(url.searchParams.get('geometry'),'153.436,-27.400,153.444,-27.392');
   assert.equal(url.searchParams.get('outFields'),'OBJECTID');
   assert.equal(url.searchParams.get('outSR'),'4326')
 }
});

test('Incomplete layers and cancelled requests never populate the cache',async t=>{
 const point=[153.4,-27.49];
 t.mock.method(global,'fetch',async()=>({ok:true,json:async()=>({
   type:'FeatureCollection',features:[],exceededTransferLimit:true
 })}));
 await assert.rejects(loadParcels(...point),/Incomplete/);
 const control=new AbortController();
 global.fetch.mock.mockImplementation((url,{signal})=>new Promise((resolve,reject)=>{
   signal.addEventListener('abort',()=>reject(signal.reason))
 }));
 const pending=loadParcels(...point,control.signal);control.abort();
 await assert.rejects(pending,{name:'AbortError'});
 await assert.rejects(loadParcels(...point,control.signal),{name:'AbortError'});
 assert.equal(global.fetch.mock.callCount(),4)
});
