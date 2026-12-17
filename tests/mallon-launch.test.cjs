const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {createLaunch,launchCut}=require('../public/mallon-launch.js');
const {launchPreview,yardLoop,yardSettings,readLaunchOrder,startLaunch}=require('../public/mallon-preview.js');
const {straddieStart}=require('../public/straddie-start.js');
const {islandKey}=require('../public/island-draft.js');
const {launchOrder,supply,yardInputs}=require('../public/loop-supply.js');
const {createRun,ledger}=require('../public/mallon-production.js');
const {fits,origin,southSite}=require('../public/mallon-layout.js');
const {mallonRoute,mallonDatum}=require('../public/mallon-route.js');
const {mallonAxis,mallonSouthAxis}=require('../public/station-axis.js');
const {trace,nearest}=require('../public/tunnel-plan.js');

const centre=(launch,name='Cutter cassette')=>launch.group.getObjectByName(name).getWorldPosition(new T.Vector3());
const installed=launch=>launch.group.getObjectByName('Ramp cutaway').children
 .reduce((sum,o)=>sum+(o.isInstancedMesh&&o.material.vertexColors?o.count:0),0);

test('Mallon couples before the dive, with reversible movement and lining behind the machine',()=>{
 const launch=createLaunch(T,{width:2}),nose=centre(launch),backup=centre(launch,'Backup conveyor');
 assert.equal(launch.cutOpen,false);
 launch.update(.4);
 assert.ok(centre(launch).y<nose.y);
 assert.ok(centre(launch,'Backup conveyor').x<backup.x);
 assert.equal(launch.group.getObjectByName('Thrust rings').count,24);
 assert.ok(launch.group.getObjectByName('Rotary erector'));
 assert.ok(launch.group.getObjectByName('Cutterhead · rollerCross'));
 assert.equal(launch.cutOpen,false);
 launch.update(.55);
 assert.equal(launch.cutOpen,false);
 const approach=centre(launch);
 assert.ok(approach.x<launchCut.maxX);
 launch.update(.7);
 assert.equal(launch.cutOpen,true);
 assert.equal(installed(launch),0);
 const midway=centre(launch);
 assert.ok(midway.x<launchCut.maxX);
 assert.ok(launch.group.getObjectByName('Cutter cassette').rotation.z>0);
 assert.ok(launch.group.getObjectByName('Backup conveyor').rotation.z>0);
 assert.equal(launch.group.getObjectByName('Power gantry chassis').rotation.z,0);
 launch.update(1);
 assert.ok(centre(launch).y<0&&centre(launch).x>launchCut.minX);
 assert.equal(installed(launch),2*6);
 launch.update(.7);
 assert.ok(centre(launch).distanceTo(midway)<1e-9);
 assert.equal(installed(launch),0);
 launch.update(0);
 assert.equal(launch.cutOpen,false);
 assert.ok(centre(launch).distanceTo(nose)<1e-9)
});

test('Two independent drives respect the placed origin, heading and liner pitch',()=>{
 const a=createLaunch(T,{width:.9144}),b=createLaunch(T,{width:1.524,pieces:8});
 a.group.position.set(42,0,-17);
 b.group.position.copy(a.group.position);
 a.group.rotation.y=Math.PI*.24;b.group.rotation.y=a.group.rotation.y+Math.PI;
 a.update(1);
 assert.equal(b.cutOpen,false);
 b.update(1);
 const sum=centre(a).add(centre(b));
 assert.ok(Math.abs(sum.x-84)<1e-9&&Math.abs(sum.z+34)<1e-9);
 assert.equal(installed(a),5*6);
 assert.equal(installed(b),3*8);
 assert.throws(()=>createLaunch(T,{width:0}),RangeError)
});

