// Shared geometry for the North yard and TBM command centre, in metres.
export const siloLayout=Object.freeze({
 length:16, diameter:6, workingHeight:8, centres:Object.freeze([-20,-27]),
 inputZ:-36, inputY:19.8, beltY:6.47
});

// Both groups start at road level beneath the chute. The belt runs from
// z = -length towards +Z. Move the tipper (cab towards +X) independently.
// Fill is visual progress through a load, independent of payload or tonnage.
export function createLoadout(T,{length=siloLayout.length,lightweight=false}={}){
 if(!Number.isFinite(length)||length<6)throw new RangeError('Loadout feed must span at least 6 m');
 const bridge=new T.Group(),truck=new T.Group();
 bridge.name='Screened sand loadout';
 truck.name='Mallon tipper';
 const deck=transferParts(T,bridge,{lightweight});
 const vehicle=transferParts(T,truck,{lightweight});
 buildBridge(T,deck,length);
 buildTipper(T,vehicle);
 const update=sandFlow(T,deck,vehicle,bridge,length,lightweight);
 return {bridge,truck,update}
}

// Batch static parts per moving group. The fixed camera backdrop uses the same palette.
export function transferParts(T,group,{lightweight=false}={}){
 const pi=Math.PI,up=new T.Vector3(0,1,0);
 // A fixed seed keeps the aggregate, ground and vegetation stable on reload.
 let seed=64137;
 function random(){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   return seed/4294967296
 }
 const dark=0x17262f,steel=0x345262,blue=0x116683,teal=0x138b91,
   glass=0x274756,rubber=0x171d22,grey=0x626e73,alloy=0xb6c5c6,white=0xf4f5ea,
   amber=0xffa71d,red=0xc53423,ivory=0xffedc9,ochre=0xedd09c;
 const paint=new T.MeshStandardMaterial({roughness:.6,metalness:.12}),
   bright=new T.MeshStandardMaterial({roughness:.33,metalness:.36}),
   matte=new T.MeshStandardMaterial({roughness:.94}),
   light=new T.MeshBasicMaterial();
 const cube=new T.BoxGeometry(),tube=new T.CylinderGeometry(1,1,1,12),
   drum=new T.CylinderGeometry(1,1,1,lightweight?12:36),stone=new T.DodecahedronGeometry(1,0);
 const batches=new Map(),pose=new T.Object3D(),colour=new T.Color();
 function mesh(geometry,material,x=0,y=0,z=0){
   const obj=new T.Mesh(geometry,material);obj.position.set(x,y,z);group.add(obj);return obj
 }
 function part(geo,mat,c,x,y,z,w,h,d,rotation){
   pose.position.set(x,y,z);pose.scale.set(w,h,d);
   if(rotation?.isQuaternion)pose.quaternion.copy(rotation);
   else pose.rotation.set(...(rotation||[0,0,0]));
   pose.updateMatrix();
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
   if(lightweight||typeof document==='undefined')return;
   const sheet=document.createElement('canvas');sheet.width=768;sheet.height=160;
   const ctx=sheet.getContext('2d');if(!ctx?.setTransform)return;
   ctx.fillStyle='#132f39';ctx.fillRect(0,0,768,160);
   ctx.fillStyle='#ffb324';ctx.fillRect(0,0,24,160);
   ctx.fillStyle='#fffce9';ctx.textAlign='center';ctx.font='bold 102px Arial';
   ctx.fillText(text,391,116,692);
   const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
   mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}),x,y,z).rotation.y=turn
 }

 // Tiled grain with broad damp patches and a finer granular normal pattern.
 function grain(repeatX,repeatY){
   const n=lightweight?64:256,bytes=new Uint8Array(n*n*4);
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
 function finish(){
   for(const {geo,mat,items} of batches.values()){
     const batch=new T.InstancedMesh(geo,mat,items.length);
     items.forEach(([matrix,c],i)=>{batch.setMatrixAt(i,matrix);batch.setColorAt(i,colour.setHex(c))});
     batch.computeBoundingSphere();group.add(batch)
   }
   batches.clear()
 }
 return {box,post,rod,axle,label,part,mesh,grain,random,finish,paint,bright,matte,light,stone,
   dark,steel,blue,teal,glass,rubber,grey,alloy,white,amber,red,ivory,ochre}
}

