import {gravityStorage} from './mallon-allocation.js'
import {valid} from './gravity-cycle.js'

export const bays=6,tiers=4,blocks=bays*tiers
export const example={tonnes:480,lift:20,motor:90,generator:85}
const ramp=.2,dwell=8
function travel(fraction){
 const u=Math.min(fraction,1-fraction)
 const part=(u<ramp?u*u/(2*ramp):u-ramp/2)/(1-ramp)
 return {part:fraction<.5?part:1-part,speed:Math.min(1,u/ramp)}
}

// One reversible itinerary per bay. All coordinates are in display metres.
// A trolley travels only after the block is clear of the destination stack.
function itinerary(scale){
 const steps=[]
 let total=0,up=0,down=0
 const step=(i,phase,from,to,loaded=true)=>{
   const [y,z]=from,dy=to[0]-y,dz=to[1]-z
   const duration=(!dy&&!dz)?.85:(Math.abs(dy)*scale/(loaded?1:2.5)+Math.abs(dz)/1.8)/(1-ramp)
   steps.push({i,phase,y,z,dy,dz,duration,loaded,start:total,end:total+duration,up,down})
   total+=duration
   if(loaded){up+=Math.max(0,dy);down+=Math.max(0,-dy)}
 }
 for(let i=0;i<tiers;i++){
   const source=[(tiers-i)*2,4.5],target=[22+2*i,-4.5]
   const high=[target[0]+.55,4.5],far=[high[0],-4.5]
   step(i,'grip',source,source)
   step(i,'lift',source,high)
   step(i,'carry',high,far)
   step(i,'seat',far,target)
   step(i,'release',target,target,false)
   if(i<tiers-1){
     step(i,'clear',target,far,false)
     step(i,'return',far,high,false)
     step(i,'lower',high,[source[0]-2,4.5],false)
   }
 }
 function sample(t){
   const s=steps.find(p=>t<p.end)||steps.at(-1)
   const {i,loaded,phase}=s
   const {part,speed}=travel(Math.max(0,Math.min(1,(t-s.start)/s.duration)))
   const hook={y:s.y+s.dy*part,z:s.z+s.dz*part}
   // Preserve physical block identity through transfers and direction changes.
   const cargo=Array.from({length:tiers},(_,n)=>{
     const order=tiers-1-n
     if(order===i&&loaded)return {y:hook.y-2,z:hook.z}
     if(order<=i)return {y:20+2*order,z:-4.5}
     return {y:2*n,z:4.5}
   })
   const parked=i+Number(!loaded)
   const active=t>0&&t<total
   return {blocks:cargo,hook,attached:loaded&&active,phase:active?phase:'parked',
     parked,up:s.up+(loaded?Math.max(0,s.dy*part):0),
     down:s.down+(loaded?Math.max(0,-s.dy*part):0),
     speed:active&&loaded?Math.sign(s.dy)*speed:0}
 }
 return {sample,total,up,down}
}

// Each shaft weight stays attached. Reference travel is 20 m on screen.
function continuousLift(travelMetres){
 const total=travelMetres/(1-ramp)
 function sample(t){
   const {part:fraction,speed}=travel(Math.max(0,Math.min(1,t/total)))
   return {fraction,speed,up:fraction*20,down:0,
     parked:Number(t>=total),attached:true,phase:t<=0||t>=total?'parked':'lift'}
 }
 return {sample,total,up:20,down:0,travelMetres}
}

