const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {createLaunch}=require('../public/mallon-launch.js');
const {launchPreview}=require('../public/mallon-preview.js');
const {sandView}=require('../public/mallon-sand-view.js');
const {gumpiLoop}=require('../public/straddie-start.js');
const {mallonRoute,mallonDatum}=require('../public/mallon-route.js');

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,a+' != '+b);
const layer=7;

test('Side profile starts at grade, follows the actual floor and the cutter, and rewinds to undisturbed sand',()=>{
 for(const diameter of [4.2672,5,6]){
   const m=createLaunch(T,{diameter,inner:3.6576,outer:4.1148});
   const get=name=>m.group.getObjectByName(name);
   const nose=get('Cutter cassette'),belt=get('Short machine belt');
   assert.equal(get('Launch side section'),undefined);
   m.setSection(true);
   const section=get('Launch side section'),face=get('Exposed sand profile');
   const grains=get('Cutting face sand'),lid=get('Soil over the crown');
   assert.ok(section.visible&&face.layers.isEnabled(layer)&&!face.layers.isEnabled(0));
   assert.ok(belt.layers.isEnabled(layer)&&belt.layers.isEnabled(0));
   const {position,uv}=face.geometry.attributes;
   const expected=new Map();
   for(const t of [0,.41,.6,.65,.72,.87,1,.87,.72,.65,.6,.41,0]){
     m.update(t);
     const {start,end,radius,axis,bendEnd,curveRadius}=m.cut;
     assert.equal(get('Lining section edges').count,2*m.rings);
     get('Bridge hoist').traverse(o=>{if(o.isMesh)assert.ok(!o.material.clippingPlanes)});
     const row=6;
     let deepest=0;
     for(let j=0;j<position.count;j+=row){
       const x=-position.getX(j),y=position.getY(j);
       assert.ok(Number.isFinite(y)&&Number.isFinite(x));
       close(uv.getX(j),-x/12);
       close(uv.getY(j),1+y/12);
       if(y<-.00001)assert.ok(x>=start-.00001&&x<=end+.00001,'No opening ahead or before first contact');
       if(j>0&&j<position.count-4*row){
         const dx=x-30,c=Math.sqrt(1-(Math.min(dx,bendEnd)/curveRadius)**2);
         const h=axis-curveRadius*(1-c)-Math.max(0,dx-bendEnd)*Math.tan(1/3);
         close(y,Math.min(0,h-radius/c))
       }
       deepest=Math.min(deepest,y)
     }
     const measured=[deepest,grains.count,lid.visible,Array.from(grains.instanceMatrix.array.slice(0,16*grains.count))];
     if(expected.has(t))assert.deepEqual(measured,expected.get(t));
     else expected.set(t,measured);
     if(t<=.6){
       assert.equal(grains.count,0);close(deepest,0);assert.ok(!lid.visible)
     }else{
       assert.ok(deepest<0&&grains.count>0);
       assert.ok(end>start);
       close(position.getX(position.count-4*row),-end)
     }
     if(t===1)assert.equal(lid.visible,diameter<6)
   }
   m.setSection(false);
   assert.equal(get('Cutter cassette'),nose);
   assert.equal(get('Short machine belt'),belt);
   assert.ok(!section.visible);
   m.group.traverseVisible(o=>{if(o.isMesh)assert.ok(!o.material.clippingPlanes)});
 }
});

test('Both yards use the active first machine, yaw and slider without restarting the launch or moving the pad',t=>{
 const before={document:global.document,location:global.location};
 t.after(()=>{for(const [key,v] of Object.entries(before))if(v===undefined)delete global[key];else global[key]=v});
 for(const south of [false,true])for(const drive of ['forward','reverse']){
   const ui={},scene=new T.Scene();
   global.location={search:'?view=launch&drive='+drive};
   global.document={getElementById:id=>ui[id]??={dataset:{}},body:{classList:{toggle(){}}}};
   const route=mallonRoute(T,gumpiLoop(),'original'),mapped=mallonDatum(T,route,south);
   const p=launchPreview(T,{scene,south,route,mapped,dirty(){},focus(){}});
   p.reset({machines:1,bays:5},1,[0,0]);p.cue(.72);p.show(true);
   const machine=scene.children[0],nose=machine.getObjectByName('Cutter cassette');
   const start=nose.getWorldPosition(new T.Vector3()),stock={...p.spoil};
   p.setSection(true);
   assert.ok(p.section);assert.equal(p.progress,.72);
   assert.deepEqual(stock,p.spoil);
   assert.ok(nose.getWorldPosition(new T.Vector3()).distanceTo(start)<1e-7);
   assert.ok(nose.children[0].layers.isEnabled(layer));
   assert.ok(!scene.children[1]?.getObjectByName('Cutter cassette')?.layers.isEnabled(layer));
   for(const step of [410,660,890,1000]){
     ui.dive.value=step;ui.dive.oninput();
     close(p.progress,step/1000);
     const [x,y,z,yaw,tilt,size]=p.camera();
     close(yaw,p.pad.turn);assert.ok(tilt<.09);
     const centre=machine.worldToLocal(new T.Vector3(x,y,z));
     close(centre.z,0);
     assert.ok(Math.abs(centre.x-nose.position.x)+1<size/2);
     const tail=machine.getObjectByName('Power gantry chassis');
     assert.ok(Math.abs(centre.x-tail.position.x)+5.2<size/2);
     const material=machine.getObjectByName('Excavated ground').children[0].material;
     const plane=material.clippingPlanes[0];
     const side=z=>plane.distanceToPoint(machine.localToWorld(new T.Vector3(-40,-1,z)));
     assert.ok(side(2)<0&&side(-2)>0,'Near wall is cut on the mapped yaw')
   }
   p.show(false,true,1);
   assert.equal(p.section,false);
   assert.ok(!machine.getObjectByName('Launch side section').visible)
 }
});