// Input and output levels match the yard elevator and truck loading belt.
// Only the straight walls count towards the proposed working volume.
export function createSilos(T){
 const silos=new T.Group();
 silos.name='Screened sand buffers';
 const {length,diameter,workingHeight,centres,inputZ,inputY,beltY}=siloLayout;
 const {box,post,part,rod,label,finish,paint,bright,steel,blue,teal,grey,alloy,white,
   rubber,amber}=transferParts(T,silos);
 const radius=diameter/2+.04,base=10,top=base+workingHeight;
 const cone=new T.CylinderGeometry(radius,.43,base-7.15,36);
 const roof=new T.CylinderGeometry(.85,radius+.08,.59,36);
 const ring=new T.TorusGeometry(.42,.026,6,18);
 for(const [index,z] of centres.entries()){
   // Outboard bracing leaves a clear passage for the common bottom belt.
   for(const side of [-1,1]){
     const x=side*2.44;
     for(const end of [-1,1]){
       const foot=z+end*1.69;
       box(0xbdb9aa,x,.24,foot,1.1,.48,1.1);
       box(steel,x,.53,foot,.88,.11,.88);
       box(blue,x,5.32,foot,.32,9.54,.32);
       box(amber,x,1.42,foot,.35,1.66,.35);
       for(let i=0;i<4;i++)box(steel,x,.82+i*.4,foot,.36,.17,.36);
       rod(steel,[x,.66,foot],[x,5.17,z-end*1.69],.085);
       rod(steel,[x,5.17,foot],[x,9.93,z-end*1.69],.085);
       rod(steel,[x,3.9,foot],[side*1.14,5.75,foot],.105)
     }
     box(steel,x,5.17,z,.35,.22,3.7);
     box(blue,0,9.82,z+side*1.69,5.24,.35,.32);
     box(blue,0,5.7,z+side*1.69,5.24,.22,.32)
   }
   part(cone,paint,teal,0,(base+7.15)/2,z,1,1,1);
   post(steel,0,7.2,z,.53,.16);
   box(amber,0,6.91,z,1.11,.45,1.13);
   box(blue,.91,7.04,z,.78,.24,.42);
   post(white,0,(base+top)/2,z,radius,workingHeight);
   for(let i=0;i<=8;i++)post(i===0?steel:alloy,0,base+i*workingHeight/8,z,radius+.042,i===0?.26:.058,bright);
   post(teal,0,top-1.02,z,radius+.06,.81);
   post(blue,0,base+.64,z,radius+.05,.25);
   part(roof,bright,alloy,0,top+.295,z,1,1,1);
   box(blue,0,(top+.59+inputY)/2,z,1.08,inputY-top-.59,1.06);
   // Guarded gallery between the roof inlets. A level strip and signs face
   // the drive-through bay and the side view in the command centre.
   for(const angle of [0,Math.PI/2,-Math.PI/2]){
     const x=Math.sin(angle)*(radius+.1),dz=Math.cos(angle)*(radius+.1);
     box(steel,x,14.32,z+dz,2.53,.81,.12,[0,angle,0]);
     label('BIN  0'+(index+1),x*1.022,14.32,z+dz*1.022,2.46,.75,angle)
   }
   const x=2.16,dz=2.16;
   box(steel,x,14,z+dz,.29,7.68,.09,[0,Math.PI/4,0]);
   for(let j=0;j<31;j++)box(j%4?white:amber,x+.04,10.25+j*.25,z+dz+.04,
     j%4?.115:.25,.051,.015,[0,Math.PI/4,0])
 }
 // Covered overhead distributor and under-bin collector. Both run towards
 // +Z, with the collector handing onto the exposed bridge without a step.
 function conveyor(start,end,y){
   const span=end-start,z=(start+end)/2;
   box(rubber,0,y-.046,z,1.18,.092,span);
   box(rubber,0,y-.61,z,1.18,.064,span);
   box(alloy,0,y+.235,z,1.32,.39,span);
   for(const side of [-1,1]){
     box(blue,.66*side,y-.19,z,.14,.60,span);
     box(steel,.66*side,y-.59,z,.16,.15,span);
     for(let at=start+.4;at<end;at+=1.1)box(steel,.69*side,y-.065,at,.1,1,.055)
   }
 }
 const first=centres[0]+1.17,last=centres.at(-1)-1.2;
 conveyor(last,-length,beltY);
 conveyor(inputZ,first,inputY);
 for(const side of [-1,1]){
   const x=1.42*side,span=first-inputZ,mid=(first+inputZ)/2;
   box(grey,1.04*side,inputY-.52,mid,.76,.12,span);
   box(steel,x,inputY-.73,mid,.14,.38,span);
   for(const h of [.08,.6])box(amber,x,inputY+h,mid,.055,.055,span);
   for(let at=inputZ;at<=first;at+=1.2)box(amber,x,inputY+.08,at,.052,1.08,.052);
   for(const z of centres)for(const end of [-1,1]){
     box(steel,x,top+.56,z+end*1.48,.18,1.12,.18);
     rod(steel,[x,top+.27,z+end*1.48],[x,inputY-.69,z+end*2.43],.067)
   }
 }
 // Ladder and hoops on the maintenance side of the rear bin.
 const ladderZ=centres.at(-1),ladderX=-3.45;
 for(const end of [-1,1])post(steel,ladderX,10.2,ladderZ+end*.31,.052,20.4);
 for(let y=.42;y<inputY-.36;y+=.34)rod(alloy,[ladderX,y,ladderZ-.31],[ladderX,y,ladderZ+.31],.033);
 for(let y=2.4;y<inputY-.36;y+=.96)part(ring,paint,amber,ladderX-.26,y,ladderZ,1,1,1,[Math.PI/2,0,0]);
 for(const end of [-1,1]){
   box(steel,-2.46,inputY-.64,ladderZ+.52*end,2.12,.19,.15);
   box(amber,-2.46,inputY+.60,ladderZ+.52*end,2.12,.055,.055);
   box(grey,-3.25,9.06,ladderZ+.31*end,.53,.12,.09);
   rod(steel,[-2.44,8,ladderZ+end*1.69],[ladderX,9.06,ladderZ+end*.31],.065)
 }
 box(grey,-2.46,inputY-.52,ladderZ,2.12,.12,1.04);
 finish();
 return silos
}

