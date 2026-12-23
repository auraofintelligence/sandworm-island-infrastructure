// A small lined shaft with a sealed lid, used by every Amity coast station.
// Also the long carrier that runs in a 2 m tunnel. Metres, y up, heights from
// mean sea level. The groups sit on the shaft's centre line.
import {createEV,roadTop} from './section-ev.js'
import {ringWall} from './lining-stacks.js'
import {trackWay} from './live-tbm.js'
import {kit,ease,clamp} from './launch-lift.js'

const {PI,cos,sin,abs,hypot,ceil,max}=Math
const steel=0x36505d,dark=0x182a34,yellow=0xffb122,teal=0x12858a,silver=0xb9c9cb,concrete=0xb8bcb1,grey=0x8d9b9b
export {roadTop}

// `mouths` are tunnel openings: {angle,y,r}. `rim` is how far the seat-high
// edge stands above the ground. setLid(1) stands both leaves up as walls.
export function createShaft(T,{inner=2.3,outer=2.5,ground=2,rim=.5,bottom=-18,mouths=[],hinge=0,cutting={},leaf=true}={}){
 const group=new T.Group(),top=ground+rim,mid=(inner+outer)/2;group.name='Lined shaft'
 const mat=(color,more={})=>new T.MeshStandardMaterial({color,roughness:.85,...cutting,...more})
 const tall=1.5,rings=ceil((ground-bottom)/tall),count=16,pose=new T.Object3D(),places=[]
 for(let j=0;j<rings;j++)for(let i=0;i<count;i++){
  const y=ground-(j+.5)*tall,a=(i+(j%2)/2+.5)*2*PI/count
  // Leave out the wall where a tunnel comes in. The collar covers the edges.
  if(mouths.some(m=>hypot(y-m.y,mid*(((a-m.angle+5*PI)%(2*PI)+2*PI)%(2*PI)-PI))<m.r+.42))continue
  places.push([y,a,(i*3+j)%4])
 }
 const seg=(r,flip)=>{const g=new T.CylinderGeometry(r,r,tall-.04,4,1,true,PI/2-PI/count+.008,2*PI/count-.016);return g}
 const tones=[0xa3b0ae,0x93a2a1,0xb0bab6,0x9caaa8].map(c=>new T.Color(c))
 for(const r of [inner,outer]){
  const m=new T.InstancedMesh(seg(r),mat(0xffffff,{side:T.DoubleSide}),places.length)
  places.forEach(([y,a,k],i)=>{pose.position.set(0,y,0);pose.rotation.set(0,-a,0);pose.updateMatrix();m.setMatrixAt(i,pose.matrix);m.setColorAt(i,tones[k])})
  m.receiveShadow=true;m.frustumCulled=false;m.name='Shaft wall';group.add(m)
 }
 // Grout behind the wall. Without it, daylight shows through every joint.
 {
  const g=new T.BufferGeometry(),p=[],index=[],cols=80,rows=ceil((ground-bottom)/.4),r=outer+.015
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){const a=i*2*PI/cols;p.push(r*cos(a),bottom+(ground-bottom)*j/rows,r*sin(a))}
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
   const a=(i+.5)*2*PI/cols,y=bottom+(ground-bottom)*(j+.5)/rows;if(mouths.some(m=>hypot(y-m.y,mid*(((a-m.angle+5*PI)%(2*PI)+2*PI)%(2*PI)-PI))<m.r+.3))continue
   const k=j*(cols+1)+i;index.push(k,k+1,k+cols+1,k+1,k+cols+2,k+cols+1)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(index);g.computeVertexNormals()
  const grout=new T.Mesh(g,mat(0x66716f,{side:T.DoubleSide}));grout.name='Grout';grout.receiveShadow=true;group.add(grout)
 }
 const slab=new T.Mesh(new T.CylinderGeometry(outer,outer,.5,48),mat(0x7f8c8a));slab.position.y=bottom-.25;group.add(slab)
 for(const m of mouths){
  const holder=new T.Group();holder.position.y=m.y;holder.rotation.y=-m.angle;group.add(holder)
  // Cast concrete fills the gap between the wall segments and the round mouth.
  const g=new T.BufferGeometry(),p=[],index=[],cols=48,rows=38,wide=1.3,reach=2.55
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){const f=(i/cols*2-1)*wide;p.push(mid*cos(f),(j/rows*2-1)*reach,mid*sin(f))}
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const f=((i+.5)/cols*2-1)*wide,y=((j+.5)/rows*2-1)*reach;if(hypot(mid*sin(f),y)<m.r)continue;const k=j*(cols+1)+i;index.push(k,k+1,k+cols+1,k+1,k+cols+2,k+cols+1)}
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(index);g.computeVertexNormals()
  const collar=new T.Mesh(g,mat(0x98a6a4,{side:T.DoubleSide}));collar.name='Tunnel collar';collar.receiveShadow=true;holder.add(collar)
  const lip=new T.Mesh(new T.TorusGeometry(m.r+.05,.13,10,48).rotateY(PI/2),mat(m.colour||yellow));lip.position.x=inner-.02;holder.add(lip)
 }
 // A seat-high rim in the ground, then two leaves that seal like a hatch.
 const lipMat=mat(concrete),half=outer+.42,frame=new T.Shape([[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>new T.Vector2(a*half,b*half)))
 frame.holes.push(new T.Path().absarc(0,0,inner,0,2*PI,true))
 const seat=new T.Mesh(new T.ExtrudeGeometry(frame,{depth:rim,bevelEnabled:true,bevelSize:.05,bevelThickness:.05,bevelSegments:2,curveSegments:40}).rotateX(-PI/2),lipMat)
 seat.position.y=ground;seat.rotation.y=-hinge;seat.castShadow=seat.receiveShadow=true;group.add(seat)
 const leaves=[],doors=new T.Group();doors.rotation.y=-hinge;doors.position.y=top+.09;group.add(doors)
 if(leaf)for(const s of [-1,1]){
  const swing=new T.Group(),door=new T.Group();swing.position.z=s*(half-.12);door.position.z=-s*(half-.12)/2;swing.add(door);doors.add(swing)
  const k=kit(T,door,mat(0xffffff,{roughness:.6,metalness:.25})),w=2*half-.2,d=half-.13
  k.box(teal,0,.02,0,w,.14,d);k.box(0x0d6a70,0,.1,0,w-.3,.03,d-.3)
  for(let i=-2;i<=2;i++)k.box(silver,i*w/5.4,.125,0,.08,.03,d-.5)
  for(const x of [-1,1])k.box(yellow,x*(w/2-.09),.1,0,.13,.05,d);k.box(yellow,0,.1,-s*(d/2-.09),w,.05,.13)
  k.finish();leaves.push([swing,s])
 }
 const setLid=k=>{for(const [swing,s] of leaves)swing.rotation.x=s*ease(k)*PI*.5}
 setLid(0)
 return {group,setLid,top,inner,outer,bottom,half}
}

