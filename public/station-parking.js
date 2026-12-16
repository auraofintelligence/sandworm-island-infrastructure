// Luke's 13 December outlines. Local X points east and +Z south.
// The 3D capacity is the number of individually laid out bays, never a lot area ratio.
import {garden} from './station-trees.js';
import {soil,northGround} from './station-north.js';
export function parking({T,g,north,station,life,slab,b,link,mesh,sand,lawn,tar,paving,pale,solar,beam,oak,cloud,steel,teal,gold,earth,bed,gum,lamp,rng,people}){
 const pitch=2.6, carLength=5.4, aisle=6.4, endLane=7.4, walk=4.8, moduleWidth=carLength*2+aisle;
 const count=north?42:26, span=count*pitch+walk+2*endLane;
 const front=31.8, rear=front-span, across=(front+rear)/2;
 const edge=68.66, lawnEdge=north?rear-.2:-55.57;
 const canopy=new T.Group(),staging=new T.Group();canopy.name='Solar parking roofs';g.add(canopy);
 const mats=new Map();
 const blue=new T.MeshStandardMaterial({color:0x176796});
 let bays=0,shared=0;
 // The central opening and 92 m rail section are shared by all entrance designs.
 const base=north?soil.roof:-18;
 if(north){
   sand(-edge,edge,-18,soil.base,lawnEdge,32);
   northGround(T,g,earth,edge,lawnEdge,station);
 }
 sand(-edge,-46,base,-.15,lawnEdge,32);sand(46,edge,base,-.15,lawnEdge,32);
 sand(-46,46,base,-.15,lawnEdge,-32);
 slab(paving,-edge,-46,lawnEdge,32);slab(paving,46,edge,lawnEdge,32);slab(paving,-46,46,lawnEdge,-32);
 const parkWidth=15+3*moduleWidth;
 const roadZ=north?front-endLane/2:-63;
 if(!north){
  sand(-edge,edge,-18,-.15,-73,lawnEdge);
  slab(lawn,-edge,edge,-73,lawnEdge);
  slab(tar,-edge,edge,roadZ-4.2,roadZ+4.2,.031);
  slab(paving,-edge,edge,roadZ+4.2,lawnEdge,.029);
  for(let x=-66;x<68;x+=5)if(Math.abs(x)>4)b(pale,x,.048,roadZ,2.3,.016,.12);
  for(let z=-4;z<=4;z++)b(pale,0,.055,roadZ+z*.91,3.65,.015,.45);
  for(let x=-62;x<67;x+=9.5){gum(x,-70,5+rng()*6,Math.round(140+x));bed(x,-70,3,1.6,Math.round(300+x))}
 }else{
  // Keep the notch on Mitchell Crescent. The palette distinguishes the model perimeter from the parking footprint.
  const outline=[[-114,32],[118,32],[116,-85],[46,-164],[20,-135],[-12,-153],[-5,-194],[-113,-197],[-121,-174]];
  const cut=[[-edge,32],[-edge,lawnEdge],[edge,lawnEdge],[edge,32],...outline.slice(1),outline[0]];
  const shape=new T.Shape(cut.map(([x,z])=>new T.Vector2(x,-z)));
  const outlineBlock=new T.ExtrudeGeometry(shape,{depth:17.92,bevelEnabled:false});
  const coords=outlineBlock.attributes.position,tex=outlineBlock.attributes.uv;
  for(let i=0;i<coords.count;i++)tex.setXY(i,(coords.getX(i)-coords.getY(i)+46)/92,coords.getZ(i)/18);
  mesh(outlineBlock,earth,0,-18,0).rotation.x=-Math.PI/2;
  const field=new T.ShapeGeometry(shape);
  const uv=field.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/5,uv.getY(i)/5);
  mesh(field,lawn,0,-.07,0).rotation.x=-Math.PI/2;
  // Low-cost instanced canopy covers the woodland outside the parking test.
  const inside=(x,z)=>{let on=false;for(let i=0,j=cut.length-1;i<cut.length;j=i++){
    const a=cut[i],c=cut[j];if((a[1]>z)!==(c[1]>z)&&x<(c[0]-a[0])*(z-a[1])/(c[1]-a[1])+a[0])on=!on
  }return on};
  const matrices=[[],[],[],[]],obj=new T.Object3D();
  for(let xx=-116;xx<117;xx+=8.3)for(let zz=-192;zz<30;zz+=8.3){
    const x=xx+4*rng(),z=zz+4*rng();if(!inside(x,z)||!inside(x+3,z)||!inside(x-3,z)||!inside(x,z+3)||!inside(x,z-3)||x<0&&z>19)continue;
    obj.position.set(x,-.04,z);obj.rotation.set(0,rng()*6.28,0);obj.scale.setScalar(.69+rng()*.76);obj.updateMatrix();
    matrices[Math.floor(rng()*4)].push(obj.matrix.clone())
  }
  for(let i=0;i<4;i++){
    const prototype=new T.Group(),items=matrices[i];
    const trees=garden(T,prototype,428+i);
    trees.gum(0,0,11.1+i*.52,1);trees.finish();
    for(let m of prototype.children){
      const part=new T.InstancedMesh(m.geometry,m.material,items.length);
      items.forEach((transform,i)=>part.setMatrixAt(i,transform));
      part.castShadow=m.castShadow;part.receiveShadow=m.receiveShadow;g.add(part)
    }
  }
  slab(tar,-113.8,-parkWidth,front-endLane,front,.03);
  for(let i=0;i<outline.length;i++){
    let [x,z]=outline[i],[u,v]=outline[(i+1)%outline.length];link(gold,[x,.1,z],[u,.1,v],.17);
  }
 }
 slab(tar,-parkWidth,parkWidth,rear,rear+endLane,.038);
 if(!north)for(let k of [-1,1]){
  const x=k*(15+moduleWidth*1.5);
  slab(tar,x-3.6,x+3.6,roadZ+4,rear+.2,.053);
 }
 for(let k of [-1,1]){
  const x=k*15, outer=k*parkWidth;
  slab(tar,Math.min(x,outer),Math.max(x,outer),rear+.03,front,.04);
  slab(paving,Math.min(x,outer),Math.max(x,outer),across-walk/2,across+walk/2,.057);
  slab(lawn,Math.min(outer,k*edge),Math.max(outer,k*edge),rear,front,.04);
  for(let z=rear+3;z<front;z+=9.6){if(north&&k<0&&z>17)continue;bed(k*67.55,z,.85,3.91,Math.floor(1930+z*k));gum(k*67.55,z,5+rng()*4.7,Math.floor(4728+z*k))}
  for(let z=rear+13;z<8;z+=9){
   if(Math.abs(z-across)<5)continue;
   gum(k*9.9,z,6.6+rng()*5.3,Math.floor(916+k*z));bed(k*10,z,3.5,3.8,Math.floor(1291+k*z));
  }
  for(let i=0;i<3;i++){
   const X=k*(15+(i+.5)*moduleWidth);
   for(let j=-3;j<=3;j++)b(pale,X+j*.89,.084,across,.47,.025,walk-.15);
   for(let z=rear+endLane+2;z<front-endLane;z+=5)if(Math.abs(z-across)>4)b(pale,X,.059,z,.096,.02,2.3);
   for(let side of [-1,1]){
    const bayX=X+side*(aisle+carLength)*.5;
    for(let j=0;j<count;j++){
     const slotZ=rear+endLane+(j+.5)*pitch+(j>=count/2?walk:0);
     b(pale,bayX,.064,slotZ-pitch/2,carLength,.018,.081);
     if(j===count-1||j===count/2-1)b(pale,bayX,.064,slotZ+pitch/2,carLength,.018,.081);
     if(j===count/2){
      shared++;
      for(let v=-5;v<=5;v++)b(gold,bayX+v*.414,.081,slotZ,.12,.022,2.39,.44);
      continue
     }
     bays++;
     if(j===count/2+1)b(blue,bayX,.055,slotZ,carLength-.1,.024,pitch-.12);
     if(rng()>.78)continue;
     const c=life.vehicle(staging,rng()>.69?'car':'suv',bays*853+265);
     c.position.set(bayX,.074,slotZ);c.rotation.y=side===1?Math.PI:0;
     c.updateWorldMatrix(true,true);
     for(let m of c.children){
      if(!mats.has(m.geometry))mats.set(m.geometry,[m.material,[]]);
      mats.get(m.geometry)[1].push(m.matrixWorld.clone());
     }
    }
    for(let j of [-1,1]){
     const length=pitch*count/2, z=across+j*(walk/2+length*.5);
     for(let a of [-1,1]){
      let cover=b(a<0?steel:solar,bayX,3.64+.12*a,z,carLength-.07,.155,length-.19,0,.098*side);
      canopy.add(cover);
     }
     for(let n=0;n<length;n+=pitch*2){
      const u=across+j*(walk/2+Math.min(length-.24,n+pitch));
      const X=bayX+side*2.54;
      canopy.add(b(steel,X,1.92,u,.15,3.84,.14));
      canopy.add(link(oak,[X,2.05,u],[bayX-side*1.58,3.32,u],.106))
     }
    }
   }
   people(k*12,across+.52,X,across+.52,2);
  }
  lamp(k*6.1,rear+10);lamp(k*6.1,across+3.7);lamp(k*6.1,4);
 }
 if(shared!==12||bays!==(north?492:300))throw Error('Check the parking layout');
 for(let [geometry,[material,matrices]] of mats){
  const cars=new T.InstancedMesh(geometry,material,matrices.length);
  matrices.forEach((m,i)=>cars.setMatrixAt(i,m));
  cars.receiveShadow=true;cars.castShadow=!material.transparent;g.add(cars);
 }
 g.userData.parking={bays,shared,canopy};
 for(let x of [-3,2.7])people(x,rear+8,x,11,6);
 const traffic=[];
 for(let k of [-1,1]){
  const x=k*(15+moduleWidth/2);
  const points=[[x,front-3.7],[x+k*moduleWidth,front-3.7],[x+k*moduleWidth*2,front-3.7],[x+k*moduleWidth*2,rear+3.7],[x,rear+3.7]];
  const route=[];
  for(let i=0;i<points.length;i++){
   const node=points[i],p=new T.Vector3(node[0],.097,node[1]);
   for(let step of [-1,1]){
    const a=points[(i+step+points.length)%points.length],v=new T.Vector3(a[0],.097,a[1]);
    route.push(p.clone().lerp(v,4/p.distanceTo(v)))
   }
  }
  const curve=new T.CatmullRomCurve3(route,true),length=curve.getLength();
  for(let i=0;i<3;i++){
   const car=life.vehicle(g,north&&i===0&&k<0?'bus':i===1?'car':'suv',22+k*7+i);
   traffic.push(t=>{let f=(t*4.5/length+i/3+(k>0?.15:0))%1;car.position.copy(curve.getPointAt(f));const v=curve.getTangentAt(f);car.rotation.y=-Math.atan2(v.z,v.x)})
  }
 }
 if(!north)for(const [type,dir,f] of [['bus',1,.29],['car',1,.61],['suv',-1,.49],['car',-1,.9]]){
    const car=life.vehicle(g,type,Math.round(f*197));car.rotation.y=dir>0?0:Math.PI;
    traffic.push(t=>{let x=dir*((t*5.2+f*160)%160-80);car.position.set(x,.06,roadZ-1.96*dir);car.visible=Math.abs(x)<(type==='bus'?62:66)})
 }
 return t=>traffic.forEach(fn=>fn(t))
}
