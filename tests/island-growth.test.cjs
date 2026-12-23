const test = require('node:test')
const assert = require('node:assert/strict')
const {phases, journeyRequests, replay, sampleJourney} = require('../public/island-growth.js')
const {rideProfiles} = require('../public/ride-motion.js')
const {runSeason} = require('../public/season-study.js')

const sum = numbers => numbers.reduce((a,b)=>a+b,0)
const count = requests => sum(requests.map(r=>r.n))
const trip = (from,to,n,at=480,by=1020,kind='visitor') => ({from,to,n,at,by,kind})

function balanced(report) {
  assert.equal(report.asked, report.served + report.late + report.missing)
  assert.equal(sum(Object.values(report.servedBy)), report.served)
  assert.equal(sum(report.lines.map(l=>l.denied)), report.late)
  const boardings=report.served + report.changes
  assert.equal(sum(report.lines.map(l=>l.boarded)), boardings)
  assert.equal(sum(report.on), boardings)
  assert.equal(sum(report.off), boardings)
  for (const line of report.lines) assert.ok(line.max >= 0 && line.max <= line.seats)
}

test('Replay the same trips at each stage, separating uncovered stops from capacity failures', () => {
  // One trip to each new branch, then a journey from Junner Street to Lookout Ridge.
  const requests=[trip(0,1,2),trip(4,27,3),trip(0,21,5),trip(0,24,7),trip(4,50,11)]
  const ample={sets:20, power:5000, wait:120}
  assert.equal(replay([],requests,ample).missing,28)
  for (const [scheme,order] of Object.entries(phases)) {
    assert.deepEqual(order.slice().sort(),[0,1,2,3,4,5,6,7])
    let uncovered=count(requests)
    for (let n=1;n<=order.length;n++) {
      const report=replay(order.slice(0,n),requests,ample)
      balanced(report)
      assert.equal(report.asked,28)
      assert.equal(report.late,0)
      assert.ok(report.missing<=uncovered)
      uncovered=report.missing
      if (n===1) assert.equal(report.served,2)
      if (n===2) assert.equal(report.served,{north:5, airport:7, lake:9}[scheme])
    }
    assert.equal(uncovered,0)
  }
})

test('Ferry replay counts walkers and commuters once, excludes drivers, their passengers and cancelled sailings', () => {
  const load={people:24,cars:3,commuting:5}
  const day={day:1,occupants:4,localPool:0,local:0,ferries:[
    {port:'junner',arrive:500,depart:510,in:load,out:load},
    {port:'one',arrive:550,depart:560,in:{people:8,cars:0,commuting:2},out:{people:0,cars:0,commuting:0}},
    {cancelled:true,port:'one',in:load,out:load}
  ]}
  const trips=journeyRequests(day,{share:100})
  assert.equal(count(trips),32)
  assert.equal(count(trips.filter(t=>t.kind==='commuter')),12)
  assert.equal(count(trips.filter(t=>t.kind==='visitor')),20)
  assert.equal(count(trips.filter(t=>t.from===4 && t.at===505)),12)
  assert.equal(count(trips.filter(t=>t.to===4 && t.at===420 && t.by===505)),12)
  assert.equal(count(trips.filter(t=>t.from===0 && t.at===555)),8)
  assert.equal(count(journeyRequests(day,{share:35})),Math.round(32*0.35))
  assert.deepEqual(journeyRequests(day,{share:100}),trips)
  const report=replay(phases.north,trips,{sets:30,wait:90,power:5000})
  balanced(report)
  assert.equal(report.missing,0)
})

test('A season carries its configured vehicle occupancy into the rail replay on every day', () => {
  const {days}=runSeason({cars:120,occupants:5,foot:200,start:100,loss:'junner'})
  assert.ok(days.some(d=>d.in.cars && d.out.cars))
  assert.ok(days.some(d=>d.ferries.some(run=>run.cancelled)))
  for (const day of days) {
    const foot=day.in.people+day.out.people-5*(day.in.cars+day.out.cars)
    const requests=journeyRequests(day,{share:100,local:0})
    assert.equal(count(requests),foot)
    balanced(replay(phases.airport,requests))
  }
})

test('A single commuter load spreads across workplaces even with no visiting passengers', () => {
  const day={day:1,localPool:0,local:0,ferries:[{port:'one',arrive:400,depart:410,
    in:{people:100,cars:0,commuting:100},out:{people:0,cars:0,commuting:0}}]}
  const requests=journeyRequests(day,{share:100})
  assert.ok(new Set(requests.map(r=>r.to)).size>=10)
  assert.equal(count(requests),100)
  assert.ok(requests.every(r=>r.kind==='commuter'))
})

