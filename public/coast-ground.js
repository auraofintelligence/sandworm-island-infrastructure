// Ground, seabed and water for an Amity coast scene, with the aerial photo
// laid over real shapes. It can be cut open along two lines that meet at a
// shaft, so a tunnel and an outlet both show even when they are not in line.
// Metres: x east, y above mean sea level, z south, from Luke's pin.
import {siteOf,groundHeight,isLand,nearestOn} from './coast-sites.js'
import {sandTexture} from './section-sand.js'

const {PI,cos,sin,max,min,abs,ceil,floor,hypot,atan2,sqrt}=Math
export const base=-27
const far=1e6,crest=5
const vary=(a,b)=>{const v=sin(a*12.9898+b*78.233)*43758.5453;return v-floor(v)}

// Close up, a photo from the air runs out of detail. Grains of sand and litter fade
// in as the camera comes down, so the ground does not look out of focus.
const grit=m=>{
 m.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vSpot;').replace('#include <begin_vertex>','#include <begin_vertex>\nvSpot=(modelMatrix*vec4(position,1.)).xz;')
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vSpot;\nfloat dust(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}\nfloat grain(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(dust(i),dust(i+vec2(1.,0.)),f.x),mix(dust(i+vec2(0.,1.)),dust(i+vec2(1.,1.)),f.x),f.y)-.5;}').replace('#include <map_fragment>','#include <map_fragment>\nfloat off=length(vViewPosition);diffuseColor.rgb*=1.+(grain(vSpot*2.3)*.16+grain(vSpot*7.1+3.7)*.16)*(1.-smoothstep(30.,110.,off))+grain(vSpot*23.)*.2*(1.-smoothstep(10.,46.,off));')
 };m.customProgramCacheKey=()=>'coast-grit';return m
}

