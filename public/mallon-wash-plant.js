 const steel=0x284553,iron=0x627882,silver=0xbad0cf,yellow=0xffb122,teal=0x007c7a,
   rubber=0x18252d,white=0xecebdd,blue=0x1382ac,water=0x59d1d2,slurry=0xb4582a,
   raw=0xbb8251,sand=0xedd09c,fines=0x85583e,dark=0x342d31,slab=0x979f9d;

// Both skids use the same steel sections, guard rails, labels and material paths.
function plantTools(T,group){
 const stock=new T.MeshStandardMaterial({metalness:.19,roughness:.62});
 const cube=new T.BoxGeometry(),tube=new T.CylinderGeometry(1,1,1,12);
 const up=new T.Vector3(0,1,0),parts=new Map();
 function stage(name,parent=group){
   const g=new T.Group();g.name=name;parent.add(g);return g
 }
 // Batch repeated steelwork, retaining a separate node for each machine.
 function piece(g,geo,c,x,y,z,w=1,h=1,d=1){
   if(!parts.has(g))parts.set(g,new Map());
   const shapes=parts.get(g);
   if(!shapes.has(geo))shapes.set(geo,[]);
   const o=new T.Object3D();
   o.position.set(x,y,z);o.scale.set(w,h,d);
   shapes.get(geo).push([o,c]);return o
 }
 const box=(g,c,...dims)=>piece(g,cube,c,...dims);
 function rod(g,c,a,b,r){
   const v=new T.Vector3(...b).sub(new T.Vector3(...a));
   const o=piece(g,tube,c,...a,r,v.length(),r);
   o.position.addScaledVector(v,.5);
   o.quaternion.setFromUnitVectors(up,v.normalize());return o
 }
 function drum(g,c,x,y,z,r,h){
   piece(g,tube,c,x,y,z,r,h,r)
 }
 const elbow=new T.SphereGeometry(1,12,8);
 function pipe(g,c,r,...points){
   for(let i=1;i<points.length;i++){
     const a=points[i-1],b=points[i],v=new T.Vector3(...b).sub(new T.Vector3(...a));
     rod(g,c,a,b,r);
     if(i<points.length-1)piece(g,elbow,c,...b,r,r,r);
     // Couplings at each end of a straight run.
     if(v.length()>5*r)for(const end of [a,b]){
       const p=new T.Vector3(...end).addScaledVector(v.normalize(),(end===a?1:-1)*r*1.7);
       rod(g,silver,p.toArray(),p.addScaledVector(v,.055).toArray(),r*1.32)
     }
   }
 }
 function post(g,x,h,z){
   box(g,steel,x,h/2,z,.15,h,.15);box(g,silver,x,.07,z,.36,.14,.36);
   box(g,yellow,x,.35,z,.16,.12,.16)
 }
 function rail(g,x,y,z,dx,dz,dy=0){
   const n=Math.ceil(Math.hypot(dx,dz)/1.25);
   for(let i=0;i<=n;i++){
     const u=x+i*dx/n,v=z+i*dz/n,w=y+i*dy/n;
     rod(g,yellow,[u,w,v],[u,w+1.05,v],.03)
   }
   for(const h of [.55,1.05])rod(g,yellow,[x,y+h,z],[x+dx,y+dy+h,z+dz],.032)
 }
 function label(g,text,x,y,z,width,back=false){
   if(typeof document==='undefined')return;
   const c=document.createElement('canvas');c.width=512;c.height=96;
   const p=c.getContext('2d');p.fillStyle='#102d39';p.fillRect(0,0,512,96);
   p.fillStyle='#ffba35';p.fillRect(0,0,12,96);
   p.font='bold 60px Arial';p.fillStyle='#fffbea';p.textAlign='center';p.fillText(text,263,70,474);
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
   const o=new T.Mesh(new T.PlaneGeometry(width,width*96/512),new T.MeshBasicMaterial({map}));
   o.position.set(x,y,z);if(back)o.rotation.y=Math.PI;
   g.add(o)
 }
 const streams=[];
 function flow(a,b,c,count,r,spread=0,speed=1.6){
   const v=new T.Vector3(...b).sub(new T.Vector3(...a));
   streams.push({a,v,c,count,r,spread,rate:speed/v.length()})
 }
 function finish(bounds){
   for(const [g,shapes] of parts)for(const [geometry,units] of shapes){
     const set=new T.InstancedMesh(geometry,stock,units.length);
     units.forEach(([o,c],i)=>{
       o.updateMatrix();set.setMatrixAt(i,o.matrix);set.setColorAt(i,new T.Color(c))
     });
     set.castShadow=set.receiveShadow=true;g.add(set)
   }
   parts.clear();
   const grains=new T.InstancedMesh(new T.DodecahedronGeometry(1),stock,streams.reduce((n,s)=>n+s.count,0));
   grains.name='Material and wash water';group.add(grains);
   const matrix=new T.Matrix4();
   let index=0;
   for(const s of streams){
     s.offset=index;
     for(let i=0;i<s.count;i++)grains.setColorAt(index++,new T.Color(s.c).multiplyScalar(.85+.12*Math.cos(i*73)))
   }
   // Explicit bounds include the full route during arbitrary time scrubs.
   grains.boundingSphere=bounds;
   return function moveMaterial(seconds,running){
     grains.visible=running;
     if(!running)return;
     for(const s of streams)for(let i=0;i<s.count;i++){
       const phase=(seconds*s.rate+i/s.count)%1;
       const t=phase<0?phase+1:phase;
       const {a,v,r,spread}=s;
       matrix.makeScale(1.24*r,.73*r,r).setPosition(a[0]+t*v.x,a[1]+t*v.y,a[2]+t*v.z+spread*Math.sin(41*i));
       grains.setMatrixAt(s.offset+i,matrix)
     }
     grains.instanceMatrix.needsUpdate=true
   }
 }
 return {stage,box,piece,drum,pipe,rod,post,rail,label,flow,finish}
}

