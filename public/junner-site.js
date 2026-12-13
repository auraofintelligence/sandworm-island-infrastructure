// Coordinates in the supplied 2048 x 1448 Queensland concept sheet, before camera rotation.
// Hall, public jetty and ramps share one transform. Station structure is in local metres.
// Estimated scale from Luke's aerial and landmark match. Replace with survey control at design.
import {hall} from './junner-hall.js';
import {berths} from './junner-berths.js';

export const sheet = {scale:3.2,u:1161,v:836};
export const at=(u,v)=>[(sheet.v-v)/sheet.scale,(u-sheet.u)/sheet.scale];
export function junner({T,g,life,slab,b,link,mesh,sand,lawn,tar,paving,pale,solar,beam,oak,cloud,steel,teal,gold,earth,bed,gum,lamp,rng,sign,tex,noise,finish,M,tube}){
 const sc=sheet.scale, pi=Math.PI;
 const top=205, bottom=1196, left=514, right=1366;
 const [hi,west]=at(left,top),[lo,east]=at(right,bottom),face=sheet.u+32*sc;
 const coast=[[931,top],[922,276],[916,387],[897,477],[877,540],[850,598],[818,684],[784,774],[757,823],[825,856],[907,878],[988,900],[1089,911],[1183,918],[1254,921],[1259,896],[1256,800],[1251,710],[1245,620],[1242,484],[1238,413],[face,393],[face,top]];
 // The front face of the section follows the long edge of the terminal. The pontoon projects past it.
 sand(-46,46,-18,-3.3,west,-32);
 sand(lo,-46,-18,-3.3,west,32);
 sand(46,hi,-18,-3.3,west,32);
 sand(lo,-46,-18,-3.3,32,east);
 const voidPath=[[-9,14],[-9,21],[5,21],[5,14]].map(([x,z])=>new T.Vector2(x,-z));
 function shape(list){return new T.Shape(list.map(([u,v])=>{let [x,z]=at(u,v);return new T.Vector2(x,-z)}))}
 function region(points,mat,h,base,cut=false){
   const outline=shape(points);
   if(cut)outline.holes.push(new T.Path(voidPath));
   const depth=base!==undefined?h-base:0;
   const geo=depth?new T.ExtrudeGeometry(outline,{depth,bevelEnabled:false}):new T.ShapeGeometry(outline);
   const pos=geo.attributes.position,uv=geo.attributes.uv;
   for(let i=0;i<pos.count;i++){
     const x=pos.getX(i),z=-pos.getY(i);
     if(mat===earth)uv.setXY(i,(x-z+46)/92,(pos.getZ(i)+base+18)/18);
     else if(mat===water)uv.setXY(i,(z-west)/(east-west),(x-lo)/(hi-lo));
     else uv.setXY(i,(x+40)/5,(z+40)/5)
   }
   const o=mesh(geo,mat,0,base??h,0);o.rotation.x=-pi/2;o.castShadow=depth>0;return o
 }
 const waves=tex(1024,1024,(c,w,h)=>{
   const gr=c.createLinearGradient(0,h,915,270);
   ['#093951','#085876','#088296','#248d99','#72b6a4','#96c4ad'].forEach((v,i)=>gr.addColorStop(i/5,v));
   c.fillStyle=gr;c.fillRect(0,0,w,h);
   for(let n=0;n<33000;n++){
     c.fillStyle=n%4?'#01283919':rng()>.975?'#e8fffd92':'#dffdfa34';
     c.fillRect(rng()*w,rng()*h,rng()*6,.25+rng()*1.45)
   }
   noise(c,w,h,15)
 });
 const ripple=tex(256,256,c=>{
   c.fillStyle='#999';c.fillRect(0,0,256,256);
   for(let i=0;i<2900;i++){c.fillStyle=i%2?'#fff':'#000';c.fillRect(rng()*256,rng()*256,rng()*12,rng()*1.7)}
 },12);
 const water=M(0xffffff,{roughness:.26,metalness:.27,map:waves,bumpMap:ripple,bumpScale:.065});
 const waterPlan=[[left,top],[face,top],[face,868],[right,953],[right,bottom],[left,bottom]];
 region(waterPlan,M(0x125566),-1,-3.3,true);
 region(waterPlan,water,-.92,undefined,true);
 region(coast,earth,-.125,-3.3,true);
 region(coast,paving,0,-.125,true);
 const angular=new T.DodecahedronGeometry(1,0),rocks=[0x54524a,0x64605b,0x8a8272,0x655846,0xa39a85].map(c=>M(c));
 for(let j=1;j<coast.length;j++){
  let [u,v]=coast[j-1],[U,V]=coast[j];const d=Math.hypot(u-U,v-V);
  if(j===coast.length-1)continue;
  for(let i=0;i<d;i+=1.25+rng()){
    const t=i/d,a=u+(U-u)*t,q=v+(V-v)*t;
    if(q>809&&(a<980||a>1190&&a<1240))continue;
    const [x,z]=at(a,q),r=mesh(angular,rocks[Math.floor(rng()*5)],x,-.36-rng()*.19,z);
    r.scale.set(.55+rng()*.67,.34+rng()*.49,.62+rng()*.74);r.rotation.set(rng(),rng(),rng())
  }
 }
 // Trace the roundabout, public bays, waiting lanes and off-street bus loop individually.
 const blue=M(0x2a7c9b);
 const place=(mat,u,v,w,d,h,H,angle=0)=>{const [x,z]=at(u,v);return b(mat,x,h+H/2,z,d/sc,H,w/sc,angle)};
 const post=(mat,u,v,r,h,y=0)=>{const [x,z]=at(u,v);return tube(mat,x,y+h/2,z,r,h)};
 const patch=(arr,mat=tar,y=.014)=>region(arr,mat,y);
 const stripe=(u,v,U,V,w=.108,mat=pale,y=.042)=>{
   const dx=(v-V)/sc,dz=(U-u)/sc,[x,z]=at((u+U)/2,(v+V)/2);
   return b(mat,x,y,z,Math.hypot(dx,dz),.012,w,-Math.atan2(dz,dx))
 };
 const curve=(list)=>new T.CatmullRomCurve3(list.map(([u,v])=>{const [x,z]=at(u,v);return new T.Vector3(x,.062,z)}));
 const path=(list,mat,width,height=.02)=>{
   const c=curve(list),count=Math.ceil(c.getLength()/.85),points=[],uv=[],index=[];
   for(let j=0;j<=count;j++){
     const p=c.getPointAt(j/count),v=c.getTangentAt(j/count);
     for(const k of [-1,1]){
       const x=p.x+k*v.z*width/2,z=p.z-k*v.x*width/2;
       points.push(x,height,z);uv.push((x+40)/5,(z+40)/5)
     }
     if(j>0){let s=j*2;index.push(s-2,s-1,s,s,s-1,s+1)}
   }
   const geom=new T.BufferGeometry();
   geom.setAttribute('position',new T.Float32BufferAttribute(points,3));geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geom.setIndex(index);geom.computeVertexNormals();
   if(geom.attributes.normal.getY(0)<0){geom.setIndex(index.reverse());geom.computeVertexNormals()}
   const o=mesh(geom,mat,0,0,0);o.castShadow=false
 };
 // The northern boundary adjoins town. Crop at the study edge beside the roundabout.
 patch([[1037,top],[face,top],[face,393],[1238,413],[1242,482],[1190,472],[1135,455],[1034,417],[991,392],[995,340],[1021,259]],lawn,.012);
 path([[1027,top],[1008,269],[990,336],[984,380],[998,411],[1084,437],[1187,470],[1212,512]],paving,2.9,.033);
 const road=[[999,205],[983,270],[965,360],[956,412],[963,452]];
 path(road,tar,11.5);
 for(let v=223;v<413;v+=19){let u=v<367?997-(v-217)*.22:964-(v-367)*.15;stripe(u,v,u-2,v+10,.13)}
 // Western apron to the existing barge ramps.
 patch([[948,489],[977,502],[955,537],[1001,557],[964,689],[954,773],[975,837],[954,886],[916,877],[878,868],[811,849],[767,817],[807,746],[846,645],[895,557]]);
 const island=[[974,510],[986,506],[1008,513],[1023,533],[1017,572],[991,545],[981,546],[969,542],[965,526]];
 patch(island,lawn,.043);
 path([[955,500],[919,530],[889,609],[840,724],[790,810]],tar,6.95,.021);
 for(let j=0;j<5;j++){
  let x=881+j*14;
  stripe(x,615,x-80+13*j,810,.121);stripe(x-80+13*j,810,x-85+13*j,835,.12);
 }
 stripe(801,807,944,832,.25);stripe(870,837,960,851,.22,gold);
 path([[779,799],[816,708],[858,603],[894,525],[920,441],[943,301],[957,207]],paving,3.3,.036);
 // The eastern pocket and turning bulb for buses, with parking inside the loop.
 const loop=[[987,468],[1058,472],[1126,487],[1145,511],[1147,574],[1144,700],[1144,803],[1135,820],[1105,828],[1073,816],[1062,786],[1084,752],[1080,685]];
 path(loop,tar,9.35,.021);
 patch([[1021,501],[1137,500],[1137,728],[1087,770],[1041,758],[1035,734]]);
 patch([[1103,765],[1125,744],[1126,810],[1103,813],[1084,797]],tar,.023);
 patch([[1104,743],[1125,724],[1126,775],[1116,788],[1102,785],[1094,770]],lawn,.043);
 // Edge planting, restored coastal strip and footpaths.
 patch([[1159,502],[1174,489],[1207,490],[1230,493],[1242,648],[1246,757],[1227,742],[1204,717],[1191,630],[1164,605]],lawn,.028);
 patch([[984,706],[1011,665],[1033,667],[1040,775],[1029,818],[989,822],[975,788],[966,761]],lawn,.031);
 patch([[966,208],[984,205],[949,398],[929,447],[918,437]],lawn,.025);
 patch([[1000,377],[1016,414],[1093,443],[1220,480],[1199,492],[1090,468],[990,441]],lawn,.021);
 post(cloud,965,480,12.39,.031);post(tar,965,480,12.04,.045);post(pale,965,480,6.1,.115);post(lawn,965,480,5.35,.14);
 // Public parking, barge queue, staff parking, layover and kiss and ride are separate.
 const parked=(u,v,a=0,type='car')=>{const car=life.vehicle(g,type,Math.floor(rng()*999900));const [x,z]=at(u,v);car.position.set(x,.065,z);car.rotation.y=a;car.userData.dynamic=false};
 for(let i=0;i<25;i++){
   let v=514+i*8.45;
   for(let k of [-1,1]){
    const u=1079+k*20;
    stripe(u-9,v-4.2,u+9,v-4.2,.079);
    if(i===20||i===21||i===22)place(blue,u,v,17.2,8,.025,.012);
    if(rng()<.78)parked(u,v,k*pi/2,i%4===0?'suv':'car')
   }
 }
 for(let i=0;i<9;i++){
   const v=282+i*10.2,u=975-(v-272)*.226;
   stripe(u-9,v-6,u+8,v-3,.09);if(i%5!==2)parked(u,v,1.35);
 }
 for(let i=0;i<14;i++){
   const v=556+i*8.8,u=986-(v-556)*.18;
   stripe(u-9,v-6,u+9,v-3,.09);
   if(i%4!==3)parked(u,v,1.39);
 }
 for(let j=0;j<4;j++){
  for(let i=0;i<5+j;i++){
   if((i+2*j)%5===2)continue;
   const v=787-i*19,u=818+j*27+(790-v)*(.405-j*.063);
   parked(u,v,pi+.382-j*.06,i%3?'car':'suv');
  }
 }
 // The coloured roof at the ticket office and the amenities stay next to the vehicle ramps.
 function smallBuilding(u,v,w,d,title,roof){
   place(cloud,u,v,w,d,.045,3.05);
   place(roof,u,v,w+4,d+5,3.08,.19);
   place(teal,u,v,w+.4,d+.42,1.03,1.23);
   const [x,z]=at(u+w/2+.26,v);sign(x,2.46,z,d/sc*.95,.64,title)
 }
 smallBuilding(966,783,22,42,'BARGE TICKETS',teal);
 smallBuilding(1018,865,25,43,'AMENITIES',pale);
 for(let i=0;i<5;i++){stripe(946+i*9,801,946+i*9,820);if(i!==2)parked(950+i*9,811,0)}
 place(steel,1092,865,56,14,3.08,.12);place(oak,1092,865,56,14,3.22,.11);
 for(let u of [1068,1092,1116])for(let v of [860,870])post(steel,u,v,.093,3.11);
 place(tar,1093,844,79,12,.019,.014);
 parked(1087,844,pi/2,'suv');parked(1111,844,pi/2);
 for(let v=733;v<754;v+=3.1){
   for(let u of [1180,1184])post(steel,u,v,.048,.89);
   stripe(1180,v,1184,v,.087,steel,.879);
   const [x,z]=at(1182,v);
   for(let k of [-1,1]){
     const o=mesh(new T.TorusGeometry(.312,.034,6,14),steel,x,.367,z+k*.48);o.rotation.y=pi/2;
     link(teal,[x,.36,z+k*.48],[x,.949,z-k*.16],.031)
   }
 }
 for(const v of [569,614,659]){
   place(tar,1152,v,10,43,.025,.008);
   parked(1152,v,pi,'bus')
 }
 for(let j=0;j<9;j++){
   place(pale,1037+j*3.68,471,1.87,13,.051,.013);
   place(pale,1063+j*3.57,751,1.8,11,.055,.011)
 }
 const tree=(u,v,height,r=2)=>{let [x,z]=at(u,v);gum(x,z,height,Math.floor(rng()*999999));bed(x,z,r,r*.82,Math.floor(rng()*999999))};
 for(const [u,v,h] of [[965,480,6],[994,533,6.5],[1007,702,12],[989,739,9],[1018,766,11],[1004,801,9],[1111,767,6.4],[1168,855,7],[1130,884,5],[1040,863,4],[1156,809,5],[977,840,3.5],[1192,669,6],[1219,723,7]])tree(u,v,h);
 for(let v=220;v<=775;v+=29){
   const i=coast.findIndex(p=>p[1]>=v);
   let [u0,v0]=coast[i-1],[u1,v1]=coast[i],u=u0+(u1-u0)*(v-v0)/(v1-v0);
   tree(u+9,v,4.9+rng()*3,1.6)
 }
 for(let v=496;v<=899;v+=13){
   const u=1219+(v-490)*.062;
   const [x,z]=at(u,v);
   bed(x,z,2.89,v<733?3.48:1.39,Math.floor(rng()*1e6));
   if(v<730&&rng()>.27)gum(x,z,5.1+rng()*6,Math.floor(rng()*1e6));
 }
 for(let j=0;j<44;j++){
   const v=222+rng()*159,u=1051+rng()*189;
   if(j%3===0||v>339)tree(u,v,4.5+rng()*8.7,2.4);
   else bed(...at(u,v),3.2,2.1,Math.floor(rng()*999999));
 }
 for(let j=0;j<9;j++)tree(1013+22*j,417+8.18*j,5.1+rng()*4.8,1.95);
 for(let v=506;v<675;v+=22)tree(1174,v,4.5+rng()*2.5,1.28);
 for(let v=518;v<728;v+=31)tree(1032,v,4.4+rng()*1.8,1.19);
 // Osprey pole within the coastal planting strip.
 post(beam,1238,631,.16,10.4);post(steel,1238,631,.89,.21,10.32);
 for(let j=0;j<22;j++){
   const [x,z]=at(1238,631),a=j*.72;
   link(beam,[x+Math.cos(a),10.5+rng()*.41,z+Math.sin(a)],[x+Math.cos(a+1.61),10.56+rng()*.31,z+Math.sin(a+1.61)],.042)
 }
 for(let [u,v] of [[929,492],[972,400],[875,601],[795,780],[975,728],[1036,658],[1159,548],[1157,717],[1161,836],[1171,902],[1071,892],[993,875]])lamp(...at(u,v));
 // Walking paths end outside queue lanes. All actors share the station clock.
 let n=0;
 function walkers(u,v,U,V,N,side=1){
   for(let i=0;i<N;i++){
    let a=(rng()-.5)*4.8*side,c=(rng()-.5)*3;
    const [x,z]=at(u+a,v+c),[X,Z]=at(U+a,V+c);
    life.addPerson(g,x,.048,z,X,Z,157+ ++n*418)
   }
 }
 walkers(1164,881,1045,879,6);walkers(1178,798,1178,867,4);
 walkers(1030,522,1031,649,4);walkers(909,522,862,610,3);
 walkers(857,622,799,755,4);walkers(1162,807,1161,851,3);
 walkers(1185,667,1184,723,4);walkers(1156,894,1191,899,5);
 const moves=[];
 const inbound=[[1008,188],[989,271],[969,373],[965,423],[973,447],[995,467],[1074,472],[1122,484],[1139,511],[1139,673],[1140,786],[1131,814],[1108,823],[1083,817],[1068,792],[1078,760],[1079,673],[1080,561],[1077,507],[1072,491],[1032,483],[997,483],[987,494],[967,504],[947,497],[940,482],[943,456],[950,397],[968,280],[983,188]];
 const drive=curve(inbound),len=drive.getLength();
 for(let [type,offset] of [['bus',.31],['car',.52],['suv',.625],['car',.844],['car',.071]]){
   const car=life.vehicle(g,type,3751*offset);
   moves.push(t=>{
    const f=(t*5.25/len+offset)%1,p=drive.getPointAt(f),v=drive.getTangentAt(f);
    car.position.copy(p);car.rotation.y=-Math.atan2(v.z,v.x);car.visible=p.x<hi-(type==='bus'?5.9:2.4)
   })
 }
 hall(T,g,life,at);
 berths(T,g,life,at);
 g.userData.options=[];
 finish();
 return t=>{ripple.offset.set(.016*t,.013*t);for(const drive of moves)drive(t)}
}
