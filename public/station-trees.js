// All lengths in metres. Each garden is baked into four meshes after planting.
function random(seed){
  let n = 12345;
  for (const c of String(seed)) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
  return () => {
    n = (Math.imul(1664525, n) + 1013904223) >>> 0;
    return n / 4294967296;
  };
}

function paint(T, size, fn){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=size;
  fn(canvas.getContext('2d'),size);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  return map;
}

// A complete sprig, including petioles and the uneven hanging lance-shaped leaves.
// A single texture is shared by all canopy clumps, with colour varied per vertex.
function spray(T){
  return paint(T,512,(g)=>{
    const r=random('minjerribah');
    function twig(x,y,u,v,b){
      g.lineWidth=b;
      g.strokeStyle='#8b735b';
      g.beginPath();g.moveTo(x,y);g.quadraticCurveTo((x+u)/2,(y+v)/2-14,u,v);g.stroke();
    }
    function leaf(x,y,a,length){
      const s=Math.sin(a), c=Math.cos(a), w=length*(.06+.095*r());
      const dx=x+length*s,dy=y+length*c,t=length*(r()-.5)*.5;
      const m=x+.47*s*length+t*c,n=y+.47*c*length-t*s;
      g.fillStyle=['#9cac81','#a2ae8f','#c4d5a1','#f8fdce','#aabf98','#cad7b3','#cedebb','#e0eab8'][Math.floor(r()*8)];
      g.beginPath();g.moveTo(x,y);
      g.quadraticCurveTo(m+w*c,n-w*s,dx,dy);
      g.quadraticCurveTo(m-w*c,n+w*s,x,y);
      g.fill();
      if (length>58){
        g.strokeStyle='#f6f5c354';g.lineWidth=.9;g.beginPath();g.moveTo(x,y);
        g.quadraticCurveTo(m,n,dx,dy);g.stroke();
      }
    }
    const tips=[];
    for(let i=0;i<18;i++){
      const a=i*2.4, x=256+142*Math.sin(a)*(.48+.54*r()), y=196+Math.cos(a)*(66+62*r());
      twig(256,245,x,y,3.9);
      for(let j=0;j<5;j++){
        const d=r()*6.283,l=r()*58;
        const u=x+Math.sin(d)*l,v=y+Math.cos(d)*l;
        twig(x,y,u,v,1.9);
        tips.push([u,v]);
      }
    }
    for(const [x,y] of tips){
      const tilt=(x-256)*.0046;
      for(let j=0;j<7;j++){
        const a=(r()-.5)*2.3+tilt;
        leaf(x+(r()-.5)*48,y+(r()-.5)*45,a,Math.min(48+60*r(),Math.max(22,240-Math.abs(x-256))));
      }
    }
  });
}

