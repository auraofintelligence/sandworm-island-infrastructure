import {ledger} from './mallon-production.js?v=2';

function amount(value,blank=null){
 if(value==null||String(value).trim()==='')return blank;
 const n=Number(value);
 return Number.isFinite(n)&&n>=0?n:null
}

// Optional material accounts, in tonnes. The yard reserves whole batches at
// the start of each pour, using only sand that has already reached the yard.
// Its cumulative external requirement is the minimum opening stock that
// would have avoided sand deliveries so far. Later spoil cannot reduce it.
export function materialBalance(sim,inputs={},a=ledger(sim)){
 const {plan,d,started}=sim;
 const starter=amount(inputs.starter,0),dose=amount(d.sandDose);
 const binder=amount(inputs.binder),grout=amount(inputs.grout);
 const mixVolume=started*plan.volume,dryCut=a.excavated*plan.dry;
 const sandPerRing=dose==null?null:plan.volume*dose;
 const starterNeeded=dose==null?null:sim.imported;
 const starterUsed=starter==null||starterNeeded==null?null:Math.min(starter,starterNeeded);
 return {
   dryCut,dryReceived:a.dryReceived,inTransit:Math.max(0,dryCut-a.dryReceived),
   recovered:a.recovered,rejected:a.reject,
   reused:dose==null?null:sim.reuse,available:dose==null?null:Math.max(0,a.surplus),
   mixVolume,sandPerRing,sandRequired:dose==null?null:mixVolume*dose,
   reserveSand:dose==null?null:plan.reserve*sandPerRing,
   starterNeeded,starterUsed,starterLeft:starterUsed==null?null:starter-starterUsed,
   importedSand:starterUsed==null?null:starterNeeded-starterUsed,
   // Optional imported binder in kg/m³ of precast and grout in kg/m of tunnel.
   binder:binder==null?null:mixVolume*binder/1000,
   grout:grout==null?null:a.excavated*grout/1000
 }
}
