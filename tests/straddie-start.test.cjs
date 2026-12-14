const {test}=require('node:test');
const assert=require('node:assert/strict');
const {straddieStart}=require('../public/straddie-start.js');
const {concept,encode,decode}=require('../public/tunnel-concept.js');
const {trace}=require('../public/tunnel-plan.js');
const {network}=require('../public/island-dispatch.js');
const {accessReport}=require('../public/beach-access.js');
const {waterReview}=require('../public/island-water.js');
const T=require('../public/three.min.js');

test('Straddie starts with independent editable copies and round-trips all 104 points',()=>{
 const map=straddieStart();
 assert.deepEqual(concept(map),map);
 assert.deepEqual(decode(encode(map)),map);
 const points=map.lines.flatMap(l=>l.points);
 assert.equal(points.length,104);
 assert.ok(!points.some(p=>/^Station \d+$/.test(p.name)));
 const copy=straddieStart();
 copy.lines[1].points.splice(3,1);
 copy.dig.yield=60;
 assert.deepEqual(straddieStart(),map);
 assert.equal(map.lines[1].points[3].name,'Flinders Beach Community');
 assert.equal(map.lines[1].points[15].name,'Aranarawai Creek');
 assert.deepEqual(map.lines.filter(l=>l.points.some(p=>p.name==='Point Lookout Hotel')).map(l=>l.name),
   ['Flinders loop','Lookout coast']);
 assert.equal(map.lines[6].points[0].name,'Adder Rock West · Beach Access');
 assert.equal(map.lines[1].points[10].name,'Adder Rock');
 const link=map.lines[8];
 assert.equal(link.name,'Adder Rock link');
 assert.deepEqual(link.points[0],map.lines[6].points[0]);
 assert.deepEqual(link.points.at(-1),map.lines[4].points[10]);
 assert.equal(link.points.filter(p=>p.name).length,2);
 assert.notEqual(link.points[0],map.lines[6].points[0]);
 const beach=map.lines[5].points;
 assert.equal(beach[24].name,'Clear Water Reservoir');
 assert.equal(beach[1].name,'');
 assert.equal(beach[9].name,'');
 assert.deepEqual(beach.filter(p=>p.name).slice(1,5).map(p=>p.name),
   ['The Keyholes','Paperbark Dunes','Eighteen Mile Swamp','Main Beach Causeway'])
});

test('The saved island alignment retains all camp stops, the lake detour and 74 connected markers',()=>{
 const routes=straddieStart().lines.map(l=>{
   const r=trace(T,l);
   return {...r,points:r.anchors.map((a,i)=>({...a,name:l.points[i].name}))}
 });
 const g=network(routes);
 assert.equal(g.markers,74);
 assert.equal(g.stops.length,60);
 assert.equal(g.unreachable.length,0);
 assert.equal(Math.round(routes.reduce((sum,r)=>sum+r.length,0)),130493);
 assert.equal(Math.round(waterReview(routes).shoreGap),51);
 assert.ok(accessReport(routes).every(c=>c.best.max<300))
});

test('Studio resumes the island workspace while preserving earlier separate drafts',()=>{
 const {islandKey,islandDraft,initialLine}=require('../public/island-draft.js');
 const data=new Map(),storage={getItem:k=>data.get(k)??null};
 const old={...straddieStart(),title:'Older map',lines:straddieStart().lines.slice(0,8),active:0};
 data.set('sandworm.tunnel.v2',JSON.stringify(old));
 assert.equal(islandDraft(storage),null);
 const edited=straddieStart();
 edited.lines[0].points[0].depth=26;
 data.set(islandKey,JSON.stringify(edited));
 assert.deepEqual(islandDraft(storage),edited);
 assert.equal(initialLine(edited,new URLSearchParams('service=pods')),0);
 assert.equal(initialLine(edited,new URLSearchParams('view=adder-link')),8);
 assert.deepEqual(JSON.parse(storage.getItem('sandworm.tunnel.v2')),old);
});