export function garden(T,group,seed=4183){
  const V=(x,y,z)=>new T.Vector3(x,y,z), C=color=>new T.Color(color);
  const tau=Math.PI*2, up=V(0,1,0);
  const offset=(p,a,r,h)=>V(p.x+Math.sin(a)*r,p.y+h,p.z+Math.cos(a)*r);
  const tint=(color,f)=>color.clone().multiplyScalar(f);
  const batch=()=>({p:[],i:[],c:[],uv:[]});
  const solid=batch(),leafy=batch(),grasses=batch(),shades=batch();
  function point(b,p,c){
    b.p.push(p.x,p.y,p.z);
    b.c.push(c.r,c.g,c.b);
    return b.p.length/3-1;
  }
  function addMesh(data,material,name){
    if(!data.p.length)return;
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(data.p,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(data.c,3));
    if(data.uv.length)geo.setAttribute('uv',new T.Float32BufferAttribute(data.uv,2));
    geo.setIndex(data.i);
    if(data.normals)geo.setAttribute('normal',new T.Float32BufferAttribute(data.normals,3));
    else geo.computeVertexNormals();
    const mesh=new T.Mesh(geo,material);
    mesh.userData.dynamic=true;
    mesh.name=name;
    mesh.castShadow=data!==shades;
    mesh.receiveShadow=data!==shades;
    group.add(mesh);
  }
  function shade(x,z,rx,rz){
    const c=C('#ffffff');
    const k=point(shades,V(x-rx,.021,z+rz),c);
    point(shades,V(x+rx,.021,z+rz),c);point(shades,V(x+rx,.021,z-rz),c);point(shades,V(x-rx,.021,z-rz),c);
    shades.uv.push(0,0,1,0,1,1,0,1);
    shades.i.push(k,k+1,k+2,k,k+2,k+3);
  }
  function stem(path,widths,sides,col,r){
    if(sides>=5&&path.length>2){
      const curved=[path[0]],radii=[widths[0]];
      for(let j=1;j<path.length-1;j++)for(const d of [-1,1]){
        curved.push(path[j].clone().lerp(path[j+d],.18));
        radii.push(.82*widths[j]+.18*widths[j+d]);
      }
      curved.push(path.at(-1));radii.push(widths.at(-1));
      path=curved;widths=radii;
    }
    const ref=path.at(-1).clone().sub(path[0]).normalize();
    const axis=Math.abs(ref.x)<.87?V(1,0,0):V(0,0,1);
    const side=ref.clone().cross(axis).normalize();
    const step=ref.clone().cross(side).normalize();
    const bark=Array.from({length:sides},()=>.8+r()*.3);
    for(let j=0;j<path.length;j++){
      const k=solid.p.length/3;
      for(let i=0;i<sides;i++){
        const a=tau*i/sides;
        const radius=widths[j]*(.91+.19*r());
        const p=path[j].clone().addScaledVector(side,Math.cos(a)*radius).addScaledVector(step,Math.sin(a)*radius);
        point(solid,p,tint(col,bark[i]*(j===0?.61:.9+r()*.24)));
        if(j){
          const u=k+i,v=k+(i+1)%sides;
          solid.i.push(u-sides,v-sides,v,u-sides,v,u);
        }
      }
    }
  }
  function tuft(centre,size,c,r,count=5){
    const start=tau*r(),squash=.74+r()*.32;
    for(let i=0;i<count;i++){
      const a=i*2.4+start;
      const slope=i===0?.1:(r()*.85+.45);
      const width=size*(.44+r()*.2),height=size*squash*(.37+r()*.22);
      const u=offset(V(0,0,0),a,width,0),v=offset(V(0,0,0),a+Math.PI/2,height*Math.cos(slope),height*Math.sin(slope));
      const p=offset(centre,a,r()*size*.23,size*(r()-.44)*.35);
      const base=tint(c,.85+r()*.35);
      const k=point(leafy,p.clone().sub(u).sub(v),tint(base,.62));
      point(leafy,p.clone().add(u).sub(v),tint(base,.68));
      point(leafy,p.clone().add(u).add(v),tint(base,1.14));
      point(leafy,p.clone().sub(u).add(v),base);
      if(i%2)leafy.uv.push(0,0,1,0,1,1,0,1);
      else leafy.uv.push(1,0,0,0,0,1,1,1);
      // Both faces of a cluster share the light falling across its canopy volume.
      if(!leafy.normals)leafy.normals=[];
      for(let j=0;j<4;j++){
        const v=V(leafy.p[(k+j)*3]-centre.x,size*(j<2?.035:.68),leafy.p[(k+j)*3+2]-centre.z).normalize();
        leafy.normals.push(v.x,v.y,v.z);
      }
      const tip=point(leafy,p.clone().addScaledVector(up,size*.17),tint(base,1.15));
      leafy.normals.push(0,1,0);leafy.uv.push(.5,.5);
      for(let j=0;j<4;j++){
        const m=k+j,n=k+((j+1)%4);
        leafy.i.push(m,n,tip,n,m,tip);
      }
    }
  }
  let index=0,finished=false;
  function gum(x,z,h,no=index++){
    const r=random([seed,no,x,z,'gum'].join());
    const bark=C(['#d9cfb7','#e9dfcf','#d7ccae','#b9b1a4','#dac8ab'][Math.floor(r()*5)]);
    const leaves=C(['#779381','#88a180','#638975','#688f83','#74968e','#90a171'][Math.floor(r()*6)]);
    const base=V(x,-.035,z),a=r()*tau,d=h*(.015+r()*.009);
    const split=offset(base,a,h*r()*.075,h*(.27+.15*r()));
    stem([base,offset(base,a,.37*d,h*.055),offset(base,a-.5,h*.033,h*.19),split],
      [d*1.95,d*1.27,d,d*.87],10,bark,r);
    for(let j=0;j<5;j++){
      const b=j*1.257+a;
      stem([offset(base,b,0,h*.062),offset(base,b,d*1.6,h*.013),offset(base,b,d*3.7,0)],[.65*d,.58*d,.06*d],5,tint(bark,.71),r);
    }
    shade(x,z,.22*h,.20*h);
    const breadth=h*(.26+r()*.13);
    const branches=4+(r()>.6?1:0);
    for(let j=0;j<branches;j++){
      const b=j*2.39+a+.27*r(),fan=j?1:.34;
      const elbow=offset(split,b,fan*breadth*.30,h*(.036+r()*.1));
      const fork=offset(split,b+.2,fan*breadth*(.35+r()*.26),h*(.20+.05*r()));
      stem([split,elbow,offset(elbow,b+.1,.06*breadth,h*.083),fork],
        [d*.64,d*.48,d*.4,d*.30],7,bark,r);
      for(let i=0;i<3;i++){
        const theta=b-.99+i*.98+r()*.4;
        const end=offset(fork,theta,breadth*(.22+.34*r()),h*(.70+r()*.22+(j===0?.11:0))-fork.y);
        const knot=fork.clone().lerp(end,.5);
        knot.y-=h*.029;
        stem([fork,offset(knot,theta-.49,.04*h,0),end],[d*.28,d*.16,d*.06],5,bark,r);
        if(i===0&&r()<.42)continue;
        for(let t=0;t<3;t++){
          const s=theta+t*2.1,p=offset(end,s,h*(.034+.069*r()),h*(r()-.3)*.12);
          const bend=end.clone().lerp(p,.47);bend.y+=.028*h;
          stem([end,bend,p],[d*.12,d*.064,.005],4,tint(bark,.67),r);
          tuft(p,h*(.159+r()*.111),tint(leaves,.75+r()*.47),r,5);
        }
      }
    }
  }
  function sedge(root,h,c,r){
    const b=grasses;
    for(let i=0;i<23;i++){
      const a=i*2.4+.5*r(),f=(i+1)/23,v=h*(.58+.45*r()),w=v*(.02+.018*r());
      const m=offset(root,a,v*f*.37,v*(.5-.21*f)),t=offset(root,a,v*f*.86,v*(1-.77*f));
      const side=a+Math.PI/2;
      const k=point(b,offset(root,side,-w,.008),tint(c,.33));
      point(b,offset(root,side,w,.008),tint(c,.33));
      point(b,offset(m,side,.76*w,0),c);
      point(b,offset(m,side,-.76*w,0),c);
      point(b,t,tint(c,1.5*r()+.69));
      b.i.push(k,k+1,k+2,k,k+2,k+3,k+3,k+2,k+4);
    }
    if(r()<.4){
      const flower=C(r()>.58?'#ffe382':'#e49745');
      for(let i=0;i<4;i++){
        const top=offset(root,tau*r(),h*r()*.48,h*r()*.55+h*.72);
        stem([root,top],[.009,.005],3,c,r);
        stem([top,top.clone().add(V(.02,h*.08,0)),top.clone().add(V(.05,h*.15,0))],[.012,.029,.005],4,flower,r);
      }
    }
  }
  function bed(x,z,rx,rz,no=index++){
    const r=random([seed,no,x,z,'heath'].join());
    shade(x,z,rx*1.35,rz*1.35);
    const mid=point(solid,V(x,.12,z),C('#56422a'));
    for(let i=0;i<24;i++){
      const a=tau*i/24;
      point(solid,V(x+rx*Math.sin(a),.034,z+rz*Math.cos(a)),tint(C('#786751'),.75+.4*r()));
      solid.i.push(mid,mid+i+1,mid+1+(i+1)%24);
    }
    const plants=Math.min(40,Math.ceil(6+4.5*rx*rz));
    const leaf=C(r()<.5?'#7c982a':'#8baf63');
    for(let i=0;i<plants;i++){
      const a=i*2.4+(.5-r())*.35,f=Math.sqrt((i+.6)/plants)*.94;
      const p=V(x+rx*f*Math.cos(a),.115-.085*f,z+rz*f*Math.sin(a));
      const h=(.47+.68*r())*Math.min(1,rx,rz);
      if(r()<.37){
        const m=C(r()<.5?'#95b875':'#79955c');
        for(let j=0;j<5;j++){
          tuft(offset(p,tau*r(),.32*h*r(),h*(.2+r()*.48)),h*(.63+.44*r()),m,r,4);
        }
      } else sedge(p,h,tint(leaf,.74+r()*.44),r);
    }
  }
  function finish(){
    if(finished)return;
    finished=true;
    if(solid.p.length)addMesh(solid,new T.MeshStandardMaterial({vertexColors:true,roughness:.96,side:T.DoubleSide}),'Ribbon bark and planting beds');
    if(grasses.p.length)addMesh(grasses,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),'Coastal sedges');
    if(leafy.p.length){
      const material=new T.MeshLambertMaterial({vertexColors:true,side:T.FrontSide,map:spray(T),alphaTest:.32});
      material.shadowSide=T.FrontSide;
      addMesh(leafy,material,'Gum leaves and coastal heath');
    }
    if(shades.p.length){
      const map=paint(T,128,(g)=>{
        const f=g.createRadialGradient(64,64,0,64,64,64);
        f.addColorStop(0,'rgba(22,20,11,.69)');
        f.addColorStop(.28,'rgba(22,20,11,.28)');
        f.addColorStop(1,'rgba(22,20,11,0)');
        g.fillStyle=f;g.fillRect(0,0,128,128);
      });
      addMesh(shades,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetUnits:-1,polygonOffsetFactor:-1}),'Planting contact shadows');
    }
  }
  return {gum,bed,finish};
}
