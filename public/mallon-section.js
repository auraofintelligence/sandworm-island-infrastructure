import {sandTexture} from './section-sand.js';
import {skyline} from './section-skyline.js';

// A second rendering layer on the actual working launch. Local -X is
// advance. The open side of the machine faces the camera at positive Z.
const layer=7;
const clamp=n=>Math.max(0,Math.min(1,n));
const rows=96;

// At the moving face the floor turns up along the tilted cutting plane.
// Truncate the projected invert there so the section never opens in
// front of the cutter. Coordinates here are positive along the drive.
export function exposedFace(cut,nose,teeth){
 const a=nose.rotation.z,s=Math.sin(a),c=Math.cos(a);
 const x=-nose.position.x+teeth*c,y=nose.position.y-teeth*s;
 const bottom=Math.max(cut.start,Math.min(cut.end,x-cut.radius*s));
 return {x,y,s,c,bottom,top:cut.end,low:y-cut.radius*c,high:Math.min(0,y+cut.radius*c)}
}

export function launchSection(T,{group,apron,shed,concrete,sand,cut,column,nose,teeth,liner}){
 const root=new T.Group();root.name='Launch side section';
 const R=cut.radius;
 function mesh(geometry,material,name,x=0,y=0,z=0){
   const m=new T.Mesh(geometry,material);
   m.position.set(x,y,z);m.name=name;root.add(m);return m
 }
 // The near crane posts, canopy, formed rings and cut floor share the
 // section plane. Leave the open machine and both working belts intact.
 const plane=new T.Plane(),normal=new T.Vector3(0,0,-1);
 const clipped=new Set([concrete,sand]);
 // Split finishes once. Apron steel and the bridge/hoist share paint
 // in plan view, but slicing a post must never sever a bolt or sling.
 const finishes=new Map(),original=concrete.color.clone();
 for(const parent of [apron,shed])parent.traverse(o=>{
   if(!o.isMesh||(parent===apron&&o.parent!==apron))return;
   if(!finishes.has(o.material))finishes.set(o.material,o.material.clone());
   o.material=finishes.get(o.material);clipped.add(o.material)
 });
 group.traverse(o=>o.layers.enable(layer));
 // The receiving bin stands entirely in front of the section. It only
 // becomes visible here when the last gantry has passed its position.
 const bin=group.getObjectByName('Sand recovery');
 const sky=new T.HemisphereLight(0xe6f6ff,0xffe0bd,1.5);
 const sun=new T.DirectionalLight(0xfff1d8,2.15);
 sun.position.set(-33,35,22);sun.target.position.set(-18,0,0);
 root.add(sky,sun,sun.target);
 const skyPlane=new T.PlaneGeometry(340,90,1,4);
 const skyColors=[0x4281ae,0x4895c5,0x87c7dc,0xcfe6de,0xffecbc];
 skyPlane.setAttribute('color',new T.Float32BufferAttribute(skyColors.flatMap(col=>{
   const rgb=new T.Color(col).toArray();return [...rgb,...rgb]
 }),3));
 mesh(skyPlane,new T.MeshBasicMaterial({vertexColors:true}),'Daylight',-26,44.9,-81);
 const hills=skyline(T,56);
 hills.scale.setScalar(1.72);hills.position.set(-76,0,-8);
 root.add(hills);
 mesh(new T.BoxGeometry(300,.19,80),new T.MeshLambertMaterial({color:0x7b8650}),
   'Distant ground',-26,-.105,-40-R-.06);
 mesh(new T.PlaneGeometry(300,55),new T.MeshBasicMaterial({color:0x513520}),
   'Far bank',-26,-27.5,-R-.06);

 // Reuse the original dive's seeded sand strata. Only generate the
 // texture for a displayed cutaway, never for background yard previews.
 const tex=typeof globalThis.document?.createElement==='function'?sandTexture(T):null;
 const strata=new T.MeshBasicMaterial({map:tex,color:tex?0xfff7ee:0xc28748,
   vertexColors:true,side:T.DoubleSide});
 const grade=new T.MeshLambertMaterial({color:0x7a8053,side:T.DoubleSide});
 // Run topsoil, grains, contact shadow and section down through a common
 // edge. The UVs are fixed in local metres, so layers stay still on seek.
 const cols=rows+6,depths=[0,.12,.45,2,12,38],stride=depths.length;
 const face=new T.BufferGeometry(),faces=[],tint=[];
 const position=new T.BufferAttribute(new Float32Array(cols*stride*3),3);
 const uv=new T.BufferAttribute(new Float32Array(cols*stride*2),2);
 for(let i=0;i<cols;i++)for(let j=0;j<stride;j++){
   const k=i*stride+j;
   if(i&&j)faces.push(k-stride-1,k-stride,k,k,k-1,k-stride-1);
   const light=[.52,.87,1,1,.82,.27][j];tint.push(light,light,light)
 }
 face.setIndex(faces);face.setAttribute('position',position.setUsage(T.DynamicDrawUsage));
 face.setAttribute('uv',uv.setUsage(T.DynamicDrawUsage));
 face.setAttribute('color',new T.Float32BufferAttribute(tint,3));
 mesh(face,strata,'Exposed sand profile').frustumCulled=false;
 const caps=[0,1].map(()=>mesh(new T.BoxGeometry(1,.044,R+.06),grade,
   'Ground surface',0,-.023,-(R+.06)/2));
 // Where the crown first drops below the surface, close the soil above
 // it as well. This happens only near the end of the small pilot dive.
 const crown=new T.BufferGeometry(),cover=[],roofTint=[];
 const roof=new T.BufferAttribute(new Float32Array((rows+1)*6),3);
 const roofUV=new T.BufferAttribute(new Float32Array((rows+1)*4),2);
 for(let i=0;i<=rows;i++){
   if(i)cover.push(2*i-2,2*i-1,2*i,2*i,2*i-1,2*i+1);
   roofTint.push(1,1,1,.52,.52,.52)
 }
 crown.setIndex(cover);crown.setAttribute('position',roof.setUsage(T.DynamicDrawUsage));
 crown.setAttribute('uv',roofUV.setUsage(T.DynamicDrawUsage));
 crown.setAttribute('color',new T.Float32BufferAttribute(roofTint,3));
 const lid=mesh(crown,strata,'Soil over the crown');lid.frustumCulled=false;
 function profile({bottom,top,high}){
   let k=0;
   const columnAt=(x,y)=>{
     for(const d of depths){
       position.setXYZ(k,-x,y-d,0);
       uv.setXY(k++,-x/12,1+(y-d)/12)
     }
   };
   columnAt(-130,0);
   for(let i=0;i<=rows;i++){
     const x=cut.start+(bottom-cut.start)*i/rows;
     const {h,c}=column(x);
     columnAt(x,Math.min(0,h-R/c))
   }
   // The excavated face is bracketed between the two centres of
   // contact along the latest tooth plane, never a pre-dug ramp.
   columnAt(top,high);columnAt(top,high);
   columnAt(top,0);columnAt(180,0);
   position.needsUpdate=uv.needsUpdate=true;
   const start=cut.start;
   caps[0].position.x=(130-start)/2;caps[0].scale.x=130+start;
   caps[1].position.x=-(180+top)/2;caps[1].scale.x=180-top;
   lid.visible=high<0;
   if(lid.visible){
     // Use the exact swept crown rather than an assumed portal depth.
     for(let i=0;i<=rows;i++){
       const x=start+(top-start)*i/rows,{h,c}=column(x),y=Math.min(0,h+R/c);
       roof.setXYZ(2*i,-x,0,0);roof.setXYZ(2*i+1,-x,y,0);
       roofUV.setXY(2*i,-x/12,1);roofUV.setXY(2*i+1,-x/12,1+y/12)
     }
     roof.needsUpdate=roofUV.needsUpdate=true
   }
 }

 const pose=new T.Object3D();
 // Cutting a ring with a plane leaves the exposed top and bottom edges
 // hollow. Close both at the measured intrados and extrados, preserving
 // each joint. The real curved far half and its sockets remain visible.
 const {total,outer,inner,pitch,track,liningStart,count}=liner;
 const edges=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({
   color:0xe5e0cf,roughness:.85
 }),total*2);
 edges.name='Lining section edges';edges.frustumCulled=false;root.add(edges);
 for(let i=0;i<total;i++){
   const p=track(liningStart+(i+.5)*pitch);
   for(const [j,side] of [-1,1].entries()){
     const r=(inner+outer)*side/4;
     pose.position.set(p.x-r*Math.sin(p.tilt),p.y+r*Math.cos(p.tilt),.012);
     pose.rotation.set(0,0,p.tilt);pose.scale.set(pitch-.014,(outer-inner)/2,.016);
     pose.updateMatrix();edges.setMatrixAt(2*i+j,pose.matrix)
   }
 }
 // Representative particles in the cutting zone, not extra stock.
 // Their phase depends on actual penetration and reverses on rewind.
 const n=164;
 const dust=new T.InstancedMesh(new T.IcosahedronGeometry(1),new T.MeshLambertMaterial(),n);
 dust.name='Cutting face sand';dust.frustumCulled=false;root.add(dust);
 dust.instanceMatrix.setUsage(T.DynamicDrawUsage);
 const fraction=n=>n-Math.floor(n);
 const seeds=Array.from({length:n},(_,i)=>{
   dust.setColorAt(i,new T.Color([0xf5dd9e,0xaa7133,0xe3983c,0xf8edbe][i%4]));
   return fraction(Math.sin(718.51*i)*1475.6)
 });
 function grains({x,y,s,c,low,high}){
   const stroke=cut.end-cut.start;
   dust.count=stroke>0?Math.floor(n*clamp((high-low)/R)):0;
   for(let i=0;i<dust.count;i++){
     const seed=seeds[i],p=fraction(stroke*(.77+seed*.2)+i*.613);
     const height=high-low,r=.023+.053*seed;
     const fy=high-height*(.035+.9*p*p);
     const d=(fy-y)/c,w=Math.sqrt(Math.max(0,R*R-d*d));
     const lateral=seeds[(i+19)%n];
     // Keep grains on the leading edge of the rotating cutter.
     const kick=.08+.19*Math.sin(Math.PI*p)*lateral;
     pose.position.set(-x-d*s-kick*c,fy-kick*s,w*(.15+.75*lateral));
     pose.rotation.set(p*9+seed,p*13,i);pose.scale.set(r,.78*r,.8*r);
     pose.updateMatrix();dust.setMatrixAt(i,pose.matrix)
   }
   dust.instanceMatrix.needsUpdate=true
 }
 root.traverse(o=>o.layers.set(layer));
 group.add(root);
 function update(){
   if(!root.visible)return;
   group.updateWorldMatrix(true,false);
   plane.set(normal,.012).applyMatrix4(group.matrixWorld);
   const edge=exposedFace(cut,nose,teeth);
   profile(edge);grains(edge);edges.count=2*count();
   bin.traverse(o=>cut.end>cut.start?o.layers.enable(layer):o.layers.disable(layer))
 }
 function show(visible){
   root.visible=visible;
   if(visible)concrete.color.set(0x84949a);else concrete.color.copy(original);
   for(const material of clipped){
     material.clippingPlanes=visible?[plane]:null;
     material.needsUpdate=true
   }
   update()
 }
 return {show,update}
}
