// Standalone truck transfer study in metres. The belt runs towards +Z and
// the truck faces +X. No survey position, truck capacities or production clock.
export function createDock(T){
 const cameras=[
   {name:'Transfer bridge',description:'Follow the overhead wet spoil belt to the on-site transfer bay.',
     eye:[18,11.5,9.5],target:[.5,2.68,-6.5],fov:38},
   {name:'Chute outlet',description:'Wet spoil falls through the flexible skirt into the open tray.',
     eye:[-3.9,4.56,3.52],target:[-.16,3.58,.04],fov:35},
   {name:'Tipper bay',description:'Optional tipper transfer to further processing in the same yard.',
     eye:[9.1,3.5,10.34],target:[1.1,2.06,0],fov:30}
 ];
 const scene=new T.Scene(),pi=Math.PI,up=new T.Vector3(0,1,0);
 scene.name='Truck transfer option';
 scene.background=new T.Color(0xc8e0e9);
 scene.fog=new T.FogExp2(0xc8e0e9,.017);
 scene.add(new T.HemisphereLight(0xe2f4ff,0xc8b199,1.68));
 const sun=new T.DirectionalLight(0xfff1d9,2.38);
 sun.position.set(7,12,8);scene.add(sun);
 const rim=new T.DirectionalLight(0xc3efff,.91);
 rim.position.set(-5,4,-8);scene.add(rim);

 // A fixed seed keeps the aggregate, ground and vegetation stable on reload.
 let seed=64137;
 function random(){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   return seed/4294967296
 }
 const dark=0x17262f,steel=0x345262,blue=0x116683,teal=0x138b91,
   glass=0x274756,rubber=0x171d22,grey=0x626e73,alloy=0xb6c5c6,white=0xf4f5ea,
   amber=0xffa71d,red=0xc53423,ivory=0xffedc9,ochre=0xac7644;
 const paint=new T.MeshStandardMaterial({roughness:.6,metalness:.12}),
   bright=new T.MeshStandardMaterial({roughness:.33,metalness:.36}),
   matte=new T.MeshStandardMaterial({roughness:.94}),
   light=new T.MeshBasicMaterial();
 const cube=new T.BoxGeometry(),tube=new T.CylinderGeometry(1,1,1,12),
   drum=new T.CylinderGeometry(1,1,1,36),stone=new T.DodecahedronGeometry(1,0);
 const batches=new Map(),pose=new T.Object3D(),colour=new T.Color();
 function mesh(geometry,material,x=0,y=0,z=0){
   const obj=new T.Mesh(geometry,material);obj.position.set(x,y,z);scene.add(obj);return obj
 }
 // Project silhouettes once onto the slab. Shared camera renderers can leave
 // shadow maps off. The canvas is optional for headless geometry checks.
 const canvas=typeof document==='undefined'?null:document.createElement('canvas');
 const shade=canvas?.getContext('2d');
 if(shade?.setTransform){
   canvas.width=canvas.height=1536;
   shade.setTransform(32,0,0,32,768,1024);
   shade.fillStyle='#152e41'
 }
 const corner=new T.Vector3();
 function footprint(matrix,geo){
   if(!shade?.setTransform)return;
   if(!geo.boundingBox)geo.computeBoundingBox();
   const {min,max}=geo.boundingBox,vertices=[];
   for(const x of [min.x,max.x])for(const y of [min.y,max.y])for(const z of [min.z,max.z]){
     corner.set(x,y,z).applyMatrix4(matrix);
     vertices.push([corner.x-corner.y*7/12,corner.z-corner.y*8/12])
   }
   // Two opposite corners of a cuboid see all its projected faces.
   for(const face of [[0,1,3,2],[0,4,5,1],[0,2,6,4],[7,6,4,5],[7,3,2,6],[7,5,1,3]]){
     shade.beginPath();for(const i of face)shade.lineTo(...vertices[i]);shade.fill()
   }
 }
 function part(geo,mat,c,x,y,z,w,h,d,rotation){
   pose.position.set(x,y,z);pose.scale.set(w,h,d);
   if(rotation?.isQuaternion)pose.quaternion.copy(rotation);
   else pose.rotation.set(...(rotation||[0,0,0]));
   pose.updateMatrix();
   if(y>.08&&Math.abs(x)<24&&z>-26&&z<16)footprint(pose.matrix,geo);
   const key=geo.id+':'+mat.id;
   if(!batches.has(key))batches.set(key,{geo,mat,items:[]});
   batches.get(key).items.push([pose.matrix.clone(),c])
 }
 function box(c,x,y,z,w,h,d,rotation,mat=paint){
   part(cube,mat,c,x,y,z,w,h,d,rotation)
 }
 function post(c,x,y,z,r,h,mat=paint){
   part(drum,mat,c,x,y,z,r,h,r)
 }
 function rod(c,a,b,r,mat=paint){
   const v=new T.Vector3(...b).sub(new T.Vector3(...a)),length=v.length();
   part(tube,mat,c,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,length,r,
     new T.Quaternion().setFromUnitVectors(up,v.normalize()))
 }
 function axle(c,x,y,z,r,w,mat=paint){
   part(drum,mat,c,x,y,z,r,w,r,[pi/2,0,0])
 }
 function label(text,x,y,z,w,h,turn=0){
   if(!shade?.setTransform)return;
   const sheet=document.createElement('canvas');sheet.width=768;sheet.height=160;
   const ctx=sheet.getContext('2d');ctx.fillStyle='#132f39';ctx.fillRect(0,0,768,160);
   ctx.fillStyle='#ffb324';ctx.fillRect(0,0,24,160);
   ctx.fillStyle='#fffce9';ctx.textAlign='center';ctx.font='bold 102px Arial';
   ctx.fillText(text,391,116,692);
   const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
   mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}),x,y,z).rotation.y=turn
 }

 // Tiled grain with broad damp patches and a finer granular normal pattern.
 function grain(repeatX,repeatY){
   const n=256,bytes=new Uint8Array(n*n*4);
   for(let y=0;y<n;y++)for(let x=0;x<n;x++){
     const p=(x+n*y)*4,a=2*pi*x/n,b=2*pi*y/n;
     const value=182+15*Math.sin(a*3+b)*Math.cos(b*4)+9*Math.sin(a*7-b*3)+90*(random()-.5);
     bytes[p]=bytes[p+1]=bytes[p+2]=value;bytes[p+3]=255
   }
   const map=new T.DataTexture(bytes,n,n);
   map.wrapT=map.wrapS=T.RepeatWrapping;map.repeat.set(repeatX,repeatY);
   map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;
   map.magFilter=T.LinearFilter;map.anisotropy=4;map.needsUpdate=true;
   return map
 }
 const slab=new T.MeshStandardMaterial({map:grain(27,27),color:0xb8bbb3,roughness:1});
 mesh(new T.PlaneGeometry(130,130),slab).rotation.x=-pi/2;
 for(let i=-5;i<=5;i++){
   box(grey,i*5,.002,0,.019,.004,50);
   box(grey,0,.002,i*5+2.5,50,.004,.019)
 }
 for(const s of [-1,1]){
   box(amber,0,.006,s*1.78,42,.004,.12);
   box(white,0,.006,s*2.04,42,.004,.052);
   for(let i=-10;i<=10;i++)box(white,i*2,.006,s*4.35,1.14,.004,.092);
   for(const x of [-7.3,8.5])box(white,x,.007,s*.24,.86,.006,.15,[0,s*.62,0]);
   for(const x of [-3.75,5.82])box(white,x,.008,s*1.47,.18,.004,.57);
   for(let i=-6;i<=6;i++)box(grey,i*2,.009,s*.97,2,.005,.16);
 }
 for(let i=-6;i<=6;i++){
   const x=i*2.3;
   box(steel,x,.016,-5,.035,.025,.85);
   box(steel,x,.016,-4.57,2.3,.025,.045);
   box(steel,x,.016,-5.43,2.3,.025,.045);
   for(let j=0;j<16;j++)box(grey,x+j*.144,.019,-5,.075,.026,.79)
 }
 // Outer return line and a distant, non-site-specific industrial backdrop.
 box(0x8a9da0,0,4,-26,19,8,8);
 box(steel,0,8.07,-26,19.56,.22,8.76);
 for(let x=-9.3;x<9.4;x+=.32)box(alloy,x,4,-21.96,.034,8,.092);
 for(const s of [-1,1]){
   box(blue,5.62*s,2.64,-21.85,4.9,5.2,.24);
   for(let i=0;i<22;i++)box(steel,5.62*s,.19+i*.23,-21.7,4.78,.034,.078);
   box(dark,5.62*s,6.5,-21.8,5,1,.24);
   for(let i=-2;i<=2;i++)box(glass,5.62*s+i*.98,6.5,-21.64,.9,.93,.12);
   const x=s*13;
   post(white,x,5,-19,2.28,9.5);post(teal,x,8.4,-19,2.294,.65);
   for(let i=0;i<=5;i++)post(alloy,x,.43+i*1.87,-19,2.31,.085);
   post(steel,x,9.89,-19,1.66,.36);
   for(let i=0;i<16;i++){
     const a=i*pi/8;
     post(amber,x+1.93*Math.cos(a),10.27,-19+1.93*Math.sin(a),.032,1.18)
   }
   part(new T.TorusGeometry(1.93,.034,6,40),paint,amber,x,10.85,-19,1,1,1,[pi/2,0,0])
 }
 for(let i=0;i<52;i++){
   const a=i*2*pi/52,r=29+11*random(),x=r*Math.cos(a),z=r*Math.sin(a),h=4+random()*6;
   post(0x776c56,x,h*.38,z,.25,h*.76,matte);
   for(let j=0;j<4;j++)part(stone,matte,[0x577965,0x456d5c,0x769069,0x54806f][j],
     x+random()*3-1.5,h*(.66+.12*j),z+random()*3-1.5,2+random(),2,2.4,[random(),random(),0])
 }
 for(let i=0;i<82;i++){
   const a=i*2*pi/82,r=31+random()*3;
   part(stone,matte,i%2?0x59745c:0x70876a,r*Math.cos(a),.46,r*Math.sin(a),
     3.5,.96+random()*1.44,3.5,[random()*.18,a,0])
 }

 // Two braced trestles and an outward cantilever leave the truck lane clear.
 for(const s of [-1,1]){
   const x=s*1.16;
   for(const z of [-18,-11,-4]){
     box(0xbdb9aa,x,.25,z,.94,.5,.96);
     box(steel,x,.54,z,.69,.12,.69);
     box(steel,x,3.06,z,.21,5,.21);
     for(const side of [-1,1]){
       box(blue,x+side*.115,3.14,z,.055,5.14,.32);
       rod(steel,[x,3.56,z],[x,5.44,z+side*1.36],.085)
     }
     for(const a of [-1,1])for(const b of [-1,1])post(alloy,x+.25*a,.63,z+.25*b,.042,.068);
     if(z===-4){
       box(amber,x,1.12,z,.36,1,.36);
       for(let i=0;i<3;i++)box(dark,x,.78+i*.33,z,.366,.13,.366);
       post(amber,x,1.12,-2.73,.136,2.2);
       post(grey,x,.085,-2.73,.25,.17);
       for(let i=0;i<3;i++)post(dark,x,.65+i*.55,-2.73,.14,.18)
     }
   }
   for(let i=0;i<2;i++){
     const z=-18+i*7;
     rod(steel,[x,.66,z],[x,5.46,z+7],.053);
     rod(steel,[x,5.46,z],[x,.66,z+7],.053)
   }
   // Tie rods suspend the outboard end from the last tower.
   box(blue,x,6.85,-4,.25,3,.26);
   rod(alloy,[x,8.2,-4],[x,5.65,1.02],.051,bright);
   rod(alloy,[x,8.2,-4],[x,5.65,-8.25],.051,bright);
   for(const y of [5.47,6.57])box(blue,x,y,-10.52,.14,.18,23.2);
   for(let i=0;i<21;i++){
     const z=-22.08+i*1.1;
     box(steel,x,6.01,z,.095,1.04,.095);
     rod(steel,[x,i%2?5.5:6.5,z],[x,i%2?6.5:5.5,z+1.1],.048);
     box(amber,x,6.98,z,.042,.97,.046)
   }
   for(const y of [6.86,7.39])box(amber,x,y,-10.52,.054,.055,23.16);
   box(amber,x,6.61,-10.49,.09,.18,23.24);
   box(grey,s*.91,6.11,-11.51,.47,.078,21.06);
   box(steel,s*.62,6.4,-11.44,.085,.46,21.26);
   box(amber,s*.62,6.64,-11.44,.092,.063,21.26);
   for(let i=0;i<40;i++)rod(alloy,[s*.43,6.04,-21.88+i*.54],[s*.62,6.34,-21.88+i*.54],.048);
   box(steel,x,6.1,1.02,.154,1.32,.19)
 }
 for(let i=0;i<20;i++)box(steel,0,5.51,-21.9+i*1.1,2.42,.15,.14);
 box(dark,0,6.13,-21.97,2.79,2.35,.56);
 box(rubber,0,6.42,-11.48,1.18,.092,21.14);
 box(rubber,0,5.86,-11.48,1.18,.065,21.14);
 box(steel,0,6.06,-.84,1.44,.58,.58);
 for(const y of [5.49,6.55])box(blue,0,y,1.02,2.43,.17,.18);
 for(const y of [6.86,7.39])box(amber,0,y,1.02,2.37,.054,.052);
 // Drive guard, gearbox, motor cooling ribs and conduit.
 box(amber,0,6.27,.09,1.63,.93,1.62);
 box(blue,0,5.82,.17,1.74,.19,1.68);
 box(steel,1.41,6.13,-.49,.65,.71,.99);
 for(let i=0;i<8;i++)rod(blue,[1.43,6.16,-.95-i*.115],[1.43,6.16,-1.04-i*.115],.32);
 rod(steel,[1.43,6.16,-.88],[1.43,6.16,-1.9],.272);
 rod(dark,[1.42,5.81,-1.84],[1.42,5.81,-4],.035);
 label('BAY  01',0,6.07,1.13,1.8,.47);
 label('BAY  01',1.25,6.05,.22,1.38,.37,pi/2);

 // Tapered sheet-metal hopper with angle flanges, ribs, studs and a
 // flexible segmented outlet. Clear height to the skirt is about 4.2 m.
 const taper=new T.CylinderGeometry(1.21,.5,1.08,4,1,true,pi/4);
 part(taper,paint,blue,0,5.11,0,1,1,1);
 for(const y of [5.66,5.57,4.57,4.48]){
   const w=y>5?1.91:.91;
   box(y>5?steel:amber,0,y,0,w,.078,w)
 }
 for(const s of [-1,1]){
   for(const t of [-1,1]){
     rod(steel,[s*.355,4.55,t*.355],[s*.88,5.62,t*.88],.065);
     rod(alloy,[s*.35,4.78,t*.35],[s*.77,5.64,t*.77],.04);
     box(amber,.91*s,5.2,.54*t,.14,.74,.15);
     box(steel,.91*s,4.85,.54*t,.16,.18,.18);
     rod(alloy,[s*.4,4.57,t*.27],[s*.91,4.84,t*.54],.054)
   }
   for(let i=-3;i<=3;i++){
     const u=.108*i;
     axle(alloy,u,4.52,.467*s,.029,.044,bright);
     rod(alloy,[.447*s,4.52,u],[.48*s,4.52,u],.029,bright);
     const c=i%2===0?rubber:dark;
     box(c,u,4.325,.347*s,.112,.31,.033,[s*.12,0,0]);
     box(c,.349*s,4.325,u,.034,.31,.111,[0,0,-s*.12])
   }
 }
 // Rigid twin-steer tipper. Coordinates are shared with the load surface.
 box(dark,.97,1.05,0,8.65,.32,1.61);
 box(steel,.94,1.24,0,8.53,.14,1.3);
 const arch=new T.CylinderGeometry(.64,.64,.52,32,1,true,.16,pi-.32);
 arch.rotateX(pi/2);arch.rotateZ(pi/2);
 for(const x of [-2.39,-.96,2.62,4.25]){
   axle(dark,x,.559,0,.138,2.12);
   for(const s of [-1,1]){
     const z=1.026*s;
     if(x<0)axle(rubber,x,.56,.683*s,.553,.296,matte);
     axle(rubber,x,.56,z,.556,.312,matte);
     for(let j=-2;j<=2;j++)axle(0x262d30,x,.56,z+j*.063,.561,.048,matte);
     axle(0x232b30,x,.56,s*1.17,.496,.053,matte);
     axle(alloy,x,.56,s*1.2,.345,.033,bright);
     axle(steel,x,.56,s*1.218,.289,.028);
     axle(alloy,x,.56,s*1.235,.224,.023,bright);
     axle(grey,x,.56,s*1.261,.126,.064,bright);
     for(let i=0;i<10;i++){
       const a=i*pi/5;
       axle(white,x+Math.cos(a)*.175,.56+Math.sin(a)*.175,s*1.26,.023,.034,bright)
     }
     part(arch,paint,dark,x,.56,s*.99,1,1,1);
     box(rubber,x-.645,.576,s*.975,.053,.726,.458);
     box(white,x-.677,.296,s*.975,.027,.06,.43)
   }
 }
 for(const s of [-1,1]){
   box(grey,.96,.75,s*.965,1.88,.75,.47);
   for(const x of [.23,1.68])box(steel,x,.75,s*.966,.087,.77,.49);
   for(const y of [.47,.81])box(alloy,.93,y,s*1.223,2.04,.084,.056,undefined,bright);
   box(amber,1.77,.81,s*1.26,.22,.057,.025,undefined,light);
   // Raised coamings and pressed ribs over a deep, open, steel tray.
   box(blue,-.45,2.05,1.154*s,5.86,1.38,.094);
   box(teal,-.45,2.69,1.19*s,5.97,.157,.17);
   box(alloy,-.45,2.783,1.19*s,5.97,.036,.18,undefined,bright);
   box(steel,-.45,1.452,1.181*s,5.96,.238,.19);
   for(let i=0;i<8;i++){
     const x=-3.31+i*.818;
     box(teal,x,2.078,s*1.226,.106,1.26,.11,[0,0,i&&i<7?.13:0]);
     box(alloy,x,1.478,1.283*s,.049,.056,.018);
     if(i<7){
       box(white,x+.423,1.489,1.28*s,.69,.052,.017);
       box(amber,x+.145,1.489,1.293*s,.127,.049,.012,undefined,light)
     }
   }
   for(const x of [-3.34,2.43])box(steel,x,2.054,1.236*s,.14,1.40,.109);
   axle(dark,-2.98,1.34,1.202*s,.135,.192);
   axle(alloy,-2.98,1.34,1.305*s,.087,.042);
   box(red,-3.31,.805,.92*s,.133,.136,.5);
   box(amber,-3.386,.805,1.07*s,.045,.11,.12,undefined,light)
 }
 box(steel,-.45,1.38,0,5.91,.17,2.34);
 box(blue,-3.37,2.064,0,.117,1.389,2.4);
 for(let i=-2;i<=2;i++)box(teal,-3.464,2.081,i*.515,.098,1.33,.099);
 for(const y of [1.504,2.68])box(steel,-3.474,y,0,.149,.18,2.53);
 box(alloy,-3.457,.454,0,.14,.145,2.36);
 box(blue,2.446,2.383,0,.132,1.93,2.42);
 for(const x of [2.38,2.51])box(steel,x,3.35,0,.13,.09,2.5);
 axle(0x374a51,2.44,3.42,0,.084,2.56,matte);
 box(steel,2.85,2.25,-.91,.46,1.87,.44);
 post(dark,2.835,2.729,-.96,.098,1.63);
 post(alloy,2.835,3.187,-.96,.122,.484,bright);

 // Cab-over profile. Raked windscreen, thin pillars and side mirrors leave
 // the right-hand driving position empty while the truck is being loaded.
 box(white,4.26,1.668,0,2.27,.886,2.405);
 box(white,4.18,2.51,0,1.992,1.06,2.284);
 box(white,4.17,3.074,0,2.113,.17,2.394);
 box(white,4.16,3.19,0,1.838,.08,2.16);
 box(dark,5.294,2.537,0,.125,1.071,2.382,[0,0,.174]);
 box(glass,5.35,2.55,0,.043,.972,2.256,[0,0,.174],bright);
 box(steel,5.246,3.066,0,.367,.079,2.448,[0,0,-.12]);
 box(white,5.34,1.126,0,.28,.65,2.383);
 box(dark,5.442,1.449,0,.091,1.076,1.49);
 for(let j=0;j<7;j++)box(j===6?alloy:grey,5.498,1.018+j*.143,0,.052,.041,1.413);
 box(white,5.418,.668,0,.302,.409,2.386);
 box(dark,5.588,.642,0,.043,.194,1.431);
 box(amber,5.616,.664,0,.037,.152,.394);
 box(steel,5.6,.441,0,.064,.083,2.25);
 for(const s of [-1,1]){
   box(dark,4.157,2.535,1.173*s,1.882,1.006,.083);
   box(glass,4.202,2.533,1.221*s,1.65,.887,.033,undefined,bright);
   box(white,5.134,2.505,1.18*s,.16,1.055,.11,[0,0,.174]);
   box(white,5.198,2.073,1.168*s,.264,.221,.113);
   box(dark,3.69,2.56,1.243*s,.082,.96,.03);
   box(grey,3.254,1.666,1.212*s,.025,.838,.015);
   box(blue,4.297,1.474,1.212*s,2.117,.249,.038);
   box(amber,4.297,1.308,1.222*s,2.117,.057,.03);
   box(dark,3.52,1.858,1.221*s,.266,.064,.044);
   rod(alloy,[3.34,1.775,1.266*s],[3.34,2.233,1.266*s],.03,bright);
   rod(dark,[5.012,2.949,1.195*s],[5.142,2.89,1.457*s],.034);
   rod(dark,[5.04,2.023,1.195*s],[5.16,2.18,1.457*s],.035);
   box(dark,5.17,2.564,1.45*s,.159,.655,.228);
   box(grey,5.076,2.606,1.45*s,.043,.477,.188);
   box(dark,5.456,1.033,.973*s,.087,.391,.442);
   box(ivory,5.516,1.083,.973*s,.051,.157,.382,undefined,light);
   box(amber,5.516,.92,.973*s,.052,.079,.386,undefined,light);
   box(dark,5.132,.88,1.172*s,.51,.677,.131);
   for(const y of [.58,.862,1.155])box(alloy,5.15,y,1.22*s,.46,.043,.172,undefined,bright);
   rod(dark,[5.48,2.075,.53*s],[5.435,2.313,.85*s],.018);
   rod(rubber,[5.466,2.227,.126*s],[5.429,2.318,1.031*s],.026);
   post(steel,3.669,3.275,.81*s,.132,.082);
   post(amber,3.669,3.39,.81*s,.09,.171,light);
   box(amber,5.051,3.191,.882*s,.127,.06,.141,undefined,light)
 }
 for(const {geo,mat,items} of batches.values()){
   const batch=new T.InstancedMesh(geo,mat,items.length);
   items.forEach(([matrix,c],i)=>{batch.setMatrixAt(i,matrix);batch.setColorAt(i,colour.setHex(c))});
   batch.computeBoundingSphere();scene.add(batch)
 }
 if(shade?.setTransform){
   const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
   mesh(new T.PlaneGeometry(48,48),new T.MeshBasicMaterial({
     map,transparent:true,opacity:.34,depthWrite:false
   }),0,.036,-8).rotation.x=-pi/2
 }
 const ao=new Uint8Array(64*64*4);
 for(let i=0;i<4096;i++){
   const u=(i%64-31.5)/32,v=(Math.floor(i/64)-31.5)/32;
   ao[i*4+3]=202*Math.max(0,1-u**4-v**4)**2
 }
 const map=new T.DataTexture(ao,64,64);map.magFilter=T.LinearFilter;map.needsUpdate=true;
 const shadow=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false});
 function contact(x,z,w,d){
   const plane=mesh(new T.PlaneGeometry(w,d),shadow,x,.04,z);plane.rotation.x=-pi/2;plane.renderOrder=1
 }
 contact(1,0,11,4);
 for(const x of [-2.39,-.96,2.62,4.25])for(const s of [-1,1])contact(x,s*.97,1.64,1.03);

 // A standing load, not a weighbridge or fill-rate model. The ridge flattens
 // against the tray sides and the impact point remains below the top rail.
 function height(x,z){
   return 2.596-.223*Math.hypot(x,z*1.51)+.044*Math.sin(x*4+z)*Math.sin(z*5-x)
 }
 const sand=grain(3.1,1.31),mud=new T.MeshStandardMaterial({
   color:ochre,map:sand,bumpMap:sand,bumpScale:.012,roughness:.72
 });
 const mound=new T.PlaneGeometry(5.69,2.226,86,38);mound.rotateX(-pi/2);mound.translate(-.45,0,0);
 const positions=mound.attributes.position;
 for(let i=0;i<positions.count;i++)
   positions.setY(i,height(positions.getX(i),positions.getZ(i))+(random()-.5)*.052);
 mound.computeVertexNormals();
 mesh(mound,mud).name='Wet spoil in tray';
 const lane=grain(1,12),feed=new T.MeshStandardMaterial({
   color:ochre,map:lane,bumpMap:lane,bumpScale:.012,roughness:.72
 });
 const load=new T.PlaneGeometry(1.16,21.24,11,82);load.rotateX(-pi/2);
 for(let i=0;i<load.attributes.position.count;i++){
   const x=load.attributes.position.getX(i);
   load.attributes.position.setY(i,.173*(1-(x/.59)**2)+random()*.041)
 }
 load.computeVertexNormals();
 mesh(load,feed,0,6.468,-11.44).name='Overhead wet return';
 // Clusters of damp grains accelerate from the outlet to the pile. Only
 // the last few centimetres scatter, along short ballistic paths.
 const travel=Math.sqrt(2*(4.43-height(0,0))/9.81);
 // The denser centre narrows as it accelerates. A granular surface runs
 // through it, with separate clumps at the edges and spray on impact.
 const grains=grain(1,1.5);
 const stream=mesh(new T.CylinderGeometry(.223,.17,1,28,30,true),
   new T.MeshStandardMaterial({map:grains,bumpMap:grains,bumpScale:.016,color:ochre,roughness:.8}));
 stream.name='Discharge stream';
 const edge=stream.geometry.attributes.position;
 for(let i=0;i<edge.count;i++){
   const y=edge.getY(i),angle=Math.atan2(edge.getX(i),edge.getZ(i));
   const k=1+.044*Math.sin(3*angle+y*9)+.067*Math.sin(angle*8+y*34);
   edge.setXYZ(i,edge.getX(i)*k,3.38+1.94*y,edge.getZ(i)*k+.028-.054*y)
 }
 stream.geometry.computeVertexNormals();
 const belted=185,falling=720,splash=100,count=belted+falling+splash;
 const chunks=new T.InstancedMesh(stone,matte,count);
 chunks.name='Moving wet spoil';chunks.instanceMatrix.setUsage(T.DynamicDrawUsage);
 chunks.frustumCulled=false;scene.add(chunks);
 const particles=Array.from({length:count},(_,i)=>{
   const a=random()*pi*2,r=.263*Math.sqrt(random());
   const x=Math.cos(a)*r,z=Math.sin(a)*r;
   chunks.setColorAt(i,colour.setHex(ochre).multiplyScalar(.48+random()*.48));
   return {x,z,a,phase:random(),size:.024+random()*.056,drift:random()-.5}
 });
 let last=0;
 function update(seconds,flow){
   const moving=!!flow;
   stream.visible=moving;
   chunks.count=moving?count:belted;
   if(moving)last=seconds;
   const t=last;
   lane.offset.y=(t*1.8*12/21.24)%1;
   grains.offset.y=(t*3.2)%1;
   for(let i=0;i<chunks.count;i++){
     const {x,z,a,phase,size,drift}=particles[i];
     if(i<belted){
       const u=x*1.73;
       pose.position.set(u,6.48+.173*(1-(u/.59)**2),-22.04+(phase*21.17+t*1.8)%21.17);
       pose.scale.set(size,.74*size,1.5*size);pose.rotation.set(a,phase,0)
     }else if(i<belted+falling){
       const q=(phase+t/travel)%1;
       const r=size*.64;
       pose.position.set(x*(1.09-.19*q)+drift*.128*q,4.43-4.905*(q*travel)**2,z*(1.05-.15*q)+.066*q);
       pose.scale.set(r,r*(1.12+q*1.46),r);pose.rotation.set(a*.069,phase+t,drift*.13)
     }else{
       const q=(phase+t/.47)%1,run=.53*q;
       pose.position.set(x+run*Math.cos(a),2.57+q*(.75-1.08*q),z+run*Math.sin(a));
       pose.scale.setScalar(size*.43);pose.rotation.set(t,a,drift)
     }
     pose.updateMatrix();chunks.setMatrixAt(i,pose.matrix)
   }
   chunks.instanceMatrix.needsUpdate=true
 }
 update(0,false);
 return {scene,cameras,update}
}
