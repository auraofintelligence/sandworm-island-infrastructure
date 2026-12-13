// Placement uses pixel coordinates on the TMR concept board. Dimensions and profiles
// of vessels and structures are illustrative and use a shared local metre frame.
export function berths(T,group,life,at) {
 const {vehicle,addPerson}=life;
 const pi=Math.PI, V=T.Vector3, up=new V(0,1,0);
 function frame(start,end,f=0){
  const [x,z]=at(...start),[X,Z]=at(...end),dx=X-x,dz=Z-z;
  const a=local(group,x+dx*f,0,z+dz*f,Math.atan2(-dz,dx));
  a.userData.len=Math.hypot(dx,dz);return a;
 }
 const berthBlue=new T.MeshStandardMaterial({color:0x006999,roughness:.37,metalness:.23});
 const mat=(color,metalness=.1,roughness=.48)=>new T.MeshStandardMaterial({color,metalness,roughness});
 const hull=mat(0xfaf9ed,.22,.31), fascia=mat(0xe2e6de,.33,.4),shadow=mat(0x263842), trim=mat(0x2a516b,.34,.32), steel=mat(0x9caeb1,.51,.32);
 const dark=mat(0x131a20,.12,.81), blue=mat(0x104c82,.3,.36),gold=mat(0xf3a021,.34,.31), rust=mat(0xaf382e,.17,.52);
 const glass=mat(0x123246,.41,.14), ash=mat(0x637074), cable=mat(0xa9b6b6,.4,.45), amber=mat(0xff6118), yellow=mat(0xffc74a);
 const wood=[mat(0xa7805c),mat(0xb89271),mat(0x956a48)], lit=new T.MeshBasicMaterial({color:0xffefcb});
 glass.emissive.setHex(0x0e2533);
 const cube=new T.BoxGeometry(), pole=new T.CylinderGeometry(1,1,1,9), hoop=new T.TorusGeometry(.315,.08,7,18);
 function local(parent,x,y,z,heading=0) {
  const a=new T.Group();a.position.set(x,y,z);a.rotation.y=heading;parent.add(a);return a;
 }
 function mesh(a,g,m,x=0,y=0,z=0) {
  const obj=new T.Mesh(g,m);obj.position.set(x,y,z);obj.receiveShadow=true;obj.castShadow=true;a.add(obj);return obj;
 }
 function box(a,m,x,y,z,l,h,w) {
  const b=mesh(a,cube,m,x,y,z);b.scale.set(l,h,w);return b;
 }
 function strut(a,m,r,x,y,z,X,Y,Z) {
  const d=new V(X-x,Y-y,Z-z),p=mesh(a,pole,m,(x+X)*.5,(y+Y)*.5,(z+Z)*.5);
  p.scale.set(r,d.length(),r);p.quaternion.setFromUnitVectors(up,d.normalize());return p;
 }
 function post(a,m,r,x,z,lo,hi) {
  const p=mesh(a,pole,m,x,(lo+hi)/2,z);p.scale.set(r,hi-lo,r);return p;
 }
 // Hull waterlines, from the keel up. Broad transom and a fine rounded bow.
 function loft(a,m,z,lines){
  const ring=([y,b,f,w,run=.23])=>{
   const l=f-b, k=Math.min(w*.23,l*.09);
   const side=[[b,w*.77],[b+k,w],[f-l*run,w],[f-l*run*.43,w*.81],[f-l*run*.14,w*.46],[f,w*.18]];
   return [...side,...side.slice().reverse().map(([x,s])=>[x,-s])].map(([x,s])=>[x,y,z+s]);
  };
  const p=[],rings=lines.map(ring),N=rings[0].length;
  for(let i=0;i<N;i++){
   const j=(i+1)%N;
   for(let r=1;r<rings.length;r++){
    const A=rings[r-1],B=rings[r];
    p.push(...A[i],...A[j],...B[i],...A[j],...B[j],...B[i]);
   }
   if(i>0 && j>0){
    const top=rings[rings.length-1],bot=rings[0];
    p.push(...top[0],...top[i],...top[j],...bot[0],...bot[j],...bot[i]);
   }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();mesh(a,g,m);
 }
 function rail(a,x1,z1,x2,z2,y,h=.98,m=steel,step=1.45) {
  const dx=x2-x1,dz=z2-z1,n=Math.ceil(Math.hypot(dx,dz)/step);
  for(let i=0;i<=n;i++)post(a,m,.034,x1+dx*i/n,z1+dz*i/n,y,y+h);
  for(const q of [.45,1])strut(a,m,q===1?.043:.024,x1,y+h*q,z1,x2,y+h*q,z2);
 }
 function safetyRing(a,x,y,z){
  mesh(a,hoop,amber,x,y,z);
  for(const c of [-1,1])box(a,hull,x+.31*c,y,z,.175,.12,.168);
 }
 function bridgeMast(a,x,y,z){
  post(a,hull,.074,x,z,y,y+1.9);
  post(a,steel,.026,x,z,y+1.87,y+2.49);
  post(a,lit,.06,x,z,y+2.39,y+2.48);
  box(a,fascia,x,y+1.27,z,.136,.1,1.67);
  box(a,hull,x+.3,y+.46,z,.78,.17,.26);
  post(a,hull,.31,x+.59,z,y+.48,y+.77);
  for(const s of [-1,1]){
   strut(a,steel,.022,x-.73,y,z+s*.63,x-.81,y+1.57,z+s*.77);
   box(a,s>0?rust:trim,x,y+1.36,z+s*.76,.17,.12,.15);
  }
 }
 function passenger(from,to){
  const a=frame(from,to,.5),colour=blue;
  a.scale.set(a.userData.len/18,1.12,1.37);
  for(const s of [-1,1]){
   const w=1.89*s;
   loft(a,dark,w,[[-1.39,-8.5,8.36,.46,.33],[-.83,-8.93,8.91,.71,.32]]);
   loft(a,hull,w,[[-.83,-8.93,8.91,.71,.32],[.27,-8.92,9.03,.79,.3]]);
   loft(a,colour,w,[[-.65,-8.95,8.95,.745,.32],[-.46,-8.95,8.97,.766,.31]]);
   loft(a,shadow,w,[[.04,-8.94,9.02,.796,.31],[.16,-8.94,9.04,.809,.31]]);
  }
  loft(a,hull,0,[[-.32,-8.78,7.1,2.59,.13],[.36,-8.93,8.06,2.7,.16]]);
  loft(a,ash,0,[[.36,-8.93,8.06,2.7,.16],[.39,-8.93,8.06,2.7,.16]]);
  loft(a,hull,0,[[.39,-6.94,6.7,2.43,.14],[1.16,-6.96,6.28,2.43,.14]]);
  loft(a,glass,0,[[1.16,-6.96,6.28,2.43,.14],[2.29,-6.76,5.55,2.37,.14]]);
  loft(a,hull,0,[[2.29,-6.76,5.55,2.37,.14],[2.52,-6.86,5.47,2.48,.15]]);
  loft(a,colour,0,[[2.52,-7.6,5.94,2.59,.17],[2.63,-7.6,5.94,2.59,.17]]);
  loft(a,hull,0,[[2.63,-7.65,5.97,2.62,.17],[2.73,-7.6,5.87,2.61,.17]]);
  for(const s of [-1,1]){
   for(let i=0;i<9;i++){
    const u=-6.38+1.34*i;
    strut(a,i===0||i===8?fascia:shadow,i===0||i===8?.087:.046,u,1.13,2.43*s,u-.33,2.33,2.37*s);
   }
   box(a,colour,-1.2,.88,2.439*s,11.15,.21,.025);
   box(a,trim,-1.2,.716,2.439*s,11.15,.062,.025);
   box(a,shadow,-5,.49,s*2.527,6,.083,.156);
   rail(a,-8.72,2.54*s,-7.52,2.54*s,.39,.91);
   rail(a,-7.39,2.35*s,-.88,2.35*s,2.74,.94,hull);
   rail(a,5.84,2.36*s,7.24,1.75*s,.39,.86);
   rail(a,7.24,1.75*s,7.9,.12*s,.39,.86);
   for(let i=0;i<4;i++){
    box(a,trim,-5.86+i*1.12,3.04,s*1.24,.6,.41,1.28);
    box(a,blue,-6.1+i*1.12,3.42,s*1.24,.12,.56,1.27).rotation.z=.115;
   }
   safetyRing(a,-6.88,3.28,2.41*s);
   box(a,colour,-.9,3.08,1.974*s,.45,.71,.091);
   post(a,steel,.09,-7.52,s*2.38,.39,2.62);
  }
  rail(a,-7.36,-2.3,-7.36,2.3,2.74,.94,hull);
  rail(a,-8.72,-2.54,-8.72,2.54,.39,.92);
  for(let j=0;j<7;j++)box(a,fascia,-7.94+.28*j,.52+j*.32,0,.32,.12,.98);
  loft(a,hull,0,[[2.74,-1.19,4.09,1.92,.25],[3.46,-1.19,3.95,1.92,.25]]);
  loft(a,glass,0,[[3.46,-1.19,3.95,1.92,.25],[4.47,-1.05,4.34,1.91,.25]]);
  loft(a,hull,0,[[4.47,-1.34,4.56,2.07,.25],[4.64,-1.28,4.4,2.03,.25]]);
  for(const s of [-1,1]){
   for(const u of [-.73,.7,2.06])strut(a,hull,.047,u,3.46,s*1.91,u+.15,4.47,s*1.91);
   strut(a,hull,.048,3.62,3.46,s*1.42,4.02,4.47,s*1.44);
   strut(a,hull,.044,3.926,3.46,s*.52,4.33,4.47,s*.52);
  }
  bridgeMast(a,1,4.64,0);
  post(a,fascia,.31,2.61,1.03,4.6,5.03);
  post(a,fascia,.31,2.61,-1.03,4.6,5.03);
 }
 function ramp(to,shore,w,endWidth){
  const a=frame(to,shore),L=a.userData.len;
  const half=x=>(w+(endWidth-w)*x/L)*.5;
  function slab(material,y,h,edge){
   const geo=cube.clone(),p=geo.attributes.position;
   for(let i=0;i<p.count;i++){
    const x=(p.getX(i)+.5)*L;
    p.setXYZ(i,x,p.getY(i)*h,p.getZ(i)*(half(x)*2-edge));
   }
   geo.computeVertexNormals();
   mesh(a,geo,material,0,y,0);
  }
  slab(ash,-.47,.92,0);
  slab(steel,.013,.052,.3);
  for(const s of [-1,1]){
   const z=(x,offset)=>s*(half(x)-offset),yaw=Math.atan2(z(0,0)-z(L,0),L),len=L/Math.cos(yaw);
   box(a,yellow,L/2,.046,z(L/2,.66),len,.018,.15).rotation.y=yaw;
   box(a,fascia,L/2,.17,z(L/2,.14),len,.37,.27).rotation.y=yaw;
   for(let x=1;x<L-1;x+=3)post(a,shadow,.128,x,z(x,.14),-1.65,.85);
  }
  for(let x=.1;x<L-.2;x+=.47)box(a,ash,x,.046,0,.062,.02,half(x)*2-.9);
 }
 function barge(stern,bow,width,shore,index){
  const a=frame(stern,bow),L=a.userData.len,W=width*.5,col=index===0?berthBlue:blue;
  a.name='Vehicle ferry '+(index+1);
  ramp(bow,shore,width-.36,index===0?10:width-.36);
  const deck=.56;
  loft(a,col,0,[[-1.64,.29,L-5.83,W-.65,.026],[-.35,.02,L-4.81,W-.1,.023],[.54,.01,L-4.09,W-.08,.022]]);
  box(a,ash,(L-4.41)/2,deck-.053,0,L-5.01,.10,width-.88);
  const lane=index===0?2.73:2.58;
  for(let j=-2;j<=2;j++)box(a,yellow,L*.5-2,.565,j*lane,L-6,.019,.09);
  for(const s of [-1,1]){
   const z=s*(W-.41);
   box(a,col,L*.5-2.3,.976,z,L-5.1,.85,.7);
   box(a,fascia,L*.5-2.3,1.483,z,L-5.11,.18,.74);
   box(a,shadow,L*.5-2.3,-.058,s*(W-.038),L-5.6,.34,.135);
   for(let i=0;i<7;i++){
    const u=3.45+i*(L-10.5)/6;
    post(a,dark,.245,u,z,1.56,1.96);post(a,ash,.32,u,z,1.94,2.06);
    box(a,dark,u,.29,s*W,.61,1.87,.19);
   }
   for(const u of [4.9,L-8])safetyRing(a,u,2.23,z+s*.38);
   rail(a,1.1,z,L-5.72,z,1.57,.92,steel,2.3);
   // Flanking passenger decks on columns, keeping the vehicle lanes open below.
   const x=(L-4)*.5+(index===1?-2:1),len=index===1?29:33;
   for(let i=-2;i<=2;i++){
    const u=x+i*(len-1.7)/4;
    box(a,hull,u,3.45,z-.37*s,1.64,5.78,1.19);
    box(a,col,u,3.63,z+.245*s,1.24,2.47,.067);
   }
   box(a,fascia,x,6.28,z-.98*s,len,.52,3.86);
   box(a,col,x,6.05,z+.91*s,len,.28,.116);
   rail(a,x-len/2,z+.878*s,x+len/2,z+.878*s,6.51,1.06,hull,2);
   rail(a,x-len/2,z-2.84*s,x+len/2,z-2.84*s,6.51,1.06,hull,2);
   for(const t of [-1,1]){
    rail(a,x+t*len/2,z+.85*s,x+t*len/2,z-2.82*s,6.51,1.06,hull,1.8);
    const d=local(a,x+t*len/2,.56,z-.52*s,t>0?0:pi);
    for(let j=0;j<27;j++)box(d,steel,7-j*.268,j*.222,0,.306,.089,1.22);
    for(const k of [-1,1])strut(d,hull,.064,7.01,1,.58*k,-.17,7,.58*k);
   }
   const long=index===0?16:21;
   box(a,hull,x,7.05,z-.94*s,long,1.15,3.22);
   box(a,glass,x,8.19,z-.94*s,long,1.4,3.22);
   for(let i=0;i<=11;i++)box(a,hull,x-long*.5+long*i/11,8.22,z+.68*s,.16,1.57,.096);
   box(a,hull,x,9.06,z-1.01*s,long+.7,.45,3.8);
   for(let i=-2;i<=2;i++)box(a,fascia,x+i*2.9,9.48,z-1.05*s,1.01,.39,1.45);
   for(const u of [x-len*.44,x+len*.44]){
    box(a,trim,u,6.89,z-.96*s,1.09,.64,2.24);
    for(let j=0;j<2;j++){
     post(a,col,.33,u-1.3+j*.68,z-.87*s,6.47,9.29);
     post(a,shadow,.33,u-1.3+j*.68,z-.87*s,9.29,9.7);
    }
   }
  }
  // The bridge crosses the deck well above the cars and the two passenger galleries.
  const bx=L*(index===0?.62:index===1?.38:.52);
  box(a,hull,bx,9.32,0,5.8,.64,width+.67);
  box(a,fascia,bx,10.12,0,4.38,1.06,width-.82);
  box(a,glass,bx,11.31,0,4.56,1.43,width-.65);
  box(a,hull,bx,12.16,0,5.58,.27,width+.22);
  for(const s of [-1,1]){
   for(let i=0;i<=9;i++)box(a,hull,bx+s*2.305,11.309,(i/9-.5)*(width-.66),.107,1.46,.134);
   box(a,col,bx,10.02,s*(W-.41),3.95,.47,.092);
   post(a,fascia,.61,bx,s*.24*width,12.29,12.89);
   bridgeMast(a,bx,12.32,s*(W-1.8));
  }
  const gate=local(a,L-2.17,.294,0);gate.rotation.z=-.114;
  box(gate,blue,0,0,0,4.52,.215,width-2.31);
  box(gate,ash,0,.119,0,4.51,.04,width-2.88);
  for(const s of [-1,1]){
   box(gate,yellow,0,.145,s*(W-1.42),4.51,.115,.31);
   strut(a,steel,.078,L-6.36,2.32,s*(W-.81),L-.49,.35,s*(W-1.35));
  }
  for(let j=-6;j<=6;j++)box(gate,shadow,j*.344,.16,0,.064,.032,width-3.05);
  const rear=local(a,.44,2.55,0);rear.rotation.z=1.52;
  box(rear,blue,0,0,0,4.32,.27,width-2.02);
  for(let j=-5;j<=5;j++)box(rear,col,0,.29,j*1.17,4.21,.34,.14);
  for(let j=0;j<10;j++)for(let k=0;k<4;k++){
   const seed=97*index+19*j+7*k;
   if(seed%9===1||j>7&&index===1&&k===1||j<3&&index===2&&k>1)continue;
   const car=vehicle(a,seed%3?'car':'suv',seed+73);
   car.userData.dynamic=false;car.position.set(4+j*5.38,deck+.02,(k-1.5)*lane);
  }
 }
 function pier(from,to,width,cover,id){
  const a=frame(from,to),L=a.userData.len,W=width/2;
  a.name=cover?'Passenger gangway':'Harold Walker Jetty';
  box(a,steel,L/2,-.139,0,L+.11,.545,width);
  box(a,cover?fascia:wood[1],L/2,.145,0,L+.12,.061,width-.04);
  if(!cover)for(let i=.5;i<L;i+=.4)box(a,wood[2],i,.182,0,.026,.013,width-.05);
  for(const s of [-1,1]){
   rail(a,0,s*(W-.135),L,s*(W-.135),.18,1.082,cover?fascia:steel,1.91);
   const n=Math.ceil(L/5);
   for(let j=0;j<=n;j++){
    const x=L*j/n,z=(W-.145)*s;
    post(a,shadow,.214,x,z,-2.53,-.16);
    if(!cover)continue;
    post(a,hull,.087,x,z,.18,3.04);
    if(j<n)strut(a,steel,.05,x,.19,z,x+L/n,1.29,z);
   }
   if(cover){
    box(a,fascia,L/2,3.12,s*(W+.44)/2,L+.19,.165,W+.47).rotation.x=s*.099;
    box(a,steel,L/2,2.97,s*(W+.45),L+.16,.22,.063);
   }
  }
  for(let i=0;i<(cover?6:2);i++){
   const z=(i%2-.5)*width*.36;
   addPerson(a,.65,.19,z,L-.5,z,492+20*id+i);
  }
  return a;
 }
 function terminal(){
  const a=frame([1261,1068],[1284,1164]),L=a.userData.len;
  // The gangway lands to one side of the waiting area, with boarding gates on both flanks.
  const f=local(a,0,0,-3.34),W=7;
  box(f,shadow,L*.5,-.82,0,L,1.63,2*W);
  box(f,steel,L*.5,.07,0,L,.152,2*W);
  box(f,fascia,L*.5,.149,0,L-.18,.025,2*W-.16);
  for(const s of [-1,1]){
   box(f,yellow,L/2,.182,s*(W-.53),L-.8,.028,.195);
   for(let i=0;i<7;i++){
    const x=.7+(L-1.4)*i/6;
    post(f,steel,.155,x,4.85*s,.12,3.48);
    if(i===0||i===3||i===6){
     post(f,shadow,.33,x,s*6.65,-2.65,4.59);
     post(f,hull,.34,x,s*6.65,4.44,4.88);
    }
    if(i!==3)box(f,wood[0],x,.484,1.95*s,2.17,.64,.49);
   }
   for(let j=0;j<5;j++){
    const theta=(j+.5)*.084,span=1.38;
    const d=16.46* Math.sin(theta);
    box(f,hull,L*.5,4.61-16.46*(1-Math.cos(theta)),s*d,L+.28,.177,span+.07).rotation.x=s*theta;
   }
   for(let x=1.08;x<L;x+=4.7)box(f,steel,x,3.51,s*2.88,.17,.12,5.85);
   for(const [from,to] of [[.55,5.9],[8.29,L-7.9],[L-5.62,L-.55]])rail(f,from,s*6.34,to,s*6.34,.17,1.07,hull,2.12);
   for(const x of [7.09,L-6.78])box(f,fascia,x,.32,s*7.97,2.11,.11,3.53).rotation.x=-s*.111;
   safetyRing(f,4.8,.89,6.45*s);
   for(let i=0;i<5;i++)addPerson(f,2.2,.177,s*(3.06+.266*i),L-1.97,s*(3.06+.266*i),912+i+12*s);
  }
  rail(f,L-.33,-6.15,L-.33,6.15,.16,1.12,hull,1.92);
  rail(f,.32,-6.23,.32,1.43,.16,1.12,hull,1.88);
 }
 barge([607,1077],[713,909],17.5,[760,814],0);
 barge([886,1113],[894,908],15.31,[896,872],1);
 barge([949,1137],[950,935],15.31,[950,885],2);
 pier([782,818],[746,1023],2.28,false,1);
 pier([746,1023],[705,1087],2.21,false,2);
 pier([705,1087],[687,1115],3.85,false,3);
 pier([746,1023],[739,1068],2.21,false,4);
 pier([739,1068],[733,1108],5.37,false,5);
 pier([1222,906],[1261,1068],3.49,true,6);
 terminal();
 passenger([1239,1086],[1253,1159]);
 passenger([1312,1070],[1328,1142]);
}
