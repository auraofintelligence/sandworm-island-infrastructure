// All masses are dry tonnes. The ledger has already deducted booked pours.
// This is a plan for the stock on site now, never a withdrawal from the run.
export function allocateSand({available,sandPerRing},remainingRings,shares=[]){
 const known=Number.isFinite(available)&&Number.isFinite(sandPerRing);
 const reserved=known?Math.min(available,sandPerRing*remainingRings):null;
 const surplus=known?available-reserved:null;
 const total=shares.reduce((sum,n)=>sum+n,0);
 const invalid=shares.some(n=>!Number.isFinite(n)||n<0||n>100);
 const warning=invalid?'Enter percentages between 0 and 100.':
   total>100+1e-10?'The total exceeds 100%. Reduce a share to see the plan.':
   !known?'Enter “Sand in mix” under Production to calculate dry tonnes.':'';
 if(warning)return {reserved,surplus,warning,amounts:null,unassigned:null};
 // Allow tiny rounding errors in shares that add to exactly 100%.
 const percent=Math.min(total,100);
 return {reserved,surplus,warning,percent,amounts:shares.map(n=>surplus*n/Math.max(100,total)),
   unassigned:surplus*(100-percent)/100}
}

// Gravitational potential energy of the sand alone, before conversion losses.
export function gravityStorage(tonnes,liftMetres){
 if(!Number.isFinite(tonnes)||tonnes<0||!Number.isFinite(liftMetres)||liftMetres<0)return null;
 const kWh=tonnes*1000*9.81*liftMetres/3600000;
 return Number.isFinite(kWh)?kWh:null
}
