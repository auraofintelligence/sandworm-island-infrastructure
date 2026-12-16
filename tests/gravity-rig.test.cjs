const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {gravityRig}=require('../public/gravity-rig.js');
const near=(x,y,tol=1e-6)=>assert.ok(Math.abs(x-y)<=tol,x+' vs '+y);
const bounds=o=>new T.Box3().setFromObject(o);
function boxes(root){
 const out=[],matrix=new T.Matrix4();
 root.traverse(obj=>{
   if(!obj.isMesh)return;
   const geo=obj.geometry;geo.computeBoundingBox();
   if(obj.isInstancedMesh){
     for(let i=0;i<obj.count;i++){
       obj.getMatrixAt(i,matrix);matrix.premultiply(obj.matrixWorld);
       out.push(geo.boundingBox.clone().applyMatrix4(matrix))
     }
   }else out.push(geo.boundingBox.clone().applyMatrix4(obj.matrixWorld))
 });
 return out
}

test('The whole cage and its rollers clear the tower and the buffer pads over 20 m',()=>{
 const {group,update}=gravityRig(T);
 const carriage=group.getObjectByName('Ballast cage');
 const check=fraction=>{update({fraction});group.updateMatrixWorld(true);return bounds(carriage)};
 const low=check(-1),high=check(2);
 near(low.min.y,1.12);near(high.min.y-low.min.y,20);
 near(high.max.y,25.76);
 const swept=low.clone().union(high).expandByScalar(-1e-5);
 for(const name of ['Braced headframe','Machine deck','Motor and generator']){
   const fixed=boxes(group.getObjectByName(name));
   if(name==='Machine deck')assert.ok(fixed.some(b=>Math.abs(b.max.y-low.min.y)<1e-5),'no contact at rest');
   for(const box of fixed)assert.ok(!box.intersectsBox(swept),name+' in cage path '+JSON.stringify(box))
 }
});

test('Both cables end at the lifting eyes and pay onto the driven drums, including reverse travel',()=>{
 const {group,update}=gravityRig(T);
 const named=n=>group.getObjectsByProperty('name',n);
 const [cage]=named('Ballast cage'),[shaft]=named('Winding drums'),[fan]=named('Motor rotor');
 const falls=named('Lift rope'),upper=named('Lift sheave'),lower=named('Return sheave'),coils=named('Cable on drum');
 for(const pair of [falls,upper,lower,coils])assert.equal(pair.length,2);
 const radius=1.15,lead=.144/(Math.PI*2),pitchRadius=Math.hypot(radius,lead);
 const rest=coils[0].count;
 for(const f of [0,.05,.45,.9,1,.72,.15,0]){
   update({fraction:f,mode:f>.9?'discharge':'charge',velocity:1});
   const lift=f*20;
   near(shaft.rotation.z*pitchRadius,lift);
   near(shaft.position.z,lead*shaft.rotation.z);
   near(shaft.rotation.z,fan.rotation.z);
   for(const [i,rope] of falls.entries()){
     near(rope.position.y-rope.scale.y/2,cage.position.y+2.64);
     near(rope.position.y+rope.scale.y/2,upper[i].position.y);
     near(rope.position.x,upper[i].position.x-1);
     near(rope.position.z,upper[i].position.z);near(rope.position.z,lower[i].position.z);
     near(upper[i].position.y+1,lower[i].position.y+.83);
     near(upper[i].rotation.z,-lift);near(lower[i].rotation.z*.83,-lift);
     // One turn has 52 short visible cable segments.
     near((coils[i].count-rest)*Math.PI*2*pitchRadius/52,lift,.071)
   }
 }
});

test('The paused stand has no flow markers and can be saved at a chosen elevation',()=>{
 const {group,update}=gravityRig(T);
 const state={fraction:.63,mass:25,height:38},flow=group.getObjectByName('Cable flow');
 update({...state,velocity:1,mode:'charge'});
 assert.ok(flow.count>0);const charge=flow.material.color.getHex();
 update({...state,velocity:-1,mode:'discharge'});
 assert.notEqual(flow.material.color.getHex(),charge);
 update({...state,velocity:0,mode:'hold'});
 assert.equal(flow.count,0);
 group.updateMatrixWorld(true);
 const restored=new T.ObjectLoader().parse(group.toJSON());
 const span=bounds(restored);
 near(span.min.y,0);near(span.max.y,30.395);
 near(restored.getObjectByName('Ballast cage').position.y,3.1+20*state.fraction);
 assert.ok(restored.getObjectByName('Recovered sand').geometry.attributes.position.count>0)
});
