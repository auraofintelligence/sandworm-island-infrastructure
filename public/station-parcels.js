import {local} from './tunnel-plan.js';

// QSCF graphical lot and road parcels, © State of Queensland, CC BY 4.0.
// These lines do not establish title, a clear site, or a safe place to build.
const service='https://spatial-gis.information.qld.gov.au/arcgis/rest/services/PlanningCadastre/QSCF_LandParcelPropertyFramework/MapServer';
const cache=new Map();
const valid=p=>Array.isArray(p)&&Number.isFinite(p[0])&&Number.isFinite(p[1]);

async function layer(id,box,signal){
 const url=service+'/'+id+'/query?geometry='+box+'&geometryType=esriGeometryEnvelope&inSR=4326'+
   '&spatialRel=esriSpatialRelIntersects&outFields=OBJECTID&returnGeometry=true&outSR=4326&geometryPrecision=7&f=geojson';
 const response=await fetch(url,{signal,credentials:'omit',referrerPolicy:'no-referrer'});
 if(!response.ok)throw Error('Parcel map unavailable');
 const data=await response.json();
 if(data.type!=='FeatureCollection'||!Array.isArray(data.features)||data.exceededTransferLimit||data.properties?.exceededTransferLimit)
   throw Error('Incomplete parcel map');
 const polygons=[];
 for(const {geometry:g} of data.features){
   if(!g||!['Polygon','MultiPolygon'].includes(g.type))throw Error('Missing parcel geometry');
   for(const polygon of g.type==='Polygon'?[g.coordinates]:g.coordinates){
     if(!polygon.length||!polygon.every(r=>r.length>=4&&r.every(valid)))throw Error('Invalid parcel geometry');
     polygons.push(polygon.map(r=>r.map(local)))
   }
 }
 return polygons
}

export async function loadParcels(lon,lat,signal){
 if(!valid([lon,lat]))throw Error('Missing map position');
 if(signal?.aborted)throw signal.reason;
 // A fixed .008° square centred on a .004° grid covers at least 196 m
 // in each direction here. Never send the design, name or exact position.
 const x=Math.round(lon*250),y=Math.round(lat*250);
 const box=[x-1,y-1,x+1,y+1].map(v=>(v/250).toFixed(3)).join(',');
 if(cache.has(box))return cache.get(box);
 const task=new AbortController(),abort=()=>task.abort();
 signal?.addEventListener('abort',abort,{once:true});
 const timer=setTimeout(abort,12000);
 try{
   const [lots,roads]=await Promise.all([120,145].map(id=>layer(id,box,task.signal)));
   if(task.signal.aborted)throw task.signal.reason;
   const bounds=[local([(x-1)/250,(y+1)/250]),local([(x+1)/250,(y-1)/250])];
   const result={lots,roads,bounds};
   if(cache.size>=6)cache.delete(cache.keys().next().value);
   cache.set(box,result);return result
 }finally{
   clearTimeout(timer);signal?.removeEventListener('abort',abort);task.abort()
 }
}

function covered(data,p){
 if(!data||!valid(p))return false;
 if(!data.bounds)return true;
 const [[left,top],[right,bottom]]=data.bounds;
 return p[0]>=left&&p[0]<=right&&p[1]>=top&&p[1]<=bottom
}
const side=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
const between=(v,a,b)=>v>=Math.min(a,b)&&v<=Math.max(a,b);
// Even-odd inclusion handles holes regardless of ring winding.
function contains(polygon,[x,z]){
 let inside=false;
 for(const ring of polygon){
   let a=ring.at(-1);
   for(const b of ring){
     if(between(x,a[0],b[0])&&between(z,a[1],b[1])&&Math.abs(side(a,b,[x,z]))<1e-8)return true;
     if((a[1]>z)!==(b[1]>z)&&x<a[0]+(z-a[1])*(b[0]-a[0])/(b[1]-a[1]))inside=!inside;
     a=b
   }
 }
 return inside
}

export function classify(data,p){
 if(!covered(data,p))return 'unknown';
 if(data.roads.some(poly=>contains(poly,p)))return 'road';
 return data.lots.some(poly=>contains(poly,p))?'lot':'unknown'
}

function touches(a,b,c,d){
 for(let i=0;i<2;i++){
   if(Math.max(a[i],b[i])<Math.min(c[i],d[i])||Math.max(c[i],d[i])<Math.min(a[i],b[i]))return false
 }
 return side(a,b,c)*side(a,b,d)<=0&&side(c,d,a)*side(c,d,b)<=0
}
// A road can cut straight across two opposite sides, or a hole can lie
// wholly inside the rectangle. Testing just its four corners misses both.
function edgeInBox(poly,corners){
 for(const ring of poly){
   if(contains([corners],ring[0]))return true;
   let a=ring.at(-1);
   for(const b of ring){
     for(let i=0;i<4;i++)if(touches(a,b,corners[i],corners[(i+1)%4]))return true;
     a=b
   }
 }
 return false
}
export function assessment(data,corners){
 if(!Array.isArray(corners)||corners.length!==4||!corners.every(p=>covered(data,p))||
    Math.abs(side(...corners))<1e-8)return 'unknown';
 for(const poly of data.roads)if(contains(poly,corners[0])||edgeInBox(poly,corners))return 'road';
 let result='unknown';
 for(const poly of data.lots){
   if(edgeInBox(poly,corners))result='crossing';
   else if(contains(poly,corners[0]))return 'lot'
 }
 return result
}

// Report only lines that actually meet the measured area. Never interpolate
// floor levels, or read the absence of visible contours as level ground.
export function heightsIn(data,corners){
 const heights=new Set();
 for(const {height,line} of data){
   if(heights.has(height))continue;
   if(contains([corners],line[0])||line.some((b,i)=>i&&corners.some((p,j)=>touches(line[i-1],b,p,corners[(j+1)%4]))))heights.add(height)
 }
 return [...heights].sort((a,b)=>a-b)
}
