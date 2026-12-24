import {local,limits} from './tunnel-plan.js';
import {cells,shore} from './island-water-data.js';

const edges=points=>points.slice(1).map((b,i)=>[points[i],b]);
const lakeEdges=edges(shore);
const size=250;
function inside([x,y]){
 let wet=false;
 for(const [[a,b],[c,d]] of lakeEdges)
   if((b>y)!==(d>y)&&x<a+(y-b)*(c-a)/(d-b))wet=!wet;
 return wet
}
function distance([x,y],[a,b],[c,d]){
 const u=c-a,v=d-b;
 const k=Math.max(0,Math.min(1,((x-a)*u+(y-b)*v)/(u*u+v*v||1)));
 return Math.hypot(x-a-k*u,y-b-k*v)
}
const side=([x,y],[u,v],[a,b])=>(u-x)*(b-y)-(a-x)*(v-y);
function overlaps(a,b,c,d){
 for(let i=0;i<2;i++)if(Math.max(a[i],b[i])<Math.min(c[i],d[i])||Math.max(c[i],d[i])<Math.min(a[i],b[i]))return false;
 return side(a,b,c)*side(a,b,d)<=0&&side(c,d,a)*side(c,d,b)<=0
}
function gap(a,b,c,d){
 return overlaps(a,b,c,d)?0:Math.min(distance(a,c,d),distance(b,c,d),distance(c,a,b),distance(d,a,b))
}
const squares=cells.map(([i,j,count])=>{
 const x=i*size,z=j*size;
 const corners=[[x,z],[x+size,z],[x+size,z+size],[x,z+size],[x,z]];
 return {i,j,count,corners,border:edges(corners)}
});
const grid=new Map(squares.map(s=>[[s.i,s.j].join(','),s]));
// All checks use the displayed centreline in plan. No separation in depth is inferred.
export function waterReview(routes,assets){
 assets??={pipes:[],pumps:[]};
 const touched=new Set(),segments=[];
 let shoreGap=Infinity;
 for(const route of routes){
   const path=route.path.map(p=>[p.x,p.z]);
   if(path.length>1&&inside(path[0]))shoreGap=0;
   for(const [a,b] of edges(path)){
     segments.push([a,b]);
     for(const [c,d] of lakeEdges){
       if(Math.abs(a[0]-c[0])>shoreGap+Math.abs(a[0]-b[0])+Math.abs(c[0]-d[0]))continue;
       shoreGap=Math.min(shoreGap,gap(a,b,c,d))
     }
     const ix=Math.floor(a[0]/size),iz=Math.floor(a[1]/size);
     const jx=Math.floor(b[0]/size),jz=Math.floor(b[1]/size);
     for(let i=Math.min(ix,jx);i<=Math.max(ix,jx);i++)for(let j=Math.min(iz,jz);j<=Math.max(iz,jz);j++){
       const cell=grid.get(i+','+j);
       if(cell&&!touched.has(cell)&&(i===ix&&j===iz||cell.border.some(([c,d])=>overlaps(a,b,c,d))))touched.add(cell)
     }
   }
 }
 let pumpGap=Infinity;
 for(const p of assets.pumps)for(const [a,b] of segments)pumpGap=Math.min(pumpGap,distance(p,a,b));
 const pipeHits=assets.pipes.filter(pipe=>edges(pipe).some(([c,d])=>segments.some(([a,b])=>overlaps(a,b,c,d)))).length;
 return {shoreGap,touched,pipeHits,pumpGap}
}

