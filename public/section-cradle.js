// Level launch or recovery stand. Local +X is the direction of travel.
// The lower half of the unit-radius shield sits on the two curved liners.
export function cradle(T){
 const root=new T.Group(),V=T.Vector3,pi=Math.PI;
 root.name='Hydraulic cradle';
 const enamel=0xe7e8e2,edge=0xb6bfc5,grey=0x697680,metal=0xcbd2d8,
   iron=0x34404a,rubber=0x1d252b,blue=0x304881,red=0xd53322,lip=0x92251c;
 const paint=new T.MeshStandardMaterial({metalness:.17,roughness:.49});
 const alloy=new T.MeshStandardMaterial({metalness:.56,roughness:.33});
 const dull=new T.MeshStandardMaterial({metalness:.07,roughness:.84});
 const cube=new T.BoxGeometry(),round=new T.CylinderGeometry(1,1,1,16),
   hex=new T.CylinderGeometry(1,1,1,6),up=new V(0,1,0);
 const pin=round.clone().rotateX(pi/2),nut=hex.clone().rotateX(pi/2);
 const batches=new Map(),pose=new T.Object3D();
 function part(geo,c,x,y,z,w=1,h=1,d=1,m=paint,orientation=0){
   pose.position.set(x,y,z);pose.scale.set(w,h,d);
   if(typeof orientation==='number')pose.rotation.set(0,0,orientation);
   else pose.quaternion.copy(orientation);
   pose.updateMatrix();
   const key=geo.id+'/'+m.id;
   if(!batches.has(key))batches.set(key,{geo,m,items:[]});
   batches.get(key).items.push([pose.matrix.clone(),c])
 }
 const box=(c,...args)=>part(cube,c,...args);
 function rod(c,a,b,r,m=alloy){
   const delta=b.clone().sub(a),centre=a.clone().lerp(b,.5);
   part(round,c,centre.x,centre.y,centre.z,r,delta.length(),r,m,
     new T.Quaternion().setFromUnitVectors(up,delta.normalize()))
 }
 function plate(points,depth,bevel=.005){
   const shape=new T.Shape(points.map(pt=>new T.Vector2(...pt)));
   return new T.ExtrudeGeometry(shape,{depth:depth-2*bevel,
     bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:1})
     .translate(0,0,bevel-depth/2)
 }
 // Each section is extruded along the drive axis. Specify clearance at
 // the middle of each facet, where it is closest to the rolling envelope.
 function saddle(inner,outer,angle,depth){
   const points=[],steps=32;
   for(let i=0;i<=steps;i++){
     const u=angle*(i*2/steps-1),r=inner/Math.cos(angle/steps);
     points.push([r*Math.sin(u),-r*Math.cos(u)]);
   }
   for(let i=steps;i>=0;i--){
     const u=angle*(i*2/steps-1);
     points.push([outer*Math.sin(u),-outer*Math.cos(u)])
   }
   return plate(points,depth,0).rotateY(pi/2)
 }
 // The rim crosses the first recovery liner before the rigid head levels
 // out. Allow for the pitch of the shield chord across that saddle.
 const web=saddle(1.038,1.152,1.135,.192),pad=saddle(1.0025,1.039,1.072,.222);
 const ear=plate([[-.112,-.244],[.057,-.245],[.124,-.149],[.124,.026],
   [.068,.098],[-.056,.098],[-.11,.04],[-.138,-.154]],.047);
 const foot=plate([[-.236,0],[-.089,.143],[-.045,.161],[.051,.161],
   [.102,.129],[.207,0]],.045);
 const skid=plate([[-1.964,0],[1.964,0],[1.907,.040],[-1.907,.040]],.226,.003);
 const link=plate([[-.5,-.05],[-.464,-.076],[-.064,-.055],[.45,-.08],
   [.5,-.048],[.5,.048],[.45,.08],[-.064,.055],[-.464,.076],[-.5,.05]],.067);
 const journal=(x,y,s,z,r)=>{
   part(pin,iron,x,y,s*z,r,r,.049,alloy);
   part(pin,edge,x,y,s*(z+.028),r*.78,r*.78,.019,alloy);
   part(nut,grey,x,y,s*(z+.043),r*.48,r*.48,.018,alloy)
 };
 for(const x of [1.05,2.95]){
   part(web,enamel,x,1.24,0);part(pad,rubber,x,1.24,0);
   box(iron,x,.031,0,.188,.046,1.886);
   box(grey,x,.069,0,.152,.039,.393);
   for(let i=-4;i<=4;i++){
     const angle=.244*i,y=1.24-1.095*Math.cos(angle),z=1.095*Math.sin(angle);
     part(round,grey,x,y,z,.026,.218,.026,alloy,-pi/2);
     part(hex,metal,x,y,z,.019,.237,.019,alloy,-pi/2)
   }
 }
 // Side runners and centre guide strips. The shoes and their fixing bolts
 // are repeated on the far side so the frame also reads from an end view.
 for(const s of [-1,1]){
   // Shoes run beside the recovery rails (z = ±1.038, top = .0605).
   // Bridge the rail above its crown rather than burying it in a solid skid.
   box(iron,2,.0345,s*.882,4,.053,.144);
   box(iron,2,.0345,s*1.129,4,.053,.018);
   box(iron,2,.068,s*.974,4,.014,.328);
   part(skid,edge,2,.064,s*.974);
   box(enamel,2,.12,s*.974,3.833,.028,.249);
   box(iron,2,.086,s*1.09,3.738,.022,.01,dull);
   for(const x of [.181,.767,1.316,2,2.684,3.233,3.819]){
     part(nut,metal,x,.038,s*1.14,.02,.02,.012,alloy);
     part(nut,grey,x,.081,s*1.095,.015,.015,.012,alloy)
   }
   box(enamel,2,.403,s*.814,2.81,.127,.123);
   box(iron,2,.475,s*.814,2.787,.022,.115);
   box(edge,2,.32,s*.814,2.765,.038,.151);
   for(const x of [.688,1.32,1.663,2,2.337,2.68,3.312]){
     box(enamel,x,.391,s*.817,.039,.177,.167);
     part(nut,iron,x,.398,s*.906,.022,.022,.018,alloy)
   }
   // The crossed links are inboard of the hydraulic cylinders. End bosses,
   // packing glands, exposed chrome and greased pins remain visible in profile.
   for(const k of [-1,1]){
     const x=2+k*.95,b=2+k*1.673,q=2+k*.387;
     for(const z of [.927,1.07]){
       part(foot,enamel,b,.14,s*z);
       part(foot,enamel,q,.14,s*z)
     }
     const top=.749,base=.239,pivot=.563;
     part(ear,enamel,x,top,s*1.013);
     box(grey,x,.521,s*.951,.143,.081,.159);
     const span=Math.hypot(x-q,pivot-base);
     part(link,enamel,(x+q)/2,(pivot+base)/2,s*.998,span,1,1,paint,
       Math.atan2(pivot-base,x-q));
     for(const t of [.33,.67]){
       part(pin,grey,q+(x-q)*t,base+(pivot-base)*t,s*1.037,.026,.026,.014,alloy)
     }
     // Parallel cylinders on each saddle cheek.
     for(const z of [.955,1.087]){
       const lo=new V(b,base,s*z),hi=new V(x,top,s*z),at=t=>lo.clone().lerp(hi,t);
       rod(metal,lo,at(.476),.037);
       rod(red,at(.357),at(.965),.066,paint);
       rod(lip,at(.347),at(.391),.071,paint);
       rod(metal,at(.327),at(.348),.057);
       rod(lip,at(.895),at(.927),.071,paint);
       rod(red,at(.951),hi,.045,paint)
     }
     for(const [a,y] of [[x,top],[b,base],[q,base],[x,pivot]]){
       part(pin,grey,a,y,s*1.01,.038,.038,.21,alloy);
       journal(a,y,s,1.115,.058)
     }
     part(pin,blue,x,pivot,s*1.15,.028,.028,.018);
     for(const f of [-1,1]){
       part(nut,iron,x+f*.064,top+.051,s*1.04,.014,.014,.014,alloy)
     }
   }
 }
 // Hose bundles plug into the side manifold and loop over the two saddles.
 // One set of paths is repeated by rotation for the other three corners.
 const reverseY=new T.Quaternion().setFromAxisAngle(up,pi);
 for(let i=0;i<3;i++){
   const y=.268+i*.041;
   const path=new T.CatmullRomCurve3([
     new V(.189,y,1.083),new V(.462,y-.011,1.099),new V(.813,y+.088,1.098),
     new V(1.025+i*.025,.505,1.106),new V(1.101+i*.027,.791,1.109),
     new V(.962,.891+i*.022,1.104),new V(.824-i*.03,.724-i*.024,1.101),
     new V(.80-i*.036,.625-i*.028,1.079)]);
   const tube=new T.TubeGeometry(path,28,.011,6,false);
   for(const k of [-1,1]){
     const g=k===1?tube:new T.TubeGeometry(new T.CatmullRomCurve3(
       path.points.map(p=>new V(-p.x,p.y,p.z))),28,.011,6,false);
     part(g,rubber,2,0,0,1,1,1,dull);
     part(g,rubber,2,0,0,1,1,1,dull,reverseY)
   }
 }
 for(const s of [-1,1]){
   box(iron,2,.315,s*.984,.392,.287,.185);
   box(grey,2,.318,s*1.084,.338,.224,.026);
   for(const j of [-1,1])for(let i=0;i<3;i++)
     part(nut,metal,2+j*.141,.268+i*.041,s*1.104,.014,.014,.021,alloy)
 }
 for(const {geo,m,items} of batches.values()){
   const mesh=new T.InstancedMesh(geo,m,items.length);
   items.forEach(([matrix,c],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,new T.Color(c))});
   mesh.castShadow=mesh.receiveShadow=true;
   root.add(mesh)
 }
 return root
}
