const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {resolve,join}=require('node:path');
const {gunzipSync}=require('node:zlib');
const {createHash}=require('node:crypto');
const T=require('../public/three.min.js');
const {archiveMachines,models}=require('../scripts/archive-machines.mjs');

function tempGarden(t){
 const tmp=resolve(__dirname,'../tmp');
 fs.mkdirSync(tmp,{recursive:true});
 const dir=fs.mkdtempSync(join(tmp,'machine-archive-'));
 t.after(()=>{
   for(const file of fs.readdirSync(dir))fs.unlinkSync(join(dir,file));
   fs.rmdirSync(dir)
 });
 return dir
}
function open(dir,revision){
 const raw=gunzipSync(fs.readFileSync(join(dir,revision.file)));
 assert.equal(createHash('sha256').update(raw).digest('hex'),revision.hash);
 return new T.ObjectLoader().parse(JSON.parse(raw))
}
function meshes(root){
 root.updateMatrixWorld(true);
 const found=[];
 root.traverse(o=>{if(o.isMesh)found.push(o)});
 return found
}
function equalData(a,b){
 assert.equal(a?.length,b?.length);
 if(a)assert.ok(a.every((v,i)=>Number.isFinite(v)&&v===b[i]),'geometry or instance data differs')
}

test('Garden snapshots preserve every mesh, transformed primitive, material, data map and instance colour',t=>{
 const dir=tempGarden(t),begin=Date.now();
 const {changed,catalogue}=archiveMachines({dir});
 assert.deepEqual(changed,['launch','nested','tandem','gravity','bank','tower','shaft','sinker']);
 const index=join(dir,'catalogue.json');
 assert.deepEqual(JSON.parse(fs.readFileSync(index)),catalogue);
 for(const [i,item] of catalogue.entries()){
   const model=models[i],rev=item.revisions[0];
   assert.equal(item.id,model.id);
   assert.equal(item.title,model.title);
   assert.equal(item.revisions.length,1);
   assert.match(rev.file,new RegExp('^'+item.id+'-[a-f0-9]{20}[.]json[.]gz$'));
   const stat=fs.statSync(resolve(__dirname,'../public',model.source));
   if(model.firstSeen)assert.ok(Date.parse(item.created)>=begin);
   else if(stat.birthtimeMs>0)assert.equal(item.created,new Date(Math.min(stat.birthtimeMs,stat.mtimeMs)).toISOString());
   assert.ok(Date.parse(item.created)<=Date.parse(rev.edited));
   const archived=open(dir,rev),live=model.build();
   const a=meshes(archived),b=meshes(live);
   assert.ok(a.length>5);
   assert.equal(a.length,b.length);
   for(const [j,m] of a.entries()){
     const original=b[j];
     assert.equal(m.name,original.name);
     assert.ok(m.matrixWorld.elements.every((v,k)=>Math.abs(v-original.matrixWorld.elements[k])<1e-7));
     for(const name of Object.keys(original.geometry.attributes)){
       equalData(m.geometry.attributes[name].array,original.geometry.attributes[name].array)
     }
     assert.equal(m.material.color.getHex(),original.material.color.getHex());
     assert.equal(m.material.side,original.material.side);
     equalData(m.material.map?.image.data,original.material.map?.image.data);
     assert.equal(m.count,original.count);
     equalData(m.instanceMatrix?.array,original.instanceMatrix?.array);
     equalData(m.instanceColor?.array,original.instanceColor?.array)
   }
   if(item.id==='launch'){
     // The live tandem drive must never replace the original prototype.
     assert.equal(rev.file,'launch-c0e9a4ffd6d2c968a863.json.gz');
     assert.equal(archived.getObjectByName('Thrust rings'),undefined);
     for(const name of ['Assembly rails','Ramp cutaway','Bridge hoist','Cutter sling']){
       assert.equal(archived.getObjectByName(name),undefined)
     }
     assert.equal(archived.getObjectsByProperty('name','Assembly cradle').length,4);
     assert.ok(Math.abs(archived.getObjectByName('Cutter cassette').getWorldPosition(new T.Vector3()).x)<1e-8)
   }
   if(item.id==='nested'||item.id==='tandem'){
     assert.equal(archived.getObjectByName('Thrust rings')?.count??0,item.id==='tandem'?24:0)
   }
   if(item.id==='bank'){
     const blocks=Array.from({length:24},(_,k)=>{
       const block=archived.getObjectByName('Block '+String(k+1).padStart(2,'0'));
       assert.ok(block);
       // Shrink by a millimetre so resting faces may touch.
       return new T.Box3().setFromObject(block).expandByScalar(-.001)
     });
     for(const [j,block] of blocks.entries()){
       assert.ok(!block.isEmpty());
       for(const prior of blocks.slice(0,j))assert.ok(!block.intersectsBox(prior))
     }
   }
   if(item.id==='sinker'){
     const depth=require('../public/island-power.js').base.depth;
     assert.equal(archived.getObjectByName('Descending shield').position.y,26-.6*depth);
     assert.equal(archived.getObjectByName('Suspension lines').count,2);
     assert.equal(archived.getObjectByName('Shaft lining').children.filter(o=>o.visible).length,Math.ceil(.6*depth-2.13));
     assert.ok(archived.getObjectByName('Uncut core').children.some(o=>o.visible))
   }
   const bounds=new T.Box3().setFromObject(archived);
   assert.ok(Math.abs(bounds.min.y)<1e-6);
   assert.ok(bounds.max.x-bounds.min.x>10)
 }
 const before=fs.readFileSync(index);
 assert.deepEqual(archiveMachines({dir,check:true}).changed,[]);
 assert.deepEqual(fs.readFileSync(index),before)
});