export function coastGround(T,key,{shaft,level,hole=3.2,round=2.5,flat=5,detail=1,look=-PI/2,landward=0,seaward=PI}={}){
 const site=siteOf(key),{near,far:wide}=site,page=typeof document!=='undefined'
 const group=new T.Group();group.name='Ground · '+site.name
 // Two planes meet at the shaft. Anything on the viewer's side of both goes.
 const clip=[0,1].map(()=>new T.Plane(new T.Vector3(0,0,1),far))
 const span=((landward-seaward)%(2*PI)+2*PI)%(2*PI),middle=seaward+span/2
 const facing=cos(middle-look)>=0?middle:middle+PI,wedge=cos(middle-look)>=0?span:2*PI-span
 const cutting={clippingPlanes:clip,clipIntersection:wedge<=PI,clipShadows:true}
 const mat=(color,more={})=>new T.MeshStandardMaterial({color,roughness:.95,...cutting,...more})
 const height=(x,z)=>{
  const h=groundHeight(key,x,z)-(site.sink?.(x,z)||0),d=max(abs(x-shaft.x),abs(z-shaft.z))
  if(d>flat+3||h<level-(site.survey?9:2.2))return h
  const t=min(1,max(0,(d-flat)/3)),e=t*t*(3-2*t);return level*(1-e)+h*e
 }
 // --- Land and seabed, one sheet close in and one further out ---------------
 const lines=(a,b,step,fixed=[])=>{
  const keep=[a,b,...fixed],list=[...keep]
  for(let v=a+step;v<b-.3*step;v+=step)if(keep.every(k=>abs(k-v)>.3*step))list.push(v)
  return [...new Set(list)].sort((p,q)=>p-q)
 }
 const skins=[near,wide].map(()=>grit(mat(0xa9a98e,{roughness:1})))
 // `photo` says how much ground the picture covers, if that is more than the window.
 const uvIn=({photo:p,...w},x,z)=>(p||=w,[(x-p.west)/p.width,1-(z-p.north)/p.height])
 // The photo shows the top of the sea, so only land and shallows wear it. Deeper
 // ground is plain sand, seen in a cutaway or from under the water.
 const sandBed=mat(0xb7a987,{roughness:1})
 function sheet(xs,zs,w,material,skip,sink=()=>0){
  const p=[],t=[],index=[],under=[],g=new T.BufferGeometry()
  for(const z of zs)for(const x of xs){p.push(x,height(x,z)-sink(x,z),z);t.push(...uvIn(w,x,z))}
  for(let j=0;j<zs.length-1;j++)for(let i=0;i<xs.length-1;i++){
   if(skip((xs[i]+xs[i+1])/2,(zs[j]+zs[j+1])/2))continue
   const k=j*xs.length+i,deep=[k,k+1,k+xs.length,k+xs.length+1].every(q=>p[q*3+1]<-1.1)
   ;(deep?under:index).push(k,k+xs.length,k+1,k+1,k+xs.length,k+xs.length+1)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(t,2));g.setIndex([...index,...under]);g.computeVertexNormals();g.addGroup(0,index.length,0);g.addGroup(index.length,under.length,1)
  const m=new T.Mesh(g,[material,sandBed]);m.receiveShadow=true;group.add(m);return m
 }
 const inset=3,we=wide.west+wide.width,ws=wide.north+wide.height,coarse=detail<1?9:6.5
 // The close photo stops where the wide one does, so nothing hangs in the air.
 const step=detail<1?2.6:1.7,nw=max(near.west,wide.west),nn=max(near.north,wide.north),e=min(near.west+near.width,we),s=min(near.north+near.height,ws)
 // `fine` is a part of the ground that needs closer lines: [west, north, east, south, metres].
 const extra=(a,b)=>{if(!site.fine||detail<1)return [];const k=site.fine[4],out=[];for(let v=site.fine[a];v<=site.fine[b];v+=k)out.push(v);return out}
 const spaced=(a,b,fixed,more)=>[...new Set([...lines(a,b,step,fixed).filter(v=>fixed.includes(v)||v===a||v===b||!more.length||v<more[0]-.6||v>more.at(-1)+.6),...more.filter(v=>v>a&&v<b&&fixed.every(f=>abs(f-v)>.25))])].sort((p,q)=>p-q)
 sheet(spaced(nw,e,[shaft.x-hole,shaft.x+hole],extra(0,2)),spaced(nn,s,[shaft.z-hole,shaft.z+hole],extra(1,3)),near,skins[0],
  (x,z)=>abs(x-shaft.x)<hole&&abs(z-shaft.z)<hole).name='Close ground'
 // A shared border counts as inside, so the two sheets never fight there.
 const inner=(x,z,m)=>(x>nw+m||nw===wide.west)&&(x<e-m||e===we)&&(z>nn+m||nn===wide.north)&&(z<s-m||s===ws)
 const wx=lines(wide.west,we,coarse,[nw,nw+inset,e-inset,e]),wz=lines(wide.north,ws,coarse,[nn,nn+inset,s-inset,s])
 sheet(wx,wz,wide,skins[1],(x,z)=>inner(x,z,inset),(x,z)=>inner(x,z,.5)?.45:0).name='Wider ground'
 // A level square around the shaft, in the same photo, with a round opening.
 const plate=new T.Shape([[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>new T.Vector2(a*hole,b*hole)))
 plate.holes.push(new T.Path().absarc(0,0,round,0,2*PI,true))
 const pg=new T.ShapeGeometry(plate,40),pu=pg.attributes.uv,pp=pg.attributes.position
 for(let i=0;i<pu.count;i++)pu.setXY(i,...uvIn(near,shaft.x+pp.getX(i),shaft.z-pp.getY(i)))
 const apron=new T.Mesh(pg,skins[0]);apron.rotation.x=-PI/2;apron.position.set(shaft.x,level,shaft.z);apron.receiveShadow=true;group.add(apron)
 const cover=new T.Mesh(new T.PlaneGeometry(2*hole+.5,2*hole+.5).rotateX(-PI/2),skins[0]);cover.name='Cover for today';cover.position.set(shaft.x,level+.006,shaft.z);cover.receiveShadow=true;cover.visible=false;group.add(cover)
 {const p=cover.geometry.attributes.position,u=cover.geometry.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,...uvIn(near,shaft.x+p.getX(i),shaft.z+p.getZ(i)))}
 // --- Water -------------------------------------------------------------------
 // The surface is the photo itself, flat at the level of the tide. It clears in
 // the shallows, and turns solid and pale when you look along it.
 const ripples=page&&(()=>{
  const n=256,c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d'),d=g.createImageData(n,n)
  // Wind ripples: whole numbers of waves each way, so the tile joins up.
  const wave=Array.from({length:22},(_,i)=>{const a=(vary(i,1)-.5)*1.9+.7,f=4+vary(i,2)*17;return [Math.round(cos(a)*f),Math.round(sin(a)*f),1/f**.55,vary(i,3)*6.28]})
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   let u=0,w=0;for(const [p,q,h,o] of wave){const k=cos((x*p+y*q)*2*PI/n+o)*h;u+=k*p/14;w+=k*q/14}
   const i=(y*n+x)*4;d.data[i]=128+u*34;d.data[i+1]=128+w*34;d.data[i+2]=246;d.data[i+3]=255
  }
  g.putImageData(d,0,0);const map=new T.CanvasTexture(c);map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=8;map.channel=1;return map
 })()
 const wave=(color,more={})=>{
  const m=mat(color,{roughness:.4,metalness:0,transparent:true,depthWrite:false,vertexColors:true,...more});if(ripples){m.normalMap=ripples;m.normalScale=new T.Vector2(.26,.26)}
  m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','float graze=pow(1.-saturate(dot(normalize(vViewPosition),normal)),3.);\noutgoingLight=mix(outgoingLight,vec3(.27,.5,.54),graze*.62);diffuseColor.a=mix(diffuseColor.a,1.,smoothstep(.05,.4,graze)*step(.01,diffuseColor.a));\n#include <opaque_fragment>')}
  return m
 }
 const afloat=new T.Group();afloat.name='On the water';group.add(afloat)
 const seaSkins=[near,wide].map(()=>wave(site.water||0x22302f)),clearAt=h=>max(0,min(1,(.75-h)/1.9))
 function surface(xs,zs,w,material,skip){
  const p=[],t=[],r=[],c=[],index=[],g=new T.BufferGeometry(),n=xs.length
  for(const z of zs)for(const x of xs){const a=clearAt(groundHeight(key,x,z));p.push(x,0,z);t.push(...uvIn(w,x,z));r.push(x/38,-z/38);c.push(1,1,1,.975*a*(2-a))}
  for(let j=0;j<zs.length-1;j++)for(let i=0;i<n-1;i++){const k=j*n+i;if(skip((xs[i]+xs[i+1])/2,(zs[j]+zs[j+1])/2)||[k,k+1,k+n,k+n+1].every(q=>!c[q*4+3]))continue;index.push(k,k+n,k+1,k+1,k+n,k+n+1)}
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(t,2));g.setAttribute('uv1',new T.Float32BufferAttribute(r,2));g.setAttribute('color',new T.Float32BufferAttribute(c,4));g.setAttribute('normal',new T.Float32BufferAttribute(p.map((_,i)=>i%3===1?1:0),3));g.setIndex(index)
  const m=new T.Mesh(g,material);m.receiveShadow=true;m.renderOrder=3;m.name='Sea';afloat.add(m);return m
 }
 const fine=step*1.4
 surface(lines(nw,e,fine),lines(nn,s,fine),near,seaSkins[0],()=>false)
 surface(lines(wide.west,we,coarse,[nw,e]),lines(wide.north,ws,coarse,[nn,s]),wide,seaSkins[1],(x,z)=>inner(x,z,0))
 // The photo ends but the sea does not. Its colour carries on, then fades away.
 const round4=(xs,zs)=>[...xs.map(x=>[x,zs[0]]),...zs.map(z=>[xs.at(-1),z]),...xs.slice().reverse().map(x=>[x,zs.at(-1)]),...zs.slice().reverse().map(z=>[xs[0],z])]
 // How much of the border is sea: 1 where it is under water, 0 where it is land.
 const wetAt=([x,z])=>min(1,max(0,(.05-groundHeight(key,wide.x+(x-wide.x)*.985,wide.z+(z-wide.z)*.985))/.35))
 const rim=round4(lines(wide.west,we,6),lines(wide.north,ws,6)),wet=rim.map(wetAt)
 const open=wet.map((_,i)=>{let n=0;for(let j=-2;j<=2;j++)n+=wet[(i+j+wet.length)%wet.length]/5;return min(wet[i],n)})
 function ring(rings,material){
  const p=[],t=[],c=[],index=[],n=rim.length,g=new T.BufferGeometry()
  rings.forEach(([f,share],j)=>rim.forEach(([x,z],i)=>{
   const px=wide.x+(x-wide.x)*f,pz=wide.z+(z-wide.z)*f;p.push(px,0,pz);t.push(px/38,-pz/38);c.push(1,1,1,share(open[i]))
   if(j){const a=(j-1)*n+i,b=(j-1)*n+(i+1)%n;index.push(a,b,a+n,b,b+n,a+n)}
  }))
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));for(const u of ['uv','uv1'])g.setAttribute(u,new T.Float32BufferAttribute(t,2));g.setAttribute('color',new T.Float32BufferAttribute(c,4));g.setAttribute('normal',new T.Float32BufferAttribute(p.map((_,i)=>i%3===1?1:0),3));g.setIndex(index)
  const m=new T.Mesh(g,material);m.frustumCulled=false;afloat.add(m);return m
 }
 const beyond=ring([[.82,()=>0],[.94,k=>k],[1.5,k=>k],[2.1,()=>0]],wave(site.water||0x22302f));beyond.name='Sea beyond the photo';beyond.renderOrder=3.5;beyond.position.y=.012
 // From below, the same surface is a bright ceiling.
 const roof=ring([[0,()=>1],[.9,()=>1],[1,k=>k],[1.5,k=>k],[2.1,()=>0]],new T.MeshBasicMaterial({color:0x58bcc0,vertexColors:true,transparent:true,opacity:.5,side:T.BackSide,depthWrite:false,...cutting}));roof.name='Water face above';roof.renderOrder=2.5;roof.position.y=-.02
 // Pale foam where the water meets a hull or a pile. `path` is a closed outline.
 const foamy=new T.MeshBasicMaterial({color:0xdff3ee,vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,...cutting})
 function foam(path,width=.5,strength=.6){
  const p=[],c=[],index=[],n=path.length,g=new T.BufferGeometry(),mid=path.reduce((a,q)=>[a[0]+q[0]/n,a[1]+q[1]/n],[0,0])
  path.forEach(([x,z],i)=>{const [a,b]=[path[(i+n-1)%n],path[(i+1)%n]],l=hypot(b[0]-a[0],b[1]-a[1])||1;let u=(b[1]-a[1])/l,v=-(b[0]-a[0])/l;if(u*(x-mid[0])+v*(z-mid[1])<0){u=-u;v=-v}
   for(const [k,q] of [[-.06,strength],[width*.35,strength*.55],[width,0]]){p.push(x+u*k,0,z+v*k);c.push(1,1,1,q)}
   const k=i*3,m=((i+1)%n)*3;for(const q of [0,1])index.push(k+q,m+q,k+q+1,k+q+1,m+q,m+q+1)})
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,4));g.setIndex(index)
  const m=new T.Mesh(g,foamy);m.renderOrder=4;m.position.y=.03;m.name='Foam';m.frustumCulled=false;return m
 }
 // Upright faces of water hang from the tide level down to the seabed.
 const curtains=[],deepTone=new T.Color(0x0c4450),lightTone=new T.Color(0x3fa7ab)
 function curtain(points,parent,more={}){
  const n=points.length,g=new T.BufferGeometry(),p=new Float32Array(n*6),c=[],index=[]
  points.forEach(([x,z,bed],i)=>{for(let k=0;k<2;k++){p.set([x,bed,z],(i*2+k)*3);const q=k?deepTone:lightTone;c.push(q.r,q.g,q.b)}if(i&&(bed<1.4||points[i-1][2]<1.4))index.push(i*2-2,i*2-1,i*2,i*2,i*2-1,i*2+1)})
  g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(index)
  const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.62,side:T.DoubleSide,depthWrite:false,...more}));m.renderOrder=2;m.name='Water face';m.frustumCulled=false;parent.add(m);curtains.push({m,points});return m
 }
 let tide=0
 function setTide(y){
  tide=y;afloat.position.y=y
  for(const {m,points} of curtains){const a=m.geometry.attributes.position;points.forEach((q,i)=>a.setY(i*2,max(q[2],y)));a.needsUpdate=true}
 }
 // --- Sides of the block, where it ends on land -----------------------------
 const earth=[],tone=[],dry=new T.Color(0xb89a68),deep=new T.Color(0x5c4a35)
 const edge=round4(wx,wz).map(p=>[...p,groundHeight(key,...p),wetAt(p)])
 for(let i=0;i<edge.length;i++){
  const [a,b]=[edge[i],edge[(i+1)%edge.length]];if(a[3]>.5&&b[3]>.5)continue
  for(const [q,y] of [[a,a[2]],[a,base],[b,b[2]],[b,b[2]],[a,base],[b,base]]){earth.push(q[0],y,q[1]);const c=y===base?deep:dry;tone.push(c.r,c.g,c.b)}
 }
 const sides=new T.BufferGeometry();sides.setAttribute('position',new T.Float32BufferAttribute(earth,3));sides.setAttribute('color',new T.Float32BufferAttribute(tone,3));sides.computeVertexNormals()
 group.add(new T.Mesh(sides,mat(0xffffff,{vertexColors:true,side:T.DoubleSide})))
 // --- The cut -----------------------------------------------------------------
 const section=new T.Group();section.name='Cutaway';section.visible=false;group.add(section)
 const soil=new T.MeshBasicMaterial({color:page?0xf3ede9:0xc9a878,vertexColors:true,side:T.DoubleSide})
 const cast=new T.MeshBasicMaterial({color:0x8d9895,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})
 const thick=crest-base,shade=y=>.62+.38*max(0,min(1,(y-base)/thick))
 const inBlock=(x,z)=>x>=wide.west&&x<=we&&z>=wide.north&&z<=ws
 // `bore` leaves a tunnel open: {to,y,r}. `bottom` is the bottom of the shaft.
 // `wall` shows the cut concrete: {inner,top,slab,tunnel}, all radii and heights.
 function face(angle,{bottom,bore,wall}={}){
  const c=cos(angle),q=sin(angle),line=[];let u=round
  while(inBlock(shaft.x+c*u,shaft.z+q*u)&&u<440){line.push([u,height(shaft.x+c*u,shaft.z+q*u)]);u+=u<70?1:2.5}
  const end=line.at(-1)[0],shapes=[],shape=points=>{const a=new T.Shape();points.forEach(([x,y],i)=>i?a.lineTo(x,y):a.moveTo(x,y));shapes.push(a)}
  if(bore){
   const stop=min(end,bore.to??end),low=bore.y-bore.r,high=bore.y+bore.r
   shape([[round,base],[round,low],[stop,low],[stop,high],[round,high],...line,[end,base]])
  }else shape([[round,base],...line,[end,base]])
  shape([[0,base],[0,bottom],[round,bottom],[round,base]])
  const g=new T.ShapeGeometry(shapes),a=g.attributes.position,uv=g.attributes.uv,tones=[]
  for(let i=0;i<a.count;i++){const k=shade(a.getY(i));tones.push(k,k,k);uv.setXY(i,a.getX(i)/thick+angle,(a.getY(i)-base)/thick)}
  g.setAttribute('color',new T.Float32BufferAttribute(tones,3))
  const m=new T.Mesh(g,soil);m.name='Cut sand';m.position.set(shaft.x,0,shaft.z);m.rotation.y=-angle;section.add(m)
  curtain(line.map(([v,h])=>[shaft.x+c*v,shaft.z+q*v,h]),section)
  if(wall){
   const slabs=[],slab=(u0,u1,y0,y1)=>{const a=new T.Shape();[[u0,y0],[u1,y0],[u1,y1],[u0,y1]].forEach(([x,y],i)=>i?a.lineTo(x,y):a.moveTo(x,y));slabs.push(a)},foot=bottom-wall.slab
   slab(0,round,foot,bottom)
   if(bore){
    const stop=min(end,bore.to??end);slab(wall.inner,round,bottom,bore.y-bore.r);slab(wall.inner,round,bore.y+bore.r,wall.top)
    for(const s of [-1,1])slab(round,stop,...[bore.y+s*wall.tunnel,bore.y+s*bore.r].sort((a,b)=>a-b))
   }else slab(wall.inner,round,bottom,wall.top)
   const k=new T.Mesh(new T.ShapeGeometry(slabs),cast);k.name='Cut concrete';k.position.copy(m.position);k.rotation.copy(m.rotation);section.add(k)
  }
  return {angle,end,line}
 }
 let faces=[]
 function openCut(options={}){
  if(!faces.length){
   if(page){const map=sandTexture(T);soil.map=map;soil.needsUpdate=true}
   faces=[face(landward,options),face(seaward,{bottom:options.bottom,wall:options.wall})];setTide(tide)
  }
  section.visible=true
  for(const [i,a] of [landward,seaward].entries()){
   let n=[-sin(a),cos(a)];if(n[0]*cos(facing)+n[1]*sin(facing)<0)n=n.map(v=>-v)
   clip[i].setFromNormalAndCoplanarPoint(new T.Vector3(-n[0],0,-n[1]),new T.Vector3(shaft.x,0,shaft.z))
  }
 }
 function closeCut(){section.visible=false;for(const p of clip)p.constant=far}
 // --- Rocks and roofs -----------------------------------------------------------
 const stones=[],stone=new T.Object3D()
 for(const [kind,path] of site.shore){
  if(kind!=='rock')continue
  const total=path.slice(1).reduce((n,p,i)=>n+hypot(p[0]-path[i][0],p[1]-path[i][1]),0),count=ceil(total*(detail<1?1:2.1))
  for(let i=0;i<count*3;i++){
   let w=vary(i,total)*total,k=1;while(k<path.length-1&&w>hypot(path[k][0]-path[k-1][0],path[k][1]-path[k-1][1])){w-=hypot(path[k][0]-path[k-1][0],path[k][1]-path[k-1][1]);k++}
   const [a,b]=[path[k-1],path[k]],l=hypot(b[0]-a[0],b[1]-a[1])||1,t=w/l,over=(vary(i,3)-.36)*6.4
   // Land is to the left or right of the run. Try one side, keep what fits.
   let x=a[0]+(b[0]-a[0])*t-(b[1]-a[1])/l*over,z=a[1]+(b[1]-a[1])*t+(b[0]-a[0])/l*over
   if((over>0)!==isLand(key,x,z)){x=a[0]+(b[0]-a[0])*t+(b[1]-a[1])/l*over;z=a[1]+(b[1]-a[1])*t-(b[0]-a[0])/l*over}
   if(hypot(x-shaft.x,z-shaft.z)<flat+3||site.quiet?.(x,z))continue
   const size=.24+.46*vary(i,5)**1.8,y=groundHeight(key,x,z);if(y>3.4)continue
   stone.position.set(x,y+size*.22,z);stone.rotation.set(vary(i,7)*6,vary(i,8)*6,0);stone.scale.set(size*1.25,size*.8,size);stone.updateMatrix();stones.push(stone.matrix.clone())
  }
 }
 if(stones.length){
  const rock=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),mat(0xffffff),stones.length),c=new T.Color()
  stones.forEach((m,i)=>{rock.setMatrixAt(i,m);rock.setColorAt(i,c.set([0xd9cfb8,0xc3b79c,0xa89d87,0xe3dac6,0x8f8676][floor(vary(i,2)*5)]))})
  rock.castShadow=rock.receiveShadow=true;rock.frustumCulled=false;rock.name='Rock wall';group.add(rock)
 }
 for(const ring of site.roofs||[]){
  // Real roofs from the photo, lifted to their height.
  const w=ring.every(([x,z])=>inner(x,z,0))?near:wide,low=min(...ring.map(([x,z])=>groundHeight(key,x,z)))-.2,tall=4.2
  const g=new T.ExtrudeGeometry(new T.Shape(ring.map(([x,z])=>new T.Vector2(x,-z))),{depth:tall,bevelEnabled:false}),p=g.attributes.position,uv=g.attributes.uv
  for(let i=0;i<p.count;i++)uv.setXY(i,...uvIn(w,p.getX(i),-p.getY(i)))
  const m=new T.Mesh(g,[w===near?skins[0]:skins[1],mat(0xe6e5dc)]);m.rotation.x=-PI/2;m.position.y=low;m.castShadow=m.receiveShadow=true;m.name='House';group.add(m)
 }
 setTide(0)
 return {inBlock,group,cover,site,clip,cutting,mat,height,facing,wedge,afloat,foam,setTide,openCut,closeCut,section,
  ripple:t=>{if(ripples)ripples.offset.set(t*.006,t*.004)},
  get tide(){return tide},
  photos:[[near.file,[skins[0],seaSkins[0]]],[wide.file,[skins[1],seaSkins[1]]]]}
}
export {nearestOn}
