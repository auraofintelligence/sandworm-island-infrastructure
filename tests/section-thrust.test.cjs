const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {sectionLining}=require('../public/section-lining.js');
const {thrustStroke,thrustLimits}=require('../public/section-thrust.js');
const {atTime,returnAt}=require('../public/section-path.js');
const {operation,start,trip,cycle,step,portal,tail,ringOffset,ringWidth,pieces,
 axialGap,shoeClearance}=require('../public/section-cycle.js');

const tol=1e-6,half=ringWidth/2,park=half+axialGap+shoeClearance;
function close(a,b,label){
 if(!(Math.abs(a-b)<tol))assert.fail(label+' was '+a+', expected '+b)
}
function instance(group,name){
 const mesh=group.getObjectByName(name),matrix=new T.Matrix4();
 return i=>{
   if(i>=mesh.count)assert.fail(name+' instance '+i+' missing');
   mesh.getMatrixAt(i,matrix);return matrix
 }
}
const length=m=>Math.hypot(...m.elements.slice(0,3));
const end=(m,x=-.5)=>new T.Vector3(x,0,0).applyMatrix4(m);

test('Nested rams use the sleeve for transfer and the piston for one ring of advance',()=>{
 const {closed,barrel,transfer,advance}=thrustLimits;
 close(transfer,axialGap+shoeClearance,'Transfer');
 close(advance,ringWidth,'Advance');
 const low=thrustStroke(closed),mid=thrustStroke(closed+transfer),high=thrustStroke(closed+transfer+advance);
 assert.deepEqual(thrustStroke(-1),low);
 assert.ok(low.sleeve>0&&low.rod>0);
 close(mid.sleeve-low.sleeve,transfer,'Sleeve stroke');
 close(high.rod-mid.rod,advance,'Piston stroke');
 const maximum=thrustStroke(100);
 close(maximum.length,closed+thrustLimits.total,'Upper stop');
 assert.ok(maximum.length>high.length,'Reserve stroke is needed on the outside of a bend');
 for(let n=-10;n<=110;n++){
   const travel=(transfer+advance)*n/100,s=thrustStroke(closed+travel);
   close(s.length,closed+Math.max(0,Math.min(thrustLimits.total,travel)),'Clamped reach');
   close(barrel+s.sleeve+s.rod,s.length,'Combined reach');
   if(travel<=transfer)close(s.rod,low.rod,'Parked piston');
   else close(s.sleeve,mid.sleeve,'Extended sleeve')
 }
});

test('The two tandem strokes share the same travel and stop independently',()=>{
 const {closed,total}=thrustLimits,limit=total/2;
 close(limit*require('../public/section-cycle.js').radiusMetres,1.7,'Tandem stop in metres');
 for(let j=-5;j<=205;j++){
   const travel=limit*j/100,s=thrustStroke(closed+travel,'tandem');
   close(s.outer,Math.max(0,Math.min(limit,travel)),'First bank');
   close(s.inner,Math.max(0,Math.min(limit,travel-limit)),'Second bank');
   close(s.length,thrustStroke(closed+travel).length,'Reach across both modes')
 }
});

function checkLegs(mode){
 const {group,update}=sectionLining(T,mode);
 const barrel=instance(group,'Hydraulic thrust legs'),sleeve=instance(group,'Thrust sleeves');
 const piston=instance(group,'Thrust pistons'),collar=instance(group,'Ram collars'),plate=instance(group,'Thrust shoes');
 const guides=group.getObjectByName('Thrust rings'),guide=instance(group,'Thrust rings');
 const count=Math.round((returnAt-2*portal)/ringWidth);
 const {closed,total}=thrustLimits;
 function seated(tip,index,s){
   // The split guides do not tilt with the shafts. Verify that the socket
   // extends into the central band of the sector on both sides of each pair.
   tip.applyMatrix4(guide(index).invert());
   assert.ok(Math.abs(tip.x)<=.50001&&Math.abs(tip.z)<.1&&tip.y<-.84&&tip.y>-.9,
     'Detached guide '+index+' at '+s+' ('+tip.toArray()+')')
 }
 function check(s,op,completed){
   update(s,op,completed);
   assert.equal(guides.count,mode==='tandem'?24:0);
   for(let k=0;k<24;k++){
     const a=barrel(k),b=sleeve(k),c=piston(k);
     const reach=end(a,.5).distanceTo(end(c)),expected=thrustStroke(reach,mode);
     assert.ok(reach>=closed-tol&&reach<=closed+total+tol);
     close(length(c),expected.rod,'Piston');
     if(mode==='nested'){
       close(length(a),thrustLimits.barrel,'Barrel');
       close(length(b),expected.sleeve,'Sleeve');
       close(end(a).distanceTo(end(b,.5)),0,'Barrel to sleeve');
       close(end(b).distanceTo(end(c,.5)),0,'Sleeve to rod');
       for(const [j,tube] of [a,b,c].entries())close(end(tube).distanceTo(end(collar(3*k+j))),0,'Gland')
     }else{
       const first=k-k%2;
       close(length(a),expected.sleeve,'First piston');
       seated(end(collar(3*k)),first,s);
       seated(end(b,.5),first,s);
       seated(end(b),first+1,s);
       seated(end(collar(3*k+1),.5),first+1,s)
     }
     const tip=end(c),back=plate(k-k%2);
     close(tip.x,end(back,.5).x,'Rod to plate');
     tip.applyMatrix4(back.invert());
     assert.ok(Math.abs(tip.y)<.5&&Math.abs(tip.z)<.5,'Rod off edge of back plate')
   }
 }
 for(let j=0;j<=900;j++){
   const s=j/10,completed=Math.max(0,Math.min(count,Math.floor((s-tail-portal)/ringWidth+1e-7)));
   check(s,null,completed)
   const face=portal+completed*ringWidth-(s-ringOffset);
   if(completed&&face>=-half-tol){
     for(let i=0;i<12;i++)close(end(plate(2*i+1)).x,face,mode+' shoe '+i+' on grade '+s)
   }
 }
 for(let j=0;j<2*cycle;j++){
   const t=start+j,op=operation(t);
   check(atTime(t).s,op,op.ring-1)
 }
}

