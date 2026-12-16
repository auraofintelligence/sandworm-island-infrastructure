const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {gumpiLoop,straddieStart}=require('../public/straddie-start.js');
const {trace,tightestBend,valid,local}=require('../public/tunnel-plan.js');
const {concept}=require('../public/tunnel-concept.js');
const {mallonRoute,mallonStudy,mallonDatum,alignmentChoice,moveMallonStop,yardVariant}=require('../public/mallon-route.js');
const {railOffsets}=require('../public/mallon-preview.js');
const {targetYard}=require('../public/mallon-options.js');
const {mallonAxis,mallonSouthAxis}=require('../public/station-axis.js');
const {northSite,southSite}=require('../public/mallon-layout.js');
const {yardHref}=require('../public/loop-supply.js');
const {excavationPath}=require('../public/excavation-path.js');

const near=(a,b,eps=.0001)=>assert.ok(Math.abs(a-b)<eps,`${a} vs ${b}`);
const locations=r=>r.points.filter(p=>p.name.startsWith('Mallon')).map(p=>p.name);
const names={original:['Mallon Street Park & Ride'],'shared-north':['Mallon Street Park & Ride'],north:['Mallon Street North'],
 south:['Mallon Street South'],both:['Mallon Street North','Mallon Street South']};

test('Route previews preserve the saved loop, keep other stations and can be compared again',()=>{
 const draft=gumpiLoop();
 draft.points[0].depth=19;
 const snapshot=structuredClone(draft);
 assert.equal(alignmentChoice('unknown'),'original');
 assert.deepEqual(mallonRoute(T,draft,'unknown'),snapshot);
 for(const [key,expected] of Object.entries(names)){
   const r=mallonRoute(T,draft,key),curve=trace(T,r);
   assert.ok(valid(r));
   assert.deepEqual(locations(r),expected);
   assert.ok(curve.length>3300&&curve.length<3600);
   assert.ok(tightestBend(curve)>30);
   assert.deepEqual(r.points.filter(p=>p.name&&!p.name.startsWith('Mallon')),
     draft.points.filter(p=>p.name&&!p.name.startsWith('Mallon')));
   assert.deepEqual(mallonRoute(T,r,key),r);
   for(const other of ['north','south','both']){
     assert.deepEqual(mallonRoute(T,r,other),mallonRoute(T,draft,other))
   }
   r.points[0].depth=24;
   assert.deepEqual(draft,snapshot)
 }
});

test('Studio preview keeps each connected Mallon spur at its original level and leaves the draft separate',()=>{
 const project=straddieStart(),saved=structuredClone(project);
 for(const choice of ['north','south','both']){
   const study=mallonStudy(T,project,choice),line=study.lines[study.active];
   assert.equal(line.name,'Dunwich');
   assert.equal(study.dig.all,false);
   assert.deepEqual(locations(line),names[choice]);
   assert.doesNotThrow(()=>concept(study));
   const branches=study.lines.filter(l=>['Bummiera line','Airport line'].includes(l.name));
   assert.equal(branches.length,2);
   for(const branch of branches){
     const end=branch.points.at(-1),target=line.points.find(p=>p.name===end.name);
     assert.equal(end.depth,14);
     assert.equal(end.lon,target.lon);assert.equal(end.lat,target.lat)
   }
   const stop=line.points.find(p=>p.name.startsWith('Mallon'));
   moveMallonStop(study.lines,stop,stop.lon+.00002,stop.lat);
   assert.equal(study.lines.find(l=>l.name==='Bummiera line').points.at(-1).lon,stop.lon);
   assert.deepEqual(mallonRoute(T,line,choice),line);
   assert.deepEqual(project,saved)
 }
});

