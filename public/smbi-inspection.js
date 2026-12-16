// Illustrated inspection runs. Dimensions in mm to match the corridor model.
// The patch and the review stop are scripted, not live sensor readings.
export function railInspector(T,parent,cart){
  cart.visible=false;
  const rig=new T.Group(),pod=new T.Group();
  rig.name='Rail inspection robot';pod.name='360° camera';
  parent.add(rig);rig.add(pod);rig.position.x=cart.userData.sideRailX;
  const gold=0xffb62e,teal=0x0f817b,dark=0x15262c,steel=0x8ea8af,white=0xe1eee8;
  function part(group,geometry,colour,x,y,z){
    const m=new T.Mesh(geometry,new T.MeshStandardMaterial({color:colour,roughness:.37,metalness:.28}));
    m.position.set(x,y,z);group.add(m);return m
  }
  const box=(c,x,y,z,w,h,d)=>part(rig,new T.BoxGeometry(w,h,d),c,x,y,z);
  const wheel=(c,x,y,z,r,h)=>part(rig,new T.CylinderGeometry(r,r,h,24),c,x,y,z);
  const rollers=[];
  // The centre guide along the right wall is shared with the enclosed pod.
  // Each running wheel just touches the inside plane of the rail.
  for(const z of [-205,205]){
    const tyre=wheel(dark,-52,0,z,52,56);
    tyre.name='Patrol roller';rollers.push(tyre);
    wheel(steel,-52,0,z,20,114);
    for(const sign of [-1,1])box(gold,-95,sign*47,z,134,22,64)
  }
  box(teal,-146,0,0,70,178,546);
  box(white,-243,0,0,124,308,428);
  box(teal,-318,0,0,26,280,390);
  for(let j=-3;j<=3;j++)box(dark,-335,j*27,-30,10,11,246);
  for(const z of [-182,182])box(gold,-310,0,z,48,308,32);
  box(dark,-238,-185,0,62,64,128);
  box(steel,-368,-210,0,246,44,60);
  wheel(gold,-478,-168,0,61,56);
  pod.position.set(-478,-42,0);
  part(pod,new T.SphereGeometry(98,32,20),dark,0,0,0);
  part(pod,new T.CylinderGeometry(72,88,24,32),white,0,60,0);
  part(pod,new T.CylinderGeometry(90,90,15,32),gold,0,-49,0);
  for(let i=0;i<4;i++){
    const angle=i*Math.PI/2,x=Math.cos(angle),z=Math.sin(angle);
    for(const [r,d,c] of [[39,92,steel],[30,103,dark],[20,113,0x33daef]]){
      const m=part(pod,new T.SphereGeometry(r,24,16),c,x*d,0,z*d);
      m.scale.set(Math.abs(x)>.5 ? .45 : 1,1,Math.abs(z)>.5 ? .45 : 1);
      if(r===20)m.material.emissive.set(0x0d8899)
    }
  }
  return {rig,pod,move(progress,outside){
    // Smooth approach to the centre joint. No crew pod or robot shares
    // the sliding envelope on this pass.
    const z=-1840+1290*progress*progress*(3-2*progress);
    rig.position.z=z;pod.visible=outside;
    for(const wheel of rollers)wheel.rotation.y=z/52;
    return pod.position.clone().add(rig.position)
  }}
}

