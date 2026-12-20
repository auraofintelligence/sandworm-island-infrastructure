// Unoccupied mobility aids for the passenger mock-ups. Metres from the
// cabin floor, facing +Z. The caller positions the whole aid on either track.
const steel=0xbacbd0,navy=0x16323f,tyre=0x142027,gold=0xffb825;
const teal=0x227989,aqua=0x85d9c6,graphite=0x394955;

// Bake static details (especially the spokes) into indexed meshes. Their
// vertices stay in aid coordinates for the cabin's clearance checks.
function model(T,parent,name){
 const root=new T.Group();
 root.name=name;parent.add(root);
 const batches=new Map(),axis=new T.Vector3(0,1,0),tint=new T.Color();
 const metal=new T.MeshStandardMaterial({vertexColors:true,metalness:.56,roughness:.36});
 const matte=new T.MeshStandardMaterial({vertexColors:true,roughness:.78});
 function add(label,material,color,g){
   if(!batches.has(label))batches.set(label,{material,points:[],normals:[],colors:[],indices:[]});
   const {points,normals,colors,indices}=batches.get(label);
   const offset=points.length/3;
   tint.setHex(color);
   points.push(...g.attributes.position.array);
   normals.push(...g.attributes.normal.array);
   for(let i=0;i<g.attributes.position.count;i++)colors.push(tint.r,tint.g,tint.b);
   for(const index of g.index.array)indices.push(offset+index);
   g.dispose()
 }
 function tube(label,color,radius,from,to,material=metal,sides=12){
   const start=new T.Vector3(...from),delta=new T.Vector3(...to).sub(start);
   const g=new T.CylinderGeometry(radius,radius,delta.length(),sides);
   const at=start.addScaledVector(delta,.5);
   g.applyQuaternion(new T.Quaternion().setFromUnitVectors(axis,delta.normalize()));
   add(label,material,color,g.translate(at.x,at.y,at.z))
 }
 function bend(label,color,radius,path){
   const curve=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)));
   add(label,metal,color,new T.TubeGeometry(curve,4*path.length,radius,10,false))
 }
 function hoop(label,color,x,y,z,radius,section,material=metal,segments=56){
   const g=new T.TorusGeometry(radius,section,10,segments);
   add(label,material,color,g.rotateY(Math.PI/2).translate(x,y,z))
 }
 function pad(label,color,x,y,z,w,h,d,r,pitch=0,material=matte){
   const g=new T.BoxGeometry(2,2,2,3,3,3);
   const {position,normal}=g.attributes,v=new T.Vector3(),corner=new T.Vector3();
   for(let i=0;i<position.count;i++){
     v.fromBufferAttribute(position,i);
     corner.set(Math.sign(v.x),Math.sign(v.y),Math.sign(v.z));
     v.addScaledVector(corner,-1/3).normalize();
     position.setXYZ(i,corner.x*(w/2-r)+v.x*r,corner.y*(h/2-r)+v.y*r,corner.z*(d/2-r)+v.z*r);
     normal.setXYZ(i,v.x,v.y,v.z)
   }
   add(label,material,color,g.rotateX(pitch).translate(x,y,z))
 }
 function finish(){
   for(const [label,{material,points,normals,colors,indices}] of batches){
     const g=new T.BufferGeometry();
     g.setAttribute('position',new T.Float32BufferAttribute(points,3));
     g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
     g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
     g.setIndex(indices);
     const mesh=new T.Mesh(g,material);
     mesh.name=label;root.add(mesh)
   }
   return root
 }
 return {tube,bend,hoop,pad,matte,metal,finish}
}