// Proposed wash skid. Local metres, Y up. The moving material illustrates routes
// only. The yard owns throughput, inventories and the clock. No assay or yield
// can be inferred from the colours, particle counts or sample tray.
export function createWashPlant(T){
 const group=new T.Group(),pi=Math.PI;
 group.name='Sand washing and grading plant';
 const inlet=new T.Vector3(-10,4.8,0),outlet=new T.Vector3(11,3.5,0);
 const {stage,box,piece,drum,pipe,rod,post,rail,label,flow,finish}=plantTools(T,group);
 // A sloping belt with drive drums, folded sides, idlers and braced legs.
 function belt(g,x,y,u,v,z,width,colour){
   const slope=(v-y)/(u-x),angle=Math.atan(slope),length=Math.hypot(v-y,u-x);
   const surface=t=>[x+(u-x)*t,y+(v-y)*t,z];
   const [cx,cy]=surface(.5);
   box(g,rubber,cx,cy-.08,z,length,.16,width).rotation.z=angle;
   for(const s of [-1,1]){
     const edge=z+s*width/2;
     box(g,steel,cx,cy-.12,edge,length,.35,.085).rotation.z=angle;
     box(g,yellow,cx,cy+.052,edge,length,.05,.095).rotation.z=angle;
     for(const t of [.18,.8]){
       const [a,h]=surface(t);
       post(g,a,h-.17,edge);
       rod(g,iron,[a,.85,edge],[a+(t<.5?1:-1),h-.22,edge],.055)
     }
   }
   const n=Math.ceil(length/.75);
   for(let i=0;i<=n;i++){
     const [a,h]=surface(i/n);
     rod(g,i===n?yellow:iron,[a,h-.19,z-width*.56],[a,h-.19,z+width*.56],i===0||i===n?.16:.09)
   }
   flow([x,y+.045,z],[u,v+.045,z],colour,Math.ceil(length*11),.105,width*.31)
 }
 const base=stage('Wash pad');
 box(base,slab,0,.025,0,22,.05,14);
 for(const z of [-6.8,6.8])box(base,white,0,.055,z,21.7,.01,.09);

 const hopper=stage('Receiving hopper');
 // The incoming belt tips above an open mouth. The narrow throat feeds a
 // rising conveyor below the lip, with the discharge over the wet deck.
 const taper=new T.CylinderGeometry(Math.SQRT2,Math.SQRT2*.39,1,4,1,true);
 taper.rotateY(pi/4);
 piece(hopper,taper,teal,-9.55,3.44,0,1.26,1.04,1.46);
 for(const s of [-1,1]){
   box(hopper,teal,-9.55,4.19,s*1.43,2.52,.49,.07);
   box(hopper,teal,-9.55+s*1.23,4.19,0,.07,.49,2.8);
   box(hopper,yellow,-9.55,4.45,s*1.43,2.58,.075,.09);
   box(hopper,yellow,-9.55+s*1.23,4.45,0,.09,.075,2.8);
   for(const x of [-10.69,-8.41]){
     post(hopper,x,3.96,s*1.33);
     rod(hopper,steel,[x,3.94,s*1.33],[-9.55+(x+9.55)*.4,2.93,s*.56],.07)
   }
 }
 box(hopper,raw,-9.55,4,0,2.39,.12,2.78);
 box(hopper,steel,-9.55,2.88,0,1.05,.16,1.16);
 label(hopper,'FEED',-9.55,4.18,1.476,1.87);
 belt(hopper,-9.61,2.48,-6.48,4.12,0,1.07,raw);
 flow([-6.45,4.15,0],[-6.22,3.72,0],raw,10,.087,.31);

 const wet=stage('Wet screen');
 const screen=stage('Vibrating spray deck',wet);
 const deckY=x=>3.75-.18*(x+6.5);
 for(const s of [-1,1]){
   for(const x of [-6.43,-2.84]){
     post(wet,x,deckY(x)-.32,s*1.03);
     for(let k=0;k<5;k++)drum(wet,k%2?rubber:yellow,x,deckY(x)-.34+.065*k,s*1.03,.13,.065)
   }
   box(screen,teal,-4.63,3.43,s*1.02,4.22,.64,.12).rotation.z=-.178;
   for(let x=-6.35;x<-2.5;x+=.49)box(screen,silver,x,deckY(x),s*1.092,.058,.51,.046);
   rod(screen,iron,[-4.45,3.39,s],[-4.45,3.39,s*1.25],.34);
   rod(screen,yellow,[-4.45,3.39,s*1.25],[-4.45,3.39,s*1.34],.22)
 }
 box(screen,rubber,-4.63,3.34,0,4.21,.12,2).rotation.z=-.178;
 for(let x=-6.63;x<-2.5;x+=.105)box(screen,silver,x,deckY(x),0,.045,.042,1.99);
 flow([-6.48,3.82,0],[-2.62,3.12,0],raw,58,.085,.84,1.1);
 label(screen,'WET SCREEN',-5.66,3.63,1.13,1.67);
 // Oversize travels across the front of the sump into its own skip.
 const reject=stage('Oversize skip');
 box(reject,iron,-2.16,2.89,0,1,.16,2.06);
 box(reject,steel,-1.65,3.09,0,.1,.49,2.08);
 box(reject,iron,-2.16,2.22,2.04,1,.12,2.64).rotation.x=.49;
 for(const s of [-1,1])box(reject,yellow,-2.16+s*.5,2.31,2.04,.065,.27,2.64).rotation.x=.49;
 for(const x of [-2.65,-1.67])post(reject,x,1.99,2.37);
 flow([-2.16,3.02,.76],[-2.16,1.69,3.22],0x9b816f,10,.125,0,1.2);
 flow([-2.16,1.69,3.22],[-2.16,.71,3.57],0x9b816f,4,.13);
 function skip(g,x,z,c,text){
   box(g,c,x,.37,z,2.12,.64,2.17);
   for(const s of [-1,1]){
     box(g,steel,x,.61,z+s*1.11,2.25,1.12,.09);
     box(g,steel,x+s*1.08,.61,z,.09,1.12,2.13);
     box(g,yellow,x,1.17,z+s*1.11,2.3,.07,.11)
   }
   label(g,text,x,.78,z+1.16,1.96)
 }
 skip(reject,-2.16,3.92,0x9b816f,'OVERSIZE');

 const cyclones=stage('Hydrocyclones');
 // The water and sand passing through the first deck fall into a pump sump.
 box(wet,teal,-4.65,1.69,0,3.9,1.6,1.93);
 box(wet,steel,-4.65,2.49,0,4.03,.1,2.05);
 box(wet,raw,-4.65,2.55,0,3.86,.05,1.88);
 for(const x of [-6.15,-3.15])for(const z of [-.75,.75])post(wet,x,1,z);
 function pump(g,x,z,c){
   box(g,steel,x,.15,z,1.38,.21,.9);
   drum(g,c,x,.55,z,.39,.66);
   drum(g,silver,x,.91,z,.415,.09);
   drum(g,c,x,1.03,z,.24,.2);
   for(let i=0;i<6;i++)rod(g,iron,[x+.33,.3+i*.085,z],[x+.62,.3+i*.085,z],.044)
 }
 pump(wet,-1.97,-.8,slurry);
 pipe(wet,slurry,.155,[-3.4,1.11,-.8],[-2.05,.65,-.8],[-1.04,.65,-.8],[-1.04,6.37,-.8],[-1.04,6.37,.67]);
 // Top overflow to clarification, underflow onto the dewatering screen.
 const cone=new T.CylinderGeometry(.49,.115,1.93,24);
 for(const z of [-.62,.62]){
   pipe(cyclones,slurry,.125,[-1.04,6.37,z],[.61,6.37,z]);
   drum(cyclones,teal,.63,6.21,z,.5,1.15);
   piece(cyclones,cone,white,.63,4.68,z);
   for(const [y,r] of [[6.78,.53],[6.53,.51],[5.65,.53],[4.65,.34],[3.78,.16]])drum(cyclones,yellow,.63,y,z,r,.093);
   drum(cyclones,rubber,.63,3.6,z,.13,.28);
   pipe(cyclones,blue,.106,[.63,6.76,z],[.63,7.23,z],[1.52,7.23,z]);
   flow([.63,3.46,z],[.63,2.62,z],sand,10,.079)
 }
 pipe(cyclones,blue,.151,[1.52,7.23,.62],[1.52,7.23,-4.61],[1.52,4.47,-4.61],[-.3,4.47,-4.61],[-.3,3.02,-4.61]);
 // Service gallery around the cyclone pair, with stair treads and a landing.
 for(const s of [-1,1]){
   const z=s*1.61;
   box(cyclones,steel,.64,5.6,z,3.13,.2,.94);
   box(cyclones,iron,.64,5.73,z,3.12,.06,.93);
   rail(cyclones,-.89,5.76,s*2.03,3.06,0);
   for(const x of [-.73,2]){
     post(cyclones,x,5.58,z);
     rod(cyclones,iron,[x,1.07,z],[x===2?-.73:2,4.83,z],.052)
   }
   box(cyclones,steel,.64+s*.85,5.51,0,.23,.22,3.45);
   box(cyclones,steel,.64+s*.51,5.55,0,.2,.17,3.3);
   box(cyclones,iron,.59+s*1.03,5.65,0,.86,.12,2.34)
 }
 label(cyclones,'CYCLONES',.64,6.32,2.068,2.76);
 // Two 16-step flights with an intermediate rest landing behind the screen.
 for(let k=0;k<2;k++){
   const start=k?-4.73:-9.47,height=k*2.88;
   for(let i=0;i<16;i++)box(cyclones,iron,start+(i+.5)*.24,height+(i+1)*.18,-1.85,.25,.075,.9);
   for(const z of [-2.3,-1.4]){
     rod(cyclones,steel,[start,height+.09,z],[start+3.84,height+2.88,z],.083);
     rail(cyclones,start,height,z,3.84,0,2.88);
     if(!k){
       rail(cyclones,-5.63,2.88,z,.9,0);
       post(cyclones,-5.18,2.78,z)
     }
   }
 }
 box(cyclones,steel,-5.18,2.81,-1.85,.94,.14,.99);
 // Dewatering underpan and return drain.
 const dryer=stage('Dewatering deck'),product=stage('Sand conveyor');
 for(const z of [-1.03,1.03]){
   box(dryer,teal,2.24,2.74,z,4.13,.53,.12).rotation.z=.116;
   for(const x of [.39,3.99])post(dryer,x,2.65+(x-2.24)*.115,z)
 }
 box(dryer,steel,2.24,2.36,0,4.09,.28,1.99).rotation.z=.116;
 box(dryer,sand,2.24,2.73,0,4.09,.19,1.91).rotation.z=.116;
 for(let x=.26;x<4.19;x+=.17)box(dryer,silver,x,2.83+(x-2.24)*.116,0,.04,.03,1.96);
 pipe(dryer,blue,.1,[.43,2.15,0],[-.12,1.88,0],[-3.05,1.72,0]);
 flow([.37,2.74,0],[4.23,3.16,0],sand,45,.082,.79,1.2);
 flow([4.24,3.15,0],[4.43,2.56,0],sand,8,.087,.4);
 label(dryer,'DEWATER',3.26,2.88,1.124,1.81);
 belt(product,4.16,2.53,10.83,outlet.y,0,1.14,sand);

 const clarifier=stage('Clarifier'),rake=stage('Clarifier rake',clarifier);
 const cx=-.3,cz=-4.61,tank=new T.CylinderGeometry(1,1,1,48);
 piece(clarifier,new T.CylinderGeometry(2.05,.32,.45,48),teal,cx,.66,cz);
 for(const [y,r,h,c] of [[1.95,2.05,2.22,teal],[.85,2.09,.12,iron],[2.76,2.07,.26,white],[3.07,2.09,.1,steel],[3.13,1.96,.04,water]]){
   piece(clarifier,tank,c,cx,y,cz,r,h,r)
 }
 for(let i=0;i<12;i++){
   const a=i*pi/6,x=cx+2.03*Math.cos(a),z=cz+2.03*Math.sin(a);
   box(clarifier,steel,x,1.92,z,.075,2.28,.073);
   if(i%2===0)post(clarifier,x,1,z)
 }
 rake.position.set(cx,3.22,cz);
 box(rake,white,0,0,0,3.78,.09,.085);
 for(const x of [-1.42,-.91,.91,1.42])box(rake,iron,x,-.036,0,.085,.16,.31);
 box(clarifier,steel,cx,3.52,cz,.62,.15,4.36);
 rail(clarifier,cx-.28,3.59,cz-2.14,0,4.28);
 drum(clarifier,teal,cx,3.94,cz,.31,.69);
 drum(clarifier,yellow,cx,4.3,cz,.32,.1);
 label(clarifier,'CLARIFIER',cx,2.39,cz-2.12,2.53,true);

 const recycle=stage('Water return');
 pump(recycle,-3.69,-4.95,blue);
 pipe(recycle,blue,.12,[-2.28,2.86,-4.94],[-3.7,2.86,-4.94],[-3.7,1.15,-4.94]);
 pipe(recycle,blue,.118,[-4.06,.5,-4.95],[-7.65,.5,-4.95],[-7.65,.5,-.95],[-7.65,4.58,-.95],[-3.18,4.58,-.95]);
 for(const x of [-5.9,-4.71,-3.46]){
   rod(recycle,blue,[x,4.58,-.95],[x,4.58,1],.071);
   rod(recycle,steel,[x,4.58,.97],[x,deckY(x),.97],.052);
   for(const z of [-.65,0,.65]){
     drum(recycle,yellow,x,4.49,z,.08,.13);
     flow([x,4.45,z],[x+.23,deckY(x)+.08,z],water,10,.035,.12,3.1)
   }
 }

 const press=stage('Fines press');
 pump(press,2.58,-4.62,slurry);
 pipe(press,slurry,.118,[cx,.62,cz],[2.58,.62,cz],[2.58,2.49,cz],[3.37,2.49,cz]);
 pipe(press,blue,.074,[3.79,2.15,cz],[3.79,.46,-5.73],[cx,.46,-5.73],[cx,1,-5.73]);
 for(const z of [cz-.79,cz+.79]){
   for(const x of [3.37,5.48])post(press,x,3.15,z);
   box(press,yellow,4.42,2.55,z,2.53,.19,.14)
 }
 for(let i=0;i<13;i++)box(press,i%2?teal:white,3.38+i*.176,2.6,cz,.16,1.33,1.4);
 label(press,'FILTER PRESS',4.45,2.87,cz+.86,2.56);
 flow([4.9,1.96,cz],[4.9,1.31,cz],fines,7,.13,.29);
 belt(press,4.27,1.14,8.21,2.19,cz,.85,fines);
 flow([8.25,2.26,cz],[8.72,.7,cz],fines,10,.11,.12);
 skip(press,9,cz,fines,'FINES');

 // A side stream to a small sampling spiral. A dark split is retained for
 // testing. The lighter stream returns to the sump, away from product stock.
 const sample=stage('Sample spiral');
 pipe(sample,slurry,.067,[.63,3.62,.62],[.63,3.62,3.86],[1.48,3.55,3.86]);
 const spiral=(t,r)=>[.63+r*Math.cos(t),3.55-t/(3*pi),3.86+r*Math.sin(t)];
 drum(sample,steel,.63,1.87,3.86,.108,3.7);
 for(const s of [-1,1]){
   post(sample,.63+s*1.07,3.74,3.86);
   rod(sample,steel,[.63,3.69,3.86],[.63+s*1.07,3.69,3.86],.069)
 }
 const endAngle=6.5*pi,n=117;
 for(let i=0;i<n;i++){
   const a=endAngle*i/n,b=endAngle*(i+1)/n;
   for(const [r,size,c] of [[.55,.094,dark],[.72,.104,sand],[.9,.086,yellow]]){
     rod(sample,c,spiral(a,r),spiral(b,r),size)
   }
   if(i%12===0)rod(sample,steel,spiral(a,0),spiral(a,.52),.039)
 }
 pipe(sample,blue,.076,spiral(endAngle,.72),[1.97,.88,4.58],[1.97,.42,2.34],[1.97,.42,1.58],[-4.16,.42,1.58],[-4.16,1.33,.9]);
 pump(sample,1.97,2.34,blue);
 const tray=stage('Heavy fraction sample',sample);
 drum(tray,steel,.63,.48,4.52,.31,.85);
 drum(tray,yellow,.63,.85,4.52,.33,.11);
 drum(tray,dark,.63,.91,4.52,.29,.025);
 flow(spiral(endAngle,.55),[.63,.92,4.52],dark,6,.038);
 box(sample,steel,.63,1.61,4.98,2.4,.49,.06);
 for(const x of [-.44,1.7])box(sample,iron,x,.81,4.98,.062,1.62,.06);
 label(sample,'LAB SAMPLE',.63,1.61,5.02,2.38);

 const moveMaterial=finish(new T.Sphere(new T.Vector3(0,3,0),13));
 function update(seconds,running=true){
   screen.position.y=running?.013*Math.sin(seconds*31):0;
   rake.rotation.y=running?seconds*.17:0;
   moveMaterial(seconds,running)
 }
 update(0);
 return {group,inlet,outlet,update}
}