function buildBridge(T,deck,length){
 const {box,post,rod,axle,label,part,finish,paint,bright,dark,steel,blue,rubber,grey,alloy,amber}=deck;
 const pi=Math.PI,run=length-.9,centre=-length+run/2;
 // Keep the 4 m overhang and the chute fixed. Add bays towards the feed end.
 const spans=Math.max(0,Math.round((length-8)/7)),step=(length-8)/(spans||1);
 const braces=Math.ceil((length+1.02)/1.1),pitch=(length+1.02)/braces;
 for(const s of [-1,1]){
   const x=s*1.16;
   for(let i=0;i<=spans;i++){
     const z=-4-step*i;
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
   for(let i=0;i<spans;i++){
     const z=-4-step*i;
     rod(steel,[x,.66,z],[x,5.46,z-step],.053);
     rod(steel,[x,5.46,z],[x,.66,z-step],.053)
   }
   // Tie rods suspend the outboard end from the last tower.
   box(blue,x,6.85,-4,.25,3,.26);
   rod(alloy,[x,8.2,-4],[x,5.65,1.02],.051,bright);
   rod(alloy,[x,8.2,-4],[x,5.65,-Math.min(8.25,length)],.051,bright);
   const mid=(1.02-length)/2;
   for(const y of [5.47,6.57])box(blue,x,y,mid,.14,.18,length+1.02);
   for(let i=0;i<braces;i++){
     const z=-length+i*pitch;
     box(steel,x,6.01,z,.095,1.04,.095);
     rod(steel,[x,i%2?5.5:6.5,z],[x,i%2?6.5:5.5,z+pitch],.048);
     box(amber,x,6.98,z,.042,.97,.046)
   }
   for(const y of [6.86,7.39])box(amber,x,y,mid,.054,.055,length+1.02);
   box(amber,x,6.61,mid,.09,.18,length+1.02);
   box(grey,s*.91,6.11,centre,.47,.078,run);
   box(steel,s*.62,6.4,centre,.085,.46,run);
   box(amber,s*.62,6.64,centre,.092,.063,run);
   for(let z=-length+.12;z<-.9;z+=.54)rod(alloy,[s*.43,6.04,z],[s*.62,6.34,z],.048);
   box(steel,x,6.1,1.02,.154,1.32,.19)
 }
 for(let i=0;i<braces-1;i++)box(steel,0,5.51,-length+.12+i*pitch,2.42,.15,.14);
 box(dark,0,6.13,-length,2.79,2.35,.56);
 box(rubber,0,siloLayout.beltY-.046,centre,1.18,.092,run);
 box(rubber,0,5.86,centre,1.18,.065,run);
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
   const w=y>5?1.91:.91,c=y>5?steel:amber;
   for(const s of [-1,1]){
     box(c,(w-.12)*s/2,y,0,.12,.078,w);
     box(c,0,y,(w-.12)*s/2,w-.24,.078,.12)
   }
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
 finish()
}

function buildTipper(T,vehicle){
 const {box,post,rod,axle,part,mesh,finish,paint,bright,matte,light,dark,steel,blue,teal,glass,
   rubber,grey,alloy,white,amber,red,ivory}=vehicle;
 const pi=Math.PI;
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
 finish();

 // Soft wheel shadows stay with the vehicle when it leaves the bay.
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
}

function sandFlow(T,deck,vehicle,bridge,length,lightweight){
 const {grain,random,mesh,stone,matte,ochre}=deck;
 const pi=Math.PI,pose=new T.Object3D(),colour=new T.Color();
 const bed=1.465,outlet=4.43,run=length-.9,repeats=run*.57;
 // The pile flattens against the tray sides and stays below the top rail.
 function height(x,z){
   return 2.596-.223*Math.hypot(x,z*1.51)+.044*Math.sin(x*4+z)*Math.sin(z*5-x)
 }
 const sand=grain(3.1,1.31),mud=new T.MeshStandardMaterial({
   color:ochre,map:sand,bumpMap:sand,bumpScale:.012,roughness:.72
 });
 const mound=new T.PlaneGeometry(5.69,2.226,lightweight?24:86,lightweight?10:38);mound.rotateX(-pi/2);mound.translate(-.45,0,0);
 const positions=mound.attributes.position;
 for(let i=0;i<positions.count;i++)
   positions.setY(i,height(positions.getX(i),positions.getZ(i))+(random()-.5)*.052);
 mound.computeVertexNormals();
 const pile=vehicle.mesh(mound,mud);
 pile.name='Screened sand in tray';
 const lane=grain(1,repeats),feed=new T.MeshStandardMaterial({
   color:ochre,map:lane,bumpMap:lane,bumpScale:.012,roughness:.72
 });
 const load=new T.PlaneGeometry(1.16,run,11,lightweight?16:82);load.rotateX(-pi/2);
 for(let i=0;i<load.attributes.position.count;i++){
   const x=load.attributes.position.getX(i);
   load.attributes.position.setY(i,.173*(1-(x/.59)**2)+random()*.041)
 }
 load.computeVertexNormals();
 mesh(load,feed,0,siloLayout.beltY,-length+run/2).name='Silo feed';
 // The denser centre narrows as it accelerates. A granular surface runs
 // through it, with separate clumps at the edges and spray on impact.
 const grains=grain(1,1.5);
 const stream=mesh(new T.CylinderGeometry(.223,.17,1,lightweight?12:28,lightweight?10:30,true),
   new T.MeshStandardMaterial({map:grains,bumpMap:grains,bumpScale:.016,color:ochre,roughness:.8}));
 stream.name='Discharge stream';
 const edge=stream.geometry.attributes.position;
 for(let i=0;i<edge.count;i++){
   const y=edge.getY(i),angle=Math.atan2(edge.getX(i),edge.getZ(i));
   const k=1+.044*Math.sin(3*angle+y*9)+.067*Math.sin(angle*8+y*34);
   edge.setXYZ(i,edge.getX(i)*k,y+.5,edge.getZ(i)*k+.028-.054*y)
 }
 stream.geometry.computeVertexNormals();
 const belted=Math.ceil(run*(lightweight?1.5:8.75)),falling=lightweight?75:720,splash=lightweight?15:100;
 const count=belted+falling+splash;
 const chunks=new T.InstancedMesh(stone,matte,count);
 chunks.name='Moving wet spoil';chunks.instanceMatrix.setUsage(T.DynamicDrawUsage);
 chunks.frustumCulled=false;bridge.add(chunks);
 const particles=Array.from({length:count},(_,i)=>{
   const a=random()*pi*2,r=.263*Math.sqrt(random());
   const x=Math.cos(a)*r,z=Math.sin(a)*r;
   chunks.setColorAt(i,colour.setHex(ochre).multiplyScalar(.48+random()*.48));
   return {x,z,a,phase:random(),size:.024+random()*.056,drift:random()-.5}
 });
 let last=0;
 function update(seconds,flow,fill=1){
   const level=T.MathUtils.clamp(fill,0,1);
   pile.visible=level>0;
   pile.scale.y=level;
   pile.position.y=bed*(1-level);
   const impact=bed+(height(0,0)-bed)*level;
   const travel=Math.sqrt(2*(outlet-bed)/9.81);
   stream.position.y=impact-.12;
   stream.scale.y=outlet-stream.position.y;
   const moving=!!flow;
   stream.visible=moving;
   chunks.count=moving?count:belted;
   if(moving)last=seconds;
   const t=last;
   lane.offset.y=(t*1.8*repeats/run)%1;
   grains.offset.y=(t*3.2)%1;
   for(let i=0;i<chunks.count;i++){
     const {x,z,a,phase,size,drift}=particles[i];
     if(i<belted){
       const u=x*1.73;
       pose.position.set(u,siloLayout.beltY+.01+.173*(1-(u/.59)**2),-length+(phase*run+t*1.8)%run);
       pose.scale.set(size,.74*size,1.5*size);pose.rotation.set(a,phase,0)
     }else if(i<belted+falling){
       // A rising tray should intercept the fall earlier without changing
       // the speed or release time of clumps already in flight.
       const q=(phase+t/travel)%1,y=outlet-4.905*(q*travel)**2;
       const r=y<impact-.08?0:size*.64;
       pose.position.set(x*(1.09-.19*q)+drift*.128*q,y,z*(1.05-.15*q)+.066*q);
       pose.scale.set(r,r*(1.12+q*1.46),r);pose.rotation.set(a*.069,phase+t,drift*.13)
     }else{
       const q=(phase+t/.47)%1,run=.53*q;
       pose.position.set(x+run*Math.cos(a),impact-.025+q*(.75-1.08*q),z+run*Math.sin(a));
       pose.scale.setScalar(size*.43);pose.rotation.set(t,a,drift)
     }
     pose.updateMatrix();chunks.setMatrixAt(i,pose.matrix)
   }
   chunks.instanceMatrix.needsUpdate=true
 }
 update(0,false);
 return update
}
