const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {sectionLining}=require('../public/section-lining.js');
const {bridgeExtra}=require('../public/cutterhead-train.js');
const {pieces,start,trip,step,operation,inner,ringWidth,ringOffset}=require('../public/section-cycle.js');

const half=ringWidth/2,tol=.0002,probe=new T.Vector3();
// In the two flat assembly bays the working ring's centre is our origin.
// Check the installed wall as a continuous solid, including the optically
// transparent panels. Pins, sockets and seals are mating features.
function inWall({x,y,z},count){
 if(x>half-tol||y*y+z*z<(inner+tol)**2)return false;
 if(x<-half+tol)return true;
 return pieces.slice(0,count).some(p=>Math.cos(p.angle-Math.atan2(z,-y))>Math.cos(p.half-.003))
}
function screwGap({x,y,z}){
 const offset=ringOffset-x,run=4.519+bridgeExtra-.97,slope=(.674+.386)/run;
 const h=y+.386-(offset-.97)*slope;
 const t=(offset-.97+slope*(y+.386))/(run*(1+slope*slope));
 const band=[0,.18,.38,.6,.8,.95].some(a=>t>=a&&t<=a+.019);
 return Math.sqrt(h*h/(1+slope*slope)+z*z)-(band?.138:.123)
}
const coords=v=>v.toArray().map(n=>n.toFixed(4)).join(' ');
function samples(g){
 // Rounded lips and concrete profiles share vertices. Keep the true profile,
 // including the four outer corners, at several stations along its width.
 const p=g.attributes.position,points=[];
 for(let i=0;i<52*6;i+=6){
   const a=new T.Vector3().fromBufferAttribute(p,i);
   for(const side of [i,i+1]){
     const b=a.clone().fromBufferAttribute(p,side);
     for(const r of [inner,(1+inner)/2,1]){
       for(let j=-4;j<=4;j++)points.push(new T.Vector3(j*(half-.004)/4,1+(b.y-1)*r,b.z*r))
     }
   }
 }
 return points
}
// The tandem guide sectors are extruded along X. Undo rotateY(π/2)
// to test in the original shape plane, including the open inner arc.
const profiles=new WeakMap();
function inGuide(points,y,z){
 let inside=false;
 for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i];
   if((a.y>y)!==(b.y>y)&&-z<a.x+(b.x-a.x)*(y-a.y)/(b.y-a.y))inside=!inside
 }
 return inside
}
function volumes(ring){
 const checks=[];
 for(const name of ['Hydraulic thrust legs','Thrust sleeves','Thrust pistons','Ram collars','Thrust shoes','Thrust rings']){
   const obj=ring.getObjectByName(name);
   if(name==='Thrust rings'&&!profiles.has(obj.geometry)){
     const {shapes,options}=obj.geometry.parameters;
     profiles.set(obj.geometry,shapes.getPoints(options.curveSegments))
   }
   const profile=profiles.get(obj.geometry);
   for(let n=0;n<obj.count;n++){
     const inv=new T.Matrix4();obj.getMatrixAt(n,inv);
     const min=inv.elements[12]-Math.abs(inv.elements[0])/2;
     const box=name==='Thrust shoes';
     checks.push({name,n,min,inv:inv.invert(),box,profile})
   }
 }
 return checks
}
function collision(point,items){
 if(point.y**2+point.z**2<.79**2)return;
 for(const {name,n,min,inv,box,profile} of items){
   if(point.x<min-tol)continue;
   const {x,y,z}=probe.copy(point).applyMatrix4(inv);
   if(Math.abs(x)<.49995&&(profile?inGuide(profile,y,z):box?Math.max(Math.abs(y),Math.abs(z))<.4999:y*y+z*z<.9999))return name+' '+n
 }
}
function sweep(mode,callback){
 const {group,update}=sectionLining(T,mode),ring=group.getObjectByName('Working ring');
 const data=new Map(),v=new T.Vector3();
 for(const [i,piece] of pieces.entries()){
   for(let j=0;j<200;j++){
     const op=operation(start+trip+(i+j/200)*step);
     update(op.face,op,op.ring-1);
     ring.position.set(0,0,0);ring.updateMatrixWorld(true);
     const panel=ring.getObjectByName(piece.name);
     if(!panel)continue;
     const label=piece.name+' at '+(j/200).toFixed(3);
     const visit=(obj,fn)=>{
       if(!data.has(obj.geometry))data.set(obj.geometry,obj===panel?samples(obj.geometry):
         Array.from({length:obj.geometry.attributes.position.count},(_,k)=>new T.Vector3().fromBufferAttribute(obj.geometry.attributes.position,k)));
       for(const pt of data.get(obj.geometry))fn(v.copy(pt).applyMatrix4(obj.matrixWorld))
     };
     callback({op,panel,ring,visit,label,i})
   }
 }
}
for(const mode of ['nested','tandem']){
test(mode+' · Each moving sector clears the screw, the previous ring, installed neighbours and thrust hardware',()=>{
 sweep(mode,({op,panel,ring,visit,label,i})=>{
   if(!op.inHand)return;
   const items=volumes(ring);
   visit(panel,p=>{
     const conflict=inWall(p,i)?'wall':screwGap(p)<-tol?'screw':collision(p,items);
     if(conflict)assert.fail(label+' enters '+conflict+' at '+coords(p))
   })
 })
});
test(mode+' · The rotary tool, radial ways and slides clear the screw and installed wall throughout each swing and return',()=>{
 sweep(mode,({ring,visit,label,i,op})=>{
   const items=volumes(ring);
   ring.getObjectByName('Rotary erector').traverse(obj=>{
     if(!obj.isMesh)return;
     visit(obj,p=>{
       const conflict=inWall(p,i)?'wall':screwGap(p)<-tol?'screw':collision(p,items);
       if(conflict)assert.fail(label+' '+obj.parent.name+' '+coords(obj.position)+' enters '+conflict+' at '+coords(p))
     })
   })
 })
});
}

test('Bearing stays and all 24 barrel connections follow the shield on the dive and recovery curves',()=>{
 const {breaks}=require('../public/cutterhead-train.js');
 const {joint}=require('../public/section-path.js');
 const {group,update}=sectionLining(T);
 const rotor=group.getObjectByName('Rotary erector'),rods=group.getObjectByName('Hydraulic thrust legs');
 const p=new T.Vector3(),m=new T.Matrix4();
 for(let j=0;j<=900;j++){
   const s=j/10;
   update(s,null,0);group.updateMatrixWorld(true);
   const nose=joint(s,0,breaks[1]);
   const at=(station,h,z)=>new T.Vector3(breaks[1]/2-station,h,z)
     .applyAxisAngle(new T.Vector3(0,0,1),nose.angle)
     .add(new T.Vector3(nose.x,nose.y,0));
   for(const side of [-1,1]){
     p.set(ringOffset-2.197,-.49,side*.226).applyMatrix4(rotor.matrixWorld);
     assert.ok(p.distanceTo(at(2.197,-.49,side*.226))<1e-6,'Detached support at '+s)
   }
   for(let k=0;k<rods.count;k++){
     const a=(Math.floor(k/2)+.5)*Math.PI/6,t=k%2?.054:-.054;
     const end=at(1.32,-.861*Math.cos(a)+t*Math.sin(a),.861*Math.sin(a)+t*Math.cos(a));
     rods.getMatrixAt(k,m);
     p.set(.5,0,0).applyMatrix4(m).applyMatrix4(rods.matrixWorld);
     assert.ok(p.distanceTo(end)<1e-6,'Rod '+k+' missed barrel at '+s)
   }
 }
});
