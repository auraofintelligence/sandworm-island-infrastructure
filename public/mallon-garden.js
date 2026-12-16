import {parkedTBM} from './garden-machine.js';

const $=id=>document.getElementById(id);
const base='machine-garden/';
// The prototype has no live builder. Keep its immutable v1 available as a
// module on hosts that cannot serve compressed archive files.
const prototypeHash='c0e9a4ffd6d2c968a863a47a5bf9e125256592addba98868a41b8afa11859fb0';
const prototype={file:'launch-'+prototypeHash.slice(0,20)+'.json.gz',hash:prototypeHash};
const lanes={launch:0,tandem:11,nested:21,gravity:11,bank:14,tower:14,shaft:14,incline:14,sinker:14};
const boringMachines=['launch','tandem','nested'];
const exhibits={
 launch:['mallon-yard.html?view=launch','Watch the live launch'],
 gravity:['gravity-hoist.html','Run the single-block hoist'],
 bank:['gravity-battery.html?layout=bank','Run the multi-block battery'],
 tower:['gravity-battery.html?layout=tower','Run the radial tower'],
 shaft:['gravity-battery.html?layout=shaft','Run the shaft battery'],
 incline:['gravity-battery.html?layout=shaft','Compare vertical shafts'],
 sinker:['smbi-shafts.html','Run the shaft sinking study']
};
const clock=new Intl.DateTimeFormat('en-AU',{timeZone:'Australia/Brisbane',day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:false});

