const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {office,rooms,prefab}=require('../public/mallon-office.js');
const {operator,shifts}=require('../public/mallon-shifts.js');
const {staffEntry}=require('../public/mallon-modules.js');
const {scaleNote}=require('../public/mallon-tour.js');

const plot={x:37,z:-33,width:16,depth:11};
function build(t){
 const labels=[];
 const ctx={beginPath(){},lineTo(){},stroke(){},fillRect(){},fillText(s){labels.push(s)}};
 global.document={createElement(){return {getContext:()=>ctx}}};
 t.after(()=>delete global.document);
 const base=office(T,new T.Group(),plot);
 return {...base,labels}
}
const near=(a,b)=>assert.ok(Math.abs(a-b)<.00001,a+' vs '+b);
const bounds=o=>new T.Box3().setFromObject(o);
const size=o=>bounds(o).getSize(new T.Vector3());
function instances(g){
 const mesh=g.children[0],m=new T.Matrix4();
 mesh.geometry.computeBoundingBox();
 return Array.from({length:mesh.count},(_,i)=>{
   mesh.getMatrixAt(i,m);
   return mesh.geometry.boundingBox.clone().applyMatrix4(m)
 })
}

test('Three standard container widths fit the reserved pad and leave the landing in place',t=>{
 const {root,labels}=build(t);
 root.updateMatrixWorld();
 const decks=root.getObjectByName('Three parallel 40 ft floors');
 const boxes=instances(decks);
 assert.equal(boxes.length,3);
 for(const [i,b] of boxes.entries()){
   const s=b.getSize(new T.Vector3());
   near(s.x,12.192);near(s.z,2.438);
   if(i)near(boxes[i-1].max.z,b.min.z)
 }
 const roof=root.getObjectByName('Flat roof');
 near(size(roof).x,prefab.length);near(size(roof).z,7.314);
 near(bounds(roof).max.y-bounds(decks).min.y,2.591);
 near(bounds(decks).max.z,plot.z+3.21);
 const all=bounds(root);
 near(all.min.z,plot.z-5.5);near(all.max.z,plot.z+5.5);
 near(all.min.x,plot.x-8);near(all.max.x,plot.x+8);
 assert.ok(labels.filter(s=>s.includes('2.438 m')).length>=6);
 assert.match(scaleNote(1,{metres:200,diameter:4},{pieces:6,rings:200},false),/12\.192 × 7\.314 m · 89\.17 m²/);
});

test('Each console has a separate 1.20 × 0.65 m top aligned with its operator',t=>{
 const {root,show,labels}=build(t);
 show('plan');
 assert.equal(root.getObjectByName('Office dimensions').visible,true);
 assert.ok(labels.some(s=>s.includes('1.20 × 0.65 m')));
 const tops=instances(root.getObjectByName('Three 1200 × 650 mm desktops'));
 assert.equal(tops.length,3);
 for(const [i,b] of tops.entries()){
   const s=b.getSize(new T.Vector3());
   near(s.x,1.2);near(s.z,.65);near(b.max.y,.743);
   near(b.getCenter(new T.Vector3()).x,shifts[i].desk);
   near(b.max.z,-1.217);
   if(i)assert.ok(b.min.x-tops[i-1].max.x>.33)
 }
 show('handover');
 assert.equal(root.getObjectByName('Office dimensions').visible,false);
 assert.equal(root.getObjectByName('Check-in').visible,true);
});

test('Private rooms have real fittings in the plan, opaque walls and doors, and no interior camera',t=>{
 const {root,show,protectPrivacy,labels,camera}=build(t);
 root.updateMatrixWorld();
 assert.equal(rooms.change[0],'Staff entrance');
 assert.ok(labels.includes('STAFF ONLY'));
 const closed=root.getObjectByName('Change room screens');
 for(const room of [null,...Object.keys(rooms)]){
   show(room);
   assert.ok(closed.visible);
   closed.traverse(obj=>{if(obj.isMesh)assert.equal(obj.material.transparent,false)});
   if(room)assert.ok(!bounds(closed).containsPoint(new T.Vector3(...camera(room))))
 }
 const box=bounds(closed);
 for(const x of [-2.27,-4.65]){
   const inside=root.position.clone().add(new T.Vector3(x,1,-2.1));
   assert.ok(box.containsPoint(inside));
   for(const direction of [[0,1,0],[0,0,1],[0,0,-1],[1,0,0],[-1,0,0]]){
     const p=inside.clone();
     protectPrivacy(p,p.clone().add(new T.Vector3(...direction)));
     assert.ok(!box.containsPoint(p))
   }
   const down=new T.Raycaster(inside.clone().add(new T.Vector3(0,4,0)),new T.Vector3(0,-1,0));
   show('plan');
   assert.equal(root.getObjectByName('Flat roof').visible,false);
   assert.equal(down.intersectObject(closed,true).length,0);
   assert.ok(down.intersectObject(root.getObjectByName('Private wash and change fittings'),true).length>0);
   show('front');
   assert.ok(root.getObjectByName('Flat roof').visible);
   assert.ok(down.intersectObject(root.getObjectByName('Flat roof'),true).length>0)
 }
});

