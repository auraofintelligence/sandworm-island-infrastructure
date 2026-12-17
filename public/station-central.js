import {centralSite} from './mallon-layout.js?v=lot2';
import {mallonAxis} from './station-axis.js?v=4';
import {proposedStation,siteRoutes,parkingAccess} from './mallon-future.js?v=lot2';
import {profile} from './station-profile.js';
import {garden} from './station-trees.js';

// Both the surface mesh and the plan overlay come from the after-works yard.
// Keep the running bore on the same centre line as the launch and pavilion.
export function centralStation(T,route){
 const axis=mallonAxis(T,route),parking=proposedStation(T,centralSite,axis);
 const plan=parking.userData.plan;
 if(!plan)throw Error('The central parking footprint falls outside Mallon North.');
 const {angle:yaw,x,z}=plan,c=Math.cos(yaw),s=Math.sin(yaw);
 const point=(u,v=profile.trackZ)=>[x+u*c+(v-profile.trackZ)*s,z-u*s+(v-profile.trackZ)*c];
 const camera=([a,b,u,y,v,h])=>{
   const [east,south]=point(u,v);
   return [a+yaw,b,east,y,south,h];
 };
 const place=group=>{
   const [east,south]=point(0,0);
   group.position.set(east,0,south);group.rotation.y=yaw;group.updateMatrix();
 };
 return {parking,plan,bearing:axis.bearing,point,camera,place,
   guide:siteRoutes(T,centralSite,axis,route,'central')};
}

export function treePositions(plan){
 const drives=parkingAccess(plan),positions=[];
 const c=Math.cos(plan.angle),s=Math.sin(plan.angle);
 const xs=centralSite.lot.map(p=>p[0]),zs=centralSite.lot.map(p=>p[1]);
 for(let x=Math.min(...xs);x<Math.max(...xs);x+=10)for(let z=Math.min(...zs);z<Math.max(...zs);z+=10){
   const a=x+2.7*Math.sin(z+x),b=z+2.7*Math.cos(z-x);
   const u=(a-plan.x)*c-(b-plan.z)*s,v=(a-plan.x)*s+(b-plan.z)*c;
   if(!centralSite.fits(a,b,5,5)||Math.abs(u-plan.offset)<plan.width/2+5&&Math.abs(v)<plan.depth/2+5)continue;
   if(drives.some(([[x0,z0],[x1,z1]])=>{
     const dx=x1-x0,dz=z1-z0;
     const t=Math.max(0,Math.min(1,((a-x0)*dx+(b-z0)*dz)/(dx*dx+dz*dz||1)));
     return Math.hypot(a-x0-t*dx,b-z0-t*dz)<9;
   }))continue;
   positions.push([a,b]);
 }
 return positions;
}

export function centralSurface(T,group,station,actors){
 const {parking,plan}=station;
 group.add(parking);
 const outline=centralSite.lot.map(([x,z])=>new T.Vector2(x,-z));
 const land=new T.Mesh(new T.ExtrudeGeometry(new T.Shape(outline),{depth:2,bevelEnabled:false}),
   new T.MeshStandardMaterial({color:0x66774b,roughness:1}));
 land.rotation.x=-Math.PI/2;land.position.y=-2;land.receiveShadow=true;
 const rim=new T.LineLoop(new T.BufferGeometry().setFromPoints(centralSite.lot.map(([x,z])=>new T.Vector3(x,.06,z))),
   new T.LineBasicMaterial({color:0xffce73}));
 group.add(land,rim);
 // Illustrative canopy beyond the parking rectangle and its access drives.
 const prototype=new T.Group(),trees=garden(T,prototype),poses=[],temp=new T.Object3D();
 trees.gum(0,0,10,8);trees.finish();
 for(const [a,b] of treePositions(plan)){
   temp.position.set(a,0,b);temp.rotation.y=a;temp.scale.setScalar(1+.2*Math.sin(b));temp.updateMatrix();
   poses.push(temp.matrix.clone());
 }
 for(const tree of prototype.children){
   const row=new T.InstancedMesh(tree.geometry,tree.material,poses.length);
   poses.forEach((m,i)=>row.setMatrixAt(i,m));
   row.castShadow=tree.castShadow;row.receiveShadow=tree.receiveShadow;group.add(row);
 }
 const end=plan.width/2-8;
 for(const side of [-1,1])for(let i=0;i<4;i++){
   const walk=side*(1+i*.69);
   const to=plan.offset+side*end;
   if(side*to>11)actors.addPerson(parking,side*(8+i*.6),.21,walk,to,walk,120+i);
 }
}
