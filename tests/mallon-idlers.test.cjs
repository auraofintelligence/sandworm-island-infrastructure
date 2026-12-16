const test=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {createTunnel}=require('../public/mallon-tunnel.js');
const {createTransfer}=require('../public/mallon-transfer.js');
const {linerOrder,design}=require('../public/mallon-production.js');
const {runSeparation}=require('../public/mallon-idlers.js');

const d=linerOrder({metres:3379,outSpeed:1.5},.9144),p=design(d);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,`${a} should equal ${b}`);

for(const [label,create] of [['Tunnel',createTunnel],['Transfer',createTransfer]]){
 test(label+' has three carry idlers per station and three return idlers on alternate stations',()=>{
   const view=create(T,d,p);
   const rollers=view.scene.getObjectByName('Suspended idlers');
   const stations=new Map();
   for(let i=0;i<rollers.count;i++){
     const matrix=new T.Matrix4();
     rollers.getMatrixAt(i,matrix);
     const {x,y,z}=new T.Vector3().setFromMatrixPosition(matrix);
     if(!stations.has(z))stations.set(z,[]);
     stations.get(z).push({x,y,i})
   }
   const rows=Array.from(stations.values());
   assert.ok(rows.length>3);
   for(const [i,row] of rows.entries()){
     assert.ok(row.length===3||row.length===6);
     if(i)assert.notEqual(row.length,rows[i-1].length);
     const middle=row.filter(r=>Math.abs(r.x)<.001).sort((a,b)=>b.y-a.y);
     assert.equal(middle.length,row.length/3);
     if(row.length===6)close(middle[0].y-middle[1].y,runSeparation)
   }
   const pair=rows.find(row=>row.length===6).filter(r=>Math.abs(r.x)<.001);
   view.update(.025);
   const rotation=pair.map(({i})=>{
     const matrix=new T.Matrix4();rollers.getMatrixAt(i,matrix);
     return matrix.elements[2]
   });
   assert.ok(Math.abs(rotation[0])>.001);
   close(rotation[0],-rotation[1]);
   const last=rollers.instanceMatrix.array.slice();
   view.update(.9,false);
   assert.deepEqual(rollers.instanceMatrix.array,last)
 })
}

test('Edge marks travel in opposite directions on two vertically stacked runs',()=>{
 const tunnel=createTunnel(T,d,p);
 const get=name=>tunnel.scene.getObjectByName(name);
 const top=get('Loaded belt'),bottom=get('Proposed return belt');
 assert.equal(top.geometry,bottom.geometry);
 assert.ok(top.position.y>bottom.position.y);
 close(top.position.y-bottom.position.y,runSeparation);
 tunnel.update(.2);
 close(get('Loaded edge').position.z,.3);
 close(get('Return edge').position.z,-.3);
 assert.equal(tunnel.side.name,'Two suspended runs')
});
