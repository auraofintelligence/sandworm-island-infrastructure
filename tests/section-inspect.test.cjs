const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {createSection}=require('../public/section-scene.js');
const {areas,directions,inspectionView}=require('../public/section-inspect.js');
const {start,trip,step,ringOffset,ringWidth,saddle}=require('../public/section-cycle.js');
const {track,firstContact}=require('../public/section-path.js');
const base=()=>({pan:new T.Vector3(),yaw:17,pitch:4,zoom:1,plane:'',depth:0,hidden:new Set()});

test('Orbit, zoom and pan stay centred on the selected point and the six section planes move independently',()=>{
 const camera=new T.OrthographicCamera(-3,3,3,-3,.1,150);
 const centre=new T.Vector3(32,-2,.1);
 assert.equal(Object.keys(directions).length,6);
 for(const [plane,n] of Object.entries(directions))for(const aspect of [.78,2.6]){
   for(const yaw of [-175,-90,0,80,180])for(const pitch of [-89,-30,4,89]){
     const pan=new T.Vector3(.9,-.1,.63);
     const view={...base(),pan,yaw,pitch,plane,depth:25,zoom:2.5};
     const {target,width,planes}=inspectionView(T,camera,centre,5,view,aspect);
     assert.equal(width,2);
     const q=target.clone().project(camera);
     assert.ok(Math.abs(q.x)+Math.abs(q.y)<1e-7);
     assert.ok(planes[0].distanceToPoint(centre)<0);
     assert.ok(planes[0].distanceToPoint(centre.clone().add(new T.Vector3(...n)))>0);
     assert.ok(centre.clone().add(pan).equals(target))
   }
 }
});

function cutaway(){
 // Only raster texture generation needs a canvas. Use the real Three objects,
 // projection matrices, instancing, clipping maths and ray intersection.
 const context={
   createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),
   createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){},fillRect(){},fillText(){}
 };
 const renderer={clippingPlanes:[],render(scene,camera){
   this.scene=scene;scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
   this.planes=this.clippingPlanes
 }};
 global.document={createElement:()=>({getContext:()=>context})};
 let replay;
 try{replay=createSection(T,renderer)}finally{delete global.document}
 return {replay,renderer}
}

test('Dive underground cuts the sand first, then feeds the belt progressively, even on replay',()=>{
 const {replay,renderer}=cutaway(),view={focus:'train',yaw:17,open:true,push:'tandem',zoom:1};
 const sample=t=>{
   replay.draw(t,view,1.8);
   const find=name=>renderer.scene.getObjectByName(name);
   const face=find('Cutterhead · rollerCross');
   const centre=face.localToWorld(new T.Vector3());
   const axial=face.localToWorld(new T.Vector3(0,0,1)).sub(centre);
   const bottom=centre.y-Math.hypot(axial.x,axial.z);
   return {bottom,sand:find('Cutter face sand').count,belt:find('Wet spoil').count}
 };
 const early=sample(firstContact-.01);
 assert.ok(early.bottom>0);
 assert.equal(early.sand+early.belt,0);
 const cutting=sample(firstContact+2);
 assert.ok(cutting.bottom<0&&cutting.sand>0);
 assert.equal(cutting.belt,0);
 const leading=sample(firstContact+3.6);
 assert.ok(leading.belt>0&&leading.belt<sample(firstContact+8).belt);
 assert.deepEqual(sample(firstContact-.01),early);
 assert.deepEqual(sample(firstContact+3.6),leading)
});

test('All inspection areas, layer switches and camera clips use a single physical pose without leaking a cut',()=>{
 const {replay,renderer}=cutaway();
 const t=start+trip+2.66*step,view={focus:'lining',yaw:-30,open:true};
 const init=replay.draw(t,view,2);
 const named=name=>renderer.scene.getObjectByName(name);
 const road=named('Segment EV road'),m=new T.Matrix4();
 assert.ok(road.count>0);
 road.getMatrixAt(road.count-1,m);
 const roadEnd=m.elements[12]+m.elements[0]/2;
 const ringX=track(init.s-ringOffset).x;
 assert.ok(roadEnd>ringX+saddle.x+.415/2,'Deck carries the whole receiving saddle');
 assert.ok(roadEnd<ringX-ringWidth/2,'Deck stops behind the active ring');
 const pose=()=>named('Pickup shoe').matrixWorld.toArray();
 const original=pose();
 assert.equal(Object.keys(areas).length,12);
 for(const [area,[,,,width,yaw]] of Object.entries(areas)){
   const inspect={...base(),area,yaw,plane:'rear'};
   const now=replay.draw(t,{...view,focus:area,inspect},2);
   assert.deepEqual(now.op,init.op);
   assert.deepEqual(pose(),original);
   assert.equal(named('Ground freezing study').visible,area==='freeze');
   assert.equal(renderer.planes.length,1);
   assert.equal(renderer.clippingPlanes.length,0);
   assert.ok(replay.frame().width>=width);
 }
 const inspect={...base(),area:'lining',yaw:-90,plane:'rear',hidden:new Set(['lining','hoist','rotor','belts','panels','ev','rails'])};
 replay.draw(t,{...view,inspect},2);
 assert.equal(road.visible,false);
 for(const n of ['Previous ring','Hoist trolley','Rotary erector','Machine and tunnel conveyors','Invert','Delivery lane']){
   assert.equal(named(n).visible,false,n)
 }
 assert.equal(named('Near lower wall').visible,true);
 const picked=replay.pick(0,0);
 assert.ok(picked&&renderer.planes[0].distanceToPoint(picked)>=0);
 replay.draw(t,{...view,clip:{offset:3,width:4,h:0},zoom:1},2);
 assert.equal(road.visible,true);
 assert.equal(renderer.planes.length,0);
 for(const n of ['Previous ring','Hoist trolley','Rotary erector','Machine and tunnel conveyors','Invert','Delivery lane']){
   assert.equal(named(n).visible,true,n)
 }
 assert.deepEqual(pose(),original)
});

test('A review link restores camera angle, pan, zoom, cut and layer switches',()=>{
 const {viewParams,readView}=require('../public/section-inspect.js');
 const view={...base(),pan:new T.Vector3(1,-2,.375),yaw:-66,pitch:14,plane:'side',depth:34,zoom:3.4,hidden:new Set(['rails','lining'])};
 const fresh=base();
 readView(viewParams(view),fresh);assert.deepEqual(fresh,view);
 readView('0,0,0,0,0,0,0,side,',fresh);assert.deepEqual(fresh,view);
 readView('NaN,1,2,1,1,1,3,rear,ev',fresh);assert.deepEqual(fresh,view)
});
