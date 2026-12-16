const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {createLaunch}=require('../public/mallon-launch.js');
const {entryVolume,hopperBalance,hopperCapacity}=require('../public/mallon-spoil.js');

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b);

test('Recovery accounts only for the portion of the bore below grade',()=>{
 const bore={radius:2.5,start:36,end:46};
 for(const [h,f] of [[2.5,0],[0,.5],[-2.5,1]]){
   close(entryVolume(bore,()=>({h,c:1})),f*Math.PI*2.5**2*10)
 }
 close(entryVolume(bore,()=>({h:0,c:.8})),Math.PI*2.5**2*5/.8);
 close(hopperCapacity,3.6*2.65*.95*(1+(1+.25+.25**2)/3))
});

test('The hopper buffers the belt and meters its contents without losing material',()=>{
 let previous=0,opened=false,closed=false;
 for(let n=0;n<950;n++){
   const state=hopperBalance(n*.1,30);
   const {cut,inTransit,hopper,capacity,removed,open}=state;
   close(cut,hopper+inTransit+removed);
   if(cut<=2.1){close(hopper,0);close(removed,0)}
   assert.ok(removed>=previous-1e-6&&hopper>=0&&hopper<=capacity*.85);
   if(open)opened=true;
   if(opened&&!open)closed=true;
   previous=removed
 }
 assert.ok(opened&&closed);
});

test('Launch brings the belt online behind the moving tail and delivers visible sand to the hopper',()=>{
 for(const diameter of [4.2672,5,6]){
   const m=createLaunch(T,{diameter,inner:3.6576,outer:4.1148,width:.9144});
   const find=name=>m.group.getObjectByName(name);
   const bed=find('Extendible spoil conveyor'),load=find('Hopper contents');
   const stream=find('Sand on the belts and in free fall'),gate=find('Metering gate');
   const poses=new Map();
   for(const t of [0,.45,.6,.66,.70,.72,.81,.9,1]){
     m.update(t);m.group.updateMatrixWorld(true);
     const {cut,hopper,capacity,removed,inTransit,open}=m.spoil;
     close(cut,inTransit+hopper+removed);
     assert.equal(m.cutOpen,cut>0);
     assert.equal(load.visible,hopper>1e-5);
     assert.equal(gate.position.x<0,open);
     assert.equal(stream.count>0,cut>.07*7.88*2.0574);
     if(!cut){
       assert.equal(bed.visible,false);
       assert.equal(find('Wet spoil').count,0);
       assert.equal(hopper+removed,0);
     }else{
       assert.equal(bed.visible,true);
       const tail=new T.Box3().setFromObject(find('Power gantry'));
       const aisle=new T.Box3(new T.Vector3(-28,.533,-1.6),new T.Vector3(0,3.833,1.6));
       for(const set of bed.children){
         assert.ok(set.count<=set.instanceMatrix.count);
         set.geometry.computeBoundingBox();
         for(let i=0;i<set.count;i++){
           const matrix=new T.Matrix4();set.getMatrixAt(i,matrix);matrix.premultiply(set.matrixWorld);
           const box=set.geometry.boundingBox.clone().applyMatrix4(matrix);
           if(set!==stream){
             assert.ok(box.min.x>tail.max.x,'The extension stays beyond the trailing bogie');
           }
           assert.ok(!box.intersectsBox(aisle),'The loaded vehicle can travel below both the conveyor and its sand')
         }
       }
     }
     if(t===.66)assert.equal(hopper,0);
     if(t>=.72){
       assert.ok(hopper>0&&hopper<capacity);
       const p=new T.Matrix4();
       const falling=Array.from({length:stream.count},(_,i)=>{
         stream.getMatrixAt(i,p);return new T.Vector3().setFromMatrixPosition(p)
       }).some(v=>v.z>3.2&&v.z<4&&Math.abs(v.x+9)<.24&&v.y>2.75);
       assert.ok(falling,'A free stream lands inside the open bin')
     }
     poses.set(t,{...m.spoil})
   }
   assert.ok(m.spoil.removed>0);
   for(const t of [...poses.keys()].reverse()){
     m.update(t);assert.deepEqual(m.spoil,poses.get(t))
   }
 }
});
