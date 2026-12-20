import {straddieStart} from './straddie-start.js'
import {trace} from './tunnel-plan.js'
import {network} from './island-dispatch.js'

// Use Studio's trace for the projection, sampling and vertical profile. These
// two numeric primitives let the travel calculator run without loading THREE.
// Evaluate the centripetal Catmull–Rom curve by recursive linear interpolation.
function mix(a,b,t) {
  return {x:a.x+(b.x-a.x)*t, z:a.z+(b.z-a.z)*t}
}
function interval(a,b) {
  return Math.sqrt(Math.hypot(a.x-b.x, a.z-b.z))
}
const geometry = {
  Vector3: class {
    constructor(x,y,z) { this.x=x; this.z=z }
  },
  CatmullRomCurve3: class {
    constructor(points,loop) {
      this.points=points
      this.loop=loop
    }
    getPoint(t) {
      const p=this.points, n=p.length, parts=this.loop ? n : n-1
      const u=t*parts, i=Math.min(Math.floor(u),parts-1)
      const b=p[i], c=p[(i+1)%n]
      const a=this.loop ? p[(i+n-1)%n] : p[i-1] ?? mix(b,c,-1)
      const d=this.loop ? p[(i+2)%n] : p[i+2] ?? mix(b,c,2)
      const bc=interval(b,c) || 1, ab=interval(a,b) || bc, cd=interval(c,d) || bc
      const f=u-i, s=f*bc
      const mid=mix(b,c,f)
      const left=mix(mix(a,b,1+s/ab),mid,(ab+s)/(ab+bc))
      const right=mix(mid,mix(c,d,(s-bc)/cd),s/(bc+cd))
      return mix(left,right,f)
    }
  }
}

// Arrival on one line can beat arrival on another even when it involves
// travelling farther. Keep a best cost per station AND arriving line.
const transferMetres = 3 * 60 * 10
function shortestPaths(origin, active) {
  const best = [], costs = new Map()
  const pending = new Map([[null,{stop:origin, cost:0}]])
  while (pending.size) {
    let current
    for (const next of pending.values()) {
      if (!current || next.cost < current.cost) current=next
    }
    pending.delete(current.port ?? null)
    best[current.stop.id] ??= current
    for (const edge of current.stop.edges) {
      const line=edge.block.line.id
      if (!active.has(line)) continue
      const port=edge.to.ports.get(line)
      const transfer=current.port && current.port.line !== line
      const cost=current.cost + edge.block.length + (transfer ? transferMetres : 0)
      if (cost >= (costs.get(port) ?? Infinity)) continue
      costs.set(port,cost)
      pending.set(port,{stop:edge.to, port, cost, edge, previous:current})
    }
  }
  return best
}

function legs(end) {
  const path=[]
  for (let node=end; node.previous; node=node.previous) path.push(node)
  const result=[]
  for (const node of path.reverse()) {
    const line=node.port.line, dir=node.edge.dir ? -1 : 1
    const from=node.previous.stop.id, to=node.stop.id
    let leg=result.at(-1)
    if (!leg || leg.line !== line || leg.dir !== dir) {
      leg={line,dir,from,to,metres:0,stops:[from]}
      result.push(leg)
    }
    leg.metres += node.edge.block.length
    leg.to=to
    leg.stops.push(to)
  }
  return result
}

// Exclude the optional ninth Adder Rock link. Always form the full graph first
// so trial interchanges (within 25 m) and station IDs stay fixed across stages.
export function travelRoutes(active=[0,1,2,3,4,5,6,7]) {
  const selected = new Set(active)
  const base = straddieStart().lines.slice(0,8)
  const traces = base.map((line,id) => {
    const {length,loop,anchors,path}=trace(geometry,line)
    const points=anchors.map((anchor,i) => ({...anchor,...line.points[i]}))
    return {id,length,loop,points,path}
  })
  const graph=network(traces)
  const stops=graph.stops.map(stop => {
    const {lon,lat}=stop.ports.values().next().value.point
    return {id:stop.id,name:stop.name,lon,lat,lines:[...stop.lines]}
  })
  const lines=traces.map(({id,length,loop,path}) => {
    const {name,colour,points}=base[id]
    const blocks=graph.blocks.filter(block => block.line.id === id)
    const stops=blocks.map(block => block.a.id)
    if (!loop) stops.push(blocks.at(-1).b.id)
    return {id,name,colour,loop,stops,length,path:path.filter((p,i)=>i%5===0||i===path.length-1),distances:blocks.map(block => block.length),
      points:points.map(({lon,lat}) => ({lon,lat}))}
  })
  const paths=[]
  function route(from,to) {
    if (!Number.isInteger(from) || !Number.isInteger(to) || !stops[from] || !stops[to]) return null
    if (from === to) return []
    paths[from] ??= shortestPaths(graph.stops[from], selected)
    const end=paths[from][to]
    return end ? legs(end) : null
  }
  return {stops,lines,route}
}