test('The starter frame and receiving saddle clear the inside of the fitted wall on the dive',()=>{
 const inner=3.6576,width=.9144;
 const launch=createLaunch(T,{inner,outer:4.1148,diameter:5,width});
 const get=name=>launch.group.getObjectByName(name);
 const profiles=['Overhead transfer frame','Receiving saddle','Hoist trolley','Hydraulic gantry','Pumps','Power gantry'].map(get);
 const lining=get('Ramp cutaway').children.find(o=>o.isInstancedMesh&&o.material.vertexColors);
 const point=new T.Vector3(),matrix=new T.Matrix4(),local=new T.Matrix4();
 let checks=0;
 for(let i=0;i<=20;i++){
   launch.update(.6+.02*i);launch.group.updateMatrixWorld(true);
   // Each batch contains contiguous segments of the same type. The newest
   // rings cover the back-up module, on the first straight grade.
   for(let j=lining.count-1;j>=Math.max(0,lining.count-12);j--){
     lining.getMatrixAt(j,matrix);matrix.invert();
     for(const part of profiles)part.traverseVisible(o=>{
       if(!o.geometry)return;
       local.multiplyMatrices(matrix,o.matrixWorld);
       for(let k=0;k<(o.isInstancedMesh?o.count:1);k++){
         const transform=new T.Matrix4();
         if(o.isInstancedMesh)o.getMatrixAt(k,transform);
         transform.premultiply(local);
         const vertices=o.geometry.attributes.position;
         for(let u=0;u<vertices.count;u+=Math.max(1,Math.floor(vertices.count/24))){
           point.fromBufferAttribute(vertices,u).applyMatrix4(transform);
           if(Math.abs(point.z)>width/2)continue;
           checks++;
           assert.ok(point.x**2+point.y**2<(inner/2)**2)
         }
       }
     })
   }
 }
 assert.ok(checks>100)
});

test('An explicit launch takes the Studio order from the first pour without replacing earlier trials',()=>{
 const d=yardInputs(3379.28587,{diameter:5,density:1.6,yield:87});
 const run=supply({...d,bays:6,width:1.68,pick:1,water:13,outSpeed:2,wetRate:73,finishMin:5},2,12,4);
 const settings=yardSettings(launchOrder(run));
 const order=readLaunchOrder({...d,...settings},settings,'both');
 for(const k of ['diameter','metres','density','yield','machines','width','bays','pick','water','outSpeed','wetRate','finishMin']){
   assert.equal(order[k],run.order[k],k)
 }
 assert.equal(order.reserve,4);
 const previous={d:{...d,offset:[8,-2]},t:930};
 const book={pilot:[structuredClone(previous)],regional:[],chosen:[0,0],cleared:true};
 startLaunch(book,order);
 assert.equal(book.chosen[0],1);
 assert.equal(book.cleared,false);
 assert.deepEqual(book.pilot[0],previous);
 const current=book.pilot[1],sim=createRun(current.d);
 assert.equal(current.t,0);
 assert.equal(sim.done,0);
 assert.equal(ledger(sim).volume,0);
 current.t=476;
 for(let i=0;i<4;i++)startLaunch(book,structuredClone(order));
 assert.equal(book.pilot.length,2);
 assert.equal(book.pilot[book.chosen[0]].t,476);
 startLaunch(book,{...order,machines:1});
 assert.equal(book.pilot.length,3);
 assert.equal(book.pilot[book.chosen[0]].t,0);
 startLaunch(book,structuredClone(order));
 assert.equal(book.chosen[0],1);
 assert.equal(book.pilot[1].t,476)
});

test('Invalid launch overrides never enter the saved configuration',()=>{
 const settings=yardSettings(new URLSearchParams('machines=2.2&bays=99&pitch=0&reserve=-5&water= &metres=NaN&diameter=7&wetRate=0&yield=0&exit=3&offset=-2'));
 assert.deepEqual(settings,{wetRate:0,yield:0});
 const d=yardInputs(100,{diameter:5,density:1.6,yield:87});
 const order=readLaunchOrder(d,settings,'both');
 assert.equal(order.machines,2);
 assert.equal(order.wetRate,0);
 assert.equal(order.yield,0)
});

function previewControls(t){
 const before={document:global.document,location:global.location};
 const ui={};
 global.document={getElementById:id=>ui[id]??={dataset:{}},body:{classList:{toggle(){}}}};
 global.location={search:'?view=launch&drive=forward'};
 t.after(()=>{
   for(const [name,v] of Object.entries(before))if(v===undefined)delete global[name];else global[name]=v
 });
 return ui
}

