import {junner} from './junner-site.js?v=pods';
import {parking} from './station-parking.js?v=axis';
import {soil} from './station-north.js';
import {garden} from './station-trees.js';
import {oneMile} from './one-site.js';

export function surface(T,g,site,life,station,buildOneScenery){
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
 // A ground study can supply its own entrance, terrain and registration.
 // Share the site builder, fittings and materials with the station viewer.
 if(one&&buildOneScenery)return buildOneScenery(oneMile,{T,g,life,b,link,mesh,lawn,tar,paving,pale,solar,beam,oak,cloud,steel,teal,gold,bed,gum,lamp,rng,sign,tex,noise,M,tube,slab,earth,sand,finish,
   shelterRoof,glass,glow,masonry,dark,bench});
 if(site==='junner')return junner({T,g,cover,life,slab,b,link,mesh,sand,lawn,tar,paving,pale,solar,beam,oak,cloud,steel,teal,gold,earth,bed,gum,lamp,rng,sign,tex,noise,finish,M,tube});
 if(north){
   // The angled bores cross several parking blocks. Cut their shared
   // underground layer once in parking(), leaving the well open above.
   for(const a of [[-46,46,-32,13],[-46,46,21,32],[-46,-9,13,21],[5.3,46,13,21]]){
     sand(a[0],a[1],soil.roof,-3.3,a[2],a[3])
   }
 }else{
   sand(-46,46,-18,-16,-32,32);
   sand(-46,46,-16,-3.3,-32,13);
   cover(-46,46,21,32);
   cover(-46,-9,13,21);cover(5.3,46,13,21);
   for(const x of [-46,45]){
     sand(x,x+1,-14.69,-10.45,13,25.4);sand(x,x+1,-14.69,-10.45,28.94,32)
   }
 }
 if(park){
    sand(-46,46,-3.3,-.15,-32,14);
    sand(-46,-9,-3.3,-.15,14,32);sand(11,46,-3.3,-.15,14,32);
    sand(-9,11,-3.3,-.15,21,32);
    for(const a of [[-46,46,-32,14],[-46,-9,14,32],[11,46,14,32],[-9,11,21,32]])slab(paving,...a);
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
 const circulate=one?oneMile({T,g,life,b,link,mesh,lawn,tar,paving,pale,solar,beam,oak,cloud,steel,teal,gold,bed,gum,lamp,rng,sign,tex,noise,M,tube,people,slab,earth,sand}):
 parking({T,g,north,station,life,slab,b,link,mesh,sand,lawn,tar,paving,pale,solar,beam,oak,cloud,steel,teal,gold,earth,bed,gum,lamp,rng,people});
 // Lift lantern and balustrades along the station void
 for(let x of [1.25,4.75])for(let z of [15.45,18.65])b(steel,x,1.97,z,.13,3.94,.13);
 b(glass,3,1.9,18.68,3.46,3.8,.055);b(glass,3,1.9,15.45,3.46,3.8,.055);b(steel,3,3.92,17,3.8,.21,3.55);
 for(const x of [1.25,4.75])b(glass,x,1.94,17,.055,3.8,3.24);
 slab(paving,5,11,14,21,.009);
 for(let z of [14.14,20.92]){
   b(glass,-2,.56,z,13.9,1.12,.05);b(steel,-2,1.14,z,14.1,.07,.088)
 }
 // The registered One Mile study uses the same Shelter profile, beams
 // and solar skin. Its glazing and posts follow the smaller site plan.
 function shelterRoof(L,depth,mid,design=0,baseHeight=4.48,rise=1,glazing=true){
 const roof=x=>design===1?5.08+.28*x/L:design===2?4.84+2.24*Math.sin(Math.PI*(x/L+1))**2:one?baseHeight+rise*(1.45*(x/L)**2+.32*x/L):4.85+Math.abs(x/L)*2.16;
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
   if(glazing&&(j%2===0||j===N-1)){
    for(let k of [-1,1]){
     let z=mid+k*(depth/2-.99);
     if(Math.abs(x)>3.2&&(design!==1||Math.abs(x)>8.1))b(glass,x,(Y-.43)/2,z,(q-a)*2-.12,Y-.45,.06);
     if(Math.abs(a)>2.8&&design!==1)b(steel,a,(roof(a)-.23)/2,z,.1,roof(a)-.23,.11)
    }
   }
 }
 return roof;
 }
 const base=g;
 const options=[];
 for(let design=0;design<3;design++){
  g=new T.Group();g.name=['Shelter','Verandah','Market'][design];options.push(g);
 const L=one?11.4:14,depth=one?9.5:11.8,mid=one?17.7:18.55;
 const roof=shelterRoof(L,depth,mid,design);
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
    const stop=one?7:north?-88.5:-47.3,start=one?10.6:9.8,walk=one?-5.4:0;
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
 for(const k of [-1,1])bench(k*10,26);
 if(park)for(let i=-1;i<=1;i++)gardenBed(9.5*i,30.62,4.45,1.07);
 people(-10.8,26.1,9.8,26.1,4);
 if(park)people(-9,28.3,7,28.3,2);
 people(-7.5,11,8,11,3);
 people(-6,25.7,-6,25.7,2);
 if(park)for(let k of [-1,1])for(let i=0;i<4;i++)tube(steel,k*(5.3+i*1.16),.5,29,.071,1);
 finish();
 return circulate;
}
