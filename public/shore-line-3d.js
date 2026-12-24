// The shore line in 3D: 2.5 km of real shore, cut open along the tunnel. Plan,
// sums and timing live in shore-line.js. Metres from its origin, y above mean sea
// level. The photo, heights and houses are from 2022. The shore is today's, so
// the photo was redrawn along it. The tunnel, caps, pipes, reef and new sand are
// the idea.
import {strip,roofs,trees,home,ground,isLand,capPlan,feed,beachAt,level,steps,seconds,shorePose,lineColour} from './shore-line.js'
import {waterThen,waterNow,goneColour,reefRow,reefColour} from './shore-route.js'
import {createShaft,roadDown,r as bore,kit,ease,clamp} from './shaft-kit.js'
import {createPumpRoom,sandCarrier,risePath,pipeRadius} from './pump-room.js'
import {clearRadius as inner} from './amity-size.js'
import {pumpPlan} from './sand-pump.js'
import {sandTexture} from './section-sand.js'
import {plantBush} from './bush.js'

const {PI,cos,sin,hypot,atan2,sqrt,max,min,abs,floor,round,ceil}=Math
const steel=0x36505d,dark=0x17262f,yellow=0xffb122,teal=0x12858a,silver=0xc3d0d1,orange=0xf0702c,sandy=0xe9cf98
const mix=(a,b,t)=>a+(b-a)*t,vary=(a,b)=>{const v=sin(a*12.9898+b*78.233)*43758.5453;return v-floor(v)}
// Every cap has the same room as Toompany: a funnel under the road, two pumps below it.
const {pit,skip,road,floor:sump}=pumpPlan('toompany'),inside=3.1
const base=-26,far=1e6,mouth=3.35
const south=strip.north+strip.height,east=strip.west+strip.width

// The cut follows the line, then runs straight on to the edge of the block. `side`
// is the distance from it. Positive is the sea side, which stays.
const cuts=new WeakMap()
export function cutOf(line){
 if(cuts.has(line))return cuts.get(line)
 const {length,lineAt}=line,a=lineAt(0),b=lineAt(length),out=(p,sign)=>{let k=0;const list=[];while(k<900){k+=8;const x=p.x+p.dx*k*sign,z=p.z+p.dz*k*sign;list.push({x,z,s:sign<0?-k:length+k,dx:p.dx,dz:p.dz});if(x<strip.west||x>east||z<strip.north||z>south)break}return list}
 const cutPath=[...out(a,-1).reverse(),...Array.from({length:round(length/3)+1},(_,i)=>lineAt(length*i/round(length/3))),...out(b,1)]
 const side=(x,z)=>{
  let best=Infinity,at=0
  for(let i=0;i<cutPath.length;i+=9){const p=cutPath[i],d=(p.x-x)**2+(p.z-z)**2;if(d<best){best=d;at=i}}
  for(let i=max(0,at-9);i<=min(cutPath.length-1,at+9);i++){const p=cutPath[i],d=(p.x-x)**2+(p.z-z)**2;if(d<best){best=d;at=i}}
  const p=cutPath[at];return (x-p.x)*p.dz-(z-p.z)*p.dx
 }
 const made={cutPath,side};cuts.set(line,made);return made
}
// The ground is the same whatever the line does, so each grid is worked out once.
const grids=new Map()
function grid(nx,nz){
 const key=nx+'x'+nz;if(grids.has(key))return grids.get(key)
 const high=new Float32Array(nx*nz),wet=new Uint8Array(nx*nz)
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const x=strip.west+strip.width*i/(nx-1),z=strip.north+strip.height*j/(nz-1),k=j*nx+i;if(isLand(x,z))high[k]=ground(x,z);else wet[k]=1}
 const made={high,wet};grids.set(key,made);return made
}

