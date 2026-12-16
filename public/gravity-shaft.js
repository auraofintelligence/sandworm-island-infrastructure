// Shaft bank in longitudinal section. The front half of each lined bore is
// cut away between the landing pad and the surface collar. Display units are m.
const sides=[-1,1], travel=20, axle=27.74, anchor=4.58, drumRadius=.43;
const centres=Array.from({length:6},(_,i)=>(i-2.5)*5.2);
const bandColours=[0xf6ae25,0x17bcba,0xff7951,0x63adff,0xe4bc48,0x4ac893];

export function gravityShaft(T){
 const part=(parent,name,x=0,y=0,z=0)=>{
   const obj=new T.Group();obj.name=name;obj.position.set(x,y,z);parent?.add(obj);return obj
 };
 const group=part(null,'Underground gravity battery'),ground=part(group,'Strata'),
   gallery=part(group,'Service tunnel'),lining=part(group,'Shaft liners and guides'),
   deck=part(group,'Reversible drives'),solar=part(group,'Solar and distribution');
 const black=0x0f1c27,navy=0x213548,steel=0x4b6577,grey=0x93acb8,white=0xd0ddd9,
   teal=0x0c8383,yellow=0xffaf24,cream=0xf1dfb2;
 const metal=new T.MeshStandardMaterial({roughness:.52,metalness:.23});
 const rock=new T.MeshStandardMaterial({roughness:1,side:T.DoubleSide});
 const lamp=new T.MeshBasicMaterial({color:0x92dcf3});
 const ice=new T.MeshBasicMaterial({color:0xb2f1f8});
 const cube=new T.BoxGeometry(),cyl=new T.CylinderGeometry(1,1,1,32);
 const pin=new T.CylinderGeometry(1,1,1,8);
 const pi=Math.PI,tau=pi*2;
 const vertical=new T.Vector3(0,1,0),along=new T.Vector3(1,0,0);
 const rot=(axis,angle)=>new T.Quaternion().setFromAxisAngle(axis,angle);
 const horizontal=rot(new T.Vector3(0,0,1),-pi/2);
 const batches=new Map(),pose=new T.Object3D();
 function add(g,geo,col,x,y,z,w,h,d,q,mat=metal){
   if(col===lamp||col===ice)mat=col;
   const key=geo.id+'-'+mat.id;
   if(!batches.has(g))batches.set(g,new Map());
   const batch=batches.get(g);
   if(!batch.has(key))batch.set(key,{geo,mat,items:[]});
   pose.position.set(x,y,z);pose.scale.set(w,h,d);
   if(q)pose.quaternion.copy(q);else pose.rotation.set(0,0,0);
   pose.updateMatrix();batch.get(key).items.push([pose.matrix.clone(),col])
 }
 const box=(g,...args)=>add(g,cube,...args);
 const disk=(g,c,x,y,z,r,h,q)=>add(g,cyl,c,x,y,z,r,h,r,q);
 function beam(g,c,a,b,w,d=w,geom=cube){
   const p=new T.Vector3(...a),v=new T.Vector3(...b).sub(p),length=v.length();
   p.addScaledVector(v,.5);
   add(g,geom,c,p.x,p.y,p.z,w,length,d,new T.Quaternion().setFromUnitVectors(vertical,v.normalize()))
 }

 // The rock face follows six actual half-cylinder voids. Every shared bed
 // boundary is evaluated identically on both sides of the contact.
 const face=[[-18.4,0]];
 for(const x of centres)for(let k=0;k<=32;k++){
   const a=k*pi/32;face.push([x-2.34*Math.cos(a),-2.34*Math.sin(a)])
 }
 face.push([18.4,0],[18.4,-6.8],[-18.4,-6.8]);
 const outline=face.map(([x,z])=>new T.Vector2(x,z));
 const triangles=T.ShapeUtils.triangulateShape(outline,[]);
 const rockBed=(h,x,z)=>h===0||h===26?h:h+Math.sin(.34*x+.2*z+h*.086)*.31+.055*z+.012*x;
 const depths=[0,2.6,3.2,5.7,8.6,9,11.3,14.8,15.5,16.1,19.8,22.6,24.7,25.3,26];
 const shades=[0x67574f,0x544c49,0x7a6454,0x855f4b,0xa07755,0x865e45,0x916d56,
   0x6b5950,0x7d604e,0xa47e5c,0xb89268,0xd0a576,0x866449,0x536b55];
 const positions=[],colours=[];
 for(let n=0;n<shades.length;n++){
   const c=new T.Color(shades[n]);
   const vertex=(i,upper)=>{
     const [x,z]=face[i];positions.push(x,rockBed(depths[n+upper],x,z),z);
     colours.push(c.r,c.g,c.b)
   };
   for(let i=0;i<face.length;i++){
     const j=(i+1)%face.length;
     vertex(i,0);vertex(j,0);vertex(j,1);
     vertex(j,1);vertex(i,1);vertex(i,0)
   }
   if(n===0)for(const [a,b,c] of triangles){vertex(c,0);vertex(b,0);vertex(a,0)}
   if(n===shades.length-1)for(const [a,b,c] of triangles){vertex(a,1);vertex(b,1);vertex(c,1)}
 }
 const strata=new T.BufferGeometry();
 strata.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 strata.setAttribute('color',new T.Float32BufferAttribute(colours,3));
 strata.computeVertexNormals();
 const stone=rock.clone();stone.vertexColors=true;
 const mass=new T.Mesh(strata,stone);mass.receiveShadow=true;mass.name='Cut earth';ground.add(mass);
 // Fine broken seams on the section plane only.
 for(let n=0;n<540;n++){
   const x=(n*.618033989%1-.5)*36.6;
   if(centres.some(cx=>Math.abs(x-cx)<2.44))continue;
   const y=.14+(n*.414213562%1)*24.85;
   box(ground,n%2?0x70523c:0xd3a879,x,y,.007,.07+.135*(n%7)/7,.024+.02*(n%3),.014,rot(new T.Vector3(0,0,1),.18*Math.sin(n)),rock)
 }

 // A lined horizontal gallery is structurally separated from the pits.
 const half=new T.CylinderGeometry(1,1,1,32,1,true,pi/2,pi);
 const tunnelY=-2.54;
 box(ground,0x67574f,0,-.23,-3.4,36.8,.46,6.8,null,rock);
 box(ground,0x594c42,0,tunnelY,-4.44,36.8,4.16,4.72,null,rock);
 box(ground,0x604e46,0,-4.91,-3.4,36.8,.58,6.8,null,rock);
 const collar=new T.Shape();collar.absarc(0,0,2.07,0,tau,false);
 const bore=new T.Path();bore.absarc(0,0,1.76,0,tau,true);collar.holes.push(bore);
 const portalRing=new T.ExtrudeGeometry(collar,{depth:.28,curveSegments:24,bevelEnabled:false});
 for(let n=0;n<24;n++){
   const x=(n-11.5)*1.53;
   add(gallery,half,n%2?0x667980:0x738389,x,tunnelY,0,1.83,1.521,1.83,horizontal,rock);
   for(const s of sides)box(gallery,grey,x,tunnelY+1.953*s,0,1.523,.244,.087);
   if(n%3===1)box(gallery,ice,x,-1.09,-.91,1.3,.082,.089)
 }
 for(const s of sides){
   const q=rot(vertical,s*pi/2);
   for(let n=0;n<4;n++)add(gallery,portalRing,n===3?yellow:steel,s*(18.36+.28*n),tunnelY,0,1,1,1,q);
   add(gallery,portalRing,grey,s*19.48,tunnelY,0,1,1,.4,q)
 }
 for(let n=0;n<3;n++)beam(gallery,[yellow,teal,white][n],[-19.34,-2.2-.25*n,-1.60],[19.34,-2.2-.25*n,-1.60],.073,.073,pin);
 box(gallery,navy,0,-3.96,0,39.1,.22,1.88);
 for(const s of sides)box(gallery,grey,0,-3.78,s*.64,39.1,.14,.11);
 for(let j=-17;j<=17;j++)box(gallery,steel,j*1.1,-3.84,0,.22,.075,1.87);

 // Each bore has separate lining rings, two guide rails and a buffered seat.
 const circle=new T.Shape();circle.absarc(0,0,2.41,0,tau,false);
 const opening=new T.Path();opening.absarc(0,0,2.1,0,tau,true);circle.holes.push(opening);
 const cap=new T.ExtrudeGeometry(circle,{depth:.3,curveSegments:24,bevelEnabled:false});
 for(const x of centres){
   for(let j=0;j<13;j++){
     const y=1+j*2;
     add(lining,half,j%2?0x344c5b:0x3b5565,x,y,0,2.18,1.974,2.18,null,rock);
     for(const s of sides){
       box(lining,grey,x+s*2.255,y,0,.163,1.974,.076);
       box(lining,navy,x+s*2.258,y,.052,.087,1.89,.037);
       box(lining,j%5===0?yellow:white,x+s*2.26,y-.68,.08,.134,.093,.049)
     }
   }
   for(const s of sides){
     box(lining,steel,x+s*2.112,13,-.04,.174,26,.231);
     box(lining,white,x+s*2.012,13,-.04,.051,26,.158);
     for(let n=1;n<=5;n++)box(lining,ice,x+s*1.42,n*4.5,-1.59,.098,1.2,.064)
   }
   disk(lining,navy,x,-.13,0,2.22,.26);
   add(deck,cap,steel,x,26,0,1,1,1,rot(along,-pi/2))
 }

 const glyphs=['abcdef','bc','abged','abgcd','fbgc','afgcd','afgecd'];
 const digit={a:[0,.5,.54,.105],b:[.265,.25,.1,.411],c:[.265,-.25,.1,.411],
   d:[0,-.5,.54,.105],e:[-.265,-.25,.1,.411],f:[-.265,.25,.1,.411],g:[0,0,.54,.105]};
 const weights=[],drives=[];
 centres.forEach((x,index)=>{
   const colour=bandColours[index],i=index+1;
   const body=part(group,'Sand weight '+i,x);
   weights.push(body);
   disk(body,black,0,.16,0,1.854,.32);
   disk(body,cream,0,2.14,0,1.805,3.72);
   disk(body,navy,0,4.09,0,1.866,.22);
   for(const h of [.38,1.06,3.24,3.91]){
     disk(body,h===1.06||h===3.24?steel:colour,0,h,0,1.884,.16)
   }
   for(let k=0;k<12;k++){
     const a=k*pi/6;
     box(body,navy,1.822*Math.sin(a),2.14,1.822*Math.cos(a),.141,3.57,.086,rot(vertical,a));
     for(const h of [.42,3.89])box(body,white,1.886*Math.sin(a),h,1.886*Math.cos(a),.10,.078,.036,rot(vertical,a))
   }
   box(body,colour,0,2.14,1.798,1.85,1.79,.164);
   box(body,black,0,2.14,1.903,1.625,1.557,.069);
   for(const place of [0,1])for(const s of glyphs[place?i:0]){
     const [dx,dy,w,h]=digit[s];
     box(body,white,(place-.5)*.756+dx,2.14+dy,1.945,w,h,.018)
   }
   const spools=[];
   for(const s of sides){
     for(const y of [.68,3.55]){
       // Fixed lateral clearance between rail and moving guide pads.
       box(body,steel,s*1.868,y,-.04,.217,.433,.372);
       box(body,yellow,s*1.892,y,.156,.171,.168,.039)
     }
     box(body,steel,0,4.26,s*.98,2.69,.14,.37);
     box(body,navy,s*1.12,4.35,0,.22,.14,2.3);
     for(const k of sides){
       disk(body,grey,k*1.055,4.46,s*.98,.129,.24);
       // Portal feet land on the outer hoop. Twin drums are carried between
       // transverse beams, with one fall from each of the four grooves.
       box(deck,navy,x+k*1.61,26.41,s*1.55,.49,.22,.45);
       box(deck,grey,x+k*1.61,26.86,s*1.55,.23,.71,.28);
       box(deck,navy,x+k*1.57,27.39,s*.55,.21,.86,.35)
     }
     box(deck,steel,x,27.2,s*1.55,3.94,.30,.42);
     box(deck,colour,x,27.22,s*1.774,3.33,.13,.028);
     box(deck,grey,x+s*1.59,27.106,0,.317,.231,3.19);
     box(deck,lamp,x+s*1.62,27.45,1.55,.301,.19,.26);
     const spool=part(deck,'Drum '+i+(s<0?' rear':' front'),x,axle,s*.55);
     spools.push(spool);
     disk(deck,black,x,axle,s*.55,.13,3.72,horizontal);
     disk(deck,teal,x,axle,s*.55,.42,1.31,horizontal);
     for(let n=0;n<8;n++)disk(deck,steel,x+(n-3.5)*.126,axle,s*.55,.457,.05,horizontal);
     for(const k of sides){
       disk(spool,steel,k*1.055,0,0,drumRadius-.026,.586,horizontal);
       for(let j=-3;j<4;j++)disk(spool,grey,k*1.055+j*.075,0,0,drumRadius-.011,.044,horizontal);
       for(const m of sides)disk(spool,colour,k*1.055+m*.307,0,0,.498,.051,horizontal);
       box(spool,white,k*1.055,.412,0,.512,.033,.083);
       disk(deck,grey,x+k*1.57,axle,s*.55,.26,.27,horizontal);
       disk(deck,navy,x+k*1.748,axle,s*.55,.193,.111,horizontal)
     }
   }
   drives.push(spools)
 });

 // A PV row on a raked frame feeds a common collector behind the headworks.
 const tilt=rot(along,-1.06);
 for(const x of centres){
   for(const s of sides){
     const tx=x+s*1.275;
     box(solar,steel,tx,27.05,-5,.121,2.10,.155);
     beam(solar,grey,[tx,26.18,-5],[tx,27.36,-3.68],.113);
     box(solar,white,tx,28.1,-4.87,2.465,3.68,.12,tilt);
     for(let row=0;row<6;row++)for(let col=0;col<4;col++){
       const shift=(row-2.5)*.585;
       box(solar,(row+col)%3===0?0x23589b:0x193e78,tx+(col-1.5)*.584,
         28.1+shift*Math.cos(1.06)+.069*Math.sin(1.06),
         -4.87-shift*Math.sin(1.06)+.069*Math.cos(1.06),.565,.562,.022,tilt)
     }
   }
   beam(solar,navy,[x-1.57,27.18,-1.59],[x-1.57,26.22,-2.91],.093,.093,pin);
   beam(solar,yellow,[x+1.275,26.72,-4.94],[x+1.275,26.185,-2.88],.052,.052,pin)
 }
 beam(solar,teal,[-17.2,26.19,-2.92],[17.2,26.19,-2.92],.144,.144,pin);
 for(const s of sides){
   const x=s*16.91;
   box(solar,navy,x,26.16,-2.38,2.32,.32,3.99);
   box(solar,grey,x,27.37,-2.4,1.87,2.13,3.41);
   box(solar,teal,x,28.5,-2.4,2.01,.144,3.52);
   box(solar,navy,x,27.47,-.678,1.59,1.65,.09);
   for(let n=0;n<5;n++)box(solar,steel,x,26.88+n*.147,-.607,1.35,.074,.082);
   for(let n=0;n<3;n++)box(solar,lamp,x+(n-1)*.44,28,-.618,.271,.15,.09)
 }

 // One draw per primitive and material on each independently moving part.
 for(const [g,batch] of batches)for(const {geo,mat,items} of batch.values()){
   const mesh=new T.InstancedMesh(geo,mat,items.length);
   items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);if(mat===metal||mat===rock)mesh.setColorAt(i,new T.Color(c))});
   mesh.receiveShadow=mesh.castShadow=mat===metal;g.add(mesh)
 }
 const lines=new T.InstancedMesh(pin,new T.MeshStandardMaterial({color:0xc1d3dc,metalness:.28}),24);
 lines.name='Hoist ropes';lines.frustumCulled=false;group.add(lines);
 function update({lanes=[],mode='hold'}={}){
   lamp.color.setHex(mode==='charge'?0xffb333:mode==='discharge'?0x48ffc4:0x90cbdf);
   pose.rotation.set(0,0,0);
   let n=0;
   for(const [i,x] of centres.entries()){
     const fraction=lanes[i]?.fraction;
     const y=Number.isFinite(fraction)?travel*Math.max(0,Math.min(1,fraction)):0;
     weights[i].position.y=y;
     for(const drive of drives[i])drive.rotation.x=-Math.sign(drive.position.z)*y/drumRadius;
     const bottom=y+anchor;
     pose.scale.set(.039,axle-bottom,.039);
     for(const k of sides)for(const s of sides){
       pose.position.set(x+k*1.055,(axle+bottom)/2,s*.98);
       pose.updateMatrix();lines.setMatrixAt(n++,pose.matrix)
     }
   }
   lines.instanceMatrix.needsUpdate=true
 }
 update();
 return {group,update}
}
