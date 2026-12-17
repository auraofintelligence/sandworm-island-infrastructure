import {centralSite,studyCentre} from './mallon-layout.js?v=lot2';
import {fitsRect} from './mallon-campus.js?v=7';
import {northHaul} from './mallon-haul.js?v=lot2';
import {streetLines,staffDrive,foot} from './mallon-streets.js';
import {parkingAccess,stationFootprint} from './mallon-future.js?v=lot2';

function corners({x,z,width,depth,angle}){
 const c=Math.cos(angle),s=Math.sin(angle);
 return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>
   [x+(a*width*c+b*depth*s)/2,z+(b*depth*c-a*width*s)/2])
}
function toEdge([x,z],ring){
 return Math.min(...ring.map(([a,b],i)=>{
   const [u,v]=ring[(i+1)%ring.length],dx=u-a,dz=v-b;
   const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));
   return Math.hypot(x-a-t*dx,z-b-t*dz)
 }))
}
// The nearest pair may include a corner of the inset northern boundary.
export function clearance(parcel,bed){
 const {lot}=parcel,ring=corners(bed);
 return {centre:toEdge(studyCentre(parcel),lot),bed:fitsRect(parcel,bed)?
   Math.min(...ring.map(p=>toEdge(p,lot)),...lot.map(p=>toEdge(p,ring))):0}
}

export function accessPlan(host,entry,axis,after){
 host.hidden=!entry?.central;
 if(host.hidden)return;
 const parking=stationFootprint(centralSite,axis);
 const [x,z]=studyCentre(centralSite);
 if(!parking||Math.hypot(parking.x-x,parking.z-z)>.05){host.hidden=true;return}
 const gap=clearance(centralSite,entry.bed),{roadPoint,roadLength}=northHaul(entry);
 const road=Array.from({length:151},(_,k)=>{
   const p=roadPoint(roadLength*k/150);return [p.x,p.z]
 });
 const path=(pts,colour,width)=>'<polyline points="'+pts.join(' ')+'" fill="none" stroke="'+colour+'" stroke-width="'+width+'"/>';
 const block=(pts,fill,stroke)=>'<polygon points="'+pts.join(' ')+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="1.8"/>';
 const gate='#93f7d7',gold='#ffcd70',blue='#96ccff';
 const c=Math.cos(parking.angle),s=Math.sin(parking.angle);
 const slab={...parking,x:x+c*parking.offset,z:z-s*parking.offset};
 const drives=parkingAccess(parking);
 const layout=after?
   block(corners(slab),'#2b5265',blue)+drives.map((p,i)=>path(p,i<4?gate:gold,i<4?6:3)).join(''):
   [entry.mill,entry.shop].map(p=>block(corners(p),'#2b5265',blue)).join('')+
   block(corners(entry.bed),'#8d6536',gold)+path(road,gate,5)+path(staffDrive,blue,5)+path(foot,gold,3);
 host.innerHTML=`<svg role="img" aria-label="Lot 2 and proposed access, north up" viewBox="-186 -173 378 353">
  ${block(centralSite.lot,'#154541','#83ada6')}
  ${streetLines.map(line=>path(line,'#517279',9)).join('')}${layout}
  ${path([[-107,107],[107,-107]].map(([a,b])=>[x+a,z+b]),'#fff7d8',2)}
  <circle cx="${x}" cy="${z}" r="6" fill="${gold}" stroke="#062630" stroke-width="2"/>
  <text x="-175" y="-149">Finnegan St</text><text x="57" y="-110">Mitchell Cres</text>
  <text x="-123" y="151">Mallon St</text><text x="147" y="150">↑ N</text>
  <text x="-29" y="25">${after?'Station':'Dive'}</text>
 </svg>
 <div><small>LOT 2 ON D90450 · MAPPED RESERVE · 45,560 m²</small>
 <h3>${after?'Station access':'Three street frontages'}</h3>
 <p>${after?'Mallon Street and Mitchell Crescent would serve the car park. A footpath from Finnegan Street would meet the central crossing. The layout marks '+parking.spaces+' bays before detailed access design.':
 'Trucks would enter and leave on Mallon Street. Staff would use Mitchell Crescent. A walking link could use the short Finnegan Street frontage.'}</p>
 <p>The dive and station share a ${axis.bearing.toFixed(0)}° axis. The nearest mapped edge is <b>${Math.round(gap.centre)} m</b> from the dive and <b>${Math.round(gap.bed)} m</b> from the launch bed.</p>
 <small>Concept only. House and root clearances need a site survey. Title, land use and street access remain unverified. <a href="gumpi-geography.md" target="_blank" rel="noopener">Map sources ↗</a></small></div>`
}
