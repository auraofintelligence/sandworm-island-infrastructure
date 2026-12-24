import {patterns,version,cleanReference,mergeLibrary} from './cutterhead-library.js';
import {references} from './cutterhead-references.js';
import {train} from './cutterhead-train.js';
import {retrieval} from './cutterhead-retrieval.js';
import {transport} from './cutterhead-transport.js';
import {buildHead} from './cutterhead-model.js';
import {sceneControls} from './scene-controls.js';
import {sceneTools} from './scene-tools.js';
import {connectTrialLinks,yardContext} from './mallon-links.js';

const $=id=>document.getElementById(id),canvas=$('heads');
const sourceURL=new URL(location.href);
connectTrialLinks(sourceURL);
if(yardContext(sourceURL.searchParams).south){
 $('back').textContent='TBM cameras · North';
 $('yard').textContent='Mallon South ↗'
}
const append=(parent,tag,text)=>{const el=document.createElement(tag);el.textContent=text;parent.append(el);return el};
const collection=additions=>({version,additions});
// Keep screenshots in IndexedDB, with localStorage as a fallback for local previews.
let saved=[],database;
function openLibrary(){
 return new Promise((resolve,reject)=>{
   const req=indexedDB.open(version,1);
   req.onupgradeneeded=()=>req.result.createObjectStore('library');
   req.onerror=req.onblocked=()=>reject();
   req.onsuccess=()=>resolve(req.result)
 })
}
function libraryData(value){
 return new Promise((resolve,reject)=>{
   const tx=database.transaction('library',value?'readwrite':'readonly');
   const data=tx.objectStore('library'),request=value?data.put(value,'items'):data.get('items');
   tx.oncomplete=()=>resolve(request.result);
   tx.onabort=tx.onerror=()=>reject()
 })
}
try{
 let store;
 try{database=await openLibrary();store=await libraryData()}catch{database=null}
 if(!store)store=JSON.parse(localStorage.getItem(version));
 if(store)saved=mergeLibrary([],store)
}catch{$('status').textContent='Could not open local references. You can still import or save a JSON file.'}
let mode='compare',stage=0;
const sceneAngles={transport:[-.69,.17],recovery:[-.85,.28],train:[-1.10,.13]};
const inScene=()=>Object.hasOwn(sceneAngles,mode);
const stages=['raised','lower','level'];
const recoveryNotes=[
 'Prufrock emerges at an angle. The white steel cradle lines up with the cylindrical shield.',
 'The shield slides onto the inclined bed. The paired red cylinders connect the movable frame to the base.',
 'The barrel rests across the supports. These three positions illustrate the idea of recovery across several shots. The machines and sites may differ.'
];
let all=[],render=()=>{},rebuild=()=>{},editing=-1;
function menu(index=0,other=''){
 all=references.concat(saved);
 $('choose').replaceChildren();
 $('compare').replaceChildren(new Option('Single view',''));
 all.forEach((r,i)=>{
   for(const id of ['choose','compare'])$(id).add(new Option(r.name,i))
 });
 $('choose').value=String(index);$('compare').value=String(other)
}
function choose(){
 const i=Number($('choose').value);
 for(const option of $('compare').options)option.disabled=option.value===String(i);
 if($('compare').value===String(i))$('compare').value='';
 const items=[inScene()?references.find(r=>r[mode]):all[i]];
 if(mode==='compare'&&$('compare').value)items.push(all[Number($('compare').value)]);
 $('stages').hidden=mode!=='recovery';
 stages.forEach((s,i)=>$(s).setAttribute('aria-pressed',String(i===stage)));
 $('detail').hidden=inScene();
 $('scene-note').textContent=mode==='train'?'Follow the power cables and belt from the cutting face to the back-up gantries. The open side reveals the machinery that travels behind the shield.':mode==='recovery'?recoveryNotes[stage]:mode==='transport'?'The cutterhead and its short section of shell travel upright on a multi-axle trailer. Turn the model to see the supports and tie-downs.':'';
 for(const id of ['transport','recovery','train','detail'])$(id).setAttribute('aria-pressed',String(id===mode));
 canvas.parentElement.classList.toggle('pair',items.length>1);
 $('scale').textContent=mode==='train'?'Illustrative cutaway':mode==='recovery'?'Illustrative cradle · '+['emerging','on the bed','level'][stage]:mode==='transport'?'Illustrative transport view':mode==='detail'?'Close-up · drag to turn':'Illustrative geometry · equal display size';
 $('notes').replaceChildren();$('captions').replaceChildren();
 for(const r of items){
   const a=append($('notes'),'article','');
   append(a,'p',r.site);
   append(a,'h2',r.name);
   append(a,'p',r.observation);
   if(r.question)append(a,'p',r.question);
   if(r.photo){
     const img=append(a,'img','');
     img.alt=r.name+' reference';img.src=r.photo
   }
   function source(title,url){
     const link=append(a,'a',title+' ↗');
     link.href=url;link.target='_blank';link.rel='noopener noreferrer'
   }
   if(r.url)source(r.source,r.url);
   if(r.transport){append(a,'br','');source('Trailer view · 5:04',r.transport)}
   if(r.train){append(a,'br','');source('Crossrail · Underground logistics',r.train)}
   if(r.recovery){append(a,'br','');source('Prufrock · Porpoising',r.recovery)}
   append($('captions'),'span',r.name+' · '+(mode==='transport'?'Arrival at Morgan’s':mode==='train'?'Equipment train':mode==='recovery'?'Surface recovery':patterns[r.pattern]));
   const index=saved.indexOf(r);
   if(index>=0){
     const tools=append(a,'div','');
     const edit=append(tools,'button','Edit'),remove=append(tools,'button','Remove');
     edit.onclick=()=>openForm(index);
     remove.onclick=()=>{
       if(!confirm('Remove “'+r.name+'” from this browser?'))return;
       const keep=items.find(other=>other!==r);
       persist(saved.filter(other=>other!==r));
       mode='compare';menu(0);if(keep)$('choose').value=String(all.indexOf(keep));choose()
     }
   }
 }
 rebuild(items)
}
async function persist(list){
 saved=list;
 const status=$('status');
 try{
   status.textContent='Saving…';
   if(database)await libraryData(collection(list));
   else localStorage.setItem(version,JSON.stringify(collection(list)));
   status.textContent='Saved in this browser.'
 }catch{status.textContent='Storage is full or unavailable. Save a JSON copy before leaving this page.'}
}
for(const [key,title] of Object.entries(patterns))$('pattern').add(new Option(title,key));
let photo,photoId=0;
function showPhoto(data){
 photo=data;
 $('preview').hidden=!photo;
 const img=$('preview').querySelector('img');
 if(photo)img.src=photo;else img.removeAttribute('src');
 $('photoLabel').textContent=photo?'Replace photo':'Choose or paste a photo';
 $('photo').value='';
 $('keep').disabled=false
}
async function attach(file){
 if(!file)return;
 const job=++photoId;
 $('issue').textContent='';
 $('keep').disabled=true;
 try{
   if(!['image/png','image/webp','image/jpeg'].includes(file.type))throw Error();
   const bitmap=await createImageBitmap(file);
   const c=document.createElement('canvas'),scale=Math.min(1,1280/Math.max(bitmap.width,bitmap.height));
   c.width=Math.max(1,Math.round(bitmap.width*scale));c.height=Math.max(1,Math.round(bitmap.height*scale));
   const ctx=c.getContext('2d');
   ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);
   ctx.drawImage(bitmap,0,0,c.width,c.height);bitmap.close();
   let photoUrl=c.toDataURL('image/jpeg',.84);
   if(photoUrl.length>900000)photoUrl=c.toDataURL('image/jpeg',.62);
   if(photoUrl.length>900000)throw Error();
   if(job===photoId)showPhoto(photoUrl)
 }catch{
   if(job===photoId){
     showPhoto(photo);
     $('issue').textContent='Try a smaller PNG, JPEG or WebP file.'
   }
 }
}
$('photo').onchange=e=>attach(e.target.files[0]);
$('discard').onclick=()=>{photoId++;showPhoto()};
$('entry').onpaste=e=>{
 const file=e.clipboardData?.files[0];
 if(file){e.preventDefault();attach(file)}
};
function openForm(index=-1){
 editing=index;photoId++;showPhoto(saved[index]?.photo);
 $('issue').textContent='';$('form').reset();
 $('new-title').textContent=index<0?'Add a reference':'Edit reference';
 if(index>=0){
   const r=saved[index];
   $('name').value=r.name;$('url').value=r.url;
   $('note').value=r.observation;$('pattern').value=r.pattern
 }
 $('entry').showModal()
}
$('add').onclick=()=>openForm();
$('cancel').onclick=()=>$('entry').close();
$('form').onsubmit=e=>{
 e.preventDefault();
 try{
   if(!photo&&!$('url').value.trim())throw Error('Add a source link or a photo.');
   const ref=cleanReference({name:$('name').value,url:$('url').value,observation:$('note').value,pattern:$('pattern').value,photo});
   const others=saved.filter((_,i)=>i!==editing);
   const next=mergeLibrary(others,collection([ref]));
   if(next.length===others.length)throw Error('Already in your collection.');
   if(editing>=0){
     const updated=[...saved];updated[editing]=ref;persist(updated);
     menu($('choose').value,$('compare').value)
   }else{
     mode='compare';persist(next);menu(references.length+saved.length-1)
   }
   choose();$('entry').close()
 }catch(error){$('issue').textContent=error.message}
};
$('export').onclick=()=>{
 const json=JSON.stringify({...collection(saved),references},null,2);
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob([json],{type:'application/json'}));
 a.href=url;a.download='sandworm-cutterheads.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),4000)
};
$('file').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 try{
   const previous=saved.length,merged=mergeLibrary(saved,JSON.parse(await file.text()));
   if(previous===merged.length){$('status').textContent='No new references in this file.';return}
   mode='compare';persist(merged);menu(references.length+previous);choose()
 }catch{$('status').textContent='Could not import this file. Choose an exported cutterhead collection.'}
 finally{e.target.value=''}
};