test('Local trips use remaining residents and guests, with one return for each outward outing', () => {
  const day={day:7,localPool:511,local:101,ferries:[]}
  const trips=journeyRequests(day,{local:25})
  assert.equal(count(trips),206)
  assert.ok(trips.every(t=>t.kind==='local'))
  const morning=trips.filter(t=>t.at<720)
  const afternoon=trips.filter(t=>t.at>720)
  assert.equal(count(morning),103)
  assert.equal(count(afternoon),103)
  for (const t of morning) {
    assert.ok(afternoon.some(back=>back.from===t.to && back.to===t.from && back.n===t.n))
  }
  const report=replay(phases.north,trips,{sets:20,power:5000,wait:90})
  balanced(report)
  assert.equal(report.servedBy.local,206)
  assert.deepEqual(journeyRequests(day,{local:0}),[])
  assert.deepEqual(journeyRequests({...day,local:511},{local:100}),[])
})

test('A connected line without battery range, trains or charging cannot carry anyone', () => {
  const requests=[trip(0,1,7),trip(0,27,9)]
  for (const options of [{battery:0},{sets:0},{power:0}]) {
    const report=replay([0,4],requests,options)
    balanced(report)
    assert.deepEqual([report.served,report.missing,report.late],[0,0,16])
    assert.ok(report.lines.every(l=>l.rate===0 && l.hold && l.peak===null))
  }
  // A shorter line can still run. A failed interchange must not use its seats.
  const report=replay([0,4],requests,{battery:2})
  balanced(report)
  assert.deepEqual([report.served,report.missing,report.late],[7,0,9])
  assert.equal(report.lines[0].boarded,7)
  assert.equal(report.lines[1].denied,9)
  assert.ok(report.lines[0].need<=2 && report.lines[1].need>2)
})

test('Timetabled departures in both directions fit the charging supply of each line', () => {
  const requests=[trip(0,1,240,270,330)]
  const low=replay([0],requests,{power:5,wait:10})
  const normal=replay([0],requests,{wait:10})
  assert.equal(low.served,16)
  assert.ok(normal.served>low.served)
  assert.ok(low.lines[0].gap>normal.lines[0].gap)
  for (const power of [5,75,720,5000]) for (const carriages of [1,2,4]) {
    const report=replay(phases.airport,requests,{power,carriages})
    balanced(report)
    for (const line of report.lines) {
      assert.equal(line.seats,8*carriages)
      assert.ok(2*line.energy*3600/line.gap <= power + 1e-6)
    }
  }
})

test('Seats can be reused downstream and on the opposite track but never twice on a shared section', () => {
  // Depart One Mile at 04:30. Reach Yuli-Moopi after 63 s, then dwell for 40 s.
  const report=replay([0],[
    trip(0,1,16,270,272),trip(0,2,14,270,275),trip(0,5,16,270,273),
    trip(1,2,16,271,275)
  ],{wait:1})
  balanced(report)
  assert.deepEqual([report.served, report.late, report.lines[0].max],[48,14,16])
  assert.equal(report.on[0],32)
  assert.equal(report.off[1],16)
  assert.equal(report.on[1],16)
  assert.equal(report.off[2],16)
  assert.deepEqual(report.queue,{id:1,n:16,at:271*60})
})

test('A transfer needs three minutes, and missing the deadline releases the entire booking', () => {
  // With Mallon centred, One Mile to Mallon takes 63+40+119 s, then 180 s to
  // change. That just misses the 400 s Airport service. The next leaves at
  // 490 s and takes 367 s with one stop.
  const at=270,arrival=at*60+857
  const early=replay([0,3],[trip(0,21,16,at,(arrival-1)/60),trip(0,1,16,at,272)])
  balanced(early)
  assert.equal(early.late,16)
  assert.equal(early.off[1],16)
  assert.equal(early.changes,0)
  const onTime=replay([0,3],[trip(0,21,16,at,arrival/60)])
  balanced(onTime)
  assert.deepEqual([onTime.served,onTime.changes,onTime.on[2],onTime.off[2]],[16,16,16,16])
  assert.equal(onTime.wait,88/60)
  assert.equal(onTime.lines[1].peak.at,at*60+490)
  assert.deepEqual(onTime.queue,{id:2,n:16,at:at*60+402})
  assert.equal(replay([0,3],[trip(0,21,16,at,arrival/60)],{wait:0}).served,0)
  const sample=sampleJourney([0,3],0,21,{},at)
  assert.equal(sample.arrival,arrival)
  assert.equal(sample.departure,at*60)
  assert.equal(sample.seconds,857)
  assert.equal(sample.waiting,88)
  assert.equal(sample.changes,1)
  assert.equal(sample.stops,2)
  assert.ok(Math.abs(sample.metres-4453.94)<.01)
  assert.equal(sample.average,sample.metres*3.6/857)
})

