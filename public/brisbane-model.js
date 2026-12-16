import {defaultDig,trialLining} from './tunnel-concept.js'

export const mainCuts=Object.freeze([4.5,4])
export const branchCuts=Object.freeze([3.3,3,2.7,2.4,2.1,1.8])
export const serviceCuts=Object.freeze([1.5,1.2,1])
// Passenger fit and dispatch exclude the small service-only machines.
export const brisbaneCuts=Object.freeze([...mainCuts,...branchCuts])
export const fleetCuts=Object.freeze([...brisbaneCuts,...serviceCuts])

// Illustrative, continuous calendar-day study. Each call owns its own plants,
// crews and spoil handling. Run a separate call for a separate diameter.
export const brisbaneDefaults=Object.freeze({
  start:'2027-01-01',deadline:'2032-07-23',reserve:365,
  diameter:mainCuts[0],lead:365,commission:60,pilot:90,cadence:180,lines:1,
  drive:2000,launchGap:30,relaunch:30,crews:12,advance:15,
  moulds:48,plants:2,spoil:300
})

const dayMs=86400000
function midnight(iso){
  const t=Date.parse(iso+'T00:00:00Z')
  if(!Number.isFinite(t)||new Date(t).toISOString().slice(0,10)!==iso)
    throw RangeError('Expected a calendar date as YYYY-MM-DD')
  return t
}

// Allow 150 mm radially for a 120 mm wall and a 30 mm gap as a
// placeholder across the Brisbane range. No strength checks.
export const clearDiameter=diameter=>+(diameter-.30).toFixed(2)

export const liningDiameter=diameter=>+(clearDiameter(diameter)+.24).toFixed(2)

function supplies({diameter,plants,moulds,spoil}){
  const inner=clearDiameter(diameter)
  const outer=liningDiameter(diameter)
  const pitch=trialLining.loadLength,pieces=6
  const ringVolume=Math.PI*(outer**2-inner**2)/4*pitch
  const pour=ringVolume/trialLining.batchRate,unload=pieces*2/60
  const mouldHours=pour+trialLining.cureHours+unload
  // All active yards share these steady-state capacities. We assume the
  // first batch is cured during commissioning and no stockpile builds up.
  const stages={
    Moulds:moulds*24/mouldHours*pitch,
    Mixing:plants*24/pour*pitch,
    Gantries:plants*24/unload*pitch,
    Inspection:plants*24*60/10*pitch
  }
  const ringRate=Math.min(...Object.values(stages))
  const area=Math.PI*diameter**2/4
  const wetPerMetre=area*defaultDig.density*1.25
  const spoilRate=24*spoil/wetPerMetre
  return {diameter,pitch,pieces,inner,outer,ringVolume,mouldHours,area,wetPerMetre,stages,
    ringRate,spoilRate,ringLimit:Object.keys(stages).find(k=>stages[k]===ringRate)}
}

function machine(id,line,order,built,delay){
  return {id,line,pilot:id===0,order,built,ready:built+delay,launch:null,
    rings:0,drives:0,launches:0,starts:[]}
}

// Share whole rings fairly. If a machine finishes early the unused rings
// are available to the other crews, never to another day or a new launch.
function allocate(active,budget,requests,offset){
  let pending=active.map((_,i)=>(i+offset)%active.length).filter(i=>requests[i]>0)
  let installed=0
  while(budget>0&&pending.length){
    const share=Math.max(1,Math.floor(budget/pending.length))
    for(const i of pending){
      const n=Math.min(requests[i],share,budget)
      active[i].rings+=n
      requests[i]-=n
      installed+=n
      budget-=n
      if(!budget)break
    }
    pending=pending.filter(i=>requests[i]>0)
  }
  return installed
}

