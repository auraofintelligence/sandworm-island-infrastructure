const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const T=require('../public/three.min.js');
const {hallSection}=require('../public/gumpi-hall.js');

test('Gumpi hall and industry use local interactive sections throughout',()=>{
 for(const [page,ids] of [['terminal',['gifts','cafe','catch','repair']],['industry',['parts','repair']]]){
   const html=fs.readFileSync(path.join(__dirname,'../public/gumpi-'+page+'.html'),'utf8');
   assert.deepEqual([...html.matchAll(/data-hall-model="([^"]+)"/g)].map(m=>m[1]),ids);
   assert.match(html,/src="three.min.js".*src="gumpi-hall.js"/);
   assert.doesNotMatch(html,/shop-\w+\.svg|the frame stays|baker sketching/i)
 }
});

test('Each shop has a different footprint, a walkable level and removable wall blocks',t=>{
 const old=global.document;
 t.after(()=>{if(old)global.document=old;else delete global.document});
 // The geometry is real Three.js. Canvas is only used for sign and shadow textures.
 global.document={createElement:()=>({getContext:()=>({
   createRadialGradient:()=>({addColorStop(){}}),fillRect(){},fillText(){}
 })})};
 const widths=new Set();
 for(const type of ['gifts','cafe','catch']){
   const {building,street,passage,joint,pieces,openWall}=hallSection(T,type);
   const box=group=>new T.Box3().setFromObject(group);
   assert.ok([...box(building).min,...box(building).max].every(Number.isFinite));
   const above=box(street),below=box(passage);
   widths.add(above.max.x-above.min.x);
   assert.ok(above.min.y>-.5&&above.max.y>3);
   assert.ok(below.min.y<-3&&below.max.y>2,'services run from below into the wall');
   assert.ok(passage.getObjectByProperty('isInstancedMesh',true),'technician for scale');
   assert.equal(pieces.length,2);
   assert.ok(pieces.every(m=>m.parent===joint&&m.position.z>0));
   openWall(false);
   assert.ok(pieces.every(m=>m.position.z<0&&m.position.x===0));
   openWall(true);
   assert.ok(pieces.every(m=>m.position.z>0))
 }
 assert.equal(widths.size,3)
});
