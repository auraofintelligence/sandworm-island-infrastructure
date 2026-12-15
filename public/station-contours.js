import {local} from './tunnel-plan.js';

// Queensland 1 m LiDAR contours, © State of Queensland, CC BY 4.0.
// Generalised for display in metres AHD. Coverage and survey dates vary.
const service='https://spatial-gis.information.qld.gov.au/arcgis/rest/services/Elevation/Contours/MapServer/30/query';
const cache=new Map();
const valid=p=>Array.isArray(p)&&Number.isFinite(p[0])&&Number.isFinite(p[1]);

// ArcGIS returns entire intersecting lines, sometimes along most of an island.
// Clip each segment to the cell. Start a fresh path each time it re-enters.
function clip(points,box,height,source,result){
 if(!Array.isArray(points)||points.length<2||!points.every(valid))throw Error('Invalid contour geometry');
 let line=null;
 for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i];
   let start=0,end=1;
   for(let j=0;j<2;j++){
     const delta=b[j]-a[j];
     if(delta===0){
       if(a[j]<box[j]||a[j]>box[j+2])end=-1;
       continue
     }
     const lo=(box[j]-a[j])/delta,hi=(box[j+2]-a[j])/delta;
     start=Math.max(start,Math.min(lo,hi));
     end=Math.min(end,Math.max(lo,hi))
   }
   if(start>=end){line=null;continue}
   const at=t=>local([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);
   if(!line||start>0){
     line=[at(start)];
     result.push({height,line,source})
   }
   line.push(at(end));
   if(end<1)line=null
 }
}

export async function loadContours(lon,lat,signal){
 if(!valid([lon,lat]))throw Error('Missing map position');
 if(signal?.aborted)throw signal.reason;
 // Match the parcel grid. Send only the public area, never the exact pin.
 const x=Math.round(lon*250),y=Math.round(lat*250);
 const box=[x-1,y-1,x+1,y+1].map(v=>v/250);
 const key=box.map(v=>v.toFixed(3)).join(',');
 if(cache.has(key))return cache.get(key);
 // Simplify the long lines on the server to about one metre in plan.
 const url=service+'?geometry='+key+'&geometryType=esriGeometryEnvelope&inSR=4326'+
   '&spatialRel=esriSpatialRelIntersects&outFields=elevation_m,elevation_source&outSR=4326'+
   '&geometryPrecision=6&returnGeometry=true&f=geojson&maxAllowableOffset=0.00001';
 const task=new AbortController(),abort=()=>task.abort();
 signal?.addEventListener('abort',abort,{once:true});
 const timer=setTimeout(abort,18000);
 try{
   const response=await fetch(url,{signal:task.signal,credentials:'omit',referrerPolicy:'no-referrer'});
   if(!response.ok)throw Error('Contour map unavailable');
   if(Number(response.headers?.get('content-length'))>16000000)throw Error('Contour map too large');
   const data=await response.json();
   if(task.signal.aborted)throw task.signal.reason;
   if(data.type!=='FeatureCollection'||!Array.isArray(data.features)||data.exceededTransferLimit||data.properties?.exceededTransferLimit)
     throw Error('Incomplete contour map');
   const result=[];
   let vertices=0;
   for(const {geometry:g,properties:p} of data.features){
     if(!Number.isFinite(p?.elevation_m))throw Error('Missing contour height');
     if(!g||!['LineString','MultiLineString'].includes(g.type)||!g.coordinates?.length)throw Error('Missing contour geometry');
     const source=typeof p.elevation_source==='string'?p.elevation_source:'';
     for(const points of g.type==='LineString'?[g.coordinates]:g.coordinates){
       vertices+=points.length;
       if(vertices>650000)throw Error('Contour map too large');
       clip(points,box,p.elevation_m,source,result)
     }
   }
   if(cache.size>=6)cache.delete(cache.keys().next().value);
   cache.set(key,result);return result
 }finally{
   clearTimeout(timer);signal?.removeEventListener('abort',abort);task.abort()
 }
}
