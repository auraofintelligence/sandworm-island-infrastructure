// One alignment supplies the position of the road, its painted lines and every vehicle.
// (u, v) are coordinates on the Queensland concept sheet. Scene lengths are in metres.
export function traffic({T,g,life,at,sc,path,patch,place,stripe,post,lawn,pale,paving,tar,gold,blue,cloud,top}){
 const pi=Math.PI;
 const spline=points=>{
   const c=new T.CatmullRomCurve3(points.map(([u,v])=>{const [x,z]=at(u,v);return new T.Vector3(x,.055,z)}));
   // Put every knot on the length table so short bends and long straights meet smoothly.
   c.arcLengthDivisions=(points.length-1)*96;
   return c
 };
 const edge=(u,v,U,V,w=.11,colour=pale)=>stripe(u,v,U,V,w,colour,.065);
 function arrow(u,v,du,dv){
   const scale=sc/Math.hypot(du,dv),a=du*scale,b=dv*scale;
   edge(u-a*1.6,v-b*1.6,u+a*.85,v+b*.85,.17);
   for(const s of [-1,1])edge(u+a*.9,v+b*.9,u-a*.16+s*b*.59,v-b*.16-s*a*.59,.17)
 }
 let serial=27;
 function park(u,v,a=0,type='car'){
   const car=life.vehicle(g,type,++serial),[x,z]=at(u,v);
   car.position.set(x,.055,z);car.rotation.y=a;car.userData.dynamic=false;
 }
 // Junner Street. Both travel lanes are clear along the entire approach.
 const road=[[999,top],[983,270],[965,360],[956,412],[963,452]];
 path(road,tar,8,.021);
 const centre=spline(road),[originX,originZ]=at(0,0);
 function roadPoint(t,offset=0){
   const p=centre.getPointAt(t),d=centre.getTangentAt(t);
   return [sc*(p.z-d.x*offset-originZ),sc*(originX-p.x-d.z*offset)]
 }
 for(let j=0;j<12;j++)edge(...roadPoint((j+.25)/12),...roadPoint((j+.76)/12),.14);
 // Six inset parallel bays between the footpath and the road, on the water side.
 const inner=[],outer=[];
 for(let j=0;j<=6;j++){
   const t=.184+j*.091;
   inner.push(roadPoint(t,-4.07));
   outer.push(roadPoint(t,-7.35));
   edge(...inner[j],...outer[j],.102);
   if(j){
     edge(...inner[j-1],...inner[j],.13);
     const m=t-.0455,d=centre.getTangentAt(m);
     if(j!==3)park(...roadPoint(m,-5.92),-Math.atan2(-d.z,-d.x),j%3?'car':'suv')
   }
 }
 patch([...inner,...outer.reverse()],tar,.019);
 for(const t of [.36,.8]){
   const d=centre.getTangentAt(t);
   arrow(...roadPoint(t,2),d.z,-d.x);
   arrow(...roadPoint(t,-2),-d.z,d.x)
 }
 // Clockwise circulation. Broaden the throat on both approaches for the bus.
 patch([[943,418],[969,418],[983,448],[1000,456],[990,493],[929,471]],tar,.023);
 post(tar,965,480,12.36,.045);post(pale,965,480,6.1,.115);post(lawn,965,480,5.35,.14);
 for(const [a,b] of [[.45,1.62],[2.71,3.93],[5.35,5.59]]){
   const dot=t=>[965+37.4*Math.cos(t),480+37.4*Math.sin(t)];
   for(let t=a;t<b;t+=.10)edge(...dot(t),...dot(Math.min(b,t+.10)),.125)
 }
 for(let k=0;k<4;k++){
   const t=k*pi/2+.38;
   arrow(965+29*Math.cos(t),480+29*Math.sin(t),-Math.sin(t),Math.cos(t))
 }
 // Existing vehicle ferry apron. Derive the diagonal queues and markings together.
 patch([[948,489],[977,502],[955,537],[1001,557],[972,703],[954,773],[996,788],[997,832],[975,837],[954,886],[916,877],[878,868],[811,849],[767,817],[807,746],[846,645],[895,557]],tar);
 patch([[974,510],[986,506],[1008,513],[1023,533],[1017,572],[991,545],[981,546],[969,542],[965,526]],lawn,.043);
 path([[955,500],[919,530],[889,609],[840,724],[790,810]],tar,6.95,.021);
 path([[779,799],[816,708],[858,603],[894,525],[920,441],[943,301],[957,207]],paving,3.3,.036);
 const lane=(j,v)=>818+j*27+(790-v)*(.405-j*.063);
 for(let j=-.5;j<=3.5;j++){
   edge(lane(j,604),604,lane(j,810),810,.12);
   if(j===3.5)break;
   const n=j+.5;
   for(let i=0;i<5+n;i++){
     const v=790-i*20;
     if((i+2*n)%5!==2)park(lane(n,v),v,pi-Math.atan(.405-n*.063),i%3?'car':'suv')
   }
   arrow(lane(n,622),622,-.405+n*.063,1)
 }
 edge(lane(-.5,810),810,lane(3.5,810),810,.29);edge(870,837,960,851,.22,gold);
 // Public bays on the west side of the island and staff bays beside the ticket office.
 for(let j=0;j<=14;j++){
   const v=552+j*8.8,u=986-(v-556)*.18;
   edge(u-9,v-1.62,u+9,v+1.62,.094);
   if(j<14&&j%4!==3)park(u-.792,v+4.4,pi/2-Math.atan(.18))
 }
 for(let j=0;j<=5;j++){
   const u=946+j*9;
   edge(u,807,u,825);
   if(j<5&&j!==2)park(u+4.5,816)
 }
 // One-way loop with a clear return aisle between the two public parking rows.
 const east=[[986,473],[1051,475],[1103,480],[1132,493],[1142,518],[1143,575],[1143,707],[1141,789],[1125,816],[1100,822],[1073,812],[1062,786],[1078,749],[1079,687]];
 path(east,tar,10.65,.025);
 patch([[1022,485],[1121,494],[1131,730],[1085,770],[1041,755],[1039,514]],tar);
 patch([[1107,733],[1129,730],[1128,804],[1103,813],[1081,792]],tar,.022);
 patch([[1104,743],[1125,724],[1126,775],[1116,788],[1102,785],[1094,770]],lawn,.043);
 for(const k of [-1,1]){
   const u=1079+k*20;
   for(let j=0;j<=25;j++){
     const v=509.8+j*8.45;
     edge(u-9,v,u+9,v,.096);
     if(j===25)break;
     if(j===21||j===23){
       for(let i=-8;i<6;i+=4)edge(u+i,v+1.5,u+i+3,v+6.95,.112,gold);
       continue
     }
     if(j===20||j===22)place(blue,u,v+4.2,17.2,8,.027,.012);
     if((j*7+k*4+14)%13<10)park(u,v+4.2,k*pi/2,j%4?'car':'suv')
   }
 }
 // Three bus layovers, separate from the through lane. Passenger set-down at the shelter.
 for(const v of [556,602,648]){
   for(const k of [-1,1])edge(1147,v+k*22,1158,v+k*22,.128,gold);
   edge(1147,v-22,1147,v+22,.108,gold);
   park(1152.5,v,pi,'bus')
 }
 place(tar,1093,847,79,12,.019,.014);
 park(1087,847,pi/2,'suv');park(1111,847,pi/2);
 for(const [u,side] of [[1052,-1],[1104,1]]){
   place(paving,u,751,16,22,.033,.035);
   place(paving,u+side*3,731,8,18,.033,.035);
   place(gold,u-side*6,751,3.1,11,.069,.006)
 }
 for(let j=0;j<9;j++){
   place(pale,1052,462+j*3,13,1.6,.055,.012);
   place(pale,1063+j*3.57,751,1.8,11,.055,.011)
 }
 for(let j=0;j<8;j++)if(j!==4)edge(1001+j*12,474,1007+j*12,474,.113);
 for(const [u,v,a,b] of [[1021,466,1,.05],[1021,482,-1,-.05],[1138,573,0,1],[1138,681,0,1],[1138,786,0,1],[1103,821,-1,0],[1079,698,0,-1],[1079,602,0,-1],[1079,547,0,-1]])arrow(u,v,a,b);
 // Planting and the continuous footpath at the waterfront.
 patch([[1159,502],[1174,489],[1207,490],[1230,493],[1242,648],[1246,757],[1227,742],[1204,717],[1191,630],[1164,605]],lawn,.028);
 patch([[984,706],[1011,665],[1033,667],[1040,775],[1029,818],[999,820],[992,794],[975,788],[966,761]],lawn,.031);
 patch([[1000,377],[1016,414],[1093,443],[1220,480],[1199,492],[1090,468],[990,441]],lawn,.019);
 // Keep both directions on the left of travel. Hide vehicles only when they leave the block.
 const inbound=[[1011,top-23],[1005,top],[989,270],[971,360],[963,410],[965,428],[976,448],[995,462],[1020,466],[1062,468],[1103,472],[1125,481],[1137,504],[1138,535],[1138,661],[1143,686],[1147,707],[1147,730],[1145,752],[1139,787],[1125,811],[1102,820],[1079,813],[1067,792],[1070,767],[1078,744],[1079,710],[1079,548],[1078,512],[1067,493],[1042,483],[1018,482],[1000,489],[985,503],[966,509],[946,502],[936,484],[939,461],[948,434],[950,412],[959,360],[977,270],[993,top],[999,top-23]];
 const route=spline(inbound),length=route.getLength();
 // Build time along the road once. Slow for bends, walk past crossings and stop at the shelter.
 const steps=Math.ceil(length/.6),step=length/steps,limits=[];
 const [stopX,stopZ]=at(1147,725),[northX,northZ]=at(1052,474),[southX,southZ]=at(1076,751);
 let stop,cross,bestStop=Infinity,bestCross=Infinity;
 for(let i=0;i<=steps;i++){
   const p=route.getPointAt(i/steps),a=route.getTangentAt(Math.max(0,i-5)/steps),b=route.getTangentAt(Math.min(steps,i+5)/steps);
   const k=a.distanceTo(b)/(step*10),ds=Math.hypot(p.x-stopX,p.z-stopZ),dc=Math.hypot(p.x-southX,p.z-southZ);
   if(ds<bestStop){stop=i;bestStop=ds}
   if(dc<bestCross){cross=i;bestCross=dc}
   const near=dc<7||Math.hypot(p.x-northX,p.z-northZ)<9||ds<10;
   limits.push(near?1.52:Math.min(6,Math.sqrt(1.38/Math.max(k,.001))))
 }
 function schedule(bus){
   const speeds=limits.slice(),time=[0],dwell=bus?6:0;
   if(bus)speeds[stop]=0;
   for(let i=1;i<=steps;i++)speeds[i]=Math.min(speeds[i],Math.sqrt(speeds[i-1]**2+2*step*1.05));
   for(let i=steps-1;i>=0;i--)speeds[i]=Math.min(speeds[i],Math.sqrt(speeds[i+1]**2+2*step*1.28));
   for(let i=1;i<=steps;i++)time[i]=time[i-1]+2*step/(speeds[i]+speeds[i-1]);
   function progress(t){
     if(t>=time[stop])t=Math.max(time[stop],t-dwell);
     let lo=0,hi=steps;
     while(hi>lo+1){
       const mid=(hi+lo)>>1;
       if(t>=time[mid])lo=mid;else hi=mid
     }
     const dt=t-time[lo],a=(speeds[hi]-speeds[lo])/(time[hi]-time[lo]);
     return Math.min(1,(lo*step+dt*(speeds[lo]+.5*a*dt))/length)
   }
   return {duration:time[steps]+dwell,crossing:time[cross]+dwell,progress}
 }
 const coach=schedule(true),light=schedule(false),period=coach.duration;
 const fleet=['bus','car','suv','suv','car','car','suv','car'];
 const cars=fleet.map((type,i)=>{
   const bus=type==='bus',timing=bus?coach:light;
   const offset=1+timing.crossing/timing.duration-(i+.5)/fleet.length;
   return {car:life.vehicle(g,type,++serial),offset,timing,margin:bus?5.89:2.53}
 });
 // People cross between vehicle arrivals, then wait off the carriageway before the return.
 for(const k of [-1,1]){
   const [x,z]=at(1052,751+k*2.7),[X,Z]=at(1100,751+k*2.7);
   const person=life.addPerson(g,x,.079,z,X,Z,407+k);
   person.duration=person.length/1.34;
   person.pause=period/4-person.duration;
   person.delay=person.duration/2+k*.38
 }
 const xMax=at(999,top)[0];
 const drive=t=>{
   for(const {car,offset,timing,margin} of cars){
     const u=timing.progress(((t/period+offset)%1)*timing.duration);
     const p=route.getPointAt(u),v=route.getTangentAt(u);
     car.position.copy(p);car.rotation.y=-Math.atan2(v.z,v.x);car.visible=p.x<xMax-margin
   }
 };
 drive.period=period;
 return drive
}
