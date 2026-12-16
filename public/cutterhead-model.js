// Illustrative face layouts. Dimensions are fractions of the outside radius,
// not engineering sizes. Local +Z faces the observer, +X is radial at angle 0.
export function buildHead(T,pattern){
 const colours={
   cross:[0xaea99f,0x655245,0xc6915e],
   rollerCross:[0xc6bdb0,0x87664b,0xc38f5b],
   spokes:[0x739199,0x3b525c,0xe49b3b],
   slots:[0x34767c,0x254b55,0xf2ad46],
   disc:[0xbd6531,0x71391f,0xf0b452],
   hybrid:[0xbba46c,0x564b3b,0x398f93],
   clusters:[0xf4eee2,0xbfb4a0,0xc82f34],
   compact:[0xffce21,0x343337,0xf0a617],
   radial:[0x244daf,0x132e66,0x467bd5]
 };
 if(!Object.hasOwn(colours,pattern))throw new RangeError('Unknown cutterhead pattern');
 const [plate,web,accent]=colours[pattern];
 const graphite=0x252b31,black=0x10171c,gunmetal=0x535e64,steel=0x8c969a,
   nickel=0xc7cdcb,edge=0xe4e0d5,bronze=0x936644;
 const group=new T.Group();group.name='Cutterhead · '+pattern;
 const pi=Math.PI,tau=2*pi,axis=new T.Vector3(0,0,1);
 // Fine machining lines over a larger-scale patina. This texture is owned
 // by the head, with no file loads, canvas dependency or external state.
 const n=256,pixels=new Uint8Array(n*n*4);
 let seed=8462;
 function noise(){
   seed=(Math.imul(1664525,seed)+1013904223)>>>0;
   return seed/4294967296
 }
 for(let y=0;y<n;y++){
   const grain=(noise()-.5)*23;
   for(let x=0;x<n;x++){
     const a=x*tau/n,b=y*tau/n,i=(y*n+x)*4;
     const stain=12*Math.sin(2*a+Math.sin(b*5))*Math.cos(3*b)+8*Math.sin(7*a-11*b);
     const value=204+stain+grain+(noise()-.5)*39;
     pixels[i]=pixels[i+1]=pixels[i+2]=value;pixels[i+3]=255
   }
 }
 const grain=new T.DataTexture(pixels,n,n);
 grain.wrapS=grain.wrapT=T.RepeatWrapping;
 grain.generateMipmaps=true;grain.minFilter=T.LinearMipmapLinearFilter;
 grain.magFilter=T.LinearFilter;grain.anisotropy=4;grain.needsUpdate=true;
 const cast=new T.MeshStandardMaterial({map:grain,roughnessMap:grain,metalness:.32,roughness:.82});
 const machined=new T.MeshStandardMaterial({map:grain,roughnessMap:grain,metalness:.47,roughness:.45});
 const tool=new T.MeshStandardMaterial({metalness:.42,roughness:.29});
 const recess=new T.MeshStandardMaterial({roughness:.95,metalness:.08});

 // Batch by geometry and finish, preserving per-piece colour, orientation
 // and full three-dimensional bevels on the tools, holes and ring edges.
 const batches=new Map(),transform=new T.Object3D();
 let angle=0;
 function radial(count,phase,fn){
   const saved=angle;
   for(let i=0;i<count;i++){angle=saved+phase+i*tau/count;fn(i)}
   angle=saved
 }
 function add(geometry,finish,color,x,y,z,w=1,h=1,d=1,rx=0,ry=0,rz=0){
   const c=Math.cos(angle),s=Math.sin(angle);
   transform.position.set(x*c-y*s,x*s+y*c,z);
   transform.rotation.set(rx,ry,rz,'ZYX');
   transform.rotateOnWorldAxis(axis,angle);
   transform.scale.set(w,h,d);transform.updateMatrix();
   const key=geometry.id+':'+finish.id;
   if(!batches.has(key))batches.set(key,{geometry,finish,items:[]});
   batches.get(key).items.push([transform.matrix.clone(),color])
 }
 const xy=(r,a)=>[r*Math.cos(a),r*Math.sin(a)];
 const path=points=>new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
 function extrude(shape,thickness,bevel=.003){
   return new T.ExtrudeGeometry(shape,{depth:thickness-2*bevel,bevelEnabled:bevel>0,
     bevelThickness:bevel,bevelSize:bevel,bevelSegments:1,curveSegments:8})
     .translate(0,0,-thickness/2+bevel)
 }
 function chamfer(x,y,w,h,b){
   const l=x-w/2,r=x+w/2,t=y+h/2,bottom=y-h/2;
   return [[l+b,bottom],[r-b,bottom],[r,bottom+b],[r,t-b],[r-b,t],[l+b,t],[l,t-b],[l,bottom+b]]
 }
 const block=extrude(path(chamfer(0,0,.92,.92,.075)),1,.04);
 const box=(color,x,y,z,w,h,d,finish=cast,turn=0,tilt=0)=>
   add(block,finish,color,x,y,z,w,h,d,tilt,0,turn);
 const round=(segments,top=1)=>new T.CylinderGeometry(top,1,1,segments).rotateX(pi/2);
 const barrel=round(64),hex=round(6),pin=round(12),taper=round(32,.84);
 const cap=(color,x,y,z,r,d,finish=machined,geo=barrel)=>
   add(geo,finish,color,x,y,z,r,r,d);
 // The profile is traced from the bore to the outside and back. Leaving
 // the centre open gives real sightlines through the arms and intake slots.
 function lathe(points,steps=96){
   return new T.LatheGeometry([...points,points[0]].map(p=>new T.Vector2(...p)),steps).rotateX(pi/2)
 }
 function ring(color,r0,r1,back,front,b,finish=machined){
   const geom=lathe([[r0,back+b],[r0+b,back],[r1-b,back],[r1,back+b],
     [r1,front-b],[r1-b,front],[r0+b,front],[r0,front-b]],144);
   add(geom,finish,color,0,0,0)
 }
 function bolt(x,y,z,r=.009){
   cap(graphite,x,y,z+.0006,1.48*r,.0025,machined,pin);
   cap(nickel,x,y,z+r*.38,r,r*.83,tool,hex);
   cap(gunmetal,x,y,z+r*.82,r*.42,r*.19,machined,hex)
 }
 function boltCircle(radius,z,count,size,phase=0){
   radial(count,phase,()=>bolt(radius,0,z,size))
 }

 // Outer shell, rear drive flange and a narrow replaceable running edge.
 const rolling=pattern==='rollerCross',ribbed=pattern==='radial';
 const open=pattern==='cross'||rolling||pattern==='spokes',clustered=pattern==='clusters',compactShell=pattern==='compact';
 const inner=open?.927:.902;
 if(!compactShell){
   ring(web,inner,.986,-.118,.008,.006,cast);
   ring(steel,.952,.999,-.132,-.109,.003);
   ring(graphite,.946,.998,-.084,-.061,.002);
   ring(steel,.974,1,-.067,-.055,.002);
   ring(clustered?plate:gunmetal,inner-.006,.985,.003,.027,.004);
   ring(nickel,.984,.999,-.008,.022,.002)
 }
 ring(graphite,.108,.223,-.173,-.066,.007);
 ring(steel,.144,.238,-.177,-.151,.004);
 cap(black,0,0,-.11,.157,.069,recess);
 radial(24,0,()=>cap(nickel,.196,0,-.18,.012,.009,tool,hex));
 if(!compactShell)radial(48,pi/48,i=>{
   if(!ribbed){
     box(clustered?plate:i%3?steel:nickel,.962,0,.034,.047,.113,.016,machined);
     bolt(.961,0,.042,.0078)
   }
   // Alternating shoes and recessed side bolts on the exposed skirt.
   box(i%3?gunmetal:web,.985,0,-.03,.016,.105,.038,machined);
   for(const y of [-.031,.031])add(hex,tool,steel,.994,y,-.03,.008,.008,.006,0,pi/2)
 });
 // Heavy gauge tools turned out to the rim, below the nominal outside radius.
 if(!clustered&&!compactShell&&!rolling&&!ribbed)radial(16,pi/16,()=>{
   box(graphite,.919,0,.043,.054,.078,.039);
   box(steel,.926,0,.066,.052,.071,.028,machined);
   box(edge,.943,0,.083,.021,.065,.013,tool)
 });

 // A wedge tool and a separate socket. The cutting lip is tipped towards
 // the leading side of the blade, with two retainers on the heel.
 const toothBody=extrude(path([[-.37,-.48],[.37,-.48],[.39,.18],[.31,.46],
   [-.31,.46],[-.39,.18]]),.82,.035);
 function tooth(x,y,z,s=1,flip=1){
   box(graphite,x,y,z+.005*s,.096*s,.084*s,.017*s);
   box(steel,x,y,z+.021*s,.089*s,.078*s,.027*s,machined);
   add(toothBody,cast,web,x,y+.004*s*flip,z+.048*s,.084*s,.064*s,.076*s,
     .32*flip,0,flip<0?pi:0);
   box(bronze,x,y+.016*s*flip,z+.081*s,.065*s,.035*s,.016*s,machined,0,.31*flip);
   box(edge,x,y+.026*s*flip,z+.091*s,.069*s,.016*s,.012*s,tool,0,.31*flip);
   for(const side of [-1,1])bolt(x+side*.031*s,y-.028*s*flip,z+.034*s,.006*s)
 }
 function journal(x,y,z,s=1){
   cap(graphite,x,y,z+.006*s,.068*s,.015*s);
   cap(steel,x,y,z+.02*s,.062*s,.022*s,machined,taper);
   cap(gunmetal,x,y,z+.034*s,.043*s,.013*s);
   cap(nickel,x,y,z+.045*s,.03*s,.014*s,tool,hex);
   cap(graphite,x,y,z+.053*s,.011*s,.006*s,machined,hex)
 }
 // Roller axes lie along the radius. The visible edge is a profiled wheel
 // between two cheek plates, not a flat circle painted onto the shield.
 let roller,tyre;
 function wheel(x,y,z,s,width=1){
   roller??=lathe([[.012,-.034],[.048,-.034],[.063,-.022],[.065,.022],
     [.048,.034],[.012,.034]],32);
   tyre??=lathe([[.058,-.018],[.07,-.018],[.083,-.006],[.083,.006],
     [.07,.018],[.058,.018]],32);
   add(roller,machined,gunmetal,x,y,z,s,s,s*width,0,pi/2);
   add(tyre,tool,nickel,x,y,z,s,s,s*width,0,pi/2);
   add(pin,machined,steel,x,y,z,.019*s,.019*s,.15*s,0,pi/2)
 }
 function disc(x,y,z,s=1){
   box(black,x,y,z+.002*s,.146*s,.193*s,.013*s,recess);
   box(graphite,x,y,z+.013*s,.132*s,.18*s,.021*s);
   wheel(x,y,z+.026*s,s);
   for(const side of [-1,1]){
     const u=x+.051*s*side;
     box(steel,u,y,z+.036*s,.032*s,.154*s,.051*s,machined);
     box(gunmetal,u,y,z+.061*s,.032*s,.096*s,.027*s);
     box(nickel,u,y,z+.076*s,.024*s,.059*s,.009*s,tool);
     for(const k of [-1,1])bolt(u,y+k*.06*s,z+.061*s,.0073*s)
   }
 }

 function cross(){
   // Four broad flared paddles between the two crossed, stepped beams.
   // The throat ring leaves four smaller openings near the centre.
   ring(web,.388,.43,-.073,rolling?-.061:.022,.005,cast);
   const ridge=new T.BoxGeometry(),stud=rolling?null:round(8,.68),iron=0x4f4d4a;
   // Short projecting inserts sit normal to the raked face of each block.
   function studBlock(x,y,z,s,hand){
     const tilt=.21*hand,c=Math.cos(tilt),b=Math.sin(tilt);
     box(graphite,x,y,z+.01*s,.105*s,.128*s,.022*s);
     box(iron,x,y,z+.025*s,.094*s,.096*s,.026*s,machined);
     box(web,x,y,z+.06*s,.08*s,.068*s,.072*s,cast,0,tilt);
     box(gunmetal,x,y-.0355*b*s,z+(.06+.0355*c)*s,.077*s,.066*s,.008*s,machined,0,tilt);
     for(let i=0;i<4;i++)for(let j=-1;j<=1;j++){
       const u=(i-1.5)*.017,v=j*.019;
       add(stud,tool,(i+j)%2?steel:nickel,x+u*s,y+(v*c-.044*b)*s,
         z+(.06+v*b+.044*c)*s,.0072*s,.0072*s,.014*s,tilt)
     }
     for(const k of [-1,1])bolt(x+k*.033*s,y-hand*.052*s,z+.022*s,.006*s)
   }
   const side=[[.408,.128],[.439,.111],[.483,.103],[.523,.11],
     [.694,.213],[.76,.242],[.892,.261],[.919,.246],[.944,.127]];
   const paddleShape=path([...side,[.952,0],...side.slice().reverse().map(([r,y])=>[r,-y])]);
   const beamShape=path([[.116,-.101],[.3,-.115],[.825,-.136],[.941,-.132],
     [.959,-.094],[.959,.094],[.941,.132],[.825,.136],[.3,.115],[.116,.101]]);
   // In the rolling layout the axles sit behind the face, visible down
   // the sides of the wheels through bevelled pockets in the steel.
   const stations=[.373,.53,.687,.844];
   if(rolling){
     for(const r of stations)beamShape.holes.push(path(chamfer(r,0,.12,.181,.014)));
     for(const k of [-1,1])paddleShape.holes.push(path(chamfer(.846,k*.151,.097,.148,.012)))
   }
   const paddle=extrude(paddleShape,.108,.005),beam=extrude(beamShape,.125,.004);
   radial(4,0,i=>{
     add(paddle,cast,plate,0,0,-.025);
     box(web,.653,0,-.093,.54,.084,.047);
     for(const sign of [-1,1]){
       if(rolling){
         const y=sign*.151;
         box(black,.846,y,-.073,.115,.163,.013,recess);
         wheel(.846,y,.012,.79,1.22);
         for(const k of [-1,1]){
           box(iron,.846+k*.055,y,.037,.023,.155,.022,machined);
           for(const end of [-1,1])bolt(.846+k*.055,y+end*.054,.048,.0062)
         }
       }else{
         box(gunmetal,.836,sign*.17,.036,.159,.129,.022,machined,-sign*.16);
         box(steel,.843,sign*.17,.053,.138,.111,.019,machined,-sign*.16);
         tooth(.859,sign*.163,.062,.94,sign)
       }
       bolt(.762,sign*.193,.032,.011);
       bolt(.449,sign*.075,.031,.009)
     }
     // Shallow machining tracks follow the varying width of the paddle.
     for(let j=0;j<31;j++){
       const r=.47+.014*j;
       const i=side.findIndex(([x])=>x>r),[a,b]=side[i-1],[c,d]=side[i];
       const half=rolling&&r>.78?.068:b+(d-b)*(r-a)/(c-a)-.01;
       add(ridge,machined,j%3?0x898781:0xcac6be,r,0,.0294,.003,2*half,.0016)
     }
     if(rolling){
       cap(iron,.528,0,.04,.061,.021);
       journal(.528,0,.05,.77)
     }else for(let j=0;j<3;j++)tooth(.524+j*.14,.014*(j-1),.029,.77);
     journal(.718,i%2?.121:-.121,.029,.88);
     box(gunmetal,.903,0,.041,.105,.091,.022);
     bolt(.904,0,.053,.018)
   });
   radial(4,pi/4,i=>{
     add(beam,cast,rolling?plate:web,0,0,-.011);
     box(graphite,.555,0,-.097,.759,.143,.07);
     if(rolling){
       if(i%2)journal(.249,0,.052,.82);
       else disc(.249,0,.052,.68);
       for(const r of stations){
         box(black,r,0,-.066,.129,.191,.016,recess);
         wheel(r,0,.028,1,1.25);
         for(const k of [-1,1]){
           box(iron,r,k*.124,.058,.113,.058,.032,machined);
           box(steel,r,k*.132,.081,.104,.044,.02,machined);
           box(nickel,r,k*.15,.094,.099,.012,.009,tool);
           for(const end of [-1,1])bolt(r+end*.035,k*.121,.091,.0064)
         }
       }
       return
     }
     for(const sign of [-1,1]){
       box(gunmetal,.548,sign*.109,.059,.77,.031,.039,machined,sign*.025);
       for(let k=0;k<6;k++){
         const r=.224+k*.126;
         const lip=.103+.003*k;
         box(gunmetal,r,sign*lip,.084,.119,.04,.022,machined,sign*.022);
         for(let j=-4;j<=4;j++){
           const dx=.0126*j;
           add(ridge,machined,j%2?steel:nickel,r+dx,sign*(lip+.022*dx),.096,
             .007,.036,.005,0,0,sign*.022)
         }
         bolt(r-.032,sign*(lip-.016),.098,.0067)
       }
     }
     for(let k=0;k<6;k++){
       const r=.233+k*.124,y=k%2?.012:-.012;
       studBlock(r,y,.052,1.06,i%2?1:-1)
     }
   });
   box(web,0,0,.005,.353,.353,.125,machined,pi/4);
   box(steel,0,0,.072,.283,.283,.021,machined,pi/4);
   if(rolling){
     radial(1,pi/4,()=>{
       for(const r of [-.085,0,.085])disc(r,0,.083,.56);
       for(const k of [-1,1])for(const j of [-1,1])bolt(k*.09,j*.094,.083,.012)
     })
   }else{
     radial(4,pi/4,()=>studBlock(.109,0,.083,.72,1));
     journal(0,0,.082,.81)
   }
 }
 function spokes(){
   const shape=extrude(path([[.148,-.085],[.242,-.063],[.845,-.043],[.938,-.092],
     [.958,.064],[.847,.04],[.234,.064],[.148,.085]]),.116,.004);
   ring(graphite,.515,.541,-.103,-.056,.004);
   radial(8,0,i=>{
     add(shape,cast,plate,0,0,-.026);
     box(web,.536,0,-.091,.761,.065,.047);
     box(accent,.534,-.037,.039,.731,.016,.016);
     box(gunmetal,.558,.035,.041,.665,.024,.019,machined);
     for(let j=0;j<5;j++){
       const r=.288+j*.135+(i%2?.04:0);
       tooth(r,.035,.048,.84);
       bolt(r+.035,-.023,.033,.0078)
     }
     box(web,.898,0,.05,.085,.122,.035);
     bolt(.897,0,.069,.013)
   });
   cap(web,0,0,-.013,.236,.168);
   cap(plate,0,0,.086,.199,.041,cast,taper);
   boltCircle(.211,.071,16,.009,pi/16);
   radial(6,0,()=>tooth(.121,0,.106,.79));
   journal(0,0,.11,.97)
 }
 // A through-cut shield with the same openings on both faces. The darker
 // recessed wall and the machined front chamfer frame each intake.
 function shield(count,profile){
   const shape=path(Array.from({length:144},(_,i)=>xy(.932,i*tau/144)));
   for(let i=0;i<count;i++){
     const a=tau*i/count,c=Math.cos(a),s=Math.sin(a);
     shape.holes.push(path(profile.map(([x,y])=>[x*c-y*s,x*s+y*c])))
   }
   const body=extrude(shape,.132,.005);
   // Extrusion triangulation uses a separate group for sidewalls. Keep it
   // one draw call by tinting the walls, leaving the front plate unshaded.
   const colors=[],positions=body.attributes.position;
   for(let i=0;i<positions.count;i++){
     const v=Math.abs(body.attributes.normal.getZ(i))<.25?.23:1;
     colors.push(v,v,v)
   }
   body.setAttribute('color',new T.Float32BufferAttribute(colors,3));
   const painted=cast.clone();painted.vertexColors=true;
   add(body,painted,plate,0,0,-.04);
   if(!ribbed){
     ring(web,.858,.904,.026,.037,.003,cast);
     boltCircle(.882,.037,48,.009,pi/48)
   }
   cap(web,0,0,-.121,.36,.042);
   cap(gunmetal,0,0,-.137,.304,.035)
 }
 function centre(radius,quantity){
   cap(graphite,0,0,.04,radius,.03);
   cap(gunmetal,0,0,.06,radius*.94,.021);
   cap(accent,0,0,.076,radius*.68,.014,cast);
   boltCircle(radius*.81,.071,quantity,.009,pi/quantity);
   radial(4,pi/4,()=>tooth(radius*.455,0,.083,.69));
   journal(0,0,.081,.64)
 }
 function radialFace(){
   // A continuous blue rim and hub frame fourteen tapering windows. The
   // oblique reference suggests the rhythm of the ribs, not an exact count.
   const count=14,phase=pi/count;
   shield(count,[[.389,-.019],[.421,-.039],[.778,-.109],[.816,-.101],
     [.834,-.081],[.838,0],[.834,.081],[.816,.101],[.778,.109],[.421,.039],[.389,.019]]);
   ring(plate,.857,.992,.024,.048,.004,cast);
   ring(web,.965,.986,.048,.053,.002);
   boltCircle(.941,.048,count*2,.0089,phase/2);
   boltCircle(.877,.048,count,.012);
   // Each silver tip wraps over the outboard end of its rib. The profile
   // below is a side elevation, with height above the face on its Y axis.
   const tip=extrude(path([[.818,.056],[.971,.04],[.985,.049],[.98,.062],
     [.908,.101],[.862,.117],[.82,.117]]),.036,.003);
   const rib=extrude(path([[.256,-.041],[.768,-.055],[.861,-.061],
     [.934,-.037],[.934,.037],[.861,.061],[.768,.055],[.256,.041]]),.046,.003);
   const chisel=extrude(path([[-.035,-.031],[.035,-.031],[.035,.012],
     [.027,.031],[-.027,.031],[-.035,.012]]),.048,.003);
   radial(count,phase,i=>{
     add(rib,cast,plate,0,0,.046);
     add(tip,tool,edge,0,0,0,1,1,1,pi/2);
     for(const k of [-1,1]){
       box(accent,.551,k*.045,.069,.564,.008,.008,machined,k*.027);
       bolt(.87,k*.042,.07,.0071)
     }
     for(let j=0;j<6;j++){
       const r=.309+.091*j+.012*(i%2),hand=i%2?1:-1;
       box(web,r,0,.075,.085,.082,.018);
       box(steel,r,0,.087,.082,.073,.015,machined);
       add(chisel,machined,nickel,r,0,.118,1,1,1,.32*hand,0,hand<0?pi:0);
       box(edge,r,.017*hand,.146,.066,.02,.014,tool,0,.32*hand);
       for(const k of [-1,1])bolt(r+k*.027,-hand*.031,.095,.0058)
     }
   });
   // Short transverse bars form a separate raised centre tool.
   cap(web,0,0,.049,.26,.056,cast);
   cap(plate,0,0,.087,.218,.041,cast,taper);
   boltCircle(.233,.077,count,.009,phase);
   box(graphite,0,0,.112,.197,.281,.033);
   for(const k of [-1,1]){
     box(accent,k*.099,0,.137,.032,.257,.047,machined);
     for(const j of [-1,1])bolt(k*.099,j*.101,.161,.009)
   }
   for(let j=-3;j<=3;j++){
     box(steel,0,j*.034,.145,.162,.027,.04,machined);
     box(edge,0,j*.034,.169,.149,.014,.014,tool)
   }
 }
 function slots(){
   const count=8;
   // Round-ended sweeping slots cut right through the front shield. Adjacent
   // wear plates turn with the slot tangent instead of following a radius.
   function sweep(t){
     const a=.57*t,r=.324+.445*t;
     return {p:xy(r,a),turn:a+Math.atan2(r*.57,.445),w:.046+.023*t}
   }
   function offset(t,a){
     const {p,turn,w}=sweep(t),v=xy(w,turn+a);
     return [p[0]+v[0],p[1]+v[1]]
   }
   const arc=[],steps=18;
   for(let i=0;i<=steps;i++)arc.push(offset(i/steps,pi/2));
   for(let i=1;i<9;i++)arc.push(offset(1,pi/2-i*pi/9));
   for(let i=steps;i>=0;i--)arc.push(offset(i/steps,-pi/2));
   for(let i=1;i<9;i++)arc.push(offset(0,-pi/2-i*pi/9));
   shield(count,arc);
   radial(count,0,i=>{
     for(let k=0;k<7;k++){
       const t=(k+.5)/7,{p,turn,w}=sweep(t),v=xy(w+.02,turn+pi/2);
       const x=p[0]+v[0],y=p[1]+v[1];
       box(k%2?gunmetal:steel,x,y,.042,.064+t*.025,.03,.031,machined,turn);
       bolt(x,y,.058,.0063)
     }
     // Recessed crossbars are visible through the slots at an angle.
     for(const t of [.24,.58,.88]){
       const {p,turn,w}=sweep(t);
       box(graphite,...p,-.058,.022,2*w+.031,.029,machined,turn)
     }
     radial(1,pi/count,()=>{
       for(let j=0;j<4;j++){
         const t=.07+.269*j;
         const {p,turn}=sweep(t);
         const saved=angle;angle+=turn;
         const u=p[0]*Math.cos(turn)+p[1]*Math.sin(turn);
         const v=p[1]*Math.cos(turn)-p[0]*Math.sin(turn);
         tooth(u,v,.026,.87);
         angle=saved
       }
     });
     if(i%2===0)journal(.789,0,.027,.87);
     else box(accent,.789,0,.036,.062,.046,.016)
   });
   centre(.236,16)
 }
 function rock(){
   shield(8,chamfer(.722,0,.211,.086,.025));
   // Three staggered rows of rolling cutters with progressively larger
   // cutting edges. Pairs flank each intake at the outer radius.
   radial(8,0,i=>{
     box(gunmetal,.72,-.061,.041,.214,.026,.027,machined);
     for(const k of [-1,1])bolt(.721+k*.072,-.061,.056,.0066);
     for(const k of [-1,1])disc(.74,k*.175,.027,.98);
     disc(.518,i%2?.033:-.033,.027,.97);
     journal(.489,.166,.027,.72)
   });
   radial(6,pi/8,()=>disc(.307,0,.027,.86));
   cap(web,0,0,.038,.208,.023);
   cap(steel,0,0,.056,.183,.018);
   boltCircle(.166,.066,12,.008);
   for(const x of [-.085,0,.085])disc(x,0,.067,.57)
 }
 function hybrid(){
   shield(6,chamfer(.589,0,.434,.174,.032));
   radial(6,0,i=>{
     for(const k of [-1,1]){
       box(web,.591,k*.114,.04,.445,.041,.029);
       for(let j=0;j<4;j++){
         const x=.433+j*.105;
         box(k>0?steel:gunmetal,x,k*.114,.06,.102,.044,.023,machined);
         if(k>0)tooth(x,k*.122,.071,.79);
         else bolt(x,k*.114,.073,.011)
       }
     }
     for(const x of [.467,.69])box(graphite,x,0,-.074,.032,.21,.028);
     radial(1,pi/6,()=>{
       disc(.371,0,.027,.81);
       disc(.56,i%2?.04:-.04,.027,1.02);
       disc(.752,i%2?-.05:.05,.027,1.02);
       journal(.759,i%2?.165:-.165,.026,.8)
     })
   });
   centre(.263,18)
 }
 function clusters(){
   // Six unequal scallops leave actual clearances inside the outer band.
   // This is a visual interpretation, with no dimensions inferred from film.
   const contour=[];
   for(let i=0;i<6;i++){
     const mid=i*pi/3-pi/12,root=.63+.028*(i%3);
     for(let j=-7;j<=7;j++)contour.push(xy(.937,mid+j*.048));
     for(const [r,a] of [[.875,.36],[root+.05,.378],[root,.439],[root,.56],
       [root+.042,.61],[.87,.68]])contour.push(xy(r,mid+a))
   }
   add(extrude(path(contour),.136,.006),cast,plate,0,0,-.04);
   cap(web,0,0,-.119,.49,.04);
   cap(steel,0,0,-.142,.39,.032);
   const charcoal=0x343139,iron=0x645851,worn=0x896340;
   // A shared turned profile with three progressively smaller ridges.
   // Each roller leans away from its heel on an offset bearing pedestal.
   const cone=lathe([[.011,-.023],[.069,-.023],[.078,-.012],[.094,-.002],
     [.094,.009],[.076,.021],[.069,.023],[.084,.036],[.084,.048],
     [.062,.061],[.056,.062],[.068,.075],[.068,.085],[.045,.098],
     [.039,.113],[.011,.113]],36);
   const trim=lathe([[.073,.018],[.076,.02],[.073,.025],[.065,.026]],32);
   function roller(x,y,s,turn,tilt,c){
     const dx=Math.cos(turn),dy=Math.sin(turn),z=.056+.04*s;
     box(gunmetal,x,y,.033,.181*s,.164*s,.014,machined,turn);
     box(web,x,y,.048,.174*s,.153*s,.022,cast,turn);
     cap(graphite,x,y,.064,.073*s,.025);
     add(cone,machined,c,x,y,z,s,s,s,0,tilt,turn);
     add(trim,tool,c===accent?0x9e1f25:steel,x,y,z,s,s,s,0,tilt,turn);
     function along(t,geo,colour,r,d){
       const off=t*s*Math.sin(tilt);
       add(geo,machined,colour,x+dx*off,y+dy*off,z+t*s*Math.cos(tilt),
         r*s,r*s,d*s,0,tilt,turn)
     }
     along(-.022,barrel,steel,.061,.03);
     along(.114,pin,c===accent?0xe45343:gunmetal,.035,.017);
     along(.124,hex,c===accent?0x942227:nickel,.021,.011);
     for(const k of [-1,1])bolt(x-s*(.069*dx+k*.057*dy),y+s*(k*.057*dx-.069*dy),.059,.008*s)
   }
   radial(6,-pi/12,i=>{
     const pair=[[iron,charcoal],[worn,iron],[accent,accent],
       [charcoal,accent],[worn,charcoal],[accent,iron]][i];
     box(web,.778,0,.031,.262,.458,.01);
     box(plate,.787,0,.04,.235,.436,.016);
     for(const k of [-1,1]){
       box(plate,.765,k*.243,.059,.309,.056,.067,cast,k*.132);
       bolt(.855,k*.254,.094,.012);
       bolt(.683,k*.235,.094,.012);
       roller(.771+k*.023,k*.119,.98-.07*((i+k+2)%3),pi+k*.26,.63,pair[k>0?1:0])
     }
   });
   // The inner groups vary in angle, size and offset independently of
   // the six edge sectors. Leave the white centre visible between them.
   const groups=[
     [ .388, .104,-.24,iron,charcoal],
     [ .017, .440,1.97,charcoal,charcoal],
     [-.386, .111,2.68,worn,accent],
     [-.304,-.343,3.82,accent,accent],
     [ .173,-.383,5.57,iron,accent]
   ];
   for(const [x,y,a,c,d] of groups){
     const dx=Math.cos(a),dy=Math.sin(a);
     box(web,x,y,.031,.249,.485,.01,cast,a);
     box(plate,x,y,.041,.232,.463,.015,cast,a);
     roller(x+.112*dy,y-.112*dx,1.04,a-.43,.65,c);
     roller(x-.111*dy+.027*dx,y+.111*dx+.027*dy,.91,a+.39,.54,d);
     for(const k of [-1,1])bolt(x-.093*dx-k*.153*dy,y-.093*dy+k*.153*dx,.049,.01)
   }
   roller(-.026,-.058,.93,4.97,.5,iron);
   radial(10,.33,i=>cap(i%3?accent:gunmetal,.179,0,.033,.014,.012,machined,hex));
   boltCircle(.564,.029,30,.009,.13)
 }
 function compact(){
   // A deep dark drum with a rolled shoulder, four radial relief openings,
   // and a yellow face. The slots are open through the full plate thickness.
   const drum=lathe([[.886,-.162],[.967,-.162],[.989,-.143],[.989,-.116],[.989,-.05],
     [1,-.041],[.986,-.01],[.934,.037],[.888,.037],[.886,.031]],144);
   add(drum,cast,web,0,0,0);
   ring(graphite,.858,.97,-.177,-.147,.006);
   ring(gunmetal,.882,.943,-.184,-.176,.003);
   const perimeter=[];
   for(let i=0;i<4;i++){
     const a=i*pi/2;
     for(const [x,y] of [[.898,-.076],[.683,-.076],[.639,-.043],[.639,.043],[.683,.076],[.898,.076]])
       perimeter.push([x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)]);
     for(let j=1;j<32;j++)perimeter.push(xy(.904,a+.085+j*(pi/2-.17)/32))
   }
   add(extrude(path(perimeter),.137,.005),cast,plate,0,0,-.0395);
   cap(web,0,0,-.118,.55,.042);
   radial(4,0,i=>{
     for(const k of [-1,1]){
       box(web,.802,k*.108,.05,.324,.053,.049);
       box(k<0?plate:gunmetal,.792,k*.106,.079,.283,.033,.017,machined);
       bolt(.686,k*.108,.088,.01)
     }
     box(graphite,.864,0,-.025,.023,.168,.042);
     box(web,.53,0,.037,.188,.252,.02);
     box(i%2?accent:plate,.534,0,.05,.145,.215,.019);
     box(graphite,.534,0,.066,.064,.167,.015);
     for(const k of [-1,1])bolt(.534,k*.099,.062,.008)
   });
   radial(16,pi/16,()=>{
     box(graphite,.988,0,-.08,.011,.183,.052);
     for(const y of [-.063,.063])add(hex,machined,steel,.993,y,-.08,.012,.012,.006,0,pi/2)
   });
   // Two dark rollers ride the same transverse spindle. A slim polished
   // cutting edge on each wheel catches light even when viewed head-on.
   const wheel=lathe([[.026,-.043],[.059,-.043],[.081,-.033],[.096,-.016],
     [.096,.016],[.081,.033],[.059,.043],[.026,.043]],36);
   const cuttingRing=lathe([[.093,-.015],[.099,-.014],[.112,-.005],
     [.112,.005],[.099,.014],[.093,.015]],36);
   function pair(x,y,s,housing,z=.031){
     const h=z+.037*s;
     box(housing,x,y,z+.01*s,.236*s,.284*s,.026*s);
     box(black,x,y,z+.024*s,.196*s,.248*s,.014*s,recess);
     add(pin,machined,housing===web?steel:accent,x,y,h,.044*s,.044*s,.224*s,0,pi/2);
     for(const k of [-1,1]){
       const offset=x+k*.06*s;
       add(wheel,machined,graphite,offset,y,h,s,s,s,0,pi/2);
       add(cuttingRing,tool,nickel,offset,y,h,s,s,s,0,pi/2);
       box(housing,x+k*.109*s,y,h,.028*s,.255*s,.058*s);
       for(const j of [-1,1])bolt(x+k*.106*s,y+j*.099*s,h+.029*s,.008*s)
     }
   }
   // Stagger the outer and inner pairs around an uninterrupted row of four
   // central discs. These dark cheek plates carry no manufacturer's marks.
   radial(8,pi/8,i=>{
     pair(.828,0,1.07,i%3?web:plate);
     bolt(.687,.111,.031,.011);
     bolt(.687,-.111,.031,.011)
   });
   for(const k of [-1,1]){
     box(web,0,k*.188,.041,.733,.105,.024);
     for(const x of [-.31,.31])bolt(x,k*.191,.056,.012);
     pair(k*.127,0,1.03,k<0?plate:web,.036)
   }
   radial(2,pi/2,()=>pair(.383,0,1.01,web,.04));
   for(const a of [-.624,.624,pi-.624,pi+.624]){
     angle=a;pair(.544,0,.98,plate);
     for(const k of [-1,1])bolt(.389,.069*k,.032,.011)
   }
   angle=0;
   radial(4,pi/4,()=>{
     box(accent,.747,0,.036,.255,.039,.016);
     for(const r of [.681,.831])bolt(r,0,.045,.009)
   })
 }
 const layouts={cross,rollerCross:()=>radial(1,pi/4,cross),spokes,slots,disc:rock,hybrid,clusters,compact,radial:radialFace};
 layouts[pattern]();
 const tint=new T.Color();
 for(const {geometry,finish,items} of batches.values()){
   const mesh=new T.InstancedMesh(geometry,finish,items.length);
   items.forEach(([matrix,color],i)=>{
     mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,tint.setHex(color))
   });
   mesh.castShadow=mesh.receiveShadow=true;
   mesh.computeBoundingBox();mesh.computeBoundingSphere();
   group.add(mesh)
 }
 return group
}
