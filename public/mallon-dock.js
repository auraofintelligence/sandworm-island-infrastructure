import {createLoadout,createSilos,transferParts,siloLayout} from './mallon-loadout.js';
import {createWashPlant,createSandLift} from './mallon-wash-plant.js';
import {chute,haulCycle,loadingTime} from './mallon-haul.js';

// Fixed cameras and a neutral backdrop for the North yard loading sequence.
export function createDock(T){
 const cameras=[
   {name:'Transfer bridge',description:`After washing and screening, two silos hold sand between trucks. A ${siloLayout.length} m conveyor carries it to the loading bay.`,
     eye:[18,11.5,9.5],target:[.5,2.68,-6.5],fov:40},
   {name:'Chute outlet',description:'The hopper directs sand into one tray. The feed stops before the tipper moves.',
     eye:[-3.9,4.56,3.52],target:[-.16,3.58,.04],fov:35},
   {name:'Tipper bay',description:'The 9.2 m tipper turns inside the yard before loading. It pulls forward under the chute and leaves through the east gate.',
     eye:[9.1,3.5,10.34],target:[1.1,2.06,0],fov:30}
 ];
 const wide={name:'Wash to truck',description:`The wash plant feeds a bucket elevator. It lifts screened sand to the two silos. Each has a ${siloLayout.diameter} m internal diameter and ${siloLayout.workingHeight} m of working height.`,
   eye:[60,31,-8],target:[0,6.5,-29],fov:34};
 const scene=new T.Scene(),pi=Math.PI;
 scene.name='Mallon North · sorted sand loadout';
 scene.background=new T.Color(0xc8e0e9);
 scene.fog=new T.FogExp2(0xc8e0e9,.005);
 scene.add(new T.HemisphereLight(0xe2f4ff,0xc8b199,1.68));
 const sun=new T.DirectionalLight(0xfff1d9,2.38);
 sun.position.set(7,12,8);scene.add(sun);
 const rim=new T.DirectionalLight(0xc3efff,.91);
 rim.position.set(-5,4,-8);scene.add(rim);

 // Project silhouettes once onto the slab. Shared camera renderers can leave
 // shadow maps off. The canvas is optional for headless geometry checks.
 const canvas=typeof document==='undefined'?null:document.createElement('canvas');
 const shade=canvas?.getContext('2d');
 if(shade?.setTransform){
   canvas.width=1152;canvas.height=2016;
   shade.setTransform(24,0,0,24,576,1680);
   shade.fillStyle='#152e41'
 }
 const corner=new T.Vector3();
 function footprint(matrix,geo){
   const [x,y,z]=matrix.elements.slice(12,15);
   if(y<=.08||Math.abs(x)>24||z< -70||z>14)return;
   if(!geo.boundingBox)geo.computeBoundingBox();
   const {min,max}=geo.boundingBox,vertices=[];
   for(const x of [min.x,max.x])for(const y of [min.y,max.y])for(const z of [min.z,max.z]){
     corner.set(x,y,z).applyMatrix4(matrix);
     vertices.push([corner.x-corner.y*7/12,corner.z-corner.y*8/12])
   }
   // Two opposite corners of a cuboid see all its projected faces.
   for(const face of [[0,1,3,2],[0,4,5,1],[0,2,6,4],[7,6,4,5],[7,3,2,6],[7,5,1,3]]){
     shade.beginPath();for(const i of face)shade.lineTo(...vertices[i]);shade.fill()
   }
 }
 const {mesh,box,post,part,grain,stone,matte,random,grey,amber,white,steel,finish}=transferParts(T,scene);
 const slab=new T.MeshStandardMaterial({map:grain(27,27),color:0xb8bbb3,roughness:1});
 mesh(new T.PlaneGeometry(130,130),slab).rotation.x=-pi/2;
 for(let i=-5;i<=5;i++){
   box(grey,i*5,.002,0,.019,.004,50);
   box(grey,0,.002,i*5+2.5,50,.004,.019)
 }
 for(const s of [-1,1]){
   box(amber,0,.006,s*1.78,42,.004,.12);
   box(white,0,.006,s*2.04,42,.004,.052);
   for(let i=-10;i<=10;i++)box(white,i*2,.006,s*4.35,1.14,.004,.092);
   for(const x of [-7.3,8.5])box(white,x,.007,s*.24,.86,.006,.15,[0,s*.62,0]);
   for(const x of [-3.75,5.82])box(white,x,.008,s*1.47,.18,.004,.57);
   for(let i=-6;i<=6;i++)box(grey,i*2,.009,s*.97,2,.005,.16);
 }
 for(let i=-6;i<=6;i++){
   const x=i*2.3;
   box(steel,x,.016,-5,.035,.025,.85);
   box(steel,x,.016,-4.57,2.3,.025,.045);
   box(steel,x,.016,-5.43,2.3,.025,.045);
   for(let j=0;j<16;j++)box(grey,x+j*.144,.019,-5,.075,.026,.79)
 }
 // Keep the tree line beyond the full wash plant and lift.
 for(let i=0;i<52;i++){
   const a=i*2*pi/52,r=47+8*random(),x=r*Math.cos(a),z=r*Math.sin(a)-23,h=4+random()*6;
   post(0x776c56,x,h*.38,z,.25,h*.76,matte);
   for(let j=0;j<4;j++)part(stone,matte,[0x577965,0x456d5c,0x769069,0x54806f][j],
     x+random()*3-1.5,h*(.66+.12*j),z+random()*3-1.5,2+random(),2,2.4,[random(),random(),0])
 }
 for(let i=0;i<82;i++){
   const a=i*2*pi/82,r=47+random()*3;
   part(stone,matte,i%2?0x59745c:0x70876a,r*Math.cos(a),.46,r*Math.sin(a)-23,
     3.5,.96+random()*1.44,3.5,[random()*.18,a,0])
 }

 finish();
 const line=createLoadout(T),silos=createSilos(T);
 const plant=createWashPlant(T),lift=createSandLift(T);
 lift.group.rotation.y=plant.group.rotation.y=-pi/2;
 lift.group.position.z=siloLayout.inputZ-lift.outlet.x;
 plant.group.position.z=lift.group.position.z-plant.outlet.x;
 scene.add(line.bridge,silos,lift.group,plant.group);
 if(shade?.setTransform){
   scene.updateMatrixWorld(true);
   const transform=new T.Matrix4();
   // Named particle systems and the moving tipper must not leave an imprint.
   scene.traverse(obj=>{
     if(!obj.isInstancedMesh||obj.name)return;
     for(let i=0;i<obj.count;i++){
       obj.getMatrixAt(i,transform);
       footprint(transform.premultiply(obj.matrixWorld),obj.geometry)
     }
   });
   const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
   mesh(new T.PlaneGeometry(48,84),new T.MeshBasicMaterial({
     map,transparent:true,opacity:.34,depthWrite:false
   }),0,.036,-28).rotation.x=-pi/2
 }
 scene.add(line.truck);
 // Repeat only the approach, loading stop and departure in this close-up.
 // Centre the loading phase on camera 11. The yard follows the full circuit.
 let clock=0,lastRunning;
 function update(seconds,running){
   // Multiple cameras on the wall can request the same frame.
   if(lastRunning===running&&(!running||clock===seconds))return;
   lastRunning=running;
   if(running)clock=seconds;
   const offset=T.MathUtils.euclideanModulo(clock-57.5+9,18)-9;
   const trip=haulCycle(loadingTime+offset);
   line.truck.position.set(trip.z-chute.z,0,chute.x-trip.x);
   line.truck.rotation.y=trip.angle+pi/2;
   line.update(clock,running&&trip.flow,trip.fill);
   plant.update(clock,running);
   lift.update(clock,running)
 }
 update(0,false);
 return {scene,cameras,wide,update}
}