test('A through rider changes trains at the loop depot and occupies a seat on the onward service', () => {
  // Sandy Screen 04:39:17, One Mile 04:40:43, three minutes to change,
  // next train 04:44:24 and arrival at Yuli-Moopi 04:45:27.
  assert.equal(replay([0],[trip(5,1,16,279,285)]).served,0)
  const report=replay([0],[trip(5,1,16,279,286),trip(0,1,16,284,286)])
  balanced(report)
  assert.deepEqual([report.served,report.late,report.changes],[16,16,16])
  assert.deepEqual([report.on[5],report.off[0],report.on[0],report.off[1]],[16,16,16,16])
  assert.equal(report.lines[0].peak.at,279*60+17)
  const sample=sampleJourney([0],5,1,{},279)
  assert.equal(sample.changes,1)
  assert.equal(sample.stops,0)
  assert.equal(sample.waiting,17+41)
  assert.equal(sample.seconds,17+86+180+41+63)
  assert.equal(sample.arrival,285*60+27)
  assert.equal(report.wait,sample.waiting/60)
})

test('Sample journeys and loaded replays respect ride profiles, range, active lines and closing time', () => {
  const hop=profile=>sampleJourney([0],0,1,profile,270)
  const gentle=hop(rideProfiles.gentle), normal=hop({}), brisk=hop(rideProfiles.brisk)
  assert.deepEqual([gentle.seconds,normal.seconds,brisk.seconds],[71,63,61])
  assert.equal(gentle.metres,brisk.metres)
  assert.equal(gentle.peak,36)
  const slow=hop({speed:18})
  assert.equal(slow.peak,18)
  assert.ok(slow.seconds>gentle.seconds)
  const demand=[trip(0,1,3,270,271.1)]
  assert.equal(replay([0],demand,rideProfiles.gentle).served,0)
  assert.equal(replay([0],demand,rideProfiles.brisk).served,3)
  assert.deepEqual(hop({}),normal)
  assert.equal(sampleJourney([0],0,21),null)
  assert.equal(hop({battery:0}).unavailable,'Battery range')
  assert.equal(hop({power:0}).unavailable,'No charging power')
  assert.equal(sampleJourney([0],0,1,{},1289).unavailable,'No connection before close')
})

test('Intermediate stops have no train until the first departure reaches them', () => {
  const request=trip(5,0,6,270,300)
  assert.equal(replay([0],[request],{wait:9}).served,0)
  const first=replay([0],[request],{wait:10})
  assert.equal(first.served,6)
  assert.equal(first.lines[0].peak.at,279*60+17)
})

test('Impossible train, wait and trip-share settings are rejected', () => {
  for (const options of [{sets:1.5},{carriages:0},{power:-1},{battery:-1},{wait:121}]) {
    assert.throws(()=>replay([0],[],options),RangeError)
  }
  for (const options of [{share:101},{local:-1},{share:NaN}]) {
    assert.throws(()=>journeyRequests({},options),RangeError)
  }
})

test('extra trains on a selected line affect only that line and respect its power limit',()=>{
 const demand=[trip(4,7,250)]
 const base=replay(phases.north,demand)
 const boost=replay(phases.north,demand,{boost:6,target:1})
 assert.equal(boost.asked,base.asked)
 assert.ok(boost.lines.find(l=>l.id===1).rate>base.lines.find(l=>l.id===1).rate)
 for(const l of boost.lines.filter(l=>l.id!==1))assert.equal(l.rate,base.lines.find(b=>b.id===l.id).rate)
 assert.equal(replay(phases.north,demand,{boost:6,target:1,power:0}).served,0)
 assert.deepEqual(replay([0],demand,{boost:6,target:1}),replay([0],demand))
 balanced(boost)
})
