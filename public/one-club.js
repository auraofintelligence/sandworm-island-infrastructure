// Yabby Street aerial with the One Mile pontoon at (342,530).
// Survey controls can replace at() without moving the station or its variants.
export function oneClub({T,g,life,b,link,mesh,paving,pale,solar,cloud,steel,teal,bed,gum,sign,M,tube,people,at,poly}){
 const pi=Math.PI, scale=at(1,0)[0]-at(0,0)[0];
 const blue=M(0x164675),water=M(0x19505d,{metalness:.35,roughness:.22}),white=M(0xf8f8f1),zinc=M(0x929ba3),slate=M(0x5d616b),concrete=M(0xb9b5aa),timber=M(0xb79369),shade=M(0x186e98),rescue=M(0xe66e26);
 let seed=301;
 const rand=()=> (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
 // Each set of rectangles follows its own building alignment.
 function frame(u,v,a=0){
  const [x,z]=at(u,v),c=Math.cos(a),s=Math.sin(a);
  const pt=(dx,dz)=>[x+dx*c+dz*s,z+dz*c-dx*s];
  function box(m,dx,y,dz,w,h,d,tilt=0){
   const [X,Z]=pt(dx,dz),o=b(m,X,y,Z,w,h,d,a);
   o.rotation.x=tilt;return o;
  }
  function face(dx,y,dz,w,h,text,reverse=false,bg='#13355a'){
   const [X,Z]=pt(dx,dz);sign(X,y,Z,w,h,text,bg,'#ffffff',a+(reverse?pi:0))
  }
  function windows(dx,dz,w,n,dy=0){
   box(water,dx,dy+1.7,dz,w,2.38,.075);
   for(let i=0;i<=n;i++)box(white,dx-w/2+w*i/n,dy+1.7,dz,.072,2.42,.13);
   box(white,dx,dy+2.44,dz,w,.064,.14)
  }
  function roof(dx,dz,y,w,d,rise,m=white){
   const tilt=Math.atan2(rise,d/2);
   for(const k of [-1,1]){
    box(m,dx,y+rise/2,dz+k*d/4,w,.165,d/2/Math.cos(tilt),k*tilt);
    box(cloud,dx,y-.04,dz+k*d/2,w,.21,.14);
    for(let j=.28;j<w;j+=.6)box(m,dx-w/2+j,y+.091+rise/2,dz+k*d/4,.035,.03,d/2/Math.cos(tilt),k*tilt)
   }
   box(m,dx,y+rise+.07,dz,w,.12,.18);
   // Gable closures.
   for(let j=1;j<=12;j++)box(m,dx,y+rise*(j-.5)/12,dz,w-.36,rise/12,d*(1-j/12)+.04)
  }
  return {box,face,pt,windows,roof}
 }
 function line(m,u,v,U,V,r,h,H=h){
  const [x,z]=at(u,v),[X,Z]=at(U,V);
  link(m,[x,h,z],[X,H,Z],r)
 }
 function fence(u,v,U,V){
  const n=Math.ceil(Math.hypot(U-u,V-v)*scale/2.5);
  for(let i=0;i<=n;i++){
   const [x,z]=at(u+(U-u)*i/n,v+(V-v)*i/n);tube(steel,x,.78,z,.045,1.56)
  }
  for(let j=0;j<6;j++)line(steel,u,v,U,V,j===5?.033:.01,.18+j*.26);
 }
 function park(u,v,a,k){
  const [x,z]=at(u,v),vehicle=life.vehicle(g,'car',k);
  vehicle.userData.dynamic=false;vehicle.rotation.y=a;vehicle.position.set(x,.053,z)
 }
 function walk(u,v,U,V){people(...at(u,v),...at(U,V),1)}
 function table(u,v,a=0,y=.04,umbrella=false){
  const {box}=frame(u,v,a);
  box(white,0,y+.77,0,1.84,.064,.79);
  for(let i of [-1,1]){
   box(zinc,.69*i,y+.38,0,.065,.76,.65);
   for(let j of [-1,1]){
    box(cloud,.49*j,y+.44,.74*i,.48,.06,.45);box(pale,.49*j,y+.65,.93*i,.48,.47,.046);
    for(let k of [-1,1])box(zinc,.49*j+.196*k,y+.225,.74*i,.044,.45,.39)
   }
  }
  if(umbrella){
   const [x,z]=at(u,v);tube(white,x,y+1.38,z,.032,2.76);
   mesh(new T.ConeGeometry(1.47,.5,8),shade,x,y+2.45,z);
   mesh(new T.CylinderGeometry(1.47,1.47,.13,8),teal,x,y+2.14,z)
  }
 }
 // Main solar roof with stepped wings. The long covered terrace faces the bay.
 {
  const {box,pt,face,windows,roof}=frame(1174,700,.054);
  box(white,0,1.92,0,10.72,3.84,11.1);
  roof(0,0,3.85,11.27,11.65,.76);
  for(const [d,w] of [[-3.3,9.3],[-1.12,9.3],[1.06,9.3],[3.24,4.65]])
   box(solar,(w-9.3)/2,4.77-Math.abs(d)*.13,d,w,.096,1.27,Math.sign(d)*.13);
  box(white,1,1.61,7.21,13.5,3.22,3.31);
  box(pale,1,3.27,7.21,14.04,.24,3.83,.066);
  windows(1.1,8.89,10.18,8);
  box(blue,1.1,2.81,9.165,10.33,.63,.13);
  face(1.1,2.82,9.24,6.9,.54,'LITTLE SHIP CLUB');
  // Patio and eastern service wing have separate roof planes.
  box(white,7.62,1.64,-.49,4.13,3.28,10.01);
  box(zinc,7.52,3.53,-.52,4.93,.23,10.61);
  for(const x of [-5.405,9.72]){
   box(water,x,1.84,-3.11,.105,1.64,4.36);
   for(let j=0;j<5;j++)box(white,x,1.84,-5.29+j*1.09,.152,1.66,.058);
   box(white,x,2.71,-3.11,.56,.105,4.7)
  }
  for(const i of [7.29,8.91])box(solar,i,3.74,-.7,1.43,.13,9.49);
  box(white,2.11,1.59,-7.04,14.7,3.18,3.12);
  windows(1.98,-8.637,14.29,9);
  box(timber,2.15,.145,-10.43,15.09,.29,4.21);
  for(let i=0;i<3;i++)box(zinc,2.05-i*.11,3.58,-6.69-i*2.19,15.76,.26,2.25,-.03);
  for(let i=0;i<=6;i++)box(white,-5.59+i*2.55,1.78,-12.15,.132,3.56,.132);
  box(white,2.05,3.29,-12.27,15.91,.59,.18);
  face(.15,3.29,-12.37,8,.53,'LITTLE SHIP CLUB',true);
  for(let j=0;j<3;j++)box(solar,6.38,3.79,-7.58-1.72*j,5.15,.12,1.58);
  for(let i=0;i<5;i++){
    const [x,z]=pt(-4.24+i*2.55,-10.22);table(544+x/scale,853+z/scale,.054,.29)
  }
  box(concrete,.05,.075,-12.79,3.8,.15,.58);
  // Old western bar return and front entrance canopy.
  box(pale,-7.61,1.53,5.18,4.48,3.06,10.19);
  roof(-7.61,5.18,3.12,5.08,10.5,.55,slate);
  windows(-7.61,.059,3.82,3,-.24);box(slate,-7.61,2.75,-.19,4.66,.095,.62,-.15);
  box(white,-11.32,1.32,11.31,10.49,2.64,2.72);
  box(slate,-11.32,2.72,11.31,10.9,.15,3.12,.077);
  windows(-11.01,12.68,9.68,7,-.31);
  for(const q of [-14.7,-13.3,-11.9])box(cloud,q,3.01,11.33,1.11,.45,.94);
 }
 // Entry from the slipway, small shelter, and BBQ pavilion west of the clubhouse.
 poly(paving,[[816,720],[903,675],[923,709],[855,747],[865,771],[963,837],[963,868],[833,788],[816,765]],.032);
 poly(paving,[[820,610],[919,564],[959,684],[871,716]],.038);
 function pavilion(u,v,w,d,a,h){
  const {box,pt}=frame(u,v,a);
  box(timber,0,.102,0,w-.37,.2,d-.33);
  for(const i of [-1,1])for(const j of [-1,1])box(white,(w/2-.4)*i,h/2,(d/2-.4)*j,.14,h,.14);
  const top=[],quad=[[-1,-1],[-1,1],[1,1],[1,-1],[-1,-1]].map(([i,j])=>pt(i*w/2,j*d/2));
  for(let n=0;n<4;n++){
   const [x,z]=quad[n],[X,Z]=quad[n+1],[cx,cz]=pt(0,0);
   top.push(x,h,z,X,h,Z,cx,h+1.12,cz);link(cloud,[x,h,z],[X,h,Z],.073);link(cloud,[x,h,z],[cx,h+1.12,cz],.038)
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(top,3));geo.computeVertexNormals();
  mesh(geo,M(0xece7d5,{side:T.DoubleSide}),0,0,0);
 }
 pavilion(885,620,6.85,8.1,.32,3);pavilion(812,560,3.61,3.41,.49,2.58);
 table(891,638,.32,.202);table(881,605,.32,.202);
 frame(813,560,.49).box(steel,0,.57,0,1.8,.74,.83);
 for(const [u,v,a,s] of [[988,683,.62,1],[1021,654,.62,1],[1161,521,.07,0],[1206,514,.07,1],[1211,481,.07,0],[1250,512,.07,1],[916,466,.45,0],[877,493,.45,0]])table(u,v,a,.02,s);
 walk(1049,548,936,577);walk(887,743,928,724);walk(1178,545,1245,546);
 // Service yard and separate rescue sheds, vehicle apron and street entrances.
 poly(concrete,[[1290,554],[1376,547],[1431,654],[1424,865],[1396,873],[1320,873],[1319,798],[1298,785]],.024);
 poly(paving,[[1396,873],[1394,710],[1423,680],[1599,676],[1619,794],[1651,873]],.033);
 const shed=frame(1337,615,-.15);
 shed.box(cloud,0,1.46,0,4.79,2.92,10.2);shed.roof(0,0,2.99,5.38,10.88,.51);
 shed.box(slate,0,1.3,5.12,3.09,2.6,.09);
 shed.box(water,0,1.96,-5.11,3.92,.85,.087);
 for(let j=-2;j<=2;j++)shed.box(white,j*.98,1.96,-5.13,.057,.91,.14);
 shed.box(zinc,0,2.49,-5.32,4.22,.065,.64,-.18);
 park(1326,726,pi/2,31);park(1380,727,pi/2,7);
 {
  const {box,windows,face,roof}=frame(1510,776,.028);
  box(pale,0,1.94,0,12.58,3.88,4.9);
  roof(0,0,3.96,13.25,5.38,.56);
  box(solar,-1.28,4.46,-1.28,5.66,.121,1.75,-.2);
  box(blue,0,3.31,2.51,12.57,.93,.092);
  face(-.36,3.34,2.568,6.96,.74,'MARINE RESCUE');
  windows(-2.98,2.48,5.52,5,-.08);
  box(blue,.69,1.33,2.51,1.31,2.67,.1);
  box(zinc,3.98,1.37,2.51,3.76,2.73,.11);
  for(let i=1;i<14;i++)box(cloud,3.98,.2*i,2.57,3.77,.028,.046);
  box(rescue,0,2.82,2.95,12.77,.13,1.17,.091);
  for(let x of [-6.15,1.81,6.11])box(white,x,1.4,3.39,.116,2.8,.116);
  box(pale,-3.42,1.91,-4.79,5.07,3.82,4.88);roof(-3.42,-4.79,3.84,5.57,5.22,.61);
  box(pale,4.63,2.21,-4.71,4.21,4.42,5.16);roof(4.63,-4.71,4.46,4.63,5.69,.57);
  box(cloud,4.62,5.08,-4.84,2.97,.43,2.18);
  const [x,z]=at(1427,746);
  tube(steel,x,5.4,z,.05,10.8);b(cloud,x,9.24,z,1.8,.086,.086);b(cloud,x,10.35,z,.86,.068,.058)
 }
 park(1412,827,-pi/2,11);
 fence(816,765,847,821);fence(847,821,966,870);fence(966,870,1307,870);fence(1307,870,1307,788);
 fence(1380,870,1380,767);fence(1654,870,1618,787);
 for(const [u,v] of [[882,834],[923,851]]){
  const {box,face}=frame(u,v,-.394);
  box(blue,0,.96,0,3.52,1.09,.064);
  face(0,.96,.04,3.49,1.04,u===882?'LITTLE SHIP CLUB':'BISTRO   &   BAR',false,u===882?'#11487c':'#146578')
 }
 // The lawn is intentionally left open. Only the fringing palms and small groups line it.
 const leaves=[],colours=[];
 function palm(u,v,h){
  const [x,z]=at(u,v),a=rand()*pi*2,dx=Math.sin(a)*.74,dz=Math.cos(a)*.74;
  const neck=[x+dx,h,z+dz],joint=[x+dx*.71,h*.49,z+dz*.71];
  link(timber,[x,0,z],joint,.148);link(timber,joint,neck,.106);
  for(let j=0;j<11;j++){
   const t=a+j*2.4,c=Math.cos(t),s=Math.sin(t),L=2.5+.86*rand(),up=j<3?1.68:.42+.57*rand(),fall=.72+rand()*.84;
   const point=(f,w=0,dy=0)=>[neck[0]+f*L*c-w*s,h+Math.sin(f*2.23)*up-f*f*fall+dy,neck[2]+f*L*s+w*c];
   const tint=new T.Color([0x478345,0x789442,0x568542,0x255837][j%4]);
   for(let i=0;i<14;i++){
    const f=i/14,q=(i+1)/14,w=.075+.47*Math.sin(pi*q);
    for(let k of [-1,1]){
     const p=point(f),r=point(q),l=point(f+.082,w*k,-.18),m=point(q+.054,w*k,-.2);
     leaves.push(...p,...r,...l,...l,...r,...m);
     const light=.74+.39*rand();
     for(let n=0;n<6;n++)colours.push(light*tint.r,light*tint.g,light*tint.b)
    }
   }
  }
 }
 for(const p of [[754,500,6],[907,368,8],[995,290,9],[1032,253,7],[1087,232,6],[968,489,8.6],[1004,511,6],[1138,467,8.8],[1196,367,6.7],[1282,437,8.6],[1345,473,6.8],[857,790,6.5]])palm(...p);
 const fronds=new T.BufferGeometry();
 fronds.setAttribute('position',new T.Float32BufferAttribute(leaves,3));
 fronds.setAttribute('color',new T.Float32BufferAttribute(colours,3));fronds.computeVertexNormals();
 mesh(fronds,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}),0,0,0);
 // Landward of the rock edge, with the inlets and bridge ends left clear.
 for(const [u,v,h] of [[837,786,7.6],[928,772,8.8],[983,811,5],[1094,544,8.5],[1242,840,10.2],[1301,819,7],[1245,348,7],[1326,426,6.5],[1269,390,6],[1603,665,8.5],[1646,734,9],[1665,819,7.6]])gum(...at(u,v),h,++seed);
 for(const [u,v,r,d] of [[843,790,2.5,1.2],[925,790,3,1.5],[992,805,1.6,.9],[1080,862,2.4,.57],[1187,843,3.3,1.2],[1258,838,3,2],[966,503,1.55,.64],[1052,505,3.2,.6],[1111,484,2.5,.52],[1260,367,3.2,1.33],[1327,428,2.4,2.3],[1290,410,2.8,1.8],[1622,683,2.7,2.4]])bed(...at(u,v),r,d,++seed);
 for(const [u,v] of [[1345,116],[1408,203],[1475,293],[1510,409],[1540,496],[1511,553],[1456,144],[1545,250],[1606,394],[1592,544],[1546,605],[1664,623],[1644,218],[1658,364]]){
   gum(...at(u,v),7+rand()*6,++seed);bed(...at(u,v),2.89,2.26,++seed)
 }
}