export function inspectionSite(T,pipes,leaking){
  const pipe=pipes.find(({o})=>o.name==='Drinking water');
  if(!pipe)return null;
  const {o,g}=pipe,r=o.r;
  const site=new T.Group();g.add(site);
  site.name=leaking?'Water leak':'Damp coupling';
  const at=leaking?275:0;
  const angle=leaking ? .19 : .67;
  // Small tapered stain follows the actual cylinder, either side of the
  // central coupling. The radius and length of the existing pipe stay fixed.
  const surface=(angle,d,z)=>new T.Vector3(d*Math.cos(angle),d*Math.sin(angle),z);
  const point=surface(angle,r+1,leaking?at:38).add(g.position);
  function mark(geo,c,x,y,z){
    const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:c,roughness:.14,metalness:.18,side:T.DoubleSide}));
    m.position.set(x,y,z);site.add(m);return m
  }
  for(const side of [-1,1]){
    const a=leaking ? .38 : .62,d=leaking?0:.3*r;
    const vertices=[],indices=[];
    for(let i=0;i<=18;i++){
      const t=i/18,w=a*(1-t*t)*(.84+.12*Math.sin(17*t+side));
      const z=at+side*(d+t*(leaking?.72:1.56)*r);
      for(let j=0;j<=8;j++)vertices.push(...surface(angle-.39*t+(j/4-1)*w,r+.6,z).toArray());
      if(i)for(let j=0;j<8;j++){
        const k=i*9+j;
        indices.push(k-9,k,k+1,k-9,k+1,k-8)
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.setIndex(indices);geo.computeVertexNormals();
    mark(geo,0x095265,0,0,0)
  }
  const glints=[];
  for(let i=0;i<14;i++){
    const z=at+(i%2?-1:1)*r*(leaking ? .08+i*.027 : .39+i*.061);
    const p=surface(angle-.022*i+Math.sin(i*8)*.19,r+1,z);
    const bead=mark(new T.SphereGeometry(r*(.03+.022*(i%3)),10,8),0x87e9ff,...p.toArray());
    bead.scale.y=1.36;glints.push(bead)
  }
  const droplets=[];
  let flight=0;
  // A slight upward spray falls under gravity. Stop at the first physical
  // surface in the bundle instead of drawing water through another service.
  const water=t=>new T.Vector3(point.x+630*t,point.y+590*t-4905*t*t,at);
  if(leaking){
    for(let ms=1;ms<=300;ms++){
      const p=water(ms/1000);
      if(pipes.some(({o:q})=>q!==o&&Math.hypot(p.x-q.x,p.y-q.y)<q.r+8))break;
      flight=ms/1000
    }
    const arc=Array.from({length:11},(_,i)=>water(i*flight*.045).sub(g.position));
    const jet=mark(new T.TubeGeometry(new T.CatmullRomCurve3(arc),16,5.2,10,false),0x60dbff,0,0,0);
    jet.material.emissive.set(0x168bbe);
    for(let i=0;i<9;i++){
      const drop=mark(new T.SphereGeometry(5+(i%3),10,8),0xc6faff,0,0,0);
      drop.material.emissive.set(0x41a5cb);droplets.push(drop)
    }
  }
  return {point,pipe,site,update(seconds){
    droplets.forEach((drop,i)=>{
      const t=flight*(.41+.56*((seconds/(flight*.56)+i*.223)%1));
      drop.position.copy(water(t)).sub(g.position);
      drop.position.z+=Math.sin(i*2.4)*8;
      drop.rotation.z=Math.atan2(-630,590-9810*t);
      drop.scale.y=1+4*t
    });
    glints.forEach((b,i)=>b.material.emissive.setScalar(.19+.15*Math.cos(i+seconds*3)))
  }}
}

// A swivelling lens assembly sits in front of the narrow crawler's
// existing forward head. The light follows the joint as the vehicle moves.
export function crawlerCamera(T,bot){
  const head=new T.Group();
  bot.add(head);head.position.set(0,17,284);
  const section=(geo,colour,z)=>{
    const part=new T.Mesh(geo,new T.MeshStandardMaterial({color:colour,roughness:.27}));
    head.add(part);part.position.z=z;return part
  };
  section(new T.SphereGeometry(42,22,14),0x102734,0);
  section(new T.CylinderGeometry(34,35,29,22).rotateX(Math.PI/2),0xfeb446,35);
  section(new T.CylinderGeometry(28,28,13,22).rotateX(Math.PI/2),0x092332,53);
  section(new T.SphereGeometry(21,22,14),0x96efff,57).material.emissive.set(0x2594bb);
  const beam=section(new T.CylinderGeometry(28,8,1,16,1,true).rotateX(Math.PI/2),0xc8fbff,0);
  beam.material.transparent=true;beam.material.opacity=.09;beam.material.depthWrite=false;
  beam.material.emissive.set(0x69acbb);
  const axis=new T.Vector3(0,0,1),delta=new T.Vector3();
  return point=>{
    delta.copy(point).sub(bot.position).divideScalar(bot.scale.x).sub(head.position);
    beam.position.z=(delta.length()+78)/2;beam.scale.z=Math.max(0,delta.length()-78);
    head.quaternion.setFromUnitVectors(axis,delta.normalize())
  }
}
