// node scripts/archive-machines.mjs [--check | --status | --watch] [--out folder]
// Only append a revision when a machine actually changes in its display pose.
// SHA-256 covers the uncompressed, canonical Three.js scene, so a zlib update
// cannot change the identity of a model or invalidate an earlier snapshot.
import {createHash} from 'node:crypto';
import {existsSync,mkdirSync,readFileSync,readdirSync,renameSync,statSync,watch,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {createRequire} from 'node:module';
import {gzipSync,gunzipSync} from 'node:zlib';
import {execFileSync} from 'node:child_process';
import {parseArgs} from 'node:util';

const require=createRequire(import.meta.url);
const T=require('../public/three.min.js');
const source=resolve(import.meta.dirname,'../public');
const garden=join(source,'machine-garden');
const digest=data=>createHash('sha256').update(data).digest('hex');
const filename=(id,hash)=>id+'-'+hash.slice(0,20)+'.json.gz';
// Keep an explicit record when a builder is withdrawn. The original incline
// has only a frozen scene. The retired hoist still has a runnable demo.
const retired=new Set(['incline','gravity']);
const studyDepth=require('../public/island-power.js').base.depth;

// The live launch now uses the tandem machine. Keep the original launch
// prototype pinned to its first capture, including when rebuilding elsewhere.
const prototypeHash='c0e9a4ffd6d2c968a863a47a5bf9e125256592addba98868a41b8afa11859fb0';
const prototypeFile=filename('launch',prototypeHash);
function launch(){
 const raw=verify(garden,{file:prototypeFile,hash:prototypeHash});
 return new T.ObjectLoader().parse(JSON.parse(raw))
}

// Existing designs use the primary model file's birth and edit times on first
// capture. Tandem shares its file with the earlier telescopic experiment, so
// its creation is the first independent capture. Never redate an old entry.
export const models=[
 {id:'launch',title:'Launch prototype',source:'machine-garden/'+prototypeFile,build:launch},
 {id:'nested',title:'Telescopic',source:'section-thrust.js',
  build:()=>require('../public/garden-machine.js').parkedTBM(T,'nested')},
 {id:'tandem',title:'Tandem rings',source:'section-thrust.js',firstSeen:true,
  build:()=>require('../public/garden-machine.js').parkedTBM(T,'tandem')},
 {id:'gravity',title:'Single-block hoist',source:'gravity-rig.js',build:()=>{
   const rig=require('../public/gravity-rig.js').gravityRig(T);
   rig.update({fraction:.60,velocity:0,mode:'hold',mass:20,height:20});
   return rig.group
 }},
 {id:'bank',title:'Multi-block battery',source:'gravity-bank.js',build:()=>{
   const bank=require('../public/gravity-bank.js').gravityBank(T);
   // Freeze an actual transfer partway through charging, with blocks
   // on both beds, four lifting and one crossing to the upper berth.
   const cycle=require('../public/gravity-dispatch.js').bankCycle();
   const duration=cycle.command('charge').duration;
   bank.update(cycle.advance(.55*duration));
   // The simulation uses the top of the 500 mm foundation as its datum.
   // Rest the underside on the yard without hiding the bottom of the slab.
   const stand=new T.Group();stand.name='Multi-block battery';
   bank.group.position.y=.5;
   stand.add(bank.group);
   return stand
 }},
 ...[
   ['tower','Radial tower','gravityTower'],
   ['shaft','Vertical shafts','gravityShaft']
 ].map(([id,title,make])=>({
   id,title,source:'gravity-'+id+'.js',build:()=>{
     const rig=require('../public/gravity-'+id+'.js')[make](T)
     const trial=require('../public/gravity-dispatch.js').bankCycle({},id)
     const duration=trial.command('charge').duration
     rig.update(trial.advance(duration*.55))
     // Give the cutaways a physical base and fit them on the exhibition pad.
     const stand=new T.Group()
     stand.name=title+' display'
     const bounds=new T.Box3().setFromObject(rig.group,true)
     const centre=bounds.getCenter(new T.Vector3())
     const scale=Math.min(1,29/(bounds.max.x-bounds.min.x),20/(bounds.max.z-bounds.min.z))
     rig.group.scale.setScalar(scale)
     rig.group.position.set(-centre.x*scale,-bounds.min.y*scale,-centre.z*scale)
     stand.add(rig.group)
     return stand
   }
 })),
 {id:'sinker',title:'SMBI shaft sinker',source:'gravity-sinker.js',
  note:studyDepth+' m shaft · adjustable depth study',build:()=>{
   const rig=require('../public/gravity-sinker.js').gravitySinker(T)
   // Capture the current study default at the same percentage as the 20 m trial.
   rig.setDepth(studyDepth)
   rig.update({fraction:.6,mode:'hold'})
   const stand=new T.Group()
   stand.name='Shaft sinker display'
   const bounds=new T.Box3().setFromObject(rig.group,true)
   const centre=bounds.getCenter(new T.Vector3())
   const scale=Math.min(1,29/(bounds.max.y-bounds.min.y))
   rig.group.scale.setScalar(scale)
   rig.group.position.set(-centre.x*scale,-bounds.min.y*scale,-centre.z*scale)
   stand.add(rig.group)
   return stand
 }}
];

function snapshot({id,build}){
 const root=build(),buffers=new Map();
 root.updateMatrixWorld(true);
 root.traverse(o=>{
   const g=o.geometry;
   if(!g)return;
   // Primitive toJSON stores constructor parameters only, losing subsequent
   // rotations and offsets. Freeze shared buffers once and keep all instance
   // transforms, per-instance colours, material links and embedded textures.
   if(!buffers.has(g)){
     const b=g.parameters?new T.BufferGeometry().copy(g):g;
     const {start,count}=b.drawRange;
     if(b.index&&Number.isFinite(count)&&!b.groups.length){
       b.setIndex(new T.BufferAttribute(b.index.array.slice(start,start+count),1));
       b.setDrawRange(0,Infinity)
     }
     buffers.set(g,b)
   }
   o.geometry=buffers.get(g)
 });
 // Three generates fresh UUIDs on every construction. Remap occurrences in
 // traversal order, including every reference to the same geometry or map.
 const ids=new Map(),prefix=digest(id).slice(0,8);
 const raw=JSON.stringify(root.toJSON()).replace(/"[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}"/gi,key=>{
   if(!ids.has(key))ids.set(key,'"'+prefix+'-0000-4000-8000-'+(ids.size+1).toString(16).padStart(12,'0')+'"');
   return ids.get(key)
 });
 return {hash:digest(raw),raw}
}

function verify(dir,record){
 if(!/^[a-z0-9-]+\.json\.gz$/.test(record.file))throw Error('Invalid machine filename');
 const bytes=gunzipSync(readFileSync(join(dir,record.file)));
 if(digest(bytes)!==record.hash)throw Error('Snapshot checksum mismatch for '+record.file);
 return bytes
}

// Validate the entire history before allowing another write. A missing
// builder, broken previous capture or orphaned file warrants investigation.
function validate(dir,catalogue,ids){
 const seen=new Set(),files=new Set();
 for(const item of catalogue){
   const {id,revisions}=item;
   if(seen.has(id)||!/^[a-z0-9-]+$/.test(id))throw Error('Invalid or duplicate record '+id);
   if(!ids.has(id)&&!retired.has(id))throw Error('Untracked model '+id+' — restore its builder or declare it retired');
   if(!Array.isArray(revisions)||!revisions.length)throw Error('Empty history for '+id);
   seen.add(id);
   let previous=Date.parse(item.created);
   for(const rev of revisions){
     if(!(Date.parse(rev.edited)>=previous))throw Error('Invalid revision dates for '+id);
     previous=Date.parse(rev.edited);
     if(!/^[a-f0-9]{64}$/.test(rev.hash)||rev.file!==filename(id,rev.hash))throw Error('Invalid snapshot reference for '+id);
     if(!files.has(rev.file))verify(dir,rev);
     files.add(rev.file)
   }
 }
 if(existsSync(dir))for(const file of readdirSync(dir)){
   if(file.endsWith('.json.gz')&&!files.has(file))throw Error('Unreferenced machine snapshot '+file)
 }
}

export function archiveMachines({dir=garden,check=false,status=false,entries=models}={}){
 const index=join(dir,'catalogue.json');
 const catalogue=existsSync(index)?JSON.parse(readFileSync(index,'utf8')):[];
 const writes=new Map(),ids=new Set(entries.map(m=>m.id));
 if(ids.size!==entries.length)throw Error('Duplicate machine builder');
 validate(dir,catalogue,ids);
 const changed=new Set();
 for(const item of catalogue){
   const state=retired.has(item.id)?'retired':'current';
   if(item.status===state)continue;
   if(check)throw Error('Stale catalogue status for '+item.id);
   if(!status)item.status=state;
   changed.add(item.id)
 }
 for(const model of entries){
   const {id,title}=model;
   if(!/^[a-z0-9-]+$/.test(id))throw Error('Invalid machine id');
   const {raw,hash}=snapshot(model);
   let item=catalogue.find(record=>record.id===id);
   const prior=item?.revisions.at(-1);
   // A catalogue rename leaves all dated captures and their files intact.
   const rename=item&&item.title!==title;
   if(rename){
     if(check)throw Error('Stale catalogue title for '+id);
     if(!status)item.title=title;
     changed.add(id)
   }
   if(prior?.hash===hash)continue;
   if(check)throw Error('Missing or stale machine snapshot for '+id);
   changed.add(id);
   if(status)continue;
   const stat=statSync(resolve(source,model.source)),now=Date.now();
   const modified=Math.min(now,stat.mtimeMs);
   if(!item){
     const first=model.firstSeen?now:Math.min(modified,stat.birthtimeMs>0?stat.birthtimeMs:modified);
     item={id,title,created:new Date(first).toISOString(),revisions:[],status:retired.has(id)?'retired':'current'};
     catalogue.push(item)
   }
   // A dependency or display pose can change while the primary file stays
   // untouched. In that case only the capture time is known.
   const last=Date.parse(prior?.edited??item.created);
   const edited=new Date(Math.max(last,prior&&modified<=last?now:modified)).toISOString();
   const file=filename(id,hash);
   const revision={edited,file,hash};
   if(model.note)revision.note=model.note;
   if(existsSync(join(dir,file)))verify(dir,revision);
   else writes.set(file,gzipSync(raw,{level:6}));
   item.revisions.push(revision)
 }
 if(changed.size&&!status){
   mkdirSync(dir,{recursive:true});
   for(const [file,data] of writes)writeFileSync(join(dir,file),data,{flag:'wx'});
   // Readers only see the new list after all its immutable files exist.
   const next=index+'.'+process.pid+'.tmp';
   writeFileSync(next,JSON.stringify(catalogue,null,2)+'\n',{flag:'wx'});
   renameSync(next,index)
 }
 return {catalogue,changed:[...changed]}
}

if(import.meta.main){
 const {values}=parseArgs({options:{out:{type:'string'},check:{type:'boolean'},watch:{type:'boolean'},status:{type:'boolean'}}});
 if([values.check,values.watch,values.status].filter(Boolean).length>1)throw Error('Choose --check, --status or --watch');
 const dir=values.out?resolve(values.out):garden;
 const {catalogue,changed}=archiveMachines({dir,check:values.check,status:values.status});
 if(values.status)for(const {id,revisions,status} of catalogue){
   const last=revisions.at(-1);
   console.log(id.padEnd(12),status??'unknown','v'+revisions.length,last.edited,last.hash.slice(0,12))
 }
 if(values.status&&changed.length){
   console.error('Archive update needed for '+changed.join(', '));
   process.exitCode=1
 }else console.log(changed.length?'Archived '+changed.join(', '):catalogue.length+' machine records up to date');
 if(values.watch){
   // Each save gets fresh JS imports, including transitive geometry modules.
   let timer;
   watch(source,(_,file)=>{
     if(!file?.endsWith('.js'))return;
     clearTimeout(timer);
     timer=setTimeout(()=>{
       try{execFileSync(process.execPath,[import.meta.filename,'--out',dir],{stdio:'inherit',windowsHide:true})}
       catch{console.error('Archive update failed. Waiting for the next model edit.')}
     },650)
   });
   console.log('Watching public/*.js for model edits')
 }
}