function viewer(T){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true});
 renderer.setClearColor(0,0);renderer.setPixelRatio(Math.min(devicePixelRatio,2));
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-2,2,2,-2,.1,40);
 camera.position.set(0,0,16);
 const light=(c,v,x,y,z)=>{const l=new T.DirectionalLight(c,v);l.position.set(x,y,z);scene.add(l)};
 scene.add(new T.HemisphereLight(0xe5f3ff,0x616b7b,1.12));
 light(0xffedce,2.35,-4,5,5);light(0xaecaff,1.8,4,1,2);light(0xffcf92,3,1,-3,-5);light(0xc4eeff,3.3,-3,4,-3);
 const base=new T.Vector3();let closer=1;
 const fitAgain=()=>{closer=1;controls.reset()},frameUp=()=>{if(inScene()&&heads[0])render();else size()};
 let tilt=-.13,yaw=.28,spin=0,heads=[],pixels=1,rotating=false,prev=0,tall=false,animation;
 let lastMode=mode;
 const tools=sceneTools($('plate'),{canvas,about:'Cutterheads',from:$('scenes'),none:'Side by side',changed:()=>frameUp()});
 // On a wide screen the buttons sit on the picture, so the heads keep clear of them.
 const spare=()=>tools.phone?[26,0]:tools.open?[120,0]:[100,10];
 render=()=>{
   if(inScene()&&heads[0]){
     heads[0].rotation.set(tilt,yaw+spin,0,'XYZ');
     const box=new T.Box3().setFromObject(heads[0]);
     const w=canvas.clientWidth,h=canvas.clientHeight;
     if(!w||!h)return;
     const s=Math.min((w-24)/(box.max.x-box.min.x),(h-spare()[0])/(box.max.y-box.min.y));
     const cx=(box.min.x+box.max.x)/2,cy=(box.min.y+box.max.y)/2;
     base.set(cx,cy-spare()[1]/s,0);const {x,y}=controls.offset,z=closer/2/s;
     Object.assign(camera,{left:cx+x-w*z,right:cx+x+w*z,top:base.y+y+h*z,bottom:base.y+y-h*z});
     camera.updateProjectionMatrix()
   }else heads.forEach((head,i)=>{
     head.rotation.set(tilt,yaw,spin,'YXZ');const at=(i-(heads.length-1)/2)*pixels;head.position.set(tall?0:at,tall?-at:0,0)
   });
   renderer.render(scene,camera)
 };
 function size(){
   const w=canvas.clientWidth,h=canvas.clientHeight;
   if(!w||!h)return;
   renderer.setSize(w,h,false);
   // Two heads stand one above the other on a tall screen.
   const slots=heads.length||1;tall=slots>1&&h>w*1.15;$('plate').classList.toggle('tall',tall);
   const s=mode==='detail'?Math.max(w,h)*.57:tall?Math.min((w-24)/2.12,(h-spare()[0])/slots/2.5):Math.min((w/slots-14)/2.12,(h-spare()[0]+11)/2.10);
   if(s<=0)return;
   pixels=(tall?(h-spare()[0])/slots:w/slots)/s;
   base.set(0,-spare()[1]/s,0);const {x,y}=controls.offset,z=closer/2/s;
   Object.assign(camera,{left:x-w*z,right:x+w*z,top:base.y+y+h*z,bottom:base.y+y-h*z});
   camera.updateProjectionMatrix();render()
 }
 rebuild=items=>{
   const dispose=new Set();
   for(const head of heads){
     scene.remove(head);
     head.traverse(o=>{
       if(o.isInstancedMesh)dispose.add(o);
       if(o.geometry)dispose.add(o.geometry);
       if(o.material)for(const mat of [o.material].flat()){
         dispose.add(mat);
         if(mat.map)dispose.add(mat.map);
         if(mat.roughnessMap)dispose.add(mat.roughnessMap)
       }
     })
   }
   for(const obj of dispose)obj.dispose();
   if(mode!==lastMode){
     if(rotating)toggle();
     spin=0;
     [yaw,tilt]=sceneAngles[mode]||[.28,-.13];
     lastMode=mode;fitAgain()
   }
   heads=items.map(r=>buildHead(T,r.pattern));
   if(mode==='transport')heads=[transport(T,heads[0])];
   if(mode==='recovery')heads=[retrieval(T,heads[0],stage>0,stage===2)];
   if(mode==='train')heads=[train(T,heads[0])];
   scene.add(...heads);size()
 };
 new ResizeObserver(size).observe(canvas);
 function frame(t){
   if(!rotating)return;
   if(prev&&!document.hidden)spin-=Math.min(80,t-prev)*.00032;
   prev=t;render();animation=requestAnimationFrame(frame)
 }
 function toggle(){
   rotating=!rotating;prev=0;$('spin').setAttribute('aria-pressed',String(rotating));
   $('spin').textContent=rotating?'Pause':'Rotate';
   if(rotating)animation=requestAnimationFrame(frame);else cancelAnimationFrame(animation)
 }
 function setAngle(x,y){if(rotating)toggle();tilt=y;yaw=x;spin=0;fitAgain();frameUp()}
 $('spin').onclick=toggle;$('front').onclick=()=>setAngle(0,0);
 $('side').onclick=()=>setAngle(...(sceneAngles[mode]||[.85,-.26]));
 stages.forEach((s,i)=>$(s).onclick=()=>{stage=i;choose()});
 for(const id of ['transport','recovery','train','detail'])$(id).onclick=()=>switchView(mode===id?'compare':id);
 const controls=sceneControls(T,canvas,{camera,base,root:()=>scene,keys:false,
   scale:k=>{const next=Math.max(.05,Math.min(1.6,closer*k)),done=next/closer;closer=next;return done},
   turn:(dx,dy)=>{yaw+=dx*.011;tilt+=dy*.011;render()},
   unit:()=>(camera.right-camera.left)/canvas.clientWidth,changed:frameUp,home:()=>{fitAgain();frameUp()},buttons:canvas.parentElement});
 canvas.onkeydown=e=>{
   if('+=-'.includes(e.key)||e.key==='Home'){e.preventDefault();if(e.key==='Home'){fitAgain();frameUp()}else controls.zoom(e.key==='-'?1.25:.8);return}
   if(!e.key.startsWith('Arrow'))return;e.preventDefault();
   yaw+=(e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0)*.15;
   tilt+=(e.key==='ArrowDown'?1:e.key==='ArrowUp'?-1:0)*.15;render()
 }
}
let lastPair;
function switchView(target){
 if(!inScene())lastPair=[$('choose').value,$('compare').value];
 mode=target;stage=0;
 if(inScene())menu(references.findIndex(r=>r[mode]));
 else if(lastPair)menu(...lastPair);
 choose()
}
$('choose').onchange=$('compare').onchange=()=>{mode='compare';choose()};
try{viewer(window.THREE)}catch{
 $('error').hidden=false;document.querySelector('.tools').hidden=true;$('scenes').hidden=true
}
menu(0,1);
const initialMode=new URLSearchParams(location.search).get('view');
if(!$('scenes').hidden&&['transport','recovery','train','detail'].includes(initialMode))switchView(initialMode);
else choose()