// The finished tunnel behind a shaft: wall rings and the carriers' slab.
// It runs out along +X from `from`. Turn the group to the tunnel's heading.
export function tunnelRun(T,{from=2.5,length=46,cutting={}}={}){
 const group=new T.Group(),wall=ringWall(T,length-from,{r:1,clip:cutting.clippingPlanes||[]});group.name='Finished tunnel'
 wall.group.position.x=from;wall.show(wall.count);group.add(wall.group)
 wall.group.traverse(o=>{if(o.isMesh)Object.assign(o.material,cutting)})
 const way=trackWay(T,{r:1,from:from-.3,to:length});way.lay(length);group.add(way.group)
 return group
}

// Two electric carriers under one long bed, for loads up to 3.4 m.
export const bed=-.49
export function longCarrier(T,id=1){
 const group=new T.Group(),cargo=new T.Group();group.name='Long carrier';cargo.name='Load'
 for(const [i,x] of [-.9,.9].entries()){const {group:car}=createEV(T,id*2-1+i);car.position.x=x;group.add(car)}
 const k=kit(T,group,new T.MeshStandardMaterial({roughness:.6,metalness:.25}))
 k.box(dark,0,bed-.03,0,3.52,.05,.86);for(const z of [-1,1])k.box(yellow,0,bed-.02,z*.44,3.52,.07,.035)
 for(const x of [-1.3,-.45,.45,1.3])k.box(0x26343d,x,bed-.002,0,.14,.012,.8)
 k.finish();group.add(cargo);return {group,cargo}
}
// The lift: a round deck on two masts. Its road lines up with the tunnel.
export function createHoist(T,{inner=2.3,top=2,road=-14.8,across=PI/2,cutting={}}={}){
 const group=new T.Group(),deck=new T.Group();group.name='Lift';deck.name='Lift deck';group.add(deck);group.rotation.y=-(across-PI/2)
 const fixed=kit(T,group,new T.MeshStandardMaterial({roughness:.6,metalness:.3,...cutting})),long=top-road
 for(const s of [-1,1]){
  fixed.box(steel,0,road+long/2-.3,s*(inner-.16),.34,long+.4,.2)
  for(let y=road;y<top-.4;y+=.6)fixed.box(silver,0,y,s*(inner-.29),.2,.22,.08)
 }
 fixed.finish()
 const k=kit(T,deck,new T.MeshStandardMaterial({roughness:.6,metalness:.25})),r=inner-.12
 k.tube(0x4d6773,0,-.07,0,r-.18,.12);k.tube(dark,0,-.2,0,r-.3,.16)
 for(let i=0;i<4;i++)k.box(steel,0,-.36,0,2*r-.7,.2,.16,[0,i*PI/4,0])
 for(const z of [-.32,.32])k.box(0xa6a49c,0,.005,z,2*r-.5,.03,.24)
 for(const s of [-1,1]){k.box(teal,0,.15,s*(r-.28),.62,.75,.26);k.box(yellow,0,.55,s*(r-.28),.66,.08,.3);k.tube(silver,.0,.2,s*(r-.12),.1,.5,[0,0,PI/2])}
 for(let i=0;i<40;i++){const a=i*PI/20;if(abs(sin(a))>.38)k.box(i%2?yellow:dark,cos(a)*(r-.24),.0,sin(a)*(r-.24),.2,.03,.3,[0,-a,0])}
 k.finish()
 return {group,deck,set:u=>{deck.position.y=road+(top-road)*u;return deck.position.y},long}
}
export {kit,ease,clamp,max}
