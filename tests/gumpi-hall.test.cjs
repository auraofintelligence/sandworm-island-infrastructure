const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const T=require('../public/three.min.js');
const {hallSection}=require('../public/gumpi-hall.js');

test('The gallery uses distinct generated images with direct links and no legacy shop viewer',()=>{
 const read=name=>fs.readFileSync(path.join(__dirname,'../public/',name),'utf8');
 const hall=read('gumpi-terminal.html');
 for (const page of [hall,read('gumpi-industry.html')]) {
   assert.doesNotMatch(page,/data-hall-model|gumpi-hall\.js|three\.min\.js|shop-\w+\.svg|gumpi-passage|walkable service level|service passage|below the hall|under the caf|below Junner/i);
 }
 const images=new Set();
 for(const [id,name] of Object.entries({arrival:'hall',gifts:'makers',cafe:'cafe',catch:'catch'})){
   const panel=hall.split('id="'+id+'"')[1].split('</figure>')[0];
   const file='images/gumpi-'+name+'.webp';
   assert.ok(panel.includes('src="'+file+'"')&&panel.includes('AI concept'),id);
   const bytes=fs.readFileSync(path.join(__dirname,'../public/',file));
   assert.equal(bytes.toString('ascii',8,12),'WEBP');
   images.add(require('node:crypto').createHash('sha256').update(bytes).digest('hex'));
 }
 assert.equal(images.size,4);
 assert.doesNotMatch(read('sensorium.html'),/leak below the hall/);
 assert.doesNotMatch(read('gumpi-access.html'),/smaller service tunnels/);
 assert.doesNotMatch(read('station-rail.js'),/Ducts in the crown|1\.514,-\.568/);
});

test('Reading pages have one menu, direct access to station concepts and a way back',()=>{
 const dir=path.join(__dirname,'../public');
 const pages=fs.readdirSync(dir).filter(name=>name.endsWith('.html')).map(name=>fs.readFileSync(path.join(dir,name),'utf8')).filter(html=>/href="site\.css(?:\?[^"]*)?"/.test(html)&&html.includes('id="main"'));
 assert.ok(pages.length>=21);
 for(const page of pages){
   assert.equal(page.match(/id="site-menu"/g)?.length,1);
   assert.match(page,/aria-label="Search pages and tools"/);
   assert.match(page,/service=station3d">Station designs/);
   assert.match(page,/href="command-centre.html"/);
   assert.doesNotMatch(page,/class="topbar"|<summary>Explore<\/summary>/);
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
