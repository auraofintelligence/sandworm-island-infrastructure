const test=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {track,atTime,duration,landing,returnAt,joint,stages,spoilMotion}=require('../public/section-path.js');
const {train,breaks,bridgeExtra}=require('../public/cutterhead-train.js');
const {buildHead}=require('../public/cutterhead-model.js');
const {sectionBelts}=require('../public/section-belts.js');
const {cradle}=require('../public/section-cradle.js');
const close=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol,`${a} expected ${b}`);

test('Launch and arrival mirror each other along a continuous centreline',()=>{
 for(let i=-160;i<=900;i++){
   const u=i/10,a=track(u),b=track(returnAt-u),p=track(u+.0001);
   close(a.x+b.x,landing);close(a.y,b.y);close(a.angle,-b.angle);
   close((p.x-a.x)/.0001,Math.cos(a.angle),.00001);
   close((p.y-a.y)/.0001,Math.sin(a.angle),.00001)
 }
 assert.ok(track(returnAt/2).y<-3)
});

test('Stage buttons frame the shield, dive, drive, emergence, saddle contact and full recovery',()=>{
 for(const [i,entry] of stages.entries()){
   const {stage,s}=atTime(entry.time);
   assert.equal(i,stage);
   close(s,entry.s)
 }
 const [,launch,drive,exit,bed,last]=stages;
 const rear=stage=>track(stage.s-breaks.at(-1)).y;
 assert.ok(track(launch.s).y<0&&rear(launch)>0);
 assert.ok(track(drive.s).y<-1&&rear(drive)<-1);
 assert.ok(track(exit.s).y>0&&rear(exit)<0);
 assert.ok(bed.s-breaks[1]>=returnAt&&rear(bed)<0);
 assert.ok(last.s-breaks.at(-1)>returnAt);
 close(track(last.s).y,1.24);close(rear(last),1.24);
 const bounds=new T.Box3().setFromObject(cradle(T));
 close(bounds.min.x,0);close(bounds.max.x,4)
});

test('Five rigid modules stay coupled without kinks or reversing on either transition',()=>{
 const machine=train(T,buildHead(T,'rollerCross'),{articulated:true});
 assert.equal(machine.children.length,5);
 assert.equal(machine.children.length,breaks.length-1);
 assert.equal(machine.children[0].getObjectByName('Cutterhead · rollerCross').name,'Cutterhead · rollerCross');
 let previous=-Infinity;
 for(let i=0;i<=duration*20;i++){
   const {s}=atTime(i/20);
   assert.ok(s>=previous);previous=s;
   for(let j=1;j<breaks.length;j++){
     const a=breaks[j-1],b=breaks[j],q=joint(s,a,b),half=(b-a)/2;
     // A rigid module spans the chord. On the 6.4 m bridge that is up to
     // 2.7 mm shorter than the curve, taken up in the couplings.
     close(q.x+half*Math.cos(q.angle),track(s-a).x,.0014);
     close(q.y-half*Math.sin(q.angle),track(s-b).y,.0014)
   }
 }
});

test('The machine belt is always present and spoil clears both conveyors by recovery',()=>{
 const {group,update}=sectionBelts(T,track),long=group.getObjectByName('Long tunnel belt');
 for(let i=0;i<=duration*2;i++){
   const {s,time}=atTime(i/2),belt=spoilMotion(time);update(s,belt.seconds,belt);
   assert.ok(group.getObjectByName('Short machine belt').visible);
   assert.ok(group.getObjectByName('Short return').visible);
   assert.equal(long.visible,s>12.25+bridgeExtra);
   // Until the portal is reached the short belt alone carries the spoil.
   // A final fraction of one clod spacing may contain no visible material.
   const fed=Math.min(belt.filled,Math.max(12.4+bridgeExtra,s)-4.52-bridgeExtra)-Math.max(.36,belt.empty);
   const spoil=group.getObjectByName('Wet spoil').count;
   if(s<4||s>74||fed<=0)assert.equal(spoil,0);
   else if(fed>.185)assert.ok(spoil>0);
   for(const m of group.children){
     if(m.isInstancedMesh)assert.ok(m.count<=m.instanceMatrix.count,m.name);
     else if(m.visible)assert.ok(m.geometry.attributes.position.array.every(Number.isFinite),m.name)
   }
 }
});
