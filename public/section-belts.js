import {breaks,bridgeExtra as X} from './cutterhead-train.js';

// Side-cutaway conveyor replay, in cutterhead radii. The upper run carries
// spoil towards decreasing u. This is visual motion, independent of yard stock.
// `portals` stands the first hangers on the rails, where the replay is above
// ground. Leave it off where the tunnel starts inside a shaft.
export function sectionBelts(T,track,{portals=true}={}){
 const group=new T.Group();group.name='Machine and tunnel conveyors';
 const rubber=new T.MeshStandardMaterial({color:0x222b32,roughness:.82,side:T.DoubleSide});
 const paint=new T.MeshStandardMaterial({roughness:.48,metalness:.22});
 const damp=new T.MeshStandardMaterial({roughness:.35,metalness:.04});
 const cube=new T.BoxGeometry(),roller=new T.CylinderGeometry(1,1,1,16).rotateX(Math.PI/2);
 const rock=new T.IcosahedronGeometry(1,0),colour=new T.Color(),pose=new T.Object3D();
 const batches=[];
 function batch(name,g,m,size){
   const mesh=new T.InstancedMesh(g,m,size);
   mesh.name=name;mesh.count=0;mesh.frustumCulled=false;
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
   mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(size*3),3).setUsage(T.DynamicDrawUsage);
   group.add(mesh);batches.push(mesh);
   return mesh
 }
 const frames=batch('Hangers and roller mounts',cube,paint,600);
 const drums=batch('Belt drums and idlers',roller,paint,320);
 const marks=batch('Return direction marks',cube,paint,256);
 const spoil=batch('Wet spoil',rock,damp,1120);
 const teal=0x51dbbc,orange=0xf47a2c,white=0xecf0e9,steel=0x90a3ad,black=0x182129;
 const half=.171,returnDepth=.087;
 const surface=(u,h)=>{
   const p=track(u);
   return {x:p.x-Math.sin(p.angle)*h,y:p.y+Math.cos(p.angle)*h,angle:p.angle}
 };
 function instance(mesh,c,p,z,w,h,depth,rotation=0){
   pose.position.set(p.x,p.y,z);pose.scale.set(w,h,depth);
   pose.rotation.set(0,0,p.angle+rotation);pose.updateMatrix();
   mesh.setMatrixAt(mesh.count,pose.matrix);mesh.setColorAt(mesh.count++,colour.setHex(c))
 }
 // Build continuous rubber strips. Both edges are sampled along the same
 // bend so adjacent sections meet when the train enters or leaves the dive.
 const step=.125;
 function web(name,length){
   const n=Math.ceil(length/step),index=[];
   const g=new T.BufferGeometry(),v=new T.BufferAttribute(new Float32Array((n+1)*12),3);
   g.setAttribute('position',v.setUsage(T.DynamicDrawUsage));
   for(let i=0;i<n;i++)for(let j=0;j<4;j++){
     const a=4*i+j,b=4*i+(j+1)%4;
     index.push(a,a+4,b,b,a+4,b+4)
   }
   g.setIndex(index);
   const mesh=new T.Mesh(g,rubber);mesh.name=name;mesh.frustumCulled=false;group.add(mesh);
   return (a,b,level,drop)=>{
     const steps=Math.max(0,Math.ceil((b-a)/step));
     mesh.visible=steps>0;
     if(!mesh.visible)return;
     for(let i=0;i<=steps;i++){
       const u=i===steps?b:a+i*step,p=track(u),nx=-Math.sin(p.angle),ny=Math.cos(p.angle);
       const height=level(u)-drop,x=p.x+nx*height,y=p.y+ny*height;
       v.setXYZ(i*4,x,y,half);v.setXYZ(i*4+1,x,y,-half);
       v.setXYZ(i*4+2,x-.018*nx,y-.018*ny,-half);
       v.setXYZ(i*4+3,x-.018*nx,y-.018*ny,half)
     }
     // Collapse unused vertices at the free end before computing normals.
     for(let i=steps*4+4;i<v.count;i++)v.copyAt(i,v,steps*4);
     g.setDrawRange(0,steps*24);v.needsUpdate=true;g.computeVertexNormals()
   }
 }
 const machine=web('Short machine belt',8),machineBack=web('Short return',8);
 const tunnel=web('Long tunnel belt',77),tunnelBack=web('Tunnel return',77);
 // Leave room under the return run for a rigid deck spanning the curve.
 const high=.582,short=()=>high;
 const mod=(n,d)=>n-Math.floor(n/d)*d;
 function pulley(u,h){
   const loc=surface(u,h-.0525);
   instance(drums,black,loc,0,.0525,.0525,.352);
   instance(drums,steel,loc,0,.04,.04,.376);
   instance(drums,black,loc,0,.021,.021,.397)
 }
 function support(u,h,suspended,both=false,foot=0){
   const loc=surface(u,h-.044);
   instance(drums,orange,loc,0,.026,.026,.401);
   instance(drums,steel,loc,0,.011,.011,.433);
   if(both){
     const back=surface(u,h-returnDepth-.044);
     instance(drums,orange,back,0,.026,.026,.401);
     instance(drums,steel,back,0,.011,.011,.433)
   }
   for(const s of [-1,1]){
     if(suspended){
       // A short row of uprights replaces the crown anchors outside the portal.
       const outside=portals&&(u<8.15||u>68.85);
       const y=h-.044-(both?returnDepth:0),top=outside?.73:.846;
       if(outside){
         // Seat each foot on the rail after the last bogie passes. Keep
         // the upright outboard of the runner and the loaded EV envelope.
         instance(frames,steel,surface(u,-.55),s*.66,.086,.04,.116);
         instance(frames,steel,surface(u,.10),s*.694,.043,1.26,.038);
         instance(frames,white,surface(u,top),s*.451,.046,.037,.524)
       }
       instance(frames,white,surface(u,(top+y)/2),s*.207,.032,top-y,.022);
       instance(frames,steel,surface(u,top),s*.207,.093,.034,.106)
     }else{
       const top=h-.037;
       instance(frames,white,surface(u,(top+foot)/2),s*.207,.044,top-foot,.023)
     }
   }
 }
 function update(s,seconds,{rate=1.65,empty=0,filled=Infinity}={}){
   const source=s-4.52-X,outlet=s-4.88-X,start=s-4.925-X,tail=s-12.4-X,end=Math.min(77,s-12.25-X);
   const long=u=>{
     const t=Math.max(0,Math.min(1,tail-u));
     return .36+.2*t*t*(3-2*t)
   };
   for(const mesh of batches)mesh.count=0;
   machine(tail,start,short,0);machineBack(tail,start,short,returnDepth);
   tunnel(0,end,long,0);tunnelBack(0,end,long,returnDepth);
   pulley(start,high);pulley(tail,high);
   // The belt follows the track but its supports sit on the straight
   // chord of each gantry. The first deck is shorter to clear the hoist.
   for(let j=2;j<breaks.length-1;j++){
     const a=track(s-breaks[j]),b=track(s-breaks[j+1]);
     const angle=Math.atan2(a.y-b.y,a.x-b.x);
     for(let i=0;i<(j===2?4:6);i++){
       const u=s-breaks[j+1]+.34+i*.39,p=track(u);
       const tilt=p.angle-angle;
       const foot=(.4195+(p.x-a.x)*Math.sin(angle)-(p.y-a.y)*Math.cos(angle))/
         Math.cos(tilt)+.022*Math.abs(Math.tan(tilt));
       support(u,high,false,false,foot)
     }
   }
   if(end>.115){
     pulley(.052,long(.052));
     if(end>.21)pulley(end-.053,long(end-.053));
     for(let u=.252,i=0;u<Math.min(end-.1,tail-.072);u+=.96,i++)support(u,long(u),true,i%2===0)
   }
   // Visible dashes on the edge of the narrow return strand, never a deck.
   const running=s>=4&&s<=74,travel=running?seconds*rate:0;
   function dashes(a,b,height,phase){
     for(let u=a+mod(phase,.52)+.063;u<b-.063;u+=.52){
       const angle=Math.atan2(height(u+.03)-height(u-.03),.06);
       instance(marks,teal,surface(u,height(u)-returnDepth-.009),half+.002,.125,.019,.005,angle)
     }
   }
   dashes(tail,start,short,travel);dashes(0,end,long,travel);
   // The clods share a world-space phase across the discharge drum. Their
   // centres follow a short parabola until they reach the lower moving belt.
   if(running){
     const stride=.185,first=tail<0?tail:0;
     // The delivery pipe follows the bridge chord, not the curved track.
     // Start each fall at the lower lip of its tilted discharge cap.
     const a=track(s-breaks[1]),b=track(s-breaks[2]);
     const angle=Math.atan2(a.y-b.y,a.x-b.x),c=Math.cos(angle),sn=Math.sin(angle);
     const lip=1.19+X/2,lipX=(a.x+b.x)/2-lip*c-.714*sn,lipY=(a.y+b.y)/2-lip*sn+.714*c;
     for(let i=Math.ceil((first+travel)/stride);i*stride-travel<outlet;i++){
       const u=i*stride-travel,gap=tail-u,phase=i*4.237;
       if(source-u<empty||source-u>filled)continue;
       // Material leaves the screw above the drum, then drops onto the
       // short belt. At its far end it drops again onto the tunnel belt.
       const fall=Math.min(1,(outlet-u)/.29);
       const h=gap<=0?high:Math.max(long(u),high-1.59*gap*gap);
       const r=.046+.015*Math.sin(phase)+.006*Math.sin(phase*3);
       const spin=gap>0&&gap<.4?.54*Math.sin(gap*Math.PI/.4):0;
       const clod=surface(u,h+r*.61);
       if(fall<1){
         const drop=surface(outlet,h+r*.61);
         clod.x+=(lipX-drop.x)*(1-fall);
         clod.y+=(lipY-drop.y)*(1-fall*fall)
       }
       instance(spoil,i%3?0xa87849:0x94623a,clod,.03*Math.sin(i),
         .025+.106*fall,r,.112,spin+.1*Math.cos(phase));
       clod.y-=.13*r;
       instance(spoil,0xbc8b59,clod,.082,
         .022+.046*fall,r*.62,.04,spin+.2*Math.sin(i))
     }
   }
   for(const mesh of batches){
     mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true
   }
 }
 update(-.8,0);
 return {group,update}
}
