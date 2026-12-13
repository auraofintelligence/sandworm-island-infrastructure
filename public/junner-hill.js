// Context from the furnished Bayly Street aerial, street views and the Queensland
// consultation board. Coordinates use that board's pixels. Heights and building
// details illustrate the slope above the wharf pending surveyed levels.
import {garden} from './station-trees.js';
export function baylyHill({T,g,at,sc,lawn,tar,earth,tex,M,life}){
 const edge=1161+32*sc, top=205;
 const clamp=x=>Math.max(0,Math.min(1,x));
 const ease=x=>{const t=clamp(x);return t*t*(3-2*t)};
 const foot=v=>Math.max(992,1034-.30*(v-top)+.00038*(v-top)**2);
 const bluff=u=>Math.min(385+.35*(u-992),437,437-.9*(u-1210));
 const bayly=u=>232+.23*(u-1011)-.00066*(u-1011)**2;
 // Luke's Open Data Lab panoramas 1 and 3 show a short, abrupt face at
 // the back of the terminal. The road approach is gentler near the roundabout.
 const rock=u=>ease((u-1006)/72);
 const bankWidth=u=>12+1.65*Math.sin(u*.14)+.88*Math.sin(u*.343);
 const lip=u=>bluff(u)-bankWidth(u);
 const grade=(u,v)=>{
  const d=u-foot(v);
  const approach=.42*clamp(d/119)+.58*ease(d/119);
  const shoulder=.35+.65*ease((v-bayly(u)-6)/60);
  const t=clamp((bluff(u)-v)/bankWidth(u));
  const drop=t*.33+ease(t)*.67+.014*Math.sin(24*t)*Math.sin(t*Math.PI);
  const rise=ease((bluff(u)-v)/57);
  return .014+(8.25*approach+.7*ease(d/53)*shoulder)*(rise+(drop-rise)*rock(u));
 };
 const level=(u,v)=>{
  const gradeY=grade(u,v);
  const garage=grade(1044,324);
  const platform=ease((21-Math.abs(u-1044))/11)*ease((33-Math.abs(v-324))/19);
  return gradeY+(garage-gradeY)*platform;
 };
 const xyz=(u,v,h=level(u,v))=>{const [x,z]=at(u,v);return [x,h,z]};
 const put=(p,geo,m,x,y,z)=>{
  const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o
 };
 const cube=new T.BoxGeometry(),pole=new T.CylinderGeometry(1,1,1,9);
 const rect=(parent,m,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>{
  const o=put(parent,cube,m,x,y,z);o.scale.set(w,h,d);o.rotation.set(rx,ry,rz,'YXZ');return o
 };
 function rod(p,m,a,b,r){
  const t=new T.Vector3(...b).sub(new T.Vector3(...a));
  const o=put(p,pole,m,...a.map((val,i)=>(val+b[i])/2));o.scale.set(r,t.length(),r);
  o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),t.normalize());return o;
 }
 function quilt(rows,cols,sample,mat,wall=false,cliff=false){
  const pts=[],uv=[],idx=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
   const [x,y,z]=sample(i/cols,j/rows);
   pts.push(x,y,z);
   if(cliff)uv.push(z/14,y/9);
   else if(wall)uv.push((x-z+46)/92,(y+18)/18);
   else uv.push((x+40)/5,(z+40)/5);
   if(j&&i){
    const k=pts.length/3-1;
    idx.push(k-cols-2,k-1,k,k-cols-2,k,k-cols-1)
   }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(idx);geo.computeVertexNormals();
  if(!wall&&geo.attributes.normal.getY(0)<0){geo.setIndex(idx.reverse());geo.computeVertexNormals()}
  const o=put(g,geo,mat,0,0,0);o.castShadow=wall;
 }
 // The northern and eastern cuts
 // carry the same sand layers as the body of the harbour diorama.
 function surface(s,t){
  let v=top;
  for(let i=0;i<4;i++)v=top+t*(lip(foot(v)+(edge-foot(v))*s)-top);
  return xyz(foot(v)+(edge-foot(v))*s,v)
 }
 quilt(96,220,surface,lawn);
 let seed=575;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const rockMap=tex(1024,768,(c,w,h)=>{
   const stops=['#75442f','#774b35','#a26844','#916142','#925d3d','#b98155','#613f32','#905338'];
   c.fillStyle='#9c6b50';c.fillRect(0,0,w,h);
   for(let j=-30;j<h+20;){
     const v=2+rand()**2*45;
     c.fillStyle=stops[Math.floor(rand()*stops.length)];c.beginPath();
     for(let x=0;x<=w;x+=4)c.lineTo(x,j+4*Math.sin(6.283*x/w)+Math.sin(j*.11)*4*Math.sin(x*.027)+rand()*4);
     c.lineTo(w,j+v+18);c.lineTo(0,j+v+18);c.fill();j+=v
   }
   for(let i=0;i<41000;i++){
     c.fillStyle=rand()>.44?'#28211836':'#facf9933';
     c.fillRect(w*rand(),h*rand(),2+rand()**4*36,.4+rand()*2.8)
   }
 });
 const rockMat=M(0xc6b49e,{map:rockMap,bumpMap:rockMap,bumpScale:.24,roughness:1,side:T.DoubleSide});
 function facePoint(u,t){
   const v=bluff(u)-bankWidth(u)*t,[x,y,z]=xyz(u,v);
   const rough=.13*Math.sin(u*.19+8*t)+.065*Math.sin(u*.41+14*t)+.043*Math.cos(56*t+u*.035);
   return [x+Math.sin(t*Math.PI)*rough,y,z]
 }
 quilt(32,220,(s,t)=>facePoint(992+(edge-992)*s,t),rockMat,false,true);
 quilt(1,32,(s,t)=>{
    const p=facePoint(edge,s);p[2]+=.019;if(!t)p[1]=-3.30;return p
 },Object.assign(earth.clone(),{side:T.DoubleSide}),true);
 // A continuous band at the top and foot with exposed patches in between.
 // Leaf sprays are built in one mesh and remain attached to the changing face.
 const leaves=[],colours=[],leafColour=['#1e4329','#385333','#315232','#58743e','#26432c','#173927','#495e30','#677735'].map(c=>new T.Color(c));
 function spray(x,y,z,r,n){
    const base=leafColour[Math.floor(rand()*leafColour.length)];
    for(let j=0;j<n;j++){
      const az=rand()*6.283,h=rand()-.54,k=Math.sqrt(1-h*h);
      const dir=new T.Vector3(Math.cos(az)*k,h,Math.sin(az)*k);
      const a=new T.Vector3(x,y,z).addScaledVector(dir,r*rand()*.94);
      const l=r*(.14+rand()*.41),b=a.clone().addScaledVector(dir,l*.50);
      const side=new T.Vector3(-dir.z,rand()-.5,dir.x).normalize().multiplyScalar(l*(.15+rand()*.28));
      const c=a.clone().addScaledVector(dir,l);c.y-=l*(.07+rand()*.46);
      const colour=base.clone().multiplyScalar(.58+rand()*.97+.3*h);
      for(const p of [a,b.clone().add(side),c,a,c,b.clone().sub(side)]){
        leaves.push(p.x,p.y,p.z);colours.push(colour.r,colour.g,colour.b)
      }
    }
 }
 for(let j=0;j<650;j++){
   const u=1009+(edge-1011)*rand();
   const t=rand(),patch=Math.cos(u*.118)+Math.cos(.047*u+2.3*t)+Math.sin(9*t+.09*u);
   const opening=Math.pow((u-1155)/27,2)+Math.pow((t-.41)/.29,2);
   if(opening<.93||t>.16&&t<.60&&patch<-.9)continue;
   const [x,y,z]=facePoint(u,t);
   spray(x-.18,y+.18,z,.91+rand()*1.53,60);
 }
 for(let j=0;j<92;j++){
   const u=1020+(edge-1022)*rand(),len=3+Math.floor(rand()**2*14);
   for(let i=0;i<len;i++){
     const [x,y,z]=facePoint(u+Math.sin(i*.64)*.41,1-i*.044);
     spray(x-.17,y,z,.55-.016*i,22)
   }
 }
 for(const u of [1097,1130,1190]){
   const base=xyz(u,lip(u)-10),[x,y,z]=base;
   const high=6.8+rand()*2,head=[x-.64,y+high,z+rand()-.5];
   rod(g,M(0x77694e),base,head,.164);
   for(let i=0;i<14;i++){
     const a=i*2.4,dx=Math.sin(a),dz=Math.cos(a),r=2+rand()*1.6;
     for(let j=0;j<=8;j++){
       const t=j/8; spray(head[0]+r*t*dx,head[1]+(1.8-(i%3)*.38)*Math.sin(Math.PI*t*.84)-1.5*t*t,head[2]+r*t*dz,.85-.18*t,29)
     }
   }
 }
 const canopy=new T.BufferGeometry();
 canopy.setAttribute('position',new T.Float32BufferAttribute(leaves,3));canopy.setAttribute('color',new T.Float32BufferAttribute(colours,3));canopy.computeVertexNormals();
 put(g,canopy,M(0xffffff,{vertexColors:true,roughness:.91,side:T.DoubleSide}),0,0,0);

 const cut=earth.clone();cut.side=T.DoubleSide;
 for(const side of [false,true])quilt(1,side?90:120,(s,t)=>{
  const pt=side?surface(1,s):surface(s,0);
  // Skin over water material from the base tile at the block's cut edges.
  pt[side?2:0]+=.018;
  if(!t)pt[1]=-3.30;
  return pt
 },cut,true);
 quilt(1,1,(s,t)=>{
   const pt=xyz(931+(foot(top)-931)*s,top,t?0:-3.30);
   pt[0]+=.018;
   return pt
 },cut,true);
 // Bayly Street climbs off Junner Street before it curves along the ridge.
 const driveway=M(0xaaaba3),fascia=M(0xf7f1df),ink=M(0x324249),steel=M(0x989e9a),timber=M(0x916043);
 const tint=M(0x284457,{metalness:.48,roughness:.18});
 const siding=tex(128,256,(c,w,h)=>{
   c.fillStyle='#fff';c.fillRect(0,0,w,h);
   for(let i=0;i<h;i+=16){
    c.fillStyle='#e6e6e6';c.fillRect(0,i,w,4);
    c.fillStyle='#c4c4c4';c.fillRect(0,i,w,1)
   }
 });
 const weatherboards=[0xcbd3cc,0xd6bd8b,0xa7c1cb,0x78938f].map(c=>M(c,{map:siding}));
 const roofs=[0xd5d9d7,0xc2ad91,0xa9bdc9,0x78938f].map(c=>M(c,{metalness:.21,roughness:.44,side:T.DoubleSide}));
 function strip(u1,u2,half,mat,offset=0,h=.054){
  quilt(4,90,(s,t)=>{
   const u=u1+(u2-u1)*s,v=bayly(u)+offset+(2*t-1)*half;
   return xyz(u,v,level(u,v)+h);
  },mat)
 }
 strip(1001,edge,10.9,driveway,0,.029);
 strip(1001,edge,9.9,tar,0,.04);
 strip(1016,1017,4.45,fascia,5.1,.056);
 function drive(u,w,v,t=1){
  quilt(21,5,(s,r)=>{
   const x=u+(s-.5)*sc*w,y=bayly(x)+t*10;
   const z=y+(v-y)*r;return xyz(x,z,level(x,z)+.049);
  },driveway);
 }
 drive(1044,3.8,320);drive(1104,3.7,317);drive(1167,3.2,350);drive(1238,3.6,333);
 drive(1082,1.22,329);drive(1144,1.3,302);drive(1201,1.2,310);
 // The parallel parking pocket sits back on the park side of Bayly Street.
 quilt(6,40,(s,t)=>{
   const u=1064+100*s,v=bayly(u)-10-t*(4+14*ease(s*9)*ease((1-s)*9));
   return xyz(u,v,level(u,v)+.047)
 },tar);
 strip(1074,1155,.19,fascia,-10.6,.063);
 for(const [u,k] of [[1079,417],[1099,912],[1133,122],[1152,901]]){
  const v=bayly(u)-18;
  const car=life.vehicle(g,k%2===0?'car':'suv',k);
  car.userData.dynamic=false;
  car.position.set(...xyz(u,v,level(u,v)+.111));
  const tangent=new T.Vector3(...xyz(u+3,bayly(u+3)-18)).sub(new T.Vector3(...xyz(u-3,bayly(u-3)-18))).normalize();
  const pitch=Math.asin(tangent.y);
  car.rotation.set(0,-Math.atan2(tangent.z,tangent.x),pitch,'YXZ')
 }
 function fence(u1,v1,u2,v2){
  const n=Math.ceil(Math.hypot(u1-u2,v1-v2)/(sc*2.8));
  let prev;
  for(let i=0;i<=n;i++){
   const u=u1+(u2-u1)*i/n,v=v1+(v2-v1)*i/n,[x,y,z]=xyz(u,v);
   rod(g,steel,[x,y-.08,z],[x,y+1.07,z],.032);
   if(prev)for(let h of [.12,.59,1.02])rod(g,steel,[x,y+h,z],[prev[0],prev[1]+h,prev[2]],.019);
   prev=[x,y,z]
  }
 }
 for(const [a,b] of [[1053,1078],[1086,1096],[1114,1140],[1148,1157],[1175,1196],[1205,1229]])fence(a,bayly(a)+19,b,bayly(b)+19);
 for(const [u,v] of [[1116,388],[1174,393]])fence(u,bayly(u)+19,u,v);
 // Local +Z faces the terminal, -Z the street. Each verandah has its own
 // stumps so the floors stay level across the fall of the land.
 function pavilion(u,v,w,d,k,angle=0,shed=false){
  const ridge=k===0?.3:k===2?.4:.26, color=weatherboards[k], roof=roofs[k];
  const pad=new T.Group();pad.rotation.y=angle-Math.PI/2;
  const lift=shed?.08:k===1?1.8:.42, eaves=shed?2.7:3.04;
  const h=(shed?level(u,v):level(u+sc*w*.49,v))+lift;
  pad.position.set(...xyz(u,v,h));g.add(pad);
  const b=(m,...dims)=>rect(pad,m,...dims), rail=(a,b,r=.035,m=fascia)=>rod(pad,m,a,b,r);
  const support=(x,z)=>{
   const U=u+sc*(x*Math.cos(angle)+z*Math.sin(angle)),V=v+sc*(z*Math.cos(angle)-x*Math.sin(angle));
   const height=Math.max(.18,h-level(U,V)+.27);
   b(steel,x,-height*.5,z,.17,height,.17)
  };
  for(const z of [-d*.47,0,d*.47])for(let j=0;j<4;j++)support((j/3-.5)*(w-.44),z);
  b(ink,0,-.08,0,w+.17,.2,d+.17);
  b(color,0,eaves/2,0,w,eaves,d);
  b(fascia,0,.08,0,w+.07,.18,d+.07);
  if(!shed&&k===0){
   for(let j=0;j<6;j++)for(const side of [-1,1])b(fascia,0,-.24-.18*j,side*d*.46,w-.26,.079,.05);
  }
  if(!shed&&lift>1){
   b(weatherboards[3],0,-1.5,0,w-.6,2.9,d-.74);
   b(ink,0,-1.22,-d*.5+.33,w-.92,1.9,.08);
   b(fascia,0,-1.15,-d*.5+.27,.17,2.25,.18);
  }
  function windowPane(x,z,width,y=1.59,height=1.46,side=false){
   const sign=side?Math.sign(x):Math.sign(z),frame=(m,a,w,h,yPos,t)=>{
    if(side)b(m,x+sign*t,yPos,z+a,.078,h,w);
    else b(m,x+a,yPos,z+sign*t,w,h,.078);
   };
   frame(fascia,0,width+.24,height+.20,y,.028);
   frame(tint,0,width,height,y,.078);
   frame(fascia,0,.055,height,y,.128);
   frame(fascia,0,width,.045,height*.24+y,.128);
  }
  for(const side of [-1,1]){
   if(!shed)for(let i of [-1,1])windowPane(side*w/2,d*.25*i,d*.23,1.55,1.36,true);
   if(!shed){
    for(let j of [-1,1])windowPane(j*w*.303,side*d/2,w*.203);
    windowPane(0,side*d/2,1.28,1.17,2.2)
   }
  }
  if(shed){
   b(steel,0,-.41,0,w,.8,d);
   b(cloud,0,1.25,-d/2-.1,w-.65,2.46,.21);
   for(let t=.15;t<2.42;t+=.24)b(steel,0,t,-d/2-.23,w-.65,.029,.044)
  }
  if(!shed){
   // Verandah stumps are braced to the lower structure.
   for(const side of [-1,1]){
    for(let j=0;j<3;j++)rail([-(w-.44)*.5+j*(w-.44)/3,-.14,side*d*.47],[-(w-.44)*.5+(j+1)*(w-.44)/3,-1.24,side*d*.47],.045,steel);
   }
  }
  const rise=(d/2+.66)*ridge;
  for(const side of [-1,1]){
   const span=d/2+.66;
   b(roof,0,eaves+rise/2-.02,side*span/2,w+1.2,.144,Math.hypot(span,rise),side*Math.atan(ridge));
   b(fascia,0,eaves-.123,side*span,w+1.3,.21,.17);
   b(steel,0,eaves-.15,side*(span+.12),w+1.32,.13,.128);
   for(let i=-w/2-.44;i<w/2+.55;i+=.54){
    rail([i,eaves+rise+.058,0],[i,eaves+.058,side*span],.018,steel);
   }
   for(let i of [-1,1])rail([side*(w/2+.61),eaves+rise,0],[side*(w/2+.61),eaves,i*span],.085);
   const face=new T.BufferGeometry();
   const x=side*w/2;
   face.setAttribute('position',new T.Float32BufferAttribute([x,eaves,-d/2,x,eaves,d/2,x,eaves+rise,0],3));
   face.computeVertexNormals();put(pad,face,roof,0,0,0)
  }
  rail([-w/2-.66,eaves+rise+.08,0],[w/2+.66,eaves+rise+.08,0],.105);
  if(shed)return;
  if(k===2){
   // A shorter return roof on the last house.
   b(color,-2.72,1.31,.24,5.94,2.66,d);
   windowPane(-2.72,d*.5+.24,2.85);
   b(roof,-2.75,eaves-.025,2.42,6.4,.135,d+.6,.095);
   b(fascia,-2.75,eaves-.56,2.42+(d+.5)*.5,6.53,.19,.17)
  }
  for(const side of [-1,1]){
   const span=side===1?(k===1?1.62:2.52):1.9,sill=d/2+span;
   b(timber,0,0,side*(d/2+span/2),w+.04,.18,span);
   b(roof,0,eaves-.245,side*(d/2+span/2+.14),w+.52,.089,span+.49,side*.14);
   b(fascia,0,eaves-.485,side*(sill+.35),w+.62,.23,.12);
   for(let j=0;j<5;j++){
    const x=(j/4-.5)*(w-.2);
    support(x,side*sill);b(fascia,x,1.34,side*sill,.13,2.68,.13)
   }
   for(let i of [-1,1]){
    const end=side>0?0:.81;
    for(let a of [.24,1.05])rail([i*end,a,side*sill],[i*w/2,a,side*sill],.047);
    for(let t=end;t<w/2;t+=.23)b(fascia,t*i,.638,side*sill,.033,.83,.046);
    rail([i*w/2,1.05,side*sill],[i*w/2,1.05,side*d/2]);
    for(let t=0;t<span;t+=.24)b(fascia,i*w/2,.64,side*(sill-t),.04,.83,.04)
   }
   if(side===1&&k!==0){
    for(const x of [-2.5,2.4]){
     b(timber,x,.48,d/2+.86,.66,.09,.59);
     for(const sign of [-1,1])b(ink,x+sign*.26,.27,d/2+.86,.054,.38,.51);
     b(timber,x,.755,d/2+1.12,.64,.48,.058)
    }
   }
   if(side===-1){
    let steps=1;
    while(steps<26&&h-.177*steps>level(u,v-sc*(sill+.29*steps))+.075)steps++;
    for(let i=1;i<=steps;i++)b(fascia,0,-.177*i,-sill-.29*i,1.62,.115,.36);
    for(const x of [-.71,.71])rail([x,-.15,-sill],[x,-.177*steps-.09,-sill-.29*steps],.081,ink);
    for(const x of [-.82,.82]){
     rail([x,1.04,-sill],[x,1.04-.177*steps,-sill-.29*steps]);
     rail([x,-.177*steps,-sill-.29*steps],[x,1.04-.177*steps,-sill-.29*steps])
    }
   }
  }
  return pad
 }
 const cloud=M(0xc2c6c3);
 const station=pavilion(1082,342,13.3,8.2,0,.025);
 pavilion(1044,324,5.5,7.1,3,.012,true);
 pavilion(1143,316,10.6,9.3,1,-.084);
 pavilion(1200,326,11.1,10.3,2,-.09);
 pavilion(1239,323,4.1,6.7,0,.03,true);

 function board(parent,pt,angle,w,h,style){
  const im=tex(512,256,(c,W,H)=>{
   c.fillStyle=style==='street'?'#0a664c':'#102f6b';c.fillRect(0,0,W,H);
   c.fillStyle='#fff';c.textAlign='center';
   if(style==='street'){
    c.font='700 102px Arial';c.fillText('BAYLY ST',W/2,164,W-32)
   }else{
    for(let i=0;i<14;i++)for(let j=0;j<2;j++)if((i+j)%2===0)c.fillRect(i*W/14,14+j*40,W/14,40);
    c.font='bold 108px Arial';c.fillText('POLICE',W/2,207,W-36)
   }
  });
  const m=new T.MeshBasicMaterial({map:im}),o=put(parent,new T.PlaneGeometry(w,h),m,...pt);
  o.rotation.y=angle
 }
 for(const [u,v,street] of [[1055,268,false],[1028,224,true]]){
  const [x,y,z]=xyz(u,v),w=street?2.03:1.28,h=street?.4:.91;
  rod(g,steel,[x,y-.07,z],[x,y+2.7,z],.057);
  for(const s of [-1,1])board(g,[x,y+2.55,z+s*.067],s===1?0:Math.PI,w,h,street?'street':'police')
 }

 board(station,[0,2.52,-6.52],Math.PI,2.66,.53,'police');
 // Grow all plants in one batch, keeping the geometry of each individual
 // tree intact as its root moves to the corresponding point on the hill.
 const beds=new T.Group(),gardenGroup=garden(T,beds,4221),anchors=[];
 function plant(u,v,size,r=1.35){
  const i=anchors.length;
  anchors.push(xyz(u,v));
  if(size)gardenGroup.gum(42*i,0,size,i);
  gardenGroup.bed(42*i,0,r,r*.67,i+1)
 }
 for(const [u,v,h] of [
   [1048,214,11],[1062,221,7],[1092,212,12],[1132,211,13],[1169,223,12],[1207,221,9],[1244,216,10],
   [1027,283,8],[1094,284,8],[1112,349,6],[1131,273,6],[1182,281,10],[1243,281,8],
   [1021,351,7],[1051,371,6],[1103,382,8],[1150,371,5],[1178,370,8],[1225,381,8],[1247,373,7]
 ])plant(u,v,h);
 for(let j=0;j<25;j++){
  const u=1013+9.8*j;
  plant(u,lip(u)-6-3*Math.sin(j*7.1),j%4===0?5.6:0,1.85);
  const [a,b,d]=facePoint(u,0);spray(a-.8,b+.51,d,1.64,114)
 }
 for(const [u,v] of [[1058,274],[1082,275],[1118,295],[1120,302],[1192,277],[1201,277],[1211,277],[1221,277],[1178,329],[1178,338],[1030,338],[1057,350],[1253,332],[1253,340]])plant(u,v,0,1.54);
 for(let j=0;j<11;j++){
   plant(1093+1.68*j,391+7*Math.sin(.12*j),0,1.12);
   plant(1185+3.2*j,373+2*Math.sin(j*.8),0,1.09)
 }
 for(const [u,v] of [[1053,314],[1053,304],[1074,308],[1068,308],[1091,302],[1129,288],[1135,288],[1218,356],[1115,387],[1141,360],[1044,362],[1118,360]])plant(u,v,0,2.01);
 gardenGroup.finish();
 for(const item of beds.children){
  const p=item.geometry.attributes.position;
  for(let j=0;j<p.count;j++){
   const i=Math.round(p.getX(j)/42),[x,y,z]=anchors[i],dx=p.getX(j)-42*i,dz=p.getZ(j);
   const [u0,v0]=[1161+sc*z,836-sc*x];
   const height=p.getY(j);
   const contact=1-ease(Math.max(0,height)/.94);
   const delta=Math.max(-.7,Math.min(.7,level(u0+dz*sc,v0-dx*sc)-y));
   p.setXYZ(j,x+dx,y+height+contact*delta,z+dz)
  }
 }
 g.add(beds)
}
