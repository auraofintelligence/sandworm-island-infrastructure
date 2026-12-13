// Distances in metres. Animation is sampled from a single clock, including the turning pauses.
export function life(T) {
 const TAU=Math.PI*2, sin=Math.sin, cos=Math.cos, clip=x=>Math.min(1,Math.max(x,0)),smooth=x=>clip(x)**2*(3-2*clip(x));
 const pick=(a,r)=>a[Math.floor(r()*a.length)];
 let serial=0;
 function random(seed) {
  let state=Math.imul((Number(seed)||++serial)+29,0x9e3779b1)>>>0;
  return ()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
 }
 const colours=new Map();
 const colour=c=>{if(!colours.has(c))colours.set(c,new T.Color(c));return colours.get(c)};
 const skins=[0x9f583a,0x73452d,0x573728,0xbd7751,0xe1a37d,0xf5c299,0xbd8861];
 const hair=[0x251918,0x211d1f,0x6a442d,0x33231b,0xcfac69,0xa9a298];
 const shirts=[0x245f79,0x82b49f,0xf2f2e5,0xffab3a,0x932539,0xeb6b49,0x224840,0x283247,0xa84830,0xf4d1a3,0xf8ede5,0x1f88a2];
 const bottoms=[0x212934,0x284460,0x4d7085,0x3b3732,0x1c2e2c,0xefd9b1,0x9f875e];
 const people=new Map(), dummy=new T.Object3D(),world=new T.Matrix4();
 // A shared footprint texture avoids a live shadow-map pass for every moving limb.
 const contactCanvas=document.createElement('canvas');contactCanvas.width=contactCanvas.height=64;
 const ink=contactCanvas.getContext('2d'),fade=ink.createRadialGradient(32,32,0,32,32,32);
 for(const [r,o] of [[0,.4],[.25,.32],[.52,.145],[.79,.031],[1,0]])fade.addColorStop(r,'rgba(12,15,21,'+o+')');
 ink.fillStyle=fade;ink.fillRect(0,0,64,64);
 const contactMap=new T.CanvasTexture(contactCanvas);
 function createCrowd(parent,size=64) {
  const g=new T.Group();
  g.userData.dynamic=true;
  parent.add(g);
  const cloth=new T.MeshStandardMaterial({roughness:.83});
  function batch(geometry,n,material=cloth) {
   const inst=new T.InstancedMesh(geometry,material,n*size);
   inst.count=0;
   inst.frustumCulled=false;
   inst.castShadow=false;inst.receiveShadow=true;
   inst.instanceMatrix.setUsage(T.DynamicDrawUsage);
   g.add(inst);
   return inst;
  }
  const contact=batch(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),4,new T.MeshBasicMaterial({
   map:contactMap,transparent:true,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
  }));
  contact.receiveShadow=false;
  const group={g,parent,size,actors:[],contact,ball:batch(new T.SphereGeometry(.5,8,6),18),limb:batch(new T.CylinderGeometry(.5,.405,1,9),16),case:batch(new T.BoxGeometry(),8)};
  people.set(parent,group);return group;
 }
 function addPerson(parent,x,y,z,endX=x,endZ=z,seed) {
  let crowd=people.get(parent)||createCrowd(parent);
  if(crowd.actors.length===crowd.size){
   const old=crowd;
   crowd=createCrowd(parent,old.size*2);
   old.g.children.forEach(m=>{m.geometry.dispose();m.material.dispose();m.dispose?.()});
   parent.remove(old.g);crowd.actors=old.actors;
  }
  const r=random(seed),length=Math.hypot(endX-x,endZ-z),scale=.918+.143*r(),speed=(1.05+r()*.48)*scale;
  const duration=length/speed,pause=1.6+2.6*r();
  const a={x,y,z,dx:endX-x,dz:endZ-z,length,heading:length?Math.atan2(z-endZ,endX-x):TAU*r(),scale,duration,pause,delay:(duration+pause)*2*r(),phase:TAU*r(),
    skin:pick(skins,r),shirt:pick(shirts,r),pants:pick(bottoms,r),shoes:r()>.5?0xece6d5:0x231f20,hair:pick(hair,r),
    hat:r()<.34,cap:r()<.6,brim:r()>.4?0xeecc8e:0xfaf2d1,bag:pick(bottoms,r),gear:r(),shorts:r()<.5,ponytail:r()<.31,slim:.84+r()*.26
  };
  crowd.actors.push(a);
  return a;
 }
 function pose(pool,a,t) {
  let {x,y,z,dx,dz,length,heading,scale,duration,pause,phase,delay,gear}=a;
  const cycle=duration+pause,time=((t+delay)%(cycle*2)+cycle*2)%(cycle*2),reverse=time>=cycle,clock=time%cycle;
  const u=length?clip(clock/duration):0;
  const stride=length?Math.max(1,Math.round(length/(1.34*scale))):1;
  const gait=u*stride*TAU;
  const walk=length?smooth(clock/.23)*smooth((duration-clock)/.23):0;
  const turn=smooth((clock-duration-.25)/.86);
  const angle=heading+(length?Math.PI*((reverse?1:0)+turn):0)+.035*sin(phase+t*1.1);
  const pos=reverse?1-u:u;
  const root=dummy;
  root.position.set(x+dx*pos,y,z+dz*pos);
  root.rotation.set(0,angle,0);root.scale.setScalar(scale);root.updateMatrix();
  world.copy(root.matrix);
  function shadow(X,Z,w,d) {
   dummy.matrix.makeScale(w,1,d).setPosition(X,.014,Z).premultiply(world);
   pool.contact.setMatrixAt(pool.contact.count++,dummy.matrix);
  }
  shadow(-.026,0,1.1,.83);
  function part(m,X,Y,Z,w,h,d,c,angle=0) {
   dummy.position.set(X,Y,Z);dummy.rotation.set(0,0,angle);dummy.scale.set(w,h,d);
   dummy.updateMatrix();dummy.matrix.premultiply(world);
   m.setMatrixAt(m.count,dummy.matrix);m.setColorAt(m.count++,colour(c));
  }
  function line(X,Y,U,V,Z,width,c) {
   part(pool.limb,(X+U)/2,(Y+V)/2,Z,width,Math.hypot(U-X,V-Y)+width*.5,width,c,Math.atan2(U-X,Y-V));
  }
  const bob=.036*walk*(.5+.5*cos(2*gait))+.004*sin(phase+t*1.5),hip=.964-bob;
  const {ball,limb}=pool;
  const sway=walk*.018*sin(gait),shoulder=.191*a.slim;
  part(ball,0,hip+.016,0,.278,.26,.332*a.slim,a.pants);
  part(limb,.018,hip+.27,sway,.262,.496,.395*a.slim,a.shirt,-.06);
  part(ball,.026,hip+.49,sway,.248,.17,.425*a.slim,a.shirt);
  part(limb,.039,hip+.572,sway,.124,.153,.118,a.skin);
  part(ball,.05,hip+.725,sway,.212,.278,.183,a.skin);
  part(ball,.042,hip+.792,sway,.225,.16,.199,a.hair);
  part(ball,-.021,hip+.734,sway,.115,.17,.197,a.hair);
  part(ball,.153,hip+.71,sway,.039,.039,.038,a.skin);
  if(a.hat) {
   const tone=a.cap?a.shirt:a.brim;
   part(limb,.038,hip+.851,sway,.244,.077,.213,tone);
   part(ball,a.cap?.118:.046,hip+.812,sway,a.cap?.306:.402,.03,a.cap?.236:.4,tone);
  }else if(a.ponytail)part(ball,-.067,hip+.665,sway,.119,.33,.119,a.hair,-.2);
  if(gear<.34) {
   part(ball,-.123,hip+.28,sway,.242,.47,.328,0x171c20);
   part(ball,-.167,hip+.29,sway,.195,.42,.31,a.bag);
   part(pool.case,-.253,hip+.221,sway,.035,.154,.24,a.bag);
   for(const q of [-1,1])line(.083,hip+.53,.129,hip+.197,q*.119,.034,0x272626);
  }
  for(const q of [-1,1]) {
   const f=(u*stride+(q>0?.5:0))%1;
   const step=Math.min(.355,length/(4*scale*stride)),stroke=f<.5?1-4*f:2*smooth((f-.5)*2)-1;
   const ankleX=walk*step*stroke+q*.05*(1-walk),ankleY=.098+walk*(f<.5?0:.175*sin((f-.5)*TAU));
   const reach=Math.hypot(ankleX,hip-ankleY);
   const bend=Math.sqrt(Math.max(.0003,.437**2-reach**2/4));
   const kneeX=ankleX*.5+bend*(hip-ankleY)/reach,kneeY=(hip+ankleY)*.5+bend*ankleX/reach,side=q*.098;
   line(0,hip,kneeX,kneeY,side,.154,a.pants);
   line(kneeX,kneeY,ankleX,ankleY,side,a.shorts?.098:.13,a.shorts?a.skin:a.pants);
   part(ball,ankleX+.05,ankleY-.043,side,.265,.108,.118,a.shoes,ankleY>.12?.15:0);
   const planted=clip(1-(ankleY-.098)*7);
   if(planted>.04)shadow(ankleX+.047,side,.51*planted,.294*planted);
   const swing=-q*walk*.42*cos(gait),pull=gear>.82&&q===1;
   const top=.022,ex=pull?-.18:top+.306*sin(swing-.16),ey=hip+.476-.31*cos(swing-.16);
   const hx=pull?-.342:ex+.281*sin(swing+.35),hy=pull?.914:ey-.28*cos(swing+.35);
   const arm=q*shoulder+sway;
   line(top,hip+.479,ex,ey,arm,.088,a.skin);
   line(top,hip+.501,(top+ex)*.5,(hip+.484+ey)*.5,arm,.129,a.shirt);
   line(ex,ey,hx,hy,arm,.075,a.skin);
   part(ball,hx,hy,arm,.076,.126,.08,a.skin,swing);
   if(pull) {
    part(pool.case,-.58,.337,arm,.236,.563,.337,a.bag,-.345);
    line(-.485,.585,hx,hy,arm,.021,0xa5b2b7);
    part(ball,-.67,.045,arm,.09,.095,.255,0x141413);
    shadow(-.648,arm,.36,.52);
   }
  }
 }
 function update(t=0) {
  for(const crowd of people.values()){
   const parts=[crowd.ball,crowd.limb,crowd.case,crowd.contact];
   for(const m of parts)m.count=0;
   for(const actor of crowd.actors)pose(crowd,actor,t);
   for(const m of parts){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}
  }
 }
 // A longitudinal body loft keeps roofs, windscreens and wheel arches continuous at any zoom.
 const carPaint=[0xeeeae0,0xf9f8ef,0x1d3852,0x188da2,0xb3c2cf,0xb42b29,0xf2d29f,0x343c45,0x63958c,0xb68666,0xf0b033,0x325947,0x476c97];
 function bodyColour(seed) {
  // Mix all bits first so consecutive car bays and regularly spaced seeds vary independently.
  const n=((Number(seed)||++serial)+0x110)>>>0;
  let h=Math.imul(n^(n>>>16),0x7feb352d);
  h=Math.imul(h^(h>>>15),0x846ca68b);
  return carPaint[((h^(h>>>16))>>>0)%carPaint.length];
 }
 const finishes=[
  new T.MeshStandardMaterial({vertexColors:true,roughness:.32,metalness:.36,side:T.DoubleSide}),
  new T.MeshStandardMaterial({vertexColors:true,roughness:.73,metalness:.06,side:T.DoubleSide}),
  new T.MeshStandardMaterial({vertexColors:true,roughness:.135,metalness:.5,side:T.DoubleSide}),
  new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false})
 ];
 const models=new Map();
 const coal=0x192029,tyre=0x16191d,alloy=0xc7ced0,chrome=0xecf0ef,teal=0x08626c,ochre=0xe8a533;
 function makeBody(type,paint) {
  const bus=type==='bus',suv=type==='suv';
  const L=bus?5.8:suv?2.415:2.24,W=bus?1.24:suv?.975:.91,H=bus?3.12:suv?1.78:1.47;
  const R=bus?.48:suv?.381:.331,axles=bus?[-2.94,3.12]:[-L*.637,L*.64],t=bus?.296:.215;
  const layers=finishes.map(()=>({p:[],c:[]}));
  function quad(a,b,c,d,tone,layer=0,lower=tone) {
   const m=layers[layer],v=colour(tone),k=colour(lower);
   m.p.push(...a,...b,...c,...c,...d,...a);
   for(const x of [v,v,k,k,k,v])m.c.push(x.r,x.g,x.b);
  }
  function box(x,y,z,w,h,d,c,m=0) {
   const a=x-w/2,b=x+w/2,A=y-h/2,B=y+h/2,u=z-d/2,v=z+d/2;
   for(const Z of [u,v])quad([a,B,Z],[b,B,Z],[b,A,Z],[a,A,Z],c,m);
   for(const X of [a,b])quad([X,B,u],[X,B,v],[X,A,v],[X,A,u],c,m);
   for(const Y of [A,B])quad([a,Y,u],[b,Y,u],[b,Y,v],[a,Y,v],c,m);
  }
  function ring(x,y,z,r,depth,inner,c,m=1,segments=24){
   const point=(rad,theta,d)=>[x+rad*cos(theta),y+rad*sin(theta),z+d];
   const a=TAU/segments;
   for(let i=0;i<segments;i++){
    const u=i*a,v=(i+1)*a;
    quad(point(r,u,depth),point(r,v,depth),point(r,v,0),point(r,u,0),c,m);
    quad(point(r,u,depth),point(r,v,depth),point(inner,v,depth),point(inner,u,depth),c,m);
   }
  }
  function section(rings,shades,side) {
   for(let i=1;i<rings.length;i++)for(let j=1;j<rings[i].length;j++) {
    const [c,m=0,lower=c]=shades[j-1];
    const left=side===1?i:i-1,right=side===1?i-1:i;
    quad(rings[left][j-1],rings[right][j-1],rings[right][j],rings[left][j],c,m,lower);
   }
  }
  // Wheels are recessed behind each arch. Layer alloy rims and wheel studs over matte sidewalls.
  for(const x of axles)for(const s of [-1,1]) {
   const edge=(W-.035)*s;
   ring(x,R,edge-s*t,R,t*s,.47*R,tyre);
   ring(x,R,edge,.65*R,.013*s,0,0x424951);
   ring(x,R,edge+s*.014,.605*R,.008*s,.535*R,alloy,0);
   ring(x,R,edge+s*.023,R*.205,s*.006,0,chrome,0,12);
   for(let i=0;i<(bus?9:6);i++){
    const u=TAU*i/(bus?9:6),p=(r,a)=>[x+R*r*cos(a),R+R*r*sin(a),edge+s*.026];
    quad(p(.16,u-.33),p(.16,u+.33),p(.56,u+.13),p(.56,u-.074),alloy);
   }
  }
  const archHeight=x=>{
   let low=bus?.23:suv?.275:.184;
   for(const cx of axles)if(Math.abs(x-cx)<R+.056)low=Math.max(low,R+Math.sqrt((R+.056)**2-(x-cx)**2));
   return low;
  };
  const slices=[-L,-L+.055,-L+.185,-L+.39,L-.39,L-.185,L-.055,L];
  for(const cx of axles) {
   slices.push(cx-(R+.064),cx+(R+.064));
   for(let i=0;i<=16;i++)slices.push(cx+(R+.056)*cos(i*Math.PI/16));
  }
  slices.sort((a,b)=>a-b);
  function base(x) {
   if(bus)return 1.024;
   const h=suv?1.117:.951;
   return h-.186*clip((x-L*.57)/(L*.43))**1.5-.04*clip((-x-L*.55)/(.45*L));
  }
  const core=bus?0xf0eee5:paint;
  box(0,bus?.625:suv?.57:.453,0,L*2-.25,bus?.571:suv?.556:.499,2*(W-t-.023),coal,1);
  for(const s of [-1,1]) {
   const body=slices.map(x=>{
    const round=clip((Math.abs(x)-L+.35)/.35);
    const width=W-(bus?.184:.24)*round**3;
    const low=archHeight(x),deck=base(x),at=(y,d)=>[x,y,s*d];
    return [at(deck,0),at(deck-.009,width-.129),at(deck-.045,width-.019),at(deck-.111,width),at(low+.051,width-.009),at(low,width-.021),at(low,width-.11)];
   });
   section(body,[[core],[core],[core],[core],[bus?teal:coal],[coal,1]],s);
   for(const ring of [body[0],body.at(-1)]){
    const [X,Y]=ring[0];
    for(let i=1;i<ring.length;i++)quad([X,ring.at(-1)[1],0],ring[i-1],ring[i],[X,ring.at(-1)[1],0],core);
   }
  }
  if(!bus) {
   // Upper body stations [length fraction, half-width, roof height].
   const outline=suv?
    [[-.886,.87,.61],[-.853,.87,.75],[-.746,.851,.945],[-.647,.843,.982],[-.427,.83,.995],[-.066,.82,1],[.178,.815,.98],[.23,.81,.957],[.526,.895,.69],[.587,.896,.61]]:
    [[-.758,.878,.637],[-.718,.875,.687],[-.449,.825,.938],[-.35,.812,.976],[-.259,.802,.993],[-.019,.793,1],[.145,.802,.98],[.233,.825,.95],[.552,.907,.69],[.611,.895,.642]];
   for(const s of [-1,1]){
    function cabin(i) {
     const [u,w,h]=outline[i],x=u*L,z=w*W,deck=base(x)-.012,top=h*H;
     const at=(y,d)=>[x,y,s*d];
     return [at(top,0),at(top-.014,z-.087),at(top-.034,z),at(top-.064,z+.02),at(deck+.013,W-.048),at(deck-.014,W-.047)];
    }
    for(let i=1;i<outline.length;i++) {
     const glass=i<3||i>7,roof=glass?[0x628397,2,0x213847]:[paint];
     section([cabin(i-1),cabin(i)],[roof,roof,[paint],[0x58788a,2,0x132631],[alloy]],s);
     if(i===3||i===5||i===7) {
      const [, ,p,q,r]=cabin(i);
      const beam=i===5?.073:.101;
      const n=(a,d)=>[a[0]+d,a[1],a[2]+s*.012];
      quad(n(p,-beam),n(q,beam),n(r,beam+.012),n(r,-beam),i===5?coal:paint);
     }
    }
    for(const x of [-.846,.329]) {
     box(x,base(x)-.136,s*(W+.002),.169,.036,.025,alloy);
     box(x-.21,base(x)*.64,s*(W-.001),.011,.435,.009,0x49515c);
    }
    box(.875,base(.875)+.09,s*W,.103,.05,.176,coal,1);
    box(.89,base(.875)+.124,s*(W+.08),.127,.087,.194,paint);
    box(.821,base(.875)+.124,s*(W+.08),.009,.066,.153,0x7594a1,2);
    if(suv)box(-.465,H-.033,s*.613,2.023,.052,.05,alloy);
   }
   box(L+.009,base(L)-.282,0,.033,.139,1.075,0x171b21);
   box(L+.008,base(L)-.137,0,.026,.052,1.309,coal);
   box(-L-.009,base(-L)-.136,0,.026,.048,1.244,0x8c1921);
  } else {
   // Offset front face, rolled roof edges and dark continuous glazing on a low-floor bus.
   for(const s of [-1,1]) {
    const wall=[-L,-L+.07,-L+.202,L-.312,L-.098,L].map(x=>{
     const inset=.198*clip((Math.abs(x)-L+.3)/.3)**2;
     const at=(y,z)=>[x,y,s*z];
     return [at(3.042,0),at(3.025,W-inset-.158),at(2.979,W-inset-.07),at(2.87,W-inset),at(2.59,W-inset),at(1.19,W-inset),at(1.018,W-inset),at(.942,W-inset-.022)];
    });
    section(wall,[[core],[core],[core],[coal],[0x4f7581,2,0x142734],[coal],[teal]],s);
    for(let i=0;i<=8;i++)box(-5.54+i*1.375,1.9,s*W,.058,1.868,.025,coal);
    box(0,2.277,s*W,11.12,.037,.022,0x20363c);
    for(const [start,end] of [[-5.54,axles[0]-.55],[axles[0]+.55,axles[1]-.55],[axles[1]+.55,5.54]]) {
     box((start+end)/2,.497,s*W,end-start,.078,.022,ochre);
     box((start+end)/2,.834,s*W,end-start,.226,.026,teal);
    }
    // Wave-shaped accent over rear wheels.
    for(let j=0;j<3;j++){
     const x=-5.16+j*.341,at=(u,v)=>[x+u,v,(W+.024)*s];
     quad(at(0,1.084),at(.278,1.084),at(.841,.345),at(.56,.345),j===2?ochre:teal);
    }
    if(s===-1)for(const x of [4.693,-.535]) {
     box(x,1.39,s*(W+.027),1.31,2.32,.032,0x131e26);
     for(const k of [-1,1])box(x+k*.306,1.448,s*(W+.048),.49,1.943,.021,0x254652,2);
    }
    box(L-.209,2.645,(W+.038)*s,.071,.05,.265,coal);
    box(L-.205,2.394,(W+.139)*s,.104,.409,.138,coal);
    for(const x of [-4.95,-1.622,1.979,4.084])box(x,.392,s*(W+.029),.099,.046,.013,ochre,3);
   }
   for(const s of [-1,1]) {
    const X=L*s;
    box(X,1.932,0,.021,1.887,2.091,coal);
    quad([X+s*.014,2.429,-.991],[X+s*.014,2.429,.991],[X+s*.014,1.045,.991],[X+s*.014,1.045,-.991],0x547580,2,0x172b39);
    box(X,2.921,0,.018,.21,2.08,core);
    box(X,.542,0,.027,.199,1.438,teal);
   }
   box(-.72,3.09,0,3.26,.141,1.581,core);
   for(let i=0;i<9;i++)box(-2.076+i*.185,3.167,0,.086,.012,1.207,0x4e5659);
   box(-L-.012,1.06,0,.022,.287,1.941,teal);
  }
  for(const s of [-1,1]) {
   const fw=(bus?.824:.512)*s,rw=(bus?.851:.511)*s;
   box(L+.023,base(L)-.125,fw,.03,.095,bus?.36:.306,0xd8f4ff,3);
   box(-L-.023,base(-L)-.126,rw,.032,bus?.193:.116,bus?.294:.322,0xec3021,3);
   box(s*(L+.028),bus?.474:base(L)-.307,0,.023,.119,.319,0xefede0);
  }
  return layers.map(({p,c})=>{
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(p,3));
   g.setAttribute('color',new T.Float32BufferAttribute(c,3));
   g.computeVertexNormals();return g;
  });
 }
 let busSign=null;
 const c=document.createElement('canvas');c.width=c.height=128;
 const ctx=c.getContext('2d'),gradient=ctx.createRadialGradient(64,64,0,64,64,64);
 for(const [p,a] of [[0,.84],[.56,.8],[.75,.4],[1,0]])gradient.addColorStop(p,'rgba(14,14,19,'+a+')');
 ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);
 const shade=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false});
 const footprint=new T.PlaneGeometry(1,1);
 function vehicle(parent,type='car',seed) {
  const group=new T.Group();
  group.userData.dynamic=true;
  const patch=new T.Mesh(footprint,shade);
  patch.rotation.x=-Math.PI/2;patch.position.y=.013;patch.scale.set(type==='bus'?15.1:6.1,type==='bus'?4.1:3.1,1);
  group.add(patch);
  const tone=type==='bus'?0xf0eee5:bodyColour(seed),key=type+tone;
  if(!models.has(key))models.set(key,makeBody(type,tone));
  models.get(key).forEach((geometry,index)=>{
   const m=new T.Mesh(geometry,finishes[index]);m.castShadow=false;m.receiveShadow=true;group.add(m);
  });
  if(type==='bus'&&typeof document!=='undefined') {
   if(!busSign) {
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=84;
    const c=canvas.getContext('2d');c.fillStyle='#0d191e';c.fillRect(0,0,512,84);
    c.font='bold 55px sans-serif';c.textAlign='center';c.fillStyle='#ffc450';c.fillText('GUMPI   •   FERRY',256,62,491);
    const tex=new T.CanvasTexture(canvas);
    if(T.SRGBColorSpace)tex.colorSpace=T.SRGBColorSpace;
    busSign=new T.MeshBasicMaterial({map:tex,toneMapped:false});
   }
   const m=new T.Mesh(new T.PlaneGeometry(1.893,.31),busSign);
   m.rotation.y=Math.PI/2;m.position.set(5.83,2.649,0);group.add(m);
  }
  parent.add(group);return group;
 }
 return {vehicle,addPerson,update};
}
