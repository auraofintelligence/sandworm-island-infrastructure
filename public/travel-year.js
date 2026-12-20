import {travelCalendar} from './travel-calendar.js'
import {runSeason} from './season-study.js'

// Compare the assumed trip basket with Table 3 of the 2020 Toondah
// economic study. Charge the mainland return ONCE per visit, not per night.
export function spending(day,overnight,stay){
 const nights=Math.round(overnight*stay)
 const travel=50*day+148*overnight
 const other=70*day+132*nights
 return {day,overnight,visits:day+overnight,nights,travel,other,spend:travel+other}
}
export function travelYear(options={}){
 const {occupants=3,nights=3.4,residentShare=50,incident='',...other}=options
 if(!Number.isFinite(residentShare)||residentShare<0||residentShare>100)throw RangeError('Resident share')
 const dates=travelCalendar(options)
 // Seed visitors and return queues with four weeks of June-like demand.
 // Warm-up has no incident or holiday cancellations and is never in totals.
 const lead=dates.slice(-28).map(({weekday,...d})=>({...d,weekday:(weekday+6)%7,holiday:false}))
 const schedule=[...lead,...dates.map(d=>({...d,event:d.date===incident}))]
 const {days:all}=runSeason({local:9,...other,occupants,nights,residentShare,walk:0,rail:0,dayShare:38.3}, {},schedule)
 const days=all.slice(lead.length)
 let day=0,overnight=0,visitorNights=0,boardings=0,commuterLegs=0
 for(const [i,d] of days.entries()){
  const date=dates[i]
  d.date=date.date
  d.day=i+1
  d.dayVisits=date.footDay+date.carDay*occupants
  d.staying=date.footStay+date.carStay*occupants
  d.calendar=date.calendar
  d.holiday=date.holiday
  day+=d.dayVisits
  overnight+=d.staying
  visitorNights+=d.visitorNights
  commuterLegs+=d.commute.legs
  boardings+=d.toward.boarded+d.back.boarded
 }
 return {days,totals:{...spending(day,overnight,nights),boardings,commuterLegs,visitorNights}}
}
