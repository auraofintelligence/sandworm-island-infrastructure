const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {createHash}=require('node:crypto');
const T=require('../public/three.min.js');
const {createGarden,gardenLink,gardenSlot,gravityLink,readMachine}=require('../public/mallon-garden.js');
const {createLaunch,launchCut}=require('../public/mallon-launch.js');
const {mallonAxis}=require('../public/station-axis.js');
const {origin,spine,fits}=require('../public/mallon-layout.js');
const catalogue=require('../public/machine-garden/catalogue.json');
function snapshot(id){
 const file=catalogue.find(a=>a.id===id).revisions.at(-1).file;
 return readMachine(T,new Response(readFileSync(join(__dirname,'../public/machine-garden',file))))
}

test('Stored energy opens the battery demo with usable mass and lift only',()=>{
 assert.equal(gravityLink(.125,14.5),'gravity-battery.html?tonnes=0.125&lift=14.5');
 for(const bad of [undefined,0,-1,NaN,Infinity]){
   assert.equal(gravityLink(bad,14.5),'gravity-battery.html');
   assert.equal(gravityLink(1,bad),'gravity-battery.html')
 }
});

test('Archive loader accepts already decoded files and rejects missing scenes',async()=>{
 const scene=new T.Group();scene.name='decoded';
 assert.equal((await readMachine(T,new Response(JSON.stringify(scene.toJSON())))).name,'decoded');
 await assert.rejects(readMachine(T,new Response(JSON.stringify(scene.toJSON())),'a'.repeat(64)),/checksum mismatch/);
 await assert.rejects(readMachine(T,new Response(null,{status:404})),/Missing/)
});

test('Archived machines fit on separate parallel lanes in both launch directions',async()=>{
 const {x,z,yaw}=mallonAxis(T);
 const ids=['launch','nested','tandem'],machines=await Promise.all(ids.map(snapshot));
 for(const reverse of [false,true]){
   const bounds=machines.map((g,i)=>{
     g.position.set(...gardenSlot(ids[i],reverse));
     return new T.Box3().setFromObject(g)
   });
   for(const [i,box] of bounds.entries()){
     for(const prior of bounds.slice(0,i))assert.ok(!box.intersectsBox(prior));
     for(const X of [box.min.x,box.max.x])for(const Z of [box.min.z,box.max.z]){
       const v=new T.Vector3(X,0,Z).applyAxisAngle(new T.Vector3(0,1,0),yaw-(reverse?Math.PI:0));
       assert.ok(fits(x-origin[0]+spine(5).width+5+v.x,z-origin[1]+30+v.z,0,0))
     }
   }
   const parked=bounds[2];
   assert.ok(Math.min(Math.abs(parked.min.z),Math.abs(parked.max.z))>launchCut.halfWidth);
   const launch=createLaunch(T,{diameter:6});
   for(const t of [0,.2,.4,.5,.7,.9,1]){
     launch.update(t);
     assert.ok(!new T.Box3().setFromObject(launch.group).intersectsBox(parked))
   }
 }
});

function testGarden(t,search='?view=garden&asset=gravity'){
 const elements={};
 const element=()=>({
   dataset:{},children:[],get childElementCount(){return this.children.length},
   append(el){this.children.push(el)},replaceChildren(...els){this.children=els},setAttribute(){}
 });
 const location=new URL('http://localhost/mallon-yard.html'+search);
 const mocks={location,history:{replaceState(_state,_title,url){location.href=url.href}},Option:class{},
   document:{body:{classList:{toggle(){}}},createElement:element,getElementById:id=>elements[id]??=element()},
   fetch:async file=>new Response(readFileSync(join(__dirname,'../public',file)))};
 for(const [key,value] of Object.entries(mocks)){
   const old=global[key];global[key]=value;
   t.after(()=>{if(old===undefined)delete global[key];else global[key]=old})
 }
 const scene=new T.Scene(),pad={x:0,z:0,turn:0,reverse:false};
 let done;
 const focus=()=>garden.show('garden',pad);
 const garden=createGarden(T,{scene,focus,dirty:()=>done()});
 const render=fn=>new Promise(resolve=>{done=resolve;fn()});
 const visible=()=>scene.getObjectByName('Machine garden').children[0].children;
 return {render,focus,elements,visible,garden,pad,location}
}

