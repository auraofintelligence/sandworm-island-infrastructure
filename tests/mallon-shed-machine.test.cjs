const test=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {parkedTBM}=require('../public/garden-machine.js');
const {shedMachine}=require('../public/mallon-shed-machine.js');
const {workshop,workshopSite,apron}=require('../public/mallon-workshop.js');
const {southSite,spine}=require('../public/mallon-layout.js');
const {comparison,pattern}=require('../public/mallon-production.js');
const {linerKit}=require('../public/mallon-liners.js');

const box=node=>new T.Box3().setFromObject(node);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' versus '+b);

test('The parts shop fits beside every South pilot while rejecting North-only placements',()=>{
 const [x,z]=southSite.hub;
 for(let banks=1;banks<=southSite.maxBays;banks++){
   const site=workshopSite(x,z,banks,false,southSite);
   assert.ok(site);
   assert.ok(southSite.fits(x+site.dx,z+site.dz,apron.width/2,apron.depth/2));
   close(Math.abs(site.dz),(spine(banks).height+apron.depth)/2)
 }
 assert.ok(workshopSite(-70,-82,5));
 assert.equal(workshopSite(-70,-82,5,false,southSite),null)
});

test('Five inspection groups restore the current Tandem train at full size without a second machine or display bed',()=>{
 const reference=parkedTBM(T,'tandem'),jig=shedMachine(T);
 reference.remove(reference.getObjectByName('Display bed'));
 const {model}=jig,offset=new T.Matrix4().makeTranslation(...model.position.toArray());
 assert.equal(model.getObjectByName('Display bed'),undefined);
 assert.equal(model.children.length,5);
 const count=o=>{let n=0;o.traverse(m=>{if(m.isMesh)n+=m.count??1});return n};
 assert.equal(count(model),count(reference));
 for(const s of [0,.5,1,.25,0]){
   const {length}=jig.pose(s,2);
   model.updateMatrixWorld(true);
   const bounds=box(model);
   close(bounds.max.x-bounds.min.x,length);
   close(bounds.max.x,-bounds.min.x);
   if(s===0)for(const name of ['Cutterhead · rollerCross','Fixed pressure sensors','Thrust sleeves',
     'Thrust rings','Pickup shoe','Overhead transfer frame','Hydraulic gantry','Pumps','Power gantry','Short return']){
     const target=box(reference.getObjectByName(name)).applyMatrix4(offset);
     const actual=box(model.getObjectByName(name));
     close(actual.min.distanceTo(target.min),0);
     close(actual.max.distanceTo(target.max),0)
   }
 }
});

test('The module bench replaces stock only during inspection and clears the hoist and roof',t=>{
 for(const banks of [1,2])assert.ok(workshopSite(-70,-16,banks));
 const old=global.document;
 global.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})};
 t.after(()=>{if(old===undefined)delete global.document;else global.document=old});
 const d={...comparison(),diameter:4.2672,linerTrial:true};
 const p={parts:pattern(d),thickness:(d.outer-d.inner)/2,width:.914178};
 const root=new T.Group(),lab=workshop(T,root,{dx:0,dz:0,sign:1},d,p,linerKit(T,d,p));
 const find=name=>root.getObjectByName(name),machine=find('Tandem rings'),tent=find('Fabrication tent');
 const stock=find('Fabrication stock');
 for(const s of [0,.25,.5,.75,1])for(let i=0;i<5;i++){
   lab.pose('shed',s,true,'empty',1,0,i);
   root.updateMatrixWorld(true);
   const crane=box(find('Assembly hoist')),body=box(machine);
   assert.ok(tent.visible&&machine.visible&&!stock.visible);
   assert.ok(body.min.x>-18&&body.max.x<18&&body.min.z>-9&&body.max.z<-3);
   assert.ok(crane.min.x>-18.25&&crane.max.x<18.25);
   assert.ok(crane.min.y>body.max.y+.5);
   const edge=Math.max(Math.abs(crane.min.z+6),Math.abs(crane.max.z+6));
   assert.ok(crane.max.y<6.6+4.45*Math.sqrt(1-(edge/9)**2)-.1);
   const cutter=box(find('Cutterhead · rollerCross')).getCenter(new T.Vector3()).x;
   close(lab.cameras.cutter[0],cutter);
   if(i===0)close(find('Assembly hoist').position.x,cutter)
 }
 lab.pose('yard',1,true,'empty',1,0);
 assert.ok(!tent.visible&&!machine.visible&&stock.visible);
 assert.ok(machine.children.every(m=>m.position.x===0));
 assert.match(lab.machineLabel,/Tandem rings.*25\.9 m/)
});
