import {at,landing,pontoonCentre} from './one-layout.js';
// Metre-scale island ferries, floating berths and gangways. Local water level is -0.92 m.
export function ferries(T,group,site,vehicle,addPerson) {
 if(site!=='one')return;
 const pi=Math.PI, V=T.Vector3, up=new V(0,1,0);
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
 function passenger(x,z,yaw,colour){
  const a=local(group,x,0,z,yaw);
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
 function gangway(x,z,yaw,L,deck) {
  const a=local(group,x,deck,z,yaw);
  box(a,steel,L/2,-.14,0,L,.27,2.68);
  box(a,fascia,L/2,.015,0,L,.033,2.46);
  for(const s of [-1,1]){
   box(a,fascia,L/2,2.57,s*.765,L+.16,.105,1.55).rotation.x=s*.107;
   box(a,steel,L/2,2.48,s*1.529,L+.17,.15,.074);
   rail(a,0,1.265*s,L,1.265*s,.04,1.08,fascia,L/Math.ceil(L/2.6));
   const n=Math.ceil(L/3.1);
   for(let i=0;i<=n;i++){
    const u=i*L/n,w=s*1.275;
    post(a,steel,.048,u,w,0,2.49);
    if(i<n)strut(a,fascia,.032,u,.09,w,u+L/n,1.12,w);
   }
   box(a,lit,L/2,2.52,s*.61,L,.025,.04);
  }
  for(let i=.2;i<L;i+=2.84)box(a,steel,i,2.477,0,.065,.085,2.64);
  for(let i=0;i<3;i++)addPerson(a,1.1,.04,.5*(i-1),L-.8,.5*(i-1),120+i);
 }
 function pontoon(x,z,yaw,one){
  const a=local(group,x,.16,z,yaw),d=one?-1:1,L=16.4;
  box(a,shadow,0,-.91,0,L,1.24,4.18);
  box(a,ash,0,-.15,0,L,.30,4.24);
  box(a,steel,0,.0,0,L,.032,4.18);
  for(const s of [-1,1]){
   box(a,yellow,0,.024,1.87*s,L,.02,.108);
   box(a,fascia,0,3.19,s*1.24,L+.23,.13,2.5).rotation.x=s*.105;
   box(a,steel,0,3.066,s*2.47,L+.25,.17,.081);
   for(let j=0;j<=6;j++){
    const u=(j-3)*2.59;
    post(a,steel,.074,u,s*1.985,0,3.13);
    if(s===1)box(a,steel,u,3.04,0,.12,.1,4.17);
   }
   for(const u of [-6.77,6.77]) {
    post(a,dark,.202,u,s*2.23,-1.6,3.64);
    post(a,fascia,.207,u,s*2.23,3.34,3.91);
    box(a,shadow,u,.19,s*2.13,.58,.47,.48);
   }
  }
  for(let i=-3;i<=3;i++)box(a,trim,i*2.02,3.285,.82,.97,.084,.52).rotation.x=.11;
  rail(a,one?-8.05:-5.72,-1.99*d,8.05,-1.99*d,.02);
  rail(a,-8.05,1.962*d,-4.6,1.962*d,.02);
  rail(a,-2.53,1.962*d,8.05,1.962*d,.02);
  rail(a,8.05,-2,8.05,2,0);
  if(!one)rail(a,-8.05,-2,-8.05,2,0);
  box(a,fascia,-3.57,.118,d*2.65,1.65,.135,1.34).rotation.x=-d*.13;
  safetyRing(a,3.31,.7,-2.06*d);
  addPerson(a,-4.1,.022,.05,4,.05,254);
  addPerson(a,3.8,.022,.79,-2.3,.79,255);
  addPerson(a,5.22,.022,-.83,5.22,-.83,256);
  addPerson(a,-3.6,.022,-.62,-3.6,-.62,257);
  for(const s of [-1,1])strut(a,cable,.027,s*6.7,.82,d*2.25,s*5.5,.83,3.04*d);
 }
 function timberJetty(){
  // The public timber returns meet the diagonal shore on either side of the small berth.
  const [x0,z0]=at(418,794);
  const a=local(group,x0,.06,z0,.735),left=-13.23,right=0,land=0,end=-10.78,w=.83,r=.74;
  function planks(x,z,length,yaw) {
   const f=local(a,x,0,z,yaw),n=Math.ceil(length/.17),pitch=length/n;
   for(const side of [-1,1])box(f,wood[2],length/2,-.15,side*.59,length,.22,.22);
   for(let i=0;i<n;i++)box(f,wood[(7*i+Math.floor(i/5))%3],(i+.5)*pitch,-.017,0,pitch-.007,.074,2*w);
  }
  function pile(x,z){
   post(a,wood[2],.126,x,z,-1.91,1.064);
   post(a,shadow,.132,x,z,-1.04,-.42);
   post(a,steel,.133,x,z,.962,1.04);
   post(a,wood[1],.127,x,z,1.04,1.072);
  }
  for(const [x,s] of [[left,-1],[right,1]]){
   planks(x,land,land-end-w,pi/2);
   for(const dir of [-1,1]){
    const u=x+dir*r,outer=dir===s,v=end+(outer?-r:r);
    rail(a,u,land,u,v,.02,1,wood[0],1.84);
    for(const z of [land-.16,(land+v)/2,v])pile(u,z);
   }
  }
  planks(left-w,end,right-left+2*w,0);
  for(const sign of [-1,1]){
   const z=end+sign*r;
   rail(a,left+sign*r,z,right-sign*r,z,.02,1,wood[0],1.77);
   for(let i=1;i<4;i++)pile(left+i*(right-left)/4,z);
  }
  safetyRing(a,right-1.24,.557,end+r+.095);
  for(const z of [-2.35,-5.11]){
   const x=left-.885;
   post(a,dark,.094,x,z,-1.32,.235);
   post(a,steel,.119,x,z,.225,.278);
   strut(a,cable,.018,x,.179,z,x-.58,-.30,z-.032);
  }
  // Small open aluminium boat tied alongside. The two sides of the hull taper to the bow.
  const skiff=local(a,left-1.96,-.92,-3.51,pi/2);
  loft(skiff,steel,0,[[-.28,-1.79,1.78,.49,.43],[.30,-1.96,2.09,.89,.39]]);
  loft(skiff,hull,0,[[.30,-1.96,2.09,.89,.39],[.43,-1.96,2.14,.91,.39]]);
  loft(skiff,ash,0,[[.43,-1.81,1.96,.78,.41],[.44,-1.81,1.96,.78,.41]]);
  for(const x of [-1.24,.05,1.04])box(skiff,fascia,x,.507,0,.32,.16,x>1?1.25:1.48);
  box(skiff,shadow,-2.11,.20,0,.21,.58,.20);
  box(skiff,dark,-2.11,.608,0,.395,.395,.364);
  box(skiff,rust,-2.11,.564,0,.405,.066,.369);
  addPerson(a,left+.46,.021,end,right-.55,end,180);
 }
 if(site==='one'){
  const [x,z]=at(...landing),[u,v]=at(...pontoonCentre);
  const angle=Math.atan2(z-v,u-x);
  gangway(x,z,angle,Math.hypot(u-x,v-z)-8.16,.18);
  pontoon(u,v,angle,true);
  passenger(u-5.6*Math.sin(angle),v-5.6*Math.cos(angle),angle,gold);
  timberJetty();
 }
}
