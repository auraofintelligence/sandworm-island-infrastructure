import {brisbaneCuts} from './brisbane-model.js?v=threefleets'
import {section,hop} from './brisbane-links.js?v=threefleets'

// One uninterrupted link. Inputs are people, percentages (uptake is the
// design-hour fraction, share the busier end's fraction), and minutes
// between departures from the same end. All returned times are seconds.
// Hourly figures are steady rates, not counts in a specific clock hour.
export function dispatch({metres,lanes,population,uptake,share,interval:minutes,mode}){
  if(![1,2].includes(lanes)||!['clock','request'].includes(mode)||
     ![population,uptake,share,minutes,minutes*60].every(Number.isFinite)||
     population<0||uptake<0||uptake>100||share<50||share>100||minutes<0)
    throw RangeError('Check pod count, population, percentages, interval and dispatch mode')

  // Each single-seat pod must return on its own wall even if empty.
  // hop includes both rides and 20 s at EACH end in one complete cycle.
  const {ride,cycle,headway:minInterval,seatsHour:maxCapacity}=hop(metres,{lanes})
  const demand=population*(uptake/100), peak=demand*(share/100), quiet=demand-peak
  const requested=minutes*60
  // Seats per hour EACH way. Requests only trigger runs for the busier
  // direction, with spare return seats available to the quieter end.
  const clock=Math.max(minInterval,requested)
  const capacity=mode==='clock' ? 3600/clock : Math.min(peak,maxCapacity)
  const interval=mode==='clock' ? clock : capacity===0 ? null :
    capacity===maxCapacity ? minInterval : 3600/capacity
  const out=Math.min(peak,capacity), back=Math.min(quiet,capacity)
  const served=out+back, unmet=(peak-out)+(quiet-back)
  // Best-case matching of riders to departures. "empty" counts unoccupied
  // one-way legs/h in BOTH directions, including the empty return legs.
  const emptyReturn=capacity-back, empty=(capacity-out)+emptyReturn
  return {mode,lanes,demand,peak,quiet,ride,cycle,minInterval,requested,interval,
    maxCapacity,capacity,served,unmet,empty,emptyReturn,
    meetsDemand:peak<=capacity,meetsInterval:requested>=minInterval}
}

// Shortlist for investigation, never a decision to build. Population
// affects the trips, never the space requested by an individual rider.
export const serviceDefaults=Object.freeze({
  population:1200, uptake:2, share:60, metres:600, mode:'clock', interval:3, funded:2
})
export function branchPlan(geometry={},service={}){
  const inputs={...serviceDefaults,...service}
  if(![1,2].includes(inputs.funded))throw RangeError('Check investment limit')
  const options=[1,2].map(lanes=>{
    const shape=section({...geometry,lanes})
    const run=dispatch({...inputs,lanes})
    const first=brisbaneCuts.slice().reverse().find(cut=>section({...geometry,cut,lanes}).fits)
    const frequency=inputs.mode==='request'||run.meetsInterval
    const funded=lanes<=inputs.funded
    const volume=first?Math.PI*(first/2)**2*inputs.metres:null
    return {shape,run,first,volume,frequency,funded,
      eligible:!!first&&shape.accommodatesSeat&&funded&&frequency&&run.meetsDemand&&run.demand>0}
  })
  // Prefer the least excavation and then fewer guides. A manual cut stays
  // selected even when a different diameter is shortlisted.
  const start=options.filter(o=>o.eligible).sort((a,b)=>a.first-b.first)[0]
  const [one,two]=options
  const showPair=two.shape.fits&&two.funded&&one.run.demand>0&&
    (!one.shape.fits||!one.frequency||!one.run.meetsDemand)
  return {options,start,preview:showPair?two:one}
}
