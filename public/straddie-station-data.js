import {network} from './island-dispatch.js?v=10';

// Keep the drawing as an optional reference. Use Studio's grouping for the
// picker but retain every marker, including distinct levels at a junction.
export function straddieStations(lines,traces,title,active,selected){
 const {stops}=network(traces);
 let index=-1;
 const stations=stops.map((stop,i)=>{
   const ports=[...stop.ports.values()].map(({line,index:j})=>{
     if(line===active&&j===selected)index=i;
     const {name,points}=lines[line],p=points[j];
     function neighbour(step){
       for(let k=1;k<points.length;k++){
         let pos=j+k*step;
         if(traces[line].loop)pos=(pos+points.length)%points.length;
         if(!points[pos])break;
         if(points[pos].name)return points[pos].name
       }
       return null
     }
     return {line:name,marker:p.name,lon:p.lon,lat:p.lat,levelM:-p.depth,datum:'mean sea level (trial)',
       previous:neighbour(-1),next:neighbour(1)}
   });
   return {name:stop.name,lon:ports[0].lon,lat:ports[0].lat,ports,
     context:ports.length>1?'The map groups these markers within 25 m on different lines. Whether they connect is open.':''}
 });
 return {network:'Straddie',title,stations,selected:index}
}
