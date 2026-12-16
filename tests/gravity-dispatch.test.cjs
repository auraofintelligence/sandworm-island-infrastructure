const {test}=require('node:test')
const assert=require('node:assert/strict')
const {bankCycle}=require('../public/gravity-dispatch.js')
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' vs '+b)

test('bank transfers the same 24 blocks top first and reverses without teleporting',()=>{
 const m=bankCycle(),s=m.command('cycle')
 let old=s,maximum=0,crossings=0,full=false
 for(let t=0;t<s.cycleSeconds+.2;t+=.1){
   const r=m.advance(.1)
   maximum=Math.max(maximum,r.parked)
   if(r.waiting){
     full=true
     near(r.stored,26.16)
     near(r.input-r.returned,r.netCharge)
     near(r.power,0)
   }
   let sum=0
   for(const [index,l] of r.lanes.entries()){
     const prev=old.lanes[index]
     assert.equal(l.blocks.length,4)
     assert.ok(l.hook.y<=30.8+1e-9&&l.hook.y>=2)
     assert.ok(Math.abs(l.hook.z-prev.hook.z)<.181)
     assert.ok(Math.abs(l.hook.y-prev.hook.y)<.251)
     for(const [j,a] of l.blocks.entries()){
       sum+=a.y-j*2
       assert.ok(a.y>=0&&a.y<=28.8+1e-9)
       assert.ok(Math.abs(prev.blocks[j].y-a.y)<.101)
       assert.ok(Math.abs(prev.blocks[j].z-a.z)<.181)
       // The whole rear deck is fixed at 20 m. Avoid clipping its front edge.
       if(a.z<0)assert.ok(a.y>=20-1e-9)
       if(Math.abs(a.z)<4.499){
         crossings++
         assert.ok(l.attached)
         near(l.hook.z,a.z)
         near(l.hook.y,a.y+2)
         assert.ok(a.y>20)
       }
       if(Math.abs(a.z-l.hook.z)<2.8)assert.ok(l.hook.y>=a.y+2-1e-9)
       for(const b of l.blocks.slice(j+1))assert.ok(Math.abs(a.z-b.z)>=3.1||Math.abs(a.y-b.y)>=2-1e-9)
       if(r.waiting){near(a.y,26-j*2);near(a.z,-4.5)}
     }
   }
   near(sum*9.81*20/3600,r.stored)
   near(r.input,r.stored+r.returned+r.loss)
   old=r
 }
 assert.ok(full&&old.complete&&crossings>0)
 assert.equal(maximum,24)
 near(old.input,old.cycleInput)
 near(old.returned,old.cycleOutput)
 near(old.returned/old.input,.765)
 near(old.stored,0)
 near(old.netCharge-old.netRecovery,old.loss)
 assert.deepEqual(old.lanes,s.lanes)
})
test('partial hold, reverse and resume preserve every block and the energy balance',()=>{
 const b=bankCycle({tonnes:134,lift:45})
 b.command('charge')
 const r=b.advance(119)
 assert.ok(r.parked>0&&r.parked<24)
 b.command('hold')
 const hold=b.advance(100)
 near(hold.power,0)
 near(hold.input,r.input)
 const positions=s=>s.lanes.map(l=>[l.hook,l.blocks])
 assert.deepEqual(positions(r),positions(hold))
 const reverse=b.command('discharge')
 assert.deepEqual(positions(reverse),positions(hold))
 const partial=b.advance(15)
 assert.ok(partial.stored<r.stored)
 b.command('charge')
 const full=b.advance(9999)
 near(full.stored,134*9.81*45/3600)
 assert.equal(full.parked,24)
 b.command('discharge')
 const bottom=b.advance(9999)
 near(bottom.stored,0)
 near(bottom.input*.765,bottom.returned)
 near(bottom.input,bottom.returned+bottom.loss)
 assert.deepEqual(b.command('reset'),bankCycle({tonnes:134,lift:45}).read())
})
test('one large step covers a full cycle, including idle time at the top',()=>{
 const b=bankCycle({tonnes:240,motor:100,generator:100})
 b.command('cycle')
 const r=b.advance(1e4)
 assert.ok(r.complete&&!r.running)
 near(r.cycleSeconds,r.elapsed)
 near(r.netCharge,13.08)
 near(r.netRecovery,r.netCharge)
 near(r.loss,0)
 assert.throws(()=>bankCycle({tonnes:Infinity}))
 assert.throws(()=>b.advance(-1))
})
