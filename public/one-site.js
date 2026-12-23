import {coast,at,ramp,bays,shuttleRoute,roadAxis,trafficPhases} from './one-layout.js';
import {oneBank} from './one-bank.js';
import {oneClub} from './one-club.js';
import {oneWharf} from './one-wharf.js';
import {ferries} from './station-ferries.js';

export function oneMile(ctx){
 const layer=ctx.beginLayer||(()=>{});
 layer('base');
 const {T,g,life,b,link,mesh,lawn,tar,paving,pale,steel,teal,cloud,gold,bed,gum,lamp,rng,sign,tex,noise,M,tube,people,slab,earth,sand}=ctx;
 const pi=Math.PI, shore=coast.map(p=>at(...p));
 const shape=pts=>new T.Shape(pts.map(([x,z])=>new T.Vector2(x,-z)));
 function surface(m,pts,y,lo=null,hole=false,water=false){
   const outline=shape(pts);
   if(hole)outline.holes.push(shape([[-9,14],[-9,21],[11,21],[11,14]]));
   const geo=lo===null?new T.ShapeGeometry(outline):new T.ExtrudeGeometry(outline,{depth:y-lo,bevelEnabled:false});
   const p=geo.attributes.position,uv=geo.attributes.uv;
   for(let i=0;i<p.count;i++){
     const x=p.getX(i),z=-p.getY(i);
     if(m===earth)uv.setXY(i,(x-z+56)/92,(lo+p.getZ(i)+18)/18);
     else if(water)uv.setXY(i,(x+46)/146,1-(z+68)/110);
     else uv.setXY(i,x/5,z/5)
   }
   const o=mesh(geo,m,0,lo??y,0);o.rotation.x=-pi/2;return o
 }
 const poly=(m,pts,y)=>surface(m,pts.map(p=>at(...p)),y);
 // The south-west end extends past the station section for the whole turning head.
 sand(-46,100,-18,-3.3,-68,-32);
 sand(46,100,-18,-3.3,-32,32);
 sand(-46,-15,-18,-3.3,32,42);
 const body=[...shore,[100,-68],[100,32],[-15,32],[-15,42],[-46,42]];
 surface(earth,body,-.16,-3.3,true);surface(paving,body,0,-.16,true);
 // The two inlet banks and the ramp are part of the same shoreline polygon.
 const seaPts=[[-46,-68],...shore];
 const water=tex(1536,1024,(c,W,H)=>{
   const gr=c.createLinearGradient(0,0,W*.45,H);['#06405c','#12617a','#098f99','#4badab','#8fc6a8'].forEach((v,i)=>gr.addColorStop(i/4,v));c.fillStyle=gr;c.fillRect(0,0,W,H);
   for(let i=0;i<42000;i++){const x=rng()*W,y=rng()*H;c.fillStyle=i%3?'#011f390e':rng()>.97?'#eeffffb9':'#edffff28';c.fillRect(x,y,rng()*10,.5+rng()*1.45)}
   noise(c,W,H,15)
 });
 const ripple=tex(512,512,(c,W,H)=>{c.fillStyle='#777';c.fillRect(0,0,W,H);for(let i=0;i<8500;i++){c.fillStyle=i%2?'#ffffffe1':'#060606c1';c.fillRect(rng()*W,rng()*H,rng()*23,rng()*3)}},6);
 const ocean=M(0xffffff,{map:water,metalness:.28,roughness:.18,bumpMap:ripple,bumpScale:.057});
 surface(M(0x0d535e),seaPts,-.95,-3.3);
 surface(ocean,seaPts,-.92,null,false,true).castShadow=false;
 layer('revetment');
 const rock=new T.DodecahedronGeometry(1,0),rocks=[M(0x666054),M(0x746558),M(0x96857a),M(0x675e52)];
 for(let j=1;j<shore.length;j++){
   const [x,z]=shore[j-1],[u,v]=shore[j];
   if(ramp.includes(coast[j])&&ramp.includes(coast[j-1]))continue;
   const length=Math.hypot(u-x,v-z),dx=(u-x)/length,dz=(v-z)/length;
   for(let t=.23;t<length;t+=.45+rng()*.33){
     for(let n=0;n<2;n++){
       const offset=rng()*.24+n*.47;
       const r=mesh(rock,rocks[Math.floor(rng()*4)],x+t*dx+offset*dz,-.17-.42*n-rng()*.25,z+t*dz-offset*dx);
       r.scale.set(.31+rng()*.37,.28+rng()*.27,.36+rng()*.39);r.rotation.set(rng(),rng(),rng())
     }
   }
 }
 layer('ramp');
 const slip=ramp.map(p=>at(...p));
 const [[ax,az],[bx,bz],[cx,cz]]=slip;
 const w=Math.hypot(cx-bx,cz-bz),run=Math.hypot(ax-bx,az-bz);
 const midX=(bx+cx)/2,midZ=(bz+cz)/2, U=[(cx-bx)/w,(cz-bz)/w],V=[(ax-bx)/run,(az-bz)/run];
 const lip=.064, slope=(lip+.92)/run;
 const concrete=M(0xb6ae99), marine=M(0x657668);
 // A sloping grooved concrete apron continues just below the waterline.
 function rampStrip(start,end,width,m,thick,offset=0,raise=0){
    const t=(start+end)/2;
    const o=b(m,midX+V[0]*t+U[0]*offset,lip-slope*t-thick*.5+raise,midZ+V[1]*t+U[1]*offset,
     width,thick,(end-start)*Math.hypot(1,slope),Math.atan2(-U[1],U[0]));
    o.rotation.x=-Math.atan(slope);
 }
 rampStrip(0,run*1.4,w,concrete,.2);
 for(let i=.35;i<run;i+=.24)rampStrip(i,i+.035,w-.26,i>run*.7?marine:cloud,.022,0,.012);
 for(const side of [-1,1]){
   rampStrip(0,run,w*.029,concrete,.15,side*w*.49,.114);
   // Face the side of the cut where the launch slab drops below the apron.
   const t=run*.5;
   b(concrete,midX+V[0]*t+U[0]*side*w*.5,-.545,midZ+V[1]*t+U[1]*side*w*.5,.21,1.18,run,Math.atan2(-U[1],U[0]));
 }

 poly(tar,[[666,822],[734,772],[803,866],[777,901],[661,869]],.052);
 // Club access gate and gravel approach are set apart from the slipway.
 const gravelTexture=tex(256,256,(c,W,H)=>{c.fillStyle='#b09c7d';c.fillRect(0,0,W,H);noise(c,W,H,86)},1);
 const gravel=M(0xffffff,{map:gravelTexture,bumpMap:gravelTexture,bumpScale:.067});
 poly(gravel,[[779,866],[734,772],[674,691],[725,677],[816,668],[816,766],[792,772],[837,873]],.055);
 const [gx,gz]=at(814,745);
 for(const k of [-1,1]){
    tube(steel,gx,1.96,gz+k*2.13,.101,3.92);
    b(cloud,gx,1.46,gz+k*2.13,.27,2.9,.27)
 }
 b(teal,gx,3.67,gz,.18,.8,4.46);
 sign(gx-.1,3.66,gz,4.19,.64,'LITTLE SHIP CLUB','#164675','#ffffff',-pi/2);
 for(let i=0;i<4;i++){
    const x=26.7+i*1.04,z=-.25-i*.09;
    tube(steel,x,.46,z,.084,.91);tube(gold,x,.847,z,.086,.12)
 }

 const verge=M(0x8b9671);
 // Keep the road to the club gate open. The launch and the service drive
 // meet the pavement independently on the water side of Yabby Street.
 poly(gravel,[[779,866],[836,871],[837,891],[782,886]],.058);
 for(const [u,v,r] of [[688,562,1.48],[701,620,1.68],[762,640,1.28],[767,594,1.81],[718,571,1.65],[757,527,1.5],[810,584,1.23]]){
    const [x,z]=at(u,v);bed(x,z,r,r*.75,u+v)
 }
 for(const [u,v,h] of [[700,591,10.1],[781,553,8.35],[699,509,6.26]]){
    const [x,z]=at(u,v);gum(x,z,h,u+v)
 }
 const steelGrey=M(0x9badaf,{metalness:.38});
 for(let i=0;i<4;i++){
    const x=16.8+i*1.38,z=-14.09;
    tube(steelGrey,x,.51,z,.056,1.02);
    if(i)link(steelGrey,[x-1.38,.94,z],[x,.94,z],.045)
 }

 const lawnPts=[...coast.slice(coast.indexOf(ramp[3])),[1704,64.2],[1704,873],[816,873],[816,683],[750,680],[695,706]];
 poly(lawn,lawnPts,.009);
 const c={...ctx,at:ctx.detailAt||at,poly,shore};
 layer('club');oneClub(c);
 layer('marina');oneWharf(c);
 layer('bank');oneBank(c);
 layer('ferry');
 if(!ctx.separateFerry)ferries(T,g,'one',life.vehicle,life.addPerson);

 // Keep through traffic, the crossing and the bays on the wharf side distinct.
 layer('street');
 const edge=[[-14,.28],[-10,-1.76],[-6,-2],...[0,6.55,16,26,36,100].map(x=>[x,roadAxis(x)-4.12])];
 const inner=[...[100,36,26,16,6.55,0,-6].map(x=>[x,roadAxis(x)+4.12]),[-10,6.62],[-13.18,8.85],[-16.63,13.62],[-18.01,17.1],[-17.8,20]];
 const turnaround=[[-16.98,21.91]];
 for(let i=0;i<=38;i++){const a=-.55+i*(pi+1.27)/38;turnaround.push([-24.95+10.18*Math.cos(a),27.06+10.18*Math.sin(a)])}
 const western=[[-31.36,18.64],[-25.33,11.14],[-19.46,4.74]];
 surface(tar,[...edge,...inner,...turnaround,...western],.042);
 function line(m,a,d,width=.1,y=.053,h=.013){
   const [x,z]=a,[u,v]=d;
   return b(m,(x+u)/2,y,(z+v)/2,Math.hypot(x-u,z-v),h,width,Math.atan2(z-v,u-x))
 }
 const road=x=>[x,roadAxis(x)];
 for(let x=-2;x<98;x+=5.47)line(pale,road(x),road(x+2.05));
 for(const list of [inner,turnaround,western])for(let i=1;i<list.length;i++){
    if(i===6&&list===inner)continue;
    line(cloud,list[i-1],list[i],.165,.099,.148)
 }
 line(cloud,turnaround.at(-1),western[0],.165,.099,.148);
 for(let j=-4;j<=4;j++)b(pale,-6.4+.21*j,.059,2.18+j*.91,3.24,.014,.462,.22);
 for(let k of [-1,1])b(gold,-6.4+k*1.05,.067,2.18+4.64*k,3.52,.027,.55,.22);
 slab(tar,-4.26,7.036,-7.15,-1.87,.044);
 layer('bays');
 for(const [x,z,type] of bays){
    const car=life.vehicle(g,type,Math.floor(x*26)+123);
    car.userData.dynamic=false;car.rotation.y=-pi/2;car.position.set(x,.065,z);
    for(const s of [-1,1])b(pale,x+s*1.35,.062,z,.054,.015,5.21);
    b(cloud,x,.114,-6.53,1.73,.14,.15)
 }
 layer('fittings');
 // The ferry ramp lands in a break between the short parking rows.
 for(const x of [1.55,4.06])tube(steel,x,.58,-5.13,.067,1.14);
 for(const x of [12.5,33,68,94])lamp(x,roadAxis(x)+5.08);
 for(const x of [34,82,97])tube(steel,x,.52,.89,.06,1.04);
 for(const [x,z] of [[8.45,-4.9]]){
    tube(steel,x,1.43,z,.048,2.86);sign(x,2.51,z,1.6,.52,'BOAT RAMP','#174364','#ffffff',.44)
 }
 for(const [x,z,h] of [[-11,-3.5,9.3],[-36.3,34.2,7.3],[-39,30.23,9],[-33,38.65,8.5],[-19,38.9,8.2],[-16.3,33,7],[-15.7,14.2,6.8],[13.3,11.55,7.3],[19.2,-12.8,9]]){
    gum(x,z,h,100+Math.floor(500*rng()));bed(x,z,1.25,1.04,Math.floor(500*rng()))
 }
 surface(verge,[[-15,41.95],[-45.9,41.95],[-45.9,34.6],[-36.1,29.2],[-34.3,33.52],[-29,37.34],[-23,38],[-18.56,35.74],[-15,32.31]],.012);
 for(let i=0;i<8;i++)bed(-19-i*3.37,39.64,2.2,1.68,114+i);
 // Translink shelter follows the bend, looking into the turning lane.
 layer('shelter');
 const stop=new T.Group();stop.position.set(-23.35,.014,6.7);stop.rotation.y=.88;g.add(stop);
 const start=g.children.length;
 b(steel,0,2.59,0,5.33,.14,1.97);
 for(let u of [-2.45,2.45])b(steel,u,1.27,-.62,.115,2.54,.115);
 for(let i=-15;i<=15;i++)b(i%6?steel:teal,.15*i,1.43,-.6,.065,1.89,.063);
 b(cloud,0,.49,0,4.8,.115,.5);sign(0,2.19,-.51,3.5,.53,'TRANSLink','#963b30','#ffffff');
 for(const item of g.children.slice(start))stop.add(item);
 people(-10,8.32,6.5,8.5,2);people(19,9.59,30,9.81,1);
 people(-20.25,4.97,-14.21,-.9,1);people(38,.79,57,.79,1);
 layer('traffic');
 const curve=shuttleRoute(T),len=curve.getLength();
 const traffic=trafficPhases.map(([type,offset],i)=>[life.vehicle(g,type,263+i),offset]);
 return t=>{
   ripple.offset.set(t*.007,t*.011);
   for(const [car,offset] of traffic){
      const s=(t*4.25/len+offset)%1,p=curve.getPointAt(s),v=curve.getTangentAt(s);
      car.position.copy(p);car.rotation.y=-Math.atan2(v.z,v.x);car.visible=p.x<93.5
   }
 }
}
