import {travelYear} from './travel-year.js'
import {journeyRequests,replay} from './island-growth.js'

let baseline
self.onmessage=({data:{options,active,model,seq}})=>{
 try{
  if(options){
   baseline=travelYear(options)
   // Keep just the manifest fields needed for day selection in the UI.
   const days=baseline.days.map(({date,day,peak,open,close,in:inside,out,dayVisits,staying,visitorNights,localPool,local,commute,occupants,calendar,holiday,toward,back,ferries,mainland,island})=>
    ({date,day,peak,open,close,in:inside,out,dayVisits,staying,visitorNights,localPool,local,commute,occupants,calendar,holiday,
     bus:toward.boarded+back.boarded,mainland,island,ferries:ferries.map(({arrive,depart,port,cancelled,in:load,out})=>({arrive,depart,port,cancelled,in:load,out}))}))
   self.postMessage({days,totals:baseline.totals,seq})
  }else{
   const results=baseline.days.map(day=>{
    const {asked,served,missing,late,changes}=replay(active,journeyRequests(day,model),model)
    return {asked,served,missing,late,changes}
   })
   self.postMessage({seq,results})
  }
 }catch(err){ self.postMessage({seq,error:err.message}) }
}