export const layouts=['tower','shaft','bank']
export function bankCycle(options={},layout='bank'){
 if(!layouts.includes(layout))throw RangeError('Unknown layout')
 const config={...example,...options}
 for(const key of Object.keys(example))if(!valid(key,config[key]))throw RangeError(key)
 const {tonnes,lift,motor,generator}=config
 const continuous=layout==='shaft'
 const count=bays
 const loads=continuous?count:blocks
 const blockMass=tonnes/loads,scale=lift/20
 const drive=motor/100,regen=generator/100
 const plan=continuous?continuousLift(lift):itinerary(scale)
 const delay=plan.total/(continuous?bays:bays*tiers)
 const duration=plan.total+(count-1)*delay
 const capacity=gravityStorage(tonnes,lift)
 const factor=capacity/(20*loads)
 // Gross energy includes the small lift off each seat in both directions.
 const cycleInput=(plan.up+plan.down)*count*factor/drive
 const cycleOutput=(plan.up+plan.down)*count*factor*regen
 const netCharge=plan.up*count*factor/drive-plan.down*count*factor*regen
 const netRecovery=cycleOutput-(cycleInput-netCharge)
 let time=0,elapsed=0,dir=0,auto=false,complete=false,waiting=0,input=0,returned=0
 function pose(){
   const lanes=Array.from({length:count},(_,i)=>{
     const lane=plan.sample(time===duration?plan.total:time-i*delay)
     lane.velocity=dir*lane.speed
     return lane
   })
   const sum=key=>lanes.reduce((n,lane)=>n+lane[key],0)
   const parked=sum('parked'),up=sum('up'),down=sum('down')
   const power=lanes.reduce((net,lane)=>{
     const velocity=lane.velocity
     return net+9.81*blockMass*velocity*(velocity>0?1/drive:regen)
   },0)
   return {lanes,parked,up,down,power,stored:(up-down)*factor}
 }
 let state=pose()
 function read(){
   return {...state,capacity,input,returned,loss:Math.max(0,input-returned-state.stored),
     blockMass,travelMetres:plan.travelMetres,auto,elapsed,complete,waiting,running:!!(dir||waiting),duration,
     cycleSeconds:2*duration+dwell,mode:dir>0?'charge':dir<0?'discharge':'hold',
     full:time===duration,empty:time===0,progress:time/duration,
     cycleInput,cycleOutput,netCharge,netRecovery}
 }
 function command(action){
   if(!['charge','discharge','hold','reset','cycle'].includes(action))throw RangeError(action)
   auto=action==='cycle'
   waiting=0
   complete=false
   dir=0
   if(action==='reset'||auto)time=elapsed=input=returned=0
   if((action==='charge'||auto)&&time<duration)dir=1
   if(action==='discharge'&&time>0)dir=-1
   state=pose()
   return read()
 }
 function advance(seconds){
   if(!Number.isFinite(seconds)||seconds<0)throw RangeError('Time step')
   while(seconds>0&&(dir||waiting)){
     if(waiting){
       const used=Math.min(waiting,seconds)
       waiting-=used
       elapsed+=used
       seconds-=used
       if(!waiting)dir=-1
       continue
     }
     const left=dir>0?duration-time:time
     const used=Math.min(seconds,left)
     const arrived=used===left
     const direction=dir
     time=arrived?(dir>0?duration:0):time+dir*used
     seconds-=used
     elapsed+=used
     if(arrived){
       dir=0
       if(auto&&direction>0)waiting=dwell
       else if(auto){auto=false;complete=true}
     }
     const next=pose()
     const raised=Math.abs(next.up-state.up),lowered=Math.abs(next.down-state.down)
     input+=(direction>0?raised:lowered)*factor/drive
     returned+=(direction>0?lowered:raised)*factor*regen
     state=next
   }
   return read()
 }
 return {read,advance,command}
}

// Positive battery power is consumption. The grid balances all residuals.
// This is a snapshot in kW, separate from the cumulative energy ledger.
export function distributePV(solar,load,power){
 if(![solar,load,power].every(Number.isFinite)||solar<0||load<0)throw RangeError('Power flow')
 const direct=Math.min(solar,load)
 const charging=Math.max(0,power),generation=Math.max(0,-power)
 const pvToBattery=Math.min(solar-direct,charging)
 const storageToLoad=Math.min(load-direct,generation)
 const grid=load+power-solar
 return {direct,pvToBattery,storageToLoad,grid,
   solarExport:solar-direct-pvToBattery,
   batteryExport:generation-storageToLoad,
   gridToBattery:charging-pvToBattery,gridToLoad:load-direct-storageToLoad}
}