function checkFaces(mode){
 const {group,update}=sectionLining(T,mode);
 const shoe=instance(group,'Thrust shoes');
 function check(t){
   const op=operation(t),s=atTime(t).s,tool=update(s,op,op.ring-1);
   // Previous ring is fixed in ground coordinates, including on both inbound trips.
   const old=portal+(op.ring-1)*ringWidth-(s-ringOffset);
   let active=0,shoulders=0;
   for(let i=0;i<12;i++){
     const toe=end(shoe(2*i+1)),angle=Math.atan2(toe.z,-toe.y);
     const sector=pieces.findIndex(p=>Math.cos(p.angle-angle)>Math.cos(p.half));
     assert.ok(sector>=0);
     const base=sector<op.placed?half:old;
     const label=mode+' ring '+op.id+', station '+i+' at '+t;
     if(op.working&&sector===op.i){
       active++;
       if(op.phase<=.41)close(toe.x,old,label);
       else if(op.phase<.59)assert.ok(toe.x>=old-tol&&toe.x<=park+tol,label);
       else if(op.phase<=.775)close(toe.x,park,label);
       else if(op.phase<.915)close(toe.x,tool.segment.x+half+shoeClearance*(1-op.joint.contact),label);
       else close(toe.x,half,label)
     }else if(op.working&&op.phase>.41&&op.phase<.915){
       // A bordering station may also clear a wide panel, never enter the wall.
       assert.ok(toe.x>=base-tol&&toe.x<=park+tol,label)
       if(toe.x>base+tol){
         shoulders++;
         assert.ok(Math.cos(angle-pieces[op.i].angle)>Math.cos(pieces[op.i].half+Math.PI/6),label);
         if(op.phase>=.59&&op.phase<=.85)close(toe.x,park,label)
       }
     }else close(toe.x,base,label)
   }
   if(op.working){
     assert.equal(active,2);
     const count=pieces[op.i].degrees===45?0:mode==='tandem'?2:1;
     assert.ok(shoulders<=count);
     if(op.phase>=.59&&op.phase<=.85)assert.equal(shoulders,count)
   }
 }
 for(const t of [start,start+cycle]){
   for(let j=0;j<trip;j++){
     check(t+j);check(t+cycle-trip+j)
   }
   for(let i=0;i<pieces.length;i++)for(let j=0;j<200;j++)check(t+trip+step*(i+j/200))
 }
}
for(const mode of ['nested','tandem']){
 test(mode+' legs stay connected through both ring builds, dive and recovery',()=>checkLegs(mode));
 test(mode+' shoes retract, meet the moving panel and bear on the correct face through both ring builds',()=>checkFaces(mode));
}

test('Switching banks during a press and seeking backwards restores the same ram geometry',()=>{
 const {group,update}=sectionLining(T);
 const capture=(time,mode)=>{
   const op=operation(time);
   update(atTime(time).s,op,op.ring-1,mode);
   const guides=group.getObjectByName('Thrust rings');
   assert.equal(guides.count,mode==='tandem'?24:0);
   return ['Hydraulic thrust legs','Thrust sleeves','Thrust pistons','Thrust shoes','Thrust rings'].map(name=>{
     const mesh=group.getObjectByName(name);
     return mesh.instanceMatrix.array.slice(0,mesh.count*16)
   })
 };
 const t=start+trip+1.82*step;
 const nested=capture(t,'nested'),tandem=capture(t,'tandem');
 assert.notDeepEqual(tandem[0],nested[0]);
 capture(t+cycle,'tandem');
 assert.deepEqual(capture(t,'nested'),nested);
 assert.deepEqual(capture(t,'tandem'),tandem)
});
