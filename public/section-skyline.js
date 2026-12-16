// A fictional coastal backdrop in cutter radii. All details stay behind
// the section and share the scene's light, fog and ground line.
export function skyline(T,endX){
 const root=new T.Group();
 root.name='Island skyline';
 let seed=73031;
 function random(){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   return seed/4294967296
 }
 const pick=list=>list[Math.floor(random()*list.length)];
 const pi=Math.PI,up=new T.Vector3(0,1,0),axis=new T.Vector3(),pose=new T.Object3D();
 const cube=new T.BoxGeometry(),tube=new T.CylinderGeometry(1,1,1,12),
   branch=new T.CylinderGeometry(.54,1,1,6),leaf=new T.DodecahedronGeometry(1);
 // Distort the crown silhouette without splitting the duplicate face vertices.
 const pos=leaf.attributes.position;
 for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
   const k=1+.17*Math.sin(14*x+5*y-8*z);
   pos.setXYZ(i,x*k,y*k,z*k)
 }
 leaf.computeVertexNormals();
 const gable=new T.Shape();
 gable.moveTo(-.5,0);gable.lineTo(.5,0);gable.lineTo(0,1);gable.closePath();
 const roofEnd=new T.ExtrudeGeometry(gable,{depth:1,bevelEnabled:false}).translate(0,0,-.5);
 const material=new T.MeshLambertMaterial(),batches=new Map();
 // Keep distant sections out of the renderer on longer crossings.
 function part(geometry,c,x,y,z,w,h,d,turn=0){
   pose.position.set(x,y,z);pose.scale.set(w,h,d);
   if(typeof turn!=='number')pose.quaternion.copy(turn);
   else pose.rotation.set(0,0,turn);
   pose.updateMatrix();
   const key=Math.floor((x+22)/32)+':'+geometry.id;
   if(!batches.has(key))batches.set(key,{geometry,items:[]});
   batches.get(key).items.push([pose.matrix.clone(),c])
 }
 function box(...args){part(cube,...args)}
 const rotation=new T.Quaternion();
 function rod(c,a,b,r,geo=branch){
   axis.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
   const len=axis.length();
   rotation.setFromUnitVectors(up,axis.normalize());
   part(geo,c,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,len,r,rotation)
 }
 const shade=[0x496758,0x57745e,0x456661],mid=[0x62846d,0x719071,0x668975],
   light=[0x87a176,0x92a57b,0x81a18a],trunks=[0xab9b82,0xb9ac92,0x918778];
 function crown(x,y,z,w){
   part(leaf,pick(shade),x,y,z,w,.43*w,.66*w,random()*.45-.22);
   for(let j=-1;j<=1;j++){
     part(leaf,pick(mid),x+j*.55*w,y+w*random()*.28,z+.12*w,
       (.45+.24*random())*w,.39*w,.54*w,random()*.58-.29)
   }
   part(leaf,pick(light),x+w*(random()-.5)*.68,y+.39*w,z+.13*w,.62*w,.29*w,.39*w,-.16)
 }
 function gum(x,z,h){
   const bark=pick(trunks),lean=(random()-.5)*.22*h;
   const foot=[x,0,z],knee=[x+lean*.2,h*.28,z+.05];
   const fork=[x+lean,h*.47,z],leader=[x+lean*.7,h*.66,z-.11];
   rod(bark,foot,knee,.031*h);rod(bark,knee,fork,.025*h);
   rod(bark,fork,leader,.021*h);
   for(let j=0;j<5;j++){
     const side=j%2?-1:1,reach=side*h*(j===4?.052:.19+random()*.17);
     const a=j<2?fork:leader,top=h*(.624+j*.062+random()*.037);
     const tip=[a[0]+reach,top,z+(random()-.5)*.78];
     const elbow=[a[0]+reach*.7,a[1]+(top-a[1])*.35,tip[2]];
     rod(bark,a,elbow,.015*h);rod(bark,elbow,tip,.009*h);
     crown(...tip,h*(.113+random()*.079))
   }
 }
 for(let x=-20.2;x<endX+22;x+=1.45+random()*3.2){
   const apron=Math.min(Math.abs(x),Math.abs(endX-x))<6;
   if(apron&&random()<.48)continue;
   gum(x,-8.78+random()*.44,1.64+random()*(apron?.67:1.81))
 }
 for(let x=-21;x<endX+23;x+=.61+random()*.81){
   const w=.34+random()*.52;
   crown(x,.2*w,-9.17,w)
 }

 const white=0xeee9d8,trim=0xb9c6bf,glass=0x536e79,iron=0x485d63,wood=0x806c57;
 // Low raised cottages with ventilated gables and shaded front verandahs.
 function cottage(x){
   const z=-7.1,w=2.44+random()*.86,deck=.24,eave=1.29+random()*.31;
   const rise=.45+random()*.22,wall=pick([0xd6ceb5,0xb1c4bd,0xdac3a4,0xc6d1cd]);
   const roof=pick([0x9baeb0,0x7d9998,0xaa7360,0xafb9b2]);
   box(wall,x,(deck+eave)/2,z,w,eave-deck,1.24);
   part(roofEnd,wall,x,eave,z,w,rise,1.24);
   const pitch=Math.atan2(rise,w/2),length=Math.hypot(w/2,rise)+.18;
   for(const k of [-1,1]){
     const cx=x+k*length*Math.cos(pitch)/2,cy=eave+rise-length*Math.sin(pitch)/2;
     box(roof,cx,cy,z,length,.09,1.51,-k*pitch);
     box(white,cx,cy,z+.768,length,.075,.038,-k*pitch);
     box(iron,x+k*.302*w,eave-.45,z+.633,.52,.53,.033);
     box(glass,x+k*.302*w,eave-.42,z+.654,.46,.44,.022);
     box(white,x+k*.302*w,eave-.45,z+.681,.023,.51,.026);
     box(white,x+k*.302*w,eave-.723,z+.68,.61,.04,.056)
   }
   box(roof,x,eave+rise+.03,z,.134,.077,1.56);
   for(let k=0;k<3;k++)box(iron,x,eave+.08+.054*k,z+.632,.31,.025,.025);
   box(wood,x,deck+.465,z+.637,.36,.93,.037);
   box(trim,x,deck,z+.78,w+.1,.084,.56);
   for(let j=0;j<5;j++){
     const col=x+(j-2)*w*.237;
     box(iron,col,deck/2,z+.92,.086,deck,.093);
     box(white,col,(deck+eave-.16)/2,z+1,.048,eave-.16-deck,.052)
   }
   box(roof,x,eave-.143,z+.88,w+.25,.093,.61);
   box(white,x,eave-.2,z+1.18,w+.24,.062,.045)
 }
 for(let x=20.1;x<endX-20;x+=9+random()*10)cottage(x);
 // Thin drooping spans between twin porcelain insulators.
 let previous;
 for(let x=16;x<endX-15;x+=11+random()*5){
   const y=2.56+random()*.37,z=-5.37;
   rod(wood,[x,0,z],[x,y+.15,z],.055);
   box(iron,x,y,z,.69,.043,.065);
   box(iron,x,y-.35,z,.43,.041,.06);
   for(const k of [-1,1]){
     rod(iron,[x,y-.28,z],[x+k*.246,y,z],.014,tube);
     part(tube,white,x+k*.272,y+.064,z,.031,.098,.031)
     if(previous){
       const point=t=>[previous.x+(x-previous.x)*t+k*.272,
         previous.y+(y-previous.y)*t+.086-(1.34+k*.16)*t*(1-t),z];
       for(let i=0;i<12;i++)rod(iron,point(i/12),point((i+1)/12),.006,tube)
     }
   }
   previous={x,y}
 }

 // Service equipment sits beyond the cradle ends. Cool muted paint keeps
 // it visually separate from the moving machinery in the section.
 const teal=0x56878b,alloy=0xa2b5b8,ochre=0xd5a156;
 function yard(origin,side){
   const at=u=>origin+side*u,z=-6.63;
   box(iron,at(8),.089,z,6.24,.178,1.62);
   for(const [u,h] of [[8.63,1.53],[9.99,1.86]]){
     const x=at(u);
     part(tube,trim,x,.18+h/2,z,.575,h,.575);
     part(branch,alloy,x,.18+h+.088,z,.582,.176,.582);
     part(tube,iron,x,.18+h+.218,z,.16,.097,.16);
     for(let j=0;j<5;j++)part(tube,j===4?teal:alloy,x,.2+j*(h-.04)/4,z,.586,.044,.586);
     const front=z+.684;
     rod(teal,[x,h+.24,z],[x,h+.24,front],.042,tube);
     rod(teal,[x,h+.24,front],[x,.386,front],.042,tube);
     part(tube,ochre,x,.58,front,.077,.074,.077)
   }
   rod(teal,[at(7.3),.39,z+.684],[at(9.99),.39,z+.684],.056,tube);
   const cx=at(6.5);
   box(teal,cx,.765,z,2.67,1.17,1.3);
   box(trim,cx,1.37,z,2.82,.092,1.42);
   box(alloy,cx,.254,z,2.69,.14,1.37);
   for(let i=-7;i<=7;i++)box(alloy,cx+.175*i,.834,z+.654,.024,.981,.036);
   for(const k of [-1,1]){
     const x=cx+k*.65;
     box(iron,x,.82,z+.69,.92,.65,.045);
     for(let j=0;j<7;j++)box(trim,x,.578+.08*j,z+.731,.88,.033,.068)
   }
   box(ochre,cx,1.19,z+.704,.92,.055,.029);
   box(iron,cx,1.469,z,.89,.112,.76);
   for(const k of [-1,1])part(tube,alloy,cx+k*.26,1.546,z,.145,.07,.145)
 }
 yard(0,-1);yard(endX,1);
 const tint=new T.Color();
 for(const {geometry,items} of batches.values()){
   const mesh=new T.InstancedMesh(geometry,material,items.length);
   items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,tint.setHex(c))});
   mesh.computeBoundingBox();mesh.computeBoundingSphere();root.add(mesh)
 }
 return root
}
