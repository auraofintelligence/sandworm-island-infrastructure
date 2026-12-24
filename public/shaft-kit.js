// A small lined shaft with a sealed lid, used by every Amity coast station.
// Also the flat electric carrier that runs in the 4.5 m tunnel. Metres, y up,
// heights from mean sea level. The groups sit on the shaft's centre line.
import {createEV,roadTop} from './section-ev.js'
import {r,bedLevel,roadDown} from './amity-size.js'
import {ringWall} from './lining-stacks.js'
import {trackWay} from './live-tbm.js'
import {kit,ease,clamp} from './launch-lift.js'

const {PI,cos,sin,abs,hypot,ceil,max}=Math
const steel=0x36505d,dark=0x182a34,yellow=0xffb122,teal=0x12858a,silver=0xb9c9cb,concrete=0xb8bcb1,grey=0x8d9b9b
export {roadTop,roadDown,r}

// `mouths` are tunnel openings: {angle,y,r}. `rim` is how far the seat-high
// edge stands above the ground. setLid(1) stands both leaves up as walls.
export function createShaft(T,{inner=3.1,outer=3.35,ground=2,rim=.5,bottom=-18,mouths=[],hinge=0,cutting={},leaf=true}={}){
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
  const g=new T.BufferGeometry(),p=[],index=[],cols=56,rows=44,wide=Math.min(1.35,Math.asin(Math.min(.98,(m.r+.6)/mid))),reach=m.r+.75
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){const f=(i/cols*2-1)*wide;p.push(mid*cos(f),(j/rows*2-1)*reach,mid*sin(f))}
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const f=((i+.5)/cols*2-1)*wide,y=((j+.5)/rows*2-1)*reach;if(hypot(mid*sin(f),y)<m.r)continue;const k=j*(cols+1)+i;index.push(k,k+1,k+cols+1,k+1,k+cols+2,k+cols+1)}
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(index);g.computeVertexNormals()
  const collar=new T.Mesh(g,mat(0x98a6a4,{side:T.DoubleSide}));collar.name='Tunnel collar';collar.receiveShadow=true;holder.add(collar)
  // The shaft is round and the tunnel is straight, so a sleeve joins the two. The
  // painted ring follows the curve of the wall.
  const loop=64,on=(rad,wall)=>Array.from({length:loop},(_,i)=>{const a=i*2*PI/loop,z=rad*sin(a);return [Math.sqrt(max(0,wall*wall-z*z)),rad*cos(a),z]}),sleeve=new T.BufferGeometry(),q=[...on(m.r,mid),...on(m.r,mid).map(([,y,z])=>[outer+.02,y,z]),...on(m.r-.14,mid).map(([,y,z])=>[outer+.02,y,z])].flat(),join=[]
  for(let k=0;k<2;k++)for(let i=0;i<loop;i++){const a=k*loop+i,b=k*loop+(i+1)%loop;join.push(a,b,a+loop,b,b+loop,a+loop)}
  sleeve.setAttribute('position',new T.Float32BufferAttribute(q,3));sleeve.setIndex(join);sleeve.computeVertexNormals()
  const tube=new T.Mesh(sleeve,mat(0x98a6a4,{side:T.DoubleSide}));tube.name='Tunnel collar';tube.receiveShadow=true;holder.add(tube)
  const lip=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(on(m.r+.05,inner-.02).map(p=>new T.Vector3(...p)),true),96,.13,10,true),mat(m.colour||yellow));holder.add(lip)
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
export function tunnelRun(T,{from=3.35,length=46,cutting={}}={}){
 const group=new T.Group(),wall=ringWall(T,length-from,{r,clip:cutting.clippingPlanes||[]});group.name='Finished tunnel'
 wall.group.position.x=from;wall.show(wall.count);group.add(wall.group)
 wall.group.traverse(o=>{if(o.isMesh)Object.assign(o.material,cutting)})
 const way=trackWay(T,{r,from:from-.3,to:length});way.lay(length);group.add(way.group)
 return group
}

