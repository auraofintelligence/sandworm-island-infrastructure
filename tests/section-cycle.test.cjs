const test=require('node:test');
const assert=require('node:assert/strict');
const c=require('../public/section-cycle.js');
const p=require('../public/section-path.js');
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} expected ${b}`);
const runs=[c.start,c.start+c.cycle];
const count=c.pieces.length;

test('Two EVs share one approach and each delivers exactly one complete ring',()=>{
 assert.equal(count,6);
 close(c.pieces.reduce((sum,part)=>sum+2*part.half,0),2*Math.PI);
 close(c.build,count*c.step);
 close(c.cycle,2*c.trip+c.build);
 close(c.finish,c.start+2*c.cycle);
 assert.equal(c.operation(c.start-.001),null);
 assert.equal(c.operation(c.finish),null);
 for(const [k,t] of runs.entries()){
   const arriving=c.operation(t),dock=c.operation(t+c.trip);
   const leaving=c.operation(t+c.trip+c.build),clear=c.operation(t+c.cycle-c.trip*1e-6);
   assert.equal(arriving.id,k+1);
   assert.equal(arriving.ring,c.firstRing+k);
   assert.ok(arriving.inbound&&dock.working&&leaving.outbound&&clear.outbound);
   assert.equal(arriving.onboard,count);assert.equal(clear.placed,count);
   assert.equal(clear.onboard,0);assert.equal(clear.id,arriving.id);
   close(arriving.u,0);close(clear.u,0);
   close(dock.u,arriving.face-c.dock);close(leaving.u,dock.u);
   let inbound=0,outbound=dock.u;
   for(let j=1;j<100;j++){
     const u=j*c.trip/100;
     const entering=c.operation(t+u),exiting=c.operation(t+c.trip+c.build+u);
     assert.ok(entering.inbound&&entering.u>inbound);
     assert.ok(exiting.outbound&&exiting.u<outbound);
     inbound=entering.u;outbound=exiting.u
   }
 }
});

test('Each sector leaves the EV once and reaches the ring only after bolting',()=>{
 for(const t of runs){
   let load=count,installed=0;
   for(let i=0;i<count;i++){
     const time=t+c.trip+i*c.step;
     let held=false;
     for(let j=0;j<200;j++){
       const o=c.operation(time+j*c.step/200);
       assert.ok(o.working);assert.equal(o.i,i);
       assert.ok(o.onboard<=load&&o.placed>=installed);
       assert.equal(o.onboard+o.placed+Number(o.inHand),count);
       assert.equal(o.placed,i+Number(o.joint.bolt===1));
       if(o.inHand)held=true;
       load=o.onboard;installed=o.placed
     }
     assert.ok(held,'The erector handled sector '+i);
     assert.equal(load,count-i-1);assert.equal(installed,i+1)
   }
 }
});

test('The drive holds during assembly and the empty return, then advances one ring width',()=>{
 for(const [k,t] of runs.entries()){
   const face=c.firstStop+k*c.ringWidth;
   close(p.atTime(t).s,face-c.ringWidth);
   for(let j=0;j<=100;j++){
     const time=t+c.trip+(c.build+c.trip)*j/100;
     close(p.atTime(time).s,face);
     if(j<100)close(c.operation(time).face,face)
   }
 }
 close(p.atTime(c.finish).s-p.atTime(c.start+c.trip).s,c.ringWidth);
 assert.ok(p.atTime(c.finish+c.step/10).s>p.atTime(c.finish).s)
});

test('The thrust shoe clears the incoming sector, closes the gap and holds while the bolt advances',()=>{
 const order=['retract','radial','contact','press','bolt'];
 const observed=new Set();
 let last=c.jointState(0);
 close(last.extension,0);
 for(let i=1;i<=1000;i++){
   const phase=i/1000,j=c.jointState(phase);
   for(const [n,key] of order.entries()){
     assert.ok(j[key]>=last[key]&&j[key]<=1);
     if(j[key]>0&&n)close(j[order[n-1]],1);
     if(j[key]>0&&j[key]<1)observed.add(key)
   }
   assert.ok(j.extension>=0&&j.extension<=c.ringWidth+c.axialGap+c.shoeClearance+1e-7);
   if(j.radial>0)close(j.extension,c.ringWidth+c.axialGap*(1-j.press)+c.shoeClearance*(1-j.contact));
   if(j.press>0&&j.bolt<1)for(let k=0;k<count;k++){
     const pickup=c.pickup(k,phase);
     close(pickup.segment.r,1);close(pickup.segment.angle,c.pieces[k].angle);
     close(pickup.segment.x+c.ringWidth,j.extension)
   }
   if(j.bolt>0)close(j.extension,c.ringWidth);
   last=j
 }
 assert.deepEqual([...observed],order);
 close(last.bolt,1)
});

test('The feed stops at each docking, clears both belts, then restarts from the machine',()=>{
 for(const t of runs){
   const stop=t+c.trip,resume=t+c.cycle;
   const a=c.beltMotion(stop),b=c.beltMotion(stop+c.trip/4);
   const drained=c.beltMotion(stop+c.build/2),idle=c.beltMotion(resume-.001);
   const restart=c.beltMotion(resume),refill=c.beltMotion(resume+c.trip/4);
   assert.ok(a.rate>0);
   close(a.empty,0);
   close(b.empty,b.rate*c.trip/4);
   close(b.seconds-a.seconds,c.trip/4);
   assert.ok(drained.empty>c.operation(stop).u);
   close(idle.seconds,drained.seconds);
   close(restart.seconds,idle.seconds);
   close(restart.empty,0);close(restart.filled,0);
   close(refill.filled,refill.rate*c.trip/4);
   close(refill.seconds-restart.seconds,c.trip/4)
 }
});

test('Seeking backwards restores carrier, segment, joint, belt and face positions',()=>{
 function snapshot(t){
   const o=c.operation(t);
   return {o,position:p.atTime(t),belt:c.beltMotion(t),pickup:o&&c.pickup(o.i,o.phase)}
 }
 const frames=runs.flatMap(t=>[t-c.trip/4,t,t+c.trip/2,t+c.trip,
   ...c.pieces.flatMap((_,i)=>[.16,.39,.56,.73,.84,.88,.97].map(v=>t+c.trip+(i+v)*c.step)),
   t+c.trip+c.build,t+c.cycle-.001,t+c.cycle]);
 const history=frames.map(t=>structuredClone(snapshot(t)));
 for(let i=frames.length-1;i>=0;i--)assert.deepEqual(snapshot(frames[i]),history[i])
});
