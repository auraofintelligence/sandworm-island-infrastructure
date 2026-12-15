const test=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {example,examples,layout,uses,validModel}=require('../public/station-layout.js');
const {pavilion}=require('../public/station-pavilion.js');
const {newStation,asMarkdown,exportDesign,parseDesign}=require('../public/station-design.js');

function within(group,x0,x1,z0,z1){
  const b=new T.Box3().setFromObject(group,true);
  assert.ok([...b.min,...b.max].every(Number.isFinite));
  assert.ok(b.min.x>=x0-.001&&b.max.x<=x1+.001,'outside width');
  assert.ok(b.min.z>=z0-.001&&b.max.z<=z1+.001,'outside depth')
}
test('Each roof and hall stays on the occupied side of the plot at default and extreme widths',()=>{
  for(const kind of Object.keys(examples)){
    for(const v of [{},{width:16,depth:14,keep:3},{width:56,depth:38,keep:0},{width:56,depth:38,keep:43}]){
      const l=layout({...example(kind),...v});
      const p=pavilion(T,l,'One Mile');
      for(const g of [p.roof,p.hall])within(g,-l.width/2,l.width/2-l.keep,-l.depth/2,l.depth/2)
    }
  }
});
test('Art, furniture and open space stay independent of the route through the station',()=>{
  for(const kind of Object.keys(examples))for(const use of Object.keys(uses)){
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
