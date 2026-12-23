// Illustrative longitudinal section. One unit is the radius of the supplied
// face. Stations along the train increase towards -Z. The +X side is open.
const fitted=[0,2.35,4.95,7.46,9.97,12.48];
// The replay builds 1.5 m rings. Its transfer bridge is longer by this much, so
// the rams, erector and hoist have room. The gantries keep their own size.
export const bridgeExtra=.49;
export const breaks=fitted.map((v,i)=>i>1?v+bridgeExtra:v);
// The cutter has to cut a slightly wider hole than the wall it leaves behind:
// 14 ft against 13.5 ft on the published machine. `overcut` widens the cutter
// and shield by that much. `skirt` adds the tail skin, which reaches back over
// the newest ring so no sand is ever open while the next ring goes in. Only a
// straight drive can use the skirt. It is too stiff for the cutaway's dive.
export const overcut=14/13.5;
export function train(T,head,{articulated=false,wide=1,skirt=0}={}){
 const frame=new T.Group();frame.name='Shield and back-up train';
 const pi=Math.PI,tau=2*pi,V=T.Vector3,face=6.31;
 const p=(x,y,s)=>new V(x,1+y,face-s);
 // The section replay places each rigid module independently. The library
 // keeps its fixed side cutaway, including stationary tunnel lining and rails.
 const longer=articulated?bridgeExtra:0;
 const modules=articulated?breaks.slice(1).map((end,i)=>{
   const pivot=new T.Group(),body=new T.Group(),mid=(end+breaks[i])/2;
   pivot.name=['Shield','Bridge','Hydraulic gantry','Pumps','Power gantry'][i];
   pivot.position.copy(p(0,0,mid));body.position.copy(p(0,0,i>1?(fitted[i]+fitted[i+1])/2:mid)).negate();
   pivot.add(body);frame.add(pivot);return body
 }):[];
 let owner=modules[0]||frame;
 head.position.copy(p(0,0,0));head.scale.set(wide,wide,1);owner.add(head);
 const enamel=0xe7e7df,grey=0x8b959e,iron=0x505c65,nickel=0xd4d8d8,
   navy=0x213779,blue=0x315d99,coal=0x181d25,orange=0xea882d,
   oil=0xffbe2f,moss=0x267768,black=0x10171d;
 const paint=new T.MeshStandardMaterial({roughness:.49,metalness:.24});
 const metal=new T.MeshStandardMaterial({roughness:.29,metalness:.52});
 const flat=new T.MeshStandardMaterial({roughness:.87,metalness:.05});
 const unit=new T.BoxGeometry(),cylinder=new T.CylinderGeometry(1,1,1,28),
    pipe=new T.CylinderGeometry(1,1,1,10),hex=new T.CylinderGeometry(1,1,1,6);
 const batches=new Map(),pose=new T.Object3D(),axis=new V(0,1,0);
 function put(g,c,loc,w,h,d,m=paint,orientation=0){
   pose.position.copy(loc);pose.scale.set(w,h,d);
   if(typeof orientation==='number')pose.rotation.set(0,0,orientation);
   else pose.quaternion.copy(orientation);
   pose.updateMatrix();
   const key=owner.id+'/'+g.id+'/'+m.id;
   if(!batches.has(key))batches.set(key,{g,m,parts:[],owner});
   batches.get(key).parts.push([pose.matrix.clone(),c])
 }
 const box=(c,x,y,s,w,h,d,m=paint,a=0)=>put(unit,c,p(x,y,s),w,h,d,m,a);
 function beam(c,a,b,r,m=metal,g=pipe){
   const delta=b.clone().sub(a);
   put(g,c,a.clone().lerp(b,.5),r,delta.length(),r,m,
      new T.Quaternion().setFromUnitVectors(axis,delta.normalize()))
 }
 function drum(c,x,y,start,end,r,m=metal,g=cylinder){
   beam(c,p(x,y,start),p(x,y,end),r,m,g)
 }
 const pin=(c,x,y,s,r,w,m=metal,g=cylinder)=>put(g,c,p(x,y,s),r,w,r,m,pi/2);
 const arcCache=new Map();
 function arc(c,r,R,s,d,a=0,b=tau,m=paint){
   const key=[r,R,d,a,b].join('/');
   if(!arcCache.has(key)){
     const shape=new T.Shape();
     shape.moveTo(R*Math.cos(a),R*Math.sin(a));
     shape.absarc(0,0,R,a,b,false);shape.lineTo(r*Math.cos(b),r*Math.sin(b));
     shape.absarc(0,0,r,b,a,true);shape.closePath();
     arcCache.set(key,new T.ExtrudeGeometry(shape,{depth:d,curveSegments:36,bevelEnabled:false}))
   }
   put(arcCache.get(key),c,p(0,0,s+d),1,1,1,m)
 }
 function hose(c,points,r=.009){
   const line=new T.CatmullRomCurve3(points.map(q=>p(...q)));
   put(new T.TubeGeometry(line,28,r,7,false),c,new V(),1,1,1,flat)
 }

 // Cut-open shield. The transverse drive plate, bearing, drive motors
 // and paired thrust cylinders remain exposed on the viewing side.
 arc(0x9c926e,.932,.989*wide,.129,.108);
 // The replay supplies the moving tail hardware and needs the outer annulus
 // clear for segment placement behind the shortened shield.
 arc(grey,.957*wide,.991*wide,.237,articulated?2.18-.237:2.104,1.51,4.85);
 for(const s of articulated?[.389,1.19]:[.389,1.19,2.23]){
   arc(enamel,s===.389?.33:.759,.982*wide,s,.094);
   arc(iron,.95*wide,.982*wide,s+.094,.013)
 }
 if(skirt){
   // Tail skin, with three rows of wire brushes against the finished ring.
   arc(0xdfe4e1,1.0075,.991*wide,2.18,skirt-2.18,1.51,4.85);
   arc(iron,1.0075,.991*wide+.0015,2.17,.02,1.51,4.85);
   for(const s of [.12,.075,.03])arc(coal,1.0005,1.0075,skirt-s,.022,1.51,4.85)
 }
 drum(iron,0,0,.146,1.063,.198);
 drum(nickel,0,0,.185,.388,.293);
 drum(iron,0,0,.489,.687,.413);
 drum(enamel,0,0,.688,.772,.444);
 drum(iron,0,0,.77,.991,.307);
 drum(nickel,0,0,.958,1.088,.234);
 for(let i=0;i<12;i++){
   const a=(i+.5)*tau/12,c=Math.cos(a),s=Math.sin(a);
   box(iron,.65*c,.65*s,.305,.664,.039,.18,paint,a);
   const x=.51*c,y=.51*s;
   drum(grey,x,y,.487,.66,.107);
   drum(i%3?navy:blue,x,y,.65,.962,.085,paint);
   drum(nickel,x,y,.81,.85,.089);
   drum(iron,x,y,.961,1.006,.064);
   for(const f of [-1,1]){
     const X=.861*c-.054*s*f,H=.861*s+.054*c*f;
     drum(enamel,X,H,.481,1.23,.043,paint);
     drum(iron,X,H,1.245,1.32,.047);
     if(!articulated){
       drum(nickel,X,H,1.32,2.154,.029);
       drum(grey,X,H,2.157,2.201,.045)
     }
     drum(iron,X,H,.375,.392,.03,metal,hex)
   }
   if(!articulated)box(enamel,.86*c,.86*s,2.198,.138,.213,.066,paint,a)
 }
 // Illustrative pressure pickups on the fixed chamber wall. Each port
 // lies between two ribs, with a short plugged lead back to the plate.
 // Group separately so a head change or rotation cannot move the sensors.
 if(articulated){
   const shield=owner;
   owner=new T.Group();owner.name='Fixed pressure sensors';shield.add(owner);
   const cyan=0x34edf3,mark=new T.MeshBasicMaterial({toneMapped:false});
   for(let i=-2;i<=2;i++){
     const a=i*pi/6,c=Math.cos(a),s=Math.sin(a);
     const point=(r,t,d)=>p(r*c-t*s,r*s+t*c,d);
     const axial=(colour,r,t,d1,d2,width,g=cylinder)=>
       beam(colour,point(r,t,d1),point(r,t,d2),width,metal,g);
     const cap=(colour,r1,r2,width,m=metal)=>
       beam(colour,point(r1,0,.318),point(r2,0,.318),width,m,cylinder);
     // Bolted diaphragm flange, gland and radial transmitter body.
     axial(iron,.796,0,.376,.389,.083);
     axial(nickel,.796,0,.369,.376,.074);
     axial(coal,.796,0,.344,.369,.038,hex);
     for(const sign of [-1,1])for(const t of [-.046,.046])
       axial(iron,.796+.046*sign,t,.361,.369,.008,hex);
     cap(iron,.746,.865,.047);
     cap(nickel,.754,.775,.05);
     cap(black,.832,.845,.049);
     cap(cyan,.845,.861,.054,mark);
     cap(iron,.861,.886,.062);
     cap(nickel,.886,.897,.064);
     cap(cyan,.897,.91,.058,mark);
     cap(coal,.91,.917,.044);
     cap(0x087c85,.917,.92,.035,paint);
     cap(cyan,.92,.922,.016,mark);
     for(let j=0;j<4;j++){
       const theta=(j+.5)*pi/2,t=.052*Math.cos(theta),d=.318+.052*Math.sin(theta);
       beam(iron,point(.91,t,d),point(.914,t,d),.0055,metal,hex)
     }
     // Cable ferrule, strain relief and right-angle bulkhead connector.
     const lead=(colour,t,u,h,g=pipe)=>
       beam(colour,point(.79,t,.318),point(.79,u,.318),h,metal,g);
     lead(nickel,.042,.065,.019,hex);
     lead(black,.065,.082,.014);
     lead(coal,.082,.13,.009);
     axial(iron,.79,.13,.304,.389,.017);
     axial(nickel,.79,.13,.368,.389,.026,hex)
   }
   owner=shield
 }
 // Six stays tie the stationary race back to the shield diaphragm.
 // Their feet sit between the thrust barrels, leaving the centre open.
 if(articulated){
   const shield=owner;
   owner=new T.Group();owner.name='Bearing stays';shield.add(owner);
   for(let k=0;k<6;k++){
     const a=(k+.5)*tau/6,c=Math.cos(a),s=Math.sin(a);
     const point=(r,u)=>p(r*c,r*s,u);
     box(enamel,.778*c,.778*s,1.305,.114,.147,.042,paint,a);
     beam(grey,point(.78,1.32),point(.472,1.835),.045,metal,cylinder);
     box(enamel,.47*c,.47*s,1.842,.075,.128,.036,paint,a);
     for(const sign of [-1,1]){
       drum(iron,.798*c-sign*.049*s,.798*s+sign*.049*c,1.326,1.342,.014,metal,hex)
     }
   }
   arc(black,.482,.556,2.133,.005);
   owner=shield
 }
 // Segment erector with outer bearing, indexed bolt circle and pickup shoe.
 arc(iron,.468,.573,1.889,.244);
 arc(enamel,.426,.579,1.86,.05);
 arc(nickel,.463,.601,2.138,.059);
 for(let i=0;i<28;i++){
   const a=tau*i/28,x=.534*Math.cos(a),y=.534*Math.sin(a);
   drum(iron,x,y,1.839,1.866,.017,metal,hex);
   box(iron,.576*Math.cos(a),.576*Math.sin(a),2.037,.022,.063,.086,paint,a)
 }
 if(!articulated){
   box(iron,.202,-.565,2.02,.331,.202,.306,paint,.344);
   box(orange,.235,-.674,2.02,.41,.063,.389,paint,.344)
 }
 // Sloping transfer tube leading up to the crown belt.
 const inlet=p(0,articulated?-.386:-.482,.97),outlet=p(0,.674,4.519+longer);
 const at=t=>inlet.clone().lerp(outlet,t);
 const split=(breaks[1]-.97)/(4.519+longer-.97);
 beam(grey,inlet,at(split),.123,paint,cylinder);
 for(const t of [0,.18,.38])beam(nickel,at(t),at(t+.019),.138,metal,cylinder);
 owner=modules[1]||frame;
 beam(grey,at(split),outlet,.123,paint,cylinder);
 for(const t of [.6,.8,.95])beam(nickel,at(t),at(t+.019),.138,metal,cylinder);
 beam(blue,at(.98),at(1+.266/(3.549+longer)),.104,paint,cylinder);
 box(iron,0,.58,4.527+longer,.305,.146,.332);
 // Back lining and exposed invert. The visible seams are individual rings.
 if(!articulated)for(let i=0;i<33;i++){
   const z=2.356+i*.31;
   arc(i%3?0x6e797e:0x727f86,.908,.991,z,.304,1.52,5.509,flat);
   for(let j=0;j<3;j++){
     const a=2.183+j*1.165+(i%2)*.283;
     box(iron,.907*Math.cos(a),.907*Math.sin(a),z+.152,.008,.011,.304,flat,a)
   }
 }
 // The replay leaves this entire span open around the screw so the
 // travelling erector can pick up sectors and sweep the next ring.
 if(!articulated)for(const sign of [-1,1]){
   const x=.471*sign;
   box(iron,x,-.72,7.704,.073,.105,9.74);
   box(nickel,x,-.665,7.704,.083,.018,9.74,metal);
   // Lattice bridge over the first lining rings.
   box(enamel,x,-.34,3.662,.09,.094,2.674);
   box(iron,x,-.406,3.662,.066,.044,2.674);
   box(enamel,x,.342,3.662,.079,.075,2.674);
   for(let i=0;i<7;i++){
     const s=2.387+i*.417;
     box(enamel,x,.017,s,.042,.664,.042);
     if(i%2===0)box(iron,x,-.362,s,.104,.106,.022)
   }
   for(const y of [-.216,-.046,.124])drum(nickel,x,y,2.343,4.969,.009,metal,pipe);
   for(let j=0;j<5;j++){
     const x0=sign*(.192+j*.048);
     hose(j===1?blue:coal,[[x0,-.21,2.197],[x0,-.325,2.635],
      [x0,-.419-j*.019,3.947],[x0,-.517-j*.023,4.667],[x0,-.316,5.275]])
   }
 }
 if(!articulated){
   box(iron,0,-.352,3.65,.92,.04,2.634);
   arc(enamel,.767,.798,2.71,1.46,.879,2.263)
 }
 // The two stacks of three segments pass under the portal floor at +.05.
 // The wheels touch the two external rails at x = ±.60, y = −.57.
 function portal(a,centre,coupled,trim){
   // Leave room for the hoist over the rear stack, even when the two
   // chassis pitch in opposite directions. Keep the rear coupler fixed.
   centre+=trim/2;
   box(grey,0,.067,centre,1.21,.034,2.365-trim);
   box(iron,0,.406,centre,1.2,.027,2.361-trim);
   for(const f of [-1,1]){
     const x=f*.608;
     for(const y of [.078,.41])box(enamel,x,y,centre,.059,.057,2.38-trim);
     for(const offset of [.058+trim,2.302]){
       box(enamel,x,.243,a+offset,.052,.388,.101);
       box(iron,x,.078,a+offset,.055,.083,.121);
       if(f>0)box(enamel,0,.406,a+offset,1.217,.064,.094)
     }
     for(const z of [a+.292+trim,a+2.068]){
       box(enamel,x,-.177,z,.052,.506,.09);
       box(iron,x,-.422,z,.061,.086,.443);
       box(orange,f*.644,-.446,z,.018,.075,.407);
       for(const u of [-.108,.108]){
         pin(coal,f*.6,-.486,z+u,.084,.052);
         pin(grey,f*.638,-.486,z+u,.061,.024);
         pin(nickel,f*.66,-.486,z+u,.032,.022);
         pin(iron,f*.677,-.486,z+u,.016,.014,metal,hex)
       }
     }
     // Junction blocks tie both ends of the flexible inter-gantry lines
     // to the adjoining roof and floor rather than leaving loose ends.
     if(!trim)box(iron,x*.82,.152,a+.2,.066,.185,.098);
     if(coupled){
       box(iron,x*.82,.322,a+2.188,.055,.15,.042);
       drum(grey,x,.078,a+2.351,a+2.532,.027);
       for(let k=0;k<3;k++){
         const y=.348-.04*k;
         hose(k===1?orange:coal,[[x*.82,y,a+2.188],[x*.87,y-.029,a+2.36],
           [x*.89,y-.123,a+2.49],[x*.82,y-.12,a+2.71]],.012)
       }
     }
   }
   if(trim){
     // Carry the supply pack, side runs and their mounts on the shorter
     // deck. Only the equipment bay contracts, never the wheels or coupler.
     const bay=new T.Group(),rear=fitted[3];
     bay.name='Hydraulic equipment bay';
     bay.scale.z=1-trim/(rear-fitted[2]);
     bay.position.z=(face-rear)*(1-bay.scale.z);
     owner.add(bay);
     owner=modules[2]=bay;
     box(iron,-.322,.088,6.176,.344,.009,1.77);
     box(iron,.334,.089,6.745,.208,.011,.823);
     box(iron,.308,.383,5.103,.081,.022,.078);
     box(iron,.349,.355,6.279,.081,.079,.078);
   }
 }
 // Three modular gantries with low bogies, cross members and couplers.
 const pitch=2.51;
 for(let j=0;j<3;j++){
   owner=modules[j+2]||frame;
   const a=4.958+j*pitch,centre=a+1.18;
   if(articulated){portal(a,centre,j<2,j===0?.75:0);continue}
   box(grey,0,-.422,centre,1.12,.048,2.365);
   box(iron,0,.403,centre,1.094,.034,2.361);
   for(const f of [-1,1]){
     const x=f*.526;
     for(const y of [-.447,.418])box(enamel,x,y,centre,.091,.078,2.381);
     box(iron,x,-.462,centre,.095,.012,2.33);
     for(const offset of [.058,2.302]){
       box(enamel,x,0,a+offset,.089,.862,.095);
       box(grey,x,-.337,a+offset,.097,.164,.138);
       if(f===1)box(enamel,0,.378,a+offset,1.09,.068,.07)
     }
     for(const z of [a+.292,a+2.068]){
       box(iron,f*.463,-.493,z,.154,.083,.437);
       box(orange,f*.538,-.532,z,.031,.097,.397);
       for(const u of [-.108,.108]){
         pin(coal,f*.471,-.571,z+u,.084,.117);
         pin(grey,f*.539,-.571,z+u,.069,.026);
         pin(nickel,f*.557,-.571,z+u,.032,.033);
         pin(iron,f*.581,-.571,z+u,.016,.021,metal,hex)
       }
     }
     if(j<2){
       drum(grey,x,-.435,a+2.351,a+2.532,.032);
       for(let k=0;k<3;k++){
         const y=.158-.049*k;
         hose(k===1?orange:coal,[[x*.82,y,a+2.188],[x*.87,y-.038,a+2.36],
          [x*.89,y-.165,a+2.49],[x*.82,y-.163,a+2.71]],.012)
       }
     }
   }
 }
 // Belt, return run, head and tail drums, brackets and trough rollers.
 if(!articulated){
 box(coal,0,.542,8.526,.342,.031,7.712,flat);
 box(black,0,.457,8.526,.342,.015,7.712,flat);
 for(const z of [4.67,12.382])pin(iron,0,.498,z,.056,.382);
 for(const f of [-1,1])box(grey,f*.206,.521,8.526,.03,.052,7.798);
 for(let i=0;i<20;i++){
   const z=4.798+i*.391;
   pin(i%3?orange:iron,0,.501,z,.027,.459,paint);
   for(const f of [-1,1])box(enamel,f*.213,.486,z,.032,.123,.027);
   box(i%3?0x94734e:0x735a41,0,.564,z,.24,.036+(i%3)*.017,.405,flat)
 }
 }
 // Keep the same stations and fittings in both views. The replay packages
 // them on a shallower upper deck, preserving round vessels and reel ends.
 const scale=articulated?.398:1;
 const level=y=>articulated?.249+y*scale:y;
 const cabinet=(c,x,y,s,w,h,d)=>box(c,x,level(y),s,w,h*scale,d);
 const vessel=(c,x,y,s,e,r,m)=>drum(c,x,level(y),s,e,r*scale,m);
 const spool=(c,x,y,s,r,w)=>pin(c,x,level(y),s,r*scale,w);
 const cable=(c,points,r)=>hose(c,points.map(([x,y,s])=>[x,level(y),s]),r*scale);
 owner=modules[2]||frame;
 // First gantry carries cable loops, cabinets and a bank of accumulators.
 cabinet(grey,-.322,-.026,6.176,.342,.739,1.765);
 for(let i=0;i<5;i++){
   const s=5.42+i*.352;
   cabinet(enamel,-.135,-.056,s,.035,.636,.338);
   cabinet(iron,-.11,.094,s,.022,.062,.208);
   for(let k=0;k<3;k++)cabinet(k===1?oil:moss,-.095,.09,s-.058+.058*k,.01,.019,.026)
 }
 for(let i=0;i<6;i++)cable(i===4?blue:black,[[.308,.316,5.103],
   [.311,.116,5.254],[.344,-.062-.047*i,5.64],[.362,-.015-.047*i,6.013],[.349,.181,6.279]],.013);
 for(let i=0;i<4;i++){
   const s=6.441+i*.203;
   for(const [colour,y,r,h] of [[navy,-.186,.085,.412],[oil,-.198,.087,.131],
     [coal,.037,.058,.035],[nickel,.085,.022,.081],[orange,.114,.044,.021]])
     put(cylinder,colour,p(.334,level(y),s),r,h*scale,r);
 }
 vessel(iron,.334,.115,6.416,7.234,.018);
 owner=modules[3]||frame;
 // Second gantry carries a horizontal vessel and two pump assemblies.
 vessel(enamel,.118,.128,7.775,9.513,.189,paint);
 for(const z of [7.758,8.076,9.206,9.508])vessel(grey,.118,.128,z,z+.022,.196);
 for(const z of [7.86,8.742]){
   vessel(oil,.246,-.269,z,z+.356,.116,paint);
   vessel(iron,.246,-.269,z+.356,z+.423,.064);
   vessel(moss,.246,-.269,z+.423,z+.712,.092,paint);
   cabinet(iron,.246,-.375,z+.298,.267,.051,.763);
   for(let i=0;i<6;i++)vessel(nickel,.246,-.269,z+.452+i*.042,z+.465+i*.042,.096);
   cable(iron,[[.292,-.25,z+.481],[.398,-.168,z+.38],[.385,.085,z+.25],
     [articulated?.185:.261,.118,z+.216]],.029)
 }
 owner=modules[4]||frame;
 // Third gantry carries louvred electrical enclosures and a hose reel.
 cabinet(enamel,.056,-.038,10.803,.817,.704,1.095);
 for(let i=0;i<3;i++){
   const s=10.452+i*.354;
   cabinet(grey,.467,-.034,s,.025,.659,.344);
   cabinet(enamel,.485,-.034,s,.018,.634,.318);
   for(let j=0;j<8;j++)cabinet(iron,.498,.194-j*.031,s,.013,.012,.236);
   cabinet(black,.503,-.191,s-.091,.015,.092,.018)
 }
 spool(navy,0,-.064,11.827,.264,.784);
 for(const sign of [-1,1]){
   spool(orange,sign*.398,-.064,11.827,.289,.031);
   spool(grey,sign*.442,-.064,11.827,.081,.075);
   cabinet(iron,sign*.461,-.238,11.827,.044,.336,.076)
 }
 for(let i=articulated?2:1;i<fitted.length-1;i++){
   owner=modules[i]||frame;
   for(let k=0;k<3;k++)vessel(k===1?blue:iron,-.624,-.22+.146*k,Math.max(3.197,fitted[i]),Math.min(12.41,fitted[i+1]),.045)
 }
 for(const {g,m,parts,owner} of batches.values()){
   const batch=new T.InstancedMesh(g,m,parts.length);
   parts.forEach(([matrix,c],i)=>{batch.setMatrixAt(i,matrix);batch.setColorAt(i,new T.Color(c))});
   batch.castShadow=batch.receiveShadow=true;owner.add(batch)
 }
 return frame
}
