// Small-scale architectural studies. Positive Z faces the promenade.
// Surface, roof, open strips and access core can be inspected separately.
export function pavilion(T,l,name){
 const {width:W,depth:D,span,run,centre,kind,keep,room,roomWidth,length}=l;
 const a=span/2,b=run/2,pi=Math.PI,{cos,sin,abs,min,max}=Math;
 const floor=new T.Group(),hall=new T.Group(),roof=new T.Group(),bay=new T.Group(),
   above=new T.Group(),below=new T.Group(),marks=new T.Group(),lowMarks=new T.Group();
 for(const g of [hall,roof,above,marks,bay,below,lowMarks])g.position.x=centre;
 const std=(color,opts)=>new T.MeshStandardMaterial({color,roughness:.69,...opts});
 const shell=std(0xf7f0d9,{side:T.DoubleSide}),wood=std(0xb57640,{side:T.DoubleSide}),
   oak=std(0xe2a45d),warm=std(0x8a4d30),white=std(0xf4ecd9),charcoal=std(0x23343c),
   bronze=std(0x735241,{metalness:.28}),sea=std(0x036866),light=std(0x64c5b0),
   gold=std(0xffad3d),sand=std(0xd1bc9a),steel=std(0x95adb0,{metalness:.59,roughness:.29}),
   glass=std(0x68c8ca,{transparent:true,opacity:.35,depthWrite:false,metalness:.19,side:T.DoubleSide,roughness:.19}),
   glow=new T.MeshBasicMaterial({color:0xffde99,side:T.DoubleSide,toneMapped:false});
 const cube=new T.BoxGeometry(),tube=new T.CylinderGeometry(1,1,1,12);
 const put=(group,geometry,material,x=0,y=0,z=0)=>{
   const mesh=new T.Mesh(geometry,material);mesh.position.set(x,y,z);
   mesh.castShadow=!material.transparent&&!material.isMeshBasicMaterial;
   mesh.receiveShadow=true;group.add(mesh);return mesh
 };
 function box(g,m,x,y,z,w,h,d,turn=0){
   const q=put(g,cube,m,x,y,z);q.rotation.y=turn;q.scale.set(w,h,d);return q
 }
 const up=new T.Vector3(0,1,0);
 function rod(g,m,p,q,r,square=false){
   const v=new T.Vector3(...p),end=new T.Vector3(...q);
   const mid=v.clone().lerp(end,.5),mesh=put(g,square?cube:tube,m,...mid.toArray());
   mesh.scale.set(r,v.distanceTo(end),r);
   mesh.quaternion.setFromUnitVectors(up,end.sub(v).normalize());return mesh
 }
 function curve(g,m,fn,r,n=32){
   const pts=Array.from({length:n+1},(_,i)=>new T.Vector3(...fn(i/n)));
   return put(g,new T.TubeGeometry(new T.CatmullRomCurve3(pts),n,r,6,false),m)
 }
 function sheet(g,m,fn,nu=32,nv=16){
   const pos=[],index=[];
   for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
     pos.push(...fn(i/nu,j/nv));
     if(i<nu&&j<nv){
       const k=j*(nu+1)+i;index.push(k,k+nu+1,k+1,k+1,k+nu+1,k+nu+2)
     }
   }
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(index);geo.computeVertexNormals();
   return put(g,geo,m)
 }
 function canvas(w,h,draw){
   if(typeof document==='undefined')return null;
   const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
   return map
 }
 function sign(g,label,x,y,z,w,h){
   const map=canvas(1024,160,(c,w,h)=>{
     c.fillStyle='#083735';c.fillRect(0,0,w,h);
     c.fillStyle='#83eed7';c.beginPath();c.arc(83,80,47,0,pi*2);c.fill();
     c.fillStyle='#083735';c.font='bold 68px sans-serif';c.textBaseline='middle';c.textAlign='center';c.fillText('↓',83,73);
     c.fillStyle='#fff8df';c.font='bold 82px "Segoe UI",sans-serif';c.fillText(label,563,76,797)
   });
   box(g,sea,x,y,z,w,.01+h,.14);
   if(map)put(g,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,toneMapped:false}),x,y,z+.073);
   box(g,glow,x,y-h/2,z+.03,w-.12,.024,.09)
 }
 function paving(){
   const map=canvas(512,512,(c,w,h)=>{
     c.fillStyle='#a9a398';c.fillRect(0,0,w,h);
     for(let i=0;i<8;i++)for(let j=0;j<8;j++){
       const v=(37*i+21*j+i*j)%12;c.fillStyle='rgb('+(211+v)+','+(200+v)+','+(177+v)+')';
       c.fillRect(i*64,j*64,63,63)
     }
     const pix=c.getImageData(0,0,w,h);
     for(let i=0;i<pix.data.length;i+=4){
       const grain=(((i*2819)^(i>>>3))%25)-12;
       for(let k=0;k<3;k++)pix.data[i+k]+=grain
     }
     c.putImageData(pix,0,0)
   });
   if(map){map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(.2,.2)}
   return std(map?0xffffff:0xdccfb9,{map})
 }
 // Ground geometry has actual holes, so roof-off views see the stairs.
 const plot=new T.Shape();
 function rect(path,x,z,w,d){
   path.moveTo(x,-z);path.lineTo(x+w,-z);path.lineTo(x+w,-z-d);path.lineTo(x,-z-d);path.closePath()
 }
 rect(plot,-W/2,-D/2,W,D);
 for(const [x,z,w,d] of [[-3.6,-3.5,3.4,5.6],[.45,-1.05,2.8,2.8]]){
   const hole=new T.Path();rect(hole,centre+x,z,w,d);plot.holes.push(hole)
 }
 const deck=new T.ExtrudeGeometry(plot,{depth:.6,bevelEnabled:false});
 deck.rotateX(-pi/2);deck.translate(0,-.6,0);
 put(floor,deck,[paving(),sand]);
 // A warm path and brass edge strips lead to the two access points.
 for(const x of [-2.73,1.85]){
   const start=2.15,end=D/2;
   box(hall,bronze,x,.008,(start+end)/2,.27,.014,end-start);
   for(let i=-2;i<=2;i++)box(hall,gold,x+i*.055,.019,(start+end)/2,.03,.014,end-start);
   for(let j=0;j<3;j++)box(hall,gold,x,.019,2.28+j*.08,1.23,.018,.038)
 }
 // For an existing building, show only a floor cut and the two approaches.
 // The stair, lift and platform are supplied separately by station-below.
 if(kind==='indoor')return {floor,hall,roof,bay,above,below,marks,lowMarks};
 function bench(g,x,y,z,len,turn=0){
   const frame=new T.Group();g.add(frame);frame.position.set(x,y,z);frame.rotation.y=turn;
   for(const s of [-1,1]){
     box(frame,charcoal,s*len*.4,.21,0,.09,.42,.52);
     box(frame,charcoal,s*len*.4,.57,-.23,.07,.64,.06)
   }
   for(let j=0;j<5;j++)box(frame,j%2?oak:wood,0,.45,.116*(j-2),len,.07,.1);
   for(let j=0;j<3;j++)box(frame,j%2?wood:oak,0,.62+.115*j,-.243,len,.098,.055)
 }
 if(kind==='bank'){
   // Section through an imagined slope. Never infer a bank from a station pin.
   const stone=std(0xc6b494,{side:T.DoubleSide}),earth=std(0x957454,{side:T.DoubleSide}),
     grass=std(0x66703a,{side:T.DoubleSide}),sage=std(0x98a662,{side:T.DoubleSide});
   const rear=-D/2,front=4.1,clear=4.25,lintel=3.55;
   const bed=(x,z)=>4.22+(front-z)*.135+.07*sin(2*z+x)*cos(x);
   // The deck bears on the two side walls and the back of the lobby.
   box(hall,stone,0,lintel/2,rear+.19,2*clear,lintel,.38);
   box(roof,stone,0,lintel+.34,(rear+front)/2,2*clear,.68,front-rear);
   for(let i=-25;i<=25;i++){
     const lit=abs(i)===13;
     box(roof,lit?glow:i%3?wood:warm,i*.166,lintel-.03,(rear+front)/2,.155,.06,front-rear-.03)
   }
   // Sliding doors drawn open across both approaches.
   for(const side of [-1,1]){
     const edge=t=>clear+1.67*t*t;
     const height=t=>4.23-3.05*Math.pow(t,.65);
     const zAt=t=>front+(D/2-front)*t;
     const wing=(t,u)=>[side*edge(t),height(t)*u,zAt(t)];
     sheet(hall,stone,wing,30,1);
     sheet(hall,stone,(t,u)=>[side*(edge(t)+.22*u),height(t),zAt(t)],30,1);
     sheet(hall,grass,(t,u)=>[side*(edge(t)+.22+(W/2-edge(t)-.22)*u),height(t)-.035,zAt(t)],30,1);
     sheet(hall,earth,(t,u)=>[side*W/2,height(t)*u,zAt(t)],30,1);
     sheet(hall,earth,(t,u)=>[side*(edge(1)+(W/2-edge(1))*t),height(1)*u,D/2],1,1);
     sheet(hall,earth,(t,u)=>[side*W/2,bed(side*W/2,rear+t*(front-rear))*u,rear+t*(front-rear)],18,1);
     box(hall,stone,side*(clear+.17),2.115,(rear+front)/2,.34,4.23,front-rear);
     curve(hall,steel,t=>[side*(edge(.96*t)-.12),.94,zAt(.96*t)],.037);
     for(let i=0;i<=5;i++){
       const x=side*(edge(.96*i/5)-.12),z=zAt(.96*i/5);
       rod(hall,steel,[x,.94,z],[x+side*.12,.8,z],.021)
     }
     for(const x of [3.65,4.2])box(hall,charcoal,side*x,1.58,2.83,.077,3.16,.11);
     box(hall,glass,side*3.925,1.55,2.83,.55,3.1,.04);
     for(let i=0;i<3;i++)box(hall,light,side*3.925,.85+i*.09,2.86,.55,.036,.015)
   }
   box(hall,charcoal,0,3.3,2.83,2*clear,.39,.11);
   sign(roof,name,0,3.88,front+.04,5.5,.46);
   sheet(roof,earth,(t,u)=>[(t-.5)*W,bed((t-.5)*W,rear)*u,rear],36,1);
   sheet(roof,grass,(t,u)=>[(t-.5)*W,bed((t-.5)*W,rear+(front-rear)*u),rear+(front-rear)*u],36,28);
   // A small patch of grasses follows the slope. Batch leaves into a single mesh.
   const blades=[];
   for(let i=1;i<=86;i++){
     const x=6.4*sin(i*2.55),z=rear+.63+(front-rear-1.26)*(i*.618%1),y=bed(x,z)-.1;
     for(let j=0;j<15;j++){
       const angle=j*2.4+i*.28,dx=cos(angle),dz=sin(angle),r=.15+(i*j%17)*.022;
       blades.push(x-.034*dz,y,z+.034*dx,x+.034*dz,y,z-.034*dx,x+r*dx,y+.91-r*1.01,z+r*dz)
     }
   }
   const leaves=new T.BufferGeometry();
   leaves.setAttribute('position',new T.Float32BufferAttribute(blades,3));leaves.computeVertexNormals();put(roof,leaves,sage);
   return {floor,hall,roof,bay,above,below,marks,lowMarks}
 }
 if(kind==='entry'){
   // Only the entrance and its slab. The surrounding land is outside the sketch.
   const x=W/2-.45,z=D/2-.45,opening=3.7,recess=z-1.4;
   const base=std(0xc7c5b5),trim=std(0x3b5456),metal=std(0xbcc5bf);
   function windowWall(w,cx,cz,angle){
     const g=new T.Group();hall.add(g);g.position.set(cx,0,cz);g.rotation.y=angle;
     const n=Math.ceil(w/2.6);
     box(g,base,0,.42,0,w,.84,.22);
     box(g,trim,0,.85,0,w,.07,.26);
     box(g,glass,0,2,0,w,2.24,.04);
     box(g,trim,0,2.66,0,w,.06,.11);
     box(g,wood,0,3.34,0,w,.46,.17);
     for(let j=0;j<=n;j++){
       const u=w*(j/n-.5);
       box(g,trim,u,1.8,0,.15,3.6,.18);
       if(j===n)continue;
       box(g,trim,u+w/(2*n),2,0,.05,2.24,.11);
       for(let i=0;i<4;i++)box(g,i%2?wood:oak,u+.13+i*.18,2.1,.16,.085,2.44,.15)
     }
   }
   windowWall(2*x,0,-z,pi);
   for(const s of [-1,1]){
     windowWall(2*z,s*x,0,s*pi/2);
     // The front returns frame a clear, level approach to both landings.
     const width=x-opening;
     box(hall,warm,s*(opening+width/2),1.8,z,width,3.6,.18);
     for(let i=.08;i<width;i+=.14)box(hall,wood,s*(opening+i),1.8,z+.13,.094,3.6,.075);
     for(const j of [recess,z])box(hall,trim,s*opening,1.8,j,.2,3.6,.2);
     box(hall,glass,s*opening,1.63,(z+recess)/2,.05,3.25,z-recess);
     box(hall,oak,s*opening,3.4,(z+recess)/2,.21,.34,z-recess);
     box(roof,trim,0,3.57,s*z,x*2+.22,.28,.24);
     box(roof,trim,s*x,3.57,0,.24,.28,z*2);
     box(roof,glow,s*2.17,3.6,z-.83,2.1,.06,.09)
   }
   box(roof,wood,0,3.28,z,opening*2,.66,.17);
   sign(roof,name,0,3.28,z+.17,6.7,.59);
   // Four metal roof planes, with standing seams clipped at the hips.
   const X=W/2-.08,Z=D/2-.08,Y=3.9,H=Y+min(X,Z)*.235;
   const rx=max(0,X-Z),rz=max(0,Z-X);
   box(roof,wood,0,3.72,0,X*2,.11,Z*2);
   box(roof,trim,0,3.83,0,X*2+.04,.16,Z*2+.04);
   const corners=[[-1,1],[1,1],[1,-1],[-1,-1]];
   for(let i=0;i<4;i++){
     const [u,v]=corners[i],[j,k]=corners[(i+1)%4];
     const p=[u*X,Y,v*Z],q=[j*X,Y,k*Z],r=[j*rx,H,k*rz],t=[u*rx,H,v*rz];
     const triangle=r[0]===t[0]&&r[2]===t[2];
     const face=new T.BufferGeometry();
     face.setAttribute('position',new T.Float32BufferAttribute([...p,...q,...r,...t],3));
     face.setIndex(triangle?[0,1,2]:[0,1,2,0,2,3]);face.computeVertexNormals();
     put(roof,face,shell);
     rod(roof,metal,p,t,.055);
     const n=i%2?Z:X,step=i%2?rz:rx;
     for(let c=-n+.38;c<n-.18;c+=.4){
       const f=max(0,abs(c)-step)/(n-step);
       const top=H-(H-Y)*f;
       if(i%2)rod(roof,metal,[u*X,Y,c],[u*(rx+(X-rx)*f),top,c],.014);
       else rod(roof,metal,[c,Y,v*Z],[c,top,v*(rz+(Z-rz)*f)],.014)
     }
   }
   if(rx||rz)rod(roof,metal,[-rx,H,-rz],[rx,H,rz],.058);
   return {floor,hall,roof,bay,above,below,marks,lowMarks}
 }
 // Low stone plinths, slender facade fins and transparent wind screens.
 const edge=a-.95,back=-b+1.06;
 const sharedHeight=kind==='dune'?3.1:3.65;
 for(const side of [-1,1]){
   const x=side*edge;
   box(hall,sand,x,.225,-.53*b,.38,.45,b*.67);
   box(hall,glass,x,sharedHeight/2+.18,-.53*b,.07,sharedHeight-.22,b*.67);
   for(let i=0;i<=Math.floor(b*2.3);i++){
     const z=-.85*b+i*.28;
     box(hall,i%3?wood:oak,x,sharedHeight/2+.16,z,.235,sharedHeight,.082,side*.24)
   }
   bench(hall,side*(edge-.83),0,-.12*b,min(b*.58,3.5),-side*pi/2);
   if(a>8.3)bench(hall,side*(a-3.6),0,back+1.16,3.1);
 }
 for(let i=0,n=Math.ceil(2*edge/1.42);i<=n;i++){
   const x=-edge+i*2*edge/n;
   box(hall,bronze,x,1.77,back,.06,3.55,.08);
   if(i<n)box(hall,glass,x+edge/n,1.76,back,2*edge/n-.055,3.46,.04)
 }
 box(hall,wood,0,3.55,back,2*edge+.09,.18,.22);
 // Hanging wayfinding follows the architecture. Both approaches stay open.
 const front=b*.64,signHeight=kind==='dune'?3.24:3.58;
 sign(roof,name,0,signHeight,front,min(6.9,a*.91),.76);
 // Model the roof as joined, edged panels with a contrasting soffit.
 function skin(surface,nu=38,nv=22){
   sheet(roof,shell,(u,v)=>surface(u,v,0),nu,nv);
   sheet(roof,wood,(u,v)=>surface(u,v,-.18),nu,nv);
   for(const s of [0,1]){
     sheet(roof,shell,(u,v)=>surface(u,s,-v*.195),nu,1);
     sheet(roof,shell,(u,v)=>surface(s,u,-v*.195),nv,1);
     curve(roof,glow,u=>surface(u,s,-.204),.026,nu)
   }
 }
 function branch(x,z,pairs){
   rod(hall,bronze,[x,.1,z],[x,2.54,z],.145);
   box(hall,sand,x,.29,z,.52,.58,.54);
   for(const p of pairs)rod(roof,wood,[x,2.12,z],p,.19,true)
 }
 function hang(x,h){
   rod(roof,bronze,[x,signHeight+.32,front],[x,h-.18,front],.035)
 }
 if(kind==='dune'){
   // Rolled leading edge and a diagonal fold, like wind over a dune.
   function wave(x,z){
     return 4.87+.36*max(0,-z)+.52*sin(x*3-.65)+.43*x+.52*z+.36*cos(x*2.8)*z
   }
   const panel=(u,v,dy)=>{
     const x=u*2-1,z=v*2-1;
     return [x*a*(1-.065*z*z),wave(x,z)+dy,b*z*(1-.088*x*x)]
   };
   skin(panel);
   for(let i=1;i<9;i++)curve(roof,white,v=>panel(i/9,v,.008),.021);
   for(let i=1;i<27;i++)curve(roof,i%3?warm:oak,v=>panel(i/27,v,-.22),i%3?.043:.077);
   for(const side of [-1,1])for(const z of [-.62,.49]){
     const u=side===1?.87:.13;
     branch(side*(a-1.58),z*b,[panel(u,(z+.65)/2,-.24),panel(u,(z+1.32)/2,-.24),panel(u-side*.18,(z+1)/2,-.23)])
   }
   for(const x of [-1.83,1.83])hang(x,wave(x/a,.64))
 }else if(kind==='tide'){
   // Outward-curving paired wings and a continuous shallow glass ridge.
   const ridge=min(1.45,a*.14);
   function wing(s,u,v,dy){
     const z=v*2-1,x=ridge+(a-ridge)*u;
     const h=5.14+1.38*sin(u*pi*1.18)+.74*u+.95*z*z+.74*z+.52*s*z*u;
     return [s*x*(1-.075*z*z*u),h+dy,b*z*(1-.18*u*u)]
   }
   for(const side of [-1,1]){
     skin((u,v,y)=>wing(side,u,v,y));
     for(let i=1;i<10;i++)curve(roof,white,t=>wing(side,t,i/10,.01),.025);
     for(let i=0;i<23;i++){
       const v=.015+.97*i/22;
       curve(roof,i%2?oak:warm,t=>wing(side,t,v,-.221),i%2?.05:.088)
     }
     for(const z of [-.65,0,.62]){
       const v=(z+1)/2,x=max(4.35,a*.68);
       branch(side*x,b*z,[wing(side,.22,v,-.21),wing(side,.83,v,-.21),wing(side,.56,v+.127,-.21),wing(side,.56,v-.127,-.21)])
     }
     // A more substantial glazed room at the back of each broad wing.
     if(a>8)for(let k=0;k<3;k++){
       box(hall,glass,side*(a-2.5-k*1.13),1.68,-b*.34,1.09,3.3,.07);
       box(hall,bronze,side*(a-2.5-k*1.13-.55),1.68,-b*.34,.07,3.36,.11)
     }
   }
   const ridgepoint=(u,v)=>{
     const [,,z]=wing(1,0,v,0);
     return [(2*u-1)*ridge,wing(1,0,v,0)[1]+.24*sin(pi*u),z]
   };
   sheet(roof,glass,ridgepoint,12,30);
   for(let i=0;i<=12;i++)curve(roof,white,u=>ridgepoint(u,i/12),.052,10);
   for(const x of [-1.83,1.83])hang(x,wing(1,(1.83-ridge)/(a-ridge),.82,0)[1])
 }else{
   // Overlapping fluted crowns. Each grows from a timber fan, with an
   // open circular lantern over its centre.
   function crown(x,z,rx,rz,h,tilt,leaves){
     const surface=(u,v,dy=0)=>{
       const theta=2*pi*u,rad=.082+.918*v;
       const flare=1+.035*sin(leaves*theta)*v**2;
       return [x+rx*rad*cos(theta)*flare,h+1.7*Math.sqrt(rad)+.22*v**2*sin(leaves*theta)+tilt*rad*sin(theta)+dy,
         z+rz*rad*sin(theta)*flare]
     };
     sheet(roof,shell,(u,v)=>surface(u,v),leaves*8,15);
     sheet(roof,wood,(u,v)=>surface(u,v,-.16),leaves*8,12);
     for(const f of [0,1]){
       sheet(roof,white,(u,v)=>surface(u,f,-.18*v),leaves*8,1);
       curve(roof,glow,u=>surface(u,f,-.185),.034,leaves*8)
     }
     for(let i=0;i<leaves*2;i++){
       const u=i/(leaves*2);
       curve(roof,i%2?oak:warm,v=>surface(u,v,-.19),.079,13);
       if(i%2===0)curve(roof,white,v=>surface(u,v,.018),.029,18)
     }
   }
   const px=max(4.42,a*.52),pz=b*.255;
   const midH=7.2;
   for(const s of [-1,1]){
     const h=s<0?4.65:5.48;
     const rx=(a-px)*.96;
     crown(px*s,pz,rx,.704*b,h,s*.72,9);
     crown(px*s,-b*.50,rx,.47*b,h-.46,-.56,8);
     for(const [x,z,y] of [[px*s,pz,h],[px*s,-b*.50,h-.46]]){
       const tips=Array.from({length:6},(_,k)=>[x+cos(k*pi/3)*rx*.3,y+.71,z+sin(k*pi/3)*b*.16]);
       branch(x,z,tips);
       // A post through the open lantern supports the high central crown.
       const r=Math.min(.96,Math.hypot(x/(a*.56),z/(b*.963)));
       const tx=x*.74,tz=z*.60;
       rod(roof,oak,[x,2.33,z],[x,y+.12,z],.14);
       rod(roof,oak,[x,y+.12,z],[tx,midH+1.7*Math.sqrt(.8*r)+.47*tz/(b*.963)-.23,tz],.115)
     }
   }
   crown(0,0,a*.56,b*.963,midH,.47,12);
   for(const s of [-1,1])hang(s*1.83,midH+1.49)
 }
 // The bay is reached from the shared landing, clear of the boarding line.
 if(room){
   const x=4.3+roomWidth/2,z=2.25-room/2,far=2.25-room;
   box(bay,sand,x,-12.18,z,roomWidth,.36,room);
   box(bay,sand,x-.325,-12.18,2.8125,roomWidth+.65,.36,1.125);
   const infill=min(room,5.75);
   box(bay,sand,3.975,-12.18,2.25-infill/2,.65,.36,infill);
   box(bay,sea,x,-10.49,far,roomWidth,3.02,.1);
   box(bay,white,x,-8.98,far,roomWidth,.16,.38);
   box(bay,glow,x,-9.103,far+.155,roomWidth-.2,.04,.06);
   for(const s of [-1,1])box(bay,glass,x+s*(roomWidth/2-.05),-11.47,z,.07,1.06,room);
   for(let i=0;i<=Math.floor(roomWidth);i++)
     box(bay,wood,x-roomWidth*.5+i,-10.5,far+.092,.05,2.89,.09)
 }
 // Sculptures and benches are removable, not part of the access core.
 const colours=[0x1a737d,0x48a39e,0xf1b351,0xdd6345,0x35709a].map(c=>std(c,{metalness:.22,roughness:.29}));
 function sculpture(g,x,y,z,r,kind){
   const base=put(g,new T.CylinderGeometry(.86*r,.94*r,.21,48),white,x,y+.105,z);
   base.receiveShadow=true;
   const art=new T.Group();g.add(art);art.position.set(x,y+.21,z);art.scale.setScalar(r);
   if(kind==='dune'){
     for(let n=-4;n<=4;n++){
       const h=1.35+.62*cos(n*.74+.25),k=n*.175;
       const f=box(art,colours[Math.floor((n+4)/2)],k,h/2,k*k,.11,h,.17);
       f.rotation.x=.21*cos(n*.6)
     }
   }else if(kind==='tide'){
     for(let i=0;i<3;i++){
       const ring=put(art,new T.TorusGeometry(.75,.093,12,64),colours[i*2],.22*(i-1),.78+.36*i,0);
       ring.rotation.set(.3,i*.91-.8,.3)
     }
   }else{
     for(let i=0;i<5;i++){
       const phase=i*2*pi/5;
       curve(art,colours[i],u=>[.65*cos(phase+u*3.8)*sin(pi*u),2.5*u,.65*sin(phase+u*3.8)*sin(pi*u)],.12,24)
     }
   }
 }
 function workTable(g,x,y,z,span){
   // One common table with ends left free, plus two movable stools.
   const w=min(2.32,span-.6);
   box(g,sea,x,y+.696,z,w-.09,.092,.77);
   for(let i=-2;i<=2;i++)box(g,i%2?oak:wood,x,y+.768,z+i*.17,w,.06,.16);
   for(const s of [-1,1]){
     box(g,bronze,x+s*w*.34,y+.34,z,.085,.68,.62);
     const tx=x+s*w*.18,tz=z+s*.72;
     put(g,new T.CylinderGeometry(.24,.23,.082,24),oak,tx,y+.46,tz);
     put(g,new T.CylinderGeometry(.19,.239,.433,24),sea,tx,y+.215,tz)
   }
 }
 function spare(g,guide,x,y,z,w,d,choice,underground=false){
   if(!w||!d)return;
   // Thin inlays follow the exact edges of the strip and the optional bay.
   const band=std(0x59f6d2,{transparent:true,opacity:.37,depthWrite:false});
   box(guide,band,x,y+.034,z,w,.008,d);
   for(const s of [-1,1]){
     box(guide,glow,x+s*(w/2-.033),y+.048,z,.065,.026,d);
     box(guide,glow,x,y+.048,z+s*(d/2-.033),w,.026,.065)
   }
   if(choice==='open')return;
   const art=['art','both','work'].includes(choice),seats=['seat','both'].includes(choice),table=['work','table'].includes(choice);
   if(underground){
     if(art)sculpture(g,x-(seats||table?w*.24:0),y,z,min(.98,d*.29,w*.18),l.belowArt);
     if(table)workTable(g,x+(art?w*.22:0),y,z,w*.46);
     if(seats)bench(g,x+(art?w*.22:0),y,z-d*.24,min(3.7,w*.38))
   }else{
     if(art)sculpture(g,x,y,z-.11*d,min(1.9,w*.302),l.aboveArt);
     if(table)workTable(g,x,y,z+(art?d*.22:0),w);
     if(seats)for(const s of [-1,1])bench(g,x,y,z+s*d*.33,min(3.8,w-.86),s>0?pi:0)
   }
 }
 // Both groups use the entrance's local origin.
 spare(above,marks,W/2,0,0,keep,D,l.above);
 spare(below,lowMarks,4.3+roomWidth/2,-12,2.25-room/2,roomWidth,room,l.below,true);
 return {floor,hall,roof,bay,above,below,marks,lowMarks}
}
