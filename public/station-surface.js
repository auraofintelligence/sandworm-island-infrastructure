import {junner} from './junner-site.js';
import {parking} from './station-parking.js';
import {garden} from './station-trees.js';
import {ferries} from './station-ferries.js';

export function surface(T,g,site,life){
 const one=site==='one', north=site==='north', park=!one, PI=Math.PI;
 const {gum,bed,finish}=garden(T,g,4183);
 let seed=4183;
 const rng=()=> (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
 const C=new T.BoxGeometry(), CY=new T.CylinderGeometry(1,1,1,28);
 const M=(color,opts={})=>new T.MeshStandardMaterial({color,roughness:.76,...opts});
 const stone=M(0xecd5ad),steel=M(0x303a3e,{metalness:.52}),oak=M(0xc98848),beam=M(0x935129), pale=M(0xf7f0de),cloud=M(0xbac2bd),
 glass=M(0x578383,{transparent:true,opacity:.48,metalness:.38,roughness:.11,depthWrite:false}),dark=M(0x17252c), teal=M(0x006374),gold=M(0xe5a138),glow=new T.MeshBasicMaterial({color:0xffe1a0});
 function tex(w,h,fn,repeat=1){
   const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);
   const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=6;
   t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(repeat,repeat);return t;
 }
 function noise(c,w,h,n){
   const d=c.getImageData(0,0,w,h),a=d.data;
   for(let i=0;i<a.length;i+=4){let v=(rng()-.5)*n;for(let k=i;k<i+3;k++)a[k]+=v}
   c.putImageData(d,0,0)
 }
 function surfaceMat(base,strength,paving=false){
  const map=tex(512,512,(c,w,h)=>{
   c.fillStyle=base;c.fillRect(0,0,w,h);
   for(let i=0;i<1800;i++){
    c.fillStyle=i%2?'#33260e03':'#fffced03';c.beginPath();c.arc(rng()*512,rng()*512,rng()*6,0,2*PI);c.fill()
   }
   if(paving)for(let x=0;x<512;x+=64)for(let y=0;y<512;y+=32){
    c.strokeStyle='#56453272';c.lineWidth=.95;c.strokeRect(x+(y%64?32:0),y,64,32)
   }
   noise(c,w,h,strength)
  });
  return M(0xffffff,{map,bumpMap:map,bumpScale:.065})
 }
 const tar=surfaceMat('#484649',44), paving=surfaceMat('#c6b59f',34,true),lawn=surfaceMat('#687833',77),masonry=surfaceMat('#c5b098',52,true);
 const pv=tex(512,512,(c,w,h)=>{
   for(let x=0;x<w;x+=128)for(let y=0;y<h;y+=256){
    c.fillStyle='#a9acaf';c.fillRect(x,y,128,256);
    c.fillStyle=['#1c354f','#193152','#263e5a','#1f365a'][Math.floor(rng()*4)];c.fillRect(x+2,y+2,124,252);
    c.fillStyle='#a6c2de75';for(let i=1;i<8;i++)c.fillRect(x+i*16,y+2,.9,252);
    for(let i=1;i<16;i++)c.fillRect(x+1,y+i*16,125,.9)
   }
   noise(c,w,h,9)
 });
 const solar=M(0xffffff,{map:pv,metalness:.28,roughness:.34});
 function mesh(geo,m,x,y,z){const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;g.add(o);return o}
 function b(m,x,y,z,w,h,d,ry=0,rz=0){
  const mapped=!!m.map;let geo=C;
  if(mapped){geo=C.clone();const uv=geo.attributes.uv;
    for(let i=0;i<24;i++)uv.setXY(i,uv.getX(i)*(i<8?d:w)/5,uv.getY(i)*(i>=8&&i<16?d:h)/5)
  }
  const o=mesh(geo,m,x,y,z);o.scale.set(w,h,d);o.rotation.set(0,ry,rz,'YXZ');return o
 }
 function tube(m,x,y,z,r,h){let o=mesh(CY,m,x,y,z);o.scale.set(r,h,r);return o}
 function link(m,a,q,r){let v=new T.Vector3(...q).sub(new T.Vector3(...a));let o=tube(m,(a[0]+q[0])/2,(a[1]+q[1])/2,(a[2]+q[2])/2,r,v.length());o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o}
 const slab=(m,x1,x2,z1,z2,y=0)=>b(m,(x1+x2)/2,y-.08,(z1+z2)/2,x2-x1,.16,z2-z1);
 function sign(x,y,z,w,h,title,back='#183039',ink='#ffedc6',ry=0){
   const map=tex(1024,144,(c,W,H)=>{c.fillStyle=back;c.fillRect(0,0,W,H);c.fillStyle=ink;c.font='700 94px Arial';c.textAlign='center';c.fillText(title,512,105,955)});
   const o=mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}),x,y,z);o.rotation.y=ry;o.castShadow=false
 }
 const names={one:'ONE MILE',mallon:'MALLON STREET',north:'MALLON STREET'};
 const ground=tex(2048,512,(c,w,h)=>{
   const stops=['#6b432e','#ac784d','#c09469','#937150','#805738','#c69561','#bf8455','#a77749','#755039','#bb8c5c','#c49462','#ae855b','#785439','#5b3a25'];
   let y=0;while(y<h+80){
    c.beginPath();c.moveTo(0,h);let phase=rng()*6,sy=rng()*14+6;
    for(let x=0;x<=w;x+=3)c.lineTo(x,y+14*Math.sin(x*.005+y*.015)+sy*Math.sin(x*.002+phase)+3*Math.cos(x*.025+y*.02)+2*Math.sin(x*.061)+rng()*2);
    c.lineTo(w,h);c.fillStyle=stops[Math.floor(rng()*stops.length)];c.fill();y+=3+rng()*22
   }
   for(let i=0;i<6000;i++){c.fillStyle=i%2?'#ffe9c12a':'#150b0144';c.beginPath();c.ellipse(rng()*w,rng()*h,rng()*7,rng()*2,0,0,2*PI);c.fill()}
   noise(c,w,h,55);
 });
 const earth=M(0xffffff,{map:ground,bumpMap:ground,bumpScale:.23});
 function sand(x1,x2,y1,y2,z1,z2){
   let s=new T.BoxGeometry(x2-x1,y2-y1,z2-z1),p=s.attributes.position,uv=s.attributes.uv;
   for(let i=0;i<24;i++){const ax=i<8?p.getZ(i)+(z2+z1)/2:p.getX(i)+(x2+x1)/2;
   uv.setXY(i,(ax+46)/92,(p.getY(i)+(y1+y2)/2+18)/18)}
   mesh(s,earth,(x1+x2)/2,(y1+y2)/2,(z1+z2)/2)
 }
 // Fill the former tall cavern with soil. Only the stair and lift opening
 // runs from the low platform to the surface.
 function cover(x1,x2,z1,z2){
    sand(x1,x2,-10.45,-3.3,z1,z2);
    sand(x1,x2,-16,-14.69,z1,z2);
 }
 if(site==='junner')return junner({T,g,cover,life,slab,b,link,mesh,sand,lawn,tar,paving,pale,solar,beam,oak,cloud,steel,teal,gold,earth,bed,gum,lamp,rng,sign,tex,noise,finish,M,tube});
 sand(-46,46,-18,-16,-32,32);
 sand(-46,46,-16,-3.3,-32,13);
 cover(-46,46,21,32);
 cover(-46,-9,13,21);cover(5.3,46,13,21);
 for(const x of [-46,45]){
   sand(x,x+1,-14.69,-10.45,13,25.4);sand(x,x+1,-14.69,-10.45,28.94,32)
 }
 const back=park?-32:-5;
 const bankX=one?-32:-46;
 sand(bankX,46,-3.3,-.15,back,14);
 sand(-46,-9,-3.3,-.15,14,32);sand(11,46,-3.3,-.15,14,32);
 sand(-9,11,-3.3,-.15,21,32);
 for(const a of [[bankX,46,back,14],[-46,-9,14,32],[11,46,14,32],[-9,11,21,32]])slab(paving,...a);
 if(one){sand(-6,46,-3.3,-.15,-32,-5);slab(lawn,-6,46,-32,-5)}
 let sea;
 if(!park){
   const right=-6,w=right+46,d=back+32;
   sand(-46,right,-3.3,-2.6,-32,back);sand(-46,-32,-3.3,-2.6,back,14);
   // Taper the shore alongside the turning head. The public jetty meets land at the tip.
   const bank=[[-46,12.2],[-43.8,10],[-40.6,6.7],[-39,4.1],[-37,1.85],[-34.4,-1.54],[-32.5,-5],[-32,-5]];
   const section=(pts,mat,lo,hi,water=false)=>{
    const shape=new T.Shape(pts.map(([x,z])=>new T.Vector2(x,-z)));
    const geo=new T.ExtrudeGeometry(shape,{depth:hi-lo,bevelEnabled:false}),u=geo.attributes.uv,p=geo.attributes.position;
    for(let j=0;j<p.count;j++){
     const x=p.getX(j),z=-p.getY(j);
     if(water)u.setXY(j,(x+46)/w,1-(z+32)/47);
     else if(mat===earth)u.setXY(j,(x-z+56)/92,(lo+p.getZ(j)+18)/18);
     else u.setXY(j,(x+46)/5,(z+32)/5)
    }
    mesh(geo,mat,0,lo,0).rotation.x=-PI/2
   };
   const land=[...bank,[-32,14],[-46,14]];
   section(land,earth,-2.6,-.16);section(land,paving,-.16,0);
   for(let j=1;j<bank.length;j++){
     const [x,z]=bank[j-1],[u,v]=bank[j];
     const theta=Math.atan2(z-v,u-x);
     b(cloud,(x+u)/2,.38,(z+v)/2,Math.hypot(x-u,z-v),.068,.081,theta);
     tube(steel,x,.25,z,.046,1.14);
   }
   const water=tex(1024,512,(c,W,H)=>{
    const gr=c.createLinearGradient(0,0,0,H);['#06405c','#08617a','#098f99','#4badab','#8fc6a8'].forEach((v,i)=>gr.addColorStop(i/4,v));c.fillStyle=gr;c.fillRect(0,0,W,H);
    for(let i=0;i<21500;i++){let x=rng()*W,y=rng()*H;c.fillStyle=i%3?'#011f390e':rng()>.97?'#eeffffb9':'#edffff28';c.fillRect(x,y,rng()*13,.5+rng()*1.45)}noise(c,W,H,15)
   });
   const ripple=tex(512,512,(c,W,H)=>{c.fillStyle='#777';c.fillRect(0,0,W,H);for(let i=0;i<8500;i++){let x=rng()*W,y=rng()*H;c.fillStyle=i%2?'#ffffffe1':'#060606c1';c.fillRect(x,y,rng()*23,rng()*3)}},3);
   sea=ripple;
   const ocean=M(0xffffff,{map:water,metalness:.27,roughness:.18,bumpMap:ripple,bumpScale:.075});
   const wet=[[-46,-32],[right,-32],[right,back],...bank.slice().reverse()];
   section(wet,M(0x0b4a5b,{roughness:.28}),-2.6,-.96);
   section(wet,ocean,-.95,-.92,true);
   const rock=new T.DodecahedronGeometry(1,0),rocks=[M(0x646057),M(0x746558),M(0x96857a),M(0x675e52)];
   for(let j=0;j<2;j++)for(let x=-32.45;x<right-.4;x+=.45){
    if(Math.abs(x+7)<2||Math.abs(x+22)<1.5||Math.abs(x+31.6)<1.25)continue;
    let r=mesh(rock,rocks[Math.floor(rng()*4)],x,-.26-.41*j,back-.12-j*.62);r.scale.set(.44+rng()*.35,.38+rng()*.36,.47+rng()*.36);r.rotation.set(rng(),rng(),rng())
   }
   for(let n=1;n<bank.length;n++)for(let j=0;j<13;j++){
     const [x,z]=bank[n-1],[a,c]=bank[n],t=rng();
     const r=mesh(rock,rocks[Math.floor(rng()*4)],x+t*(a-x)-rng()*.8,-.34-rng()*.48,z+t*(c-z)-.32);
     r.scale.set(.42+rng()*.51,.36+rng()*.28,.47+rng()*.55);r.rotation.set(.21,rng(),.33)
   }
   for(let i=0;i<4;i++)for(let z=-31.7;z<-7.55;z+=.47){
     const r=mesh(rock,rocks[Math.floor(rng()*4)],-6.16-.54*i-.3*Math.cos(z*.36),-.16-i*.21,z);
     r.scale.set(.64+rng()*.53,.42+rng()*.24,.71+rng()*.47);r.rotation.set(.21,rng(),.33)
   }
   ferries(T,g,site,life.vehicle,life.addPerson)
 }
 const people=(x,z,u,v,n=1)=>{for(let i=0;i<n;i++){const dx=n>1?(rng()-.5)*1.5:0,dz=n>1?(rng()-.5)*1.5:0;life.addPerson(g,x+dx,.044,z+dz,u+dx,v+dz,++seed>>>0)}};
 function lamp(x,z){tube(steel,x,2.55,z,.072,5.1);tube(steel,x,.48,z,.13,.95);tube(dark,x,5.1,z,.56,.12);tube(glow,x,5.03,z,.39,.055)}
 function bench(x,z){
   for(let q=-1;q<=1;q+=2)b(steel,x+q*1.1,.28,z,.075,.55,.62);
   for(let j=-2;j<=2;j++)b(oak,x,.54,z+j*.14,2.8,.08,.115);
   for(let j=0;j<3;j++)b(oak,x,.71+.15*j,z-.32,2.8,.12,.055);
 }
 function gardenBed(x,z,rx,rz){
   let pot=tube(masonry,x,.03,z,1,.19);pot.scale.set(rx,.19,rz);
   bed(x,z,rx*.98,rz*.98,++seed)
 }
 let circulate;
 if(one){
 const road=2;
 slab(tar,one?-24:-46,46,road-4.2,road+4.2,.018);
 const crossing=one?-8:0;
 for(let i=-45;i<46;i+=4.6)if(Math.abs(i-crossing)>3.6&&(!one||i>-23))b(pale,i,.036,road,2.12,.014,.1);
 for(let j=-4;j<=4;j++)b(pale,crossing,.035,road+j*.91,3.5,.018,.47);
 for(let k of [-1,1]){b(gold,crossing,.042,road+k*4.62,3.5,.014,.48);for(const x of [-32,30]){
   if(one&&x<0)continue;
   b(cloud,x<0?(crossing-1.9-46)/2:(crossing+1.9+46)/2,.07,road+4.28*k,x<0?crossing+44.1:44.1-crossing,.13,.19)
 }}
 for(let x of [-12,16,37])lamp(x,road+5.25);
 if(one){
    const capGeo=new T.CylinderGeometry(10.73,10.73,.038,96),uv=capGeo.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*4.2,uv.getY(i)*4.2);
    mesh(capGeo,tar,-29,.012,16);
    mesh(capGeo,tar,-24,.006,3.39).scale.set(.62,1,.52);
    slab(tar,-34,-21,4,16,.022);mesh(capGeo,tar,-27,.009,8.75).scale.set(.83,1,.83);
    for(let j=0;j<20;j++){const a=j*.155+.09;b(cloud,-29+10.8*Math.cos(a),.065,16+10.8*Math.sin(a),.29,.13,1.8,-a)}
    slab(paving,-6,46,-5,-2.2,.025);
    for(let x=9;x<45;x+=4)tube(steel,x,.57,-3,.095,1.12)
    b(pale,27,2.15,-19,20,4.3,11);b(glass,27,2,-13.42,18.8,3.6,.1);
    b(pale,27,4.5,-18,22,.3,15);b(solar,27,4.71,-19,16,.14,8);
    for(let x=18;x<38;x+=3)b(cloud,x,2.2,-11,.14,4.4,.14);
    sign(27,3.75,-10.54,6,.76,'LITTLE SHIP CLUB');
    people(4,-4,32,-4,3);people(-20,-3.6,-8,-3.6,2);
 }

 // Street furniture and the station approaches
 if(one){
   gum(-14,-4,10,91);
   for(const x of [-19,-26]){
    b(steel,x,2.56,-3.6,5.2,.14,1.93);
    for(let u of [-2.45,2.45])b(steel,x+u,1.27,-4.22,.115,2.54,.115);
    for(let i=-15;i<=15;i++)b(i%6?steel:teal,x+.15*i,1.43,-4.2,.065,1.89,.063);
    b(cloud,x,.49,-3.66,4.8,.115,.5);sign(x,2.19,-4.12,3.5,.53,'TRANSLink','#963b30','#ffffff')
   }
   slab(tar,-4,7,-7.8,-2.16,.041);
   for(let i=0;i<4;i++){
    let car=life.vehicle(g,i===3?'suv':'car',[8,12,23,4][i]);car.userData.dynamic=false;car.rotation.y=-PI/2;car.position.set(-2.67+i*2.78,.059,-5.03);
    b(pale,-3.95+i*2.78,.06,-4.95,.075,.018,5.24)
   }
 }
 }else{
   circulate=parking({T,g,north,life,slab,b,link,mesh,sand,lawn,tar,paving,pale,solar,beam,oak,cloud,steel,teal,gold,earth,bed,gum,lamp,rng,people});
 }
 // Lift lantern and balustrades along the station void
 for(let x of [1.25,4.75])for(let z of [15.45,18.65])b(steel,x,1.97,z,.13,3.94,.13);
 b(glass,3,1.9,18.68,3.46,3.8,.055);b(glass,3,1.9,15.45,3.46,3.8,.055);b(steel,3,3.92,17,3.8,.21,3.55);
 for(const x of [1.25,4.75])b(glass,x,1.94,17,.055,3.8,3.24);
 slab(paving,5,11,14,21,.009);
 for(let z of [14.14,20.92]){
   b(glass,-2,.56,z,13.9,1.12,.05);b(steel,-2,1.14,z,14.1,.07,.088)
 }
 const base=g;
 const options=[];
 for(let design=0;design<3;design++){
  g=new T.Group();g.name=['Shelter','Verandah','Market'][design];options.push(g);
 const L=one?11.4:14,depth=one?9.5:11.8,mid=one?17.7:18.55;
 const roof=x=>design===1?5.08+.28*x/L:design===2?4.84+2.24*Math.sin(Math.PI*(x/L+1))**2:one?4.48+1.45*(x/L)**2+.32*x/L:4.85+Math.abs(x/L)*2.16;
 const N=design===2?56:28;
 for(let j=0;j<N;j++){
   let a=L*(2*j/N-1),q=a+2*L/N,x=(a+q)/2,Y=(roof(a)+roof(q))/2,slope=Math.atan2(roof(q)-roof(a),q-a),w=(q-a)/Math.cos(slope)+.025;
   b(oak,x,Y,mid,w,.31,depth+2.1,0,slope);
   b(design===1?pale:design===2?solar:park?pale:solar,x,Y+.24,mid,w,.155,depth+2,0,slope);
   for(let k of [-1,1]){
    b(beam,x,Y-.31,mid+k*depth*.46,w,.36,.26,0,slope);
    b(glow,x,Y-.18,mid+k*(depth*.5+.95),w,.066,.107,0,slope);
    b(pale,x,Y+.28,mid+k*(depth*.5+1.04),w,.09,.13,0,slope)
   }
   b(beam,x,Y-.24,mid,.12,.3,depth+1.8);
   if(j%2===0||j===N-1){
    for(let k of [-1,1]){
     let z=mid+k*(depth/2-.99);
     if(Math.abs(x)>3.2&&(design!==1||Math.abs(x)>8.1))b(glass,x,(Y-.43)/2,z,(q-a)*2-.12,Y-.45,.06);
     if(Math.abs(a)>2.8&&design!==1)b(steel,a,(roof(a)-.23)/2,z,.1,roof(a)-.23,.11)
    }
   }
 }
 for(let k of [-1,1]){
   for(let v of [-1,1]){
     let x=k*(L-1.75),z=mid+v*(depth/2-.65);
     tube(design===1?teal:oak,x,2.15,z,.21,4.3);
     for(let e of [-1,1])link(oak,[x,1.52,z],[x+e*1.6,roof(x+e*1.6)-.28,z],.165)
   }
   for(let i=0;i<18;i++)b(design===1?teal:oak,k*(L-1),roof(L-1)*.45,mid-3.25+i*.37,.26,roof(L-1)*.9,.091);
 }
 let face=mid+depth/2-.77;
 const sx=one?4.5:6.4;
 b(design===2?beam:masonry,sx,2.22,face,one?6.35:9,4.44,.43);
 sign(sx,3.02,face+.23,one?5.25:8,1.08,names[site],'#f1d6a4','#241c17');
 sign(sx,2.54,mid-depth/2+.66,one?5.25:8,.86,names[site],'#17414b','#ffeed1',PI);
 for(let i=0;i<8;i++)b(oak,-6.5+i*.57,3.62,face-.14,.078,1.35,.21);

  if(design===1){
    // A light, deep verandah carries a covered path to the crossing.
    b(steel,0,4.3,mid,2*L+.4,.26,depth+6);
    for(let k of [-1,1]){
      b(pale,0,4.48,mid+k*(depth/2+2.1),2*L+.6,.16,1.98);
      for(let x=-L+.3;x<L;x+=.38)b(oak,x,4.08,mid+k*(depth/2+1.55),.115,.28,3.02);
      for(let x of [-L+.84,-L/2,L/2,L-.84]){tube(teal,x,2,mid+k*(depth/2+2.5),.137,4);tube(stone,x,.4,mid+k*(depth/2+2.5),.2,.8)}
      b(beam,0,4.04,mid+k*(depth/2+2.94),2*L+.4,.32,.17)
    }
    const stop=one?7:north?-88.5:-47.3,start=one?10.6:9.8,walk=one?-8:0;
    b(solar,walk,3.6,(stop+start)/2,4.3,.2,start-stop+.4,0,-.061);
    for(let k of [-1,1])for(let z=stop+.35;z<start;z+=3.75)tube(teal,walk+k*1.82,1.78,z,.105,3.56);
    b(solar,0,5.36,mid,L*1.71,.14,depth*.65,0,.28/L);
    for(let x of [-L+2.3,L-2.3])bench(x,mid+depth/2+1.5)
  }
  if(design===2){
    // Removable shopfronts and counters fit alongside the fixed entrance.
    const w=one?3.85:5.8;
    for(let k of [-1,1]){
     const x=k*(L-w*.5-1.2),z=face+.84;
     b(beam,x,1.58,z,w,3.16,1.36);
     b(dark,x,1.94,z+.7,w-.23,1.92,.11);
     b(oak,x,1.01,z+.82,w+.22,.15,.86);
     b(pale,x,3.32,z+.07,w+.37,.21,2.67);
     sign(x,2.83,z+.81,w-.19,.53,k<0?'ISLAND CAFÉ':'LOCAL GIFTS','#18424a','#ffe1a1');
     for(let n=-4;n<=4;n++){
      tube(n%2?gold:teal,x+n*w/12,1.23,z+.92,.09,.29);
      b(oak,x+n*w/11,.48,z+.71,.055,.94,.12)
     }
     for(let i=-6;i<=6;i++){
      let m=i%2?pale:k<0?teal:beam;
      b(m,x+i*w/13,2.58,z+1.35,w/13+.01,.072,1.23).rotation.x=.24;
      b(m,x+i*w/13,2.32,z+1.94,w/13+.01,.24,.052)
     }
    }
    for(let x of [-L/2,L/2])for(let n=0;n<9;n++)b(oak,x+(n-4)*.59,4.58,face+.17,.11,1.82,.14);
  }
  base.add(g)
 }
 g=base;g.userData.options=options;
 for(let k of [-1,1]){
   bench(k*(10),26);
   for(let j=0;j<3;j++){let x=(park?14:17)+9*j;
    if(x>44||park)continue;
    if(one&&k<0)continue;
    gardenBed(k*x,28,3.85,2.26);gum(k*x,28,rng()*4+5,++seed)
   }
   if(one&&k>0)people(12,9.76,33,9.76,2);
 }
 if(one)for(const [x,z,h] of [[-43,15,7],[-42,26,10],[-36,29,7],[-19,27,9],[-15,14,10],[12,-11,9],[2,-12,11],[41,-6,10],[12,-26,14],[39,-26,11],[35,15,10],[26,19,7],[44,19,9],[41,9,7],[4,-26,8],[18,13,6],[42,-18,8]]){
  gum(x,z,h,++seed);gardenBed(x,z,2.15,1.4)
 }
 if(one){
   // An open sight line along the crossing and a dense belt of coastal planting behind the entrance.
   slab(lawn,13,46,11.4,31.93,.021);
   slab(lawn,-45.95,-40,14.08,31.95,.021);
   slab(paving,13,45.95,22,24.4,.051);
   slab(paving,21,23.5,11.4,24.4,.055);
   for(const [x,z,rx,rz] of [[16.2,17,3.1,4],[27.8,16.6,3.8,4.4],[35.4,16.4,4.3,4.7],[42.9,16.8,2.9,5.1],[21.2,28.1,4.4,2.7],[30.5,28,4.3,2.9],[41,27.9,4.9,3.3],[-42.9,21,2.5,5.7],[12,-24,3.2,4.8],[39.9,-26,4.3,3.9],[-1,-22,4.3,6]]){
    bed(x,z,rx,rz,++seed)
   }
   for(let [x,z,h] of [[18,19,9.4],[29,13.3,8],[31,18,12.2],[37,13,12],[40,20,7.7],[39,26,9],[23.4,28,7],[32,29,10.5],[-34,30,6],[9,-29,10],[.8,-24,8.6],[9,-16,6],[39,-12,9],[40,-21,9]])gum(x,z,h,++seed);
   for(const x of [17,28,34,40])bench(x,21.48);
   people(14,23.34,42,23.34,3);
   lamp(15,24.9);lamp(32,24.9);
   // Vertical fins, a veranda and tables on the club side of Yabby Street.
   for(let x=18.9;x<36;x+=1.52)b(steel,x,2,-13.32,.068,3.86,.085);
   for(let x=18;x<=36;x+=4.5){
     tube(oak,x,.82,-11.85,.63,.11);tube(steel,x,.4,-11.85,.065,.8);
     for(const u of [-1,1]){tube(steel,x+u*.96,.205,-11.85,.071,.41);tube(oak,x+u*.96,.46,-11.85,.24,.108)}
   }
   b(beam,27,4.27,-10.74,21.8,.26,.18);
   for(let i=0;i<4;i++)b(cloud,28,.05+i*.035,-9.82-i*.26,6,.11,.27);
   const points=[[-15,-5.45],[-29,-5.55]];
   for(const [x,z] of points)for(let j=0;j<7;j++){
     const o=mesh(new T.DodecahedronGeometry(.46+rng()*.4,0),cloud,x+rng()*.5,-.48,z+rng()*1.4);
     o.rotation.set(rng(),rng(),rng())
   }
 }
 for(let i=one?-4:-1;i<=(one?4:1);i++)gardenBed(9.5*i,30.62,4.45,1.07);
 people(-10.8,26.1,9.8,26.1,4);people(-9,28.3,7,28.3,2);people(-7.5,11,8,11,3);
 people(-6,25.7,-6,25.7,2);
 for(let k of [-1,1])for(let i=0;i<4;i++)tube(steel,k*(5.3+i*1.16),.5,29,.071,1);
 finish();
 const traffic=[];
 if(one){
   const pts=[[54,4],[0,4],[-15,4],[-22.5,7.3],[-23,15],[-24,19],[-29,22],[-34,20],[-35.6,15],[-33,9],[-29,4],[-22,.55],[-13,.06],[0,.06],[54,.06]];
   const curve=new T.CatmullRomCurve3(pts.map(([x,z])=>new T.Vector3(x,.06,z)));
   const len=curve.getLength();
   for(const [type,offset] of [['bus',.148],['car',.363],['suv',.77]]){
    const car=life.vehicle(g,type,++seed);
    traffic.push(t=>{
     let s=(t*4.25/len+offset)%1,p=curve.getPointAt(s),v=curve.getTangentAt(s);
     car.position.copy(p);car.rotation.y=-Math.atan2(v.z,v.x);car.visible=Math.abs(p.x)<(type==='bus'?40:43.5)
    })
   }
 }else return circulate;
 return t=>{if(sea){sea.offset.x=t*.012;sea.offset.y=t*.019}for(let update of traffic)update(t)}
}