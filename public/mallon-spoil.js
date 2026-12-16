// One inlet and one take-away screw per drive. Local metres, as in the
// assembly bay. The replay reports equivalent in-place volume, no bulking.
const X=-9,Z=3.75,W=3.6,D=2.65,base=.96,knee=1.91,rim=2.86;
const scale=.25,area=W*D;
const slopeVolume=area*(knee-base)*(1+scale+scale*scale)/3;
export const hopperCapacity=slopeVolume+(rim-knee)*area;
const clamp=n=>Math.max(0,Math.min(1,n));

// Integrate only the part of each inclined section below grade. The same
// column() and end plane limit both the excavated mesh and the ledger.
export function entryVolume({radius:R,start,end},column){
 const dx=(end-start)/160;
 if(!(dx>0))return 0;
 let volume=0;
 for(let j=0;j<160;j++){
   const {h,c}=column(start+dx*(j+.5));
   const d=Math.min(R,Math.max(-R,h*c));
   volume+=dx*(R*R*Math.acos(d/R)-d*Math.sqrt(R*R-d*d))/c
 }
 return volume
}

// Meter through the base between 85% and 35%. Express the cycle in
// cumulative feed so seeking backwards is deterministic. During a draw,
// two volumes leave for every new volume arriving.
export function hopperBalance(cut,length){
 const capacity=hopperCapacity;
 const inTransit=Math.min(cut,Math.max(0,length)*.07);
 const delivered=cut-inTransit,high=.85*capacity;
 const stroke=(delivered-high)%capacity;
 const hopper=delivered<high?delivered:high-Math.min(stroke,capacity-stroke);
 const removed=Math.max(0,delivered-hopper);
 return {cut,inTransit,hopper,capacity,removed,open:delivered>=high&&stroke<capacity/2}
}

function fillProfile(volume){
 const fraction=clamp(volume/slopeVolume);
 const taper=Math.cbrt(scale**3+(1-scale**3)*fraction);
 const y=base+(knee-base)*(taper-scale)/(1-scale)+Math.max(0,volume-slopeVolume)/area;
 return {y,taper}
}