export function gravityLink(tonnes,lift){
 return 'gravity-battery.html'+([tonnes,lift].every(n=>Number.isFinite(n)&&n>0)?'?'+new URLSearchParams({tonnes,lift}):'')
}
// The three archive lanes have a dedicated pad north of the workshop.
export function gardenSlot(id,reverse=false){
 return [boringMachines.includes(id)?-18.24:-4,0,lanes[id]*(reverse?-1:1)]
}
export async function readMachine(T,response,hash){
 if(!response.ok)throw Error('Missing machine file');
 const bytes=new Uint8Array(await response.arrayBuffer());
 // Hosts can serve a gzip file as is or decode it with Content-Encoding.
 const raw=bytes[0]===31&&bytes[1]===139?
   await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():bytes;
 if(hash&&globalThis.crypto?.subtle){
   const digest=await crypto.subtle.digest('SHA-256',raw);
   if(Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')!==hash)throw Error('Machine checksum mismatch')
 }
 return new T.ObjectLoader().parse(JSON.parse(new TextDecoder().decode(raw)))
}

const versionState=(asset,i)=>i<asset.revisions.length-1?'Superseded':asset.status==='retired'?'Retired':'Current';
const note=rev=>rev.note??(rev.file==='sinker-e3d9496cadd27dd1c37f.json.gz'?'20 m shaft · fixed depth study':'');
function yardLink(href,query){
 const [page,search]=href.split('?'),params=new URLSearchParams(search);
 for(const key of ['site','alignment','layout'])if(query?.has(key))params.set(key,query.get(key));
 return page+'?'+params
}
export function gardenLink(id,index,query){
 const params=new URLSearchParams({view:'garden'});
 if(id)params.set('asset',id);
 if(id&&index!=null)params.set('revision',index+1);
 return yardLink('mallon-yard.html?'+params,query)
}

export function createGarden(T,{scene,dirty,focus}){
 const root=new T.Group(),models=new T.Group(),cache=new Map(),tags=[];
 root.name='Machine garden';root.visible=false;root.add(models);scene.add(root);
 const query=new URLSearchParams(location.search),requested=query.get('asset');
 let selected=Object.hasOwn(lanes,requested)?requested:'tandem',lineup=!Object.hasOwn(lanes,requested);
 let active=false,reverse=false,catalogue,epoch=0,past=false,unknown=requested!=null&&lineup;
 let revision=query.has('revision')?Number(query.get('revision'))-1:undefined;
 const panel=$('gardenPanel'),picker=$('assetRevision');
 const list=$('gardenList'),historyList=$('gardenHistory'),toggle=$('olderModels');
 function filter(show){
   past=show;list.hidden=past;historyList.hidden=!past;
   toggle.setAttribute('aria-pressed',past);
   toggle.textContent=past?'All models':'Past models'
 }
 toggle.onclick=()=>filter(!past);
 function select(id,index){
   lineup=!id;selected=id||'tandem';revision=index;unknown=false;
   if(lineup)filter(false);
   if(globalThis.history&&location.href){
     const url=new URL(location.href);
     url.searchParams.set('view','garden');
     if(id)url.searchParams.set('asset',id);else url.searchParams.delete('asset');
     if(index!=null)url.searchParams.set('revision',index+1);else url.searchParams.delete('revision');
     history.replaceState(history.state,'',url)
   }
   focus()
 }
 $('lineup').onclick=()=>select();
 picker.onchange=()=>select(selected,Number(picker.value));
 $('assetCopy').onclick=async()=>{
   const url=$('assetPermalink').href;
   try{
     await navigator.clipboard.writeText(url);
     if($('assetPermalink').href===url)$('assetCopy').textContent='Copied'
   }catch{
     const field=$('assetAddress');field.value=url;field.hidden=false;field.select()
   }
 };
 function makeButton(asset,i){
   const button=document.createElement('button');
   button.textContent=asset.title;
   button.dataset.asset=asset.id;
   button.dataset.number=String(i+1).padStart(2,'0');
   button.onclick=()=>select(asset.id);
   return button
 }
 function populate(items){
   const archived=[];
   items.forEach((asset,i)=>{
     const button=makeButton(asset,i);
     const n=asset.revisions.length,retired=asset.status==='retired';
     const badge=document.createElement('span');
     badge.textContent=retired?'Retired':'v'+n;
     if(retired)badge.dataset.retired='true';
     button.append(badge);list.append(button);
     asset.revisions.forEach((rev,index)=>{
       const state=versionState(asset,index);
       if(state==='Current')return;
       const entry=makeButton(asset,i),date=document.createElement('time');
       entry.textContent=asset.title+' · v'+(index+1);
       entry.dataset.version=String(index);
       date.dateTime=rev.edited;date.textContent=state+' · '+clock.format(new Date(rev.edited));
       entry.append(date);entry.onclick=()=>select(asset.id,index);
       archived.push({entry,edited:rev.edited})
     });
     if(boringMachines.includes(asset.id)){
       const tag=makeButton(asset,i);$('gardenTags').append(tag);tags.push(tag)
     }
   });
   archived.sort((a,b)=>b.edited.localeCompare(a.edited));
   for(const {entry} of archived)historyList.append(entry);
   $('gardenSummary').textContent=items.length+' models · '+archived.length+' past';
   toggle.disabled=!archived.length
 }
 function record(items){
   if(!list.childElementCount)populate(items);
   panel.scrollTop=0;
   for(const b of list.children)b.setAttribute('aria-pressed',!lineup&&b.dataset.asset===selected);
   $('lineup').setAttribute('aria-pressed',lineup);
   const asset=items.find(a=>a.id===selected);
   const index=revision??asset?.revisions.length-1,rev=asset?.revisions[index];
   for(const b of historyList.children)b.setAttribute('aria-pressed',!lineup&&b.dataset.asset===selected&&+b.dataset.version===index);
   $('gardenRecord').hidden=true;
   if(unknown||!rev||(lineup&&revision!=null))return false;
   if(lineup)return true;
   const last=asset.revisions.at(-1),state=versionState(asset,index);
   $('assetName').textContent=asset.title;
   $('assetState').textContent=state;
   $('assetState').dataset.state=state;
   $('assetNote').textContent=note(rev);
   for(const [id,date] of [['assetCreated',asset.created],['assetEdited',last.edited]]){
     $(id).dateTime=date;$(id).textContent=clock.format(new Date(date))
   }
   picker.replaceChildren(...asset.revisions.map((r,i)=>new Option('v'+(i+1)+' · '+versionState(asset,i)+' · '+clock.format(new Date(r.edited)),i)).reverse());
   picker.value=index;
   $('assetDownload').href=base+rev.file;
   $('assetPermalink').href=gardenLink(selected,index,query);
   $('assetPermalink').textContent='v'+(index+1)+' ↗';
   $('assetPermalink').title='Open this revision · SHA-256 '+rev.hash;
   $('assetCopy').textContent='Copy link';$('assetAddress').hidden=true;
   const link=$('assetExplore');
   const [href,caption]=exhibits[selected]??['tbm-section.html?stage=lining&inspect=thrust&push='+selected,'Inspect thrust in cutaway'];
   link.href=selected==='launch'?yardLink(href,query):href;
   link.textContent=(state==='Superseded'?'Open current study':caption)+' →';
   $('gardenRecord').hidden=false;
   return true
 }
 function load({file,hash}){
   if(!cache.has(file)){
     const snapshot=()=>fetch(base+file).then(r=>readMachine(T,r,hash));
     const source=hash===prototypeHash
       ?import('./machine-garden/launch-prototype.js').then(({default:record})=>
           readMachine(T,new Response(JSON.stringify(record)),hash)).catch(snapshot)
       :snapshot();
     const job=source.catch(e=>{cache.delete(file);throw e});
     cache.set(file,job)
   }
   return cache.get(file)
 }
 function mount(id,model){
   model.position.set(...gardenSlot(id,reverse));models.add(model)
 }
 async function park(id,token){
   if(id==='launch'){
     const model=await load(prototype);
     if(epoch===token)mount(id,model)
   }else{
     // These are the same builders used to create the archive. They are
     // already on the yard page, so populate both lanes on the first frame.
     if(!cache.has(id))cache.set(id,parkedTBM(T,id));
     mount(id,cache.get(id))
   }
 }
 async function display(token){
   const status=$(active?'gardenStatus':'parkStatus');
   status.hidden=!active;status.textContent='Loading archive…';
   const group=!active||lineup;
   const direct=!active||(!unknown&&revision==null&&(lineup||boringMachines.includes(selected)));
   const ids=group?boringMachines:[selected];
   // A slow or missing revision must never suppress neighbouring machines.
   // Pinned links use only their recorded versions, never the current study.
   const parked=direct?Promise.allSettled(ids.map(id=>park(id,token))):null;
   try{
     if(active){
       catalogue??=fetch(base+'catalogue.json',{cache:'no-cache'}).then(r=>r.json()).catch(e=>{catalogue=null;throw e});
       const items=await catalogue;
       if(epoch!==token)return;
       if(!record(items)){
         status.textContent='This revision is unavailable. Select a model to see its latest version.';
         dirty();return
       }
       if(!direct){
         const versions=items.find(a=>a.id===selected).revisions;
         const model=await load(versions[revision??versions.length-1]);
         if(epoch!==token)return;
         mount(selected,model)
       }
     }
     const result=await parked;
     if(epoch!==token)return;
     const failed=ids.filter((id,i)=>result?.[i].status==='rejected');
     for(const tag of tags)tag.dataset.available=String(!failed.includes(tag.dataset.asset));
     $('gardenTags').hidden=!active||!lineup;
     status.hidden=!failed.length;
     if(failed.length)status.textContent='Unavailable models · '+failed.join(', ')+'. Select a model to retry.';
     dirty()
   }catch(e){
     await parked;
     if(epoch!==token)return;
     status.hidden=false;status.textContent=direct?'Archive details unavailable. Select the view to retry.':'This revision could not load. Select a model to retry.';
     dirty();
     console.warn('Machine garden',e)
   }
 }
 function show(view,pad){
   if(active&&view!=='garden'&&globalThis.history&&location.href){
     const url=new URL(location.href);
     if(url.searchParams.get('view')==='garden'){
       url.searchParams.set('view',view);
       url.searchParams.delete('asset');url.searchParams.delete('revision');
       history.replaceState(history.state,'',url)
     }
   }
   epoch++;active=view==='garden';
   panel.hidden=!active;$('gardenTags').hidden=true;
   document.body.classList.toggle('garden-mode',active);
   root.visible=!!pad;
   if(!root.visible)return;
   reverse=pad.reverse;
   root.position.set(pad.x,pad.y??.012,pad.z);root.rotation.y=pad.turn;
   models.clear();display(epoch)
 }
 function camera(){
   // Offsets from each archived machine's own origin, in metres.
   const poses={launch:[6.94,2.3,-.45,.32,14],gravity:[0,14.4,.44,.23,38],bank:[0,16,0,.16,41],
     tower:[0,10.5,.4,.33,29],shaft:[0,12.1,.21,.18,34],incline:[0,7,.13,.2,24],
     sinker:[0,14.4,.18,.14,34]};
   const [x,y,yaw,pitch,height]=lineup?[-5,2.3,-.45,.77,33]:poses[selected]??[12.54,2.3,-.45,.32,21];
   const mid=new T.Vector3(x,y,0);
   if(lineup)mid.z=reverse?-10.5:10.5;
   else mid.add(new T.Vector3(...gardenSlot(selected,reverse)));
   root.localToWorld(mid);
   return [...mid.toArray(),root.rotation.y+yaw,pitch,height]
 }
 function project(cam){
   if($('gardenTags').hidden)return;
   for(const tag of tags){
     if(!active)continue;
     const p=new T.Vector3(-20,2.8,(reverse?-1:1)*lanes[tag.dataset.asset]);
     root.localToWorld(p).project(cam);
     tag.hidden=tag.dataset.available==='false'||Math.abs(p.x)>.93||Math.abs(p.y)>.97||Math.abs(p.z)>1;
     tag.style.left=(p.x+1)*50+'%';tag.style.top=(1-p.y)*50+'%'
   }
 }
 return {show,camera,project,get active(){return active},get tower(){return active&&!lineup&&!boringMachines.includes(selected)}}
}