export function createShore(T,{gap,pumps,line,moved,detail=1}={}){
 line||=home
 const plan=capPlan(gap,pumps,{line,moved}),{caps,live}=plan,{length,lineAt}=line,{cutPath,side}=cutOf(line),page=typeof document!=='undefined',phone=detail<1
 const scene=new T.Group();scene.name='Shore line 3D'
 const pads=caps.map(c=>({x:c.x,z:c.z,y:c.y}))
 // Each lid sits on a small level pad.
 const height=(x,z,h=ground(x,z))=>{for(const p of pads){const d=hypot(x-p.x,z-p.z);if(d<11){const e=ease(clamp((d-4.6)/6.4));h=mix(p.y,h,e)}}return h}
 const uvOf=(x,z)=>[(x-strip.west)/strip.width,1-(z-strip.north)/strip.height]
 // `open` is 1 in a cutaway. Everything on the inland side of the line goes.
 const open={value:0}
 const cutting=m=>{m.onBeforeCompile=s=>{s.uniforms.open=open
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float side;varying float vSide;').replace('#include <begin_vertex>','#include <begin_vertex>\nvSide=side;')
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float open;varying float vSide;').replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(open>.5&&vSide<0.)discard;')};m.customProgramCacheKey=()=>'shore-cut';return m}
 // --- Ground and sea, one sheet under one photo ----------------------------------------
 const step=phone?7:4.5,nx=round(strip.width/step)+1,nz=round(strip.height/step)+1,P=[],U=[],S=[],land=[],sea=[],{high,wet}=grid(nx,nz)
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
  const x=strip.west+strip.width*i/(nx-1),z=strip.north+strip.height*j/(nz-1),k=j*nx+i
  P.push(x,wet[k]?0:height(x,z,high[k]),z);U.push(...uvOf(x,z));S.push(side(x,z))
 }
 for(let j=0;j<nz-1;j++)for(let i=0;i<nx-1;i++){const k=j*nx+i,q=[k,k+nx,k+1,k+1,k+nx,k+nx+1];(wet[k]&&wet[k+1]&&wet[k+nx]&&wet[k+nx+1]?sea:land).push(...q)}
 const sheet=new T.BufferGeometry();sheet.setAttribute('position',new T.Float32BufferAttribute(P,3));sheet.setAttribute('uv',new T.Float32BufferAttribute(U,2));sheet.setAttribute('side',new T.Float32BufferAttribute(S,1));sheet.setIndex([...land,...sea]);sheet.computeVertexNormals();sheet.addGroup(0,land.length,0);sheet.addGroup(land.length,sea.length,1)
 const skin=cutting(new T.MeshStandardMaterial({color:0xa9a98e,roughness:1})),ripples=page&&(()=>{
  const n=256,c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d'),d=g.createImageData(n,n),wave=Array.from({length:18},(_,i)=>{const a=(vary(i,1)-.5)*1.9+.7,f=4+vary(i,2)*15;return [round(cos(a)*f),round(sin(a)*f),1/f**.55,vary(i,3)*6.28]})
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){let u=0,w=0;for(const [p,q,h,o] of wave){const k=cos((x*p+y*q)*2*PI/n+o)*h;u+=k*p/14;w+=k*q/14}const i=(y*n+x)*4;d.data[i]=128+u*30;d.data[i+1]=128+w*30;d.data[i+2]=246;d.data[i+3]=255}
  g.putImageData(d,0,0);const map=new T.CanvasTexture(c);map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(strip.width/55,strip.height/55);map.anisotropy=8;return map
 })()
 const water=cutting(new T.MeshStandardMaterial({color:0x4d8f86,roughness:.5,metalness:.02}));if(ripples){water.normalMap=ripples;water.normalScale=new T.Vector2(.26,.26)}
 const surface=new T.Mesh(sheet,[skin,water]);surface.receiveShadow=true;surface.name='Ground and sea';scene.add(surface)
 // Sides of the block: sand under the land, water at the seaward edge.
 {
  const p=[],c=[],s=[],ix=[],add=(x,z)=>{const y=isLand(x,z)?height(x,z):0,dry=isLand(x,z),k=side(x,z),n=p.length/3;for(const [h,t] of [[y,dry?0xb89a68:0x3fa7ab],[dry?-9:-8,dry?0x86694a:0x0c4450],[base,0x57462f]]){p.push(x,h,z);const q=new T.Color(t);c.push(q.r,q.g,q.b);s.push(k)}return n}
  const run=(a,b)=>{const n=ceil(hypot(b[0]-a[0],b[1]-a[1])/8);let last;for(let i=0;i<=n;i++){const now=add(mix(a[0],b[0],i/n),mix(a[1],b[1],i/n));if(last!==undefined)for(const k of [0,1])ix.push(last+k,last+k+1,now+k,now+k,last+k+1,now+k+1);last=now}}
  const [w,e,n,q]=[strip.west,east,strip.north,south];run([w,n],[e,n]);run([e,n],[e,q]);run([e,q],[w,q]);run([w,q],[w,n])
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setAttribute('side',new T.Float32BufferAttribute(s,1));g.setIndex(ix);g.computeVertexNormals()
  const m=new T.Mesh(g,cutting(new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide})));m.name='Sides of the block';scene.add(m)
 }
 // --- Trees. The photo falls straight down onto each crown, so colours are real -----------
 const crown=new T.IcosahedronGeometry(1,1),cp=crown.attributes.position
 {
  // Lumps, then one smooth normal where corners meet. Darker underneath.
  const tint=[],sum=new Map(),keys=[]
  for(let i=0;i<cp.count;i++){const x=cp.getX(i),y=cp.getY(i),z=cp.getZ(i),lump=sin(x*3.9+y*3.3+.4)*cos(z*3.6-y*2.1),fine=sin(x*10.3+z*8.1+y*9.7)*cos(z*9.4+x*3.1),k=1+.19*lump+.1*fine;keys.push([x,y,z].map(v=>v.toFixed(3)).join());cp.setXYZ(i,x*k,y*k*(y<0?.8:1),z*k);const shade=clamp(.62+.42*y+.2*fine+.12*lump,.3,1.12);tint.push(shade,shade,shade*.96)}
  crown.computeVertexNormals();const N=crown.attributes.normal
  keys.forEach((k,i)=>{const v=sum.get(k)||[0,0,0];v[0]+=N.getX(i);v[1]+=N.getY(i);v[2]+=N.getZ(i);sum.set(k,v)});keys.forEach((k,i)=>{const [a,b,c]=sum.get(k),l=hypot(a,b,c)||1;N.setXYZ(i,a/l,b/l,c/l)})
  crown.setAttribute('color',new T.Float32BufferAttribute(tint,3))
 }
 const leaf=new T.MeshStandardMaterial({color:0x5d6b41,roughness:1,vertexColors:true});leaf.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n#ifdef USE_MAP\nvec4 spot=instanceMatrix*vec4(position,1.);vMapUv=vec2((spot.x-('+strip.west.toFixed(1)+'))/'+strip.width.toFixed(1)+',1.-(spot.z-('+strip.north.toFixed(1)+'))/'+strip.height.toFixed(1)+');\n#endif');s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n#ifdef USE_MAP\nfloat pale=dot(diffuseColor.rgb,vec3(.33));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.105,.125,.062)*(.8+pale),smoothstep(.17,.36,pale)*.9);\n#endif')};leaf.customProgramCacheKey=()=>'shore-leaf'
 const trunk=new T.CylinderGeometry(.13,.24,1,5,1,true).translate(0,.5,0),bark=new T.MeshStandardMaterial({color:0xa1968a,roughness:1}),woods=[new T.Group(),new T.Group()],pose=new T.Object3D(),close=[]
 {
  const cell=new Map();for(const [x,z] of trees){const k=floor(x/9)+','+floor(z/9);cell.set(k,[...(cell.get(k)||[]),[x,z]])}
  const lots=[[],[]]
  trees.forEach(([x,z],i)=>{
   if(phone&&i%5===4)return
   if(caps.some(c=>hypot(c.x-x,c.z-z)<6.2))return
   let near=99;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const [u,v] of cell.get((floor(x/9)+a)+','+(floor(z/9)+b))||[])if(u!==x||v!==z)near=min(near,hypot(u-x,v-z))
   const wide=clamp(near*.74,3,6.1)*(.9+.24*vary(i,4)),tall=wide*(1.05+.6*vary(i,7))+2.6,k=side(x,z);if(k>1.2)close.push([x,z]);lots[k<0?1:0].push([x,z,wide,tall,i])
  })
  lots.forEach((list,n)=>{
   const tops=new T.InstancedMesh(crown,leaf,list.length),posts=new T.InstancedMesh(trunk,bark,list.length)
   list.forEach(([x,z,wide,tall,i],j)=>{const y=height(x,z),h=min(tall*.4,wide*.86);pose.position.set(x,y+tall-h,z);pose.rotation.set(0,vary(i,2)*6.28,0);pose.scale.set(wide,h,wide*(.88+.2*vary(i,9)));pose.updateMatrix();tops.setMatrixAt(j,pose.matrix)
    pose.position.set(x,y-.2,z);pose.scale.set(1,tall-h,1);pose.updateMatrix();posts.setMatrixAt(j,pose.matrix)})
   for(const m of [tops,posts]){m.castShadow=m===tops;m.receiveShadow=true;m.frustumCulled=false;m.name=m===tops?'Bush':'Trunks';woods[n].add(m)}
   scene.add(woods[n])
  })
 }
 // Down at the cut you stand among the trees, so they become full gums.
 const gums=new T.Group();gums.name='Gums along the cut';gums.visible=false;scene.add(gums)
 plantBush(T,gums,close,{near:([x,z])=>side(x,z)+hypot(x-330,z)*.12,height,detail,full:110,draw:page,size:.72})
 // --- Houses: real roofs from the photo, lifted to about their height ----------------------
 const homes=[new T.Group(),new T.Group()],wall=new T.MeshStandardMaterial({color:0xe3e1d6,roughness:.9}),top=new T.MeshStandardMaterial({color:0xc9cdcb,roughness:.7});scene.add(...homes)
 for(const ring of roofs){
  const low=min(...ring.map(p=>height(...p))),g=new T.ExtrudeGeometry(new T.Shape(ring.map(([x,z])=>new T.Vector2(x,-z))),{depth:4.6,bevelEnabled:false}),p=g.attributes.position,uv=g.attributes.uv
  for(let i=0;i<p.count;i++)uv.setXY(i,...uvOf(p.getX(i),-p.getY(i)))
  const m=new T.Mesh(g,[top,wall]);m.rotation.x=-PI/2;m.position.y=low-.2;m.castShadow=m.receiveShadow=true;m.name='House';homes[side(...ring[0])>=0?0:1].add(m)
 }
 // --- The cut face and the tunnel in it ------------------------------------------------------
 const section=new T.Group();section.name='Cutaway';section.visible=false;scene.add(section)
 const soil=new T.MeshBasicMaterial({color:page?0xf3ede9:0xc9a878,vertexColors:true,side:T.DoubleSide}),thick=30
 {
  const p=[],uv=[],c=[],ix=[],shade=y=>.6+.4*clamp((y-base)/thick)
  const quad=(a,b,ya,yb,za,zb)=>{const n=p.length/3;for(const [q,y] of [[a,ya],[a,za],[b,yb],[b,zb]]){p.push(q.x,y,q.z);uv.push(q.s/thick,(y-base)/thick);const k=shade(y);c.push(k,k,k)}ix.push(n,n+1,n+2,n+2,n+1,n+3)}
  const marks=[...cutPath.map(q=>q.s),...caps.flatMap(k=>[k.s-mouth,k.s+mouth]),0,length].sort((a,b)=>a-b).filter((s,i,l)=>!i||s-l[i-1]>.02)
  const at=s=>{if(s>=0&&s<=length)return lineAt(s);const e=lineAt(s<0?0:length),k=s<0?s:s-length;return {x:e.x+e.dx*k,z:e.z+e.dz*k,s}}
  for(let i=1;i<marks.length;i++){
   const a=at(marks[i-1]),b=at(marks[i]),mid=(a.s+b.s)/2,inLine=mid>0&&mid<length,shaft=caps.some(k=>abs(k.s-mid)<mouth)
   if([a,b].some(q=>q.x<strip.west-1||q.x>east+1||q.z<strip.north-1||q.z>south+1))continue
   const ya=isLand(a.x,a.z)?height(a.x,a.z):0,yb=isLand(b.x,b.z)?height(b.x,b.z):0
   if(shaft)quad(a,b,sump,sump,base,base)
   else if(inLine){quad(a,b,ya,yb,level+bore,level+bore);quad(a,b,level-bore,level-bore,base,base)}
   else quad(a,b,ya,yb,base,base)
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(ix)
  const m=new T.Mesh(g,soil);m.name='Cut sand';section.add(m)
 }
 {
  // Half the wall is left standing. You look into it from the inland side.
  const p=[],c=[],ix=[],arc=12,n=round(length/(phone?3:1.52)),tone=new T.Color()
  for(let i=0;i<=n;i++){const q=lineAt(length*i/n);for(let j=0;j<=arc;j++){const a=-PI/2+PI*j/arc,r=cos(a)*inner;p.push(q.x+q.dz*r,level+sin(a)*inner,q.z-q.dx*r);tone.set(i%2?0xb9c4c1:0xa8b4b2).multiplyScalar(.72+.28*(j/arc));c.push(tone.r,tone.g,tone.b)}
   if(i&&!caps.some(c=>abs(c.s-q.s+length/n/2)<mouth-.1))for(let j=0;j<arc;j++){const k=i*(arc+1)+j;ix.push(k,k-arc-1,k+1,k+1,k-arc-1,k-arc)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(ix);g.computeVertexNormals()
  const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.85,side:T.DoubleSide}));m.name='Tunnel wall';section.add(m)
  const ribbon=(y0,y1,out0,out1,color,basic,open=true)=>{const p=[],ix=[],n=round(length/1.6);for(let i=0;i<=n;i++){const q=lineAt(length*i/n);p.push(q.x+q.dz*out0,y0,q.z-q.dx*out0,q.x+q.dz*out1,y1,q.z-q.dx*out1);if(i&&!(open&&caps.some(c=>abs(c.s-q.s+length/n/2)<mouth)))ix.push(i*2-2,i*2-1,i*2,i*2,i*2-1,i*2+1)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();const m=new T.Mesh(g,basic?new T.MeshBasicMaterial({color,side:T.DoubleSide}):new T.MeshStandardMaterial({color,roughness:.9,side:T.DoubleSide}));section.add(m);return m}
  ribbon(level+inner,level+bore+.03,-.02,-.02,0xd9dfdc).name='Cut wall';ribbon(level-bore-.03,level-inner,-.02,-.02,0xd9dfdc).name='Cut wall'
  ribbon(level-roadDown,level-roadDown,0,.394*bore,0x7e8583,false,false).name='Carrier road';ribbon(level+.6*bore,level+.66*bore,.62*bore,.58*bore,0xfff1c9,true).name='Lights'
 }
 // --- The line, seen through the ground --------------------------------------------------------
 const ghost=new T.Group();ghost.name='The line through the ground';scene.add(ghost)
 const seen=(color,opacity=.95)=>new T.MeshBasicMaterial({color,transparent:true,opacity,depthTest:false,depthWrite:false})
 class Along extends T.Curve{constructor(points){super();this.points3=points}getPoint(u,out=new T.Vector3()){const k=clamp(u)*(this.points3.length-1),i=min(this.points3.length-2,floor(k)),[a,b]=[this.points3[i],this.points3[i+1]],f=k-i;return out.set(mix(a[0],b[0],f),mix(a[1],b[1],f),mix(a[2],b[2],f))}}
 const thread=new Along(Array.from({length:200},(_,i)=>{const p=lineAt(length*i/199);return [p.x,level,p.z]}))
 // Thicker from far away, about true size from the beach.
 const threads=[[1.6,2.7],[1,1.7]].map(([thin,wide],k)=>[thin,wide].map(r=>{const m=new T.Mesh(new T.TubeGeometry(thread,240,r,6),seen(k?lineColour:0x06222b,k?1:.75));m.renderOrder=6+k;m.frustumCulled=false;ghost.add(m);return m}))
 for(const cap of caps){const m=new T.Mesh(new T.CylinderGeometry(.9,.9,cap.y-level,6),seen(cap.pump?0xff9b52:lineColour,.9));m.position.set(cap.x,(cap.y+level)/2,cap.z);m.renderOrder=7;ghost.add(m)}
 // --- Caps ---------------------------------------------------------------------------------------
 const metal=new T.MeshStandardMaterial({roughness:.5,metalness:.3}),rings=[],shafts=caps.map(cap=>{
  const group=new T.Group(),plane=new T.Plane(new T.Vector3(cap.dz,0,-cap.dx),far),turn=atan2(cap.dz,cap.dx);group.position.set(cap.x,0,cap.z);group.name='Cap '+cap.n;scene.add(group)
  const lining=createShaft(T,{ground:cap.y,rim:.35,bottom:sump,mouths:[turn,turn+PI].map(angle=>({angle,y:level,r:1.03*bore,colour:cap.pump?orange:0xbdfa45})),hinge:turn,cutting:{clippingPlanes:[plane]}});group.add(lining.group)
  const pad=new T.Mesh(new T.CylinderGeometry(6.2,6.6,.7,40),new T.MeshStandardMaterial({color:0xc9b892,roughness:1,clippingPlanes:[plane]}));pad.position.y=cap.y-.32;pad.receiveShadow=true;group.add(pad)
  const hole=new T.Mesh(new T.CylinderGeometry(3.14,3.14,.75,40),new T.MeshBasicMaterial({color:0x10201f,clippingPlanes:[plane]}));hole.position.y=cap.y-.33;group.add(hole)
  const mark=new T.Mesh(new T.RingGeometry(8.2,10.8,40).rotateX(-PI/2),seen(cap.pump?0xff9b52:0xffffff,.95));mark.position.y=cap.y+1;mark.renderOrder=8;group.add(mark);rings.push(mark)
  return {cap,group,plane,lining,turn}
 })
 // Pump rooms are only built for the caps a cutaway can see.
 const rooms=new Map()
 function roomAt({cap,plane,turn}){
  if(!rooms.has(cap.n)){const room=createPumpRoom(T,{inner:inside,road,pit,floor:sump,away:-1,cutting:{clippingPlanes:[plane]},sea:atan2(cap.outlet.z-cap.z,cap.outlet.x-cap.x)-turn+.5});room.group.position.set(cap.x,0,cap.z);room.group.rotation.y=-turn;room.cap=cap;scene.add(room.group);rooms.set(cap.n,room)}
  return rooms.get(cap.n)
 }
 // Two carriers take turns. They stop over a funnel in use, drop their sand and
 // leave towards Toompany. They roll straight over a cap that is shut.
 const carts=[2,5].map(id=>{const c=sandCarrier(T,skip,id);scene.add(c.group);return c})
 const dots=[0,1].map(()=>{const m=new T.Mesh(new T.SphereGeometry(4.4,14,10),seen(0xfff3cf,1));m.renderOrder=9;ghost.add(m);return m})
 // Which cap takes over next: the closest shut one on the western side.
 const next=live.map(c=>caps.filter(k=>!k.pump&&k.s<c.s).sort((a,b)=>b.s-a.s)[0]||caps.filter(k=>!k.pump).sort((a,b)=>abs(a.s-c.s)-abs(b.s-c.s))[0]||null)
 // --- Pipes to the beach -----------------------------------------------------------------------------
 const hose=(cap,color)=>{
  const {outlet}=cap,out=max(.55,height(outlet.x,outlet.z)+.35),under=min(cap.y,ground((cap.x+outlet.x)/2,(cap.z+outlet.z)/2))-2.2,dx=(outlet.x-cap.x)/outlet.length,dz=(outlet.z-cap.z)/outlet.length,at=(s,y)=>new T.Vector3(cap.x+dx*s,y,cap.z+dz*s)
  const turn=atan2(cap.dz,cap.dx),rise=risePath({inner:inside,floor:sump,away:-1,bearing:atan2(dz,dx)-turn}).map(([x,y,z])=>new T.Vector3(cap.x+x*cap.dx-z*cap.dz,y,cap.z+x*cap.dz+z*cap.dx))
  const curve=new T.CatmullRomCurve3([...rise,at(inside-.32,cap.y-5),at(inside+.3,under-.2),at(6.5,under),at(outlet.length*.5,under-.1),at(outlet.length-7,out-1.7),at(outlet.length-1.5,out-.3),at(outlet.length,out)],false,'centripetal'),group=new T.Group();group.name='Pipe from cap '+cap.n
  const pipe=new T.Mesh(new T.TubeGeometry(curve,160,pipeRadius,8),new T.MeshStandardMaterial({color,roughness:.4,transparent:true,opacity:.55,depthWrite:false}));pipe.renderOrder=5;group.add(pipe)
  const wide=new T.Mesh(new T.TubeGeometry(curve,60,1.15,6),seen(color,.92));wide.renderOrder=7;group.add(wide)
  const n=phone?60:140,dot=new T.SphereGeometry(1,8,6),beads=new T.InstancedMesh(dot,seen(0xfff0c4,1),n),near=new T.InstancedMesh(dot,new T.MeshBasicMaterial({color:0xfff0c4}),40);beads.renderOrder=9;beads.frustumCulled=near.frustumCulled=false;group.add(beads,near);scene.add(group)
  const end=new T.Group(),k=kit(T,end,metal);end.position.set(outlet.x,0,outlet.z);end.rotation.y=-atan2(dz,dx);for(const z of [-.55,.55]){k.box(0xcdbb8f,-1,out-.42,z,1.5,.4,.45);k.box(0xd8c79c,-.9,out-.08,z,.9,.32,.42)}k.tube(orange,.12,out,0,.24,.7,[0,0,PI/2]);k.finish();scene.add(end)
  const spots=curve.getSpacedPoints(200)
  return {group,wide,pipe,at:u=>curve.getPointAt(u).toArray(),flow(clock,front,size){
   // Down at the funnel the dots ride inside the pipe. Past that they show through the ground.
   let i=0,close=0;const count=size>.5?26:n
   for(let j=0;j<count;j++){const u=((j/count+clock*.055)%1+1)%1;if(u>front)continue;const spot=spots[floor(u*200)],low=size<.5&&spot.y<level+2.2;if(low&&close>=40)continue
    pose.position.copy(spot);pose.rotation.set(0,0,0);pose.scale.setScalar(low?pipeRadius*.8:size);pose.updateMatrix();if(low)near.setMatrixAt(close++,pose.matrix);else beads.setMatrixAt(i++,pose.matrix)}
   beads.count=i;near.count=close;beads.visible=i>0;near.visible=close>0;beads.instanceMatrix.needsUpdate=near.instanceMatrix.needsUpdate=true
  },end,out}
 }
 const pipes=live.map(c=>hose(c,0xff9b52)),later=next.map(c=>c&&hose(c,0xffc79b))
 // --- New sand ----------------------------------------------------------------------------------------
 const fresh=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:1,transparent:true,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),grain=new T.Color(0xf6e8c8),damp=new T.Color(0xd9c293),tone=new T.Color()
 function bar(cap){
  const run=cap.from-cap.to,rows=max(8,round(run/(phone?9:5))),cols=9,spots=[],ix=[]
  for(let i=0;i<=rows;i++){const s=cap.from-run*i/rows,p=beachAt(s),w=(17+5*sin(s*.05)+3*sin(s*.13))*(1-.25*i/rows);for(let j=0;j<cols;j++){const f=j/(cols-1),o=mix(9,-w,f);const x=p.x-p.dz*-o,z=p.z+p.dx*-o;spots.push([x,z,i/rows,1-(2*f-1)**2])}
   if(i)for(let j=1;j<cols;j++){const k=i*cols+j;ix.push(k-cols-1,k-1,k-cols,k-cols,k-1,k)}}
  const g=new T.BufferGeometry(),p=new Float32Array(spots.length*3),c=new Float32Array(spots.length*4),low=spots.map(([x,z])=>isLand(x,z)?ground(x,z):-.35);g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('color',new T.BufferAttribute(c,4));g.setIndex(ix)
  const m=new T.Mesh(g,fresh);m.name='New sand from cap '+cap.n;m.frustumCulled=false;m.receiveShadow=true;m.renderOrder=2;scene.add(m);let was=-1
  return {m,run,set(k){if(abs(k-was)<.004)return;was=k;m.visible=k>.01;if(!m.visible)return;const front=k*1.18;spots.forEach(([x,z,u,edge],i)=>{const h=ease(clamp((front-u)/.18))*edge**.6*(1-.35*u)*ease(clamp(u*run/22)),y=low[i]+h*1.35;p[i*3]=x;p[i*3+1]=max(y,.02)+.04;p[i*3+2]=z;tone.copy(grain).lerp(damp,clamp(.7-y*.9)).multiplyScalar(.95+.08*vary(round(x),round(z)));c.set([tone.r,tone.g,tone.b,clamp(h*2.6)],i*4)});g.attributes.position.needsUpdate=g.attributes.color.needsUpdate=true;g.computeVertexNormals()}}
 }
 const bars=live.map(bar)
 // Gold arrows show which way the waves carry the sand.
 const chevron=new T.Shape();[[1.5,0],[-.9,1.15],[-.35,0],[-.9,-1.15]].forEach(([x,y],i)=>i?chevron.lineTo(x,y):chevron.moveTo(x,y))
 const arrowPath=live.map(c=>feed(c,8)),many=live.map(c=>max(3,round((c.from-c.to)/70))),total=many.reduce((a,b)=>a+b,0)
 const arrows=[[0xffcf60,1,11],[0x062733,1.35,10]].map(([color,k,order])=>{const m=new T.InstancedMesh(new T.ShapeGeometry(chevron).scale(k,k,1).rotateX(-PI/2),seen(color,.96),total);m.frustumCulled=false;m.renderOrder=order;m.name='Sand arrows';scene.add(m);return m})
 function drift(clock,k,size){
  for(const m of arrows)m.visible=k>.02;if(k<=.02)return
  let i=0;arrowPath.forEach((points,q)=>{for(let j=0;j<many[q];j++){const u=((j/many[q]+clock*.02)%1+1)%1,f=u*(points.length-1),a=floor(min(f,points.length-2)),[x0,z0]=points[a],[x1,z1]=points[a+1],t=f-a,x=mix(x0,x1,t),z=mix(z0,z1,t),fade=min(1,u*7,(1-u)*7)*k*(u<k*1.1?1:0)
   pose.position.set(x,2.6,z);pose.rotation.set(0,-atan2(z1-z0,x1-x0),0);pose.scale.setScalar(size*max(.001,fade));pose.updateMatrix();for(const m of arrows)m.setMatrixAt(i,pose.matrix);i++}})
  for(const m of arrows)m.instanceMatrix.needsUpdate=true
 }
 // --- What has gone since 2022, and a row of reef ---------------------------------------
 const marks=new T.Group();marks.name='Then and now';scene.add(marks)
 {
  const ring=[...waterThen,...waterNow.slice().reverse()].map(([x,z])=>new T.Vector2(x,-z)),area=new T.Mesh(new T.ShapeGeometry(new T.Shape(ring)).rotateX(-PI/2),new T.MeshBasicMaterial({color:goneColour,transparent:true,opacity:.34,depthWrite:false,side:T.DoubleSide}));area.position.y=2.4;area.renderOrder=3;area.name='Beach gone since 2022';marks.add(area)
  const old=new T.CatmullRomCurve3(waterThen.map(([x,z])=>new T.Vector3(x,2.6,z)),false,'centripetal'),edge=new T.Mesh(new T.TubeGeometry(old,260,1.5,5),seen(goneColour,.95));edge.renderOrder=6;marks.add(edge)
  // Dots stand for groups of blocks. A real block is 3.7 m wide.
  const spots=reefRow.flatMap(r=>{const c=new T.CatmullRomCurve3(r.map(([x,z])=>new T.Vector3(x,-1,z)));return c.getSpacedPoints(11)}),blocks=new T.InstancedMesh(new T.SphereGeometry(1,10,7),seen(reefColour,.95),spots.length)
  spots.forEach((v,i)=>{pose.position.copy(v);pose.rotation.set(0,0,0);pose.scale.set(4.6,2.4,4.6);pose.updateMatrix();blocks.setMatrixAt(i,pose.matrix)});blocks.renderOrder=6;blocks.frustumCulled=false;blocks.name='Row of reef';marks.add(blocks)
 }
 // --- The survey drone ----------------------------------------------------------------------------------
 const drone=new T.Group(),dk=kit(T,drone,metal);drone.name='Survey drone';dk.box(dark,0,0,0,.7,.2,.42);dk.box(orange,.2,.13,0,.24,.06,.3);for(const a of [-1,1])for(const b of [-1,1]){dk.rod(silver,[0,.02,0],[a*.62,.1,b*.62],.035);dk.tube(0xdfe9e8,a*.62,.17,b*.62,.36,.02)}dk.finish()
 const beam=new T.Mesh(new T.ConeGeometry(1,1,28,1,true).translate(0,-.5,0),new T.MeshBasicMaterial({color:0x78ffed,transparent:true,opacity:.26,side:T.DoubleSide,depthWrite:false}));beam.renderOrder=6;drone.add(beam);scene.add(drone)
 // --- Poses ------------------------------------------------------------------------------------------------
 const ride=(car,s)=>{const p=lineAt(clamp(s,0,length));car.position.set(p.x,level,p.z);car.rotation.y=-atan2(p.dz,p.dx);return p}
 // One cap at a time is the star of a cutaway. The viewer says which in `focus`.
 const star=()=>api.focus?.()||live[floor(live.length/2)]
 let shut=null
 function works(s,clock,view,away){
  const cap=star(),wide=view==='homes',spot=shafts.find(k=>k.cap.n===cap.n),feeds=!away&&!!cap.pump||away&&s.move>.4&&next.includes(cap)
  for(const k of shafts){const by=abs(k.cap.s-cap.s)<(wide?150:70);if(by||rooms.has(k.cap.n)){const room=roomAt(k);room.group.visible=by;if(k!==spot){room.setFill(0);room.drop(false);room.spin(0)}}}
  // Each carrier: in with a load, stop, drop it, and away empty.
  const P=wide?17:12,L=wide?125:46,room=roomAt(spot),turn=clock/P;let falling=false
  carts.forEach((c,i)=>{
   const u=((turn+i*.5)%1+1)%1,stop=feeds?u<.4?L*(1-u/.4)**2:u<.6?0:-L*((u-.6)/.4)**2:L*(1-2*u),at=cap.s+stop,gone=feeds?clamp((u-.43)/.12):0
   c.group.visible=at>1&&at<length-1;if(c.group.visible)ride(c.group,at)
   c.set(1-gone,feeds?clamp((u-.41)*24)*(u<.58?1:0):0);falling||=gone>.01&&gone<.99
  })
  // The funnel fills on the outgoing tide. Then every load tops it up.
  const w=((turn*2-.86)%1+1)%1,saw=w<.24?w/.24:(1-w)/.76,level2=s.step===0&&!away?.1+.7*s.haul:.5+.24*saw
  room.setFill(feeds?level2:cap.pump&&away?.55*(1-clamp(s.move*2.4)):0,s.step===0?0:1);room.drop(falling,clock);room.spin(feeds&&s.pumping?clock*9:0)
  // A cap that is shut still has its pipe, empty and waiting.
  if(shut?.n!==cap.n){if(shut)shut.line.group.visible=shut.line.end.visible=false;shut=null
   if(!cap.pump&&!next.includes(cap)){shut=empties.get(cap.n)||{n:cap.n,line:hose(cap,0x9fb4b8)};empties.set(cap.n,shut);shut.line.wide.visible=false;shut.line.flow(0,0,.1)}}
  if(shut){shut.line.group.visible=shut.line.pipe.visible=shut.line.end.visible=true}
 }
 const empties=new Map()
 let cutNow=null
 const api={scene,plan,photos:[],state:null,steps,seconds,far:7000,reach:2700,parts:{marks,surface,woods,homes,section,ghost,shafts,pipes,later,bars,drone,carts,rooms},next,height,focus:null,roomAt,moving:false,
  set({t=0,clock=0,cut=false,view='line'}={}){
   const s=shorePose(t);api.state=s
   if(!cut&&shut){shut.line.group.visible=shut.line.end.visible=false;shut=null}
   if(cut!==cutNow){cutNow=cut;if(cut&&!soil.map&&page){soil.map=sandTexture(T);soil.map.wrapS=T.RepeatWrapping;soil.needsUpdate=true}
    open.value=cut?1:0;section.visible=cut;ghost.visible=marks.visible=!cut;woods[0].visible=woods[1].visible=homes[1].visible=!cut;gums.visible=cut
    for(const k of shafts)k.plane.constant=cut?-(k.plane.normal.x*k.cap.x+k.plane.normal.z*k.cap.z):far
    for(const m of rings)m.visible=!cut
    for(const p of [...pipes,...later])if(p){p.wide.visible=!cut;p.pipe.visible=cut}
    for(const c of carts)c.group.visible=cut;if(!cut)for(const r of rooms.values())r.group.visible=false}
   const close=view==='town'||view==='ocean';for(const [thin,wide] of threads){thin.visible=close;wide.visible=!close}
   if(ripples)ripples.offset.set(clock*.0011,clock*.0007)
   // From above, two dots show carriers on their way through.
   dots.forEach((dot,i)=>{const u=((clock*.022+.283+i*.5)%1+1)%1,head=length*(1.02-1.06*u),p=lineAt(clamp(head,0,length));dot.position.set(p.x,level,p.z);dot.visible=head>0&&head<length})
   const away=s.step>=3;if(cut)works(s,clock,view,away)
   const dot=cut?.15:close?.85:1.75
   pipes.forEach((p,i)=>{const run=!away&&s.pumping?s.flow:0;p.flow(clock,run,dot);p.group.visible=p.end.visible=cut||!away;bars[i].set(s.spread)})
   later.forEach(p=>{if(!p)return;p.group.visible=p.end.visible=cut||away&&s.move>.9;p.flow(clock,s.pumping&&away?s.again:0,dot)})
   drift(clock,s.step>=4?0:clamp((s.spread-.03)*1.4),cut?3.2:7.5)
   // While someone moves the line, only the ground, the marks and their draft show.
   const draft=api.moving;surface.receiveShadow=!draft;ghost.visible=!cut&&!draft;for(const m of rings)m.visible=!cut&&!draft;for(const {group} of shafts)group.visible=!draft
   bars.forEach(b=>{b.m.visible=!draft&&s.spread>.01});if(draft){for(const m of arrows)m.visible=false;for(const p of [...pipes,...later])if(p)p.group.visible=p.end.visible=false}
   drone.visible=s.step===4&&!draft;if(drone.visible){const w=live[0].from+30,q=beachAt(w-(w-30)*s.check);drone.position.set(q.x+q.dz*4,44,q.z-q.dx*4);drone.scale.setScalar(cut?3:7);beam.scale.set(3.4,43/(cut?3:7),3.4)}
  }}
 const photo=[skin,water,leaf,top];if(page)api.photos=[['images/coast-works/shore-strip'+(phone?'-small':'')+'.jpg',photo]]
 api.set();return api
}
