const test = require('node:test')
const assert = require('node:assert/strict')
const {dispatchPods} = require('../public/pod-dispatch.js')
const {travelRoutes} = require('../public/travel-routes.js')
const {rideProfiles} = require('../public/ride-motion.js')
const {stationHolds} = require('../public/ride-playback.js')

const full=[0,1,2,3,4,5,6,7]
const trip=(from,to,n,at=480,by=720,kind='visitor')=>({from,to,n,at,by,kind})
const sum=values=>values.reduce((a,b)=>a+b,0)
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} differs from ${b}`)

function check(active,requests,options={}) {
  const r=dispatchPods(active,requests,options)
  const {stops,lines}=travelRoutes(active,options)
  assert.equal(r.asked,sum(requests.map(t=>t.n)))
  assert.equal(r.asked,r.served+r.late+r.missing+r.limited)
  assert.equal(r.served,sum(Object.values(r.servedBy)))
  assert.equal(r.served,sum(r.rides.map(t=>t.n)))
  assert.equal(r.pods,sum(r.staged))
  near(r.loadedMetres,sum(r.rides.map(t=>t.metres)))
  near(r.emptyMetres,sum(r.rides.map(t=>t.emptyMetres)))
  const consumption=options.consumption??0.35
  near(r.kWh,(r.loadedMetres+r.emptyMetres)/1000*consumption/0.9)
  const on=Array(stops.length).fill(0), off=on.slice(), staged=on.slice()
  const vehicles=new Map(), sections=new Map()
  const shared=options.track==='bays'
  const metresPerSecond=(options.speed??36)/3.6
  const supply=(options.power??720)*active.length
  const plugs=supply ? Math.max(1,Math.floor(supply/30)) : 0
  const kw=Math.min(30,supply/plugs)
  const chargeEvents=[]
  let waits=0, longest=0
  for (const ride of [...r.rides].sort((a,b)=>a.leave-b.leave)) {
    assert.ok(Number.isSafeInteger(ride.n) && ride.n>0 && ride.n<=(options.seats??8))
    assert.ok(ride.at+40<=ride.leave && ride.leave<ride.arrival && ride.arrival+40<=ride.startCharge)
    const wait=ride.leave-ride.at-40
    assert.ok(wait<=(options.wait??15)*60)
    longest=Math.max(longest,wait)
    assert.ok(ride.emptyMetres>=0)
    const pack=(ride.emptyMetres+ride.metres)*consumption/1000
    assert.ok(pack<=(options.battery??24)+1e-6)
    assert.equal(ride.ready-ride.startCharge,Math.ceil(pack/0.9*3600/kw))
    chargeEvents.push([ride.startCharge,1],[ride.ready,-1])
    on[ride.from]+=ride.n
    off[ride.to]+=ride.n
    waits+=ride.n*wait
    const previous=vehicles.get(ride.pod)
    if (previous) {
      assert.ok(ride.leave>=previous.ready+40+ride.emptyMetres/metresPerSecond-1e-6)
      if (previous.to!==ride.from) assert.ok(ride.emptyMetres>0)
    } else {
      assert.equal(ride.emptyMetres,0)
      staged[ride.from]++
    }
    vehicles.set(ride.pod,ride)
    let station=previous?.to??ride.from, time=Math.max(previous?.ready??0,ride.at), distance=0
    for (const hop of [...ride.emptyPath,...ride.path]) {
      if (hop===ride.path[0]) {
        assert.equal(station,ride.from)
        assert.ok(time+40<=ride.leave)
        assert.equal(hop.enter,ride.leave)
        near(distance,ride.emptyMetres)
        distance=0
      }
      assert.ok(active.includes(hop.line))
      assert.ok(hop.dir===1 || hop.dir===-1)
      assert.equal(hop.from,station)
      assert.ok(hop.enter>=time && hop.exit>hop.enter)
      assert.ok(hop.metres<=(hop.exit-hop.enter)*metresPerSecond+1e-6)
      const line=lines[hop.line], count=line.stops.length
      const i=line.stops.indexOf(hop.from), j=(i+hop.dir+count)%count
      assert.ok(i>=0)
      assert.equal(line.stops[j],hop.to)
      const index=hop.dir===1?i:j
      near(hop.metres,line.distances[index])
      assert.equal(hop.exit-hop.enter,line.timing[hop.dir===1?0:1][index].run)
      const key=shared ? [hop.line,index].join('/') : [hop.line,hop.from,hop.to].join('/')
      if (!sections.has(key)) sections.set(key,[])
      sections.get(key).push(hop)
      time=hop.exit
      station=hop.to
      distance+=hop.metres
    }
    assert.equal(station,ride.to)
    assert.equal(time,ride.arrival)
    near(distance,ride.metres)
  }
  for (const hops of sections.values()) {
    hops.sort((a,b)=>a.enter-b.enter)
    for (let i=1;i<hops.length;i++) {
      const prev=hops[i-1], next=hops[i]
      const clear=shared ? prev.exit+10 : prev.enter+(options.interval??30)
      assert.ok(next.enter>=clear,`Line ${next.line} from ${next.from} to ${next.to} entered at ${next.enter} before ${clear}`)
    }
  }
  let occupied=0
  for (const [,change] of chargeEvents.sort(([a,x],[b,y])=>a-b||x-y)) {
    occupied+=change
    assert.ok(occupied>=0 && occupied<=plugs)
  }
  assert.equal(occupied,0)
  near(r.wait,r.served ? waits/r.served/60 : 0)
  near(r.longest,longest/60)
  assert.equal(vehicles.size,r.pods)
  assert.deepEqual(r.on,on)
  assert.deepEqual(r.off,off)
  assert.deepEqual(r.staged,staged)
  return r
}

test('Opening all lines without riders requires no pods, empty running or energy',()=>{
  const r=check(full,[])
  assert.deepEqual([r.pods,r.asked,r.served,r.missing,r.late,r.kWh,r.wait],[0,0,0,0,0,0,0])
  assert.deepEqual(r.rides,[])
})

test('A mixed replay visits every station and accounts for occupied and empty movements across all eight lines',()=>{
  const requests=Array.from({length:60},(_,i)=>trip(i,(i+17)%60,12,450+i*3,1040))
  const r=check(full,requests,{battery:40})
  assert.equal(r.served,720)
  assert.ok(r.on.every(n=>n===12) && r.off.every(n=>n===12))
  assert.ok(r.emptyMetres>0)
  for (const line of r.lines) {
    const loaded=r.rides.filter(t=>t.path.some(h=>h.line===line.id))
    const empty=r.rides.filter(t=>t.emptyPath.some(h=>h.line===line.id))
    assert.ok(loaded.length>0)
    assert.equal(line.riders,sum(loaded.map(t=>t.n)))
    assert.equal(line.loaded,loaded.length)
    assert.equal(line.empty,empty.length)
  }
  const single=check(full,requests,{battery:40,track:'bays'})
  assert.ok(single.lines.every(line=>line.riders>0))
  assert.ok(single.emptyMetres>0)
  assert.ok(single.late>0)
  assert.equal(single.served+single.late,r.served)
})

test('Opening a connection moves uncovered trips into service, while deadlines still matter',()=>{
  const requests=[trip(0,21,3),trip(0,1,4,500,520,'local'),trip(0,2,6,510,511,'commuter')]
  const pilot=check([0],requests)
  assert.deepEqual([pilot.served,pilot.missing,pilot.late],[4,3,6])
  const airport=check([0,3],requests)
  assert.deepEqual([airport.served,airport.missing,airport.late],[7,0,6])
  assert.equal(airport.servedBy.local,4)
  assert.equal(airport.servedBy.visitor,3)
  const direct=airport.rides.find(t=>t.to===21)
  assert.deepEqual(direct.path.map(h=>h.line),[0,0,3,3])
  assert.deepEqual(direct.path.map(h=>h.to),[1,2,26,21])
  assert.equal(airport.off[2]+airport.on[2],0)
})

test('A direct pod stays with riders through the loop depot and serves an unscheduled request',()=>{
  const r=check([0],[trip(5,1,6,517,550,'commuter')],{wait:0})
  assert.equal(r.servedBy.commuter,6)
  assert.equal(r.pods,1)
  assert.equal(r.rides[0].leave,517*60+40)
  assert.deepEqual(r.rides[0].path.map(h=>h.to),[0,1])
  assert.equal(r.on[0]+r.off[0],0)
})

test('A one-minute wait permits three departures, with new pods staged and no overbooking',()=>{
  const crowd=[trip(21,26,27)]
  const r=check([3],crowd,{wait:1})
  assert.deepEqual([r.served,r.late,r.pods,r.staged[21]],[24,3,3,3])
  assert.deepEqual(r.rides.map(t=>t.leave-480*60),[40,70,100])
  assert.equal(r.wait,0.5)
  const small=check([3],crowd,{wait:1,seats:2})
  assert.deepEqual([small.served,small.late],[6,21])
  const longer=check([3],crowd,{wait:2})
  assert.deepEqual(longer.rides.map(t=>t.n),[8,8,8,3])
  assert.equal(longer.late,0)
})

test('A busy loop can use the other direction only when the extra distance fits both range and deadline',()=>{
  const crowd=[trip(0,1,27)]
  const relief=check([0],crowd,{wait:1})
  assert.equal(relief.served,27)
  assert.deepEqual(relief.rides.at(-1).path.map(h=>h.to),[5,4,3,2,1])
  const shortRange=check([0],crowd,{wait:1,battery:0.3})
  const earlyFerry=check([0],[trip(0,1,27,480,484)],{wait:1})
  for (const constrained of [shortRange,earlyFerry]) {
    assert.equal(constrained.served,24)
    assert.equal(constrained.late,3)
  }
})

test('Reducing the entry interval changes how many carloads fit a one-minute wait',()=>{
  const crowd=[trip(21,26,32)]
  const trial=interval=>check([3],crowd,{seats:4,wait:1,interval})
  const fast=trial(5), regular=trial(30)
  assert.deepEqual([fast.served,fast.late,regular.served,regular.late],[32,0,12,20])
  assert.deepEqual(fast.rides.map(t=>t.leave-t.at-40),[0,5,10,15,20,25,30,35])
  assert.deepEqual(regular.rides.map(t=>t.leave-t.at-40),[0,30,60])
})

test('Overlapping journeys, merging services and opposing traffic respect directed section entry times',()=>{
  const requests=[trip(0,21,36),trip(1,2,24),trip(21,0,32),trip(4,21,36),trip(2,26,32,481)]
  const r=check([0,3],requests,{wait:20})
  assert.equal(r.served,r.asked)
  assert.ok(r.wait>0)
  assert.deepEqual(check([0,3],requests,{wait:20}),r)
})

test('Single track holds a second pod until ten seconds after exit, whichever way it runs',()=>{
  for (const next of [trip(21,26,8,480,720,'local'), trip(26,21,8)]) {
    const requests=[trip(21,26,8),next]
    const shared=check([3],requests,{track:'bays',wait:5})
    assert.equal(shared.served,16)
    const [a,b]=shared.rides
    assert.equal(b.leave,a.arrival+10)
    const twin=check([3],requests,{track:'twin',wait:5})
    assert.deepEqual(twin,check([3],requests,{wait:5}))
    assert.equal(twin.rides[1].leave-twin.rides[0].leave,next.from===21?30:0)
    assert.ok(shared.wait>twin.wait)
  }
})

test('Two pods can enter separate single-track sections together, then pass at Rainbow Crescent South',()=>{
  const r=check([3],[trip(21,2,5),trip(2,21,5)],{track:'bays',wait:0})
  assert.equal(r.served,10)
  const [a,b]=r.rides
  assert.equal(a.leave,b.leave)
  assert.equal(a.path[0].to,26)
  assert.equal(b.path[0].to,26)
  assert.ok(b.path[0].exit<a.path[0].exit)
  assert.equal(b.path[1].enter,a.path[0].exit+10)
  assert.equal(a.path[1].enter,a.path[0].exit)
  assert.deepEqual(stationHolds(r.rides),{count:1,max:1,id:26,time:b.path[0].exit})
  const twin=check([3],[trip(21,2,5),trip(2,21,5)],{track:'twin',wait:0})
  assert.deepEqual(stationHolds(twin.rides),{count:0,max:0})
})

test('Empty repositioning reserves the same single track as loaded pods travelling the other way',()=>{
  const requests=[trip(21,26,4),trip(21,26,4,540),trip(21,26,4,541)]
  const r=check([3],requests,{track:'bays',wait:10})
  assert.equal(r.served,12)
  const empty=r.rides[1].emptyPath[0]
  assert.equal(empty.from,26)
  assert.equal(empty.to,21)
  assert.ok(r.rides[2].at+40<empty.exit)
  assert.ok(r.rides[2].leave>=empty.exit+10)
})

test('On a long Main Beach section, staging more pods cannot clear a shared track any sooner',()=>{
  const demand=[trip(48,49,24)]
  const twin=check([5],demand,{wait:1})
  const shared=check([5],demand,{track:'bays',wait:1})
  assert.equal(twin.served,24)
  assert.deepEqual([shared.served,shared.late,shared.missing,shared.limited],[8,16,0,0])
  assert.ok(shared.rides[0].metres>10000)
  assert.equal(shared.staged[48],1)
})

test('An early return needs a second pod, a later return reuses the charged pod',()=>{
  const early=check([0],[trip(0,1,2),trip(1,0,2,481)],{wait:0})
  const later=check([0],[trip(0,1,2),trip(1,0,2,540)],{wait:0})
  assert.equal(early.served,4)
  assert.equal(later.served,4)
  assert.equal(early.pods,2)
  assert.equal(later.pods,1)
  assert.equal(later.emptyMetres,0)
  assert.ok(later.rides[0].ready>later.rides[0].arrival)
})

test('Repositioning adds distance and charging energy without creating a passenger trip',()=>{
  const r=check([0],[trip(0,1,4),trip(0,1,4,540)])
  assert.equal(r.pods,1)
  assert.equal(r.served,8)
  assert.equal(r.rides.length,2)
  near(r.emptyMetres,r.loadedMetres/2)
  assert.ok(r.emptyMetres>0)
})

test('Consumption changes electricity and charge time for both loaded and empty driving, and limits range',()=>{
  const demand=[trip(0,1,4),trip(0,1,4,540)]
  const efficient=check([0],demand,{consumption:0.25})
  const hungry=check([0],demand,{consumption:0.5})
  assert.ok(efficient.emptyMetres>0)
  near(hungry.emptyMetres,efficient.emptyMetres)
  near(hungry.kWh,2*efficient.kWh)
  assert.ok(hungry.rides.every((r,i)=>r.ready>efficient.rides[i].ready))
  const smallBattery=consumption=>check([0],demand,{consumption,battery:0.2})
  assert.equal(smallBattery(0.25).served,8)
  assert.equal(smallBattery(0.5).limited,8)
})

test('Spacing and energy per kilometre must stay positive',()=>{
  for (const invalid of [{interval:0},{interval:0.5},{consumption:0},{consumption:NaN}]) {
    assert.throws(()=>dispatchPods([3],[],invalid),RangeError)
  }
})

test('Long trips need sufficient range, and slower charging delays reuse',()=>{
  const demand=[trip(0,21,4)]
  const short=check([0,3],demand,{battery:1})
  assert.deepEqual([short.served,short.missing,short.late,short.limited,short.pods],[0,0,0,4,0])
  const normal=check([0,3],demand,{battery:3})
  const limited=check([0,3],demand,{battery:3,power:5})
  assert.equal(normal.served,4)
  assert.equal(limited.served,4)
  assert.ok(limited.rides[0].ready>normal.rides[0].ready)
  near(normal.kWh,limited.kWh)
})

test('A single charging point never serves two pods at once and a power outage blocks all starts',()=>{
  const crowd=[trip(21,26,31)]
  const outage=check([3],crowd,{power:0})
  assert.deepEqual([outage.served,outage.limited,outage.pods,outage.kWh],[0,31,0,0])
  const onePlug=check([3],crowd,{power:20,wait:2})
  assert.equal(onePlug.served,31)
  assert.equal(onePlug.pods,4)
  assert.ok(onePlug.rides.some(r=>r.startCharge>r.arrival+40))
})

test('A shorter trip can charge in the gap before a previously booked pod arrives',()=>{
  // With one 30 kW point, the second pod can charge 08:03:56–08:04:33.
  // The first booking does not need the point until 08:06:55.
  const r=check([3],[trip(21,2,8),trip(2,26,8,481)],{power:30,wait:0})
  assert.equal(r.served,16)
  const first=r.rides.find(t=>t.from===21)
  const second=r.rides.find(t=>t.from===2)
  assert.equal(first.startCharge,first.arrival+40)
  assert.equal(second.startCharge,second.arrival+40)
  assert.ok(second.ready<=first.startCharge)
})

test('Only identical boarding requests share seats and invalid loads or seats are rejected',()=>{
  const r=check([3],[trip(21,26,3),trip(21,26,4),trip(21,26,1,480,720,'local')])
  assert.deepEqual(r.rides.map(t=>t.n),[7,1])
  assert.equal(r.servedBy.local,1)
  for (const settings of [{seats:0},{seats:9},{seats:1.5},{wait:-1},{power:-1},{battery:-1},{track:'none'}]) {
    assert.throws(()=>dispatchPods([3],[],settings),RangeError)
  }
  for (const request of [trip(0,0,2),trip(0,99,2),trip(0,1,-3),trip(0,1,1.5),trip(0,'1',1),trip(0,1,1,1500),trip(0,1,1,480,-1)]) {
    assert.throws(()=>dispatchPods([0],[request]),RangeError)
  }
})

test('A lower speed ceiling and gentler ramps change arrival time over the same section',()=>{
  const demand=[trip(0,1,3)]
  const regular=check([0],demand).rides[0]
  const gentle=check([0],demand,rideProfiles.gentle).rides[0]
  const slower=check([0],demand,{speed:18}).rides[0]
  assert.ok(regular.arrival<gentle.arrival && gentle.arrival<slower.arrival)
  near(regular.metres,slower.metres)
})
