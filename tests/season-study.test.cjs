const test=require('node:test')
const assert=require('node:assert/strict')
const {runSeason,seasonDefaults}=require('../public/season-study.js')
const quiet={residents:0,local:0,foot:0,cars:0,rail:0,bus:0,start:100}
const relief={extras:3,extraJunner:2,extraOne:2,extraCar:2}
const all=runSeason()

test('28-day island, car, passenger, seat and queue accounts reconcile under stress',()=>{
 for(const config of [{},{day:4,foot:6500,cars:800,occupants:7,loss:'minjerribah',broken:3,
   rail:80,newCrowd:1400,here:200,venue:'881',dispatch:'queue',dayShare:38.3,nights:3.4}]){
  const r=runSeason(config)
  const occupancy=config.occupants||seasonDefaults.occupants
  assert.equal(r.days.length,28)
  let previous
  for(const d of r.days){
   if(previous){
    assert.equal(d.open,previous.close)
    assert.equal(d.openCars,previous.closeCars)
    assert.deepEqual(d.incoming,previous.mainland)
    assert.deepEqual(d.outgoing,previous.island)
   }
   assert.equal(d.open+d.in.people-d.out.people,d.close)
   assert.equal(d.openCars+d.in.cars-d.out.cars,d.closeCars)
   assert.ok(d.peak>=Math.max(d.open,d.close))
   assert.ok(d.close>=d.closeCars*occupancy+seasonDefaults.residents)
   assert.equal(d.incoming.people+d.demand.people,d.in.people+d.mainland.people+d.eventMissed)
   assert.equal(d.incoming.cars+d.demand.cars,d.in.cars+d.mainland.cars)
   for(const f of d.ferries){
    for(const m of [f.in,f.out]){
     assert.ok(Number.isInteger(m.people)&&m.people>=m.cars*occupancy&&m.cars>=0)
     assert.ok(m.people<=f.capacity&&m.cars<=f.spaces)
     if(f.cancelled)assert.equal(m.people,0)
    }
   }
   for(const r of d.runs){
    assert.ok(r.boarded<=r.capacity)
    assert.equal(r.boarded,r.calls.reduce((n,call)=>n+call.used,0))
    if(r.calls.length===2)assert.equal(r.calls[1].free,r.capacity-r.calls[0].used)
   }
   previous=d
  }
 }
})
test('no demand produces no passengers and a 30,000 guide never creates trips',()=>{
 for(const d of runSeason(quiet).days){
  assert.equal(d.peak+d.close+d.in.people+d.out.people+d.busDemand,0)
 }
 assert.ok(all.days[0].open<all.peak.peak)
 assert.ok(all.days[0].demand.people<all.days[14].demand.people)
 assert.ok(all.days[27].demand.people<all.days[20].demand.people)
 assert.equal(all.mostIn.in.people,Math.max(...all.days.map(d=>d.in.people)))
 assert.equal(all.mostOut.out.people,Math.max(...all.days.map(d=>d.out.people)))
})
test('stays create staggered checkouts, including fractional stays, only for landed people',()=>{
 const r=runSeason({...quiet,foot:100,dayShare:0,nights:3.4,junner:100,walk:0})
 assert.deepEqual(r.days.slice(0,5).map(d=>d.out.people),[0,0,0,60,100])
 assert.equal(r.days[3].close,340)
 const blocked=runSeason({...quiet,foot:100,flyer:0,junner:0})
 assert.equal(blocked.days[27].mainland.people,2800)
 assert.equal(blocked.peak.peak,0)
 assert.equal(blocked.mostOut.out.people,0)
 assert.ok(runSeason({dayShare:38.3,nights:3.4}).peak.peak<all.peak.peak)
})
test('drivers count once, car spaces and people both constrain a load, late check-in misses boat',()=>{
 const r=runSeason({...quiet,cars:1000,occupants:8,deck:100,dayShare:100})
 const d=r.days[0]
 const first=d.ferries.find(f=>f.vehicle)
 assert.equal(first.in.cars,Math.floor(first.seats/8))
 assert.equal(first.in.people,first.in.cars*8)
 assert.ok(d.mainland.cars>0)
 const small=runSeason({...quiet,cars:100,deck:100}).days[0]
 // 04:35 and 05:35 requests check in before the 06:00 sailing.
 // The 06:30 batch is eligible for 07:00. The 07:30 batch for 08:00.
 assert.deepEqual(small.ferries.filter(f=>f.vehicle).slice(0,3).map(f=>f.in.cars),[10,13,18])
 // 16:20 requests can no longer join the 16:30 boat.
 assert.ok(small.mainland.cars>=3)
})
test('one set of seats at both landings, no repeated counting of a missed trip',()=>{
 const r=runSeason({...quiet,foot:100,bus:50,amity:10})
 assert.equal(r.days[0].toward.boarded,50)
 const stress=runSeason({...quiet,foot:1500,bus:100,seats:1,extras:0})
 const d=stress.days[0]
 assert.ok(d.runs.some(r=>r.out&&r.calls[1]?.free===0&&r.calls[1].left>0))
 assert.ok(d.toward.missed<=d.busDemand)
 assert.ok(d.toward.waiting>0)
 assert.ok(stress.days[1].toward.longest>360)
})
test('relief cannot change mainland requests and spares cannot cover overlapping trips',()=>{
 const study=runSeason(relief)
 assert.deepEqual(study.days.filter(d=>d.ferries.some(f=>f.extra)).map(d=>d.day),[15,16,17,18,19,20,21])
 const fixed=study.days[19],held=runSeason({...relief,dispatch:'queue'}).days[19]
 assert.deepEqual(fixed.demand,all.days[19].demand)
 assert.deepEqual(held.demand,fixed.demand)
 const run=(d,time)=>d.runs.find(r=>r.out&&r.route==='880'&&r.stops[0].at===time)
 assert.equal(run(fixed,440).boarded,0)
 assert.ok(run(fixed,440).buses>run(held,440).buses)
 assert.ok(run(fixed,495).buses<run(held,495).buses)
 assert.ok(held.toward.am.n<fixed.toward.am.n)
 assert.ok(fixed.back.pm.n<all.days[19].back.pm.n)
})
test('fault on day 20 removes capacity in both directions and defers unserved trips',()=>{
 const r=runSeason({loss:'breeze',broken:2})
 assert.equal(r.days[18].close,all.days[18].close)
 const d=r.days[19]
 assert.ok(d.ferries.some(f=>f.cancelled))
 assert.ok(d.in.cars<all.days[19].in.cars)
 assert.ok(d.out.cars<all.days[19].out.cars)
 assert.ok(d.runs.some(r=>r.buses===0))
 assert.ok(r.days[20].incoming.cars>0)
 assert.equal(r.days[20].ferries.some(f=>f.cancelled),false)
})
test('an event redistributes existing people and adds only visitors who can cross',()=>{
 const r=runSeason({...quiet,residents:100,here:200,day:1,finish:21})
 const d=r.days[0]
 assert.equal(d.here,100)
 assert.equal(d.localStranded,100)
 assert.equal(d.back.waiting,100)
 assert.equal(d.demand.people,0)
 assert.equal(d.peak,100)
 const event=runSeason({...quiet,newCrowd:2000,day:1,finish:12,venue:'881',flyer:10})
 const e=event.days[0]
 assert.equal(e.eventMissed+e.in.people,2000)
 assert.ok(e.eventMissed>0&&e.eventLate>0)
 assert.equal(e.mainland.people,0)
 assert.equal(event.days[1].in.people,0)
 assert.equal(event.days[1].toward.boarded,0)
})
test('only the optional Mallon transfers depend on train availability',()=>{
 const c={...quiet,foot:100,rail:100,dayShare:100}
 const blocked=runSeason(c,{sets:0})
 assert.equal(blocked.days[27].pod.waiting,2800)
 assert.equal(blocked.mostOut.out.people,0)
 const withTrains=runSeason(c)
 assert.ok(withTrains.days[0].pod.boarded>0)
 assert.ok(withTrains.days[0].out.people>0)
 assert.equal(all.days[0].pod.boarded,0)
})
test('reject impossible or fractional vehicle inputs',()=>{
 for(const input of [{cars:1.5},{foot:NaN},{day:29},{dayShare:101},{dispatch:'magic'},{limit:-1}]){
  assert.throws(()=>runSeason(input),RangeError)
 }
})