test('Revisions are append-only, idempotent, deterministic and retain historical scenes on a revert',t=>{
 const dir=tempGarden(t),another=tempGarden(t);
 let angle=.21;
 const entries=[{id:'trial',title:'Archive fixture',source:'mallon-launch.js',build(){
   const g=new T.Group();
   g.add(new T.Mesh(new T.BoxGeometry(1,2,3).rotateY(angle),new T.MeshStandardMaterial()));
   return g
 }}];
 const run=(check=false)=>archiveMachines({dir,entries,check});
 assert.throws(()=>run(true),/Missing or stale/);
 assert.deepEqual(fs.readdirSync(dir),[]);
 const first=run().catalogue[0],rev=first.revisions[0];
 const path=join(dir,rev.file),bytes=fs.readFileSync(path);
 assert.deepEqual(run(),{catalogue:[first],changed:[]});
 archiveMachines({dir:another,entries});
 assert.deepEqual(fs.readFileSync(join(another,rev.file)),bytes);
 entries[0].title='Renamed fixture';
 assert.throws(()=>run(true),/Stale catalogue title/);
 const renamed=run().catalogue[0];
 assert.deepEqual(renamed,{...first,title:'Renamed fixture'});
 assert.deepEqual(run().changed,[]);
 assert.deepEqual(fs.readFileSync(path),bytes);
 angle=.63;
 assert.throws(()=>run(true),/Missing or stale/);
 const before=fs.readFileSync(join(dir,'catalogue.json'));
 assert.deepEqual(archiveMachines({dir,entries,status:true}).changed,['trial']);
 assert.deepEqual(fs.readFileSync(join(dir,'catalogue.json')),before);
 assert.equal(fs.readdirSync(dir).length,2);
 const next=run().catalogue[0];
 assert.equal(next.created,first.created);
 assert.deepEqual(next.revisions[0],rev);
 assert.notEqual(next.revisions[1].hash,rev.hash);
 assert.ok(next.revisions[1].edited>=rev.edited);
 assert.deepEqual(fs.readFileSync(path),bytes);
 angle=.21;
 const reverted=run().catalogue[0];
 assert.equal(reverted.revisions.length,3);
 assert.equal(reverted.revisions[2].file,rev.file);
 assert.equal(fs.readdirSync(dir).length,3);
 run(true);
 fs.writeFileSync(join(dir,next.revisions[1].file),bytes);
 assert.throws(()=>run(true),/checksum mismatch/);
 assert.throws(()=>run(),/checksum mismatch/)
});

test('Historical captures stay attached to their original builder and date',t=>{
 const dir=tempGarden(t),entries=[{id:'fixture',title:'Reference',source:'mallon-launch.js',build:()=>new T.Group()}];
 const {catalogue}=archiveMachines({dir,entries});
 const index=join(dir,'catalogue.json'),save=()=>fs.writeFileSync(index,JSON.stringify(catalogue));
 const check=()=>archiveMachines({dir,entries,check:true});
 assert.throws(()=>archiveMachines({dir,entries:[]}),/Untracked/);
 catalogue[0].status='retired';save();
 assert.throws(check,/Stale catalogue status/);
 catalogue[0].status='current';
 const [rev]=catalogue[0].revisions;
 catalogue[0].revisions.push({...rev,edited:'2001-01-01'});save();
 assert.throws(check,/Invalid revision dates/);
 catalogue[0].revisions.pop();save();
 fs.copyFileSync(join(dir,rev.file),join(dir,'orphan.json.gz'));
 assert.throws(check,/Unreferenced machine snapshot/);
 catalogue[0].revisions[0].file='orphan.json.gz';save();
 assert.throws(check,/Invalid snapshot reference/)
});
