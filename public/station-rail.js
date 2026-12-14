import {berthState} from './pod-service.js';
import {profile} from './station-profile.js';
import {junner} from './junner-path.js';
// The rail, lift and platform are modelled in metres in the station's local frame.
export function railway(T, group, site, addPerson, entrance=group,podLength=6) {
  const crossTown=site==='junner';
  const [station, direction, accent, accent2, code] = {
    one:    ['ONE MILE', 'Stradbroke Flyer   /   Jetty', 0x048897, 0x022f44, '01'],

    junner: ['JUNNER STREET', 'SeaLink   /   Passenger hall', 0xb76a2c, 0x213543, '02'],
    mallon: ['MALLON STREET', 'Solar parking   /   Town', 0x598755, 0x203f37, '03']
  }[site];
  const y = profile.deck, z = profile.trackZ, tau = Math.PI * 2;
  const boxG = new T.BoxGeometry(), cylG = new T.CylinderGeometry(1,1,1,12);
  let seed=947;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  function mat(color, glow=.105, metal=.08, rough=.58){
    return new T.MeshStandardMaterial({color, emissive:color,emissiveIntensity:glow,metalness:metal,roughness:rough});
  }
  function lamp(color,energy=1){
    const m=new T.MeshBasicMaterial({color, toneMapped:false});
    m.color.multiplyScalar(energy);
    return m;
  }
  const ink=mat(0x132329), stone=mat(0x858586), matte=mat(0x2e393b),
        wood=mat(0xc78949,.37,.04), oak=mat(0x956139,.32), line=mat(0xebaf30,.52),
        nickel=mat(0xc2ccd0,.19,.68,.24), steel=mat(0x5c7378,.22,.68,.28),
        ac=mat(accent,.35), ac2=mat(accent2,.28), white=mat(0xf8efe1,.12),
        glow=lamp(0xffe8b2,1.16), strip=lamp(0xe6feff), orange=lamp(0xffb542),
        lens=mat(0x8bc8cc,.12,.45,.13);
  Object.assign(lens,{transparent:true,opacity:.37,depthWrite:false,side:T.DoubleSide});
  function mesh(geo,material,x,Y,Z,holder=group){
    const m = new T.Mesh(geo,material);
    m.receiveShadow=true; m.position.set(x,Y,Z); holder.add(m); return m;
  }
  const box=(x,Y,Z,w,h,d,m,parent)=>{
    const b=mesh(boxG,m,x,Y,Z,parent);
    b.scale.set(w,h,d);return b;
  };
  function bar(a,b,r,m,parent){
    const p=new T.Vector3(...a),q=new T.Vector3(...b),u=q.clone().sub(p);
    const o=mesh(cylG,m,(p.x+q.x)/2,(p.y+q.y)/2,(p.z+q.z)/2,parent);
    o.scale.set(r,u.length(),r);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),u.normalize());return o;
  }
  function canvas(w,h,paint){
    const c=document.createElement('canvas');
    c.width=w;c.height=h;paint(c.getContext('2d'),w,h);
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
  }
  function graphic(w,h,paint){
    return new T.MeshBasicMaterial({map:canvas(w,h,paint),toneMapped:false,side:T.DoubleSide});
  }
  function board(x,Y,Z,w,h,m,parent=group){
    return mesh(new T.PlaneGeometry(w,h),m,x,Y,Z,parent);
  }
  const color='#'+accent.toString(16).padStart(6,'0'), dark='#'+accent2.toString(16).padStart(6,'0');
  const nameplate=graphic(1536,192,(c,w,h)=>{
    c.fillStyle=dark;c.fillRect(0,0,w,h);
    c.fillStyle=color;c.fillRect(0,0,206,h);
    c.fillStyle='#ffcc73';c.fillRect(0,h-7,w,7);
    c.fillStyle='#f8faf9';c.font='bold 108px Arial';c.textAlign='center';
    c.fillText(code,103,133);
    c.textAlign='left';c.fillText(station,256,133,1090);
    c.font='bold 110px Arial';c.fillText('↑',1390,129);
  });
  const directionPlate=graphic(1024,160,(c,w,h)=>{
    c.fillStyle='#112528';c.fillRect(0,0,w,h);
    c.fillStyle='#ffb959';c.fillRect(0,0,156,h);
    c.fillStyle='#142828';c.font='bold 100px Arial';c.fillText('↑',46,112);
    c.fillStyle='#ffffff';c.font='bold 65px Arial';c.fillText(direction,195,102,800);
  });
  const poster=graphic(384,512,(c,w,h)=>{
    c.fillStyle='#f9ebd1';c.fillRect(0,0,w,h);
    c.fillStyle=dark;c.font='bold 40px Arial';c.fillText('GUMPI',30,62);
    c.fillStyle='#5cabb5';c.fillRect(25,98,334,286);
    c.fillStyle='#fdc664';c.beginPath();c.arc(284,174,48,0,tau);c.fill();
    for(let i=0;i<4;i++){
      c.fillStyle=[dark,color,'#b7d4ab','#f2c57a'][i];
      c.beginPath();c.moveTo(25,384);
      for(let j=0;j<335;j++) c.lineTo(j+25,222+i*35+Math.sin(j*.015+i)*34);
      c.lineTo(359,384);c.fill();
    }
    c.fillStyle=dark;c.font='bold 26px Arial';c.fillText('M I N J E R R I B A H',25,437);
    c.fillRect(25,459,334,5);
  });
  // Surface-to-platform stair and lift, within the open throat of the cut.
  const slab=mat(0xc6b69e,.36,.17,.42);
  const tile=canvas(512,512,(c)=>{
    c.fillStyle='#ccc7bc';c.fillRect(0,0,512,512);
    for(let i=0;i<26000;i++){c.fillStyle=random()<.55?'#7a705c27':'#ffffff66';c.fillRect(random()*512,random()*512,1+random()*3,1+random()*3)}
    for(let j=0;j<512;j+=128){c.fillStyle='#766957';c.fillRect(j,0,1,512);c.fillRect(0,j,512,1)}
  });
  tile.wrapS=tile.wrapT=T.RepeatWrapping;tile.repeat.set(21,3);
  const deck=mat(0xf8ecdc,.044,.1,.51);deck.map=tile;deck.emissiveMap=tile;
  const {floorDrop,ceiling,platformWidth,trainHeight,carrier,diameter,trainWidth}=profile;
  const spacing=crossTown?junner.spacing:profile.spacing;
  const r=(crossTown?junner.diameter:diameter)/2, span=platformWidth/2, pz=z-spacing;
  const trackY=y+(crossTown?junner.railDrop:trainHeight/2)-carrier, footY=y+floorDrop;
  const halfStop=26.5, edge=z-(crossTown?junner.edge:trainWidth/2+.055), landing=crossTown?-24:0;
  const porcelain=mat(0xdce3dd,.5),concrete=mat(0x899698,.3),seal=mat(0x182c34,.29),azure=mat(0x0c4953,.55);
  const openings=[-15.41,-4.27,4.27,15.41];
  // The two tubes join only at the boarding doors. Each face uses real metres,
  // so the end-on cut, the vehicle, the platform and the size check agree.
  const cut=new T.Group(),frontShell=new T.Group();
  group.add(cut,frontShell);group.userData.cut=cut;group.userData.frontShell=frontShell;
  function sweep(x0,x1,Y,Z,a,b,m,parent=group,radius=Z===pz?diameter/2:r){
    const count=Math.max(3,Math.ceil((b-a)*10)),arr=[],uv=[];
    for(let i=0;i<count;i++){
      for(const [j,x] of [[i,x0],[i,x1],[i+1,x1],[i,x0],[i+1,x1],[i+1,x0]]){
        const angle=a+(b-a)*j/count;
        arr.push(x,Y+radius*Math.sin(angle),Z+radius*Math.cos(angle));uv.push((x+45)/90,j/count)
      }
    }
    const geom=new T.BufferGeometry();
    geom.setAttribute('position',new T.Float32BufferAttribute(arr,3));geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geom.computeVertexNormals();m.side=T.DoubleSide;
    return mesh(geom,m,0,0,0,parent)
  }
  const pi=Math.PI;
  sweep(-45,45,trackY,z,-pi/2,pi/2,concrete,frontShell);
  sweep(-45,45,trackY,z,pi/2,2.38,concrete);
  // Close the rear of the running bore below the boarding bridges.
  sweep(-45,45,trackY,z,pi+.45,pi+.74,matte);
  sweep(-45,45,trackY,z,pi-.78,pi-.64,matte);
  sweep(-45,45,trackY,z,3.87,1.5*pi,matte);
  // Lining rings, ventilated panels, a shallow invert and two narrow rails.
  for(let i=-45;i<45;i+=1.5){
    sweep(i,i+.036,trackY,z,pi/2,2.38,seal,group,r-.008);
    sweep(i,i+.036,trackY,z,-pi/2,pi/2,seal,frontShell,r-.008)
  }
  for(const side of [-1,1]){
    box(side*35.75,trackY,z-r+.225,18.5,2.95,.24,steel);
    for(let i=26;i<45;i+=1.5)box(i*side,trackY,z-r+.36,.042,2.91,.035,ink);
    box(side*35.75,y+1.95,z-r+.37,18.5,.044,.042,strip);
    box(side*35.75,y+.42,z-r+.37,18.5,.06,.048,ac);
  }
  box(0,y-.6,z,90,.32,2.65,matte);
  for(let i=-44.9;i<45;i+=.74)box(i,y-.46,z,.21,.16,2,stone);
  for(const side of [-1,1]){
    box(0,y-.355,z+side*.65,90,.11,.082,nickel);
    box(0,y-.306,z+side*.65,90,.015,.093,steel);
  }
  // Passenger bore ends just beyond the last door and the hall passage.
  sweep(-halfStop,halfStop,footY,pz,.75,pi-.75,concrete);
  sweep(-halfStop,halfStop,footY,pz,pi+.75,2*pi-.75,concrete);
  // The outer lining closes behind the service void and each wall panel.
  for(const [from,to] of [[-halfStop,landing-(crossTown?2.55:6.25)],[landing+(crossTown?2.55:6.25),halfStop]]){
    if(to>from)sweep(from,to,footY,pz,pi-.75,pi+.75,matte);
  }
  const rear=pz-span,front=pz+span,L=2*halfStop;
  box(0,y-.185,pz,L,.36,platformWidth,stone);
  const floor=mesh(new T.PlaneGeometry(L,platformWidth),deck,0,y,pz);
  floor.rotation.x=-pi/2;
  box(0,y+ceiling+.05,pz,L,.1,platformWidth+.03,slab);
  for(let x=-25.4;x<=25.4;x+=.235)box(x,y+ceiling+.013,pz,.213,.027,platformWidth-.35,x<0?oak:wood);
  for(const side of [-1,1]){
    box(0,y+ceiling+.002,pz+side*(span-.11),L,.008,.134,strip);
    box(0,y+.017,pz+side*(span-.28),L,.015,.039,ac);
    box(side*halfStop,footY,pz,.12,ceiling,platformWidth,ac2);
  }
  const access=crossTown?2.55:6.25;
  for(const [a,b] of [[-halfStop,landing-access],[landing+access,halfStop]]){
    if(b<=a)continue;
    box((a+b)/2,footY,rear-.06,b-a,ceiling,.12,porcelain);
    box((a+b)/2,y+.26,rear+.01,b-a,.49,.05,ac);
    for(let x=a+.1;x<b;x+=1.21)box(x,footY,rear+.01,.014,ceiling,.022,steel);
  }
  for(const x of [-18,-10,10,18]){
    board(x,y+1.7,rear+.05,4,.5,nameplate);
    board(x,y+1.17,rear+.05,3.1,.48,directionPlate);
    box(x,y+.47,rear+.24,3.4,.095,.39,wood);
    for(const a of [-1.45,0,1.45])box(x+a,y+.24,rear+.26,.06,.44,.32,steel);
    board(x+2.96,y+1.4,rear+.05,.78,1.04,poster)
  }
  // The train-side partition has a level landing at each pair of doors.
  let start=-halfStop;
  for(const end of [...openings.map(n=>n-1.125),halfStop]){
    const mid=(start+end)/2,length=end-start,back=z-r+.24;
    sweep(start,end,footY,pz,-.75,.75,matte);
    sweep(start,end,trackY,z,2.38,3.87,ink);
    box(mid,footY,front+.04,length,ceiling,.08,ac2);
    box(mid,footY,back,length,ceiling,.1,ac2);
    box(mid,y+.45,back+.075,length,.12,.07,ac);
    for(let i=start+.08;i<end;i+=.29)box(i,footY,back+.085,.027,2.37,.08,oak);
    if(length>4){
      board(mid,y+1.54,back+.15,4.02,.51,nameplate);
      const sign=board(mid,y+1.49,front-.012,3.84,.48,nameplate);sign.rotation.y=pi
    }
    start=end+2.25
  }
  // Keep the fixed edge outside the load. Only bridge it for a stopped shuttle.
  const plates=[];
  for(const x of openings){
    if(crossTown){
      const plate=box(x,y-.025,edge-.11,2.2,.044,.22,nickel);
      plate.userData.dynamic=true;plates.push(plate)
    }
    const mid=(front+edge)/2,d=edge-front;
    box(x,y-.12,mid,2.27,.24,d+.045,slab);
    box(x,y+.01,edge-.2,2.25,.02,.27,line);
    box(x,y+2.33,mid,2.33,.14,d+.04,steel);
    box(x,y+2.26,mid,2.18,.015,.1,strip);
    for(const sign of [-1,1]){
      box(x+sign*1.15,y+1.17,mid,.07,2.34,d-.04,ac2);
      box(x+sign*1.11,y+1.12,front-.02,.053,2.24,.065,glow);
    }
  }
  // Flush station signs and strips below the soil in the longitudinal section.
  box(0,trackY+r+.09,z,90,.22,.25,ink);
  box(0,trackY+r-.018,z,90,.04,.22,glow);
  // Junner's cut face passes through the crown. Use the platform wall
  // nameplates there and leave the other stations' fascia boards intact.
  if(!crossTown){
    box(0,trackY+r+.015,z+.21,6.57,.82,.09,ink);
    board(0,trackY+r+.015,z+.27,6.4,.8,nameplate);
  }
  for(const x of [-18,-6,6,18]){
    const l=new T.PointLight(0xffefce,8,8,2);l.position.set(x,y+2.18,pz);group.add(l);
  }
  // Physical end-on section. A removable face surrounds both lined interiors.
  const face=21.21;
  const S=new T.Shape();
  S.moveTo(-70,-45);S.lineTo(20,-45);S.lineTo(20,18);S.lineTo(-70,18);S.closePath();
  // Ducts in the crown and underfloor services fill the spare circular segments.
  for(const [h,offset,rad] of [[1.60,0,.217],[1.514,-.568,.142],[1.514,.568,.142],[-1.7,0,.133],[-1.68,.41,.10]]){
    const Y=footY+h,Z=pz+offset;
    bar([-halfStop,Y,Z],[face+.022,Y,Z],rad,nickel,cut);
    bar([face+.023,Y,Z],[face+.035,Y,Z],rad*.84,ink,cut);
  }
  for(const s of [-1,1]){
    box(face+.025,footY,pz+s*span,.042,ceiling,.045,steel,cut);
    box(face+.025,footY+s*ceiling/2,pz,.045,.057,platformWidth+.04,s>0?strip:line,cut);
  }
  box(face+.02,y-.58,z,.049,.42,2.2,steel,cut);
  for(let i=-3;i<=3;i++)box(face+.046,y-.58,z+.282*i,.01,.25,.095,matte,cut);
  for(const [Z,Y,rad] of [[pz,footY,diameter/2],[z,trackY,r]]){
    const r=rad;
    const hole=new T.Path();hole.absarc(-Z,Y,r,0,2*pi,true);S.holes.push(hole);
    for(const [a,b,m] of [[r,r+.123,stone],[r+.123,r+.145,ink],[r-.006,r+.033,nickel]]){
      const ring=mesh(new T.RingGeometry(a,b,96),m,face+.06,Y,Z,cut);ring.rotation.y=pi/2;
    }
    for(let i=0;i<12;i++){
      const theta=pi/6*(i+.5),dy=Math.sin(theta),dz=Math.cos(theta);
      box(face+.068,Y+dy*(r+.08),Z+dz*(r+.08),.015,.016,.105,seal,cut).rotation.x=-theta;
      bar([face+.01,Y+dy*(r+.085)+dz*.08,Z+dz*(r+.085)-dy*.08],[face+.075,Y+dy*(r+.085)+dz*.08,Z+dz*(r+.085)-dy*.08],.023,nickel,cut)
    }
  }
  const sectionFinish=graphic(1024,1024,(c,w,h)=>{
    const gr=c.createRadialGradient(w/2,h/2,45,w/2,h/2,520);
    gr.addColorStop(0,'#304550');gr.addColorStop(.65,'#10232f');gr.addColorStop(1,'#07141e');
    c.fillStyle=gr;c.fillRect(0,0,w,h);
    for(let i=0;i<50000;i++){
      c.fillStyle=random()>.5?'#dfefff0b':'#00000015';c.fillRect(random()*w,random()*h,1.5,1.5)
    }
  });
  const cap=new T.ShapeGeometry(S,64),uv=cap.attributes.uv,loc=cap.attributes.position;
  for(let i=0;i<uv.count;i++)uv.setXY(i,.5+(loc.getX(i)+(pz+z)/2)/16,.5+(loc.getY(i)-footY)/14);
  const frontFace=mesh(cap,sectionFinish,face+.05,0,0,cut);
  frontFace.rotation.y=pi/2;
  frontFace.name='Exposed station section';
  const shaftStart=group.children.length;
  for(let k=0;k<4;k++){
    const h=-y/4, Y=y+h*k, Z=k%2?18.98:16.45, dir=k%2?1:-1;
    const start=k%2?-7.32:-.66,step=6.66/20;
    for(let j=0;j<20;j++){
      const X=start+(j+.5)*dir*step;
      box(X,Y+(j+1)*h/20-.11,Z,step+.012,.22,2.33,slab);
      box(X-dir*.12,Y+(j+1)*h/20+.005,Z,.042,.012,2.28,line);
    }
    const end=start+dir*6.66;
    box(end+dir*.65,Y+h-.13,17.73,1.3,.24,4.88,slab);
    for(const v of [-1,1]){
      const zz=Z+v*1.13;
      bar([start,Y+.99,zz],[end,Y+h+.99,zz],.058,nickel);
      bar([start,Y+.89,zz],[end,Y+h+.89,zz],.027,glow);
      for(let j=0;j<21;j+=5)box(start+dir*step*j,Y+.49+h*j/20,zz,.043,.98,.043,steel);
    }
  }
  box(3.1,y/2,17.2,3.05,-y,3.35,lens);
  for(const dx of [-1,1])for(const dz of [-1,1])box(3.1+dx*1.56,y/2,17.2+dz*1.72,.12,-y,.12,steel);
  for(let j=0;j<5;j++)box(3.1,y*j/4-.07,17.2,3.27,.11,3.57,nickel);
  for(const dx of [-1,1])box(3.1+dx*1.41,y/2,18.97,.05,-y,.045,strip);
  box(3.1,y+1.23,18.975,1.92,2.46,.064,steel);
  box(3.1,y+1.23,19.012,.04,2.42,.025,ink);
  box(3.1,y+2.59,19,1.88,.12,.08,orange);
  board(3.1,y+2.96,19.4,3.68,.58,directionPlate);
  if(entrance!==group)entrance.add(...group.children.slice(shaftStart));
  else{
    box(-1.9,y-.18,17.8,14.3,.36,7.53,slab);
    box(-1.9,y+5.2,14.06,14.2,10.45,.14,oak);
    for(const x of [-9,5.2])box(x,y+5.23,17.8,.1,10.5,7.4,steel);
    box(0,y-.12,21.25,12.5,.24,.72,slab);
    box(0,y+2.48,21.23,12.5,.15,.75,steel);
  }
  for(let j=0;j<16;j++){
    const X=-21+j*2.81,Z=pz+(j%2?-.50:.55);
    if(Math.abs(X-1)<2.25||X>17.6)continue;
    addPerson(group,X,y,Z,X+1.3,Z+.05,295+j*19)
  }
  // A symmetric, low-floor pod. The centre opening stays at the platform
  // door as the body grows. Only the platform side slides open.
  const fixed=new T.Group(),port=new T.Group(),stbd=new T.Group();
  const ice=mat(0xe5efe8,.46,.4,.28),teal=mat(0x027d79,.38,.36,.24);
  const glass=mat(0x103044,.3,.54,.17),rubber=mat(0x0b1721,.25),gold=lamp(0xffbc46);
  const pale=lamp(0xc8ffff,1.3),red=lamp(0xff5343);
  const length=podLength,half=length/2,top=trainHeight-carrier;
  const badge=graphic(512,88,(c,w,h)=>{
    c.fillStyle='#052936';c.fillRect(0,0,w,h);
    c.fillStyle='#abffdf';c.font='bold 56px Arial';c.textAlign='center';c.fillText('GUMPI  •  POD',w/2,65)
  });
  // Tapered ends with wraparound glass and recessed light bands.
  const contour=[[0,-.14],[.81,-.14],[.99,.05],[1.024,.46],[1.024,.52],[1.024,.78],[1.024,1.87],[.99,2.02],[.85,2.15],[.52,top],[0,top]];
  const skin=[rubber,teal,ice,gold,ice,glass,teal,ice,ice,ice];
  function vertex(x,t,i,s){
    const [w,h]=contour[i];return [x,.98+(h-.98)*t,w*t*s]
  }
  const shell=[[-half,.62],[-half+.14,.84],[-half+.36,.97],[-half+.55,1],[-.74,1],[.74,1],[half-.55,1],[half-.36,.97],[half-.14,.84],[half,.62]];
  for(let i=0;i<skin.length;i++){
    const points=[];
    for(let j=1;j<shell.length;j++)for(const side of [-1,1]){
      if(side<0&&j===5&&i>0&&i<7)continue;
      const [a,b]=[shell[j-1],shell[j]];
      const v=(p,k)=>vertex(...p,k,side);
      points.push(...v(a,i),...v(b,i),...v(b,i+1),...v(a,i),...v(b,i+1),...v(a,i+1))
    }
    for(const end of [shell[0],shell.at(-1)]){
      const v=(k,s)=>vertex(...end,k,s);
      points.push(...v(i,-1),...v(i,1),...v(i+1,1),...v(i,-1),...v(i+1,1),...v(i+1,-1))
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.computeVertexNormals();
    const m=skin[i];m.side=T.DoubleSide;mesh(g,m,0,0,0,fixed)
  }
  box(0,-.066,0,length-.82,.13,1.98,rubber,fixed);
  box(0,.015,0,1.47,.03,2.09,ice,fixed);
  box(0,1.06,.93,1.56,2.08,.04,teal,fixed);
  board(0,.37,1.03,1.46,.25,badge,fixed);
  for(const side of [-1,1]){
    const X=side*half;
    box(X, .83,0,.024,.53,1.09,glass,fixed);
    box(X, .58,0,.036,.07,.95,side>0?pale:red,fixed);
    box(side*length*.35,-.115,0,.48,.16,1.6,rubber,fixed);
    for(const s of [-1,1]){
      bar([side*length*.35,-.15,s*.58],[side*length*.35,-.15,s*.72],.15,rubber,fixed);
      box(side*.76,1.38,s*1.029,.062,1.11,.022,teal,fixed);
      box(side*(half-.53),1.38,s*1.023,.05,1.08,.03,ice,fixed);
      box(side*.76,1.994,s*.98,.06,.1,.05,pale,fixed)
    }
    const slide=side===1?stbd:port;
    box(side*.37,1.022,-1.058,.732,2,.036,teal,slide);
    box(side*.37,1.315,-1.082,.61,1.11,.021,glass,slide);
    box(side*.37,.49,-1.083,.725,.058,.02,gold,slide);
    box(side*.036,1.052,-1.087,.035,1.82,.019,pale,slide)
  }
  // Clip moving vehicles at the edge of the visible station block.
  const inverse={value:new T.Matrix4()};
  const clipped=new Set();
  function clip(m){
    if(clipped.has(m))return;
    clipped.add(m);
    m.onBeforeCompile=shader=>{
      shader.uniforms.railInverse=inverse;
      shader.vertexShader='uniform mat4 railInverse; varying float vRailX;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n vRailX=(railInverse*modelMatrix*vec4(transformed,1.)).x;');
      shader.fragmentShader='varying float vRailX;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n if(abs(vRailX)>44.99) discard;');
    };
    m.customProgramCacheKey=()=> 'gumpiRailSection';
  }
  function bake(holder){
    const byMaterial=new Map();
    for(const part of holder.children){
      const m=part.material;
      if(!byMaterial.has(m))byMaterial.set(m,{position:[],normal:[],uv:[]});
      const arrays=byMaterial.get(m);
      part.updateMatrix();
      const g=(part.geometry.index?part.geometry.toNonIndexed():part.geometry.clone()).applyMatrix4(part.matrix);
      for(const attr of ['position','normal'])arrays[attr].push(...g.attributes[attr].array);
      if(g.attributes.uv)arrays.uv.push(...g.attributes.uv.array);
      else for(let i=0;i<g.attributes.position.count;i++)arrays.uv.push(0,0);
      g.dispose();
    }
    holder.clear();
    for(const [m,arrays] of byMaterial){
      const g=new T.BufferGeometry();
      for(const [k,arr] of Object.entries(arrays))g.setAttribute(k,new T.Float32BufferAttribute(arr,k==='uv'?2:3));
      clip(m);mesh(g,m,0,0,0,holder);
    }
  }
  bake(fixed);bake(port);bake(stbd);
  const fleet=openings.map((x,index)=>{
    const pod=new T.Group();pod.userData.dynamic=true;pod.name='Autonomous pod '+(index+1);
    const left=port.clone(),right=stbd.clone();
    pod.add(fixed.clone(),left,right);group.add(pod);
    return {pod,x,left,right}
  });
  const car=new T.Group();car.userData.dynamic=true;entrance.add(car);
  box(3.1,.12,17.3,2.77,.2,2.75,ac2,car);
  box(3.1,2.6,17.3,2.77,.12,2.75,glow,car);
  for(const dx of [-1,1])for(const dz of [-1,1])box(3.1+dx*1.32,1.33,17.3+dz*1.32,.067,2.46,.067,white,car);
  const ease=v=>{v=Math.min(1,Math.max(0,v));return v*v*(3-2*v)};
  function tick(seconds,count=4){
    group.updateWorldMatrix(true,false);
    inverse.value.copy(group.matrixWorld).invert();
    const t=(seconds+3)%23;
    for(const [i,{pod,x,left,right}] of fleet.entries()){
      const state=berthState(seconds,count,i);
      pod.visible=!!state;
      const door=state?.door||0;
      if(plates[i])plates[i].position.z=edge-.11+(junner.edge-trainWidth/2-.055)*door;
      if(!state)continue;
      pod.position.set(x+state.offset,y,z);
      left.position.x=-door*.74;right.position.x=door*.74
    }
    car.position.y=y+(-y-2.7)*(ease((t-1)/8.5)-ease((t-12.5)/8.5));
  }
  tick(0);return tick;
}
