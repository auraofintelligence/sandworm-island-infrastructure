import {travelYear} from './travel-year.js'
import {dispatchPods} from './pod-dispatch.js'
import {journeyRequests} from './island-growth.js'

let baseline,task=0
self.onmessage=async({data:{options,active,model,seq}})=>{
 const id=++task
 try{
  if(options){
   baseline=travelYear(options)
   // Keep just the manifest fields needed for day selection in the UI.
   const days=baseline.days.map(({date,day,peak,open,close,in:inside,out,dayVisits,staying,visitorNights,localPool,local,commute,occupants,calendar,holiday,toward,back,ferries,mainland,island})=>
    ({date,day,peak,open,close,in:inside,out,dayVisits,staying,visitorNights,localPool,local,commute,occupants,calendar,holiday,
     bus:toward.boarded+back.boarded,mainland,island,ferries:ferries.map(({arrive,depart,port,cancelled,in:load,out})=>({arrive,depart,port,cancelled,in:load,out}))}))
   self.postMessage({days,totals:baseline.totals,seq})
  }else{
   const results=[]
   for(const day of baseline.days){
    const {asked,served,missing,late,limited,pods}=dispatchPods(active,journeyRequests(day,model),model)
    results.push({asked,served,missing,late,limited,pods})
    if(results.length%16===0){
     await new Promise(resolve=>setTimeout(resolve,0))
     if(id!==task)return
    }
   }
   self.postMessage({seq,results})
  }
 }catch(err){ self.postMessage({seq,error:err.message}) }
}
