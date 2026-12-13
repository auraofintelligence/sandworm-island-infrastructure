'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {life}=require('../public/station-life.js');
const {traffic}=require('../public/junner-traffic.js');
const {at,sheet}=require('../public/junner-site.js');
const sc=sheet.scale;

// Render the real vehicle geometry without a GPU. Canvas is used only for shadows and bus text.
function setup(){
 const previous=globalThis.document;
 const noop=()=>{};
 const ctx={createRadialGradient:()=>({addColorStop:noop}),fillRect:noop,fillText:noop};
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
   const g=new T.Group(),kit=life(T),paths=[],people=[];
   const person=kit.addPerson;
   kit.addPerson=(...args)=>{const actor=person(...args);people.push(actor);return actor};
   const drive=traffic({T,g,life:kit,at,sc,top:205,path:(...a)=>paths.push(a),place:noop,stripe:noop,post:noop,patch:noop});
   const vehicles=g.children.filter(o=>o.children[0]?.isMesh&&!o.children[0]?.isInstancedMesh).map(o=>{
     const box=new T.Box3();
     for(const m of o.children)if(!m.material.transparent){
       m.updateMatrix();
       m.geometry.computeBoundingBox();
       box.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrix))
     }
     const length=Math.max(-box.min.x,box.max.x),width=Math.max(-box.min.z,box.max.z);
     assert.ok(length>2&&width>1);
     return {o,length,width}
   });
   return {drive,paths,people,parked:vehicles.filter(b=>!b.o.userData.dynamic).map(pose),moving:vehicles.filter(b=>b.o.userData.dynamic)}
 }finally{
   if(previous===undefined)delete globalThis.document;
   else globalThis.document=previous
 }
}
function pose(b){
 const {o}=b;
 b.x=o.position.x;b.z=o.position.z;
 b.u=Math.cos(o.rotation.y);b.v=-Math.sin(o.rotation.y);
 return b
}
function where(b){return '('+Math.round(sheet.u+b.z*sc)+', '+Math.round(sheet.v-b.x*sc)+')'}
function separate(a,b,clearance){
 const x=b.x-a.x,z=b.z-a.z;
 if(x*x+z*z>196)return;
 const c=Math.abs(a.u*b.u+a.v*b.v),s=Math.abs(a.u*b.v-a.v*b.u);
 if(Math.abs(x*a.u+z*a.v)>a.length+c*b.length+s*b.width+clearance)return;
 if(Math.abs(x*a.v-z*a.u)>a.width+s*b.length+c*b.width+clearance)return;
 if(Math.abs(x*b.u+z*b.v)>b.length+c*a.length+s*a.width+clearance)return;
 if(Math.abs(x*b.v-z*b.u)>b.width+s*a.length+c*a.width+clearance)return;
 assert.fail('Vehicle clearance at sheet coordinates '+where(a)+' and '+where(b)+' is below '+clearance+' m')
}

test('Junner Street bays lie outside both travel lanes and parked vehicles stay clear of each other',()=>{
 const {parked,paths}=setup();
 assert.ok(parked.length>65);
 for(let i=0;i<parked.length;i++)for(let j=i+1;j<parked.length;j++)separate(parked[i],parked[j],.03);
 const [line,,width]=paths[0];
 const road=new T.CatmullRomCurve3(line.map(([u,v])=>{const [x,z]=at(u,v);return new T.Vector3(x,0,z)}));
 assert.equal(width,8);
 let count=0;
 for(const b of parked){
   if(b.x<at(0,452)[0])continue;
   count++;
   for(let i=0;i<=1024;i++){
     const p=road.getPoint(i/1024),x=p.x-b.x,z=p.z-b.z;
     const dx=Math.max(0,Math.abs(x*b.u+z*b.v)-b.length),dz=Math.max(0,Math.abs(x*b.v-z*b.u)-b.width);
     if(Math.hypot(dx,dz)<width/2+.08)assert.fail('Car in Junner Street lane at '+where(b))
   }
 }
 assert.equal(count,5)
});
test('Cars and bus clear every parked and moving vehicle throughout a full Junner Street circuit',()=>{
 const {drive,parked,moving,people}=setup();
 assert.ok(drive.period>50&&moving.length>=5&&moving.some(o=>o.length>5));
 const steps=Math.ceil(drive.period*100),dt=drive.period/steps;
 assert.equal(people.length,2);
 let stopped=0;
 const previous=new Map(),stop=at(1147,725),crossings=[at(1052,474),at(1076,751)];
 function walker(a,t){
   const cycle=a.duration+a.pause;
   const k=(t+a.delay)%(cycle*2);
   let u=Math.min(1,(k%cycle)/a.duration);
   if(k>=cycle)u=1-u;
   return {x:a.x+u*a.dx,z:a.z+u*a.dz,u:1,v:0,length:.84,width:.84}
 }
 for(let i=0;i<=steps;i++){
   const t=i*dt;
   drive(t);
   const walkers=people.map(a=>walker(a,t));
   for(const a of walkers)for(const b of parked)separate(a,b,.12);
   for(let j=0;j<moving.length;j++){
     const a=pose(moving[j]);
     if(!a.o.visible){previous.delete(a);continue}
     const last=previous.get(a);
     if(last){
       const speed=Math.hypot(a.x-last.x,a.z-last.z)/dt;
       assert.ok(speed<6.2,'No jump in speed on the loop');
       for(const [x,z] of crossings)if(Math.hypot(a.x-x,a.z-z)<6.3)assert.ok(speed<1.6,'Walk past crossings');
       if(a.length>5&&Math.hypot(a.x-stop[0],a.z-stop[1])<.7&&speed<.01)stopped+=dt;
     }
     previous.set(a,{x:a.x,z:a.z});
     for(const b of walkers)separate(a,b,.12);
     for(const b of parked)separate(a,b,.12);
     for(let k=0;k<j;k++)if(moving[k].o.visible)separate(a,moving[k],.12)
   }
 }
 assert.ok(stopped>5.95&&stopped<6.1,'Bus stops at the shelter for six seconds');
});