test('Centred North checks both launch beds against the cadastral perimeter, including its recesses',t=>{
 const ui=previewControls(t),route=mallonRoute(T,undefined,'central');
 const mapped=mallonDatum(T,route,false,true);
 const preview=launchPreview(T,{scene:new T.Scene(),route,mapped,variant:'central',dirty(){},focus(){}});
 preview.reset({machines:1,bays:5},1,[mapped.x,mapped.z]);
 preview.show(true);
 function warning(east,north,drive='forward'){
   ui.padEast.value=east;ui.padNorth.value=north;ui.heads.value=drive;
   ui.heads.oninput();
   return /extends beyond/.test(ui.padNote.textContent)
 }
 assert.equal(warning(0,0),false);
 // Both moves give the opposite answer with the earlier North sketch.
 assert.equal(warning(0,-53),true);
 assert.equal(warning(-40,3),false);
 // All six former sample points fit, but a recessed edge crosses the bed.
 assert.equal(warning(-51,-31),true);
 // Only the reverse bed crosses the northern boundary at this offset.
 assert.equal(warning(0,20),false);
 assert.equal(warning(0,20,'both'),true);
 assert.equal(warning(0,20,'reverse'),true)
});

test('Launch follows the Mallon through line with opposite drives and a reversible manual turn',t=>{
 const ui=previewControls(t),scene=new T.Scene();
 const {x,z}=mallonAxis(T),hub=[x-origin[0],z-origin[1]];
 const preview=launchPreview(T,{scene,dirty(){},focus(){}});
 preview.reset({machines:2,bays:13},2,[hub[0]+52,hub[1]]);
 preview.show(true);
 ui.heads.value='both';ui.heads.oninput();
 const [a,b]=scene.children,heading=g=>new T.Vector3(-1,0,0).applyQuaternion(g.quaternion);
 const forward=heading(a),reverse=heading(b);
 // The V11 loop passes Mallon towards QUAMPI at about 202° clockwise from north.
 assert.ok(Math.abs(Math.atan2(-forward.x,forward.z)*180/Math.PI-21.7)<.2);
 assert.ok(a.visible&&b.visible&&forward.dot(reverse)<-.999999);
 // The centreline must cross the actual station regardless of mould count
 // or yard placement. Neither of the 55 m drives can cross the boundary.
 const station=a.position.clone().addScaledVector(forward,37);
 assert.ok(station.distanceTo(new T.Vector3(hub[0],0,hub[1]))<.008);
 assert.equal(preview.footprints.length,2);
 for(const {x,z,w,d,angle} of preview.footprints){
   for(let u=-w/2;u<=w/2;u+=.5)for(const v of [-d/2,d/2]){
     assert.ok(fits(x+u*Math.cos(angle)+v*Math.sin(angle),z-u*Math.sin(angle)+v*Math.cos(angle),0,0));
   }
 }
 assert.match(ui.padNote.textContent,/201\.7° \/ 21\.7°/);
 assert.doesNotMatch(ui.padNote.textContent,/extends beyond/);
 const cutter=a.getObjectByName('Cutterhead · rollerCross');
 const tip=()=>cutter.getWorldPosition(new T.Vector3());
 ui.dive.value=400;ui.dive.oninput();
 let last=tip();
 for(let n=1;n<=50;n++){
   ui.dive.value=400+12*n;ui.dive.oninput();
   const current=tip();
   const delta=current.clone().sub(last);
   assert.ok(delta.dot(forward)>0);
   const facing=cutter.getWorldDirection(new T.Vector3());
   assert.ok(facing.dot(forward)>.94);
   assert.ok(Math.abs(delta.x*forward.z-delta.z*forward.x)<1e-8);
   last=current
 }
 assert.ok(last.y<0&&last.clone().sub(station).dot(forward)>12);
 ui.padAngle.value=90;ui.padAngle.oninput();
 assert.ok(Math.abs(heading(a).dot(forward))<1e-8);
 ui.padEast.value=10;ui.padEast.oninput();
 assert.match(ui.padNote.textContent,/Manual alignment/);
 ui.padReset.onclick();
 assert.ok(a.position.clone().addScaledVector(forward,37).distanceTo(station)<.001);
 assert.ok(heading(a).distanceTo(forward)<1e-8);
 ui.heads.value='reverse';ui.heads.oninput();
 assert.ok(heading(a).distanceTo(reverse)<1e-8&&!b.visible)
});

