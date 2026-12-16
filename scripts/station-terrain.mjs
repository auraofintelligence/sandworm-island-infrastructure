// node scripts/station-terrain.mjs
// Re-sample the proposed stations only. The browser uses the saved results offline.
import {writeFile} from 'node:fs/promises';
import {straddieStart} from '../public/straddie-start.js';

const service='https://services.ga.gov.au/gis/rest/services/DEM_LiDAR_5m_2025/MapServer';
const metadata={
  source:'Geoscience Australia · LiDAR 5 m DEM',
  url:'https://researchdata.edu.au/digital-elevation-model-grid-mapserver/3419460',
  service,
  attribution:'Derived from © Commonwealth of Australia (Geoscience Australia), CC BY 4.0',
  licence:'https://creativecommons.org/licenses/by/4.0/',
  resolution:'5 m grid',
  datum:'AHD assumed',
  datumNote:'The national grid uses GDA94 horizontally. ICSM LiDAR specifications use Australian Height Datum, but the map service does not declare its vertical datum.',
  specification:'https://icsm.gov.au/sites/default/files/2017-03/LiDAR_Specifications_and_Tender_Template.pdf#page=5',
  method:'Bare-earth DEM at each station, rounded to 0.1 m. Approximate terrain only. Null indicates no data.',
  key:'WGS84 longitude,latitude to six decimal places',
  sampled:new Date().toISOString().slice(0,10)
};

const stations=straddieStart().lines.flatMap(l=>l.points).filter(p=>p.name);
// The revised Mallon North share has one trial point per connecting line.
// Keep these coordinates here so regeneration does not depend on a local save.
const mallonNorth=[
  [153.40849490353986,-27.499479113981568],
  [153.40848520950343,-27.49946926154774],
  [153.4084845061699,-27.49947252779624]
];
const unique=new Map();
for(const [x,y] of [...stations.map(p=>[p.lon,p.lat]),...mallonNorth])
  unique.set(x.toFixed(6)+','+y.toFixed(6),[x,y]);

async function sample(batch){
  const coords=batch.map(([,xy])=>xy);
  const xs=coords.map(p=>p[0]),ys=coords.map(p=>p[1]);
  const extent=[Math.min(...xs)-.001,Math.min(...ys)-.001,Math.max(...xs)+.001,Math.max(...ys)+.001];
  const params=new URLSearchParams({
    f:'json', sr:4326, layers:'all:0', tolerance:0, returnGeometry:true,
    mapExtent:extent, imageDisplay:[Math.ceil((extent[2]-extent[0])*20000),Math.ceil((extent[3]-extent[1])*22000),96],
    geometryType:'esriGeometryMultipoint',geometry:JSON.stringify({points:coords,spatialReference:{wkid:4326}})
  });
  const response=await fetch(service+'/identify?'+params,{signal:AbortSignal.timeout(30000)});
  if(!response.ok)throw new Error('Terrain service HTTP '+response.status);
  const {error,results}=await response.json();
  if(error||results?.length!==batch.length)throw new Error(error?.message||'Incomplete terrain samples');
  return results.map(({geometry,attributes,layerId},i)=>{
    const [key,[x,y]]=batch[i];
    // The GDA94 transformation can displace returned coordinates by ~1.5 m.
    // Reject an out-of-order response instead of assigning heights to other stations.
    if(layerId!==0||geometry?.spatialReference?.wkid!==4326||
       !(Math.hypot((geometry.x-x)*99000,(geometry.y-y)*111000)<3))
      throw new Error('Unexpected sample location at '+key);
    const value=attributes?.['Stretch.Pixel Value'];
    if(value==='NoData')return [key,null];
    if(value==null||String(value).trim()===''||!Number.isFinite(+value)||Math.abs(+value)>500)
      throw new Error('Unexpected terrain value at '+key+': '+value);
    return [key,Math.round(+value*10)/10];
  });
}

const rows=[],locations=[...unique];
for(let i=0;i<locations.length;i+=20)rows.push(...await sample(locations.slice(i,i+20)));
const missing=rows.filter(([,h])=>h===null);
if(missing.length===rows.length)throw new Error('No terrain coverage, keeping previous samples');
const snapshot={...metadata,points:Object.fromEntries(rows)};
await writeFile(new URL('../public/station-terrain.json',import.meta.url),JSON.stringify(snapshot,null,2)+'\n');
console.log(rows.length-missing.length,'heights for',rows.length,'locations,',new Set(stations.map(p=>p.name)).size,'station names');
if(missing.length)console.log('No data for',missing.map(([key])=>key));
