const test = require('node:test')
const assert = require('node:assert/strict')
const {travelRoutes} = require('../public/travel-routes.js')
const {straddieStart} = require('../public/straddie-start.js')
const {trace} = require('../public/tunnel-plan.js')
const {network} = require('../public/island-dispatch.js')
const THREE = require('../public/three.min.js')

function near(a,b) {
  assert.ok(Math.abs(a-b)<1e-6, `${a} and ${b} differ`)
}

test('The eight lines preserve Studio geometry, including bends, depth, loop seams and marker grouping', () => {
  const base=straddieStart().lines.slice(0,8)
  const traces=base.map((line,id) => {
    const {anchors,loop,length}=trace(THREE,line)
    return {id,loop,length,points:anchors.map((p,i)=>({...p,name:line.points[i].name}))}
  })
  const graph=network(traces)
  const {lines,stops}=travelRoutes()
  assert.equal(graph.markers,72)
  assert.equal(stops.length,60)
  assert.equal(lines.length,8)
  assert.equal(lines.reduce((n,l)=>n+l.distances.length,0),66)
  assert.equal(stops.filter(s=>s.lines.length>1).length,8)
  for (const [id,stop] of stops.entries()) {
    const expected=graph.stops[id]
    const first=expected.ports.values().next().value
    const {lon,lat}=base[first.line].points[first.index]
    assert.deepEqual(stop,{id,name:expected.name,lon,lat,lines:[...expected.lines]})
  }
  for (const [id,line] of lines.entries()) {
    const {name,colour,points,loop}=base[id]
    assert.deepEqual([line.id,line.name,line.colour,line.loop],[id,name,colour,loop])
    assert.deepEqual(line.points,points.map(({lon,lat})=>({lon,lat})))
    assert.equal(line.stops.length,points.filter(p=>p.name).length)
    assert.equal(line.distances.length,line.stops.length - (loop ? 0 : 1))
    assert.notEqual(line.stops[0],line.stops.at(-1))
    const blocks=graph.blocks.filter(b=>b.line.id===id)
    for (const [i,block] of blocks.entries()) {
      assert.equal(line.stops[i],block.a.id)
      assert.equal(line.stops[(i+1)%line.stops.length],block.b.id)
      near(line.distances[i],block.length)
    }
    near(line.length,traces[id].length)
    near(line.length,line.distances.reduce((sum,d)=>sum+d,0))
  }
})

test('Construction phases open only the selected links without renumbering stops or changing alignments', () => {
  const all=travelRoutes()
  const pilot=travelRoutes([0])
  assert.deepEqual(pilot.stops,all.stops)
  assert.deepEqual(pilot.lines,all.lines)
  assert.deepEqual(pilot.route(4,4),[])
  assert.deepEqual(pilot.route(4,0)[0].stops,[4,5,0])
  assert.equal(pilot.route(4,21),null)
  assert.equal(travelRoutes([]).route(4,0),null)
  assert.equal(travelRoutes([0,1]).route(4,6),null)
  const airport=travelRoutes([0,3])
  const outward=airport.route(4,21)
  assert.deepEqual(outward.map(leg=>leg.stops),[[4,3,2],[2,26,21]])
  assert.deepEqual(outward.map(leg=>leg.line),[0,3])
  assert.deepEqual(airport.route(21,4).map(leg=>leg.stops),[[21,26,2],[2,3,4]])
  assert.equal(airport.route(21,6),null)
  assert.ok(travelRoutes([0,1,3]).route(4,6))
})

// Separate arrivals and departures at every platform. A passenger can start
// on any departure and end at any arrival without a dwell at either end.
function bestTimes(lines,stops) {
  const platforms=lines.flatMap(line=>line.stops.map((stop,i)=>({stop,depot:line.loop && i===0})))
  const n=2*platforms.length
  const costs=Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>i===j ? 0 : Infinity))
  for (const [i,from] of platforms.entries()) for (const [j,to] of platforms.entries()) {
    if (from.stop===to.stop) costs[2*i+1][2*j]= i===j && !from.depot ? 40 : 180
  }
  let offset=0
  for (const line of lines) {
    for (const i of line.distances.keys()) {
      const a=2*(offset+i), b=2*(offset+(i+1)%line.stops.length)
      costs[a][b+1]=line.timing[0][i].run
      costs[b][a+1]=line.timing[1][i].run
    }
    offset+=line.stops.length
  }
  // Independent Floyd–Warshall reference, including the change at a loop depot.
  for (let k=0;k<n;k++) for (let i=0;i<n;i++) for (let j=0;j<n;j++) {
    costs[i][j]=Math.min(costs[i][j],costs[i][k]+costs[k][j])
  }
  const best=stops.map((_,i)=>stops.map((_,j)=>i===j ? 0 : Infinity))
  for (const [i,{stop:from}] of platforms.entries()) for (const [j,{stop:to}] of platforms.entries()) {
    best[from][to]=Math.min(best[from][to],costs[2*i][2*j+1])
  }
  return best
}

const asymmetric={speed:72,accel:.4,brake:1.5,corner:.5}
function checkAllPairs(settings) {
  const {lines,stops,route}=travelRoutes(undefined,settings)
  const best=bestTimes(lines,stops)
  for (const {id:from} of stops) for (const {id:to} of stops) {
    const legs=route(from,to)
    assert.ok(legs)
    let at=from, seconds=180*Math.max(0,legs.length-1)
    for (const leg of legs) {
      const line=lines[leg.line]
      assert.ok(leg.dir===1 || leg.dir===-1)
      assert.equal(leg.from,at)
      assert.equal(leg.stops[0],at)
      assert.ok(leg.stops.length>=2)
      if (line.loop) assert.ok(!leg.stops.slice(1,-1).includes(line.stops[0]))
      seconds+=40*(leg.stops.length-2)
      let metres=0
      for (const next of leg.stops.slice(1)) {
        const i=line.stops.indexOf(at)
        const j=(i+leg.dir+line.stops.length)%line.stops.length
        assert.equal(line.stops[j],next)
        const index=leg.dir===1 ? i : j
        metres+=line.distances[index]
        seconds+=line.timing[leg.dir===1 ? 0 : 1][index].run
        at=next
      }
      assert.equal(at,leg.to)
      near(leg.metres,metres)
    }
    assert.equal(at,to)
    assert.equal(seconds,best[from][to],`Route ${from} to ${to}`)
  }
}
for (const [profile,settings] of [['regular',{}],['asymmetric',asymmetric]]) {
  test(`All station pairs minimise running, dwell and transfer time with the ${profile} profile`,
    () => checkAllPairs(settings))
}

test('Changing motion profiles can change the fastest route without moving any stations', () => {
  const normal=travelRoutes()
  const altered=travelRoutes(undefined,asymmetric)
  assert.deepEqual(altered.stops,normal.stops)
  assert.deepEqual(normal.route(0,18).map(leg=>leg.line),[0,4,7])
  assert.deepEqual(altered.route(0,18).map(leg=>leg.line),[0,3,1])
  assert.deepEqual(travelRoutes().route(0,18),normal.route(0,18))
  assert.deepEqual(normal.route(5,1).map(leg=>leg.stops),[[5,0],[0,1]])
  const [forward,reverse]=altered.lines[0].timing
  assert.notEqual(forward[0].run,reverse[0].run)
})
