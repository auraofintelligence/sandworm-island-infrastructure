import {local} from './tunnel-plan.js';

// Inland ends of named ways, © OpenStreetMap contributors (ODbL).
// Each tuple is longitude, latitude, OSM way ID. Track numbers are not camp IDs.
const tracks=[
 [153.4789546,-27.5828381,155708627],[153.4772653,-27.590258,394057210],
 [153.476525,-27.5921312,155708630],[153.4696422,-27.6164138,394057213],
 [153.468805,-27.6209026,394057227],[153.4655523,-27.6337146,394057226],
 [153.4646315,-27.6387144,394057225],[153.4627584,-27.6483198,394057224],
 [153.4591643,-27.6647207,394057223],[153.4585463,-27.666849,394057228],
 [153.4571242,-27.6754154,394057222],[153.4551686,-27.6884277,394057229],
 [153.4541186,-27.6935419,394057221],[153.4534207,-27.6996015,394057220],
 [153.4534834,-27.7024256,394057219]
];
function source(label,lon,lat,osm){
 const [x,z]=local([lon,lat]);return {label,lon,lat,x,z,url:osm?'https://www.openstreetmap.org/'+osm:'qsat-credits.txt'}
}
function site(beach,name,lon,lat,refs){
 return {beach,name,lon,lat,refs}
}
function main(first,last=first,lon=tracks[first-1][0],lat=tracks[first-1][1]){
 return site('Main','Main · '+(first===last?'Track '+first:'Tracks '+first+'–'+last),lon,lat,
   tracks.slice(first-1,last).map(([x,y,id],i)=>source('Track '+(first+i),x,y,'way/'+id)))
}
// Grouped stops follow the rear track where mapped. 9–10 is an interpolation.
// Flinders trail clearings were read from Queensland aerial imagery. No
// assignment of letters or open/closed status is inferred from these points.
function flinders(name,x,y,polygon=true){
 return site('Flinders','Flinders · '+name,x,y,[source(polygon?'Campground footprint':'Aerial track estimate',x,y,polygon?'way/1517263719':null)])
}
export const camps=[
 flinders('West access',153.4827,-27.41565,false),
 flinders('West camp',153.4891,-27.4185),
 flinders('Central camp',153.4926,-27.41973),
 flinders('East camp',153.49545,-27.42092),
 main(1),main(2,3,153.476804,-27.5910282),
 site('Main','Main · Campground',153.475002,-27.5960013,[source('Camping area',153.475002,-27.5960013,'node/9063933645')]),
 main(4,5,153.4692495,-27.6187691),main(6,7,153.4650432,-27.6362444),main(8),
 main(9,10,153.4588553,-27.6657849),main(11),main(12,13,153.4545644,-27.6910022),
 main(14,15,153.45359,-27.7006786)
];
export function accessReport(traces){
 return camps.map(c=>{
   let best=null;
   traces.forEach((line,i)=>line.points.forEach((p,j)=>{
     if(!p.name)return;
     const gaps=c.refs.map(r=>Math.hypot(r.x-p.x,r.z-p.z));
     const max=Math.max(...gaps);
     if(!best||max<best.max)best={i,j,p,gaps,max}
   }));
   return {...c,best}
 })
}
