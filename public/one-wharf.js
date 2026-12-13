// Coordinates come from the same north-up One Mile aerial as the club grounds.
// East and west are separate landings. Neither carries the passenger ferry.
export function oneWharf({T,g,life,at,M,pale,steel,teal,gold,cloud,oak}){
 const sea=-.92, deckY=sea+.56;
 const alloy=M(0xb3c3c7,{metalness:.54,roughness:.31}), rub=M(0x242b32),navy=M(0x17365a);
 const gel=M(0xfffdf2,{roughness:.28}), glass=M(0x173543,{metalness:.32,roughness:.15}), safety=M(0xf55a29);
 const plank=[0xccbead,0xd4c7b5,0xc6b9a7,0xcbbda9].map(col=>M(col));
 const cube=new T.BoxGeometry(), pole=new T.CylinderGeometry(1,1,1,8),Y=new T.Vector3(0,1,0);
 const ring=new T.TorusGeometry(.275,.065,7,22);
 function frame(name,parent,x,y,z,yaw=0){
   const a=new T.Group();a.name=name;a.position.set(x,y,z);a.rotation.y=yaw;parent.add(a);return a;
 }
 function obj(a,geo,m,x,y,z){
   const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;a.add(o);return o;
 }
 function block(a,m,x,y,z,l,h,w){
   const o=obj(a,cube,m,x,y,z);o.scale.set(l,h,w);return o;
 }
 function pin(a,m,x,z,r,lo,hi){obj(a,pole,m,x,(lo+hi)/2,z).scale.set(r,hi-lo,r)}
 function bar(a,m,r,x,y,z,X,H,Z){
   const dir=new T.Vector3(X-x,H-y,Z-z),o=obj(a,pole,m,(x+X)/2,(y+H)/2,(z+Z)/2);
   o.scale.set(r,dir.length(),r);o.quaternion.setFromUnitVectors(Y,dir.normalize());
 }
 function cleat(a,x,z){
   block(a,alloy,x,.019,z,.26,.038,.103);
   for(const s of [-1,1])pin(a,alloy,x+s*.067,z,.028,.03,.128);
   block(a,alloy,x,.115,z,.35,.043,.052);
 }
 function dock(name,start,end,w,floating){
   const [x,z]=at(...start),[X,Z]=at(...end),L=Math.hypot(X-x,Z-z);
   const a=frame(name,g,x,floating?deckY:.09,z,Math.atan2(z-Z,X-x));
   const n=Math.ceil(L/.175);
   block(a,steel,L/2,-.15,0,L,.20,w);
   for(let i=0;i<n;i++)block(a,plank[(i*i+3*i+(i>>2))%4],L*(i+.5)/n,-.032,0,L/n-.009,.064,w-.05);
   for(const s of [-1,1]){
     const edge=w*.5*s;
     block(a,cloud,L/2,-.07,edge,L,.147,.074);
     block(a,rub,L/2,-.137,edge*1.05,L,.128,.073);
     for(let t=.55;t<L;t+=3.1)cleat(a,t,edge*.85);
     for(let t=.48;t<L;t+=floating?7.92:3.4){
       const u=edge*.74;
       pin(a,rub,t,u,.124,-1.86,.51);
       pin(a,pale,t,u,.131,.48,.67);
       block(a,alloy,t,.05,u,.37,.1,.37);
     }
   }
   if(floating){
     for(let i=0;i<8;i++)block(a,rub,(i+.5)*L/8,-.457,0,L/8-.08,.547,w-.14);
     for(const u of [2.6,27.8]){
       block(a,pale,u,.37,.43,.26,.74,.33);
       block(a,teal,u,.75,.43,.29,.07,.36);
       block(a,steel,u,.55,.606,.19,.16,.03);
     }
     const x=10.25;
     pin(a,alloy,x,.73,.041,0,1.14);
     obj(a,ring,safety,x,.74,.80);
     for(const s of [-1,1])block(a,pale,x+s*.271,.74,.80,.151,.097,.135);
     life.addPerson(a,2,.018,-.18,27.8,-.18,470);
   }
   return a;
 }
 function gangway(a,t,shore,w,side){
   const [x,z]=at(...shore),p=a.localToWorld(new T.Vector3(t,0,side));
   const L=Math.hypot(x-p.x,z-p.z),rise=.105-p.y;
   const b=frame('Club access',g,p.x,p.y,p.z,Math.atan2(p.z-z,x-p.x));
   block(b,cloud,L/2,rise/2-.086,0,Math.hypot(L,rise),.162,w).rotation.z=Math.atan2(rise,L);
   const n=Math.ceil(L/1.82);
   for(const s of [-1,1]){
     const v=s*(w/2-.046);
     for(let i=0;i<=n;i++){
       const t=i/n,h=t*rise;
       pin(b,alloy,t*L,v,.038,h-.135,h+.97);
       if(i<n)bar(b,alloy,.021,t*L,h,v,(i+1)*L/n,(i+1)*rise/n+.94,v);
     }
     for(const y of [.45,.97])bar(b,alloy,.035,0,y,v,L,y+rise,v);
     bar(b,alloy,.079,0,-.084,v,L,rise-.084,v);
   }
 }
 // A line of sections from the transom to the bow. The outer boats sit
 // alongside the floating pontoon, with the tenders inside the sheltered edge.
 function loft(a,m,rows){
   const rings=rows.map(([y,l,r,w])=>[
     [l,y,w*.77],[l+.15,y,w*.96],[l+(r-l)*.45,y,w],[l+(r-l)*.7,y,w*.86],
     [l+(r-l)*.88,y,w*.54],[r,y,.055*w],[r,y,-.055*w],[l+(r-l)*.88,y,-w*.54],
     [l+(r-l)*.7,y,-w*.86],[l+(r-l)*.45,y,-w],[l+.15,y,-w*.96],[l,y,-w*.77]
   ]);
   const v=[];
   for(let i=0;i<12;i++){
     const j=(i+1)%12;
     for(let k=1;k<rows.length;k++){
       const A=rings[k-1],B=rings[k];
       v.push(...A[i],...A[j],...B[i],...A[j],...B[j],...B[i]);
     }
     const top=rings[rings.length-1],low=rings[0];
     if(i&&j)v.push(...top[0],...top[i],...top[j],...low[0],...low[j],...low[i]);
   }
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.computeVertexNormals();
   obj(a,geo,m,0,0,0);
 }
 function cruiser(a,x,fly){
   const v=frame('Motor cruiser',a,x,sea-deckY,-3.12,Math.PI);
   v.scale.setScalar(fly?1:.91);
   loft(v,navy,[[-.34,-4.8,4.5,1],[.16,-5.19,5.25,1.51]]);
   loft(v,gel,[[.16,-5.19,5.25,1.51],[.94,-5.24,5.71,1.79]]);
   loft(v,rub,[[.94,-5.25,5.72,1.81],[1,-5.25,5.72,1.81]]);
   loft(v,gel,[[1,-5.24,5.71,1.79],[1.075,-5.24,5.71,1.79]]);
   block(v,oak,-5.48,.49,0,.63,.095,2.66);
   block(v,cloud,-3.71,1.088,0,2.4,.034,2.71);
   block(v,gel,-4.69,1.30,0,.46,.44,2.64);
   block(v,gel,-.61,1.33,0,4.61,.52,2.84);
   loft(v,gel,[[1.074,-1.5,4.05,1.37],[1.67,-1.5,3.51,1.31]]);
   block(v,glass,-.78,2.06,0,4.21,1.02,2.73);
   block(v,glass,1.46,2.07,0,.82,1.10,2.67).rotation.z=.53;
   block(v,gel,-.88,2.64,0,5.25,.173,2.98);
   block(v,fly?gel:navy,-3.8,2.56,0,2.02,.11,2.96);
   for(const s of [-1,1]){
     bar(v,alloy,.038,-4.69,1.48,1.25*s,-4.69,2.54,1.25*s);
     for(let i=0;i<4;i++)bar(v,gel,.053,-2.79+i*1.36,1.59,1.375*s,-2.95+i*1.36,2.59,1.375*s);
     const bow=[[-2.5,1.63],[.45,1.64],[2.24,1.43],[4.21,.87],[5.49,.10]];
     for(let i=0;i<bow.length;i++){
       const [u,z]=bow[i];
       pin(v,alloy,u,s*z,.025,1.06,1.70);
       if(i)bar(v,alloy,.031,bow[i-1][0],1.70,bow[i-1][1]*s,u,1.70,s*z);
     }
     for(const u of [-1,.2,1.4])block(v,navy,u,.705,s*(1.7-.042*Math.abs(u+.3)),.48,.15,.06);
   }
   if(fly){
     block(v,gel,-.19,2.96,0,2.57,.49,2.54);
     block(v,glass,.96,3.37,0,.14,.44,2.4).rotation.z=.36;
     for(const s of [-1,1]){
       block(v,glass,-.24,3.34,s*1.15,2.35,.36,.11);
       block(v,navy,-.25,3.45,s*.58,.53,.50,.51);
       for(const u of [-1.29,.87])bar(v,alloy,.035,u,3.06,s*1.11,u-.14,4.19,s*1.11);
     }
     block(v,gel,-.36,4.25,0,2.84,.12,2.48);
   }
   const y=fly?4.3:2.72;
   pin(v,gel,-.81,0,.294,y,y+.32);pin(v,alloy,-1.32,-.27,.03,y,y+1.2);
   block(v,gel,-1.32,y+.73,-.27,.12,.092,1.64);
   for(const u of [-3,-.7,1.63]){
     pin(v,pale,u,1.84,.118,.2,.8);bar(v,alloy,.013,u,.8,1.84,u,1.09,1.67);
   }
   for(const dir of [-1,1])bar(a,cloud,.021,x+dir*3.6,.49,-2.08,x+dir*4.84,.11,-.92);
 }
 function tender(a,x,m,scale=1){
   const v=frame('Tender',a,x,sea-deckY,2.12,Math.PI);v.scale.setScalar(scale);
   loft(v,m,[[-.15,-1.83,1.69,.58],[.41,-1.95,2.14,.86]]);
   loft(v,gel,[[.41,-1.95,2.14,.86],[.48,-1.95,2.14,.86]]);
   loft(v,cloud,[[.48,-1.78,1.84,.74],[.49,-1.78,1.84,.74]]);
   for(const u of [-1.42,-.12,.94])block(v,gel,u,.561,0,.32,.147,u>0?1.11:1.36);
   block(v,steel,-2.07,.24,0,.16,.72,.18);block(v,rub,-2.12,.61,0,.38,.4,.36);
   bar(a,cloud,.015,x-1.89*scale,-.11,2.12,x-2.37,.083,.95);
 }
 const west=dock('Little Ship Club floating pontoon',[701,393],[992,145],2.08,true);
 gangway(west,11.82,[873,397],1.38,1);
 cruiser(west,5.16,false);cruiser(west,19.55,true);
 tender(west,15.61,teal,.87);tender(west,20.18,cloud,.92);
 const east=dock('Little Ship Club inlet jetty',[1159,133],[1356,304],1.64,false);
 gangway(east,2.76,[1140,204],.91,.76);
 gangway(east,11.6,[1204,283],1.19,.76);
 gangway(east,18.64,[1295,350],.87,.76);
 block(east,gold,21.65,.1,.56,.45,.17,.18);
}