test('The launch module exactly preserves the retired prototype snapshot',async()=>{
 const {default:prototype}=await import('../public/machine-garden/launch-prototype.js');
 const archive=catalogue.find(a=>a.id==='launch').revisions[0];
 assert.equal(createHash('sha256').update(JSON.stringify(prototype)).digest('hex'),archive.hash);
});

for(const site of ['north','south']){
 test(site+' shows the three full TBMs on first visit even if the host cannot serve gzip',async t=>{
   const {render,focus,elements,visible,garden,pad}=testGarden(t,'?site='+site+'&view=site');
   const fetchFile=global.fetch,requests=[];
   global.fetch=async file=>{
     requests.push(file);
     return file.endsWith('.gz')?new Response(null,{status:404}):fetchFile(file)
   };
   const done=render(()=>garden.show('site',pad));
   assert.equal(visible().length,2,'the two live builds appear before any download');
   await done;
   assert.deepEqual(requests,[],'the site view does not depend on the catalogue');
   const initial=visible().slice();
   assert.equal(initial.length,3);
   assert.equal(initial.filter(obj=>obj.getObjectByName('Power gantry')).length,2);
   assert.equal(initial.filter(obj=>obj.getObjectByName('Cutter cassette')).length,1);
   await render(focus);
   assert.deepEqual(requests,['machine-garden/catalogue.json']);
   assert.equal(elements.gardenStatus.hidden,true);
   assert.equal(visible().length,3);
   assert.ok(visible().every(obj=>initial.includes(obj)));
   await render(elements.gardenList.children.find(b=>b.dataset.asset==='launch').onclick);
   assert.equal(visible().length,1);
   assert.equal(elements.assetExplore.href,'mallon-yard.html?view=launch&site='+site);
   assert.equal(elements.assetPermalink.href,'mallon-yard.html?view=garden&asset=launch&revision=1&site='+site);
   await render(elements.lineup.onclick);
   assert.equal(visible().length,3)
 })
}

test('Loss of the catalogue leaves the lineup in place and the next visit retries',async t=>{
 const {render,focus,visible,elements}=testGarden(t,'?view=garden');
 const fetchFile=global.fetch;
 global.fetch=async()=>new Response(null,{status:503});
 t.mock.method(console,'warn',()=>{});
 await render(focus);
 assert.equal(visible().length,3);
 assert.match(elements.gardenStatus.textContent,/details unavailable/);
 global.fetch=fetchFile;
 await render(focus);
 assert.equal(visible().length,3);
 assert.equal(elements.gardenStatus.hidden,true);
 assert.equal(elements.gardenList.children.length,9)
});

test('Pinned revisions never switch to a different machine if a snapshot fails',async t=>{
 const {render,focus,visible,elements}=testGarden(t,'?view=garden&asset=tandem&revision=1');
 const fetchFile=global.fetch;
 global.fetch=async file=>file.endsWith('.gz')?new Response(null,{status:404}):fetchFile(file);
 t.mock.method(console,'warn',()=>{});
 await render(focus);
 assert.equal(visible().length,0);
 assert.match(elements.gardenStatus.textContent,/revision could not load/);
 await render(elements.lineup.onclick);
 assert.equal(visible().length,3);
 assert.equal(elements.gardenStatus.hidden,true)
});

