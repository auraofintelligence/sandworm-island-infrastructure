// Constant A$m except per-metre rates in A$. Missing amounts have no cash
// value. A machine-only sale can explicitly exclude metered support.
export const defaults=Object.freeze({
 sites:1,price:null,cost:null,metres:null,fee:null,support:null,rate:null,delay:0,
 burden:null,overheadStart:null,overheadMonths:null,
 claims:null,reservePct:null,share:null,patientShare:null
});
const money=value=>Math.round(value*1e8)/1e8; // nearest cent in A$m

export function model(opts={}){
 const inputs={...defaults,...opts};
 const {sites,price,cost,metres,fee,support,rate,delay,burden,overheadStart,overheadMonths,share,claims,reservePct,patientShare}=inputs;
 const whole=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
 if(!Object.keys(defaults).every(k=>inputs[k]===null||(Number.isFinite(inputs[k])&&inputs[k]>=0))||
    !whole(sites,0,8)||!whole(delay,0,24)||rate===0||
    (overheadStart!==null&&!whole(overheadStart,1,60))||
    (overheadMonths!==null&&!whole(overheadMonths,0,60))||
    (overheadStart!==null&&overheadStart+overheadMonths>61)||
    share>100||patientShare>100||reservePct>100)
   throw new RangeError('Check amounts, order dates, overhead months and shares.');
 const needed=['overheadMonths'];
 if(overheadMonths>0)needed.push('burden','overheadStart');
 if(sites>0){
   needed.push('cost','price','metres');
   if(metres>0)needed.push('rate','fee','support')
 }
 const missing=needed.filter(k=>inputs[k]===null);
 if(missing.length)return {inputs,missing,rows:[],contracts:[],cash:null,gap:null,overhead:null,
   machineCosts:null,outlays:null,receipts:null,straddie:null,patient:null,direct:null};
 const active=overheadMonths>0,service=metres>0;

 // Keep dates past M60 so the caller can explain unfinished orders.
 const contracts=Array.from({length:sites},(_,i)=>{
   const start=13+delay+3*i,site=start+8,finish=site+(service?Math.ceil(metres/rate):0);
   return {start,factory:start+5,site,first:service?site+1:null,finish,paid:finish+2}
 });
 const rows=[];
 let cash=0,gap=0,gapMonth=null;
 for(let month=1;month<=60;month++){
   const count=key=>contracts.filter(c=>c[key]===month).length;
   const orders=count('start'),factories=count('factory'),deliveries=count('site');
   const completions=count('finish'),collections=count('paid');
   let accepted=0;
   for(const c of contracts){
     if(service&&month>=c.first&&month<=c.finish)
       accepted+=Math.min(rate,metres-(month-c.first)*rate)
   }
   const machineCosts=sites?money(cost*(.50*orders+.40*factories+.10*deliveries)):0;
   const supportCosts=service?money(accepted*support/1e6):0;
   // One shared business expense, even when several contracts overlap.
   const overhead=active&&month>=overheadStart&&month<overheadStart+overheadMonths?money(burden):0;
   const outlays=money(machineCosts+supportCosts+overhead);
   const beforeReceipts=money(cash-outlays);
   if(beforeReceipts < -gap){gap=-beforeReceipts;gapMonth=month}

   // Retention and the final metered invoice clear together two months
   // after completion. The current month's costs must already be funded.
   const machineReceipts=sites?money(price*(.35*orders+.45*factories+.15*deliveries+.05*collections)):0;
   const feeReceipts=service?money((rows[month-3]?.accepted??0)*fee/1e6):0;
   const receipts=money(machineReceipts+feeReceipts);
   cash=money(beforeReceipts+receipts);
   rows.push({month,orders,factories,deliveries,completions,collections,accepted,
     machineReceipts,feeReceipts,receipts,machineCosts,supportCosts,overhead,outlays,beforeReceipts,cash})
 }
 const sum=key=>rows.reduce((total,row)=>total+row[key],0);
 const completed=sum('completions'),collected=sum('collections'),open=sites-collected;
 // Allocate once at M60. Keep the whole balance in the export business
 // while any order remains open, even when deposits make cash positive.
 const surplus=open?0:Math.max(0,cash);
 // Missing distribution terms must never invent an island transfer. Show
 // the operating cash ledger even before the allocation is negotiated.
 const claimsPaid=claims===null?null:money(Math.min(claims,surplus));
 const net=claimsPaid===null?null:money(surplus-claimsPaid);
 const reserve=net===null||reservePct===null?null:money(net*reservePct/100);
 const straddie=reserve===null||share===null?null:money((net-reserve)*share/100);
 const retained=straddie===null?null:money(net-reserve-straddie);
 const patient=straddie===null||patientShare===null?null:money(straddie*patientShare/100);
 const direct=patient===null?null:money(straddie-patient);
 return {inputs,missing,contracts,rows,completed,collected,open,accepted:sum('accepted'),
   machineReceipts:money(sum('machineReceipts')),feeReceipts:money(sum('feeReceipts')),
   receipts:money(sum('receipts')),machineCosts:money(sum('machineCosts')),
   supportCosts:money(sum('supportCosts')),overhead:money(sum('overhead')),outlays:money(sum('outlays')),
   cash,gap,gapMonth,surplus,claimsPaid,reserve,straddie,retained,patient,direct}
}

export function worksCoverage({direct},dollarsPerMetre,remainingMetres){
 if(!Number.isFinite(direct)||!Number.isFinite(dollarsPerMetre)||dollarsPerMetre<=0||!Number.isFinite(remainingMetres)||remainingMetres<=0)return null
 const later=remainingMetres*dollarsPerMetre/1e6
 return {later,metres:Math.floor(direct*1e6/dollarsPerMetre),percent:100*direct/later}
}
