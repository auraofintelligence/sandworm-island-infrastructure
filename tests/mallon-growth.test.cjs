const test=require('node:test');
const assert=require('node:assert/strict');
const {chapters,registerLine,scaleNote,tour}=require('../public/mallon-tour.js');
const {rooms,office}=require('../public/mallon-office.js');
const T=require('../public/three.min.js');

const cfg={bays:5,machines:1,metres:200,diameter:4};
const plan={width:1,rings:200,pieces:6};

test('Growth follows the ferry, site, supply, launch and reinvestment using the current order',()=>{
 const steps=chapters(cfg,plan);
 assert.deepEqual(steps.map(s=>s.view),['site','office','cure','shed','launch','products','yard']);
 for(const [i,s] of steps.entries()){
   for(const key of ['why','ideal','money','motion'])assert.ok(s[key].length>20);
   assert.doesNotMatch(scaleNote(i,cfg,plan,true),/NaN|undefined/);
 }
 assert.match(scaleNote(0,cfg,plan,true),/12,025/);
 assert.match(scaleNote(0,cfg,plan,false),/45,850/);
 assert.match(scaleNote(2,cfg,plan,true),/1,200/);
 assert.match(scaleNote(5,cfg,plan,true),/2,513/);
 assert.match(steps[6].money,/Sovereign Wealth Fund/);
});

test('The journey reports only settled cash, split by scope, principal and fund earnings',()=>{
 const row=(kind,amount,scope='proof',stage='settled')=>({id:kind+amount,kind,scope,amount,stage,date:'2025-01-01',label:kind,source:kind+amount});
 const entries=[row('sale',9600),row('funding',97200,'proof','proposed'),row('cost',1300),row('sale',5500,'coast'),row('principal',1000),row('distribution',1200)];
 const proof=registerLine('proof',entries);
 assert.match(proof,/96\.00 in.*13\.00 spent/);
 assert.doesNotMatch(proof,/972|55\.00/);
 assert.match(registerLine('general',entries),/10\.00 repaid.*12\.00 earnings/);
 assert.match(registerLine('coast',[]),/No entries/);
});

test('The 3D prefab has finite geometry through all camera stops and handovers',t=>{
 const labels=[];
 const ctx={beginPath(){},lineTo(){},stroke(){},fillRect(){},fillText(text){labels.push(text)}};
 globalThis.document={createElement(){return {getContext(){return ctx}}}};t.after(()=>delete globalThis.document);
 const base=office(T,new T.Group(),{x:37,z:-33,width:16,depth:11},'MALLON SOUTH');
 for(const room of Object.keys(rooms)){
   base.show(room);
   assert.ok(base.camera(room).every(Number.isFinite));
   for(const time of [0,358,360,839,840,1319,1320,525599]){
     const state=base.update(time,{plan,done:5,active:[]},cfg);
     assert.ok(state.day>=1&&state.day<=365);
     base.root.updateMatrixWorld(true);
     base.root.traverseVisible(obj=>assert.ok(obj.matrixWorld.elements.every(Number.isFinite)));
   }
 }
 for(const shift of ['DAY','EVENING','NIGHT'])assert.ok(labels.some(s=>String(s).includes('MALLON SOUTH')&&s.includes(shift+' WATCH')));
});

test('South growth can pause, resume, visit the compact process and restart without skipping chapters',t=>{
 const controls={};
 const el=()=>({setAttribute(){},children:[],append(node){this.children.push(node)}});
 const byId=id=>controls[id]??=el();
 for(const [key,value] of Object.entries({
   document:{body:{classList:{toggle(){}}},getElementById:byId,createElement:el},
   window:{addEventListener(){}},matchMedia:()=>({matches:false})
 })){
   globalThis[key]=value;t.after(()=>delete globalThis[key])
 }
 let view;
 const focus=key=>{view=key;v.show(key,cfg,plan,true,false)};
 const v=tour(new URLSearchParams(),focus,()=>{});
 focus('growth');
 controls.autoTour.onclick();
 v.tick(7);controls.autoTour.onclick();v.tick(10);
 assert.equal(v.seconds,7);
 controls.autoTour.onclick();v.tick(8);
 assert.equal(v.chapter,1);
 for(let i=0;i<4;i++)v.tick(15);
 assert.equal(v.chapter,5);
 assert.match(controls.explore.href,/view=products/);
 controls.visit.onclick();assert.equal(view,'batch');
 focus('growth');controls.nextStop.onclick();
 assert.equal(v.chapter,6);
 controls.autoTour.onclick();assert.equal(v.chapter,0);
 for(let i=0;i<9;i++)v.tick(15);
 assert.equal(v.chapter,6);assert.equal(controls.autoTour.textContent,'Replay');
});

test('The placement outline follows the selected building or tilted launch even while a conflict holds the model',()=>{
 const {grounds}=require('../public/mallon-grounds.js');
 const assembly=new T.Group();
 const pad={x:14,z:20,w:55,d:12,angle:.27};
 const launch={mappedPad:{x:0,z:0,turn:0},footprints:[pad]};
 const plot={x:10,z:-11,width:16,depth:11};
 const campus={office:plot,occupied:[plot]};
 const g=grounds(T,assembly,campus,launch,{path:[{x:0,z:0},{x:4,z:5}]},[0,0],true);
 g.highlight('launch',[pad.x,pad.z],true);
 const [outline,spare,point]=assembly.children.find(o=>o.children.some(c=>c.isLineLoop)).children;
 assert.equal(outline.rotation.y,pad.angle);assert.equal(outline.scale.x,55);
 assert.equal(outline.material.color.getHex(),0xff5748);
 assert.equal(spare.visible,false);assert.equal(point.position.x,pad.x);
 g.highlight('office',[plot.x,plot.z]);
 assert.equal(outline.rotation.y,0);assert.equal(outline.position.z,plot.z);
 assert.equal(outline.scale.x,16);assert.equal(outline.scale.z,11);
 g.highlight(false);assert.equal(outline.parent.visible,false);
});
