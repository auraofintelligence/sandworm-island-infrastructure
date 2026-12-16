import {streets,segments,branches} from './smbi-coverage.js';

// Match the island-wide study. Assign each address point to the nearest
// centreline on its island before selecting a street or applying the limit.
// Straight offsets do not establish parcel access or a buildable connection.
export function streetStudy(roads,addresses,{island='Russell',street='Bamboo Road',limit=40}={}){
 if(!Number.isFinite(limit)||limit<1||limit>500)throw RangeError('Use a distance of 1–500 metres');
 const context=segments(streets(roads.filter(row=>row[1]===island+' Island')));
 const spans=context.filter(s=>s.e.street===street);
 if(!spans.length)throw RangeError('No mapped centreline for '+street+' on '+island+' Island');
 const points=addresses.filter(p=>p[2]===island[0]);
 const drops=branches(context,points).filter(d=>d.s.e.street===street);
 const near=drops.filter(d=>d.distance<=limit),far=drops.filter(d=>d.distance>limit);
 const length=spans.reduce((sum,s)=>sum+s.length,0);
 const branchLength=near.reduce((sum,d)=>sum+d.distance,0);
 return {island,street,limit,spans,context,length,drops,near,far,branchLength}
}

// Length and diameters in metres. The annulus is simply the volume between
// the two cylinders. Materials, voids and construction losses are unspecified.
export function boreQuantities(length,cut,clear){
 if(![length,cut,clear].every(Number.isFinite)||length<0||cut<=0||clear<0||clear>cut)
   throw RangeError('Check the length and the cut and clear diameters');
 const factor=Math.PI*length/4;
 return {excavation:factor*cut**2,annulus:factor*(cut**2-clear**2)}
}