export function simulateBrisbane(options={}){
  const settings={...brisbaneDefaults,...options}
  const {start,deadline,reserve,diameter,lead,commission,pilot,cadence,lines,
    drive,launchGap,relaunch,crews,advance,moulds,plants,spoil}=settings
  const origin=midnight(start),days=(midnight(deadline)-origin)/dayMs
  const date=day=>new Date(origin+day*dayMs).toISOString().slice(0,10)
  if(!fleetCuts.includes(diameter))throw RangeError('Choose a modelled cut diameter in metres from '+fleetCuts.join(', '))
  for(const [key,n] of Object.entries({reserve,lead,commission,pilot,cadence,lines,drive,launchGap,relaunch,crews,moulds,plants})){
    const min=['cadence','lines','drive'].includes(key)?1:0
    if(!Number.isSafeInteger(n)||n<min)throw RangeError('Check '+key+' in whole units')
  }
  if(![advance,spoil].every(n=>Number.isFinite(n)&&n>=0))throw RangeError('Check advance and spoil rates')
  if(days<1||reserve>days)throw RangeError('The testing reserve must fit inside the programme')
  const supply=supplies(settings)
  const {pitch,pieces,area,wetPerMetre,ringRate,spoilRate,ringLimit}=supply
  const driveRings=drive/pitch
  if(!Number.isInteger(driveRings))throw RangeError('Each drive must take whole rings')

  // A single prototype must pass its proving period before the first serial
  // order. Neither this machine nor its test kilometres enter the works.
  const proof=lead+commission,gateDay=proof+pilot
  const machines=[machine(0,0,0,lead,commission)]
  machines[0].launch=proof<=days?proof:null
  for(let i=0;;i++){
    const order=gateDay+Math.floor(i*cadence/lines)
    if(order>=days)break
    machines.push(machine(i+1,i%lines+1,order,order+cadence,commission))
  }
  const daily=[],active=[],queue=[],rollup={},faceWork=new Map()
  let ordered=1,built=0,ready=1,nextLaunch=0,drives=0,launches=0,rings=0,carry=0
  for(let day=0;day<=days;day++){
    // A snapshot at midnight includes work done before this date. The
    // reserve and opening date each have their own cumulative snapshot.
    while(ordered<machines.length&&machines[ordered].order<=day)ordered++
    while(built<ordered&&machines[built].built<=day)built++
    while(ready<built&&machines[ready].ready<=day){
      const m=machines[ready++]
      queue.push({m,at:m.ready})
    }
    if(queue.length&&active.length<crews&&day>=nextLaunch){
      queue.sort((a,b)=>a.at-b.at||a.m.id-b.m.id)
      while(queue.length&&queue[0].at<=day&&active.length<crews&&day>=nextLaunch&&day<days){
        const {m}=queue.shift()
        m.launch??=day
        m.starts.push(day)
        m.launches++
        active.push(m)
        launches++
        nextLaunch=day+launchGap
      }
    }
    const digging=active.length,serial=Math.max(0,built-1)
    const relaunching=queue.filter(job=>job.at>day).length
    const rate=Math.min(digging*advance,ringRate,spoilRate)
    const bottleneck=day<lead?'Pilot build':day<proof?'Pilot commissioning':day<gateDay?'Pilot trial':
      !serial?'Serial assembly':!crews?'Drive crews':!digging?
        (queue.length>relaunching?'Launch spacing':relaunching?'Relaunch':'Commissioning'):
      rate===ringRate?ringLimit:rate===spoilRate?'Spoil removal':
      digging===crews&&queue.length>relaunching?'Drive crews':
      queue.length>relaunching?'Launch spacing':'Face advance'
    const metres=rings*pitch
    daily.push({day,date:date(day),built,building:ordered-built,pilot:built?1:0,serial,
      commissioning:Math.max(0,built-ready),idle:queue.length,relaunching,digging,launches,drives,
      rings,segments:rings*pieces,metres,km:metres/1000,completeKm:drives*drive/1000,
      partialKm:(metres-drives*drive)/1000,volume:metres*area,tonnes:metres*wetPerMetre,
      rate,bottleneck,rollup:{...rollup}})
    if(day===days)break
    rollup[bottleneck]=(rollup[bottleneck]||0)+1
    if(!digging){carry=0;continue}

    // Allow fractional work to finish over successive days. Each face has
    // its own pace clock. The shared ceiling is applied once, fleet-wide.
    const requests=active.map(m=>{
      const work=(faceWork.get(m)||0)+advance/pitch
      faceWork.set(m,work)
      return Math.min(Math.floor(work+1e-10),driveRings-(m.rings%driveRings))
    })
    const prior=active.map(m=>m.rings)
    const capacity=carry+Math.min(ringRate,spoilRate)/pitch
    const available=Math.floor(capacity)
    carry=capacity-available
    rings+=allocate(active,available,requests,day)
    for(let i=active.length-1;i>=0;i--){
      const m=active[i]
      if(m.rings===(m.drives+1)*driveRings){
        m.drives++;drives++
        faceWork.delete(m)
        active.splice(i,1)
        queue.push({m,at:day+1+relaunch})
      }else{
        // Retain at most one incomplete ring per face. A constrained face
        // may finish it later, but cannot bank days of unused advance.
        const remaining=faceWork.get(m)-(m.rings-prior[i])
        faceWork.set(m,Math.min(1-1e-9,Math.max(0,remaining)))
      }
    }
  }
  return {settings,days,...supply,pilotBuilt:date(lead),pilotLaunch:date(proof),gate:date(gateDay),
    cutoff:date(days-reserve),machines,daily,handover:daily[days-reserve],final:daily[days]}
}
