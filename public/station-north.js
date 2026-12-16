import {profile} from './station-profile.js';
import {mallonAxis} from './station-axis.js';

// The parking study is a schematic site with its own plaza origin. Borrow
// the Dunwich heading, keeping the existing entrance and all 492 bays fixed.
const rear=profile.trackZ-profile.spacing-profile.platformWidth/2;
const centre=[30,-14],wall=20.75,landingCorner=[7.2,23.6];
const runWall=profile.trackZ-profile.diameter/2-.65;
export const landing=-23.5, passageWidth=5;
export const soil={base:-14.9,roof:-10.45};
export function northStation(T,route){
  const {yaw,bearing}=mallonAxis(T,route);
  const c=Math.cos(yaw),s=Math.sin(yaw);
  // At the revised angle the old schematic track would cross the lift.
  // Slide the below-ground frame perpendicular to the track, just far
  // enough to leave 1.2 m between the landing corner and the running cut.
  const corner=(landingCorner[0]-centre[0])*s+(landingCorner[1]-centre[1])*c;
  const shift=Math.max(0,corner+profile.trackZ-runWall+1.2);
  const point=(along,d=profile.trackZ)=>[
    centre[0]+along*c+(d-profile.trackZ+shift)*s,
    centre[1]-along*s+(d-profile.trackZ+shift)*c
  ];
  const camera=([a,b,x,y,z,h])=>{
    const [east,south]=point(x,z);
    return [a+yaw,b,east,y,south,h];
  };
  const place=group=>{
    const [x,z]=point(0,0);
    group.position.set(x,0,z);
    group.rotation.y=yaw;
    group.updateMatrix();
  };
  // One outline for both the landing and its opening in the cut ground.
  const right=landing+passageWidth/2,left=landing-passageWidth/2;
  const walk=[point(right,13),[5.3,13],[-9,13],[-9,23.6],landingCorner,point(left,18.8)];
  const passage=[point(right,rear),...walk,point(left,rear)];
  // The second bore stops at ±26.5 m. Step the cut back beyond each
  // platform end, keeping the lift passage outside the running tunnel.
  const cavity=[point(-45,31),point(45,31),point(45,runWall),
    point(27,runWall),point(27,wall),point(right,wall),...walk,
    point(left,wall),point(-27,wall),point(-27,runWall),point(-45,runWall)];
  return {yaw,bearing,point,camera,place,passage,cavity};
}

const polygon=(T,outline)=>outline.map(([x,z])=>new T.Vector2(x,-z));
function extrude(T,g,shape,base,depth,material){
  const geo=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false});
  const mesh=new T.Mesh(geo,material);
  mesh.rotation.x=-Math.PI/2;mesh.position.y=base;mesh.receiveShadow=true;
  g.add(mesh);
  return mesh;
}
export function northGround(T,g,earth,edge,back,station){
  const shape=new T.Shape(polygon(T,[[-edge,back],[edge,back],[edge,32],[-edge,32]]));
  shape.holes.push(new T.Path(polygon(T,station.cavity)));
  const mesh=extrude(T,g,shape,soil.base,soil.roof-soil.base,earth);
  const {position:p,uv}=mesh.geometry.attributes;
  for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)-p.getY(i)+46)/92,(p.getZ(i)+soil.base+18)/18);
}

// A level passage from the fixed lift and stair landing to the angled
// platform. Keep the last side open where it meets the boarding hall.
export function northLink(T,g,{passage}){
  const {deck,ceiling}=profile;
  const tile=new T.MeshStandardMaterial({color:0xd1bfa5});
  const wall=new T.MeshStandardMaterial({color:0xd8dfda,emissive:0x484c44});
  const trim=new T.MeshStandardMaterial({color:0x204339});
  const light=new T.MeshBasicMaterial({color:0xffe5aa});
  extrude(T,g,new T.Shape(polygon(T,passage)),deck-.36,.36,tile).name='Mallon North landing';
  const lid=[...passage.slice(0,3),[5.3,23.6],...passage.slice(5)];
  extrude(T,g,new T.Shape(polygon(T,lid)),deck+ceiling,.12,trim);
  const cube=new T.BoxGeometry();
  for(let i=1;i<passage.length;i++){
    const [x,z]=passage[i-1],[u,v]=passage[i];
    for(const [y,h,d,mat] of [[ceiling/2,ceiling,.10,wall],[.18,.36,.14,trim],[ceiling-.14,.09,.13,light]]){
      const beam=new T.Mesh(cube,mat);
      beam.scale.set(Math.hypot(u-x,v-z),h,d);
      beam.position.set((x+u)/2,deck+y,(z+v)/2);
      beam.rotation.y=Math.atan2(z-v,u-x);
      g.add(beam);
    }
  }
  const midway=(a,b)=>a.map((v,i)=>(v+b[i])/2);
  const bend=midway(passage[1],passage.at(-2));
  for(const [x,z] of [[2,21],midway(bend,[6,17]),bend]){
    const lamp=new T.PointLight(0xfff0cc,9,9,2);
    lamp.position.set(x,deck+2.2,z);g.add(lamp);
  }
}

// Plan-only overlay. Render through the solar roofs to show both track ends.
export function northGuide(T,station){
  const group=new T.Group();
  const material=opts=>new T.MeshBasicMaterial({depthTest:false,depthWrite:false,toneMapped:false,...opts});
  function marker(geo,mat,x,z,order){
    const mesh=new T.Mesh(geo,mat);
    mesh.position.set(x,0,z);mesh.renderOrder=order;group.add(mesh);
    return mesh;
  }
  for(const [width,color,order] of [[3.2,0x062e35,1],[1.35,0x4cf5d2,2]]){
    const strip=marker(new T.PlaneGeometry(90,width),material({color}),...station.point(0),order);
    strip.rotation.set(-Math.PI/2,station.yaw,0,'YXZ');
  }
  for(const [sign,name] of [[1,'Yuli-Moopi'],[-1,'QUAMPI']]){
    const canvas=document.createElement('canvas');canvas.width=768;canvas.height=128;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#062e35';ctx.fillRect(0,0,768,128);
    ctx.fillStyle='#fff';ctx.font='bold 80px Arial';ctx.textAlign='center';
    const bearing=(station.bearing+(sign===1?0:180))%360;
    ctx.fillText(name+'  '+bearing.toFixed(1)+'°',384,92,702);
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
    marker(new T.PlaneGeometry(60,10),material({map}),...station.point(sign*49),3).rotation.x=-Math.PI/2;
  }
  return group;
}
