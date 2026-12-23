import {pieces,ringOffset,ringWidth,inner,portal,axialGap,shoeClearance,radiusMetres} from './section-cycle.js';

// Distances are in lining radii. A pair of stepped rams per station keeps
// the centre open. At full reach the foot meets the old ring. One ring
// width inboard it meets the new face. Retract the remaining clearance
// only while swinging a segment through that bay.
const pivot=1.32,foot=.102,half=ringWidth/2;
// Two nominal 1.70 m travel limits in series. The flat assembly cycle
// needs less than their sum. Keep the balance for differential travel on
// the outside of the launch and return bends. No force rating is inferred.
export const thrustLimits=Object.freeze({
 total:3.40/radiusMetres,
 barrel:.90,transfer:axialGap+shoeClearance,advance:ringWidth,
 closed:ringOffset-pivot-foot-half-axialGap-shoeClearance
});
export function thrustStroke(run,mode='nested'){
 const {barrel,transfer,total,closed}=thrustLimits;
 const travel=Math.max(0,Math.min(total,run-closed));
 // In tandem mode the intermediate carriage moves on the original
 // cylinders. An identical stroke behind it makes up the remaining gap.
 const limit=mode==='tandem'?total/2:transfer;
 const outer=Math.min(travel,limit),inner=travel-outer;
 const seat=(closed-barrel)/2;
 return {outer,inner,firstLimit:limit,secondLimit:total-limit,sleeve:seat+outer,rod:seat+inner,length:closed+travel}
}
// Thrust station coordinates match the twelve pairs of cylinder barrels in
// cutterhead-train. Each yoke bears against the flat end of one sector.
export function thrustStations(T,root){
 const metal=new T.MeshStandardMaterial({roughness:.39,metalness:.4});
 const pose=new T.Object3D(),colour=new T.Color(),batches=[];
 function batch(name,g,n){
   const m=new T.InstancedMesh(g,metal,n);
   m.name=name;m.frustumCulled=false;
   m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.count=0;
   root.add(m);batches.push(m);
   return (a,x,r,t,l,h,w,c,pitch=0,dy=0)=>{
     const i=m.count++,sin=Math.sin(a),cos=Math.cos(a);
     pose.position.set(x,-r*cos+t*sin+dy,r*sin+t*cos);
     pose.rotation.set(-a,0,pitch,'ZXY');pose.scale.set(l,h,w);pose.updateMatrix();
     m.setMatrixAt(i,pose.matrix);m.setColorAt(i,colour.setHex(c))
   }
 }
 const drum=(n,r=1)=>new T.CylinderGeometry(r,1,1,n).rotateZ(-Math.PI/2);
 const barrel=batch('Hydraulic thrust legs',drum(24),24);
 const sleeve=batch('Thrust sleeves',drum(24),24);
 const rod=batch('Thrust pistons',drum(20),24);
 // Twelve split sectors at either end of the second barrel bank.
 // A continuous hoop here would lock every shoe into one common stroke.
 const arc=new T.Shape(),a0=-Math.PI/2-.227,a1=-Math.PI/2+.227;
 arc.absarc(0,0,.934,a0,a1,false);arc.absarc(0,0,.831,a1,a0,true);arc.closePath();
 const rail=new T.ExtrudeGeometry(arc,{depth:1,bevelEnabled:false,curveSegments:10})
   .translate(0,0,-.5).rotateY(Math.PI/2);
 const support=batch('Thrust rings',rail,24);
 const plate=batch('Thrust shoes',new T.BoxGeometry(),48);
 const collar=batch('Ram collars',drum(20),72);
 const locator=batch('Ring locator pins',drum(16),24);
 const point=batch('Locator tapers',drum(16,.38),24);
 const bolt=batch('Recessed ring bolts',drum(16),6);
 const nut=batch('Bolt heads',drum(6),6);
 const stations=Array.from({length:12},(_,i)=>{
   const a=(i+.5)*Math.PI/6;
   const index=pieces.findIndex(p=>Math.cos(a-p.angle)>Math.cos(p.half));
   return {a,index}
 });
 const anchor=ringOffset-pivot;
 function pins(part,x){
   for(const side of [-1,1]){
     const a=part.angle+part.half*.74*side,r=inner+(1-inner)*.4;
     locator(a,x+.022,r,0,.048,.011,.011,0xc3d3da);
     point(a,x+.052,r,0,.012,.011,.011,0xf8b548)
   }
 }
 return (s,op,tool,completed,mount,pitch,mode='nested')=>{
   const tandem=mode==='tandem';
   let sample;
   const cosine=Math.cos(pitch),sine=Math.sin(pitch);
   for(const m of batches)m.count=0;
   const last=portal+completed*ringWidth-(s-ringOffset);
   for(const [station,{a,index}] of stations.entries()){
     const engaged=op?.working&&op.i===index;
     // Park with the sleeves in when no lining is within reach.
     let x=completed&&last>=-half-1e-7?last:half+axialGap+shoeClearance;
     if(op&&!op.inbound){
       x=-half+(engaged?op.joint.extension:index<op.placed?ringWidth:0)
     }
     // Free the bordering station when a wide segment passes the shoulder
     // of the invert or crown. Return it to the same panel once seated.
     if(op?.working&&!engaged&&Math.cos(a-pieces[op.i].angle)>Math.cos(pieces[op.i].half+(tandem?Math.PI/12+.01:.26))){
       x+=(half+axialGap+shoeClearance-x)*op.joint.retract*(1-op.joint.bolt)
     }
     const pressing=engaged&&op.joint.contact>.99&&op.joint.bolt<1;
     // Leave the two dowels proud of the exposed end. The contact toe
     // sits inboard of each dowel. A deeper back plate clears its tip.
     const toe=pieces[index].degrees===45?a-Math.sign(Math.sin(a-pieces[index].angle))*.101:a;
     // Resolve the two clevises against the same rigid shoe. On grades
     // each pivot follows the nose chord, not the local lining tangent.
     const pair=[-.054,.054].map(t=>{
       const y=-.861*Math.cos(a)+t*Math.sin(a);
       const end=mount.x+anchor*cosine-y*sine;
       const dy=mount.y+anchor*sine+y*(cosine-1);
       const limit=len=>end-Math.sqrt(Math.max(0,len*len-dy*dy))-foot;
       const {closed,total}=thrustLimits;
       return {t,end,dy,min:limit(closed+total),max:limit(closed)}
     });
     x=Math.max(pair[0].min,pair[1].min,Math.min(x,pair[0].max,pair[1].max));
     const shoe=x+foot;
     for(const {t,end,dy} of pair){
       const run=end-shoe,length=Math.hypot(run,dy),tilt=Math.atan2(dy,run);
       const stroke=thrustStroke(length,mode),fixed=thrustLimits.barrel;
       if(!sample||engaged)sample={...stroke,instance:2*station+Number(t>0)};
       // Draw only the exposed lengths. Each gland stays on the end
       // of its parent tube, even at a backwards seek or a hard stop.
       const tube=(draw,from,to,r,c)=>{
         const mid=(from+to)/2;
         draw(a,end-mid*run/length,.861,t,to-from,r,r,c,tilt,dy*(1-mid/length))
       };
       const gland=fixed+stroke.sleeve;
       if(tandem){
         // Split guide rings ride on the first pair of piston heads.
         // Bolt a second pair of full-length cylinders between them.
         const start=stroke.sleeve;
         tube(barrel,0,start,.027,0xc9d5de);
         // Socket overlaps absorb differential pitch across a pair on grades.
         tube(collar,start-.035,start+.013,.043,0x364c62);
         tube(sleeve,start+.041,gland-.041,.046,0x33648a);
         tube(collar,gland-.013,gland+.020,.042,0xcb532f);
         if(t<0){
           for(const mid of [start+.027,gland-.027]){
             const along=mid/length;
             support(a,end-run*along,0,0,.054,1,1,0xf2b457,0,dy*(1-along))
           }
         }
       }else{
         tube(barrel,0,fixed,.049,0x36556c);
         tube(sleeve,fixed,gland,.038,0xe6a044);
         tube(collar,fixed-.046,fixed,.052,0xced9d6);
         tube(collar,gland-.036,gland,.043,0x243944)
       }
       tube(rod,gland,stroke.length,.027,0xd5e5ec);
       tube(collar,stroke.length-.045,stroke.length,.044,0x445466)
     }
     plate(a,x+.084,.91,0,.036,.162,.224,pressing?0xffaa31:0xe2e7e0);
     plate(toe,x+.033,.941,0,.066,.087,.13,pressing?0x28c7b6:0x39474e)
   }
   if(op){
     for(const [i,p] of pieces.entries()){
       if(op.inbound||i>=op.placed)pins(p,last);
       if(i<op.placed||op.working&&i===op.i&&op.joint.radial>.99){
         const fitted=i<op.placed,b=fitted?1:op.joint.bolt;
         const x=(fitted?0:tool.x)-half+.092-.092*b;
         const r=inner+(1-inner)*.4;
         bolt(p.angle,x,r,0,.151,.01,.01,0x8696ac);
         nut(p.angle,x+.076,r,0,.014,.021,.021,0xfbb348);
       }
     }
   }
   for(const m of batches){
     m.instanceMatrix.needsUpdate=true;
     if(m.instanceColor)m.instanceColor.needsUpdate=true
   }
   return sample
 }
}