// One electric carrier with a flat bed, about the footprint of a small container.
// It takes a whole reef block or a skip of sand. Middle of the tunnel at y = 0.
export const bed=bedLevel,carrierBed={length:3.9,width:2.3}
export function flatCarrier(T,id=1){
 const group=new T.Group(),cargo=new T.Group(),{group:car}=createEV(T,id),{length:l,width:w}=carrierBed;group.name='Flat carrier';cargo.name='Load'
 car.scale.setScalar(r);group.add(car)
 const k=kit(T,group,new T.MeshStandardMaterial({roughness:.6,metalness:.25}))
 k.box(dark,0,bed-.06,0,l,.1,w-.1);for(const z of [-1,1])k.box(yellow,0,bed-.05,z*(w/2-.03),l,.13,.07);for(const x of [-1,1])k.box(yellow,x*(l/2-.03),bed-.05,0,.07,.13,w)
 for(const x of [-1.45,-.5,.5,1.45])k.box(0x26343d,x,bed-.004,0,.2,.02,w-.3)
 k.finish();group.add(cargo);return {group,cargo}
}
// The lift: a round deck on two masts. Its road lines up with the tunnel. With
// `turns`, the middle of the deck is a turntable, so a carrier can leave another way.
export function createHoist(T,{inner=3.1,top=2,road=-15.7,across=PI/2,cutting={},turns=false}={}){
 const group=new T.Group(),deck=new T.Group();group.name='Lift';deck.name='Lift deck';group.add(deck);group.rotation.y=-(across-PI/2)
 const fixed=kit(T,group,new T.MeshStandardMaterial({roughness:.6,metalness:.3,...cutting})),long=top-road
 for(const s of [-1,1]){
  fixed.box(steel,0,road+long/2-.3,s*(inner-.16),.34,long+.4,.2)
  for(let y=road;y<top-.4;y+=.6)fixed.box(silver,0,y,s*(inner-.29),.2,.22,.08)
 }
 fixed.finish()
 const k=kit(T,deck,new T.MeshStandardMaterial({roughness:.6,metalness:.25})),R=inner-.12
 k.tube(0x4d6773,0,-.07,0,R-.18,.12);k.tube(dark,0,-.22,0,R-.3,.2)
 for(let i=0;i<4;i++)k.box(steel,0,-.44,0,2*R-.7,.26,.2,[0,i*PI/4,0])
 const table=new T.Group(),p=turns?kit(T,table,new T.MeshStandardMaterial({roughness:.6,metalness:.25})):k,reach=turns?2.42:R-.25;table.name='Turntable';deck.add(table)
 if(turns){p.tube(0x6b8591,0,0,0,reach,.03);for(let i=0;i<40;i++){const a=i*PI/20;p.box(i%2?0xe8eee9:dark,cos(a)*(reach-.06),.018,sin(a)*(reach-.06),.1,.012,.38,[0,-a,0])}}
 for(const z of [-.32,.32])p.box(0xa6a49c,0,turns?.012:.005,z*r,2*reach-(turns?.24:0),.03,.24*r)
 if(turns)p.finish()
 for(const s of [-1,1]){k.box(teal,0,.15,s*(R-.24),.62,.75,.2);k.box(yellow,0,.55,s*(R-.24),.66,.08,.24);k.tube(silver,.0,.2,s*(R-.12),.1,.5,[0,0,PI/2])}
 for(let i=0;i<48;i++){const a=i*PI/24;if(abs(sin(a))>.45)k.box(i%2?yellow:dark,cos(a)*(R-.24),.0,sin(a)*(R-.24),.2,.03,.36,[0,-a,0])}
 k.finish()
 return {group,deck,table,set:u=>{deck.position.y=road+(top-road)*u;return deck.position.y},long}
}
export {kit,ease,clamp,max}
