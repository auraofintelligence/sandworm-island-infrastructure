const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {gravityBank}=require('../public/gravity-bank.js');
const {bankCycle}=require('../public/gravity-dispatch.js');
const near=(a,b)=>assert.ok(Math.abs(a-b)<4e-6,a+' vs '+b);
const bounds=g=>new T.Box3().setFromObject(g);
const by=(g,n)=>g.getObjectByName(n);
const id=(lane,i)=>'Block '+String(4*lane+i+1).padStart(2,'0');

test('All numbered cassettes include their feet in the 2 m pitch and fit both shelves',()=>{
 const bank=gravityBank(T),model=bankCycle();
 for(const upper of [false,true]){
   if(upper){model.command('charge');bank.update(model.advance(1000))}
   bank.group.updateMatrixWorld(true);
   for(let l=0;l<6;l++)for(let n=0;n<4;n++){
     const b=bounds(by(bank.group,id(l,n)));
     near(b.max.x-b.min.x,3.1);near(b.max.y-b.min.y,2);near(b.max.z-b.min.z,3.1);
     near(b.min.x,(l-2.5)*3.8-1.55);
     near(b.min.y,upper?26-2*n:2*n);near(b.min.z,upper?-6.05:2.95)
   }
 }
 const restored=new T.ObjectLoader().parse(bank.group.toJSON());
 near(by(restored,'Block 24').position.y,20);
 assert.equal(by(restored,'Suspension lines').count,24)
});

test('Swept block and trolley envelopes stay clear of the tower and neighbours',()=>{
 const {group}=gravityBank(T);
 group.updateMatrixWorld(true);
 const members=root=>{
   const items=[];
   root.traverse(obj=>{
     if(!obj.isInstancedMesh)return;
     const m=new T.Matrix4();
     obj.geometry.computeBoundingBox();
     for(let i=0;i<obj.count;i++){
       obj.getMatrixAt(i,m);
       items.push(obj.geometry.boundingBox.clone().applyMatrix4(m.premultiply(obj.matrixWorld)))
     }
   });
   return items
 };
 const obstacles=['Storage tower','Raised storage','Overhead runway'].flatMap(name=>members(by(group,name)));
 for(let l=0;l<6;l++){
   const x=(l-2.5)*3.8,car=bounds(by(group,'Hoist '+(l+1)));
   assert.ok(car.min.x>x-1.9&&car.max.x<x+1.9&&car.min.y>31.4);
   const sweep=(bottom,front)=>new T.Box3(new T.Vector3(x-1.55,bottom,front),new T.Vector3(x+1.55,31.4,6.05)).expandByScalar(-.0001);
   // A single aggregate hoist box includes the gap between the wheels,
   // so sweep each individual part through the full 9 m traverse instead.
   const travel=members(by(group,'Hoist '+(l+1)));
   for(const member of travel){member.min.z-=9;member.expandByScalar(-.0001)}
   for(const volume of [sweep(0,2.95),sweep(20,-6.05),...travel]){
     for(const o of obstacles)if(volume.intersectsBox(o))assert.fail('Obstruction in lane '+l+' '+JSON.stringify(o))
   }
 }
});

test('All spreaders and ropes stay attached on charge and discharge',()=>{
 const {group,update}=gravityBank(T),model=bankCycle();
 model.command('cycle');
 const lines=by(group,'Suspension lines'),m=new T.Matrix4();
 let complete=false;
 for(let k=0;k<1500&&!complete;k++){
   const s=model.advance(.41);complete=s.complete;update(s);
   s.lanes.forEach(({blocks,hook,attached},l)=>{
     const h=by(group,'Spreader '+(l+1)),drive=by(group,'Hoist '+(l+1));
     near(h.position.z,drive.position.z);near(h.position.y,hook.y);
     for(let i=0;i<4;i++){
       const b=by(group,id(l,i));
       near(b.position.z,blocks[i].z);near(b.position.y,blocks[i].y);
       lines.getMatrixAt(l*4+i,m);
       near(m.elements[13]+m.elements[5]/2,drive.position.y);
       near(m.elements[13]-m.elements[5]/2,hook.y+.51);
       near(Math.abs(m.elements[14]-hook.z),1.04)
     }
     if(attached)assert.ok(blocks.some(b=>Math.abs(b.y+2-hook.y)<1e-6&&b.z===hook.z))
   })
 }
 assert.ok(complete)
});