export function readAssets(geo){
 const pipes=[],pumps=[];
 function check(ok){if(!ok)throw Error('Invalid local water layer')}
 function point(p){
   check(Array.isArray(p)&&Number.isFinite(p[0])&&Number.isFinite(p[1]));
   const [x,z]=local(p);
   check(x>=limits[0][0]&&x<=limits[1][0]&&z>=limits[0][1]&&z<=limits[1][1]);
   return [x,z]
 }
 check(geo?.type==='FeatureCollection'&&Array.isArray(geo.features)&&geo.features.length>0);
 let total=0;
 for(const f of geo.features){
   const g=f?.geometry;
   check(f?.type==='Feature'&&Array.isArray(g?.coordinates));
   if(g.type==='Point'){pumps.push(point(g.coordinates));total++}
   else{
     check(g.type==='LineString'&&g.coordinates.length>=2);
     total+=g.coordinates.length;pipes.push(g.coordinates.map(point))
   }
   check(total<=2000)
 }
 return {pipes,pumps}
}

export function attachWater({routes,refresh,show,focus,fit}){
 const $=id=>document.getElementById(id),box=$('waterLesson');
 let assets,report;
 const metres=m=>m<1?'<1 m':Math.round(m).toLocaleString('en-AU')+' m';
 function rebuild(){
   if(!box.open)return;
   report=waterReview(routes(),assets);
   const {shoreGap:g,touched,pipeHits,pumpGap}=report;
   $('shoreNote').textContent=!Number.isFinite(g)?'Draw a route to check the shoreline.':
     g===0?'Route touches or enters Bummiera. Review the alignment.':'Nearest route to the mapped shore · '+metres(g);
   $('waterNote').textContent='Blue squares show bore records. The route touches '+touched.size+' of these squares, highlighted in gold.';
   $('assetsNote').textContent=assets?
     'Pipelines crossing in plan · '+pipeHits+' of '+assets.pipes.length+'. Pumps · '+assets.pumps.length+'.'+
     (Number.isFinite(pumpGap)?' Nearest pump · '+metres(pumpGap)+'.':''):
     'Pipes and pumps are unverified. No asset plans loaded.';
   $('clearWater').hidden=!assets;
   refresh()
 }
 function open(){
   box.open=true;rebuild();show();box.scrollIntoView({block:'start'})
 }
 $('showWater').onclick=open;
 box.ontoggle=()=>{if(box.open)rebuild();else refresh()};
 $('seeLake').onclick=()=>focus(...local([153.435,-27.494]),2600,2200);
 $('waterIsland').onclick=fit;
 $('clearWater').onclick=()=>{assets=null;$('waterError').textContent='';rebuild()};
 $('assetFile').onchange=async e=>{
   const file=e.target.files[0];if(!file)return;e.target.value='';
   try{
     if(file.size>512*1024)throw Error();
     assets=readAssets(JSON.parse(await file.text()));
     $('waterError').textContent='';rebuild()
   }catch{$('waterError').textContent='Could not load this layer. Check the format, island bounds and file limits.'}
 };
 function draw(ctx,cam,line,dot){
   if(!box.open||!report)return;
   const project=([x,z])=>cam.screen(x,z);
   ctx.save();
   for(const s of squares){
     const hit=report.touched.has(s);
     line(ctx,s.corners.map(project),hit?'#ffd174':'#6adfffaa',hit?1.7:1);
     ctx.fillStyle=hit?'#ffb84455':'#3aaee833';ctx.fill()
   }
   line(ctx,shore.map(project),'#a4f4ff',2,[5,3]);
   ctx.fillStyle='#00b9e844';ctx.fill();
   if(assets){
     for(const pipe of assets.pipes)line(ctx,pipe.map(project),'#ff99eb',4,[9,4]);
     for(const pump of assets.pumps)dot(ctx,...project(pump),6,'#ff99eb','#071725')
   }
   ctx.restore()
 }
 // For the map key.
 const key=()=>box.open&&report?[{kind:'area',colour:'#3aaee8',text:'Bores on record'},{kind:'dash',colour:'#a4f4ff',text:'Bummiera, Brown Lake'},...(assets?[{kind:'dash',colour:'#ff99eb',text:'Your water plan'}]:[])]:[];
 return {draw,rebuild,open,key}
}
