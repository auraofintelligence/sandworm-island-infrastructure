import {runPeak} from './peak-demand.js'
import {defaults,loopMetres,landing,podFit} from './traffic-trial.js'
import {defaultCruise,maxCruise,podRun} from './pod-speed.js'
import {sizes} from './pod-service.js?v=3'
import {powerFields} from './pod-power.js'

// A departure uses one set of seats over the whole circuit, even though
// people can join at either landing. Each extra track replicates its plant.
export const fleetFields=[
 ['carriages','Carriages per train',4,1,12,1],
 ['tracks','Independent loops',1,1,8,1],
 ['sets','Trains per loop',24,0,300,1],
 ['spaces','Train parking spaces per loop',24,0,300,1],
 ['platform','Usable platform (metres)',32,1,200,1],
 ['bays','Platforms per stop per loop',defaults.berths,1,8,1],
 ['dwell','Seconds at each of three stops',40,10,300,1],
 ['slot','Seconds per junction movement',defaults.interval,5,180,1],
 ['speed','Top speed (km/h)',defaultCruise,1,maxCruise,1],
 // The former 45 seconds included starts and stops. Three runs at 36 km/h
 // now account for 30 seconds of that time directly.
 ['runExtra','Other delays per lap (seconds)',15,0,1800,1],
 ['plugs','Charging points per loop',24,0,2000,1],
 ['grid','Available charging power per loop (kW)',720,0,100000,1],
 ['service','Minimum depot visit (minutes)',defaults.turn,0,60,.5],
 ['metres','Loop length (metres)',loopMetres,1,1000000,1],
 ['bore','Bore diameter (metres)',defaults.bore,1,4.5,.01],
 ['bend','Tightest bend radius (metres)',defaults.bend,10,500,1],
 ...powerFields.filter(([k])=>['travel','rate','eff','usable'].includes(k))
   .map(([k,label,v,min,max])=>[k==='rate'?'point':k,label,v,min,max,'any'])
]
export const fleetDefaults=Object.fromEntries(fleetFields.map(([k,,v])=>[k,v]))
export function serviceCapacity(options={}){
 const c={...fleetDefaults,...options}
 for(const [key,label,,min,max,step] of fleetFields){
   const n=c[key]
   if(!Number.isFinite(n)||n<min||n>max||(step!=='any'&&Math.abs(n/step-Math.round(n/step))>1e-7))throw RangeError(label)
 }
 const length=defaults.length,seats=sizes[length].seats*c.carriages
 const fit=podFit({...defaults,bore:c.bore,bend:c.bend})
 const span=c.carriages*length+(c.carriages-1)
 const trains=Math.min(c.sets,c.spaces)
 // All carriages recharge together off the running track. At maximum
 // overlap each complete charging bay gets an equal share of the supply.
 const docks=Math.min(trains,Math.floor(c.plugs/c.carriages))
 const perPoint=docks?Math.min(c.point,c.grid/(docks*c.carriages)):0
 const pack=c.travel*c.metres/1000,gridEnergy=pack/(c.eff/100)*c.carriages
 const charging=perPoint?Math.ceil(3600*gridEnergy/(c.carriages*perPoint)):Infinity
 const service=Math.max(c.service*60,charging)
 // Preserve the relative stop spacing if the user changes the loop length.
 const legs=[landing.junner,landing.one-landing.junner,loopMetres-landing.one]
   .map(m=>podRun(m*c.metres/loopMetres,c.speed))
 const running=Math.ceil(legs.reduce((sum,leg)=>sum+leg.seconds,0))
 const circuit=running+c.runExtra+3*c.dwell+service
 const holds=[]
 if(!fit.ok)holds.push('Cabin fails the bend clearance check')
 if(span>c.platform)holds.push('Train exceeds the platform length')
 if(!trains)holds.push('No train with a parking space')
 if(!docks||!perPoint)holds.push('No powered bay for a full train')
 if(pack>c.usable)holds.push('Insufficient usable battery for one lap')
 // Evenly spaced service, whole vehicles and separate offline platforms.
 // Each set consumes both an entry and a return slot at the depot.
 const limits=[['Junction',2*c.slot],['Platforms',c.dwell/c.bays],['Fleet and parking',trains?circuit/trains:Infinity],['Charging bays',docks?service/docks:Infinity]]
 const gap=Math.ceil(Math.max(...limits.map(([,sec])=>sec)))
 const perLoop=holds.length?0:seats*3600/gap
 const rate=perLoop*c.tracks
 const power=rate/seats*gridEnergy
 if(power>c.grid*c.tracks+1e-6)throw Error('Average charging demand exceeds the available power.')
 return {span,seats,trains,docks,circuit,charging,service,fit,holds,perLoop,gap,rate,power,pack,
   speed:c.speed,legs,running,
   parkingMetres:trains*(span+1)*c.tracks,
   limits:limits.filter(([,sec])=>Math.ceil(sec)===gap).map(([key])=>key)}
}
export function peakStudy(options={}){
 const service=serviceCapacity(options)
 const scenario=runPeak({...options,rate:service.rate,batchSize:service.seats})
 const pilot=runPeak({...options,rate:350,batchSize:1})
 const minimum=scenario.peak===0?0:service.perLoop?
   Math.ceil(Math.ceil(scenario.peak/service.seats)*service.gap/(60*scenario.minutes)):null
 return {scenario,pilot,service,minimum}
}