test('The yard follows the saved through line, stages the same tandem and blocks conflicting pad trials',t=>{
 const ui=previewControls(t),scene=new T.Scene(),data=straddieStart();
 const loop=data.lines.find(l=>l.name==='Dunwich');
 const anchor=loop.points.findIndex(p=>p.name.startsWith('Mallon'));
 loop.points[anchor+1].lon-=.0002;
 const route=yardLoop({getItem:key=>key===islandKey?JSON.stringify(data):null});
 const axis=mallonAxis(T,route);
 assert.ok(Math.abs(axis.yaw-mallonAxis(T).yaw)>.001);
 const preview=launchPreview(T,{scene,dirty(){},focus(){},route,checkPads:([p])=>p.x>0?'Pad overlaps equipment':null});
 preview.reset({machines:1,bays:4},1,[0,0]);
 preview.show(false,true);
 const [a,b]=scene.children;
 assert.ok(a.visible&&!b.visible&&!preview.active);
 assert.equal(preview.reserve.length,2);
 assert.equal(preview.footprints.length,1);
 assert.equal(a.rotation.y,axis.yaw);
 assert.equal(a.getObjectByName('Thrust rings').count,24);
 const assembled=centre({group:a});
 preview.show(true);
 ui.dive.value=400;ui.dive.oninput();
 assert.ok(centre({group:a}).distanceTo(assembled)<1e-8);
 ui.padEast.value=70;ui.padEast.oninput();
 assert.ok(!a.visible&&!b.visible);
 assert.match(ui.padNote.textContent,/overlaps/);
 ui.padReset.onclick();
 assert.ok(a.visible);
 preview.show(false);
 assert.ok(!a.visible&&!b.visible);
});

test('Mallon South projects its own tangent onto the local Dunwich section, including saved edits',()=>{
 const route=yardLoop(),axis=mallonSouthAxis(T,route);
 const line=trace(T,route);
 const screen=(x,z)=>[x,z];
 assert.ok(nearest(line.path,screen,axis.x,axis.z).distance<1e-6);
 for(let u=-27.5;u<=27.5;u+=.5){
   const x=axis.x+u*Math.cos(axis.yaw),z=axis.z-u*Math.sin(axis.yaw);
   assert.ok(nearest(line.path,screen,x,z).distance<.30)
 }
 assert.equal(axis.depth,22);
 assert.ok(Math.abs(axis.bearing-37.79)<.02);
 assert.ok(Math.abs(axis.yaw-mallonAxis(T,route).yaw)>.2);
 const reversed=mallonSouthAxis(T,{...route,points:[...route.points].reverse()});
 assert.ok(Math.abs(axis.yaw-reversed.yaw)<1e-6);
 const edited=structuredClone(route);
 const i=edited.points.findIndex(p=>p.name.startsWith('Mallon'));
 edited.points[i+1].lon-=.00008;
 edited.points[i+1].depth=28;
 const moved=mallonSouthAxis(T,edited);
 assert.ok(nearest(trace(T,edited).path,screen,moved.x,moved.z).distance<1e-6);
 assert.ok(moved.depth>25&&Math.abs(moved.x-axis.x)>1);
});

