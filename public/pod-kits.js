// Passenger belongings, in metres. A load's origin is on the shelf,
// with +X facing the window and +Z along the pod. These are static props.
const {PI}=Math;
const coal=0x162a35,carbon=0x233d49,steel=0xb8c7cc,silver=0xe0ece6;
const red=0xd43f27,coral=0xf56241,gold=0xffb51c,teal=0x087d87,mint=0x74e9cb;

// Bake the colours and transforms into one draw per named component.
// Keep the hat and drill separate so their clearances can be checked.
function kit(T,parent,name){
 const root=new T.Group();root.name=name;parent.add(root);
 function piece(label,roughness=.57,metalness=.1){
   const positions=[],normals=[],colours=[],indices=[],tint=new T.Color();
   function add(geo,colour,x,y,z,rx=0,ry=0,rz=0){
     const offset=positions.length/3;
     if(rx)geo.rotateX(rx);
     if(ry)geo.rotateY(ry);
     if(rz)geo.rotateZ(rz);
     geo.translate(x,y,z);
     const {position,normal}=geo.attributes;
     positions.push(...position.array);normals.push(...normal.array);
     tint.set(colour);
     for(let i=0;i<position.count;i++)colours.push(tint.r,tint.g,tint.b);
     for(const i of geo.index.array)indices.push(offset+i);
     geo.dispose();
   }
   function block(colour,x,y,z,w,h,d,corner=0,rx=0,ry=0,rz=0){
     const n=corner>.019?5:corner?3:1;
     const geo=new T.BoxGeometry(w,h,d,n,n,n);
     if(corner){
       // Project each edge strip onto the fillet. Use the same normals
       // on adjacent faces to keep the highlight continuous.
       const {position,normal}=geo.attributes;
       const v=new T.Vector3(),q=new T.Vector3();
       const r=Math.min(corner,w*.5,h*.5,d*.5);
       for(let i=0;i<position.count;i++){
         v.fromBufferAttribute(position,i);
         q.set(v.x/w,v.y/h,v.z/d);
         const sx=Math.sign(q.x),sy=Math.sign(q.y),sz=Math.sign(q.z);
         q.set(q.x-sx/(2*n),q.y-sy/(2*n),q.z-sz/(2*n)).normalize();
         position.setXYZ(i,sx*(w/2-r)+r*q.x,sy*(h/2-r)+r*q.y,sz*(d/2-r)+r*q.z);
         normal.setXYZ(i,q.x,q.y,q.z);
       }
     }
     add(geo,colour,x,y,z,rx,ry,rz)
   }
   function tube(colour,coords,radius){
     const path=new T.CatmullRomCurve3(coords.map(p=>new T.Vector3(...p)));
     add(new T.TubeGeometry(path,Math.max(8,coords.length*3),radius,8),colour,0,0,0);
   }
   function finish(){
     const geo=new T.BufferGeometry();
     for(const [key,values] of [['position',positions],['normal',normals],['color',colours]]){
       geo.setAttribute(key,new T.Float32BufferAttribute(values,3));
     }
     geo.setIndex(indices);
     const mat=new T.MeshStandardMaterial({vertexColors:true,roughness,metalness});
     const item=new T.Mesh(geo,mat);item.name=label;
     item.castShadow=item.receiveShadow=true;
     root.add(item)
   }
   return {add,block,tube,finish}
 }
 function centred(){
   // Centre the complete load, including anything off-axis such as the
   // bottle and helmet brim. Leave the root free for the shelf transform.
   const bounds=new T.Box3();
   for(const item of root.children){
     item.geometry.computeBoundingBox();
     bounds.union(item.geometry.boundingBox)
   }
   const middle=bounds.getCenter(new T.Vector3());
   for(const item of root.children)item.geometry.translate(-middle.x,-bounds.min.y,-middle.z);
   return root
 }
 return {centred,piece}
}

