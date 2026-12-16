const test=require('node:test');
const assert=require('node:assert/strict');
const {references}=require('../public/cutterhead-references.js');
const {patterns,version,cleanReference,mergeLibrary}=require('../public/cutterhead-library.js');

test('The catalogue links each face to a project and covers every illustrative study',()=>{
 assert.equal(references[0].id,'prufrock-5');
 assert.equal(references[0].pattern,'cross');
 assert.equal(new Set(references.map(r=>r.id)).size,references.length);
 assert.deepEqual(new Set(references.map(r=>r.pattern)),new Set(Object.keys(patterns)));
 for(const r of references){
   assert.ok(r.site&&r.source&&r.question);
   assert.equal(cleanReference(r).name,r.name);
   assert.match(r.url,/^https:\/\//)
 }
});
test('Personal notes round trip independently of bundled project entries',()=>{
 const item={name:' My head ',pattern:'slots',observation:' Green rim ',url:'https://example.com',source:'Fake'};
 const first=mergeLibrary([],{version,additions:[item,item]});
 assert.deepEqual(first,[{name:'My head',pattern:'slots',observation:'Green rim',url:'https://example.com/',source:'example.com',site:'Personal reference'}]);
 const file=JSON.parse(JSON.stringify({references,version,additions:first}));
 assert.deepEqual(mergeLibrary([],file),first);
 assert.deepEqual(mergeLibrary(first,file),first);
 assert.equal(mergeLibrary(first,{version,additions:[{...item,observation:'Second view'}]}).length,2)
});
test('Malformed links, records and versions never partially modify a library',()=>{
 const saved=[cleanReference(references[0])];
 for(const patch of [{url:'javascript:alert(1)'},{url:'data:text/html,bad'},{url:'https://u:p@example.com/'},{pattern:'__proto__'},{observation:' '},{name:'a'.repeat(86)}]){
   assert.throws(()=>mergeLibrary(saved,{version,additions:[references[1],{...references[2],...patch}]}))
 }
 for(const invalid of [null,{version:'wrong',additions:[]},{version,additions:{}}])assert.throws(()=>mergeLibrary(saved,invalid));
 assert.deepEqual(saved,[cleanReference(references[0])])
});
test('Local image references round trip without a source URL, rejecting active image formats',()=>{
 const raw={name:'White face',observation:'Paired dark tools',pattern:'clusters',url:'',photo:'data:image/jpeg;base64,/9j/2Q=='};
 const file=JSON.parse(JSON.stringify({version,additions:[raw]}));
 assert.equal(mergeLibrary([],file)[0].photo,raw.photo);
 for(const photo of ['https://example.com/',undefined,'data:image/svg+xml;base64,/9j/2Q==',''])assert.throws(()=>cleanReference({...raw,photo}));
});
test('The Prufrock trailer carries the crossed head upright above its deck',()=>{
 const T=require('../public/three.min.js'),{buildHead}=require('../public/cutterhead-model.js'),{transport}=require('../public/cutterhead-transport.js');
 const head=buildHead(T,'cross'),truck=transport(T,head);
 assert.ok(truck.getObjectById(head.id));
 const body=new T.Box3().setFromObject(truck),face=new T.Box3().setFromObject(head);
 assert.ok(face.min.y>.3&&face.max.y>2&&face.min.z>0);
 assert.ok(body.min.z< -5&&body.max.z>5&&body.min.y>-.02);
});
test('The cradle view carries the shield forward as the frame levels',()=>{
 const T=require('../public/three.min.js'),{buildHead}=require('../public/cutterhead-model.js'),{retrieval}=require('../public/cutterhead-retrieval.js');
 let z=-Infinity,angle=Infinity;
 for(const stage of [0,1,2]){
   const head=buildHead(T,'rollerCross'),group=retrieval(T,head,stage>0,stage===2);
   group.updateMatrixWorld(true);
   const p=head.getWorldPosition(new T.Vector3()),slope=head.getWorldDirection(new T.Vector3()).y;
   // The axis-aligned bounds of tilted batches overestimate the depth.
   let ground=Infinity;
   const v=new T.Vector3(),m=new T.Matrix4();
   group.traverse(o=>{
     if(!o.isMesh)return;
     const a=o.geometry.attributes.position;
     for(let i=0;i<(o.isInstancedMesh?o.count:1);i++){
       if(o.isInstancedMesh){o.getMatrixAt(i,m);m.premultiply(o.matrixWorld)}
       else m.copy(o.matrixWorld);
       for(let j=0;j<a.count;j++)ground=Math.min(ground,v.fromBufferAttribute(a,j).applyMatrix4(m).y)
     }
   });
   assert.ok(Math.abs(ground)<.01&&p.z>z&&slope<angle);
   z=p.z;angle=slope
 }
 assert.ok(angle<.025)
});
test('The Crossrail cutaway keeps the gantries behind the face',()=>{
 const T=require('../public/three.min.js'),{buildHead}=require('../public/cutterhead-model.js'),{train}=require('../public/cutterhead-train.js');
 const head=buildHead(T,'radial'),group=train(T,head);
 const bounds=new T.Box3().setFromObject(group),p=head.getWorldPosition(new T.Vector3());
 assert.ok(group.getObjectById(head.id));
 assert.ok(p.z-bounds.min.z>8&&bounds.max.z-p.z<1)
});
