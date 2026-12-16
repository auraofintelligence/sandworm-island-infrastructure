const {test}=require('node:test')
const assert=require('node:assert/strict')
const {bankCycle,layouts,distributePV}=require('../public/gravity-dispatch.js')
const near=(a,b,tol=1e-7)=>assert.ok(Math.abs(a-b)<tol,a+' vs '+b)

test('Equal mass and head give equal storage in all three layouts',()=>{
 for(const layout of layouts){
   const model=bankCycle({},layout)
   const initial=model.command('charge')
   const full=model.advance(1e4)
   assert.ok(full.full)
   near(full.capacity,26.16)
   near(full.stored,26.16)
   near(full.netCharge,full.input-full.returned)
   assert.equal(full.parked,{tower:24,bank:24,shaft:6}[layout])
   assert.equal(full.power,0)
   model.command('discharge')
   const end=model.advance(1e4)
   near(end.stored,0)
   near(end.netCharge-end.netRecovery,end.loss)
   near(end.input,end.cycleInput)
   near(end.returned,end.cycleOutput)
   if(layout==='incline'||layout==='shaft'){
     near(initial.netRecovery,26.16*.85)
     near(initial.travelMetres,20)
   }
 }
})
test('Shaft winches start in sequence',()=>{
 const shaft=bankCycle({lift:50},'shaft')
 const a=shaft.command('cycle')
 const lanes=shaft.advance(a.duration/2).lanes
 assert.ok(lanes.every((c,i)=>!i||c.fraction<lanes[i-1].fraction))
 assert.ok(lanes.every(c=>c.velocity>=0&&c.velocity<=1))
 assert.throws(()=>bankCycle({},'bogus'))
})
test('Power matches energy rates, including after holding and reversing the load',()=>{
 for(const layout of layouts){
   const m=bankCycle({tonnes:70,lift:32,motor:82,generator:68},layout)
   const a=m.command('charge')
   for(const phase of ['charge','discharge']){
     const s=m.advance(a.duration*(phase==='charge'?.58:.16))
     const next=m.advance(.000001)
     near(s.power,((next.input-s.input)-(next.returned-s.returned))*3.6e9,.003)
     const hold=m.command('hold')
     assert.equal(hold.power,0)
     near(m.advance(100).stored,next.stored)
     const reverse=m.command('discharge')
     near(reverse.stored,next.stored)
     near(reverse.input,next.input)
     near(reverse.returned,next.returned)
   }
   const empty=m.advance(1e6)
   near(empty.input,empty.loss+empty.returned)
   near(empty.stored,0)
 }
})
test('Solar goes to demand first and every power flow balances',()=>{
 for(const pv of [0,120,600])for(const load of [0,50,220])for(const power of [-400,-50,0,150,800]){
   const p=distributePV(pv,load,power)
   near(p.direct,Math.min(pv,load))
   near(pv,p.direct+p.pvToBattery+p.solarExport)
   near(load,p.direct+p.storageToLoad+p.gridToLoad)
   near(power,p.pvToBattery+p.gridToBattery-p.storageToLoad-p.batteryExport)
   near(p.grid,p.gridToBattery+p.gridToLoad-p.solarExport-p.batteryExport)
   assert.ok(Object.entries(p).every(([name,value])=>name==='grid'||value>=0))
 }
 assert.throws(()=>distributePV(30,-2,1))
})
