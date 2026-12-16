import {createWashPlant,createSandLift} from './mallon-wash-plant.js';
import {createLoadout,createSilos,siloLayout,transferParts} from './mallon-loadout.js';

// Metres in the proposed rectangle, X downstream. The fourth row keeps
// candidate court material apart from the bulk dispatch equipment.
import {plot} from './flinders-layout.js';
export {plot};
export function createPlant(T){
 const scene=new T.Scene(),yard=new T.Group();
 scene.add(yard);
 const {mesh,box,rod,post,label,paint,matte,part,stone,grain,random,finish,
   white,amber,teal,blue,rubber,steel,grey,alloy}=transferParts(T,yard);
 const raw=0xb67e4c,washed=0xedd09c,water=0x3caae1,pi=Math.PI;
 const trains=[],paths=[],loads=[];
 const deck=mesh(new T.BoxGeometry(plot.width,.32,plot.depth),
   new T.MeshStandardMaterial({map:grain(42,28),color:0xb7bbae}),0,-.16,0);
 deck.name='Plant boundary';
 const landscape=mesh(new T.PlaneGeometry(1800,1800),
   new T.MeshStandardMaterial({map:grain(210,210),color:0x91a184}),0,-.38,0);
 landscape.rotation.x=-pi/2;
 // Through roads on opposite sides of the plant. A free lane passes both bays.
 for(const x of plot.roads){
   const dir=x<0?1:-1;
   box(0x586063,x,.014,0,16,.025,128);
   for(const u of [-7.6,7.6])box(white,x+u,.036,0,.14,.012,128);
   for(let z=-60;z<=60;z+=5)box(white,x-.3,.036,z,.16,.01,2.5);
   for(const z of [-51,-26,0,26,51])for(const u of [-4.6,3.9]){
     box(white,x+u,.04,z,.19,.02,3.3);
     for(const s of [-1,1])box(white,x+u+s*.45,.04,z+dir*.97,.18,.02,1.48,[0,-dir*s*.68,0])
   }
 }
 for(let z=-61;z<=61;z+=4)for(const x of [-85.4,79.8])post(amber,x,.52,z,.089,1.04);
 for(let x=-85;x<79;x+=2.7)for(const z of [-61,61]){
   post(steel,x,.7,z,.07,1.4);
   for(const y of [.62,1.29])box(amber,x+1.35,y,z,2.72,.075,.075)
 }
 for(let i=0;i<200;i++){
   const x=random()*282-141,z=(i%2?1:-1)*(72+random()*25);
   if(Math.abs(Math.abs(x)-93)<13)continue;
   const y=4+random()*5;
   post(0x65553d,x,y/2,z,.24,y);
   for(let k=0;k<3;k++)part(stone,matte,[0x4a7252,0x365845,0x719158][k],
      x+random()*4-2,y+random()*3,z+k-1,2.6+random(),2.3+random(),3,[0,random()*pi,.15])
 }
 const textures=new Map();
 function stock(x,z,r,h,color,name){
   // Windrows with a low crest and irregular sides.
   if(!textures.has(color)){
     const map=grain(8,7);
     textures.set(color,new T.MeshStandardMaterial({color,map,bumpMap:map,bumpScale:.04,roughness:.98}))
   }
   const g=new T.PlaneGeometry(2*r,2*r,40,40).rotateX(-pi/2);
   const p=g.attributes.position;
   for(let i=0;i<p.count;i++){
     const a=p.getX(i)/r,b=p.getZ(i)/r;
     const d=Math.hypot(Math.max(0,Math.abs(a)-.19)*1.19,b);
     p.setY(i,Math.max(-.03,h*(1-Math.pow(d,1.18))+.16*Math.sin(a*13+b*4)+.18*(random()-.5)))
   }
   g.computeVertexNormals();
   const pile=mesh(g,textures.get(color),x,.03,z);pile.name=name;
   for(const side of [-1,1]){
     const edge=z+(r+.45)*side;
     box(0x888f88,x,1.45,edge,r*2+2,2.9,.45);
     box(color===raw?steel:teal,x,2.92,edge,r*2+2,.15,.53);
     for(let j=-r;j<=r;j+=3.5)box(alloy,x+j,1.42,edge,.29,2.84,.72)
   }
   label(name,x,1.83,z+r+.85,7.6,1.44)
 }
 function route(a,b,colour,n,width,kind='normal'){
   const origin=new T.Vector3(...a),vector=new T.Vector3(...b).sub(origin);
   paths.push({origin,vector,n,width,colour,kind,rate:2/vector.length()})
 }
 function belt(x,y,end,h,z,colour,kind){
   const angle=Math.atan2(h-y,end-x),span=Math.hypot(h-y,end-x);
   const at=u=>y+(h-y)*(u-x)/(end-x),mid=(x+end)/2,turn=[0,0,angle];
   box(rubber,mid,at(mid)-.12,z,span,.24,1.62,turn);
   for(const side of [-1,1]){
     const edge=z+side*.81;
     box(steel,mid,at(mid)-.39,edge,span,.92,.13,turn);
     box(amber,mid,at(mid)+.13,edge,span,.12,.17,turn);
     for(let u=x+1;u<end;u+=2)box(alloy,u,at(u)-.4,edge,.095,.92,.17,turn);
     for(let u=x+2;u<end-1;u+=6){
       const level=at(u)-.58;
       box(blue,u,level/2,edge,.18,level,.18);
       box(grey,u,.2,edge,.65,.4,.66);
       rod(steel,[u,.26,edge],[u+1.6,at(u+1.6)-.5,edge],.09)
     }
   }
   route([x,y+.08,z],[end,h+.08,z],colour,Math.ceil(span*4.4),.53,kind)
 }
 // Three feed bays and a segregated sports batch. Every row includes its
 // own spray deck, clarification return, dewatering deck and fines press.
 for(const [i,z] of plot.rows.entries()){
   const id='ABCD'[i];
   const unit=createWashPlant(T);unit.group.position.set(plot.washer,0,z);
   scene.add(unit.group);trains.push(unit);
   box(0x797f79,-32,.012,z,38,.024,18);
   for(const edge of [-9,9])box(i===3?amber:white,-32,.035,z+edge,38,.022,.20);
   stock(plot.feed,z,10,5.4+i*.36,raw,'FEED '+id);
   belt(-61,1.55,-29,4.8,z,raw);
   route([-29,4.82,z],[-29,4,z],raw,8,.36);
   belt(-8,3.32,19,7.8,z,washed);
   route([19,7.9,z],[19,5.67,z],washed,18,.28);
   stock(plot.sorted,z,10,5.75,washed,i===3?'D  •  HOLD':'LOT '+id);
   // Mark the reclaim points and leave the sides open for inspection.
   for(const x of [-61,...(i%2?[29]:[])]){
     box(teal,x,.85,z,2.53,1.7,2.33);box(amber,x,1.71,z,2.62,.12,2.4)
   }
   // A visible water header behind the local clarifier and sprays.
   const tankZ=z-8.65;
   for(const x of plot.tanks){
     post(teal,x,2.62,tankZ,2.65,5.24);
     for(const y of [.26,1.4,3.8,5.15])post(alloy,x,y,tankZ,2.68,.11);
     post(white,x,4.36,tankZ,2.68,.64);post(water,x,5.23,tankZ,2.49,.08);
     rod(blue,[x,.92,tankZ],[x,.92,tankZ+3],.19)
   }
   rod(blue,[-42,.92,tankZ+3],[-22.69,.92,tankZ+3],.19);
   rod(blue,[-22.69,.92,tankZ+3],[-22.69,.92,z-4.95],.19);
   for(let x=-39;x<-23;x+=2)post(steel,x,.45,tankZ+3,.095,.9);
   // Bays A and C keep their stock separate from the two dispatch routes.
   if(i%2===0){
     for(const x of [43,58,73]){
       box(0x778486,x,.06,z,13,.12,17);
       for(const s of [-1,1])box(steel,x+s*6.3,1.23,z,.4,2.46,17);
       box(steel,x,1.23,z-8.3,13,2.46,.4);
       for(let k=-1;k<=1;k++)for(let m=-1;m<=1;m++){
         const u=x+k*3.45,v=z+m*4;
         box(0x916a41,u,.26,v,2.96,.27,3);
         box(i?grey:alloy,u,1.41,v,2.76,2.08,2.76);
         for(const a of [-1,1])box(i?amber:teal,u+a*.83,1.41,v,.16,2.13,2.82)
       }
     }
     label(i?'C  •  STORAGE':'A  •  STORAGE',58,2.27,z+8.76,8,1.46);
     for(const x of [54,62])post(steel,x,1.44,z+8.7,.09,2.88);
     box(steel,58,2.27,z+8.62,8.3,1.64,.19)
   }
 }
 // Compare bulk storage on B with a dedicated test-and-hold stream on D.
 const bulk=plot.rows[1],sport=plot.rows[3],bay=86.5;
 const lift=createSandLift(T),silos=createSilos(T);
 const elevatorX=bay+siloLayout.inputZ-lift.outlet.x;
 lift.group.position.set(elevatorX,0,bulk);
 silos.rotation.y=pi/2;silos.position.set(bay,0,bulk);
 scene.add(lift.group,silos);
 belt(29,1.56,elevatorX,3.5,bulk,washed);
 belt(29,1.56,bay-siloLayout.length,siloLayout.beltY,sport,washed,'release');
 for(const z of [bulk,sport]){
   const line=createLoadout(T,{lightweight:true});
   for(const item of [line.bridge,line.truck]){
     item.rotation.y=pi/2;item.position.set(bay,item===line.truck ? .028 : 0,z);scene.add(item)
   }
   loads.push(line)
 }
 // Inspection room and trial trays on the accessible side of the hold bay.
 box(white,39,1.8,50,14,3.6,5.8);
 box(teal,39,3.66,50,15,.28,6.6);
 for(const x of [34,38,42,44])box(steel,x,1.96,52.94,1.8,1.46,.11);
 box(blue,36,.99,52.99,1.52,2.52,.14);
 label('SAMPLE ROOM',41,3.17,53.1,5,.81);
 for(const [i,x] of [51,57,63].entries()){
   box(steel,x,.56,49,4.78,1.12,5.37);
   box(i===2?water:washed,x,1.15,49,4.43,.12,5.06);
   for(const s of [-1,1])box(amber,x+s*2.33,1.23,49,.14,.21,5.36);
   label(['GRAIN','TRIAL PATCH','DRAINAGE'][i],x,.65,51.71,3.42,.64)
 }
 for(const z of [sport-6,sport+6])box(amber,53,.05,z,45,.05,.22);
 // Only a hypothetical release can open this stock gate.
 const gate=mesh(new T.BoxGeometry(.31,1.82,2.03),new T.MeshStandardMaterial({color:0xe36937}),30.37,2.64,sport);
 gate.name='Court sand release';
 for(const side of [-1,1])box(steel,30.37,2.72,sport+side*1.21,.25,5.44,.3);
 box(amber,30.37,5.35,sport,.33,.19,2.74);
 finish();
 const matrix=new T.Matrix4(),point=new T.Vector3();
 for(const p of paths){
   p.dots=new T.InstancedMesh(stone,new T.MeshStandardMaterial({color:p.colour}),p.n);
   p.dots.boundingSphere=new T.Sphere(p.origin.clone().addScaledVector(p.vector,.5),p.vector.length()/2+1);
   scene.add(p.dots)
 }
 scene.background=new T.Color(0xcce0e0);
 scene.fog=new T.Fog(0xd4e8e3,420,680);
 const sun=new T.DirectionalLight(0xfff2dc,2.26);
 sun.position.set(-60,125,65);
 scene.add(sun,new T.HemisphereLight(0xe5f6ff,0xc8b79f,1.46));
 // One baked shadow pass for fixed plant. Moving grains and trucks stay out.
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
 Object.assign(sun.shadow.camera,{left:-128,right:128,top:128,bottom:-128,near:1,far:315});
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.06;
 for(const group of [yard,silos,...loads.map(l=>l.bridge)])group.traverse(o=>{
   if(o.isMesh&&!o.material.transparent){o.castShadow=!o.name||o.name.startsWith('LOT')||o.name.startsWith('FEED');o.receiveShadow=true}
 });
 landscape.castShadow=false;
 // One illustrative load per handover. No rate is inferred from playback.
 let opened=null,bulkStart=0,bulkFocused=false;
 function update(t,release=false,inspectBulk=false){
   if(inspectBulk&&!bulkFocused)bulkStart=t;
   bulkFocused=inspectBulk;
   if(release)opened??=t;else opened=null;
   const age=release?t-opened:0;
   const clearing=release&&age<9;
   for(const unit of trains)unit.update(t);
   lift.update(t);
   for(const p of paths){
     p.dots.visible=p.kind!=='release'||clearing;
     if(!p.dots.visible)continue;
     for(let i=0;i<p.n;i++){
       point.copy(p.origin).addScaledVector(p.vector,(t*p.rate+i/p.n)%1);
       point.z+=p.width*Math.sin(i*17);
       matrix.makeScale(.21,.12,.17).setPosition(point);
       p.dots.setMatrixAt(i,matrix)
     }
     p.dots.instanceMatrix.needsUpdate=true
   }
   gate.position.y=clearing?4.28:2.64;
   for(const [i,line] of loads.entries()){
     const enabled=i?clearing:t-bulkStart<9;
     line.bridge.getObjectByName('Silo feed').visible=enabled;
     line.bridge.getObjectByName('Moving wet spoil').visible=enabled;
     const fill=i&&!release?0:Math.min(1,.1+(i?age:t-bulkStart)/10);
     line.update(t,enabled,fill)
   }
 }
 update(0);
 return {scene,trains,loads,update}
}
