// Usage: node scripts/straddie-beaches.cjs input.json output.json
// Build a separate private revision of the eight-line V3 layout.
const fs=require('node:fs');
const {concept}=require('../public/tunnel-concept.js');
const {camps}=require('../public/beach-access.js');
function revise(value){
 const p=concept(value);
 const north=p.lines[1],east=p.lines[5];
 if(p.lines.length!==8||north.points.length!==18||east.points.length!==14||
    !north.loop||east.loop||north.points[3].name!=='Station 13'||east.points[6].name!=='Station 9')
   throw Error('Expected the original V3 beach alignments.');
 const stations=beach=>camps.filter(c=>c.beach===beach).map(({name,lon,lat})=>({name,lon,lat,depth:14}));
 const bend=a=>({...a,name:''});
 const n=north.points,e=east.points;
 // Keep the original junctions, entrances and inland routes.
 north.name='Flinders loop';
 north.points=[...n.slice(0,3),bend(n[3]),bend(n[4]),...stations('Flinders'),bend(n[6]),...n.slice(7)];
 east.name='Main Beach';
 east.points=[e[0],...e.slice(1,6).map(bend),...stations('Main'),...e.slice(8,13).map(bend),e[13]];
 p.title='Straddie Subway V4';p.active=5;
 const names=['Dunwich','Flinders loop','Mallon north','Mallon south','North link','Main Beach','Lookout inland','Lookout coast'];
 p.lines.forEach((l,i)=>{
   l.name=names[i];
   for(const a of l.points){
     if(!/^Station \d+$/.test(a.name))continue;
     const shared=[
       [153.40782,-27.4991,'Mallon Street Park & Ride'],[153.40698,-27.49170,'Yuli-Moopi'],
       [153.42921,-27.49309,'North junction'],[153.42681,-27.51949,'South junction'],
       [153.45305,-27.45138,'North link junction'],[153.54274,-27.43443,'Lookout junction'],
       [153.53013,-27.42703,'Lookout north junction']
     ].find(([x,y])=>Math.hypot(x-a.lon,y-a.lat)<.0002);
     if(shared)a.name=shared[2];
     else a.name='L'+(i+1)+' · '+a.name
   }
 });
 return concept(p)
}
if(require.main===module){
 const [src,dst]=process.argv.slice(2);
 const plan=revise(JSON.parse(fs.readFileSync(src,'utf8')));
 fs.writeFileSync(dst,JSON.stringify(plan,null,2)+'\n',{flag:'wx'});
}
module.exports={revise}
