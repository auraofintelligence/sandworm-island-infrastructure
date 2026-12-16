import {showNetwork,network} from './brisbane-network.js';
import {mountBenchmark} from './brisbane-benchmark.js';
import {showScale} from './brisbane-scale.js';
const $=id=>document.getElementById(id);
const signal=new AbortController().signal;
const costLinks=group=>network(group).edges.filter(e=>e.layer!==3).reduce((d,e)=>d+e.length,0);
const setDistance=mountBenchmark($('benchmark'),+costLinks(0).toFixed(2));
showNetwork($('cityStudy'),signal,(group,{edges})=>{
 const cuts=[...new Set(edges.map(e=>e.cut))].sort((a,b)=>b-a);
 let total=0;
 $('networkRows').innerHTML=cuts.map(cut=>{
   const items=edges.filter(e=>e.cut===cut),km=items.reduce((a,e)=>a+e.length,0);
   const volume=Math.PI/4*cut**2*km*1000;
   total+=volume;
   return `<tr><td>${cut} m</td><td>${items.length}</td><td>${km.toFixed(1)} km</td><td>${Math.round(volume).toLocaleString('en-AU')} m³</td></tr>`
 }).join('');
 $('networkBasis').textContent='About '+(Math.round(total/1000)*1000).toLocaleString('en-AU')+' m³ in place. One bore per link. These are straight distances between suburb points, before any route design.';
 const a=$('carry-distance'),km=+costLinks(group).toFixed(2);
 a.hidden=!km;
 a.textContent='Compare '+km+' km of passenger links ↓';
 a.onclick=()=>setDistance(km)
});
try{showScale($('fleetScale'),signal)}catch{
 $('fleetScale').textContent='The scale model requires WebGL. The main cuts are 4 and 4.5 m, branches span 1.8 to 3.3 m and service cuts span 1 to 1.5 m.'
}