test('South turns the cutter on one 55 m pad, retains edits independently and realigns without changing cameras',t=>{
 const ui=previewControls(t),data=new Map();
 const storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
 const options={storage,dirty(){},focus(){throw Error('Map edits should not refocus')}};
 const north=launchPreview(T,{...options,scene:new T.Scene()});
 north.reset({machines:1},1,[0,0]);north.show(true);
 north.movePad(-75,-51);
 const near=(p,x,z)=>assert.ok(Math.hypot(p.x-x,p.z-z)<.008);
 near(north.footprints[0],-75,-51);
 const scene=new T.Scene();
 let refocus=0;
 const south=launchPreview(T,{...options,scene,south:true,focus(){refocus++}});
 south.reset({machines:2},1,southSite.hub);south.show(true);
 assert.equal(scene.children.length,1);
 assert.equal(south.reserve.length,1);
 const [nominal]=south.reserve;
 const axis=mallonSouthAxis(T);
 near(nominal,axis.x-southSite.origin[0],axis.z-southSite.origin[1]);
 assert.match(ui.padNote.textContent,/Mallon South.*217\.8°/);
 assert.match(ui.toMap.href,/site=south/);
 assert.doesNotMatch(ui.padNote.textContent,/extends beyond/);
 const forward=scene.children[0].getObjectByName('Cutterhead · rollerCross');
 const heading=forward.getWorldDirection(new T.Vector3());
 assert.ok(heading.x<0&&heading.z>0);
 for(const u of [-27.5,27.5])for(const v of [-6,6]){
   const x=nominal.x+u*Math.cos(axis.yaw)+v*Math.sin(axis.yaw);
   const z=nominal.z-u*Math.sin(axis.yaw)+v*Math.cos(axis.yaw);
   assert.ok(southSite.fits(x,z,0,0))
 }
 ui.heads.value='reverse';ui.heads.oninput();
 assert.match(ui.padNote.textContent,/37\.8°/);
 near(south.footprints[0],nominal.x,nominal.z);
 assert.ok(heading.dot(forward.getWorldDirection(new T.Vector3()))<-.999999);
 ui.padAngle.value=17;ui.padAngle.oninput();
 const adjusted=south.pad.turn;
 south.movePad(39,-3);
 near(south.footprints[0],39,-3);
 assert.equal(refocus,2);
 south.reset({machines:1},1,[-51,17]);south.show(true);
 near(south.footprints[0],39,-3);
 assert.equal(south.pad.turn,adjusted);
 assert.deepEqual(south.reserve[0],nominal);
 south.alignPad();
 assert.equal(refocus,2);
 near(south.footprints[0],nominal.x,nominal.z);
 ui.heads.value='forward';
 north.reset({machines:1},1,[-57,-24]);north.show(true);
 assert.equal(data.size,1);
 near(north.footprints[0],-75,-51);
});

test('Scrubbing refocuses the camera and matching the preview count requires a separate run',t=>{
   const ui=previewControls(t);
   let tilt,requested;
   const preview=launchPreview(T,{scene:new T.Scene(),dirty(){},
     focus(){tilt=preview.camera()[4]},newRun(n){requested=n}});
   preview.reset({machines:1,bays:5},2,[0,0]);
   preview.show(true);
   const start=preview.camera()[4];
   ui.dive.value=1000;ui.dive.oninput();
   assert.ok(tilt>start);
   assert.equal(preview.playing,false);
   ui.dive.value=0;ui.dive.oninput();
   assert.equal(tilt,start);
   assert.equal(ui.matchHeads.hidden,true);
   ui.heads.value='both';ui.heads.oninput();
   assert.equal(ui.matchHeads.hidden,false);
   assert.match(ui.machineNote.textContent,/1 machine/);
   assert.equal(requested,undefined);
   ui.matchHeads.onclick();
   assert.equal(requested,2)
});

test('The entire bench machine fits the launch shed, with the same module lengths and spacing',()=>{
 const launch=createLaunch(T,{diameter:5,outer:4.1148,inner:3.6576});
 const bench=require('../public/mallon-shed-machine.js').shedMachine(T).model;
 launch.update(.4);launch.group.updateMatrixWorld(true);bench.updateMatrixWorld(true);
 const bounds=(scene,name)=>new T.Box3().setFromObject(scene.getObjectByName(name));
 const face='Cutterhead · rollerCross',origin=bounds(launch.group,face).min.x;
 const shift=origin-bounds(bench,face).min.x;
 for(const name of [face,'Fixed pressure sensors','Thrust shoes','Rotary erector','Bridge','Overhead transfer frame',
    'Receiving saddle','Hoist trolley','Hydraulic gantry','Pumps','Power gantry','Short machine belt','Short return']){
   const a=bounds(launch.group,name),b=bounds(bench,name);
   for(const edge of ['min','max'])assert.ok(Math.abs(a[edge].x-b[edge].x-shift)<.00001,name+' '+edge);
   assert.ok(a.min.x>launchCut.maxX&&a.max.x<0,name+' stays inside the shed')
 }
 launch.update(.78);launch.group.updateMatrixWorld(true);
 const tilt=name=>launch.group.getObjectByName(name).rotation.z;
 assert.ok(tilt('Backup conveyor')>tilt('Hydraulic gantry chassis'));
 assert.ok(tilt('Hydraulic gantry chassis')>tilt('Power gantry chassis'));
 assert.equal(tilt('Power gantry chassis'),0)
});

