// Illustrative recovery cradle. Dimensions are fractions of the head radius.
// +Z looks out of the shield, up the ramp towards the raised saddle.
export function retrieval(T,head,lowered=false,resting=false){
 const root=new T.Group(),ramp=new T.Group();
 root.name='Retrieval cradle';ramp.name='Inclined frame and shield';
 const pi=Math.PI,tau=2*pi,V=T.Vector3,angle=resting?.015:lowered?.094:.256,Y=resting?1.22:1.18,Z=-1.06;
 const travel=resting?3.29:lowered?.55:0;
 ramp.position.set(0,Y,Z);ramp.rotation.x=-angle;
 root.add(ramp);ramp.add(head);head.position.z=travel;ramp.updateMatrix();
 const world=(x,y,z)=>new V(x,y,z).applyMatrix4(ramp.matrix);
 const white=0xe1e4e2,navy=0x28357c,black=0x181d25,pad=0x30393e,
  steel=0x626b73,silver=0xc4cbcd,red=0xbd3026,darkRed=0x7e201c;
 const paint=new T.MeshStandardMaterial({roughness:.45,metalness:.18});
 const chrome=new T.MeshStandardMaterial({roughness:.25,metalness:.58});
 const dull=new T.MeshStandardMaterial({roughness:.87,metalness:.09});
 const cube=new T.BoxGeometry(),round=new T.CylinderGeometry(1,1,1,28),
  bolt=new T.CylinderGeometry(1,1,1,6),axis=new V(0,1,0);
 const pose=new T.Object3D(),batches=new Map();
 function part(parent,g,c,x,y,z,w,h,d,m=paint,q=0){
   pose.position.set(x,y,z);pose.scale.set(w,h,d);
   if(typeof q==='number')pose.rotation.set(0,0,q);else pose.quaternion.copy(q);
   pose.updateMatrix();
   const key=[parent.id,g.id,m.id].join('/');
   if(!batches.has(key))batches.set(key,{parent,g,m,items:[]});
   batches.get(key).items.push([pose.matrix.clone(),c])
 }
 const box=(parent,c,...a)=>part(parent,cube,c,...a);
 function rod(parent,c,a,b,r,m=chrome,g=round){
   const v=b.clone().sub(a),mid=a.clone().lerp(b,.5);
   part(parent,g,c,mid.x,mid.y,mid.z,r,v.length(),r,m,
      new T.Quaternion().setFromUnitVectors(axis,v.normalize()))
 }
 function pin(parent,c,x,y,z,r,width,m=chrome,g=round){
   part(parent,g,c,x,y,z,r,width,r,m,pi/2)
 }
 function hose(parent,points,r=.012){
   const curve=new T.CatmullRomCurve3(points.map(p=>p.isVector3?p:new V(...p)));
   part(parent,new T.TubeGeometry(curve,36,r,7,false),black,0,0,0,1,1,1,dull)
 }
 function plate(points,depth){
   const shape=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
   return new T.ExtrudeGeometry(shape,{depth:depth-.012,bevelThickness:.006,
     bevelSize:.005,bevelSegments:2}).translate(0,0,-depth/2+.006)
 }
 // The shield meets the ground plane. Crop the submerged portion so that
 // turning the view does not reveal a floating or buried base.
 function shell(c,r,front,back,m=paint){
   const g=new T.CylinderGeometry(r,r,front-back,96).rotateX(pi/2).translate(0,0,(front+back)/2);
   const pos=g.attributes.position;
   for(let i=0;i<pos.count;i++){
     const z=pos.getZ(i),minY=(.002-Y-z*Math.sin(angle))/Math.cos(angle);
     if(pos.getY(i)<minY)pos.setY(i,minY)
   }
   g.computeVertexNormals();
   part(ramp,g,c,0,0,0,1,1,1,m)
 }
 const end=resting?-.24:-1.36,length=travel-end;
 shell(0x906340,.968,travel-.134,end);
 shell(steel,.981,travel-.131,travel-.204);
 shell(pad,.976,end+.65*length,end+.65*length-.029,dull);
 shell(0x94653f,.974,end+.65*length-.029,end+.33*length);
 shell(pad,.977,end+.33*length,end+.33*length-.029);
 shell(black,.937,end+.002,end-.034,dull);
 shell(steel,.718,end-.024,end-.06);
 shell(black,.518,end-.053,end-.077,dull);
 for(let i=0;i<32;i++){
   const a=tau*i/32,x=Math.cos(a),y=Math.sin(a);
   rod(ramp,silver,new V(.677*x,.677*y,end-.061),new V(.677*x,.677*y,end-.087),.018,chrome,bolt);
   if(i%4===0)box(ramp,steel,.975*x,.975*y,end+.49*length,.011,.012,.295*length,paint,a)
 }
 // Steel landing mats with welded runners. The front edges rest on Y=0.
 for(let i=0;i<5;i++){
   const z=-.65+i*.71;
   box(root,i%2?0x605d57:0x6b6862,0,.014,z,2.62,.028,.704,dull);
   for(const s of [-1,1])for(const f of [-1,1])
     part(root,round,black,1.245*s,.028,z+.283*f,.021,.003,.021,dull)
 }
 box(root,0x786448,0,.016,-1.81,2.62,.032,1.61,dull);
 // Curved webs follow the lower half of the cylindrical path.
 function saddle(r,thickness,limit){
   const section=[];
   for(const rad of [r,r+thickness]){
     for(let i=0;i<=52;i++){
       const a=(i/26-1)*limit*(rad===r?1:-1);
       section.push([rad*Math.sin(a),-rad*Math.cos(a)])
     }
   }
   return plate(section,.15)
 }
 const web=saddle(1.046,.112,1.13),liner=saddle(1.008,.037,1.09);
 const lug=plate([[-.139,-.234],[.035,-.256],[.126,-.179],[.126,.161],
   [.078,.229],[-.045,.236],[-.125,.155],[-.146,-.074]],.048);
 const foot=plate([[-.233,-.09],[-.107,.053],[-.068,.088],[.056,.088],[.209,-.09]],.054);
 foot.rotateY(pi/2);
 // Lower pivot and raised saddle. Twin slides provide a clear centreline.
 for(const z of [.12,3.18]){
   part(ramp,web,white,0,0,z,1,1,1);
   part(ramp,liner,pad,0,0,z,1,1,1,dull);
   for(const s of [-1,1]){
     for(const f of [-1,1]){
       part(ramp,lug,white,s*1.037,-.478,z+f*.126,1,1,1);
       for(const y of [-.373,-.615]){
         const x=s*1.044;
         rod(ramp,steel,new V(x,y,z+f*.147),new V(x,y,z+f*.165),.049);
         rod(ramp,silver,new V(x,y,z+f*.16),new V(x,y,z+f*.187),.032,chrome,bolt)
       }
     }
     for(const t of [.24,.41,.72,.91]){
       const x=s*1.099*Math.sin(t),y=-1.099*Math.cos(t);
       rod(ramp,steel,new V(x,y,z+.073),new V(x,y,z+.091),.029,chrome,bolt)
     }
     for(let j=-2;j<=2;j++){
       const x=s*(.866+.016*j),y=-.554+.024*j;
       rod(ramp,navy,new V(x,y,z-.104),new V(x,y,z+.103),.029,paint);
       rod(ramp,silver,new V(x,y,z+.103),new V(x,y,z+.112),.011,chrome,bolt)
     }
   }
 }
 for(const s of [-1,1]){
   const X=1.031*s;
   box(root,pad,X,.069,.725,.224,.081,3.48);
   box(root,steel,X,.118,.725,.186,.018,3.464);
   for(const z of [-.915,-.04,.89,1.74,2.345]){
     for(const f of [-1,1])part(root,bolt,silver,X+f*.064,.135,z,.017,.02,.017,chrome)
   }
   box(ramp,white,.77*s,-.765,1.532,.187,.155,3.57,paint,s*.78);
   box(ramp,pad,.721*s,-.716,1.532,.151,.029,3.59,dull,s*.78);
   for(const z of resting?[.12,3.04]:[lowered?.12:-.164])
     box(ramp,black,.699*s,-.691,z,.147,.036,.167,dull,s*.78);
   box(ramp,white,X,-.685,1.654,.109,.135,3.117);
   box(ramp,steel,X,-.616,1.654,.112,.014,3.114);
   // Pivot link and paired hydraulic cylinders with exposed chrome piston rods.
   for(const z of [.12,3.18]){
     const bottomZ=z<1?-.617:2.171;
     const base=new V(X,.217,bottomZ),top=world(X,-.365,z);
     for(const f of [-1,1]){
       part(root,foot,white,X+f*.103,.218,bottomZ,1,1,1);
       const A=base.clone(),B=top.clone();A.x+=f*.044;B.x+=f*.044;
       const at=t=>A.clone().lerp(B,t);
       rod(root,silver,A,B,.031);
       rod(root,red,at(.42),at(.986),.046,paint);
       rod(root,darkRed,at(.417),at(.449),.052,paint);
       rod(root,steel,at(.408),at(.419),.048);
       rod(root,red,at(.957),at(.986),.054,paint);
       pin(root,steel,X+s*.143,base.y,bottomZ,.048,.026);
       pin(root,silver,X+s*.161,base.y,bottomZ,.03,.016,chrome,bolt);
       if(z>1){
         const j=.113*f;
         hose(root,[at(.925),world(X+s*.098,-.23,z+j),
           world(X+s*.174,-.406,z+j),world(X+s*.133,-.712,z-.18+j),
           world(X+s*.062,-.715,2.4+j),world(X+s*.062,-.712,.42+j)],.014)
       }
     }
     pin(root,steel,X,base.y,bottomZ,.049,.29);
     pin(root,steel,X,top.y,top.z,.047,.304);
     pin(root,silver,X+s*.161,top.y,top.z,.031,.02,chrome,bolt)
   }
   for(const z of [.3,.87,1.45,2.02,2.62,3.097]){
     box(ramp,white,s*.91,-.737,z,.239,.063,.084,paint,s*.32);
     pin(ramp,steel,s*1.095,-.67,z,.022,.028,chrome,bolt)
   }
 }
 // Hose bundle running from the side manifold to a compact pump pack.
 const manifold=world(1.19,-.56,.35);
 box(root,steel,manifold.x,manifold.y,manifold.z,.222,.203,.352);
 const packZ=1.30;
 box(root,black,1.567,.057,packZ,.436,.108,.872);
 box(root,0x35485a,1.567,.263,packZ,.405,.345,.822);
 box(root,steel,1.567,.441,packZ,.428,.026,.838);
 for(let j=0;j<10;j++)box(root,black,1.773,.276,1.14+.042*j,.013,.204,.022);
 for(let i=0;i<4;i++){
   const x=1.379+i*.037,z=manifold.z-.113+i*.072;
   pin(root,silver,1.316,manifold.y,z,.028,.086,chrome,bolt);
   rod(root,silver,new V(x,.184,.911),new V(x,.184,.845),.021,chrome,bolt);
   hose(root,[[1.339,manifold.y,z],[x+.017,manifold.y-.08,z+.045],
     [x+.012,.108,z+.109],[x,.024,z+.284],[x,.016,z+.409],
     [x,.016,.39],[x,.027,.544],[x,.06,.762],[x,.184,.846]],.012)
 }
 for(const z of [1.02,1.575]){
   hose(root,[[1.51,.449,z],[1.51,.503,z],[1.626,.503,z],[1.626,.449,z]],.012)
 }
 for(const {parent,g,m,items} of batches.values()){
   const batch=new T.InstancedMesh(g,m,items.length);
   items.forEach(([matrix,c],i)=>{batch.setMatrixAt(i,matrix);batch.setColorAt(i,new T.Color(c))});
   batch.castShadow=batch.receiveShadow=true;parent.add(batch)
 }
 return root
}