test('Crews stop outside, have a private interval off camera, then return to the consoles',t=>{
 const {root,update,show}=build(t);
 const sim={done:1,plan:{width:1,rings:20},active:[]};
 show('plan');
 for(const [i,s] of shifts.entries()){
   for(let n=-150;n<=0;n++){
     const p=operator(s.start+n/10,s);
     if(p&&p.x< -1.08)assert.ok(p.z>=-.19)
   }
   assert.equal(operator(s.start-8.5,s),null);
   update(s.start-8.5,sim,{machines:1});
   const person=root.getObjectByName('Surface crew '+(i+1));
   assert.equal(person.visible,false);
   update(s.start-1,sim,{machines:1});assert.equal(person.visible,true);
   near(person.position.x,s.desk)
 }
});

test('Staff enter and leave through a clear rear door, away from the public reception',t=>{
 const {root,update,show}=build(t);
 const sim={done:1,plan:{width:1,rings:20},active:[]};
 show('plan');
 const obstacles=['Staff entry wall','Staff sliding door','Privacy partition','Change room screens'].map(name=>{
   const g=root.getObjectByName(name);
   // Each solid instance is an independent obstruction. A single
   // bounding box around a wall would incorrectly fill the doorway.
   const solids=g.children.find(o=>o.isInstancedMesh);
   return {name,g,boxes:instances({children:[solids]})}
 });
 const p=new T.Vector3();
 for(const [i,s] of shifts.entries()){
   for(const sign of [-1,1]){
     const start=sign<0?-15:482,stop=sign<0?-4:485;
     let through=false;
     for(let tick=start*20;tick<stop*20;tick++){
       const time=s.start+tick/20;
       update(time,sim,{machines:1});
       const person=root.getObjectByName('Surface crew '+(i+1));
       if(!person.visible)continue;
       assert.ok(person.position.z<=.08);
       if(Math.abs(person.position.z-staffEntry.z)<.22){
         near(person.position.x,staffEntry.x);
         through=true
       }
       person.updateWorldMatrix(true,true);
       const b=bounds(person).translate(root.position.clone().negate());
       // Use a broad phase for most samples. At the corners check the
       // actual moving limbs, including boot toes and swinging hands.
       for(const {name,g,boxes} of obstacles){
         const local=b.clone().translate(g.position.clone().negate());
         for(const solid of boxes){
           if(!local.intersectsBox(solid))continue;
           person.traverse(mesh=>{
             if(!mesh.isMesh)return;
             const pos=mesh.geometry.attributes.position;
             for(let j=0;j<pos.count;j++){
               p.fromBufferAttribute(pos,j).applyMatrix4(mesh.matrixWorld).sub(root.position).sub(g.position);
               if(solid.containsPoint(p))assert.fail(s.name+' '+time+' '+mesh.name+' intersects '+name)
             }
           })
         }
       }
     }
     assert.ok(through)
   }
 }
});

test('The screen blocks both change-room doors from the visitor entry and reception',t=>{
 const {root}=build(t);
 root.updateMatrixWorld();
 const screen=root.getObjectByName('Privacy partition');
 for(const [x,z] of [[-.32,3.65],[.43,3.65],[1.85,2],[1.17,1.45],[.40,1.4]]){
   const from=root.position.clone().add(new T.Vector3(x,1.7,z));
   for(const door of [-4.65,-2.27])for(const edge of [-.49,.49]){
     const toward=root.position.clone().add(new T.Vector3(door+edge,1.58,-.63)).sub(from);
     const ray=new T.Raycaster(from,toward.clone().normalize(),0,toward.length());
     assert.ok(ray.intersectObject(screen,true).length>0)
   }
 }
});
