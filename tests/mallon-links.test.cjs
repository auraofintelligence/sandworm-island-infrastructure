const {test}=require('node:test');
const assert=require('node:assert/strict');
const {yardContext,yardRunKey,trialHref}=require('../public/mallon-links.js');

const base='https://example.org/';
const hash='#metres=3210.45&scope=line&diameter=4.25';
const go=(source,target,origin)=>new URL(trialHref(target,source,origin));

test('A yard trial keeps its own saved model across the 24 cameras, cutterheads and cutaway',()=>{
 for(const [query,view,key] of [
   ['','site','mallon.shared.v1.entry.central.'],
   ['?site=south&fromNorth=shared-north','office','mallon.south.v1.entry.south.'],
   ['?alignment=both&site=south&layout=free','shed','mallon.south.v1.both.'],
   ['?alignment=original&drive=both','launch','mallon.shared.v1.'],
   ['?alignment=shared-north&drive=reverse','garden','mallon.shared.v1.shared-north.']
 ]){
   const source=new URL('mallon-yard.html'+query+hash,base);
   const context=yardContext(source.searchParams);
   const camera=go(source,'tbm-control.html?camera=6&belt=transfer',{linked:context.linked,view});
   assert.equal(camera.searchParams.get('camera'),'6');
   const heads=go(camera,'cutterheads.html?view=train');
   assert.equal(heads.searchParams.get('view'),'train');
   const section=go(heads,'tbm-section.html?stage=lining');
   assert.equal(section.searchParams.get('stage'),'lining');
   const back=go(section,'mallon-yard.html');
   assert.equal(back.searchParams.get('view'),view);
   assert.equal(back.searchParams.get('fromNorth'),source.searchParams.get('fromNorth'));
   assert.equal(back.searchParams.get('drive'),source.searchParams.get('drive'));
   assert.ok(!back.searchParams.has('camera')&&!back.searchParams.has('stage'));
   for(const u of [camera,heads,section,back]){
     const scope=yardContext(u.searchParams);
     assert.deepEqual(scope,context);
     assert.equal(yardRunKey(scope.south,scope.linked,scope.choice,u.hash),key+hash)
   }
 }
});

test('The equipment view preserves the actual layout, site phase and launch step',()=>{
 const source=new URL('mallon-yard.html',base);
 for(const [view,key,value] of [['aerial','aerial','1'],['after','after','1'],['hopper','step','hopper'],['cutaway','step','section']]){
   const camera=go(source,'tbm-control.html',{linked:false,view});
   const yard=go(camera,'mallon-yard.html');
   assert.equal(yard.searchParams.get('layout'),'free');
   assert.equal(yard.searchParams.get(key),value);
   assert.equal(yard.searchParams.get('view'),key==='step'?'launch':'site');
   assert.equal(go(camera,'mallon-yard.html?view=allocation').searchParams.get('view'),'allocation')
 }
});

test('Wash and reuse links show North reference equipment without importing a South order',()=>{
 const camera=new URL('tbm-control.html?site=south&alignment=south&yardView=growth'+hash,base);
 for(const view of ['wash','products']){
   const u=go(camera,'mallon-yard.html?view='+view);
   assert.deepEqual(yardContext(u.searchParams),{south:false,choice:'central',linked:true});
   assert.equal(u.hash,'');
   assert.equal(u.searchParams.get('view'),view)
 }
 assert.equal(go(camera,'mallon-yard.html').hash,hash);
 const free=new URL('tbm-control.html?layout=free'+hash,base);
 assert.equal(go(free,'mallon-yard.html?view=wash').searchParams.get('layout'),'entry')
});

test('Studio returns to the source order without treating it as a shared route or sending quantities in the query',()=>{
 const yard=new URL('mallon-yard.html?site=south'+hash,base);
 const studio=go(yard,'tunnel-studio.html?service=excavate',{linked:true,view:'site'});
 assert.equal(studio.searchParams.get('service'),'excavate');
 assert.equal(studio.searchParams.get('alignment'),'south');
 assert.equal(studio.hash,'#yard='+hash.slice(1));
 assert.ok(!studio.search.includes('metres'));
 const back=go(studio,'mallon-yard.html');
 assert.equal(back.hash,hash);
 assert.equal(back.searchParams.get('site'),'south');
 assert.ok(!back.searchParams.has('service'));
 studio.hash='#local=1234567890123456';
 assert.equal(go(studio,'mallon-yard.html').hash,'')
});

test('Run the loop and the Studio header retain the same order when changing launch direction',t=>{
 const T=require('../public/three.min.js');
 const {launchPreview}=require('../public/mallon-preview.js');
 const {mallonRoute}=require('../public/mallon-route.js');
 const source=new URL('mallon-yard.html?layout=free&drive=reverse'+hash,base);
 const studio=go(source,'tunnel-studio.html?service=excavate',{linked:false,view:'launch'});
 const ui={studioMap:{href:studio.href}},before={document:global.document,location:global.location};
 t.after(()=>{for(const [key,v] of Object.entries(before))if(v===undefined)delete global[key];else global[key]=v});
 global.location=source;
 global.document={getElementById:id=>ui[id]??={dataset:{}},body:{classList:{toggle(){}}}};
 const route=mallonRoute(T,undefined,'central');
 const preview=launchPreview(T,{scene:new T.Scene(),route,alignment:'central',dirty(){},focus(){}});
 preview.reset({machines:1,bays:5},1,[0,0]);
 for(const drive of ['reverse','forward']){
   ui.heads.value=drive;
   preview.show(true);
   for(const link of [ui.studioMap,ui.toMap]){
     const back=go(new URL(link.href),'mallon-yard.html');
     assert.equal(back.searchParams.get('drive'),drive);
     assert.equal(back.searchParams.get('layout'),'free');
     assert.equal(back.searchParams.get('view'),'launch');
     assert.equal(back.hash,hash)
   }
 }
});