test('Every rear wheel pair has a tilted crosshead seated on a full-width saddle as it crosses the first ring',()=>{
 for(const cfg of [{diameter:4.2672},{diameter:5,inner:3.6576,outer:4.1148},{diameter:6}]){
   const m=createLaunch(T,cfg),parts=name=>m.group.children.filter(o=>o.name===name);
   const feet=parts('Saddle pads'),heads=parts('Bogie crossheads'),bases=parts('Curved launch saddle');
   assert.equal(feet.length,8);
   for(const t of [.41,.81,.91,.927,.937,.939,.942,.97,.99,1]){
     m.update(t);
     for(const [i,foot] of feet.entries()){
       const head=heads[i],base=bases[i];
       assert.ok(foot.visible&&head.visible&&base.visible);
       close(foot.rotation.z,head.rotation.z);
       close(foot.position.x,head.position.x);
       const room=(head.position.y-foot.position.y)*Math.cos(head.rotation.z);
       assert.ok(room>head.scale.y+foot.scale.y,'Bearing plates do not cross');
       const v=base.geometry.attributes.position;
       for(let k=0;k<v.count;k+=4){
         assert.ok(v.getY(k)<v.getY(k+3)&&v.getY(k+1)<v.getY(k+2));
         close((v.getY(k+2)+v.getY(k+3))/2,foot.position.y);
         close(v.getY(k+2)-v.getY(k+3),.34*Math.tan(foot.rotation.z))
       }
     }
   }
 }
});

test('Side cutaway and Follow sand preserve the paused launch and give a hint for the active view',t=>{
 const before={document:global.document,location:global.location,matchMedia:global.matchMedia};
 t.after(()=>{for(const [key,v] of Object.entries(before))if(v===undefined)delete global[key];else global[key]=v});
 const ui={},scene=new T.Scene(),south=true;
 global.location={search:'?view=launch&drive=forward'};
 global.matchMedia=()=>({matches:true});
 global.document={
   getElementById:id=>ui[id]??={
     dataset:{},setAttribute(key,value){this[key]=value},
     addEventListener(event,callback){this.capture=callback},
     click(){this.capture?.();this.onclick()}
   },
   body:{classList:{toggle(){}}}
 };
 const route=mallonRoute(T,gumpiLoop(),'south'),mapped=mallonDatum(T,route,south);
 const focus=()=>launch.show(true);
 const launch=launchPreview(T,{scene,south,route,mapped,dirty(){},focus});
 const lens=sandView({launch,focus,embedded:false});
 launch.reset({machines:1,bays:5},1,[0,0]);focus();
 for(const step of [160,500,660,830,1000]){
   ui.dive.value=step;ui.dive.oninput();
   const stock={...launch.spoil};
   const check=()=>{
     lens.update();
     assert.equal(launch.playing,false);
     assert.equal(launch.progress,step/1000);
     assert.deepEqual(launch.spoil,stock)
   };
   ui.sideLaunch.click();check();
   assert.ok(launch.section&&!lens.active);
   assert.match(lens.hint(),/^Side cutaway/);
   assert.equal(ui.sideLaunch.textContent,'Yard view');
   ui.watchSand.click();check();
   assert.ok(!launch.section&&lens.active&&!ui.sandStock.hidden);
   assert.match(lens.hint(),/^Follow sand/);
   assert.equal(ui.watchSand.textContent,'Follow cutter');
   if(!stock.cut)assert.match(lens.hint(),/wait/);
   if(stock.open)assert.match(lens.hint(),/gate is open/);
   ui.sideLaunch.click();check();
   assert.ok(launch.section&&!lens.active&&ui.sandStock.hidden);
   ui.sideLaunch.click();check();
   assert.match(lens.hint(),/^Assembly/);
 }
 // Explicit deep links may select a useful starting point, and respect
 // reduced motion. Active playback survives an ordinary lens switch.
 lens.start(true);assert.equal(launch.progress,.66);assert.ok(!launch.playing);
 lens.section(true);assert.equal(launch.progress,.5);assert.ok(!launch.playing);
 ui.roll.click();launch.tick(2);
 const moving=launch.progress;
 ui.watchSand.click();
 assert.ok(launch.playing&&lens.active);
 assert.equal(launch.progress,moving)
});