export function toolbox(T,parent){
 const {centred,piece}=kit(T,parent,'Toolbox');
 const shell=piece('Tool case and lid'),clasp=piece('Steel latches',.29,.64);
 const {block}=shell;
 block(coal,0,.015,0,.235,.03,.348,.009);
 block(red,0,.096,0,.225,.158,.337,.014);
 block(coal,0,.171,0,.241,.026,.356,.009);
 block(coral,0,.202,0,.235,.049,.352,.012);
 for(const s of [-1,1]){
   // End protectors and a recessed panel on each face.
   block(carbon,0,.105,.163*s,.239,.186,.025,.011);
   block(coal,.115*s,.104,0,.014,.067,.122,.006);
   block(gold,.123*s,.104,0,.006,.042,.096,.003);
   for(let i=-1;i<=1;i++)block(coal,.127*s,.104,i*.023,.003,.032,.011,0,-.41);
   for(const j of [-1,1]){
     block(red,s*.114,.082,j*.077,.016,.133,.012,.005);
     block(coal,s*.119,.17,.111*j,.017,.092,.052,.007);
     clasp.block(steel,s*.132,.174,.111*j,.011,.074,.038,.004);
     clasp.block(silver,s*.139,.189,.111*j,.011,.022,.046,.004);
     clasp.block(carbon,s*.139,.151,.111*j,.006,.012,.022,.003);
     block(red,s*.076,.226,.078*j,.049,.012,.124,.005);
   }
   block(carbon,0,.23,.084*s,.064,.024,.043,.005);
   block(coal,0,.259,.081*s,.025,.057,.023,.008,.12*s);
   clasp.add(new T.CylinderGeometry(.008,.008,.071,12),steel,0,.235,.084*s,0,0,PI/2);
 }
 block(coal,0,.284,0,.03,.025,.177,.012);
 block(carbon,0,.284,0,.036,.032,.124,.013);
 for(let i=-3;i<=3;i++)block(coal,0,.284,.015*i,.038,.034,.005,.002);
 shell.finish();clasp.finish();
 return centred();
}

export function workGear(T,parent){
 const {centred,piece}=kit(T,parent,'Work gear');
 const hat=piece('Hard hat',.37);
 const yellow=0xffbf00,x=-.072;
 // Elliptical shell, rolled brim, reflective band and raised crown ribs.
 hat.add(new T.SphereGeometry(1,32,12,0,PI*2,0,PI/2).scale(.113,.137,.138),yellow,x,.025,0);
 for(const [y,r,depth,colour] of [[.006,.128,.161,gold],[.017,.131,.164,yellow],[.030,.117,.142,yellow],[.042,.114,.137,silver]]){
   hat.add(new T.CylinderGeometry(1,1,.012,32).scale(r,1,depth),colour,x,y,y<.02?.011:0)
 }
 for(const offset of [-.047,0,.047]){
   const k=Math.sqrt(1-(offset/.113)**2);
   const arc=Array.from({length:9},(_,i)=>{
     const a=(i+1)*PI/10;
     return [x+offset,.025+k*.137*Math.sin(a),.138*k*Math.cos(a)]
   });
   hat.tube(yellow,arc,.006);
 }
 for(const s of [-1,1]){
   hat.block(yellow,x+.111*s,.042,0,.018,.056,.044,.006);
   for(let i=-1;i<=1;i++)hat.block(carbon,x+.104*s,.079,.023*i,.006,.008,.015,.002);
 }
 hat.finish();

 const drill=piece('Cordless drill',.48);
 const dx=.126;
 const block=(colour,y,z,w,h,d,r,rx=0)=>drill.block(colour,dx,y,z,w,h,d,r,rx);
 block(coal,.03,-.022,.122,.06,.146,.01);
 block(teal,.055,-.022,.115,.027,.132,.009);
 block(gold,.039,.05,.065,.019,.012,.005);
 block(carbon,.127,-.042,.064,.164,.063,.017,-.16);
 block(teal,.136,-.062,.066,.142,.031,.013,-.16);
 block(gold,.182,.002,.044,.038,.021,.005,-.3);
 block(coal,.231,-.051,.097,.095,.154,.029);
 block(teal,.234,-.043,.101,.091,.124,.02);
 for(const s of [-1,1]){
   drill.block(carbon,dx+s*.06,.025,-.016,.005,.021,.079,.002);
   drill.block(mint,dx+s*.063,.025,-.033,.004,.008,.028,.002);
   for(let i=0;i<3;i++){
     drill.block(coal,dx+.05*s,.235,-.084+i*.014,.007,.041,.006,.002,-.22);
     drill.block(coal,dx+.033*s,.107+i*.018,-.046,.004,.006,.04,.002);
   }
 }
 // Along +Z, the motor drives a torque collar and a closed keyless chuck.
 for(const [z,l,r0,r1,c] of [[.028,.022,.044,.045,gold],[.055,.036,.046,.041,coal],
   [.077,.012,.038,.034,steel],[.098,.032,.034,.027,carbon],[.119,.012,.027,.018,steel],[.129,.01,.015,.013,coal]]){
   drill.add(new T.CylinderGeometry(r1,r0,l,20),c,dx,.23,z,PI/2)
 }
 for(let i=0;i<16;i++){
   const a=i*PI/8;
   drill.block(i%4?carbon:gold,dx+.044*Math.cos(a),.23+.044*Math.sin(a),.054,.005,.006,.027,.001,0,0,a);
 }
 drill.finish();
 return centred();
}

