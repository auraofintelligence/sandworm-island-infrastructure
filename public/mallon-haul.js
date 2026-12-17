import {siloLayout} from './mallon-loadout.js';
import {hopperCapacity} from './mallon-spoil.js?v=2';
import {streams} from './mallon-production.js?v=2';

// Mallon North local metres. Eastbound lane on the north side of the
// Mallon St centreline at z≈121 (OSM via Protomaps, gumpi-geography.js).
// Gate positions and vehicle envelope are a study, not surveyed driveways.
export const radius=13;
const arc=Math.PI*radius/2,approach=70;
const brake=2,cruise=6,dwell=10,delay=brake/2;
const travel=t=>cruise*(t<brake?t*t/(2*brake):t-delay);

// Lot 2D90450 ends further north than the earlier study boundary. Only
// the straight driveway legs lengthen. Both turns still join Mallon St.
function circuit(inset){
 const leg=25+inset,turnZ=107-leg,gateZ=108-inset;
 const chute={x:-78,z:94-inset},wash={x:-27,z:chute.z};
 const frontage=[
   {x:-91,z:90-inset,width:37,depth:54},
   {x:-41,z:wash.z,width:64,depth:25},
   {x:-104,z:111-inset/2,width:22,depth:13+inset},
   {x:-78,z:113-inset/2,width:22,depth:13+inset}
 ];
 const stopAt=approach+arc+leg+2*arc+12;
 const roadLength=stopAt+leg-12+arc+79;
 function roadPoint(m){
   // Trace the centre of the tray through a left-in, forward turn, left-out loop.
   if(m<approach)return {x:-117+m-approach,z:120,angle:0};
   m-=approach;
   if(m<arc){
     const a=m/radius;
     return {x:-117+radius*Math.sin(a),z:107+radius*Math.cos(a),angle:a}
   }
   m-=arc;
   if(m<leg)return {x:-104,z:107-m,angle:Math.PI/2};
   m-=leg;
   if(m<2*arc){
     const a=m/radius;
     return {x:-91-radius*Math.cos(a),z:turnZ-radius*Math.sin(a),angle:Math.PI/2-a}
   }
   m-=2*arc;
   if(m<leg)return {x:-78,z:turnZ+m,angle:-Math.PI/2};
   m-=leg;
   if(m<arc){
     const a=m/radius;
     return {x:-65-radius*Math.cos(a),z:107+radius*Math.sin(a),angle:a-Math.PI/2}
   }
   return {x:-65+m-arc,z:120,angle:0}
 }

 // Compressed illustration of one arrival. Ease into a dead stop under
 // the gate. Only the stationary interval can receive sand.
 const arrival=stopAt/cruise+delay,departure=arrival+dwell;
 const haulDuration=departure+(roadLength-stopAt)/cruise+delay;
 const loadingTime=arrival+dwell*.48;
 function haulCycle(seconds){
   const t=Math.min(haulDuration,Math.max(0,seconds));
   const delta=t<arrival?-travel(arrival-t):t>departure?travel(t-departure):0;
   const fill=Math.min(1,Math.max(0,(t-arrival)/dwell));
   const m=stopAt+delta,flow=fill>0&&fill<1;
   return {...roadPoint(m),m,flow,fill,stage:m<approach+arc+leg?'Arrive from Mallon Street':
     m<stopAt-12?'Turn inside the yard':t<arrival?'Line up the tray':t<departure?'Load screened sand':'Leave by the east gate'}
 }
 return {inset,gateZ,chute,wash,frontage,stopAt,roadLength,roadPoint,haulDuration,loadingTime,haulCycle}
}

const previous=circuit(0),central=circuit(10);
export const northHaul=entry=>entry.central?central:previous;
export const centralFrontage=central.frontage;
// Preserve the earlier camera-wall replay and saved comparisons.
export const {chute,wash,frontage,stopAt,roadLength,roadPoint,haulDuration,loadingTime,haulCycle}=previous;

const {diameter,workingHeight,centres}=siloLayout;
export const workingVolume=centres.length*Math.PI*(diameter/2)**2*workingHeight;
// Steady state at the selected target. Dry solids throughout except wetFeed.
// Neither feed nor off-take in this trial is a credit to the production run.
export function haulBalance(d,p,{washRate,payload,interval}){
 const gross=p.dry*d.metres,r=streams(d,p);
 const wetFeed=p.wetNeed,bulk=d.bulk;
 const capacity=bulk>0?workingVolume*bulk:null;
 const surgeMinutes=r.solids>0?60*hopperCapacity*d.density/r.solids:null;
 const washGap=wetFeed==null||!Number.isFinite(washRate)||washRate<0?null:Math.max(0,wetFeed-washRate);
 const loadRate=payload>0&&interval>0?payload*60/interval:null;
 const backlog=loadRate==null||r.surplus==null?null:Math.max(0,r.surplus-loadRate);
 const hoursToFill=capacity==null||backlog==null?null:backlog===0?Infinity:capacity/backlog;
 const loadsPerDay=payload>0&&r.surplus!=null?r.surplus*d.hours/payload:null;
 return {...r,gross,capacity,surgeMinutes,wetFeed,washGap,loadRate,backlog,hoursToFill,loadsPerDay}
}
