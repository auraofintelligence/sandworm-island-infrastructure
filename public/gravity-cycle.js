import {gravityStorage} from './mallon-allocation.js'

export const defaults={tonnes:20,lift:20,motor:90,generator:85}
export const limits={tonnes:[.001,1e7],lift:[.01,10000],motor:[1,100],generator:[1,100]}
export function valid(name,value){
 const [min,max]=limits[name]
 return Number.isFinite(value)&&value>=min&&value<=max
}

// Trapezoidal velocity up to 1 m/s. Integrating the ramps analytically
// keeps the travel and energy independent of playback speed and frame rate.
const ramp=.125, dwell=3
function profile(t){
 const u=Math.min(t,1-t)
 const distance=u<ramp?u*u/(2*ramp):u-ramp/2
 const f=distance/(1-ramp)
 return {fraction:t<.5?f:1-f,speed:Math.min(1,u/ramp)}
}

export function battery(options={}){
 const config={...defaults,...options}
 for(const key of Object.keys(limits))if(!valid(key,config[key]))throw new RangeError(key)
 const {tonnes,lift,motor,generator}=config
 const capacity=gravityStorage(tonnes,lift),charge=motor/100,generate=generator/100
 let position=0,input=0,returned=0,velocity=0,elapsed=0,leg=null,auto=false,complete=false
 function read(){
   const stored=gravityStorage(tonnes,position)
   const power=9.81*tonnes*velocity*(velocity>0?1/charge:generate)
   return {position,fraction:position/lift,velocity,stored,capacity,available:stored*generate,
     input,returned,loss:Math.max(0,input-returned-stored),power,auto,complete,elapsed,
     mode:leg?.mode||'hold',running:!!leg,roundTrip:charge*generate,
     cycleDuration:2*lift/(1-ramp)+dwell}
 }
 function start(mode){
   velocity=0
   const target=mode==='charge'?lift:mode==='discharge'?0:position
   const duration=mode==='hold'?dwell:Math.abs(position-target)/(1-ramp)
   leg=duration?{mode,from:position,target,duration,time:0}:null
 }
 function command(action){
   if(!['reset','cycle','hold','charge','discharge'].includes(action))throw new RangeError(action)
   auto=action==='cycle'
   complete=false
   leg=null
   velocity=0
   if(auto||action==='reset')position=input=returned=elapsed=0
   if(auto)start('charge')
   else if(action==='charge'||action==='discharge')start(action)
   return read()
 }
 function advance(dt){
   if(!Number.isFinite(dt)||dt<0)throw new RangeError('Time step')
   while(leg&&dt>0){
     const left=leg.duration-leg.time,done=dt>=left,step=Math.min(dt,left)
     leg.time+=step
     dt-=step
     elapsed+=step
     const {fraction,speed}=profile(Math.min(1,leg.time/leg.duration))
     const delta=leg.target-leg.from
     const next=done?leg.target:leg.from+fraction*delta
     const work=gravityStorage(tonnes,Math.abs(next-position))
     if(next>position)input+=work/charge
     else returned+=work*generate
     position=next
     velocity=done?0:Math.sign(delta)*speed
     if(!done)break
     const mode=leg.mode
     leg=null
     if(!auto)break
     if(mode==='discharge'){auto=false;complete=true}
     else start(mode==='charge'?'hold':'discharge')
   }
   return read()
 }
 return {read,command,advance}
}