test('The gravity and shaft designs have separate records and never share a pad with another display',async t=>{
 const {render,focus,elements,visible,garden,pad}=testGarden(t);
 await render(focus);
 assert.equal(elements.assetName.textContent,'Single-block hoist');
 assert.equal(elements.assetState.textContent,'Retired');
 assert.equal(elements.assetExplore.href,'gravity-hoist.html');
 assert.equal(visible().length,1);
 assert.equal(elements.gardenList.children.length,9);
 const bank=elements.gardenList.children.find(el=>el.dataset.asset==='bank');
 await render(bank.onclick);
 assert.equal(elements.assetName.textContent,'Multi-block battery');
 assert.equal(elements.assetExplore.href,'gravity-battery.html?layout=bank');
 assert.equal(visible().length,1);
 assert.ok(visible()[0].getObjectByName('Block 24'));
 const [x,y,z,turn,,height]=garden.camera();
 assert.deepEqual([x,y,z,turn,height],[-4,16.012,14,0,41]);
 for(const id of ['tower','shaft']){
   await render(elements.gardenList.children.find(el=>el.dataset.asset===id).onclick)
   assert.equal(elements.assetExplore.href,'gravity-battery.html?layout='+id)
   assert.equal(visible().length,1)
   assert.ok(garden.camera().every(Number.isFinite))
 }
 await render(elements.gardenList.children.find(el=>el.dataset.asset==='incline').onclick);
 assert.equal(elements.assetName.textContent,'Retired incline');
 assert.equal(elements.assetExplore.href,'gravity-battery.html?layout=shaft');
 await render(elements.gardenList.children.find(el=>el.dataset.asset==='sinker').onclick);
 assert.equal(elements.assetExplore.href,'smbi-shafts.html');
 assert.equal(visible().length,1);
 assert.ok(visible()[0].getObjectByName('Descending shield'));
 for(const reverse of [false,true]){
   pad.reverse=reverse;
   await render(focus);
   const bounds=new T.Box3().setFromObject(visible()[0]);
   assert.ok(Math.min(Math.abs(bounds.min.z),Math.abs(bounds.max.z))>launchCut.halfWidth);
   const [cx,cy,cz,,,span]=garden.camera();
   assert.ok(Math.abs(cx+4)<1e-6 && Math.abs(cz)===14);
   assert.ok(bounds.min.y>cy-span/2 && bounds.max.y<cy+span/2)
 }
 await render(elements.lineup.onclick);
 assert.equal(visible().length,3);
 assert.equal(elements.gardenTags.children.length,3);
 assert.ok(elements.gardenTags.children.every(el=>['tandem','nested','launch'].includes(el.dataset.asset)))
});

test('A pinned version opens the original 20 m shaft and switches to the live 30 m study',async t=>{
 const {render,focus,elements,visible,location}=testGarden(t,'?view=garden&asset=sinker&revision=1&other=1');
 const face=()=>visible()[0].getObjectByName('Descending shield').position.y;
 await render(focus);
 assert.equal(face(),14);
 assert.equal(elements.assetState.textContent,'Superseded');
 assert.equal(elements.assetPermalink.href,'mallon-yard.html?view=garden&asset=sinker&revision=1');
 assert.equal(elements.assetDownload.href,'machine-garden/sinker-e3d9496cadd27dd1c37f.json.gz');
 assert.equal(elements.assetEdited.dateTime,catalogue.find(a=>a.id==='sinker').revisions.at(-1).edited);
 elements.assetRevision.value='1';
 await render(elements.assetRevision.onchange);
 assert.equal(elements.assetState.textContent,'Current');
 assert.equal(location.searchParams.get('revision'),'2');
 assert.equal(location.searchParams.get('other'),'1');
 assert.equal(elements.assetPermalink.href,gardenLink('sinker',1));
 assert.equal(face(),8);
 elements.olderModels.onclick();
 assert.ok(elements.gardenList.hidden);
 assert.ok(!elements.gardenHistory.hidden);
 const entries=elements.gardenHistory.children;
 for(const id of ['sinker','incline','gravity'])assert.ok(entries.some(b=>b.dataset.asset===id));
 await render(entries.find(b=>b.dataset.asset==='sinker').onclick);
 assert.equal(face(),14);
 assert.equal(location.searchParams.get('revision'),'1');
 await render(elements.lineup.onclick);
 assert.equal(location.searchParams.has('revision'),false);
 assert.equal(location.searchParams.has('asset'),false);
 assert.ok(!elements.gardenList.hidden);
 assert.equal(visible().length,3)
});

test('Bad revision links show a recoverable warning, never a substitute scene',async t=>{
 const {render,focus,elements,visible}=testGarden(t,'?view=garden&asset=sinker&revision=9999');
 await render(focus);
 assert.equal(visible().length,0);
 assert.match(elements.gardenStatus.textContent,/unavailable/);
 await render(elements.gardenList.children.find(b=>b.dataset.asset==='sinker').onclick);
 assert.equal(elements.assetState.textContent,'Current');
 assert.equal(visible().length,1)
});