export function launchSpoil(T,{apron,part,mat,mesh,box,rod,batch,cut,column,A,rearRadius}){
 const root=part(apron,'Sand recovery'),frame=part(root,'Hopper frame');
 const dark=mat(0x162632),beam=mat(0x345560),gold=mat(0xffaa19),metal=mat(0xb6cbd0,.5),
   wall=mat(0x137d7e),rubber=mat(0x1c292f);
 const sight=new T.MeshStandardMaterial({color:0x99dde6,transparent:true,opacity:.16,depthWrite:false,side:T.DoubleSide});
 const sandPaint=new T.MeshStandardMaterial({vertexColors:true,roughness:.98,side:T.DoubleSide});
 const winch=part(root,'Metering gate'),auger=part(root,'Take-away screw');
 root.position.set(X,0,Z);
 // Open top, faceted steel funnel, inspection window and gate. No solid
 // cuboid behind the window. The surface follows the tapered volume.
 const tapers=part(root,'Hopper shell');
 function corners(y,f){
   return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,z])=>[x*f*W/2,y,z*f*D/2])
 }
 const mouth=corners(base,scale),cornice=corners(knee,1),top=corners(rim,1);
 const faces=[0,1,2,2,3,0];
 for(let i=0;i<4;i++){
   const j=(i+1)%4,g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute([mouth[i],mouth[j],cornice[j],cornice[i],top[j],top[i]].flat(),3));
   g.setIndex([...faces,3,2,4,4,5,3]);g.computeVertexNormals();
   wall.side=T.DoubleSide;
   mesh(tapers,g,i===2?sight:wall,0,0,0);
   rod(frame,metal,mouth[i],cornice[i],.054);
   rod(frame,beam,cornice[i],top[i],.06);
   rod(frame,beam,cornice[i],cornice[j],.059);
   rod(frame,gold,top[i],top[j],.065)
 }
 for(const s of [-1,1]){
   for(const f of [-1,1]){
     const x=s*1.73,z=f*1.255;
     box(frame,beam,x,1.026,z,.13,1.72,.13);box(frame,metal,x,.21,z,.36,.09,.35);
     rod(frame,beam,[x,.57,z],[x,1.87,z*.34],.054);
     box(frame,gold,x,.44,z,.14,.095,.14)
   }
   for(let j=0;j<9;j++){
     const stripe=box(frame,j%2?gold:dark,(j-4)*.30,2.75,s*1.345,.30,.11,.042);
     stripe.rotation.z=.13
   }
   box(frame,beam,0,.858,s*.36,1.06,.18,.065)
 }
 // A visible sliding gate feeds the screw housing. Material leaving the
 // housing is counted as removed. Transport beyond that outlet is separate.
 box(winch,metal,0,.86,0,.92,.06,.67);
 box(winch,gold,-.48,.85,0,.09,.20,.79);
 const hub=.575;
 rod(frame,dark,[-.67,hub,0],[4.48,hub,0],.234);
 rod(frame,gold,[-.91,hub,0],[-.66,hub,0],.28);
 for(const x of [-.43,.54,1.46,2.36,3.26,4.18]){
   box(frame,metal,x,.312,0,.15,.293,.46);
   rod(frame,beam,[x-.05,hub,0],[x+.05,hub,0],.27)
 }
 // Inspection flywheel on the end of the enclosed auger.
 auger.position.set(4.51,hub,0);
 for(let j=0;j<4;j++){
   const a=j*Math.PI/2;
   rod(auger,gold,[0,0,0],[0,.216*Math.cos(a),.216*Math.sin(a)],.032)
 }
 box(frame,beam,4.18,.303,0,.42,.28,.43);
 const load=part(root,'Hopper contents');
 const surface=new T.BufferGeometry(),N=16,sideCount=48;
 const buffer=new T.BufferAttribute(new Float32Array(3*(sideCount+(N+1)**2)),3);
 surface.setAttribute('position',buffer.setUsage(T.DynamicDrawUsage));
 const colours=[],index=[];
 for(let i=0;i<buffer.count;i++){
   const tint=.86+.09*Math.sin(i*63.41)+.04*Math.cos(i*21.7);
   colours.push(...new T.Color(i<sideCount?0xb27b45:0xe0aa62).multiplyScalar(tint).toArray());
   if(i<sideCount)index.push(i)
 }
 surface.setAttribute('color',new T.Float32BufferAttribute(colours,3));
 for(let i=0;i<N;i++)for(let j=0;j<N;j++){
   const a=sideCount+i*(N+1)+j,b=a+N+1;
   index.push(a,b,a+1,a+1,b,b+1)
 }
 surface.setIndex(index);
 mesh(load,surface,sandPaint,0,0,0);
 function level(volume){
   const {y,taper}=fillProfile(volume);
   load.visible=volume>1e-5;
   let at=0;
   const crown=Math.min(.33,Math.max(0,y-knee)*.7,(rim-y)*.95);
   const mid=corners(Math.min(y,knee),taper),high=corners(y-crown*.25,taper);
   for(const [a,b] of [[mouth,mid],[mid,high]])for(let i=0;i<4;i++){
     const j=(i+1)%4,q=[a[i],a[j],b[j],b[i]];
     for(const k of faces)buffer.setXYZ(at++,...q[k])
   }
   for(let i=0;i<=N;i++)for(let j=0;j<=N;j++){
     const x=2*i/N-1,z=2*j/N-1,h=y+crown*((1-Math.abs(x))*(1-Math.abs(z))-.25);
     buffer.setXYZ(at++,x*W*taper*.5,h,z*D*taper*.5)
   }
   buffer.needsUpdate=true;surface.computeVertexNormals();surface.computeBoundingSphere();surface.boundingBox=null;
   return y+crown*.75
 }
 batch(frame);batch(auger);
 // Extend the surface belt behind the last moving bogie, across the
 // vacated launch road. The transverse belt receives a short free fall
 // and turns the material out of the EV corridor, above the waiting bin.
 const fixed=part(apron,'Surface conveyor portals');
 const head=X-.45,drop=Z-.54;
 // The temporary deck is 0.533 m above grade and reserves another
 // 3.30 m for loads. Raise the tail enough for both transfer drops,
 // the 0.213 m stringer and a further 0.16 m underneath the steel.
 const nominal=cut.axis+rearRadius*.582;
 const high=Math.max(nominal,.533+3.3+.16+.213+.33+.385);
 const transferY=high-.385,crossY=transferY-.33;
 // Hold the transfer rather than lower steel through the loaded EV.
 const available=nominal-.715>=3.2;
 const frames=part(apron,'Extendible spoil conveyor');
 frames.visible=false;
 const pose=new T.Object3D(),colour=new T.Color();
 function stock(name,geometry,material,count){
   const instances=new T.InstancedMesh(geometry,material,count);
   instances.name=name;instances.frustumCulled=false;instances.count=0;
   instances.instanceMatrix.setUsage(T.DynamicDrawUsage);
   frames.add(instances);return instances
 }
 const paint=mat(0xffffff,.19);
 const solids=stock('Conveyor stringers and hangers',new T.BoxGeometry(),paint,410);
 const roller=stock('Return and carry idlers',new T.CylinderGeometry(1,1,1,18),paint,150);
 const grains=stock('Sand on the belts and in free fall',new T.IcosahedronGeometry(1,0),mat(0xffffff,0),530);
 const carriers=[solids,roller,grains];
 function place(set,m,x,y,z,w,h,d,rx=0,rz=0){
   pose.position.set(x,y,z);pose.scale.set(w,h,d);pose.rotation.set(rx,0,rz);pose.updateMatrix();
   set.setMatrixAt(set.count,pose.matrix);
   set.setColorAt(set.count++,m.color||colour.setHex(m))
 }
 const block=(...args)=>place(solids,...args);
 // Uprights stay beyond the trolley. The high headstock also clears
 // the moving power gantry before the extending bed is deployed.
 if(available){
   const height=high+.48;
   for(const s of [-1,1]){
     box(fixed,beam,X,height/2+.08,s*2.07,.15,height-.16,.15);
     box(fixed,gold,X,.34,s*2.07,.32,.34,.29)
   }
   box(fixed,metal,X,height,0,.16,.14,4.29);
   batch(fixed)
 }
 const tan=[0xbc8143,0xda9b51,0xf1be73,0xa96a31];
 const sample=(x,y,z,a,j,scale=1)=>{
   const wide=.078*scale;
   place(grains,tan[j%4],x,y,z,wide*1.25,wide*.78,wide*1.14,a,j)
 };
 const pitch=.29,mod=(x,n)=>x-n*Math.floor(x/n);
 function belt(start,end,y,lateral,phase,feed){
   const len=end-start;if(len<.1)return;
   const xyz=(p,h,s)=>lateral?[X+s,y+h,p]:[p,y+h,s];
   const run=(m,p,h,s,w,b,d)=>block(m,...xyz(p,h,s),lateral?d:w,b,lateral?w:d);
   const mid=(start+end)/2;
   for(const h of [0,-.165])run(rubber,mid,h,0,len,.032,.69);
   for(const s of [-1,1]){
     run(beam,mid,-.13,s*.392,len,.166,.052);
     run(gold,mid,.037,s*.392,len,.079,.056)
   }
   const drum=(p,r)=>{
     place(roller,metal,...xyz(p,-.083,0),r,.81,r,lateral?0:Math.PI/2,lateral?Math.PI/2:0);
     for(const side of [-1,1])run(gold,p+.048*Math.cos(phase/r),-.083+.048*Math.sin(phase/r),side*.417,.04,.04,.031)
   };
   drum(start,.083);drum(end,.083);
   for(let p=start+.6;p<end-.4;p+=1.18)drum(p,.062);
   for(let p=start+mod(-phase,.75);p<end;p+=.75)run(0x58dfce,p,-.19,0,.064,.023,.63);
   for(let j=0,u=mod(phase,pitch);u<Math.min(feed,len);j++,u+=pitch){
     for(let k=0;k<4;k++)sample(...xyz(start+u,.071+(k===3?.062:0),
       (k===3?0:(k-1)*.182)+.044*Math.cos(j*2+k)),u,k+j,1.25)
   }
 }
 function hang(x){
   for(const s of [-1,1]){
     const z=1.94*s;
     block(beam,x,(transferY+.63)/2,z,.13,transferY+.32,.12);
     block(gold,x,.25,z,.26,.18,.31);
     block(metal,x,transferY+.145,s*.435,.08,.612,.052)
   }
   block(beam,x,transferY+.46,0,.138,.136,4.01)
 }
 function fall(a,b,phase,fraction){
   // Horizontal velocity carries spoil beyond the drum before gravity
   // takes it down into the next receiver. Keep the stream inside the rim.
   for(let i=0;i<21;i++){
     const u=mod(phase*1.4+i/21,1);
     if(u>fraction)continue;
     const spread=.052+.038*u;
     sample(a[0]+(b[0]-a[0])*u+spread*Math.cos(i*2),a[1]+(b[1]-a[1])*u*u,
       a[2]+(b[2]-a[2])*u+spread*Math.sin(i*7),i+u,i,.79)
   }
 }
 function update({tail}){
   const excavated=entryVolume(cut,column);
   const start=tail.x+.27,run=head-start;
   const first=7.88*A,feedLength=first+.52+run+.45+drop+.54;
   const enabled=available&&excavated>0&&run>.55;
   const state=hopperBalance(excavated,enabled?feedLength:Infinity);
   const {hopper,removed,open}=state;
   const current=level(hopper);
   for(const set of carriers)set.count=0;
   frames.visible=enabled;
   winch.position.x=open?-.82:0;
   auger.rotation.x=removed*1.3;
   // Use representative parcels after the leading material arrives so
   // the compressed launch clock does not make the grains flicker.
   const reach=excavated/.07;
   const travel=Math.min(reach,first)+Math.max(0,cut.end-cut.start)*1.7;
   if(enabled){
     const reachMain=reach-first-.52,reachCross=reachMain-run-.45;
     const opened=clamp(reach/5);
     const from=head-run*opened;
     belt(from,head,transferY,false,travel,reachMain);
     belt(drop-(drop+.32)*opened,drop,crossY,true,travel,reachCross+.32);
     for(let x=head-1.16;x>from+.12;x-=3.65)hang(x);
     for(const s of [-1,1]){
       block(beam,X+s*.435,(high+.48+crossY-.16)/2,2.03,.074,high+.64-crossY,.08);
       block(beam,X+s*.435,(high+.48+crossY-.16)/2,-.15,.074,high+.64-crossY,.08)
     }
     block(beam,X,high+.48,2.03,1.08,.11,.12);
     block(beam,X,high+.48,-.56,1.08,.11,.12);
     fall([tail.x,high+.06,0],[start+.19,transferY+.08,0],travel,clamp((reach-first)/.52));
     fall([head,transferY+.08,0],[X,crossY+.08,0],travel,clamp((reachMain-run)/.45));
     fall([X,crossY+.075,drop],[X,current+.054,Z],travel,clamp((reachCross-drop)/.54));
     for(const set of carriers){
       set.instanceMatrix.needsUpdate=true;
       if(set.instanceColor)set.instanceColor.needsUpdate=true
     }
   }
   state.phase=!available?'Check EV headroom':!excavated?'Waiting for first cut':
     reach<first?'Machine belt':reach<feedLength?'Transfer belt':open?'Metering sand':'Filling hopper';
   return {state,travel,reach,rise:enabled?(high-nominal)*clamp(reach/5):0}
 }
 return {update}
}
