import {supply} from './loop-supply.js';
import {comparison,linerOrder} from './mallon-production.js?v=2';
import {defaultDig} from './tunnel-concept.js';

// Unverified target for a pair over 30 calendar days, not a rate per machine.
const pairMetres=3*1609.344;
const pilot=linerOrder({metres:comparison().width,diameter:4.5,lead:0});
export const borerDefaults=Object.freeze({
 metres:pairMetres,machines:2,drives:2,yards:1,pace:pairMetres/30/2,
 diameter:pilot.diameter,wetRate:pilot.wetRate,washRate:120,
 bays:pilot.bays,cureHours:pilot.cureHours,batchRate:pilot.batchRate,install:12
});

// Optimistic steady state. A drive means a separate, accessible work front
// with a recovery plan. No new fronts are inferred from loops or stations.
// Identical 24/7 yards pool output perfectly. Travel, mobilisation, initial
// curing, site delays, downtime and recovery would extend the elapsed time.
export function borerCapacity(options={}){
 const d={...borerDefaults,...options};
 for(const key of Object.keys(borerDefaults)){
   if(!Number.isFinite(d[key])||d[key]<=0)throw RangeError('Check '+key+' — enter a positive number.');
 }
 for(const key of ['machines','drives','yards','bays']){
   const max=key==='bays'?22:32;
   if(!Number.isInteger(d[key])||d[key]>max)throw RangeError('Check '+key+' — use a whole number from 1 to '+max+'.');
 }
 const {metres,machines,drives,yards,pace,diameter,wetRate,washRate,bays,cureHours,batchRate,install}=d;
 if(diameter<1||diameter>4.5)throw RangeError('Use a bore diameter from 1 to 4.5 metres.');

 // Keep the Mallon trial section at full size above its nominal cut.
 // Below that, scale both diameters together. Same pitch and six pieces
 // throughout for comparison only. Small bores need separate liner designs.
 const scale=Math.min(1,diameter/defaultDig.diameter);
 const inner=pilot.inner*scale,outer=pilot.outer*scale;
 // One equivalent ring gives the exact Studio stage rates without building
 // an entire calendar. Count across the total length, before extra end cuts.
 const rings=Math.ceil(metres/pilot.width),width=metres/rings;
 const order={...pilot,diameter,inner,outer,metres:width,width,wetRate,washRate,bays,cureHours,batchRate};
 const run=supply(order,1,install);
 const {p}=run;
 const limits=run.limits.filter(([name])=>name!=='Ring installation')
   .map(([name,perDay])=>({name,rate:perDay*width}));
 const yardRate=Math.min(...limits.map(l=>l.rate)),shared=yardRate*yards;
 const active=Math.min(machines,drives),theoretical=machines*pace;
 // Installation overlaps cutting. Each drive has its own installation
 // equipment, so adding a second yard cannot raise this per-drive ceiling.
 const installRate=p.day*width/install,perMachine=Math.min(pace,installRate);
 const usefulPerYard=Math.ceil(yardRate/perMachine);
 const rate=Math.min(active*perMachine,shared);
 const bottleneck=shared<=active*perMachine?limits.find(l=>l.rate===yardRate).name:
   installRate<pace?'Ring installation':drives<machines?'Available drives':'Boring machines';
 return {...d,active,theoretical,perMachine,installRate,usefulPerYard,yardRate,shared,rate,
   limits,bottleneck,days:metres/rate,wetTonnes:p.wet*metres,dryTonnes:p.dry*metres,
   rings,pieces:rings*p.pieces,linerVolume:rings*p.volume,width,inner,outer,scale}
}