test('Aperture and lining follow the cutter in both playback directions',()=>{
 for(const diameter of [4.2672,5,6]){
   const launch=createLaunch(T,{diameter,outer:4.1148,inner:3.6576,width:.9144});
   const {cut,group}=launch;
   const soil=group.getObjectByName('Excavated ground').children[0].geometry;
   const head=group.getObjectByName('Cutter cassette');
   let last=cut.start,previous=0;
   for(let i=40;i<=100;i++){
     launch.update(i/100);group.updateMatrixWorld(true);
     assert.ok(cut.end>=last);last=cut.end;
     assert.ok(launch.rings>=previous);previous=launch.rings;
     if(!launch.cutOpen){assert.equal(installed(launch),0);continue}
     const angle=head.rotation.z;
     assert.ok(head.position.y<=diameter/2*Math.cos(angle)+.30*Math.sin(angle),'First tooth must touch grade');
     const edge=-head.position.x+.30+diameter/2*Math.sin(angle);
     assert.ok(cut.end<=edge+.001,'No ground opened beyond the leading teeth');
     soil.computeBoundingBox();
     assert.ok(Math.abs(soil.boundingBox.min.x+cut.end)<.00001);
     assert.ok(Math.abs(soil.boundingBox.max.x+cut.start)<.00001);
     assert.ok(soil.boundingBox.max.y<=.00001);
     for(const set of group.getObjectByName('Ramp cutaway').children){
       if(!set.isInstancedMesh)continue;
       const matrix=new T.Matrix4();
       for(let j=0;j<set.count;j++){
         set.getMatrixAt(j,matrix);
         const box=set.geometry.boundingBox??(set.geometry.computeBoundingBox(),set.geometry.boundingBox);
         const bounds=box.clone().applyMatrix4(matrix);
         assert.ok(bounds.min.x>head.position.x+4,'Fitted ring behind shield');
         assert.ok(bounds.max.x<-cut.start,'Ring on excavated section')
       }
     }
   }
   assert.ok(previous>0);
   launch.update(.72);assert.ok(cut.end<last&&cut.end>cut.start);
   launch.update(.55);assert.equal(cut.start,cut.end);
   assert.equal(launch.cutOpen,false);assert.equal(launch.rings,0)
 }
});

for(const diameter of [4.2672,5,6])test('A full EV deck reaches the power gantry on the '+diameter+' m launch',()=>{
 const launch=createLaunch(T,{diameter,outer:4.1148,inner:3.6576});
 launch.update(1);launch.group.updateMatrixWorld(true);
 const aisle=new T.Box3(new T.Vector3(-28,.533,-1.6),new T.Vector3(0,3.833,1.6));
 const tail=new T.Box3().setFromObject(launch.group.getObjectByName('Power gantry'));
 assert.ok(tail.max.x<-28&&tail.max.x>-28.5);
 launch.group.traverseVisible(part=>{
   if(!part.geometry)return;
   const geo=part.geometry;geo.computeBoundingBox();
   const matrix=new T.Matrix4();
   for(let i=0;i<(part.isInstancedMesh?part.count:1);i++){
     if(part.isInstancedMesh)part.getMatrixAt(i,matrix);else matrix.identity();
     matrix.premultiply(part.matrixWorld);
     const box=geo.boundingBox.clone().applyMatrix4(matrix);
     if(!aisle.intersectsBox(box))continue;
     // Both curtains share one draw call, so their combined bounding box
     // spans the full width. Test each actual face against the EV.
     const triangle=new T.Triangle(),position=geo.attributes.position;
     const point=(vertex,j)=>vertex.fromBufferAttribute(position,geo.index?geo.index.getX(j):j).applyMatrix4(matrix);
     for(let j=0;j<(geo.index||position).count;j+=3){
       point(triangle.a,j);point(triangle.b,j+1);point(triangle.c,j+2);
       assert.ok(!aisle.intersectsTriangle(triangle),'EV clears '+(part.name||part.parent.name))
     }
   }
 })
});