test('North revision reproduces exactly seven coordinate changes and leaves both spurs independent',()=>{
 const project=straddieStart(),expected=structuredClone(project);
 const changes=[
   [0,4,153.40948497551386,-27.497511752697477],
   [0,5,153.40849490353986,-27.499479113981568],
   [0,6,153.4068323708797,-27.50070831896162],
   [2,4,153.40910936850364,-27.49884087537031],
   [2,5,153.40848520950343,-27.49946926154774],
   [3,3,153.40842146477578,-27.500311674219958],
   [3,4,153.4084845061699,-27.49947252779624]
 ];
 for(const [line,point,lon,lat] of changes)Object.assign(expected.lines[line].points[point],{lon,lat});
 expected.active=0;expected.dig.all=false;
 const option='shared-north',study=mallonStudy(T,project,option);
 assert.equal(alignmentChoice(option),option);
 assert.deepEqual(study,expected);
 assert.doesNotThrow(()=>concept(study));
 for(const prior of ['north','south','both']){
   assert.deepEqual(mallonStudy(T,mallonStudy(T,project,prior),option),expected);
 }
 const route=study.lines[0],stop=route.points[5];
 const axis=mallonAxis(T,route),datum=mallonDatum(T,route);
 near(axis.x,northSite.origin[0]+datum.x);
 near(axis.z,northSite.origin[1]+datum.z);
 near(axis.yaw,datum.turn);
 near(axis.bearing,38.264063);
 near(trace(T,route).length,3456.602399);
 near(tightestBend(trace(T,route)),101.486206);
 assert.deepEqual(railOffsets(T,route,datum.turn,55),{forward:'5.2',reverse:'2.8'});
 for(const [i,gap] of [[2,1.4541],[3,1.26016]]){
   const p=study.lines[i].points.at(-1);
   const [x,z]=local([p.lon,p.lat]);
   near(Math.hypot(x-axis.x,z-axis.z),gap);
   assert.equal(p.depth,14)
 }
 moveMallonStop(study.lines,stop,stop.lon+.000025,stop.lat);
 assert.equal(yardVariant(route),option);
 assert.deepEqual(study.lines.slice(1),expected.lines.slice(1));
 assert.deepEqual(mallonRoute(T,route,'original'),route);
 assert.deepEqual(mallonStudy(T,study,option),expected);
 assert.deepEqual(project,straddieStart());
 const url=new URL(targetYard('https://example.org/mallon-yard.html?site=south&drive=both#metres=500',option,true));
 assert.equal(url.searchParams.get('alignment'),option);
 assert.equal(url.searchParams.get('site'),'north');
 assert.equal(url.hash,'')
});

test('Centred stops and shared straight use the same tangent for the shed, both drives and the map',()=>{
 for(const key of ['north','south','both']){
   const route=mallonRoute(T,gumpiLoop(),key),curve=trace(T,route);
   const north=mallonAxis(T,route),south=mallonSouthAxis(T,route);
   if(key!=='south'){
     const original=mallonAxis(T,gumpiLoop());
     near(north.x,key==='north'?469.69:original.x);
     near(north.z,key==='north'?160.29:original.z)
   }
   if(key!=='north'){near(south.x,218);near(south.z,322.58)}
   if(key==='both'){
     near(north.yaw,south.yaw);
     assert.ok(tightestBend(curve)>53&&curve.length<3410);
     near(Math.hypot(north.x-south.x,north.z-south.z),south.at-north.at)
   }
   const points=curve.anchors.map((p,i)=>({...p,name:route.points[i].name}));
   for(const isSouth of [true,false]){
     if(isSouth&&key==='north'||!isSouth&&key==='south')continue;
     const {origin}=isSouth?southSite:northSite;
     const a=isSouth?south:north,d=mallonDatum(T,route,isSouth);
     near(a.yaw,d.turn);
     const offset=(origin[0]+d.x-a.x)/Math.cos(d.turn),half=isSouth?27.5:55;
     for(let i=-half;i<=half;i+=.5){
       const p=curve.sample(a.at-offset+i);
       near(p.x,origin[0]+d.x-i*Math.cos(d.turn));
       near(p.z,origin[1]+d.z+i*Math.sin(d.turn))
     }
     const cut=excavationPath({...curve,points},isSouth?a.at:null);
     assert.equal(cut.name,isSouth?'Mallon Street South':'Mallon Street North');
     assert.equal(cut.south,isSouth);
     assert.equal(cut.marker,null);
     assert.equal(points[cut.index].name,cut.name);
     near(cut.origin,a.at);
     for(const drive of ['forward','reverse']){
       const sign=drive==='forward'?1:-1;
       const [{point,next}]=cut.faces(0,drive);
       near(point.x,a.x);near(point.z,a.z);
       near(next.x-point.x,-sign*3*Math.cos(d.turn));
       near(next.z-point.z,sign*3*Math.sin(d.turn));
       const order=new URLSearchParams({metres:curve.length});
       const url=new URL(yardHref(isSouth,order,drive,key),'https://example.org/');
       assert.equal(url.searchParams.get('alignment'),key);
       assert.equal(url.searchParams.get('site')==='south',isSouth);
       assert.equal(url.searchParams.get('drive'),drive);
       assert.equal(url.hash,'#'+order)
     }
   }
 }
});

test('Adopted single-site loops still support a second projected yard without inventing a stop',()=>{
 const south=mallonRoute(T,gumpiLoop(),'south'),r=trace(T,south);
 const route={...r,points:r.anchors.map((p,i)=>({...p,name:south.points[i].name}))};
 const direct=excavationPath(route),north=mallonAxis(T,south);
 assert.equal(direct.name,'Mallon Street South');
 assert.equal(direct.marker,null);
 const indirect=excavationPath(route,null,north.at);
 assert.equal(indirect.name,'Mallon Street North');assert.equal(indirect.index,-1);
 near(indirect.marker.x,north.x);near(indirect.marker.z,north.z)
});
