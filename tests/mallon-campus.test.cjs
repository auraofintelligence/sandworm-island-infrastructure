const test=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {campusLayout,createCampus}=require('../public/mallon-campus.js');
const {lot,fits,origin}=require('../public/mallon-layout.js');
const {workshopSite}=require('../public/mallon-workshop.js');
const {gumpiLoop}=require('../public/straddie-start.js');
const {local}=require('../public/tunnel-plan.js');

const point=gumpiLoop().points.find(p=>p.name.startsWith('Mallon'));
const hub=local([point.lon,point.lat]).map((v,i)=>v-origin[i]);
const overlap=(a,b)=>Math.abs(a.x-b.x)<(a.width+b.width)/2-1e-6&&
 Math.abs(a.z-b.z)<(a.depth+b.depth)/2-1e-6;
function check(plan){
 const {bounds:[cx,cz,w,d],occupied,zones,trees,roads,solar,products}=plan;
 for(const [x,z] of lot){
   assert.ok(Math.abs(x-cx)<=w/2+1e-6&&Math.abs(z-cz)<=d/2+1e-6)
 }
 assert.deepEqual(zones.map(z=>z.id),['wash','bags','reef','parts','ballast','power']);
 assert.ok(trees.length>100&&solar.length>0&&roads.length>1);
 assert.ok(products.every(Number.isFinite));
 const fixed=[...occupied,...zones,...roads,...solar];
 for(const [index,a] of fixed.entries()){
   assert.ok(fits(a.x,a.z,a.width/2,a.depth/2));
   assert.ok(fixed.slice(index+1).every(b=>!overlap(a,b)),'Each pad and lane has its own footprint')
 }
 for(const [x,z,r] of trees){
   assert.ok(fits(x,z,r,r));
   assert.ok(fixed.every(a=>!overlap(a,{x,z,width:2*r,depth:2*r})))
 }
 const touches=(a,b)=>overlap(a,{...b,width:b.width+.01,depth:b.depth+.01});
 const reached=new Set(occupied);
 for(let pass=0;pass<roads.length;pass++)
   for(const a of roads)if([...reached].some(b=>touches(a,b)))reached.add(a);
 assert.equal(reached.size,occupied.length+roads.length);
 assert.ok(zones.every(a=>roads.some(b=>touches(a,b))))
}

test('Mallon production, access and planting fit the traced North area for all pilot bank counts',()=>{
 for(let banks=1;banks<=22;banks++)check(campusLayout(...hub,banks))
});
test('Moving the yard preserves access and keeps the product pads clear of either workshop position',()=>{
 for(const [x,z,n] of [[-70,-82,5],[-45,28,5],[-70,30,16],[30,0,4]]){
   const site=workshopSite(x,z,n);
   assert.ok(site);
   const plan=campusLayout(x,z,n,site);
   check(plan);
   assert.equal(plan.occupied[1].z,z+site.dz)
 }
});
test('Campus attaches once to the pilot assembly and renders within the mapped site',()=>{
 const assembly=new T.Group(),plan=createCampus(T,assembly,...hub,6,workshopSite(...hub,6));
 assert.deepEqual(assembly.children,[plan.root]);
 const matrix=new T.Matrix4(),bounds=new T.Box3(),v=new T.Vector3(),size=new T.Vector3();
 let count=0;
 for(const mesh of plan.root.children){
   if(!mesh.isInstancedMesh)continue;
   mesh.geometry.computeBoundingBox();
   for(let j=0;j<mesh.count;j++){
     mesh.getMatrixAt(j,matrix);
     bounds.copy(mesh.geometry.boundingBox).applyMatrix4(matrix);
     bounds.getCenter(v);bounds.getSize(size);
     assert.ok(matrix.elements.every(Number.isFinite));
     assert.ok(fits(v.x,v.z,size.x/2,size.z/2));
     assert.ok(!plan.occupied.some(o=>overlap({x:v.x,z:v.z,width:size.x-.001,depth:size.z-.001},o)));
     count++
   }
 }
 assert.ok(count>1000)
});
