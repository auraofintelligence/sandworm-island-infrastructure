const test=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {example,entrance,indoor,layout,uses,validModel}=require('../public/station-layout.js');
const {pavilion}=require('../public/station-pavilion.js');
const {newStation,asMarkdown,exportDesign,parseDesign}=require('../public/station-design.js');

function within(group,x0,x1,z0,z1){
  const b=new T.Box3().setFromObject(group,true);
  assert.ok([...b.min,...b.max].every(Number.isFinite));
  assert.ok(b.min.x>=x0-.001&&b.max.x<=x1+.001,'outside width');
  assert.ok(b.min.z>=z0-.001&&b.max.z<=z1+.001,'outside depth')
}
test('Entrance follows the sketch without rounding up or assuming all of a larger area',()=>{
  const d=newStation('Straddie','Amity Village · Library');
  d.model3d=entrance(11.96,29.3);
  assert.deepEqual(d.model3d,{kind:'entry',width:11,depth:12,keep:0,room:0,length:24,above:'open',below:'open'});
  assert.deepEqual(example('entry'),entrance(48,30));
  assert.deepEqual(parseDesign(JSON.stringify(exportDesign(d,''))),d);
  assert.match(asMarkdown(d),/11 × 12 m \(132 m²\)/);
  for(const a of [NaN,Infinity,'10',9.99,null]){
    assert.throws(()=>entrance(a,12));assert.throws(()=>entrance(14,a))
  }
  for(const edit of [{width:14.1},{width:9},{depth:13},{depth:9},{keep:1},{room:2},{length:26},{below:'art'},{above:'both'},{aboveArt:'tide'}])
    assert.equal(validModel({...d.model3d,...edit}),false)
});
test('Indoor connections show an interior floor cut without asserting a building or a basement',()=>{
  const d=newStation('Straddie','Point Lookout Hotel');
  d.model3d=indoor();
  assert.deepEqual(example('indoor'),d.model3d);
  assert.deepEqual(parseDesign(JSON.stringify(exportDesign(d,''))),d);
  assert.match(asMarkdown(d),/The internal layout, usable floor space and connection are unverified/);
  const p=pavilion(T,layout(d.model3d),d.station);
  within(p.floor,-5,5,-5,5);
  assert.ok(new T.Box3().setFromObject(p.hall).max.y<.05);
  for(const g of [p.roof,p.above,p.below,p.bay,p.marks,p.lowMarks])assert.equal(g.children.length,0);
  for(const edit of [{width:11},{depth:9},{above:'art'},{room:3}])
    assert.equal(validModel({...d.model3d,...edit}),false)
});
test('Hillside access stays separate from map data and leaves both approaches open',()=>{
  const d=newStation('SMBI','Russell');
  d.model3d=example('bank');
  const copy=parseDesign(JSON.stringify(exportDesign(d,'')));
  assert.deepEqual(copy,d);
  assert.ok(!copy.mapSketch);
  assert.match(asMarkdown(copy),/The slope is illustrative/);
  for(const edit of [{width:13},{depth:11},{above:'art'},{keep:2},{length:40}])
    assert.equal(validModel({...d.model3d,...edit}),false);
  const p=pavilion(T,layout(copy.model3d),copy.station);
  for(const g of [p.floor,p.hall,p.roof])within(g,-7,7,-6,6);
  for(const x of [-2.73,1.85]){
    const path=new T.Box3(new T.Vector3(x-.7,.05,2.1),new T.Vector3(x+.7,2.4,6));
    for(const g of [p.hall,p.roof])g.traverse(o=>{
      if(o.isMesh)assert.equal(path.intersectsBox(new T.Box3().setFromObject(o,true)),false)
    })
  }
});
test('Every compact entrance keeps its roof, walls and paving inside the sketch and leaves both approaches clear',()=>{
  for(let w=10;w<=14;w++)for(let d=10;d<=12;d++){
    const p=pavilion(T,layout(entrance(w,d)),'Amity Village · Library');
    for(const g of [p.roof,p.hall,p.floor])within(g,-w/2,w/2,-d/2,d/2);
    for(const g of [p.above,p.below,p.bay,p.marks,p.lowMarks])assert.equal(g.children.length,0);
    for(const x of [-2.73,1.85]){
      const path=new T.Box3(new T.Vector3(x-.7,.05,2.1),new T.Vector3(x+.7,2.4,d/2));
      for(const g of [p.hall,p.roof])g.traverse(o=>{
        if(o.isMesh)assert.equal(path.intersectsBox(new T.Box3().setFromObject(o,true)),false)
      })
    }
  }
});
test('Legacy roofs and halls stay on the occupied side of the plot at default and extreme widths',()=>{
  for(const kind of ['dune','tide','grove']){
    for(const v of [{},{width:16,depth:14,keep:3},{width:56,depth:38,keep:0},{width:56,depth:38,keep:43}]){
      const l=layout({...example(kind),...v});
      const p=pavilion(T,l,'One Mile');
      for(const g of [p.roof,p.hall])within(g,-l.width/2,l.width/2-l.keep,-l.depth/2,l.depth/2)
    }
  }
});
test('Art, furniture and open space stay independent of the route through the station',()=>{
  for(const kind of ['dune','tide','grove'])for(const use of Object.keys(uses)){
    const l=layout({...example(kind),width:16,depth:14,keep:3,length:24,room:3,above:use,below:use});
    const p=pavilion(T,l,'Russell');
    if(use==='open'){
      assert.equal(p.above.children.length+p.below.children.length,0);continue
    }
    within(p.above,l.width/2-l.keep,l.width/2,-l.depth/2,l.depth/2);
    within(p.below,l.centre+4.3,l.centre+4.3+l.roomWidth,2.25-l.room,2.25)
  }
});
test('A customised sculpture on either level survives a whole-station file',()=>{
  const d=newStation('SMBI','Russell');
  d.model3d={...example('dune'),aboveArt:'grove',belowArt:'tide',below:'work'};
  const restored=parseDesign(JSON.stringify(exportDesign(d,'')));
  assert.deepEqual(restored,d);
  assert.match(asMarkdown(restored),/Art \+ seats \(Spiral garden\).*Art \+ table \(Tidal rings\)/);
  assert.equal(validModel({...d.model3d,aboveArt:'__proto__'}),false);
});
