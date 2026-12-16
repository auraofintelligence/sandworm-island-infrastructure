import {linerKit} from './mallon-liners.js';

// One replay seen from three fixed cameras. The arm and shield are an illustrative
// mechanism. Neither the replay clock nor the fixture sizes set production rates.
export function createErector(T,d,p){
 const scene=new T.Scene(),V=T.Vector3,pi=Math.PI;
 const dark=0x1b2934,steel=0x4f6777,chrome=0xc3d1db,enamel=0xd9e2e5,
       rubber=0x11161d,amber=0xf4a23c,red=0xb72520;
 scene.background=new T.Color(0x111b28);
 scene.fog=new T.Fog(0x263747,5,11);
 // Scale the camera rig with the clear radius. Outlying order proportions can
 // exceed the travel of this particular fixture. Show a labelled sample then.
 const r=1.83,scale=2*r/d.inner,nominalWidth=p.width*scale,thick=p.thickness*scale;
 const sample=nominalWidth>2.05||nominalWidth<.35||thick>.31||thick<.055||
              p.parts.some(s=>s.degrees>75);
 const parts=sample?Array.from({length:6},(_,i)=>({angle:i*pi/3,half:pi/6,degrees:60})):p.parts;
 const w=sample ? .92 : nominalWidth,t=sample ? .22 : thick,R=r+t;
 const kit=linerKit(T,{outer:R*2,inner:r*2},{width:w,thickness:t});
 const part=parts.find(a=>a.degrees===Math.max(...parts.map(v=>v.degrees)));
 const chord=R*Math.sin(part.half),turn=1.38;
 const pickup=2.78+.45*w,frame=-1.26-.28*w,depth=pickup+w*.5+.4;
 const root=new T.Group(),rotor=new T.Group(),shoe=new T.Group();
 root.name='Fixed shield';rotor.name='Erector yoke';shoe.name='Pickup shoe';
 scene.add(root,rotor);rotor.add(shoe);
 const boxGeo=new T.BoxGeometry(),cylinder=new T.CylinderGeometry(1,1,1,24),
       nut=new T.CylinderGeometry(1,1,1,6);
 // Static batches local to each moving part keep the detail lightweight.
 const batches=new Map(),materials=new Map();
 function material(col){
   if(!materials.has(col)){
     const metal=col===chrome||col===steel;
     const paint=new T.MeshStandardMaterial({color:col,metalness:metal ? .42 : .12,roughness:metal ? .29 : .55});
     if(col===0xffffff){paint.emissive.setHex(col);paint.emissiveIntensity=2}
     materials.set(col,paint)
   }
   return materials.get(col)
 }
 const stamp=new T.Object3D(),axis=new V(0,1,0);
 function batch(parent,geometry,col){
   if(!batches.has(parent))batches.set(parent,new Map());
   const cache=batches.get(parent);
   if(!cache.has(geometry))cache.set(geometry,[]);
   stamp.updateMatrix();
   cache.get(geometry).push([stamp.matrix.clone(),new T.Color(col)])
 }
 function box(parent,c,x,y,z,a,b,l,angle=0){
   stamp.position.set(x,y,z);stamp.scale.set(a,b,l);stamp.rotation.set(0,0,angle);
   batch(parent,boxGeo,c)
 }
 function rod(parent,c,a,b,radius,geo=cylinder){
   const dir=new V().fromArray(b).sub(new V().fromArray(a));
   stamp.position.fromArray(a).addScaledVector(dir,.5);
   stamp.scale.set(radius,dir.length(),radius);stamp.quaternion.setFromUnitVectors(axis,dir.normalize());
   batch(parent,geo,c)
 }
 function bolt(parent,x,y,z,rad=.019){
   rod(parent,dark,[x,y,z],[x,y,z+.005],rad*1.36);
   rod(parent,chrome,[x,y,z+.005],[x,y,z+.023],rad,nut)
 }
 function mesh(parent,geo,mat,x,y,z){
   const o=new T.Mesh(geo,mat);o.position.set(x,y,z);parent.add(o);return o
 }
 function rim(parent,c,z,outer,inner,span){
   const points=[[outer,-span/2],[outer,span/2],[inner,span/2],[inner,-span/2],[outer,-span/2]]
     .map(([u,v])=>new T.Vector2(u,v));
   const ring=mesh(parent,new T.LatheGeometry(points,96),material(c),0,0,z);
   ring.rotation.x=pi*.5;
   return ring
 }
 function hose(parent,c,pnts,size){
   mesh(parent,new T.TubeGeometry(new T.CatmullRomCurve3(pnts.map(v=>new V(...v))),26,size,8,false),
       material(c),0,0,0)
 }
 // Shield, circumferential drive, thrust cylinders and electrical harnesses.
 const face=frame-.42;
 const liner=kit.material(),aged=kit.material(0xb5c4c6);
 const piece=(a,y,z,angle,mat=liner,detail=true)=>{
   const o=mesh(scene,kit.make(a,true,detail),mat,0,y,z);o.rotation.z=angle;return o
 };
 rim(root,dark,face/2+w/4,R+.08,R+.012,w/2-face);
 rod(root,dark,[0,0,face-.15],[0,0,face],R);
 rim(root,enamel,face+.055,1.82,1.43,.1);
 rim(root,steel,face+.14,1.68,1.45,.06);
 rim(root,chrome,face+.18,1.62,1.57,.03);
 rim(root,enamel,face+.22,1.53,1.33,.15);
 rim(root,steel,face+.09,1.31,.32,.06);
 rim(root,rubber,face+.14,.79,.32,.05);
 rim(root,chrome,face+.16,.65,.56,.05);
 const pads=new T.Group();pads.name='Seating thrust pads';root.add(pads);
 for(let i=0;i<48;i++){
   const a=i*pi/24,x=Math.sin(a),y=Math.cos(a);
   bolt(root,x*1.43,y*1.43,face+.295,.025);
   if(i%2)bolt(root,x*.62,y*.62,face+.185);
   if(i%3)continue;
   // Only the rams behind the new sector advance when the shoe seats it.
   // Their rods slide inside the fixed barrels. The pad bears against the
   // end of the concrete, inboard of the liner's perimeter gasket.
   const px=x*(r+.4*t),py=y*(r+.4*t);
   const padHalfAngle=Math.atan2(.155,r+.17*t);
   const delta=Math.acos(Math.cos(pi-a-turn));
   const ram=delta<part.half-padHalfAngle?pads:root;
   // A pad straddling the edge of the open sector has no complete
   // bearing surface. Leave it withdrawn throughout this placement.
   const end=-w/2+.004-(Math.abs(delta-part.half)<padHalfAngle?.204:0);
   rod(root,steel,[px,py,face],[px,py,frame+.22],.092);
   rod(root,dark,[px,py,frame+.19],[px,py,frame+.25],.105);
   rod(ram,chrome,[px,py,frame+.13],[px,py,end-.048],.064);
   box(ram,dark,px,py,end-.042,.31,t*.46,.064,-a);
   box(ram,amber,px,py,end-.005,.307,t*.45,.01,-a);
   box(root,steel,x*1.13,y*1.13,face+.16,.16,.3,.12,-a);
   bolt(root,x*1.13,y*1.13,face+.22,.03)
 }
 for(let i=0;i<parts.length;i++){
   // Leave the two adjoining gaps clear while this panel swings out.
   const a=parts[i],angle=a.angle-part.angle+turn;
   const delta=Math.acos(Math.cos(angle-turn));
   if(delta>part.half+a.half+.001)piece(a,0,0,angle,aged);
   for(let j=1;j*w<depth+2;j++)piece(a,0,w*j,angle+(j%2?pi/2:0),aged,j*w<3)
 }
 // Trackside guards, cables, task lights and stack cradle.
 const pitch=t/Math.cos(part.half)+.026,top=Math.max(-.64,2*pitch+t-1.42);
 const base=top-2*pitch-t;
 const rail=chord+.13;
 const services=new T.Group();services.name='Crown service bundle';root.add(services);
 // Illustrative 6×6 frame targets with a white margin. The patterns are
 // decorative and the replay uses no image recognition or tracking.
 const plaque=new T.PlaneGeometry(.214,.214);
 function targetPlate(z,y,pattern){
   const data=new Uint8Array(8*8*4).fill(255);
   for(let row=0;row<6;row++)for(let col=0;col<6;col++){
     const i=((row+1)*8+col+1)*4;
     if(pattern[row]&(1<<col))data.fill(3,i,i+3)
   }
   const map=new T.DataTexture(data,8,8);
   map.minFilter=map.magFilter=T.NearestFilter;map.needsUpdate=true;
   box(root,steel,rail-.055,y,z,.016,.226,.226);
   const plate=mesh(root,plaque,new T.MeshBasicMaterial({map,toneMapped:false}),rail-.066,y,z);
   plate.name='Receiving frame target';plate.rotation.y=-pi*.5
 }
 for(const s of [-1,1]){
   // High on the crown, between lamp brackets, clear of the sector sweep.
   // Terminate ahead of the turning yoke in the gap between adjacent rams.
   const port=frame+.5;
   rod(services,steel,[s*.94,1.4,port],[s*.56*(R+.04),.83*(R+.04),port],.054);
   box(services,steel,s*.94,1.4,port,.152,.202,.095);
   for(let i=0;i<3;i++)
     hose(services,i===1?steel:rubber,[[s*.94,1.339,depth+1],[s*.97,1.29,2.4],
       [s*.94,1.328,.65],[s*.96,1.31,-.4],[s*.94,1.339,port+.042]]
       .map(([x,y,z])=>[x,y+.061*i,z]),.024);
   for(let i=0;i<4;i++){
     const z=depth-1.36*i;
     box(root,dark,s*1.15,1.31,z,.21,.095,1.02,-s*.73);
     const light=mesh(root,boxGeo,material(0xffffff),s*1.11,1.27,z);
     light.scale.set(.116,.04,.87);light.rotation.z=-s*.73
   }
   const lo=pickup-w*.5-.18,hi=depth+.52;
   box(root,steel,s*.57,base-.15,(lo+hi)/2,.14,.16,hi-lo);
   box(root,amber,s*.64,base-.105,(lo+hi)/2,.025,.04,hi-lo);
   for(let j=0;j<2;j++){
     const z=pickup+w*(j?-.29:.29);
     box(root,dark,s*.41,base+.005,z,.212,.071,.117,s*.2);
     for(let k=1;k<=2;k++)box(root,rubber,s*.53,base+k*pitch+.033,z,.14,.04,.1,s*.24)
   }
   // Perforated steel side guard with high-contrast edge and inspection lamps.
   const from=pickup-w*.5-.22,to=depth+.32,span=to-from,mid=(from+to)*.5;
   // The twin overhead rails form the fixed frame above the unloading lane.
   const start=.55*w+.35,end=to-.15,length=end-start,centre=(start+end)/2;
   const side=s*Math.min(rail*.68,.84);
   if(s===1){
     // A fixed dropper from the end of the rail and the centre guard post
     // stay outside the travel of the shoe and the widest curved section.
     box(root,enamel,rail,.385,start,.096,.8,.11);
     rod(root,chrome,[rail,.735,start],[side,.735,start],.045);
     rod(root,steel,[rail,.39,start],[side,.73,start],.035);
     targetPlate(start,.19,[63,43,33,45,53,63]);
     targetPlate(mid,.38,[63,53,49,39,37,63]);
     targetPlate(mid,.133,[63,37,35,49,43,63])
   }
   for(const h of [.57,.77])box(root,enamel,side,h,centre,.175,.032,length);
   box(root,steel,side,.67,centre,.076,.182,length);
   box(root,dark,side,.543,centre,.156,.024,length);
   for(let j=0;j<3;j++){
     const z=start+length*(j+.48)/3;
     box(root,steel,side,.525,z,.118,.024,.44);
     mesh(root,boxGeo,material(0xffffff),side,.502,z).scale.set(.085,.022,.393);
     box(root,chrome,side,.67,z,.125,.17,.082)
   }
   for(const z of [from,to-.24]){
     box(root,enamel,s*rail,.63,z,.09,.35,.09);
     rod(root,chrome,[s*rail,.77,z],[side,.77,z],.05);
     rod(root,steel,[s*rail,.39,z],[side,.73,z],.035);
     bolt(root,side,.67,z,.026)
   }
   for(const y of [-.7,.49]){
     box(root,enamel,s*rail,y,mid,.09,.11,span);
     box(root,steel,s*(rail-.046),y,mid,.01,.028,span)
   }
   for(const z of [from,mid,to]){
     box(root,enamel,s*rail,-.1,z,.096,1.23,.09);
     for(const y of [-.64,.42])bolt(root,s*rail,y,z+.045)
   }
   for(let j=0;j<18;j++){
     const y=-.62+.06*j;
     rod(root,steel,[s*rail,y,from],[s*rail,y,to],.005)
   }
   for(let j=0;j<span/.06;j++){
     const z=from+.06*j;
     rod(root,steel,[s*rail,-.67,z],[s*rail,.49,z],.005)
   }
 }
 for(let j=0;j<10;j++){
   const z=pickup-w*.5-.13+j*(w+.92)/10;
   rod(root,chrome,[-.58,base-.078,z],[.58,base-.078,z],.068);
   for(const s of [-1,1])rod(root,dark,[s*.51,base-.078,z],[s*.62,base-.078,z],.074)
 }
 for(let j=1;j<=2;j++)piece(part,r+top-j*pitch,pickup,0,aged);
 const panel=piece(part,r+top,pickup,0,liner.clone());
 panel.name='Moving lining sector';
 // A fine, repeatable aggregate texture makes the precast face readable up close.
 const surface=panel.geometry.getAttribute('position'),coords=[];
 for(let i=0;i<surface.count;i++)coords.push(surface.getX(i)/.38,(surface.getZ(i)+surface.getY(i))/.38);
 panel.geometry.setAttribute('uv',new T.Float32BufferAttribute(coords,2));
 const grain=new Uint8Array(256*256*4);
 let seed=19;
 for(let i=0;i<grain.length;i+=4){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   const value=seed<72000000?156:228+(seed>>>28);
   grain[i]=grain[i+1]=grain[i+2]=value;grain[i+3]=255
 }
 const concrete=panel.material.map=new T.DataTexture(grain,256,256);
 concrete.wrapS=concrete.wrapT=T.RepeatWrapping;
 concrete.generateMipmaps=true;concrete.minFilter=T.LinearMipmapLinearFilter;concrete.magFilter=T.LinearFilter;
 concrete.needsUpdate=true;
 // The stationary flange bears on the rear faceplate. The inner race
 // carries the yoke by its two end saddles, leaving the race visible
 // alongside the vertical guides even with the carriage fully raised.
 const mount=new T.Group();
 mount.name='Shield bearing flange';root.add(mount);
 // A short, open centre tube sits behind the rotating guide assembly.
 rim(mount,steel,face+.179,.497,.323,.118);
 rim(mount,chrome,face+.247,.532,.323,.022);
 for(let i=0;i<12;i++)bolt(mount,.442*Math.sin(i*pi/6),.442*Math.cos(i*pi/6),face+.258,.017);
 rim(mount,steel,frame-.081,1.607,1.318,.088);
 rim(mount,chrome,frame-.028,1.587,1.554,.018);
 rim(mount,dark,frame-.018,1.416,1.31,.042);
 rim(rotor,chrome,frame-.066,1.315,1.146,.115);
 rim(rotor,enamel,frame+.013,1.389,1.146,.046).name='Rotating bearing';
 rim(rotor,amber,frame+.039,1.389,1.355,.009);
 rim(rotor,steel,frame+.049,1.186,1.146,.032);
 for(let i=0;i<48;i++){
   const a=2*pi*i/48,x=Math.sin(a),y=Math.cos(a);
   bolt(mount,x*1.491,y*1.491,frame-.037,.026);
   bolt(rotor,x*1.274,y*1.274,frame+.036,.022);
   if(i%2===0)box(mount,amber,x*1.44,y*1.44,frame-.031,.022,.052,.012,-a)
 }
 const carriage=new T.Group();carriage.name='Radial carriage';rotor.add(carriage);
 const baseZ=frame+.31,tipZ=-.105;
 box(rotor,dark,0,0,frame+.084,.62,2.98,.087);
 for(const s of [-1,1]){
   box(rotor,steel,0,s*1.355,frame+.096,.941,.335,.12);
   box(rotor,enamel,0,s*1.355,frame+.162,.929,.19,.032);
   for(const k of [-1,1])bolt(rotor,k*.402,s*1.355,frame+.178,.034);
   box(rotor,enamel,s*.302,-.069,frame+.126,.109,3.35,.101);
   rod(rotor,chrome,[s*.302,-1.73,frame+.192],[s*.302,1.55,frame+.192],.039);
   for(let i=0;i<13;i++)bolt(rotor,s*.198,-1.23+.205*i,frame+.128,.013);
   box(carriage,steel,s*.302,0,frame+.209,.149,.313,.111);
   box(carriage,enamel,s*.302,0,frame+.242,.182,.23,.083);
   for(const k of [-1,1])bolt(carriage,s*.356,k*.072,frame+.284,.021)
 }
 rod(rotor,steel,[0,-1.73,frame+.163],[0,1.55,frame+.163],.058);
 for(const y of [-1.736,1.55]){
   box(rotor,steel,0,y,frame+.179,.742,.06,.148);
   for(const x of [-.302,0,.302])bolt(rotor,x,y,frame+.253,.019)
 }
 // The travelling drive nut and two guide blocks back the slide sockets.
 rod(carriage,amber,[0,-.144,frame+.163],[0,.144,frame+.163],.073);
 box(carriage,steel,0,0,frame+.203,.185,.226,.098);
 box(carriage,enamel,0,0,baseZ-.041,.653,.251,.082);
 box(carriage,amber,0,0,baseZ+.004,.131,.229,.009);
 for(const k of [-1,1])bolt(carriage,0,k*.068,baseZ+.009,.018);

 // Two six-stage box slides share a carriage. Each stage has a true
 // hollow section, a wear collar and a fixed length. The collapsed pack
 // sets that length. Only the spacing between the stages ever changes.
 const countWays=6,stop=.041,length=tipZ-baseZ-(countWays-1)*stop;
 const guides=[];
 function squareTube(g,c,width,wall,from,to){
   for(const k of [-1,1]){
     const offset=k*(width-wall)/2;
     box(g,c,offset,0,(from+to)/2,wall,width,to-from);
     box(g,c,0,offset,(from+to)/2,width-2*wall,wall,to-from)
   }
 }
 for(const s of [-1,1]){
   const x=.223*s;
   for(let i=0;i<countWays;i++){
     const stage=new T.Group(),width=.173-.02*i;
     stage.name=(s<0?'Left':'Right')+' slide '+(i+1);
     carriage.add(stage);
     stage.position.set(x,0,baseZ);
     squareTube(stage,i===0?enamel:i%2?chrome:steel,width,.008,0,length);
     squareTube(stage,i%2?dark:amber,width+.02,.01,length-.032,length);
     guides.push({stage,i})
   }
   box(shoe,steel,x,.28,tipZ+.037,.121,.117,.074);
   rod(shoe,chrome,[x-.074,.28,-.067],[x+.074,.28,-.067],.032);
   bolt(shoe,x,.28,-.03,.022)
 }
 box(shoe,enamel,0,.28,-.054,.545,.08,.057);
 // The four pads follow the concave lining. Locating pins meet the
 // central socket pattern in linerKit. The shoe moves with the segment.
 const grip=Math.min(.71,chord*.69),shoeDepth=w*.66;
 const rise=x=>r-Math.sqrt(r*r-x*x);
 // Open centre between the two pad carriers leaves a sightline to the pin.
 box(shoe,steel,0,.176,0,grip*1.83,.094,.155);
 box(shoe,enamel,0,.228,0,grip*1.83,.023,.15);
 box(shoe,dark,0,.28,0,.34,.095,.23);
 const halfArc=r*part.half-.004,halfWidth=w*.5-.004;
 const pinX=r*Math.sin(.27*halfArc/r);
 for(const s of [-1,1]){
   const x=grip*.83,h=rise(x);
   box(shoe,steel,s*x,.197,0,grip*.34,.094,shoeDepth);
   box(shoe,enamel,s*x,.249,0,grip*.32,.023,shoeDepth*.95);
   // A flat tangent block cuts into the concave face at its corners.
   // Follow the inner arc, with a small allowance for the liner facets.
   const seat=Array.from({length:13},(_,k)=>{
     const u=x-.07+.14*k/12;
     return new T.Vector2(s*u,rise(u)+.00015)
   });
   const pad=new T.ExtrudeGeometry(new T.Shape([...seat,...seat.slice().reverse()
     .map(v=>new T.Vector2(v.x,v.y+.044))]),{depth:shoeDepth*.26,bevelEnabled:false});
   pad.translate(0,0,-shoeDepth*.13);
   for(const j of [-1,1]){
     const z=j*shoeDepth*.29;
     mesh(shoe,pad,material(rubber),0,0,z).name='Curved grip pad';
     rod(shoe,chrome,[s*x,h+.043,z],[s*x,.156,z],.041);
   }
   bolt(shoe,s*x,.177,shoeDepth*.5);
   rod(shoe,red,[s*pinX,rise(pinX)-.018,0],[s*pinX,.132,0],.019);
   box(shoe,amber,s*grip,.196,0,.021,.085,shoeDepth);
   rod(shoe,chrome,[.095*s,.272,0],[.48*grip*s,.231,0],.033);
   hose(shoe,rubber,[[s*.09,.28,0],[s*.2,.32,.052],[s*grip*.68,.28,0],
     [s*grip*.74,.184,-shoeDepth*.22]],.016)
 }
 // Match linerKit's central opening, including the shallowest trial sections.
 const bore=Math.min(.045,halfWidth*.14,halfArc*.12);
 const inset=.8*Math.min(.055,t*.4),lead=bore*.27;
 const socket=new T.Group(),pin=new T.Group();
 socket.name='Pickup socket';pin.name='Threaded pickup pin';
 socket.position.y=-r;panel.add(socket);shoe.add(pin);
 const silver=new T.MeshStandardMaterial({color:0xe3eaf0,metalness:.52,roughness:.22});
 function turned(parent,profile,mat){
   const points=profile.map(([x,y])=>new T.Vector2(x,y));
   return mesh(parent,new T.LatheGeometry(points,48),mat,0,0,0)
 }
 turned(socket,[[bore,-inset],[bore,.001],[bore+.007,.002],[bore+.008,.003],
   [bore-.001,.003],[bore*.93,0],[bore*.93,-inset]],material(steel));
 turned(pin,[[0,-inset],[bore*.52,-inset],[bore*.71,-inset+.005],
   [bore*.71,.082],[bore*.96,.086],[bore*.96,.1],[0,.1]],material(steel));
 // A continuous helical ridge with flat crests catches the work lights.
 const vertices=[],faces=[],start=-inset+.006+lead/2;
 const count=Math.floor((.079-start)/lead*36);
 for(let i=0;i<=count;i++){
   const a=i*pi/18;
   for(const [radius,h] of [[.7,-.45],[.89,-.10],[.89,.10],[.7,.45]]){
     vertices.push(bore*radius*Math.cos(a),start+lead*(i/36+h),bore*radius*Math.sin(a))
   }
   if(i)for(let j=i*4-4;j<i*4-1;j++)faces.push(j,j+1,j+4,j+4,j+1,j+5)
 }
 const thread=new T.BufferGeometry();
 thread.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 thread.setIndex(faces);thread.computeVertexNormals();mesh(pin,thread,silver,0,0,0);
 turned(shoe,[[.044,.076],[.056,.076],[.061,.081],[.061,.09],[.058,.093],
   [.058,.112],[.074,.116],[.074,.132]],silver);
 rod(shoe,dark,[0,.094,0],[0,.102,0],.062);
 for(const s of [-1,1]){
   bolt(shoe,s*.12,.177,.078,.022);
   box(shoe,amber,s*.061,.177,.079,.012,.052,.005)
 }

 // Project four feathered stripes onto the curved face. The beam breaks at
 // the open socket and stops before the adjacent locating holes.
 const positions=[],uv=[],indices=[];
 const zEnd=Math.min(.28,.49*halfWidth-.027);
 for(const alongX of [true,false])for(const s of [-1,1]){
   const first=positions.length/3;
   for(let i=0;i<=20;i++){
     const u=s*T.MathUtils.lerp(bore+.004,alongX?pinX-.035:zEnd,i/20);
     for(const edge of [-1,1]){
       const x=alongX?u:edge*.016,z=alongX?edge*.016:u;
       positions.push(x,rise(x)+.0036,z);uv.push(.5,(edge+1)/2)
     }
     const j=first+2*i;
     if(i)indices.push(j-2,j-1,j,j,j-1,j+1)
   }
 }
 const stripe=new T.BufferGeometry();
 stripe.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 stripe.setAttribute('uv',new T.Float32BufferAttribute(uv,2));stripe.setIndex(indices);
 const pixels=new Uint8Array(64*4);
 for(let i=0;i<64;i++){
   const u=Math.abs(i-31.5)/32,core=1-T.MathUtils.smoothstep(u,.07,.16);
   pixels.set([.065*core*255,255,48,255*Math.max(core,.53*(1-u)**3)],4*i)
 }
 const glow=new T.DataTexture(pixels,1,64);glow.magFilter=glow.minFilter=T.LinearFilter;glow.needsUpdate=true;
 const cross=mesh(socket,stripe,new T.MeshBasicMaterial({map:glow,transparent:true,side:T.DoubleSide,
   depthWrite:false,toneMapped:false}),0,0,0);
 cross.name='Laser alignment cross';cross.renderOrder=1;
 // The soft contact shadow tightens as the pin settles into its socket.
 const shadeGeo=new T.RingGeometry(bore+.008,Math.min(.2,pinX-.03,zEnd),48,12);
 const shadePos=shadeGeo.getAttribute('position'),shadeColours=[];
 for(let i=0;i<shadePos.count;i++){
   const x=shadePos.getX(i),z=shadePos.getY(i);
   shadePos.setXYZ(i,x,rise(x)+.0015,z);
   shadeColours.push(1,1,1,(1-Math.floor(i/49)/12)**2)
 }
 shadeGeo.setAttribute('color',new T.Float32BufferAttribute(shadeColours,4));
 const shade=mesh(socket,shadeGeo,new T.MeshBasicMaterial({color:dark,vertexColors:true,
   transparent:true,side:T.DoubleSide,depthWrite:false}),0,0,0);
 // Merge repeated fasteners, rails and cylinders by primitive per moving frame.
 const hardware=new T.MeshStandardMaterial({metalness:.31,roughness:.42});
 for(const [parent,geos] of batches)for(const [g,instances] of geos){
   const batch=new T.InstancedMesh(g,hardware,instances.length);
   instances.forEach(([m,c],i)=>{batch.setMatrixAt(i,m);batch.setColorAt(i,c)});
   parent.add(batch)
 }
 batches.clear();
 const fill=new T.HemisphereLight(0xe4f0fc,0x96a9bf,.8);
 scene.add(fill);
 const lamp=(x,y,z,c,intensity,range)=>{
   const light=new T.PointLight(c,intensity,range,1.5);light.position.set(x,y,z);scene.add(light)
 };
 lamp(-.78,.98,pickup+.31,0xf3f7ff,3.3,4.55);
 lamp(1.35,.17,pickup-.3,0x829dff,2.9,3.29);
 lamp(.32,1.14,.42,0xd9ecff,4.14,4.55);
 lamp(-.84,-.85,.35,0xffeed6,2.71,3.4);
 const cameras=[
   {name:'Liner pickup',description:'The green cross marks the centre socket. The silver pin screws in before the arm lifts the curved wall segment.',
     eye:[-.235,top+.52,pickup+.97],target:[0,top+.135,pickup],fov:32},
   // Both sightlines pass below the overhead rail pair and its lamp brackets.
   {name:'Transfer arm',description:'The arm moves the wall segment towards the ring. Three black and white squares on the frame give the camera fixed points to measure from.',
     eye:[-1.62,.19,1.62],target:[0,-.28,1.76],fov:68},
   {name:'Ring placement',description:'This illustrative rig isolates ring placement. Twin slides draw in the segment. The yoke turns on a bearing bolted to the shield, then the carriage seats the segment on the right.',
     eye:[-.52,1.535,1.81],target:[.23,-.11,-.53],fov:72}
 ];
 if(sample)for(const c of cameras)c.description+=' The selected ring falls outside this rig’s range, so the replay uses a sample ring.';
 function update(seconds){
   const time=seconds%12;
   function phase(start,end){
     const u=T.MathUtils.clamp((time-start)/(end-start),0,1);
     return u*u*(3-2*u)
   }
   const lift=phase(1.75,2.69),draw=phase(2.69,5.48),swing=phase(5.3,7.54),seat=phase(6.7,8.56);
   const hover=-top-.23,engage=phase(1.08,1.68),release=phase(8.69,9.1);
   const reach=hover+(.23-inset)*phase(.2,1.08)+inset*engage+(.31+top)*lift+(r-.31)*seat;
   cross.material.opacity=1-phase(.92,1.08);
   cross.visible=cross.material.opacity>0;
   shade.material.opacity=.12+.55*(phase(.2,1.58)-phase(8.69,9.48));
   pin.rotation.y=2*pi*inset/lead*(engage-release);
   const z=pickup*(1-draw),angle=turn*swing;
   panel.position.set((reach-r)*Math.sin(angle),(r-reach)*Math.cos(angle),z);
   panel.rotation.z=angle;
   if(time<1.75)panel.position.y=r+top;
   const home=phase(9.42,10.74);
   const armReach=reach-inset*release-(r-.31-inset)*phase(9.1,10.25)+(hover-.31)*phase(10.39,12);
   const armZ=z+pickup*phase(10.39,12);
   rotor.rotation.z=angle-turn*home;
   shoe.position.set(0,-armReach,armZ);
   carriage.position.y=.28-armReach;
   for(const {stage,i} of guides)stage.position.z=baseZ+i*(stop+armZ/(countWays-1));
   pads.position.z=-.204*(1-phase(8.38,8.68))
 }
 update(0);
 return {scene,cameras,update}
}
