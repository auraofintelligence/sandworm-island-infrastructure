const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const T=require('../public/three.min.js'),{trace}=require('../public/tunnel-plan.js');
const draft=require('../public/straddie-start.js').straddieStart();
const bay=require('../public/smbi-passenger.js');
const roads=bay.roadIndex([...require('../public/smbi-roads.json'),...require('../public/coochi-roads.json')]);
const island=draft.lines.reduce((n,l)=>n+trace(T,l).length,0);
const total=require('../public/tunnel-concept.js').takeoff(island,draft.dig).gross;
const start=bay.initial(roads);
test('The reuse example counts each starting passenger line once and both optional services',()=>{
 const network=bay.model(T,start,roads);
 assert.equal(draft.lines.length,9);
 assert.deepEqual(network.active.map(l=>l.id),['main','russell','spur']);
 assert.equal(Math.round(island),130493);
 assert.equal(Math.round(network.length),22594);
 assert.equal(Math.round(total+network.cut),3005859);
 for(const off of ['localOn','include'])assert.ok(island+bay.model(T,{...start,[off]:false},roads).length<150000)
});
test('The example applies savings to material actually used, before rounding',()=>{
 const network=bay.model(T,start,roads);
 const m=island+network.length,tonnes=(total+network.cut)*draft.dig.density;
 const price=100*m/(tonnes*.8);
 const page=fs.readFileSync(require.resolve('../public/spoil.html'),'utf8');
 assert.equal(draft.dig.yield,90);
 assert.equal(start.yield,90);
 assert.ok(page.includes((m/1000).toFixed(2)+' km'));
 assert.ok(page.includes('A$'+(100*m/1e6).toFixed(1)+' million'));
 assert.ok(page.includes('A$'+price.toFixed(2)+' per tonne used'));
 assert.ok(page.includes('80 t used')&&page.includes('10 t in stock')&&page.includes('10 t left over'))
});
