import {hangerOffsets,runSeparation as separation} from './mallon-idlers.js';

// An illustrative machine-end transfer. +Z points towards the yard.
// The camera frames do not establish belt dimensions or the transfer design.
export function createTransfer(T,d={},p={}){
 const scene=new T.Scene(),V=T.Vector3,pi=Math.PI,up=new V(0,1,0);
 scene.background=new T.Color(0x16202a);scene.fog=new T.FogExp2(0x1c2830,.125);
 const silver=0xb1babe,zinc=0x718186,white=0xe5e6de,dark=0x30393f,
   black=0x161c20,blue=0x205085,amber=0xf29133;
 const steel=new T.MeshStandardMaterial({metalness:.43,roughness:.37});
 const paint=new T.MeshStandardMaterial({metalness:.19,roughness:.58});
 const matte=new T.MeshStandardMaterial({roughness:.85});
 const lamp=new T.MeshBasicMaterial();
 let seed=5281;
 function rand(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
 // Worn surfaces and rubber web with fine longitudinal streaks.
 function texture(wear){
   const n=256,data=new Uint8Array(n*n*4);
   for(let x=0;x<n;x++){
     const streak=rand()*22;
     for(let y=0;y<n;y++){
       const k=4*(x+y*n),u=x/n,v=y/n;
       const grit=rand()*24;
       const abrasion=.23*Math.sin(13*u+17*v)+.16*Math.sin(31*u-6*v)+.14*Math.sin(79*v+43*u)+.24*rand();
       const bare=(v>.23&&abrasion>.34)||(v>.68&&abrasion>-.08);
       const shade=wear?(bare?[110,69,58]:[203,202,193]):[21+streak,30+streak,36+streak];
       for(let c=0;c<3;c++)data[k+c]=shade[c]+grit+(wear?rand()*27-19:0);
       data[k+3]=255
     }
   }
   const t=new T.DataTexture(data,n,n);
   t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;
   t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;
   t.needsUpdate=true;return t
 }
 const scar=new T.MeshStandardMaterial({map:texture(true),metalness:.22,roughness:.59});
 const rubber=new T.MeshStandardMaterial({map:texture(false),roughness:.62,side:T.DoubleSide});
 const longWeb=rubber.clone();longWeb.map=rubber.map.clone();longWeb.map.needsUpdate=true;
 const cube=new T.BoxGeometry(),cyl=new T.CylinderGeometry(1,1,1,32),pin=new T.CylinderGeometry(1,1,1,10);
 const pose=new T.Object3D(),batches=new Map();
 function add(g,m,c,x,y,z,w=1,h=1,b=1,q=0){
   pose.position.set(x,y,z);pose.scale.set(w,h,b);
   if(typeof q==='number')pose.rotation.set(0,0,q);else pose.quaternion.copy(q);
   pose.updateMatrix();
   const key=g.id+'/'+m.id;
   if(!batches.has(key))batches.set(key,{g,m,items:[]});
   batches.get(key).items.push([pose.matrix.clone(),c])
 }
 const box=(c,x,y,z,w,h,b,q=0,m=paint)=>add(cube,m,c,x,y,z,w,h,b,q);
 function rod(c,a,b,r,m=steel,g=pin){
   const A=new V(...a),dir=new V(...b).sub(A),mid=A.addScaledVector(dir,.5);
   add(g,m,c,...mid.toArray(),r,dir.length(),r,new T.Quaternion().setFromUnitVectors(up,dir.normalize()))
 }
 const long=(c,x,y,z,r,l,m=steel,g=cyl)=>rod(c,[x,y,z-l/2],[x,y,z+l/2],r,m,g);
 const lateral=(c,x,y,z,r,l,m=steel)=>add(cyl,m,c,x,y,z,r,l,r,pi/2);
 function hose(c,points,r){
   const curve=new T.CatmullRomCurve3(points.map(a=>new V(...a)));
   add(new T.TubeGeometry(curve,32,r,8,false),matte,c,0,0,0)
 }
 const radius=1.829,step=Math.min(2,Math.max(.9,p.width||1.524));
 const liner=new T.CylinderGeometry(radius,radius,step-.009,64,1,true).rotateX(pi/2);
 const concrete=new T.MeshStandardMaterial({side:T.BackSide,roughness:.92});
 for(let i=0;i<14/step;i++){
   const z=i*step+step/2-.85;
   add(liner,concrete,i%3?0x979a98:0x9b9d99,0,0,z);
   for(let j=0;j<6;j++){
     const a=pi/3*(j+.3+(i%2)*.5);
     box(0x454948,1.827*Math.cos(a),1.827*Math.sin(a),z,.008,.014,step,a)
   }
 }
 // Machine roof, cross seams, side service trays and corrugated flexible duct.
 const shell=new T.CylinderGeometry(1.766,1.766,6,64,1,true).rotateX(pi/2);
 add(shell,concrete,0x767c7c,0,0,-3.74);
 box(0x49545b,0,1.678,-3.704,1.166,.074,5.98);
 box(dark,0,.76,-6.57,2.174,1.916,.141);
 box(black,0,1.276,-6.401,.87,.586,.24);
 for(let j=0;j<8;j++){
   const z=-.911-j*.744;
   box(zinc,0,1.636,z,1.237,.032,.054);
   box(dark,-.752,1.119,z,.432,.071,.054);
   long(white,-.746,1.326,z,.177,.046);
   for(const side of [-1,1]){
     box(white,side*.46,1.204,z,.075,.493,.062);
     box(white,side*.453,1.342,z,.165,.061,.089);
     lateral(zinc,side*.494,1.32,z,.027,.04)
   }
 }
 long(0xd1b14b,-.746,1.326,-3.745,.163,5.93,matte);
 const ribs=new T.TorusGeometry(.161,.009,6,32);
 for(let i=0;i<179;i++)add(ribs,matte,black,-.746,1.326,-.814-.0329*i);
 long(dark,-.746,1.326,-.763,.174,.092);
 long(black,-.746,1.326,-.713,.143,.018);
 box(zinc,-.738,.999,-3.7,.51,.021,5.91);
 for(let i=0;i<48;i++)for(let j=0;j<4;j++)add(pin,matte,black,-.574-j*.101,1.011,-.798-.12*i,.023,.004,.025);
 for(const z of [-1.61,-3.76,-5.52]){
   box(white,.697,1.195,z,.329,.54,.256);
   box(zinc,.697,1.195,z+.135,.318,.527,.021);
   box(0xb9c4c5,.697,1.195,z+.153,.291,.492,.017);
   box(0x49545b,.824,1.226,z+.167,.025,.131,.021);
   for(let j=0;j<3;j++){
     const x=.628+.066*j;
     long(silver,x,1.107,z+.187,.027,.068);
     long(dark,x,1.107,z+.22,.017,.02);
     hose([black,blue,0x96372a][j],[[x,1.107,z+.21],[x,1.052,z+.293],[x,.848,z+.302],[.889,.762,z+.214],[.98,.812,z-.345]],.011)
   }
   box(white,.697,.903,z,.437,.045,.39)
 }
 for(let i=0;i<5;i++)long(i===3?0xc14526:dark,.982-.047*i,.799,-3.743,.02,5.89);
 // The short web is flat and discharges around its own head drum.
 const upper=1.117,lower=.516,fallTime=Math.sqrt(2*(upper-lower)/9.81);
 const feed=1.35,speed=Math.max(0,d.outSpeed??1.5);
 const short=new T.PlaneGeometry(.735,6.6).rotateX(-pi/2);
 rubber.map.repeat.y=5;
 add(short,rubber,0xffffff,0,upper,-3.3);
 lateral(black,0,upper-.127,0,.127,.756,matte);
 lateral(zinc,0,upper-.127,0,.106,.787);
 lateral(0x49545b,0,upper-.127,0,.072,.84);
 lateral(silver,0,upper-.127,0,.037,.893);
 for(const s of [-1,1]){
   box(white,s*.392,.979,-3.215,.046,.189,6.56);
   box(dark,s*.376,1.119,-3.26,.034,.119,6.39);
   for(let j=0;j<8;j++){
     const z=-.496-j*.8;
     box(0xffffff,s*.399,1.233,z,.023,.268,.795,-s*.305,scar);
     box(white,s*.444,1.357,z,.069,.022,.79);
     box(silver,s*.475,1.342,z,.012,.039,.794);
     for(const a of [-.303,.303])lateral(0x49545b,s*.418,1.318,z+a,.015,.042)
   }
   box(zinc,s*.386,1.009,-.357,.044,.182,.23);
   for(const y of [.968,1.048])lateral(0x49545b,s*.413,y,-.345,.02,.04)
 }
 // The same suspended carrying and return sets as the view down the bore.
 // Each roller end is pinned to its neighbour or to the hanging side link.
 const section=new T.Shape(),edge=[];
 for(let i=-36;i<=36;i++){
   const x=i*.54/36,q=Math.abs(x)-.184;
   edge.push([x,lower+.506*(q<-.026?0:q>.026?q:(q+.026)**2/.104)])
 }
 section.moveTo(...edge[0]);
 for(const [x,y] of edge.slice(1))section.lineTo(x,y);
 for(const [x,y] of edge.reverse())section.lineTo(x,y-.025);
 section.closePath();
 const web=new T.ExtrudeGeometry(section,{depth:14,bevelEnabled:false});
 const uv=web.attributes.uv,pos=web.attributes.position;
 for(let i=0;i<uv.count;i++)uv.setXY(i,pos.getX(i)+.5,pos.getZ(i));
 add(web,longWeb,0xffffff,0,0,-.48);
 const back=longWeb.clone();
 back.map=longWeb.map.clone();back.map.needsUpdate=true;
 add(web,back,0xffffff,0,-separation,-.48);
 const spinner=new T.CylinderGeometry(1,1,1,24),colour=[];
 for(let i=0;i<spinner.attributes.position.count;i++){
   const shade=spinner.attributes.position.getZ(i)>.9?.68:1;
   colour.push(shade,shade,shade)
 }
 spinner.setAttribute('color',new T.Float32BufferAttribute(colour,3));
 const axes=[];
 function roller(ax,ay,bx,by,z,offsets){
   const m=new T.Matrix4().makeRotationZ(Math.atan2(by-ay,bx-ax)-pi/2);
   const u=(ax+bx)/2,v=(ay+by)/2,len=Math.hypot(ax-bx,ay-by),sign=Math.sign(bx-ax);
   for(const dy of offsets)axes.push([m.clone().setPosition(u,v+dy,z),len,dy?-sign:sign])
 }
 for(let j=0;j<10;j++){
   const z=-.404+1.42*j,offsets=hangerOffsets(j),drop=-offsets.at(-1);
   roller(-.162,.435,.162,.435,z,offsets);
   for(const offset of offsets)lateral(0x49545b,0,.435+offset,z,.014,.38);
   for(const s of [-1,1]){
     const X=s*.602;
     box(white,X,1.688,z,.231,.046,.249,-s*.339);
     box(white,s*.671,1.415,z,.057,.495,.106);
     box(white,s*.631,1.19,z,.138,.049,.116);
     box(zinc,X,.927,z,.045,.587,.074);
     box(0x49545b,X,.644-drop/2,z,.05,.135+drop,.083);
     for(const y of [...offsets.map(dy=>.647+dy),.824,1.045,1.202])long(silver,X,y,z,.019,.101);
     for(const a of [-1,1])rod(0x49545b,[X,1.626,z+a*.078],[X,1.691,z+a*.078],.023);
     roller(s*.206,.439,s*.545,.611,z,offsets);
     for(const offset of offsets){
       rod(zinc,[s*.181,.429+offset,z],[X,.641+offset,z],.015);
       long(0xc09f72,s*.184,.433+offset,z,.028,.053);
       long(silver,s*.184,.433+offset,z,.013,.061)
     }
   }
   if(j%2)for(const s of [-1,1]){
     box(0x49545b,s*1.198,1.304,z,.149,.067,.82,-s*.71);
     box(0xfff4dd,s*1.175,1.275,z,.098,.021,.76,-s*.71,lamp)
   }
 }
 const rollers=new T.InstancedMesh(spinner,new T.MeshStandardMaterial({color:0xea622b,vertexColors:true,roughness:.51}),axes.length);
 rollers.name='Suspended idlers';rollers.frustumCulled=false;scene.add(rollers);
 for(const {g,m,items} of batches.values()){
   const mesh=new T.InstancedMesh(g,m,items.length);
   items.forEach(([matrix,c],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,new T.Color(c))});
   scene.add(mesh)
 }
 // A small deterministic stream of wet clods. Their motion is a replay
 // only. The short belt sets exit velocity, the long belt sets exit spacing.
 const rock=new T.IcosahedronGeometry(1,1),v=rock.attributes.position;
 for(let i=0;i<v.count;i++){
   const x=v.getX(i),y=v.getY(i),z=v.getZ(i),s=.95+.109*Math.sin(x*19+y*5-z*17);
   v.setXYZ(i,x*s,y*s,z*s)
 }
 rock.computeVertexNormals();
 const run=speed||1.5,landing=feed*fallTime,flight=6.4/feed;
 const duration=flight+fallTime+(12.9-landing)/run;
 const clods=[],count=Math.min(130,Math.ceil(duration*3.52));
 for(let i=0;i<count;i++){
   const offset=i*duration/count,centre=(rand()-.5)*.171;
   for(let j=0;j<9;j++){
     const size=j?rand()*.067+.011:.109;
     clods.push({offset:offset+(j?rand()-.5:0)*.155,
       x:centre+(j?rand()-.5:0)*.253,
       w:size*(.965+rand()*.28),h:size*(.55+rand()*.34),l:size*(1.04+rand()*.28),
       a:rand()*.67,shade:new T.Color(0x966e41).multiplyScalar(.68+rand()*.64)})
   }
 }
 const sand=new T.InstancedMesh(rock,new T.MeshStandardMaterial({metalness:.065,roughness:.32}),clods.length);
 sand.frustumCulled=false;scene.add(sand);
 clods.forEach((c,i)=>sand.setColorAt(i,c.shade));
 const spin=new T.Matrix4(),model=new T.Matrix4(),size=new V();
 function update(seconds,moving=true){
   if(!moving)return;
   if(!speed||d.wetRate===0)seconds=0;
   rubber.map.offset.y=(seconds*feed*5/6.6)%1;
   longWeb.map.offset.y=-(seconds*speed%1);
   back.map.offset.y=seconds*speed%1;
   axes.forEach(([axis,len,sign],i)=>{
     spin.makeRotationY(sign*seconds*speed/.056);
     model.multiplyMatrices(axis,spin).scale(size.set(.056,len,.056));
     rollers.setMatrixAt(i,model)
   });
   rollers.instanceMatrix.needsUpdate=true;
   clods.forEach((c,i)=>{
     const t=((seconds+c.offset)%duration+duration)%duration-flight;
     const age=Math.max(0,Math.min(fallTime,t)),after=Math.max(0,t-fallTime);
     const z=feed*Math.min(t,fallTime)+after*run;
     const y=upper-4.905*age*age+c.h*.7+Math.max(0,Math.abs(c.x)-.18)*.506*age/fallTime;
     const squash=after>0?1-.41*Math.exp(-after*15):1;
     pose.position.set(c.x,y,z);
     pose.rotation.set(c.a+age*1.45,c.a*.7,.12-c.a*.36);
     pose.scale.set(c.w,c.h*squash,c.l);pose.updateMatrix();
     sand.setMatrixAt(i,pose.matrix)
   });
   sand.instanceMatrix.needsUpdate=true
 }
 const sun=new T.DirectionalLight(0xe4edff,1.1);sun.position.set(-2,1,4);
 scene.add(sun,new T.HemisphereLight(0xfafaf2,0x8296a7,1.14));
 for(const [x,y,z,power,distance] of [[-.91,1.11,.54,2.1,3.5],[.48,1.48,-.74,.66,2.7],
  [-.31,1.54,-2.84,.62,2.9],[.33,1.36,-5.51,.6,2.43],[.189,1.458,1.38,1.6,4.6],[-.68,1.13,5.4,2.6,8]]){
   const light=new T.PointLight(x>0?0xfff3dd:0xe0efff,power,distance,1.56);
   light.position.set(x,y,z);scene.add(light)
 }
 const cameras=[
   {name:'Machine belt',description:'Wet sand travels between the steel sides of a short belt inside the machine. The striped duct and cabinet follow the reference frame.',eye:[0,1.608,.13],target:[0,1.146,-1.98],fov:41},
   {name:'Belt handover',description:'In this example, sand falls from the machine belt onto a separate cupped conveyor. The longer belt carries it back to the yard.',eye:[-1.55,1.105,-.168],target:[0,.753,.503],fov:53}
 ];
 update(0);
 return {scene,cameras,update}
}
