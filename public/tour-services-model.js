import {streets,segments,branches} from './smbi-coverage.js';

// Use the same street-centreline trial and distance test as the SMBI builder.
// Keep each island independent so a shore address cannot pick a road across
// the water. Address records include vacant sites and multi-unit properties.
export function serviceMap(roads,points,limit=40){
  if(!Number.isFinite(limit)||limit<1||limit>500)throw RangeError('Use a distance of 1–500 metres');
  const islands=['Russell','Macleay','Lamb','Karragarra'].map(name=>{
    const id=name[0];
    const records=roads.filter(row=>row[1]===name+' Island');
    const local=points.filter(point=>point[2]===id);
    const spans=segments(streets(records));
    if(!spans.length||!local.length)throw Error('Incomplete street or address data for '+name);
    const drops=branches(spans,local);
    const km=spans.reduce((sum,span)=>sum+span.length,0)/1000;
    let near=0,metres=0;
    const dots=local.map(([lon,lat],index)=>{
      const {distance}=drops[index];
      const nearby=distance<=limit;
      if(nearby){near++;metres+=distance}
      return [lon,lat,nearby]
    });
    // branchKm adds separate straight drops, without consolidating shared
    // sections or checking parcel boundaries. Never include it in main km.
    return {id,name,addresses:dots.length,near,far:dots.length-near,km,branchKm:metres/1000,
      paths:records.flatMap(row=>row[3]),points:dots}
  });
  const sum=key=>islands.reduce((n,row)=>n+row[key],0);
  return {islands,limit,addresses:sum('addresses'),near:sum('near'),far:sum('far'),
    km:sum('km'),branchKm:sum('branchKm')}
}

// Sensitivity of the sewerage-only example in smbi.html#smbi-benchmark.
// AUD before connection fees. Keep lots, scope and unit rate fixed. The
// paper's residential lot count is independent of the street address data.
// Positive delta means a lower allowance, not an estimated tunnel saving.
export function sewerComparison(loading=40){
  if(!Number.isFinite(loading)||loading<0||loading>100||!Number.isInteger(loading*10))
    throw RangeError('Use an island allowance from 0 to 100% in tenths of a percentage point');
  const lots=11507,rate=66000,base=lots*rate;
  const baseline=base+base*40/100;
  const extra=base*(loading*10)/1000,total=base+extra,delta=baseline-total;
  return {lots,rate,loading,base,extra,total,baseline,delta,perLot:total/lots,deltaPerLot:delta/lots}
}