// In section so that the full buckets ascending and the inverted empty
// buckets returning can be followed all the way around both drums. A deep yard
// can ask for extra rise. The feed boot and drive head stay the same size.
// `open` glazes the feed side, for a lift that stands in a slot beside a shaft.
export function createSandLift(T,{rise=0,open=false}={}){
 const group=new T.Group();
 group.name='Sand bucket elevator';
 const {stage,box,rod,post,rail,label,flow,finish}=plantTools(T,group);
 const inlet=new T.Vector3(0,3.5,0),outlet=new T.Vector3(4,19.8+rise,0);
 const frame=stage('Elevator tower'),drive=stage('Elevator drive');
 const radius=.59,low=1.15,high=20.71+rise,travel=high-low,arc=Math.PI*radius;
 const loop=2*(travel+arc),count=Math.round(loop/.62),centre=2;
 box(frame,slab,2,.05,0,3.2,.1,2.19);
 box(frame,teal,2,.19,0,2.28,.24,1.33);
 box(frame,teal,2,21.72+rise,0,2.32,.21,1.4);
 for(const s of [-1,1]){
   const x=centre+s*radius;
   box(drive,rubber,x,(low+high)/2,0,.055,travel,.83);
   // Vertical casing stops either side of the feed and discharge apertures.
   const y1=s<0?2.9:.28,y2=(s<0?21.67:20.5)+rise;
   // In an open slot the side facing the shaft is glazed, so the buckets show.
   if(!open||s>0)box(frame,teal,2+s*.99,(y1+y2)/2,0,.081,y2-y1,1.19);
   box(frame,teal,2,.94,s*.58,2.06,1.41,.072);
   box(frame,teal,2,20.94+rise,s*.58,2.06,1.44,.072);
   box(frame,iron,2,10.91+rise/2,s*.58,.116,18.88+rise,.09);
   for(const x of [.92,3.08])post(frame,x,21.64+rise,s*.63);
   for(let k=0;k<6+Math.floor(rise/3);k++){
     const y=1.82+k*3;
     box(frame,teal,2,y,s*.635,2.33,.15,.17);
     rod(frame,iron,[.92,y,s*.65],[3.08,y+3,s*.65],.045);
     rod(frame,iron,[3.08,y,s*.65],[.92,y+3,s*.65],.045)
   }
   // Access deck under the gear motor.
   box(frame,steel,2,19.24+rise,s*1.03,2.61,.18,.88);
   rail(frame,.75,19.33+rise,s*1.42,2.5,0);
   rail(frame,.75,19.33+rise,s*.71,0,s*.71);
   rail(frame,3.25,19.33+rise,s*.71,0,s*.71);
   rod(frame,iron,[2,18.49+rise,s*.63],[2,19.18+rise,s*1.44],.072);
   label(frame,'SAND LIFT',2,20.02+rise,s*1.46,2.34,s<0)
 }
 // A sight panel exposes the material path in this cutaway.
 const glass=new T.Mesh(new T.BoxGeometry(2,18.55+rise,1.13),new T.MeshStandardMaterial({
   color:0x92c8d7,transparent:true,opacity:.15,depthWrite:false,roughness:.4
 }));
 glass.position.set(2,10.92+rise/2,0);frame.add(glass);
 for(const y of [low,high]){
   rod(drive,rubber,[2,y,-.45],[2,y,.45],radius);
   rod(drive,iron,[2,y,-.73],[2,y,.73],.235);
   rod(drive,yellow,[2,y,-.78],[2,y,.78],.16)
 }
 rod(drive,teal,[2,high,.68],[2,high,1.31],.37);
 rod(drive,silver,[2,high,1.3],[2,high,1.35],.38);
 for(let i=0;i<9;i++)rod(drive,iron,[2,high,.71+.06*i],[2,high,.73+.06*i],.407);
 for(const z of [.81,1.32])rod(frame,yellow,[3.45,.16,z],[3.45,19.85+rise,z],.037);
 for(let i=1;i<=64+Math.floor(rise/.3);i++)rod(frame,silver,[3.45,.3*i,.81],[3.45,.3*i,1.32],.026);
 for(let i=1;i<=9+Math.floor(rise/2);i++)rod(frame,steel,[3.08,2*i,.63],[3.45,2*i,.84],.038);

 function chute(x,y,u,v){
   const angle=Math.atan2(v-y,u-x),length=Math.hypot(u-x,v-y);
   box(frame,iron,(x+u)/2,(y+v)/2,0,length,.074,.93).rotation.z=angle;
   for(const z of [-.46,.46])box(frame,yellow,(x+u)/2,(y+v)/2+.123,z,length,.24,.053).rotation.z=angle;
   flow([x,y+.11,0],[u,v+.11,0],sand,14,.073,.32)
 }
 chute(.11,3.31,1.16,2.22);
 flow(inlet.toArray(),[.13,3.4,0],sand,4,.066,.29);
 chute(2.84,20.54+rise,3.89,20.03+rise);
 flow([2.49,21.22+rise,0],[2.99,20.62+rise,0],sand,8,.073,.29);
 flow([3.89,20.14+rise,0],[3.98,19.85+rise,0],sand,5,.072,.29);

 // A bent sheet with two end walls. Local +Y is the open mouth, turning
 // forwards over the head wheel and down the empty side.
 const bucket=new T.BufferGeometry(),points=[];
 const wall=[[0,.15],[0,-.16],[-.23,-.077],[-.32,.15]];
 for(const z of [-.38,.38]){
   for(const i of [0,1,2,2,3,0])points.push(...wall[i],z)
 }
 for(let j=0;j<3;j++)for(const i of [0,1,2,2,3,0])points.push(...wall[i===1||i===2?j+1:j],i>=2?.38:-.38);
 bucket.setAttribute('position',new T.Float32BufferAttribute(points,3));
 bucket.computeVertexNormals();
 const cups=new T.InstancedMesh(bucket,new T.MeshStandardMaterial({color:yellow,side:T.DoubleSide}),count);
 const loads=new T.InstancedMesh(new T.BoxGeometry(.249,.1,.723),new T.MeshStandardMaterial({color:sand}),count);
 cups.name='Bucket chain';loads.name='Ascending sand';
 for(const m of [cups,loads]){
   m.boundingSphere=new T.Sphere(new T.Vector3(centre,11+rise/2,0),11.2+rise/2);
   group.add(m)
 }
 const moveMaterial=finish(new T.Sphere(new T.Vector3(centre,11+rise/2,0),11.2+rise/2));
 const matrix=new T.Matrix4(),fill=new T.Matrix4().makeTranslation(-.156,.086,0);
 function update(seconds,running=true){
   moveMaterial(seconds,running);
   let filled=0;
   for(let i=0;i<count;i++){
     const d=(((running?seconds*1.35:0)+loop*i/count)%loop+loop)%loop;
     let angle,y;
     if(d<travel){angle=0;y=low+d}
     else if(d<travel+arc){angle=(d-travel)/radius;y=high+radius*Math.sin(angle)}
     else if(d<2*travel+arc){angle=Math.PI;y=high-(d-travel-arc)}
     else{angle=Math.PI+(d-2*travel-arc)/radius;y=low+radius*Math.sin(angle)}
     matrix.makeRotationZ(-angle).setPosition(centre-radius*Math.cos(angle),y,0);
     cups.setMatrixAt(i,matrix);
     if(running&&d>=2.22-low&&d<travel+arc*.62)loads.setMatrixAt(filled++,matrix.multiply(fill))
   }
   loads.count=filled;
   cups.instanceMatrix.needsUpdate=loads.instanceMatrix.needsUpdate=true
 }
 update(0);
 return {group,inlet,outlet,update}
}