export function daypack(T,parent){
 const {centred,piece}=kit(T,parent,'Family daypack');
 const body=piece('Padded bag and pocket',.93);
 const {block,tube}=body;
 const ocean=0x16546c,lagoon=0x009e9d,apricot=0xff9451;
 block(ocean,-.01,.164,0,.19,.328,.26,.061);
 block(lagoon,.01,.174,0,.176,.307,.258,.056);
 block(carbon,.002,.037,0,.201,.074,.259,.026);
 block(teal,.092,.147,0,.097,.216,.226,.042);
 block(coral,.119,.133,0,.077,.183,.213,.034);
 block(apricot,.124,.11,0,.073,.122,.205,.028);
 // Bound pocket edges and two padded shoulder straps on the back.
 tube(mint,[[.128,.066,-.107],[.128,.179,-.105],[.14,.216,-.09],
   [.142,.224,-.06],[.142,.224,.06],[.14,.216,.09],[.128,.179,.105],[.128,.066,.107]],.004);
 for(const s of [-1,1]){
   block(ocean,-.112,.179,.062*s,.036,.24,.078,.017);
   block(coal,-.134,.19,.069*s,.051,.19,.054,.024,0,0,-.04);
   block(teal,-.142,.197,.07*s,.043,.166,.052,.02,0,0,-.04);
   block(mint,-.164,.167,.069*s,.009,.035,.054,.004);
   tube(carbon,[[-.079,.283,s*.069],[-.12,.303,s*.066],[-.136,.258,s*.069]],.012);
   tube(carbon,[[-.083,.039,s*.085],[-.124,.046,s*.067],[-.134,.108,s*.066]],.012);
   tube(ocean,[[.16,.163,.087*s],[.161,.164,.065*s],[.162,.163,0]],.004);
   block(ocean,-.004,.105,.133*s,.095,.129,.051,.021);
   block(mint,-.004,.156,.135*s,.099,.018,.054,.009);
 }
 tube(coral,[[-.018,.302,-.051],[-.018,.347,-.04],[-.018,.363,0],
   [-.018,.347,.04],[-.018,.302,.051]],.009);
 body.finish();

 const trim=piece('Water bottle and zip pulls',.42,.24);
 for(const [y,h,r,c] of [[.194,.084,.031,steel],[.24,.015,.027,carbon],[.256,.02,.022,gold]]){
   trim.add(new T.CylinderGeometry(r,r,h,18),c,0,y,.142);
 }
 trim.block(steel,.162,.163,.048,.011,.017,.023,.004);
 trim.block(ocean,.168,.143,.045,.009,.036,.013,.003,.18);
 trim.block(steel,.141,.205,-.095,.016,.024,.012,.003);
 trim.block(gold,.149,.187,-.095,.012,.042,.015,.005,0,0,.47);
 trim.block(ocean,.16,.106,0,.011,.039,.077,.005);
 trim.block(mint,.167,.106,.012,.003,.009,.032,0,-.6);
 trim.block(mint,.167,.106,-.012,.003,.009,.032,0,.6);
 trim.finish();
 return centred();
}
// Paired branch service. Each module is a removable load on its own floor
// plinth. Render a handful of combined meshes even for a loaded freight rack.
export const carriers=['camp','goods','chilled','frozen','waste'];
export function cargoModule(T,interior,layout,seat,deck,nose){
 const camping=layout==='camp',waste=layout==='waste',frozen=layout==='frozen';
 const rack=new T.Group();rack.name='Rear shelves';interior.add(rack);
 const depth=camping?.78:1.50;
 rack.position.set(seat.x,deck,-nose+depth/2+.08);
 const {piece}=kit(T,rack,camping?'Camping rack':waste?'Waste pod containment':'Freight module');
 const base=piece('Locking base',.37,.48);
 base.block(coal,0,.03,0,1.25,.06,depth,.012);
 for(const s of [-1,1]){
   base.block(steel,s*.613,.061,0,.024,.054,depth,.004);
   for(const z of [-1,1])base.block(gold,s*.611,.073,z*(depth/2-.065),.035,.048,.081,.005);
 }
 base.finish();
 if(camping){
   const gear=piece('Tent and sleeping rolls',.82);
   for(const sign of [-1,1]){
     const z=.168*sign;
     gear.add(new T.CylinderGeometry(.132,.132,1.105,24),sign<0?0x0b706b:0xbc5624,0,.193,z,0,0,PI/2);
     for(const x of [-.39,.39])gear.add(new T.CylinderGeometry(.136,.136,.046,24),coal,x,.193,z,0,0,PI/2);
     for(const r of [.112,.083,.055,.027])gear.add(new T.TorusGeometry(r,.006,5,32),sign<0?mint:gold,.553,.193,z,0,PI/2);
   }
   for(const x of [-.578,.578])for(const z of [-.365,.365])gear.block(steel,x,.567,z,.036,1.013,.038,.007);
   gear.finish();
   for(const y of [.343,1.072]){
     const shelf=piece('Shelf');
     shelf.block(carbon,0,y,0,1.2,.025,.76,.007);
     shelf.block(gold,.605,y,0,.015,.028,.73);
     shelf.finish();
   }
   for(const x of [-.274,.274])for(const z of [-.174,.174]){
     const pack=piece('Camping pack',.9);
     const main=z<0?0x0b7075:0xd46432;
     pack.block(main,x,.69,z,.428,.653,.298,.063);
     pack.block(coal,x,.453,z,.443,.185,.31,.035);
     pack.block(main,x+.21,.692,z,.075,.264,.236,.022);
     pack.block(main,x,.984,z,.45,.108,.31,.036);
     for(const offset of [-.087,.087]){
       pack.block(carbon,x+.241,.722,z+offset,.023,.575,.024,.006);
       pack.block(silver,x+.256,.753,z+offset,.023,.045,.034,.005);
     }
     pack.tube(gold,[[x-.055,1.019,z],[x-.046,1.05,z],[x+.046,1.05,z],[x+.055,1.019,z]],.008);
     pack.finish();
   }
 }else if(layout==='goods'){
   for(const y of [.084,.464,.844]){
     const shelf=piece('Shelf');
     shelf.block(steel,0,y,0,1.17,.042,1.44,.006);
     shelf.block(gold,.584,y,0,.013,.023,1.41);
     shelf.finish();
     const crate=piece('Secured parcel crates',.77);
     for(const z of [-.468,0,.468]){
       const colour=y===.464?0xe49d3c:0x057f80;
       crate.block(colour,0,y+.18,z,1.10,.318,.42,.023);
       crate.block(colour,0,y+.34,z,1.123,.05,.433,.008);
       for(const t of [-1,1]){
         crate.block(coal,.555,y+.175,z+t*.155,.02,.349,.031,.004);
         crate.block(steel,.567,y+.13,z+t*.155,.015,.047,.045);
       }
       crate.block(silver,.555,y+.197,z,.01,.119,.178);
       crate.block(coal,.555,y+.271,z,.012,.03,.156,.007);
       for(let i=0;i<12;i++)crate.block(coal,.562,y+.197,z-.066+.012*i,.005,.072,i%3?.004:.008);
     }
     crate.finish();
   }
   const rails=piece('Cargo frame');
   for(const x of [-.567,.567])for(const z of [-.71,.71])rails.block(carbon,x,.665,z,.038,1.208,.038);
   rails.finish();
 }else if(waste){
   const pan=piece('Spill tray');
   for(const x of [-.59,.59])pan.block(steel,x,.142,0,.026,.165,1.45,.005);
   for(const z of [-.709,.709])pan.block(steel,0,.142,z,1.168,.165,.028,.005);
   pan.finish();
   for(const z of [-.343,.343]){
     const bin=piece('Sealed waste bin',.63);
     bin.block(0x244a44,0,.55,z,1.024,.98,.619,.052);
     for(let i=-2;i<=2;i++)bin.block(0x316358,.512,.616,z+.098*i,.022,.71,.041,.01);
     bin.block(coal,0,1.035,z,1.046,.064,.637,.018);
     bin.block(red,0,1.099,z,1.077,.093,.646,.031);
     for(const side of [-1,1]){
       bin.block(steel,.544,1.032,z+side*.197,.041,.16,.082,.008);
       bin.block(coal,.544,.57,z+side*.197,.034,.8,.047,.01);
     }
     bin.block(gold,.531,.644,z,.019,.166,.166,.009,PI/4);
     bin.block(coal,.543,.668,z,.008,.079,.024);
     bin.block(coal,.543,.597,z,.008,.023,.024);
     bin.finish();
   }
 }else{
   const cold=piece(frozen?'Freezer chest':'Chilled cabinet',.27,.38);
   const colour=frozen?0x26479b:0x0ca2b1;
   cold.block(silver,0,.62,0,1.09,1.12,1.385,.041);
   const panels=frozen?2:3;
   for(let i=0;i<panels;i++){
     const z=(i+.5-panels/2)*1.32/panels;
     cold.block(carbon,.55,.595,z,.035,1.006,1.32/panels-.009,.013);
     cold.block(colour,.571,.595,z,.033,.963,1.32/panels-.042,.025);
     cold.block(silver,.591,.585,z,.018,.762,1.32/panels-.087,.017);
     if(frozen){
       for(let j=0;j<3;j++)cold.block(colour,.603,.50,z,.006,.19,.021,.003,j*PI/3);
       cold.block(coal,.617,.878,z,.041,.043,.284,.011);
     }else cold.block(coal,.617,.65,z+.088,.041,.282,.04,.011);
   }
   cold.block(carbon,0,1.238,0,.962,.165,1.28,.025);
   for(let i=-7;i<=7;i++)cold.block(steel,.485,1.238,.052*i,.018,.116,.012);
   cold.block(colour,.485,1.238,.511,.02,.097,.151);
   cold.block(mint,.501,1.238,.511,.016,.024,.098);
   cold.finish();
 }
 return rack;
}
