// Illustrative modular low-loader. All proportions are relative to a unit
// cutterhead radius. Ground is Y = 0. The exposed face points along +Z.
export function transport(T,head){
 const root=new T.Group();root.name='Cutterhead transport';
 const pi=Math.PI,tau=pi*2,V=T.Vector3;
 const enamel=0xdededa,steel=0x56616a,black=0x121820,tyre=0x171b20,bed=0x343e43,
       nickel=0xc2c7c5,glass=0x193642,orange=0xff9226,ruby=0xb1241d,oxide=0x755e4f;
 const matte=new T.MeshStandardMaterial({roughness:.84,metalness:.08});
 const paint=new T.MeshStandardMaterial({roughness:.47,metalness:.24});
 const alloy=new T.MeshStandardMaterial({roughness:.34,metalness:.48});
 const glassMat=new T.MeshStandardMaterial({roughness:.16,metalness:.26});
 const cube=new T.BoxGeometry(),round=new T.CylinderGeometry(1,1,1,28),
       tube=new T.CylinderGeometry(1,1,1,8),hex=new T.CylinderGeometry(1,1,1,6);
 // Per-instance colour permits full wheel hardware and individual chain links
 // without a separate draw call for each piece.
 const matrix=new T.Object3D(),vertical=new V(0,1,0),batches=new Map();
 function add(geo,material,color,x,y,z,w,h,d,angle=0,ry=0,rz=0){
   matrix.position.set(x,y,z);matrix.scale.set(w,h,d);
   if(typeof angle==='number')matrix.rotation.set(angle,ry,rz);
   else matrix.quaternion.copy(angle);
   matrix.updateMatrix();
   const key=geo.id+'/'+material.id;
   if(!batches.has(key))batches.set(key,{geo,material,items:[]});
   batches.get(key).items.push([matrix.matrix.clone(),color])
 }
 function box(c,x,y,z,w,h,d,m=paint,rx=0,ry=0,rz=0){
   add(cube,m,c,x,y,z,w,h,d,rx,ry,rz)
 }
 function rod(c,a,b,r,m=alloy,g=tube){
   const u=new V(...a),v=new V(...b).sub(u),length=v.length(),mid=u.addScaledVector(v,.5);
   add(g,m,c,mid.x,mid.y,mid.z,r,length,r,new T.Quaternion().setFromUnitVectors(vertical,v.normalize()))
 }
 function zDrum(c,x,y,z,r,d,m=alloy){
   add(round,m,c,x,y,z,r,d,r,pi/2)
 }
 function xDrum(c,x,y,z,r,d,m=alloy,g=round){
   add(g,m,c,x,y,z,r,d,r,0,0,pi/2)
 }
 const lathe=(profile,n=36)=>new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),n);
 const rubber=lathe([[.53,-.30],[.81,-.30],[.95,-.255],[1,-.2],[1,-.155],[.965,-.146],
  [.965,-.125],[1,-.115],[1,-.02],[.965,-.012],[.965,.012],[1,.02],[1,.115],
  [.965,.125],[.965,.146],[1,.155],[1,.2],[.95,.255],[.81,.30],[.53,.30],[.53,-.30]],32);
 const rim=lathe([[.39,-.15],[.57,-.15],[.57,.23],[.61,.26],[.61,.29],[.54,.3],
  [.52,.28],[.49,.23],[.42,.13],[.39,.13],[.39,-.15]],28);
 function axle(z,x,r,dual=true){
   xDrum(black,0,r,z,r*.26,2*x,matte);
   xDrum(steel,0,r,z,r*.56,.27);
   for(const s of [-1,1]){
     const X=x*s;
     for(const u of dual?[X,X-s*r*.64]:[X]){
       add(rubber,matte,tyre,u,r,z,r,r,r,0,0,pi/2);
       add(rim,alloy,nickel,u,r,z,r,r,r,0,0,-s*pi/2);
       xDrum(steel,u,r,z,r*.475,r*.34)
     }
     xDrum(black,X+s*.178*r,r,z,r*.42,r*.038,matte);
     xDrum(nickel,X+s*.2*r,r,z,r*.34,r*.054);
     xDrum(steel,X+s*.266*r,r,z,r*.20,r*.106,alloy,hex);
     xDrum(nickel,X+s*.32*r,r,z,r*.118,r*.015);
     for(let i=0;i<8;i++){
       const angle=tau*i/8;
       xDrum(black,X+s*.24*r,r+r*.27*Math.sin(angle),z+r*.27*Math.cos(angle),.043*r,.03*r,matte,hex)
     }
   }
 }
 // Repeated pendulum axles, steering links and alternating reflective tape.
 for(let i=0;i<10;i++){
   const z=-2.28+i*.85;
   axle(z,.586,.203);
   box(bed,0,.386,z,.72,.097,.26);
   for(const s of [-1,1]){
     box(black,s*.28,.301,z,.172,.23,.16);
     rod(steel,[s*.24,.22,z+.05],[s*.34,.43,z+.33],.036);
     rod(nickel,[s*.212,.235,z-.05],[s*.31,.432,z-.30],.027);
     box(steel,s*.624,.406,z-.18,.05,.094,.116);
     xDrum(nickel,s*.65,.404,z-.18,.023,.018,alloy,hex)
   }
 }
 const beamStart=-2.77,tail=5.9,length=tail-beamStart,mid=(tail+beamStart)*.5;
 box(black,0,.424,mid,.5,.136,length);
 for(let i=0;i<30;i++){
   const z=beamStart+(i+.5)*length/30;
   box(steel,0,.469,z,1.335,.087,.059);
   for(const s of [-1,1]){
     box(i%3===0?0x958777:0xa09586,s*.445,.528,z,.39,.043,length/30-.007,matte);
     box(i%2?ruby:enamel,s*.687,.503,z,.012,.037,.26);
     if(i%3===0)box(orange,s*.696,.503,z,.012,.025,.067)
   }
 }
 for(const s of [-1,1]){
   for(const x of [.23,.645]){
     box(bed,s*x,.486,mid,.074,.105,length);
     box(steel,s*x,.541,mid,.076,.022,length)
   }
   box(black,s*.53,.254,5.643,.311,.285,.025);
   box(bed,s*.572,.481,tail-.065,.21,.112,.12);
   for(let i=0;i<3;i++)zDrum(i===2?orange:ruby,s*(.435+.079*i),.48,tail,.032,.016,paint)
 }
 box(bed,0,.478,tail-.04,1.351,.118,.08);
 box(steel,0,.315,tail-.13,1.234,.065,.104);
 for(const s of [-1,1])box(steel,s*.32,.383,tail-.13,.05,.17,.063);
 box(nickel,0,.486,tail+.002,.267,.079,.007);

 // Upright load on two saddles. The short shell has an open bore behind
 // the face, with a recessed back plate, flange rings and lifting eyes.
 const Y=1.57,Z=1.19;
 head.position.set(0,Y,Z);root.add(head);
 const body=lathe([[.882,-.95],[.919,-.95],[.970,-.908],[.980,-.18],
   [.989,-.165],[.988,-.127],[.925,-.127],[.918,-.186],[.875,-.90],[.882,-.95]],96);
 add(body,paint,oxide,0,Y,Z,1,1,1,pi/2);
 zDrum(0x2a2623,0,Y,Z-.879,.891,.088,matte);
 zDrum(steel,0,Y,Z-.94,.559,.071);
 zDrum(black,0,Y,Z-.977,.435,.038,matte);
 zDrum(steel,0,Y,Z-.999,.19,.07);
 const band=new T.TorusGeometry(.976,.009,7,96);
 for(const z of [-.81,-.445,-.211])add(band,alloy,steel,0,Y,Z+z,1,1,1);
 for(let i=0;i<36;i++){
   const a=tau*i/36,c=Math.cos(a),s=Math.sin(a);
   zDrum(nickel,.509*c,Y+.509*s,Z-.978,.016,.017);
   zDrum(steel,.904*c,Y+.904*s,Z-.953,.019,.027);
   if(i%3===0)box(0x604d40,.976*c,Y+.976*s,Z-.615,.012,.025,.306,paint,0,0,a)
 }
 const eye=new T.TorusGeometry(.052,.017,6,18);
 const link=new T.TorusGeometry(.012,.0039,5,12);
 function chain(a,b){
   const start=new V(...a),delta=new V(...b).sub(start);
   const n=Math.ceil(delta.length()/.028),unit=delta.clone().normalize();
   const q=new T.Quaternion().setFromUnitVectors(vertical,unit);
   for(let i=0;i<n;i++){
     const p=start.clone().addScaledVector(delta,(i+.5)/n);
     const turn=new T.Quaternion().setFromAxisAngle(unit,(i%2)*pi/2+.36).multiply(q);
     add(link,alloy,i%2?0x7b8589:0x4c5157,p.x,p.y,p.z,1,1.73,1,turn)
   }
 }
 for(const s of [-1,1]){
   for(const z of [Z-.21,Z-.85]){
     box(steel,0,.569,z,1.302,.045,.227);
     box(steel,s*.436,.632,z,.37,.113,.208);
     box(nickel,s*.445,.69,z,.398,.065,.225,alloy,0,0,s*.485);
     box(black,s*.427,.72,z,.398,.018,.212,matte,0,0,s*.485)
   }
   for(const z of [Z-.29,Z-.74]){
     const x=.756*s;
     add(eye,alloy,steel,x,Y+.651,z,1,1,1,0,pi/2,0);
     box(steel,x,Y+.613,z,.129,.093,.041,alloy,0,0,-s*.86)
   }
   for(const out of [-1,1]){
     const high=[s*.85,Y-.545,Z-.522+out*.35];
     const low=[s*.656,.583,Z-.522+out*1.65];
     add(eye,alloy,steel,...high,1,1,1,0,pi/2,0);
     add(eye,alloy,steel,...low,.75,.75,.75,0,pi/2,0);
     chain(high,low)
   }
 }

 // Raised drawbar over the tractor's twin drive axles.
 for(const s of [-1,1]){
   box(bed,s*.237,.345,-4.185,.113,.169,3.21);
   rod(steel,[s*.227,.44,-2.49],[s*.227,.708,-2.96],.095);
   box(bed,s*.227,.663,-3.197,.16,.188,.754);
   box(steel,s*.227,.77,-3.203,.183,.042,.74)
 }
 box(steel,0,.578,-3.516,.7,.098,.48);
 box(black,0,.51,-3.516,.61,.129,.34);
 for(const z of [-3.166,-3.793])axle(z,.468,.239);
 axle(-5.407,.467,.248,false);
 // Long-nose prime mover, separate sleeper and a split windscreen.
 box(enamel,0,.677,-4.519,1.056,.427,.972);
 box(enamel,0,1.038,-4.297,1.085,.855,.539);
 box(steel,0,1.214,-4.02,.738,.41,.027);
 box(black,0,1.216,-3.996,.638,.321,.027);
 box(enamel,0,.973,-4.774,1.036,.357,.487);
 box(glass,0,1.265,-4.775,1.023,.354,.439,glassMat);
 box(enamel,0,1.46,-4.786,1.11,.082,.561);
 box(steel,0,1.416,-5.058,1.08,.029,.133,alloy,-.105);
 box(steel,0,1.26,-5.002,.02,.353,.023);
 box(enamel,0,.653,-5.43,.719,.698,.828);
 box(enamel,0,.983,-5.426,.786,.048,.819);
 box(nickel,0,.663,-5.842,.723,.683,.039);
 box(black,0,.667,-5.869,.632,.605,.024);
 for(let i=-6;i<=6;i++)box(nickel,i*.0475,.668,-5.887,.018,.581,.015);
 box(steel,0,.263,-5.842,1.157,.182,.116);
 for(const s of [-1,1]){
   const x=s*.518;
   for(const z of [-4.566,-4.981])box(enamel,x,1.254,z,.039,.373,.045);
   box(steel,x,.936,-4.698,.051,.029,.099);
   box(steel,s*.474,.57,-5.447,.269,.123,.786);
   box(enamel,s*.483,.643,-5.447,.245,.075,.79);
   box(nickel,s*.49,.471,-5.798,.233,.146,.109);
   for(const a of [-1,1])zDrum(0xffefd9,s*.49+a*.054,.47,-5.86,.047,.031,paint);
   box(black,s*.523,.323,-3.996,.292,.39,.031);
   zDrum(nickel,s*.505,.363,-4.411,.138,.684);
   for(const z of [-4.645,-4.186])zDrum(black,s*.505,.363,z,.14,.034);
   for(let j=0;j<2;j++)box(steel,s*.596,.286+j*.135,-4.879,.164,.036,.326);
   for(const y of [1.108,1.295])rod(nickel,[x,y,-4.942],[s*.677,y,-4.95],.012);
   box(black,s*.676,1.205,-4.953,.061,.284,.106);
   box(nickel,s*.676,1.205,-4.896,.048,.264,.015);
   rod(steel,[s*.626,.549,-4.22],[s*.626,1.782,-4.22],.039,alloy,round);
   rod(nickel,[s*.626,.596,-4.22],[s*.626,1.28,-4.22],.065,alloy,round);
   for(const y of [.668,1.214])box(black,s*.57,y,-4.22,.147,.027,.15);
   rod(black,[s*.626,1.778,-4.22],[s*.626,1.786,-4.22],.031,matte);
   add(round,paint,orange,s*.44,1.548,-4.759,.047,.096,.047)
 }
 for(let i=-2;i<=2;i++)box(orange,i*.138,1.51,-4.999,.066,.037,.068);
 for(const {geo,material,items} of batches.values()){
   const group=new T.InstancedMesh(geo,material,items.length);
   items.forEach(([pose,color],i)=>{group.setMatrixAt(i,pose);group.setColorAt(i,new T.Color(color))});
   group.castShadow=group.receiveShadow=true;root.add(group)
 }
 return root
}