export function wheelchair(T,parent){
 const {tube,bend,hoop,pad,matte,metal,finish}=model(T,parent,'Wheelchair');
 // Sloped back sling, bolstered cushion and contrasting upholstery seams.
 pad('Seat sling',navy,0,.447,-.024,.449,.024,.424,.009);
 pad('Seat cushion',teal,0,.48,-.024,.438,.058,.42,.028);
 pad('Seat piping',aqua,0,.479,.185,.398,.005,.004,.002);
 pad('Seat sling',navy,0,.683,-.267,.445,.402,.043,.021,-.13);
 pad('Backrest',teal,0,.683,-.241,.394,.386,.046,.022,-.13);
 pad('Backrest',teal,0,.58,-.215,.326,.127,.052,.025,-.13);
 for(const s of [-1,1]){
   const x=.226*s,hub=.284*s;
   pad('Backrest',teal,.184*s,.694,-.219,.051,.342,.069,.025,-.13);
   pad('Seat piping',aqua,.154*s,.694,-.218,.005,.323,.005,.002,-.13);
   // Large rear wheels, hand rims and alternating spoke flanges.
   const point=(angle,r,axial)=>[s*axial,.302+r*Math.cos(angle),-.17+r*Math.sin(angle)];
   hoop('Rear tyres',tyre,hub,.302,-.17,.285,.017,matte);
   hoop('Wheel rims',steel,hub,.302,-.17,.265,.009);
   hoop('Push rims',steel,.333*s,.302,-.17,.244,.011);
   tube('Wheel hubs',graphite,.032,[x,.302,-.17],[s*.312,.302,-.17]);
   tube('Wheel hubs',gold,.021,[s*.311,.302,-.17],[s*.318,.302,-.17]);
   for(let i=0;i<24;i++){
     const angle=i*Math.PI/12;
     tube('Spokes',steel,.0019,point(angle+(i%2?.24:-.24),.029,i%2?.305:.262),
       point(angle,.265,.284),metal,6);
     if(i%4===0)tube('Push rims',graphite,.006,point(angle,.264,.284),point(angle,.244,.333))
   }
   // Folding frame, hand grips and a side guard between seat and tyre.
   bend('Chair frame',steel,.013,[[x,.212,.185],[x,.398,.185],[x,.43,.156],
     [x,.43,-.21],[x,.398,-.21],[x,.212,-.21],[x,.188,-.183],[x,.188,.157],[x,.212,.185]]);
   tube('Chair frame',steel,.014,[x,.302,-.21],[x,.302,-.17]);
   tube('Chair frame',graphite,.011,[x,.188,-.132],[-x,.43,-.079]);
   bend('Chair frame',steel,.012,[[x,.302,-.21],[x,.489,-.238],[x,.899,-.292],
     [x,.94,-.331],[x,.94,-.54]]);
   tube('Push handles',gold,.019,[x,.94,-.389],[x,.94,-.548],matte);
   tube('Push handles',navy,.021,[x,.94,-.544],[x,.94,-.558],matte);
   pad('Side guards',navy,x,.545,-.05,.016,.182,.359,.008);
   bend('Chair frame',graphite,.011,[[x,.45,.118],[x,.64,.098],[x,.67,.068],[x,.67,-.26]]);
   pad('Armrests',navy,x,.689,-.058,.056,.045,.376,.02);
   pad('Armrests',teal,x,.709,-.058,.05,.014,.355,.007);
   // Brake shoe touches the front edge of each tyre. Levers stay inside the push rims.
   tube('Wheel locks',graphite,.013,[x,.437,.11],[.288*s,.437,.11]);
   tube('Wheel locks',steel,.009,[.256*s,.437,.11],[.256*s,.558,.139]);
   tube('Brake levers',gold,.014,[.256*s,.53,.132],[.256*s,.602,.15],matte);
   // Twin-sided forks and small front castors.
   const a=s*.214;
   hoop('Front castors',tyre,a,.078,.227,.064,.014,matte,32);
   tube('Castor hubs',teal,.052,[a-.01,.078,.227],[a+.01,.078,.227],metal,24);
   for(const offset of [-.022,.022]){
     tube('Castor forks',graphite,.008,[a+offset,.078,.227],[a+offset,.169,.264]);
   }
   for(const [h,z] of [[.078,.227],[.169,.264]])
     tube('Castor forks',steel,.01,[a-.032,h,z],[a+.032,h,z]);
   bend('Chair frame',steel,.014,[[a,.169,.264],[a,.231,.264],[a,.255,.237],[x,.255,.185]]);
   // Split footrests, each with a heel stop and rubber ribs.
   const foot=.122*s;
   bend('Chair frame',steel,.013,[[x,.424,.14],[x,.419,.235],[x,.394,.282],
     [x,.123,.398],[x,.087,.421],[foot,.087,.421]]);
   pad('Footplates',graphite,foot,.096,.449,.191,.018,.196,.008);
   pad('Heel stops',tyre,foot,.123,.356,.181,.045,.012,.005);
   for(let j=0;j<6;j++)pad('Footplate tread',tyre,foot,.107,.388+j*.025,.156,.005,.01,.002);
   pad('Footplate tread',gold,foot,.103,.538,.176,.005,.009,.002)
 }
 return finish()
}

export function walker(T,parent){
 const {tube,bend,hoop,pad,matte,finish}=model(T,parent,'Folded walker');
 // The rear legs fold against the front frame. Both front wheels and
 // the two rear rubber feet meet the floor of the shallow storage bay.
 for(const s of [-1,1]){
   const x=.215*s,top=.185*s;
   hoop('Walker wheels',tyre,x,.061,-.049,.048,.013,matte,28);
   tube('Walker hubs',teal,.037,[x-.01,.061,-.049],[x+.01,.061,-.049]);
   tube('Walker hubs',graphite,.009,[x-.033,.061,-.049],[x+.033,.061,-.049]);
   for(const off of [-.019,.019])
     tube('Walker forks',steel,.008,[x+off,.061,-.049],[x+off,.146,-.049]);
   tube('Walker forks',graphite,.012,[x-.024,.146,-.049],[x+.024,.146,-.049]);
   tube('Rubber feet',tyre,.022,[x,0,.069],[x,.045,.069],matte);
   for(const [z,base] of [[-.049,.146],[.069,.039]]){
     tube('Sliding legs',steel,.009,[x,base,z],[x,.307,z]);
     tube('Height collars',navy,.016,[x,.242,z],[x,.286,z],matte);
     tube('Height buttons',gold,.006,[x,.267,z],[x+.018*s,.267,z],matte);
     tube('Walker frame',teal,.013,[x,.277,z],[top,.812,z]);
     tube('Walker hinges',graphite,.018,[.194*s,.617,z],[.19*s,.708,z]);
   }
   tube('Walker hinges',steel,.008,[.192*s,.668,-.049],[.192*s,.668,.069]);
   bend('Walker frame',steel,.012,[[top,.806,-.049],[top,.867,-.049],
     [top,.901,-.02],[top,.901,.051],[top,.867,.069],[top,.806,.069]]);
   pad('Walker grips',gold,top,.902,.01,.041,.041,.149,.02);
 }
 for(const h of [.355,.661])tube('Walker frame',steel,.012,[-.203,h,-.049],[.203,h,-.049]);
 // Closed webbing loop, with a contrasting quick-release clip.
 for(const s of [-1,1]){
   pad('Retaining strap',navy,0,.499,.01+s*.082,.45,.052,.009,.004);
   pad('Retaining strap',navy,s*.222,.499,.01,.009,.052,.164,.004)
 }
 pad('Strap buckle',gold,.012,.499,.095,.101,.069,.021,.01);
 pad('Strap buckle',graphite,.012,.499,.107,.059,.046,.009,.004);
 return finish()
}
