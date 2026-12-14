 // Luke's two Google Maps measurements, 13 December 2026. Match the pixel outlines
 // to the displayed areas and viewport centres. These are study areas, not lot lines.
 function studyArea(lon,lat,area,vertices){
   const twicePixels=vertices.reduce((s,[x,y],i)=>{
     const [u,v]=vertices[(i+1)%vertices.length];
     return s+x*v-y*u;
   },0);
   const degrees=Math.sqrt(2*area/Math.abs(twicePixels))/111195;
   return vertices.map(([x,y])=>[lon+(x-987)*degrees/Math.cos(lat*Math.PI/180),lat-(y-540)*degrees]);
 }
 const south=studyArea(153.4075433,-27.4999371,12025.17,[[586,662],[847,658],[848,824],[590,827]]);
 const north=studyArea(153.4074575,-27.4995421,45849.88,[[1026,700],[1465,721],[1472,499],[1347,344],[1295,396],[1235,359],[1253,283],[1049,267],[1032,309]]);
export {north,south};
