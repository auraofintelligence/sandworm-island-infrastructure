// The long pavilion and the separate bus shelter use the coordinates of the
// Queensland concept board. Roof, finishes and rail connection are proposals.
export function hall(T,g,life,at){
 const P=Math.PI, A=at(1190,905), B=at(1246,760), cx=(A[0]+B[0])/2, cz=(A[1]+B[1])/2;
 const span=(B[0]-A[0])/3, half=(B[1]-A[1])/2;
 const mat=(color,opts={})=>new T.MeshStandardMaterial({color,roughness:.68,...opts});
 const honey=mat(0xd69851), cedar=mat(0xa05225), edge=mat(0xffdfae), stone=mat(0xe0c197), ink=mat(0x23373e,{metalness:.46}), iron=mat(0x536670,{metalness:.64,roughness:.25});
 const white=mat(0xf4ebd0), sea=mat(0x006577), amber=mat(0xf5b34b);
 const lamp=new T.MeshBasicMaterial({color:0xffdb87,toneMapped:false});
 const glass=mat(0x689ba2,{metalness:.32,roughness:.105,opacity:.28,transparent:true,depthWrite:false,side:T.DoubleSide});
 const cube=new T.BoxGeometry(),rod=new T.CylinderGeometry(1,1,1,12),up=new T.Vector3(0,1,0);
 function mesh(geo,m,x=0,y=0,z=0){
  const part=new T.Mesh(geo,m);
  part.position.set(x,y,z);part.receiveShadow=!m.transparent;part.castShadow=!m.transparent&&!m.isMeshBasicMaterial;
  g.add(part);return part;
 }
 function b(m,x,y,z,w,h,d,angle=0){
  const o=mesh(cube,m,x,y,z);o.scale.set(w,h,d);o.rotation.z=angle;return o
 }
 function post(m,x,y,z,r,h){
  const o=mesh(rod,m,x,y,z);o.scale.set(r,h,r);return o
 }
 function bar(m,r,a,q){
  const v=new T.Vector3(...q).sub(new T.Vector3(...a));
  const o=post(m,(a[0]+q[0])/2,(a[1]+q[1])/2,(a[2]+q[2])/2,r,v.length());
  o.quaternion.setFromUnitVectors(up,v.normalize());return o
 }
 function texture(w,h,paint){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  paint(c.getContext('2d'),w,h);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=6;
  return t
 }
 const solar=mat(0xffffff,{roughness:.29,metalness:.33,side:T.DoubleSide,map:texture(1024,1024,c=>{
  c.fillStyle='#acb8b8';c.fillRect(0,0,1024,1024);
  for(let i=0;i<14;i++)for(let j=0;j<9;j++){
   const x=i*1024/14,y=j*1024/9;
   c.fillStyle=['#162946','#1c3052','#193051','#243951'][(7*i+5*j)%4];
   c.fillRect(x+1.1,y+1,71,111.7);
   c.fillStyle='#90aabd63';
   for(let k=1;k<6;k++)c.fillRect(x+k*12, y+1,.7,111.3);
   for(let k=1;k<10;k++)c.fillRect(x+1,y+k*11.4,71,.78)
  }
 })});
 const signs=new Map();
 function sign(title,x,y,z,w,h,heading=0,col='#073841',letter='#fff4ce'){
  const id=title+col+letter;
  if(!signs.has(id)){
   const map=texture(960,144,(c,W,H)=>{
    c.fillStyle=col;c.fillRect(0,0,W,H);c.fillStyle=letter;c.textAlign='center';
    c.font='bold 98px Arial';c.fillText(title,W/2,108,W-44)
   });
   signs.set(id,new T.MeshBasicMaterial({map,toneMapped:false}))
  }
  const o=mesh(new T.PlaneGeometry(w,h),signs.get(id),x,y,z);o.rotation.y=heading
 }
 function seat(x,z,wide=3){
  for(let k of [-1,1])b(iron,x+k*wide*.4,.27,z,.092,.52,.54);
  for(let j=-2;j<=2;j++)b(honey,x,.504,z+j*.117,wide,.085,.096);
  for(let j=0;j<3;j++)b(cedar,x,.67+j*.134,z-.274,wide,.098,.08)
 }
 function rail(x,z,X,Z){
  bar(iron,.037,[x,1.16,z],[X,1.16,Z]);
  const n=Math.ceil(Math.hypot(X-x,Z-z)/1.52);
  for(let i=0;i<=n;i++)post(iron,x+(X-x)*i/n,.61,z+(Z-z)*i/n,.032,1.12);
  b(glass,(x+X)/2,.61,(z+Z)/2,Math.abs(X-x)||.036,1.005,Math.abs(Z-z)||.036)
 }
 function visitor(x,z,X,Z,n){life.addPerson(g,x,.045,z,X,Z,9380+n)}
 // A continuous laminated timber wave along the long side. The outer bays
 // curve back at each end to follow the terminal pad on the board.
 const roof=(t)=>4.95+2.23*(1-t*t);
 const reach=x=>half-5+Math.sqrt(Math.max(0,25-Math.max(0,Math.abs(x-cx)-span*1.5+5)**2));
 for(let bay=-1;bay<=1;bay++){
  const centre=cx+bay*span, verts=[],uv=[],index=[],num=32;
  for(let i=0;i<=num;i++){
   const t=2*i/num-1,x=centre+span*t/2,Y=roof(t),R=reach(x);
   for(let k of [-1,1]){
    verts.push(x,Y,cz+k*(R-.5));uv.push(i/num,(1+k)/2);
   }
   if(i===0)continue;
   let p=2*i;
   index.push(p-2,p-1,p,p,p-1,p+1);
   const last=t-2/num, h=roof(last), a=x-span/num, X=(x+a)/2, y=(Y+h)/2;
   const tilt=Math.atan2(Y-h,x-a),w=Math.hypot(x-a,Y-h)+.016,D=reach(X);
   b(honey,X,y-.153,cz,w,.258,D*2-.32,tilt);
   b(cedar,X,y-.307,cz,.078,.084,D*2-.92,tilt);
   if(i%5===2)b(lamp,X,y-.36,cz,.04,.037,D*2-1.67,tilt);
   for(let k of [-1,1]){
    b(cedar,X,y-.324,cz+k*6.25,w,.386,.175,tilt);
    const lastZ=cz+k*(reach(a)-.15),Z=cz+k*(R-.15);
    bar(honey,.235,[a,h-.167,lastZ],[x,Y-.167,Z]);
    bar(edge,.096,[a,h+.021,lastZ],[x,Y+.021,Z]);
    bar(lamp,.035,[a,h-.391,lastZ],[x,Y-.391,Z]);
    if(D>6.56&&(bay!==0||Math.abs(X-cx)>4.83)){
     b(glass,X,3.48+(y-4.02)/2,cz+k*6.03,x-a+.004,y-4.03,.05);
     if(i%3===0)b(ink,X,3.38+(y-3.94)/2,cz+k*6.06,.056,y-3.94,.08)
    }
   }
  }
  const shell=new T.BufferGeometry();
  shell.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  shell.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  shell.setIndex(index);shell.computeVertexNormals();mesh(shell,solar)
 }
 for(let k of [-1,1]){
  const z=cz+k*6.25;
  for(const x of [cx-20.1,cx-span*.5,cx+span*.5,cx+20.1]){
   post(cedar,x,2.39,z,.25,4.75);post(honey,x,.36,z,.31,.66);
   for(let dir of [-1,1]){
    const end=Math.max(cx-20.82,Math.min(cx+20.82,x+dir*2.03));
    const t=(end-cx)/span;
    bar(honey,.189,[x,2.63,z],[end,roof(2*(t-Math.round(t)))-.41,z]);
    bar(cedar,.094,[x,2.51,z],[x+dir,4.86,z])
   }
  }
  const face=cz+6.11*k, angle=k===1?0:P;
  b(honey,cx,4.05,face,10.05,2.04,.26);
  sign('JUNNER STREET',cx,4.11,face+k*.139,8.68,1.25,angle,'#e2bc83','#241e19');
  b(lamp,cx,3.052,face+k*.154,9.56,.054,.075);
  for(let i=-16;i<=16;i++){
   const t=i*.283;
   b(cedar,cx+t,5.21+(1-t*t/25)*.46,face,.125,.33+.83*(1-t*t/25),.162)
  }
  for(let dir of [-1,1]){
   b(ink,cx+dir*12.48,3.02,face,15,.1,.11);
   b(amber,cx+dir*14.06,2.94,face+(.05*k),3.32,.12,.12);
   for(let i of [1,2,3,7,8]){
     const x=cx+dir*(5.65+1.68*i);
     b(honey,x,.171,face+k*.08,1.59,.22,.12);
     b(edge,x,1.176,face+k*.036,1.59,.038,.02)
   }
   for(let i=0;i<=9;i++){
    const x=cx+dir*(4.81+1.68*i);
    b(ink,x,1.55,face,.071,3.02,.086);
    if(i<9&&i!==5&&i!==6)b(glass,x+dir*.84,1.56,face,1.6,2.91,.036)
   }
   for(let dz of [-2,0,2]){
    post(cedar,cx+dir*20.69,2.29,cz+dz*.85+k*3,.132,4.58)
   }
  }
 }
 // Small pendant shades and cove strips along the sheltered seating.
 for(let x of [-18.12,-15.1,-12.08,12.08,15.1,18.12]){
  for(let z of [14.21,20.56]){
   post(iron,x,4.93,z,.026,2.79);
   post(honey,x,3.61,z,.426,.191);post(lamp,x,3.51,z,.39,.058)
  }
 }
 for(let k of [-1,1]){
  const x=cx+k*20.69;
  b(honey,x,4.62,cz,.21,.22,10.61);
  b(lamp,x,4.493,cz,.1,.058,10.5)
 }
 // A clear landing from the upper flight, with an edge around the remainder
 // of the stair void and a level path to the glazed lift doors.
 for(let [x0,x1,z0,z1] of [[-9,-8.62,14,21],[-8.62,.67,14,15.22],[-8.62,.67,20.24,21],[.67,5,14,21]]){
  b(stone,(x0+x1)/2,-.059,(z0+z1)/2,x1-x0,.18,z1-z0)
 }
 rail(-8.7,15.17,-8.7,20.31);rail(-8.7,15.17,.69,15.17);rail(-8.7,20.31,-.77,20.31);
 for(let k of [-1,1]){
  for(let j of [-1,1])b(iron,3.1+k*1.56,2.06,17.2+j*1.72,.143,4.12,.143);
  b(glass,3.1+k*1.55,2.05,17.2,.054,4.02,3.42);
  b(iron,3.1+k*1.05,1.28,18.97,.09,2.56,.092);
  b(glass,3.1+k*.512,1.29,18.95,.99,2.58,.053);
  b(lamp,3.1+k*1.4,1.81,18.94,.043,3.56,.047);
 }
 b(glass,3.1,2.05,15.48,3.1,4.05,.056);
 b(iron,3.1,4.07,17.2,3.36,.2,3.69);b(lamp,3.1,3.94,17.2,3,.041,3.26);
 b(ink,3.1,2.84,18.998,2.67,.53,.107);
 sign('↓   TRAIN   ↓',3.1,2.84,19.06,2.57,.449);
 for(let x of [-.9,.1])b(amber,x,.049,20.73,.88,.018,.44);
 // Ticket office and amenities occupy the northern end. The western aisle
 // continues past seating, information and waiting areas to the pontoon.
 b(stone,17.42,1.85,16.64,5.71,3.7,7.28);
 b(cedar,17.42,3.65,16.64,6.13,.31,7.66);
 for(let k of [-1,1]){
  const z=16.64+k*3.66;
  b(ink,16.47,1.87,z,3.27,1.63,.14);
  b(glass,16.47,1.87,z+k*.085,3.16,1.53,.05);
  b(honey,16.47,1.085,z+k*.23,3.77,.15,.73);
  sign('TICKETS',16.47,3.08,z+k*.11,3.51,.63,k<0?P:0);
  b(sea,19.31,1.36,z,1.43,2.62,.14);
  sign('WC',19.31,2.94,z+k*.115,1.13,.49,k<0?P:0)
 }
 for(let i=0;i<3;i++){
  const x=7.66+1.38*i;
  b(sea,x,1.06,15.57,1.05,2.07,.73);b(ink,x,1.42,15.955,.89,1.04,.092);
  for(let j=0;j<5;j++)b(j===0?amber:lamp,x,1.78-j*.147,16.008,.69-j*.05,.049,.013);
  b(iron,x,.839,16.08,1,.083,.41);
 }
 sign('ISLAND INFORMATION',9.06,2.38,16.12,4.48,.677);
 b(ink,9.06,2.38,16.04,4.58,.745,.107);
 for(let x of [-16.91,-12.47])for(let z of [15.43,17.52,19.61]){
  seat(x,z,3.43)
 }
 for(let x of [7.9,12.5])seat(x,21.65,3.54);
 sign('FERRY    →',-19.67,3.12,19.12,4.82,.714,-P/2);
 b(ink,-19.57,3.12,19.12,.16,.79,4.99);
 for(let s of [-1,1])post(ink,-19.57,4.04,19.12+2.12*s,.037,1.75);
 for(let i=0;i<7;i++)visitor(-17+i*3,22.39+.3*(i%3),12-i,22.39+.3*(i%3),i);
 for(let i=0;i<6;i++)visitor(13-2*i,12.41+.35*(i%2),-18.5,12.41+.35*(i%2),i+7);
 visitor(5.57,19.64,5.57,19.64,14);visitor(16,21.22,16,21.22,15);
 visitor(-19.53,16,-19.53,22,16);visitor(-19,20.11,-21.42,20.11,17);
 // Bus shelter to the west of the passenger pavilion, clear of the bike store.
 const [sx,sz]=at(1167,725);
 b(ink,sx,3.03,sz,31.4,.18,3.57);
 b(honey,sx,2.9,sz,31.42,.12,3.62);b(lamp,sx,2.8,sz-1.67,31.14,.067,.087);
 for(let i=-3;i<=3;i++){
  const x=sx+i*4.84;
  post(iron,x,1.49,sz+1.21,.077,2.94);
  bar(iron,.084,[x,1.63,sz+1.21],[x,2.84,sz-1.25]);
  if(i<3){
   b(glass,x+2.42,1.49,sz+1.22,4.74,2.37,.041);
   const m=x+2.42;
   b(honey,m,.506,sz+.61,3.77,.11,.52);
   b(cedar,m,.851,sz+.871,3.77,.42,.088);
   for(let j of [-1,1])b(iron,m+1.52*j,.25,sz+.61,.069,.501,.49)
   visitor(x+2.37,sz-.59,x+2.37,sz-.59,20+i)
  }
 }
 sign('BUS   •   JUNNER STREET',sx,2.48,sz-1.74,6.2,.66,P);
 b(sea,sx,2.48,sz-1.69,6.32,.75,.081)
}
