const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {straddieStart,gumpiLoop}=require('../public/straddie-start.js');
const {initialLine}=require('../public/island-draft.js');
const {trace}=require('../public/tunnel-plan.js');
const {mallonSouthAxis}=require('../public/station-axis.js');
const {yardInputs,supply}=require('../public/loop-supply.js');
const {excavationPath,installationClock}=require('../public/excavation-path.js');

function route(line=gumpiLoop()){
 const r=trace(T,line);
 return {...r,points:r.anchors.map((p,i)=>({...p,name:line.points[i].name}))}
}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} vs ${b}`);
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z,a.d-b.d);

test('Excavate and lining links select Dunwich without changing V11 or sharing editable points',()=>{
 const v=straddieStart(),original=structuredClone(v);
 const index=v.lines.findIndex(l=>l.name==='Dunwich');
 assert.notEqual(index,v.active);
 for(const service of ['excavate','lining']){
   const params=new URLSearchParams({start:'straddie',service});
   assert.equal(initialLine(v,params),index);
   assert.equal(initialLine({active:1,lines:v.lines.slice(1)},params),1)
 }
 const a=gumpiLoop(),b=gumpiLoop();
 assert.deepEqual(a,v.lines[index]);
 a.points[0].depth+=10;a.points.reverse();
 assert.deepEqual(b,v.lines[index]);
 const r=route(v.lines[index]),path=structuredClone(r.path),points=structuredClone(r.points);
 excavationPath(r).faces(616,'both');
 assert.deepEqual(r.path,path);
 assert.deepEqual(r.points,points);
 assert.deepEqual(v,original);
 assert.deepEqual(straddieStart(),original)
});

test('Both drives launch at Mallon while One Mile remains the route origin',()=>{
 const r=route(),cut=excavationPath(r);
 assert.equal(r.points[0].name,'One Mile');
 assert.equal(r.points[cut.index].name,'Mallon Street Park & Ride');
 assert.equal(cut.hub,true);
 near(cut.origin,r.points[cut.index].at);
 assert.equal(cut.forward.via,'QUAMPI');
 assert.equal(cut.reverse.via,'Yuli-Moopi');
 for(const f of cut.faces(0,'both'))near(gap(f.point,r.points[cut.index]),0);
 for(const [mode,dir] of [['forward',1],['reverse',-1]]){
   const [f]=cut.faces(616,mode);
   near(f.point.at,cut.origin+dir*616);
   near(f.distance,616);
   assert.equal(f.dir,dir);
   const seam=dir===1?r.length-cut.origin:cut.origin;
   near(cut.faces(seam+15,mode)[0].point.at,dir===1?15:r.length-15)
 }
 const [a,b]=cut.faces(616,'both');
 near(a.distance,308);near(b.distance,308);
 near(a.point.at-b.point.at,616)
});

// Each rendered span, including the partial last span, must follow adjacent
// centreline samples. A chord across the loop would shorten the drawn trail.
function checkTrail(f,start){
 let previous=start,drawn=0;
 for(const {p,distance} of f.trail){
   if(distance>f.distance)break;
   drawn+=gap(previous,p);
   near(drawn,distance);
   previous=p
 }
 near(drawn+gap(previous,f.point),f.distance)
}
test('The South yard starts on the loop between editable points, then closes both ways without skipping a span',()=>{
 const r=route(),original=structuredClone(r.path),axis=mallonSouthAxis(T);
 const cut=excavationPath(r,axis.at);
 assert.equal(cut.name,'Mallon Street South');
 assert.equal(cut.index,-1);
 assert.ok(!r.points.some(p=>p.at===cut.origin));
 near(cut.marker.x,axis.x);near(cut.marker.z,axis.z);near(cut.marker.d,axis.depth);
 assert.equal(cut.forward.via,'QUAMPI');
 assert.equal(cut.reverse.via,'Mallon Street Park & Ride');
 for(const mode of ['forward','reverse']){
   const [start]=cut.faces(0,mode);
   near(gap(start.point,cut.marker),0);
   const sign=mode==='forward'?1:-1;
   assert.ok(sign*(start.next.z-start.point.z)>0);
   for(const d of [35,656,r.length-4,r.length]){
     const [face]=cut.faces(d,mode);
     checkTrail(face,cut.marker);
     if(d===r.length)near(gap(face.point,cut.marker),0)
   }
 }
 assert.deepEqual(r.path,original)
});

test('Both directions cross One Mile and close back at Mallon without a chord',()=>{
 const r=route(),cut=excavationPath(r),start=r.points[cut.index];
 for(const mode of ['forward','reverse']){
   checkTrail(cut.faces(616,mode)[0],start);
   const [full]=cut.faces(r.length+1,mode);
   near(full.distance,r.length);
   near(gap(full.point,start),0);
   checkTrail(full,start)
 }
});

test('Paired drives count only completed rings and meet for even and odd real yard orders',()=>{
 for(const odd of [false,true]){
   const line=gumpiLoop();
   if(odd)line.points[1].lat+=.00001; // A small bend edit adds one ring.
   const r=route(line),cut=excavationPath(r);
   const run=supply(yardInputs(r.length,straddieStart().dig),2,12);
   const clock=installationClock(run),width=run.p.width;
   assert.equal(run.p.rings%2,Number(odd));
   near(clock.minutes,run.end);
   near(clock.metresAt(run.first),0);
   near(clock.timeAt(0),0);
   let count=0;
   const events=run.faces.flatMap((times,i)=>times.map(t=>({t,i}))).sort((a,b)=>a.t-b.t);
   for(const [i,{t,i:drive}] of events.entries()){
     near(clock.metresAt(t-1e-5),i*width);
     near(clock.metresAt(t),(i+1)*width);
     near(clock.timeAt((i+1)*width),t);
     near(clock.firstAt((i+.5)*width),(count+(drive===0?.5:0))*width);
     if(drive===0)count++;
     near(clock.firstAt((i+1)*width),count*width)
   }
   const total=clock.metresAt(clock.minutes);
   near(total,r.length);
   const faces=cut.faces(total,'both',clock.firstAt(total));
   near(faces[0].distance+faces[1].distance,r.length);
   near(gap(faces[0].point,faces[1].point),0);
   for(const [i,f] of faces.entries()){
     near(f.distance,run.faces[i].length*width);
     checkTrail(f,r.points[cut.index])
   }
 }
});

test('Empty, reversed and opened lines stay within the drawn endpoints',()=>{
 const line=gumpiLoop();
 for(const points of [[],line.points.slice(0,1)]){
   assert.deepEqual(excavationPath(route({points,loop:false})).faces(616,'both'),[])
 }
 const points=line.points.slice(0,line.points.findIndex(p=>p.name.startsWith('Mallon'))+1);
 for(const dir of [-1,1]){
   const r=route({points:dir===1?points.slice().reverse():points,loop:false});
   const cut=excavationPath(r),[f]=cut.faces(r.length+1,'both');
   assert.equal(f.dir,dir);
   near(f.point.at,dir===1?r.length:0);
   checkTrail(f,r.points[cut.index])
 }
 const r=route({...line,loop:false}),cut=excavationPath(r);
 const [a,b]=cut.faces(r.length,'both');
 near(a.point.at,r.length);near(b.point.at,0);
 near(a.distance+b.distance,r.length);
 for(const f of [a,b])checkTrail(f,r.points[cut.index])
});
