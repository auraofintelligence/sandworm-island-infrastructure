// The concrete plant and the bus depot as they stand today, in 3D. The plan is in
// town-sites.js, so a moved part moves here too. The ground, the roofs and the
// heaps all wear the state's 2022 aerial photo. Metres: x east, z south from the
// site's middle, y above sea level.
import {sites,ground,middle} from './town-sites.js'
import {agitator,wheelLoader,bus,parkedThing,drivePath} from './vehicles.js'
import {plantBush} from './bush.js'
import {createWorker} from './mallon-crew.js'
import {kit,ease,clamp} from './box-kit.js'

const {PI,cos,sin,hypot,atan2,min,max,abs,round,ceil,floor}=Math
const steel=0x5d6a70,dark=0x1b262c,grey=0x9aa4a6,concrete=0xbfc0b8,white=0xf1f3ef,glass=0x2a3f49
const mix=(a,b,t)=>a+(b-a)*t,vary=(a,b)=>{const v=sin(a*12.9898+b*78.233)*43758.5453;return v-floor(v)}
// One day's work, sped up. How the work flows is our guess from places like it.
export const stories={
 plant:[
  ['Fill the hopper','A loader takes sand and gravel from the bays and tips it into the hopper.',0,.3],
  ['Mix a load','The belt lifts the stone. Cement drops from the silo, water goes in and the barrel turns.',.3,.62],
  ['Deliver','The truck leaves by Industry Court and Dickson Way. The barrel keeps turning so the mix stays wet.',.62,.8],
  ['Rinse out','Back in the yard, the truck rinses its barrel at the wash-out pit.',.8,1]],
 bus:[
  ['Overnight','Five buses sit in the middle of the yard, the way they stood in the 2022 photo.',0,.12],
  ['Morning','They pull out one by one and turn left for the ferry.',.12,.44],
  ['Middle of the day','With the buses out, most of the yard is open ground.',.44,.6],
  ['Evening','They come back, turn beside the workshop and reverse into place.',.6,1]]
}
export const lengths={plant:64,bus:58}

export function createTown(T,key,{detail=1,online=true,lots=false}={}){
 const site=sites[key],land=ground(key),[ox,oz]=site.centre,page=typeof document!=='undefined'
 const scene=new T.Group(),surface=new T.Group(),built=new T.Group(),woods=new T.Group(),outlines=new T.Group();scene.name='Today 3D · '+site.name
 surface.name='Ground';built.name='What stands there';woods.name='Trees';outlines.name='Lot lines';scene.add(surface,built,woods,outlines)
 const at=([x,z])=>[x-ox,z-oz],height=(x,z)=>land.height(x+ox,z+oz)
 const {west,north,east,south,cols,rows,step}=land,base=min(...Array.from({length:rows},(_,j)=>min(...Array.from({length:cols},(_,i)=>land.height(west+i*step,north+j*step)))))-7
 const uv=(x,z)=>[(x+ox-west)/(east-west),1-(z+oz-north)/(south-north)]
 // One material for everything that wears the photo.
 const photo=new T.MeshStandardMaterial({color:0xa9a78f,roughness:1}),mat=(color,more={})=>new T.MeshStandardMaterial({color,roughness:.85,...more})
 const mesh=(p,index,t,material,parent,name)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));if(t)g.setAttribute('uv',new T.Float32BufferAttribute(t,2));if(index)g.setIndex(index);g.computeVertexNormals();const m=new T.Mesh(g,material);m.name=name;m.receiveShadow=true;parent.add(m);return m}
 // --- Ground, one square for every survey point ---------------------------------------------
 {
  const p=[],t=[],index=[]
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const x=west+i*step-ox,z=north+j*step-oz;p.push(x,height(x,z),z);t.push(...uv(x,z));if(i&&j){const k=j*cols+i;index.push(k-cols-1,k-1,k-cols,k-cols,k-1,k)}}
  mesh(p,index,t,photo,surface,'Surveyed ground')
  // Earth sides, so the site reads as a solid block.
  const rim=[];for(let i=0;i<cols;i++)rim.push([i,0]);for(let j=1;j<rows;j++)rim.push([cols-1,j]);for(let i=cols-2;i>=0;i--)rim.push([i,rows-1]);for(let j=rows-2;j>=0;j--)rim.push([0,j])
  const q=[],c=[],top=new T.Color(0xb89a68),deep=new T.Color(0x5c4a35),wall=[]
  rim.forEach(([i,j],n)=>{const x=west+i*step-ox,z=north+j*step-oz;for(const [y,k] of [[height(x,z),top],[base,deep]]){q.push(x,y,z);c.push(k.r,k.g,k.b)}if(n)wall.push(n*2-2,n*2,n*2-1,n*2,n*2+1,n*2-1)})
  const m=mesh(q,wall,null,mat(0xffffff,{vertexColors:true,side:T.DoubleSide}),surface,'Earth');m.geometry.setAttribute('color',new T.Float32BufferAttribute(c,3))
 }
 const hard=kit(T,built,mat(0xffffff,{roughness:.75,metalness:.06})),pins=[],pin=(text,p,rise,more={})=>{const [x,z]=at(p);pins.push({text,at:[x,height(x,z)+rise,z],look:[x,height(x,z)+rise*.45,z],size:more.size||6,close:more.close||46,...more})}
 // --- Buildings. The roof is the real one, cut out of the photo ------------------------------
 const flash=mat(0xe9ece8,{side:T.DoubleSide})
 function shed(b){
  const [A,B,C,D]=b.roof.map(at),floorAt=min(...[A,B,C,D].map(q=>height(...q))),rest=max(...[A,B,C,D].map(q=>height(...q))),gutter=rest+b.eaves,peak=gutter+b.rise
  const half=(p,q)=>[(p[0]+q[0])/2,(p[1]+q[1])/2],out=(q,m)=>{const [x,z]=middle([A,B,C,D]),d=hypot(q[0]-x,q[1]-z);return [q[0]+(q[0]-x)/d*m,q[1]+(q[1]-z)/d*m]}
  // Walls sit a little inside the roof edge.
  const walls=[A,B,C,D].map(q=>out(q,-.32)),p=[],index=[],face=(...list)=>{const n=p.length/3;for(const [q,y] of list)p.push(q[0],y,q[1]);for(let i=2;i<list.length;i++)index.push(n,n+i-1,n+i)}
  const E=half(B,C),F=half(D,A),wE=half(walls[1],walls[2]),wF=half(walls[3],walls[0]),high=b.ridge?gutter:peak
  face([walls[0],floorAt-.4],[walls[1],floorAt-.4],[walls[1],high],[walls[0],high]);face([walls[2],floorAt-.4],[walls[3],floorAt-.4],[walls[3],gutter],[walls[2],gutter])
  if(b.ridge){face([walls[1],floorAt-.4],[walls[2],floorAt-.4],[walls[2],gutter],[wE,peak],[walls[1],gutter]);face([walls[3],floorAt-.4],[walls[0],floorAt-.4],[walls[0],gutter],[wF,peak],[walls[3],gutter])}
  else{face([walls[1],floorAt-.4],[walls[2],floorAt-.4],[walls[2],gutter],[walls[1],peak]);face([walls[3],floorAt-.4],[walls[0],floorAt-.4],[walls[0],peak],[walls[3],gutter])}
  const w=mesh(p,index,null,mat(b.wall,{side:T.DoubleSide,flatShading:true}),built,(b.name||'Building')+' walls');w.castShadow=true
  // Roof sheets, with a thin edge so they do not look like paper.
  const r=[],t=[],ri=[],sheet=(...list)=>{const n=r.length/3;for(const [q,y] of list){r.push(q[0],y,q[1]);t.push(...uv(...q))}ri.push(n,n+1,n+2,n,n+2,n+3)}
  if(b.ridge){sheet([A,gutter],[F,peak],[E,peak],[B,gutter]);sheet([F,peak],[D,gutter],[C,gutter],[E,peak])}else sheet([A,peak],[D,gutter],[C,gutter],[B,peak])
  const roof=mesh(r,ri,t,photo,built,(b.name||'Building')+' roof');roof.castShadow=true;roof.position.y=.1
  const edge=(a,ya,c,yc)=>hard.rod(0xdfe3df,[a[0],ya+.03,a[1]],[c[0],yc+.03,c[1]],.075)
  if(b.ridge){edge(A,gutter,B,gutter);edge(C,gutter,D,gutter);edge(A,gutter,F,peak);edge(F,peak,D,gutter);edge(B,gutter,E,peak);edge(E,peak,C,gutter);edge(F,peak+.09,E,peak+.09)}
  else{edge(A,peak,B,peak);edge(C,gutter,D,gutter);edge(B,peak,C,gutter);edge(D,gutter,A,peak)}
  // Doors and windows: which side, how far along, width, height.
  const corner=walls
  for(const [side,from,wide,tall] of b.doors||[]){
   const a=corner[side],c=corner[(side+1)%4],l=hypot(c[0]-a[0],c[1]-a[1]),dx=(c[0]-a[0])/l,dz=(c[1]-a[1])/l,s=from*l+wide/2,[mx,mz]=middle(walls),x=a[0]+dx*s,z=a[1]+dz*s,o=(x-mx)*dz-(z-mz)*dx>0?1:-1,turn=[0,-atan2(dz,dx),0],y=height(x,z)
   if(tall>1.2){hard.box(tall>3?0x20292d:0x51656c,x+dz*o*.02,y+tall/2,z-dx*o*.02,wide,tall,.12,turn);if(tall>3)hard.box(0xd4d8d3,x+dz*o*.06,y+tall+.12,z-dx*o*.06,wide+.3,.24,.16,turn)}
   else hard.box(glass,x+dz*o*.02,y+1.75,z-dx*o*.02,wide,tall,.1,turn)
  }
  for(const q of b.awnings||[]){const [a,c,d,e]=q.map(at),y=gutter-.35;const m=mesh([a,c,d,e].flatMap(([x,z],i)=>[x,y-(i>1?.35:0),z]),[0,2,1,0,3,2],[a,c,d,e].flatMap(v=>uv(...v)),photo,built,'Awning');m.castShadow=true;m.material.side=T.DoubleSide;for(const [x,z] of [d,e])hard.tube(steel,x,(height(x,z)+y-.35)/2,z,.04,y-.35-height(x,z))}
  return {floorAt,gutter,peak,mid:middle([A,B,C,D])}
 }
 const tops={};for(const b of site.sheds){const s=shed(b);if(b.key)tops[b.key]=s;if(b.name)pin(b.name,[s.mid[0]+ox,s.mid[1]+oz],s.peak-height(...s.mid)+.6,{key:b.key,close:52})}
 const wallRun=(a,b,tall,thick=.28,colour=concrete)=>{const [p,q]=[at(a),at(b)],l=hypot(q[0]-p[0],q[1]-p[1]),x=(p[0]+q[0])/2,z=(p[1]+q[1])/2,y=min(height(...p),height(...q));hard.box(colour,x,y+tall/2-.3,z,l+thick,tall+.6,thick,[0,-atan2(q[1]-p[1],q[0]-p[0]),0])}
 // A heap wears the photo above it. `shape` gives its height, 0 to 1, across the patch.
 function heap(place,shape,high,nu,nv,name){
  const p=[],t=[],index=[]
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const [x,z]=place(i/nu,j/nv),k=shape(i/nu,j/nv);p.push(x,height(x,z)+.03+high*k*(.93+.14*vary(i+j*7,nu)),z);t.push(...uv(x,z));if(i&&j){const e=j*(nu+1)+i;index.push(e-nu-2,e-1,e-nu-1,e-nu-1,e-1,e)}}
  const m=mesh(p,index,t,photo,built,name);m.castShadow=true;return m
 }
 const poles=[]
 for(const [px,pz,tall] of site.poles||[]){const [x,z]=at([px,pz]),y=height(x,z);hard.tube(0x8a7a66,x,y+tall/2,z,.15,tall);if(tall>10){for(const d of [.35,1.2])hard.box(0x75685a,x,y+tall-d,z,.12,.12,2.3,[0,.9,0]);poles.push([x,y+tall-.3,z])}else{hard.box(steel,x+.5,y+tall,z,1.1,.09,.12);hard.box(0xe9ecdf,x+1,y+tall-.1,z,.55,.12,.3)}}
 for(let i=1;i<poles.length;i++)for(const s of [-1,0,1]){const a=poles[i-1],b=poles[i],o=[s*.75,0,s*.6],m=new T.QuadraticBezierCurve3(new T.Vector3(a[0]+o[0],a[1],a[2]+o[2]),new T.Vector3((a[0]+b[0])/2,(a[1]+b[1])/2-2,(a[2]+b[2])/2),new T.Vector3(b[0]+o[0],b[1],b[2]+o[2])),w=new T.Mesh(new T.TubeGeometry(m,14,.025,4),mat(0x30383b));w.name='Wire';built.add(w)}
 // --- Lot lines ---------------------------------------------------------------------------------
 for(const lot of site.lots){
  const ring=[...lot.ring,lot.ring[0]].map(at),p=[],index=[],w=lot.own?.32:.2
  for(let i=1;i<ring.length;i++){const [a,b]=[ring[i-1],ring[i]],l=hypot(b[0]-a[0],b[1]-a[1]),n=ceil(l/1.5),nx=-(b[1]-a[1])/l*w,nz=(b[0]-a[0])/l*w;for(let k=0;k<=n;k++){const x=mix(a[0],b[0],k/n),z=mix(a[1],b[1],k/n),y=height(x,z)+.35,e=p.length/3;p.push(x+nx,y,z+nz,x-nx,y,z-nz);if(k&&(lot.own||k%3))index.push(e-2,e-1,e,e,e-1,e+1)}}
  const m=mesh(p,index,null,new T.MeshBasicMaterial({color:lot.own?0x8dffe1:0xfff2c5,side:T.DoubleSide}),outlines,lot.name);m.renderOrder=5
 }
 outlines.visible=lots
 // --- Vehicles ------------------------------------------------------------------------------------
 const stand=(v,x,z,a)=>{v.group.position.set(x,height(x,z)+.02,z);v.group.rotation.set(0,-a,0);const l=(v.long||5)*.32,[dx,dz]=[cos(a)*l,sin(a)*l],f=height(x+dx,z+dz),b=height(x-dx,z-dz);v.group.rotation.z=atan2(f-b,2*l);v.group.rotation.order='YZX';v.group.position.y=(f+b)/2+.02;return v}
 // Off the edge of the block, a vehicle is out of sight.
 const inside=({x,z})=>x+ox>west+4&&x+ox<east-4&&z+oz>north+4&&z+oz<south-4
 const put=(v,x,z,a)=>{const [u,w]=at([x,z]);built.add(v.group);return stand(v,u,w,a)}
 const road=(points,more)=>drivePath(T,points.map(at),more)
 // Follow a list of drives one after the other. Each is [path, from, to] in story time.
 function follow(v,legs,t){let leg=legs[0];for(const l of legs)if(t>=l[1])leg=l;const [path,from,to]=leg,p=path.at(path.long*ease(clamp((t-from)/(to-from))));stand(v,p.x,p.z,p.turn);return {leg,p,moving:t>from&&t<to}}
 const crew=(list,start=0)=>list.map(([x,z,colour,a],i)=>{const w=createWorker(T,colour,i+start),[u,v]=at([x,z]);w.root.position.set(u,height(u,v)+.02,v);w.root.rotation.y=a;w.pose({brief:i%2?.7:.25});w.root.traverse(o=>{if(o.isMesh)o.castShadow=true});built.add(w.root);return w})
 let move=()=>{},people=[]
 if(key==='plant'){
  const {tower,hopper,conveyor}=site
  for(const w of site.walls)wallRun(...w)
  for(const b of site.bays){const [fl,fr,br,bl]=b.ring.map(at);heap((u,v)=>[mix(mix(fl[0],fr[0],u),mix(bl[0],br[0],u),v),mix(mix(fl[1],fr[1],u),mix(bl[1],br[1],u),v)],(u,v)=>ease(v*1.25)*(.86+.14*sin(u*PI))*(.94+.06*sin(v*19+u*3)),b.high,detail<1?8:14,detail<1?12:22,b.name)}
  for(const [i,[x,z,r,h]] of site.heaps.entries()){const [cx,cz]=at([x,z]);heap((u,v)=>[cx+(u*2-1)*r,cz+(v*2-1)*r],(u,v)=>{const d=hypot(u*2-1,v*2-1);return d>1?-.02:(1-d)**.9*(1-.25*(1-d))},h,detail<1?12:20,detail<1?12:20,['Crushed stone','Sand heap','Dark aggregate','Blue metal','Washed-out spoil'][i])}
  for(const [i,[x,z,w,d,h]] of site.scrap.entries()){const [cx,cz]=at([x,z]);heap((u,v)=>[cx+(u-.5)*w,cz+(v-.5)*d],(u,v)=>{const r=hypot(u*2-1,v*2-1),n=vary(round(u*w/1.1)+i*31,round(v*d/1.1));return r>.96?-.03:ease((1-r)*3)*(n>.42?.25+.75*n:.02)},h,detail<1?10:18,detail<1?10:18,'Machine parts')}
  for(const [x,z,a] of site.blocks){const [u,v]=at([x,z]);hard.box(concrete,u,height(u,v)+.42,v,1.3,.9,.9,[0,a,0])}
  // Cement silo on legs, tall enough for a truck to stop under it.
  {
   const [x,z]=at(tower.at),y=height(x,z),r=tower.radius,k=hard;tops.tower={x,z,y}
   for(const a of [.6,2.17,3.74,5.31]){const u=x+cos(a)*r*1.02,v=z+sin(a)*r*1.02;k.box(steel,u,y+tower.cone/2,v,.22,tower.cone,.22);k.rod(steel,[u,y+.2,v],[x+cos(a+PI/2)*r,y+tower.legs-.6,z+sin(a+PI/2)*r],.05)}
   k.tube(white,x,y+(tower.cone+tower.top)/2,z,r,tower.top-tower.cone);k.tube(0xd5dad6,x,y+tower.top+.12,z,r*.8,.24);k.box(0xb9c2c2,x+.4,y+tower.top+.75,z,.9,1.1,.9)
   for(const h of [.33,.66])k.tube(0xdbe0dc,x,y+mix(tower.cone,tower.top,h),z,r+.02,.1)
   const cone=new T.Mesh(new T.CylinderGeometry(r,.32,tower.cone-tower.legs,28),mat(0xe4e8e4));cone.position.set(x,y+(tower.cone+tower.legs)/2,z);cone.castShadow=true;built.add(cone)
   k.tube(dark,x,y+tower.legs-.45,z,.28,.95);k.box(0xc79a2f,x-1.2,y+tower.legs-.2,z+.4,1.5,.9,1.3)
   // Ladder, rails and a landing part way up.
   for(let i=0;i<24;i++){const a=i/24*2*PI;k.box(steel,x+cos(a)*(r+.12),y+tower.top+.55,z+sin(a)*(r+.12),.05,1.1,.05)}
   for(const h of [.62,1.1])for(let i=0;i<24;i++){const a=i/24*2*PI,b=(i+1)/24*2*PI;k.rod(steel,[x+cos(a)*(r+.12),y+tower.top+h,z+sin(a)*(r+.12)],[x+cos(b)*(r+.12),y+tower.top+h,z+sin(b)*(r+.12)],.025)}
   const la=1;for(const s of [-.22,.22])k.rod(steel,[x+cos(la)*(r+.25)-sin(la)*s,y+2.4,z+sin(la)*(r+.25)+cos(la)*s],[x+cos(la)*(r+.25)-sin(la)*s,y+tower.top+1,z+sin(la)*(r+.25)+cos(la)*s],.03)
   for(let h=2.6;h<tower.top+1;h+=.38)k.box(steel,x+cos(la)*(r+.25),y+h,z+sin(la)*(r+.25),.04,.04,.46,[0,-la,0])
   k.box(0x7f8c90,x+cos(la)*(r+.75),y+tower.deck,z+sin(la)*(r+.75),1.3,.08,1.5,[0,-la,0]);for(const s of [-.7,.7])k.box(steel,x+cos(la)*(r+1.3)-sin(la)*s,y+tower.deck+.55,z+sin(la)*(r+1.3)+cos(la)*s,.05,1.1,.05)
   pin('Cement silo',tower.at,tower.top+1.6,{size:9,close:58,from:'side'})
  }
  // Hopper on legs, and the belt that carries the stone up to the tower.
  {
   const [x,z]=at(hopper.at),y=height(x,z),[l,w]=hopper.size,a=hopper.turn,place=(u,v)=>[x+cos(a)*u-sin(a)*v,z+sin(a)*u+cos(a)*v],p=[],index=[]
   for(const [k,s] of [[hopper.top,1],[hopper.low,.3]])for(const [u,v] of [[-l/2,-w/2],[l/2,-w/2],[l/2,w/2],[-l/2,w/2]]){const [px,pz]=place(u*s,v*s);p.push(px,y+k,pz)}
   for(let i=0;i<4;i++){const j=(i+1)%4;index.push(i,j,i+4,j,j+4,i+4)}
   const m=mesh(p,index,null,mat(0xc9ccc6,{side:T.DoubleSide,flatShading:true}),built,'Feed hopper');m.castShadow=true
   for(const [u,v] of [[-l/2,-w/2],[l/2,-w/2],[l/2,w/2],[-l/2,w/2]]){const [px,pz]=place(u*.94,v*.94);hard.box(steel,px,y+hopper.top/2,pz,.16,hopper.top,.16)}
   const fill=new T.Mesh(new T.SphereGeometry(1,16,8,0,2*PI,0,PI/2),mat(0xcdb27c));fill.scale.set(l*.4,.75,w*.4);fill.rotation.y=-a;fill.position.set(x,y+hopper.top-.55,z);built.add(fill)
   pin('Feed hopper',hopper.at,hopper.top+.9,{close:34,views:['tower','bays']})
   const lift=([px,pz,h])=>{const [u,v]=at([px,pz]);return new T.Vector3(u,height(u,v)+h,v)},from=lift(conveyor.from),to=lift(conveyor.to),run=to.clone().sub(from),long=run.length(),turn=-atan2(run.z,run.x),tilt=atan2(run.y,hypot(run.x,run.z)),mid=from.clone().add(to).multiplyScalar(.5),q=new T.Quaternion().setFromEuler(new T.Euler(0,turn,tilt,'YZX'))
   hard.box(0x2b3235,mid.x,mid.y+.18,mid.z,long,.07,.62,q);for(const s of [-.4,.4]){const e=new T.Vector3(0,0,s).applyQuaternion(q);hard.box(0xc79a2f,mid.x+e.x,mid.y+e.y,mid.z+e.z,long+.3,.34,.07,q)}
   for(const k of [.35,.8]){const e=from.clone().lerp(to,k),g=height(e.x,e.z);hard.box(steel,e.x,(e.y+g)/2,e.z,.12,e.y-g,.5,[0,turn,0])}
   const n=26,stones=new T.InstancedMesh(new T.DodecahedronGeometry(.13,0),mat(0xb9ab8b),n),o=new T.Object3D();stones.name='Stone on the belt';stones.frustumCulled=false;built.add(stones)
   const drop=new T.Mesh(new T.CylinderGeometry(.16,.2,1.5,10,1,true),new T.MeshBasicMaterial({color:0xd9dcd6,transparent:true,opacity:.6,depthWrite:false}));drop.position.set(tops.tower.x+.1,tops.tower.y+4.05,tops.tower.z);built.add(drop)
   // The truck reverses in from the concrete apron, loads, then leaves.
   const truck=agitator(T,{colour:0xf1f1ec}),loader=wheelLoader(T);built.add(truck.group,loader.group)
   const under=[tower.at[0]+3.05,tower.at[1]-2.35],court=site.roads.court.slice().reverse()
   const round1=road([[1225,-1926.5],[1230.5,-1929],[1235.6,-1935],[1241.5,-1942],[1249.5,-1943.4],[1256,-1948.6],[1257,-1957.5],[1252.4,-1966.6],[1245.5,-1974],[1240.2,-1979.8]]),back=road([[1240.2,-1979.8],[1234.6,-1975.4],[1230.2,-1971.8],under],{reverse:true})
   const away=road([under,[1233.4,-1974.5],[1238.9,-1981],...court]),home=road([[1186,-2091],...court.slice().reverse(),[1243.6,-1979],[1250.2,-1970],[1256.6,-1959.8],[1259.4,-1950.8],[1264.6,-1943.8],[1272.4,-1939.2]])
   const drives=[[round1,.3,.4],[back,.41,.46],[away,.63,.79],[home,.81,.93]]
   // Two trips with the bucket: out of the bay, round to the feed bay, tip, and back.
   const mouth=[1235.4,-1963.5],tip=[1222.9,-1958.4]
   const start=[1233.7,-1971.8],toBay=road([start,[1234.6,-1967.6],mouth]),fromBay=road([mouth,[1234.6,-1967.6],start],{reverse:true}),carry=road([start,[1232,-1965.8],[1230.4,-1958.4],[1228.6,-1953],[1225.6,-1953.6],tip]),clear=road([tip,[1225,-1954],[1228,-1951.4]],{reverse:true}),again=road([[1228,-1951.4],[1229.6,-1957.6],[1231.4,-1965],start])
   const trip=(from,long)=>[[toBay,from,from+long*.12],[fromBay,from+long*.24,from+long*.36],[carry,from+long*.36,from+long*.62],[clear,from+long*.74,from+long*.84],[again,from+long*.84,from+long]]
   const jobs=[...trip(0,.15),...trip(.15,.15),[toBay,.3,.32]],load=u=>{const s=(u%.15)/.15;return u>.3?{lift:0,full:false,tip:0}:s<.12?{lift:0}:s<.24?{lift:ease((s-.12)/.12)*.35,full:s>.18}:s<.62?{lift:.35+ease((s-.5)/.12)*.65,full:true}:s<.74?{lift:1,full:s<.68,tip:ease((s-.63)/.06)}:{lift:1-ease((s-.74)/.12),tip:1-ease((s-.74)/.08)}}
   move=(t,clock)=>{
    const f=t<.3?null:follow(truck,drives,t);if(!f)stand(truck,...at([1225,-1926.5]),-.4)
    truck.group.visible=!(t>.775&&t<.815)&&inside(truck.group.position);truck.set({spin:t<.46?0:clock*(t>.62?1.1:2.6)})
    follow(loader,jobs,t);loader.set(load(t))
    const run=t<.02?0:t<.6?1:0,filling=t>.47&&t<.61;drop.visible=filling;drop.scale.x=drop.scale.z=.9+.15*sin(clock*21)
    for(let i=0;i<n;i++){const u=((i/n+clock*.16)%1+1)%1,p=from.clone().lerp(to,u);o.position.set(p.x,p.y+.3,p.z);o.rotation.set(i,i*2,0);o.scale.setScalar(run&&(filling||t<.3)?.8+.6*vary(i,2):0);o.updateMatrix();stones.setMatrixAt(i,o.matrix)}stones.instanceMatrix.needsUpdate=true
   }
  }
  for(const [kind,x,z,a,colour] of site.parked)put(kind==='agitator'?agitator(T,{colour}):kind==='loader'?wheelLoader(T,{colour}):parkedThing(T,kind,colour),x,z,a)
  // A ring for a well, and the tank lying beside it.
  {const [x,z]=at([1202.4,-1964.6]),m=new T.Mesh(new T.TorusGeometry(1.25,.48,10,26),mat(0xe9ebe6));m.rotation.x=PI/2;m.scale.z=1.5;m.position.set(x,height(x,z)+.6,z);m.castShadow=true;built.add(m);const [u,v]=at([1207.6,-1961.6]);hard.rod(0xe6e9e5,[u-1.5,height(u,v)+.7,v+.7],[u+1.5,height(u,v)+.7,v-.7],.62)}
  people=crew([[1228.6,-1962.4,0xff8127,-2.2],[1232.4,-1939.4,0x2b7fb0,.6],[1254.6,-1938.6,0x9c4fb0,-2.4]])
  pin('Sand and gravel bays',[1241.5,-1954],2.6,{size:9,close:44});pin('Wash-out pit',site.pit.at,1.4,{size:6,close:40});pin('Concrete trucks',[1245.3,-1932.8],4.6,{size:6,close:34})
 }else{
  const fence=(path,tall=1.8)=>{const pts=path.map(at);for(let i=1;i<pts.length;i++){const [a,b]=[pts[i-1],pts[i]],l=hypot(b[0]-a[0],b[1]-a[1]),n=max(1,round(l/3)),turn=-atan2(b[1]-a[1],b[0]-a[0]);for(let k=0;k<=n;k++){const x=mix(a[0],b[0],k/n),z=mix(a[1],b[1],k/n),y=height(x,z);hard.tube(0x2f6e5e,x,y+tall/2,z,.04,tall)}for(let k=0;k<n;k++){const x=mix(a[0],b[0],(k+.5)/n),z=mix(a[1],b[1],(k+.5)/n),y=height(x,z);for(const h of [.12,tall/2,tall])hard.box(0x2f6e5e,x,y+h,z,l/n,.04,.04,[0,turn,0])}
   const p=[],index=[];for(let k=0;k<=n*2;k++){const x=mix(a[0],b[0],k/n/2),z=mix(a[1],b[1],k/n/2),y=height(x,z);p.push(x,y+.08,z,x,y+tall,z);if(k){const e=k*2;index.push(e-2,e-1,e,e,e-1,e+1)}}const m=mesh(p,index,null,new T.MeshStandardMaterial({color:0x3f8f7b,transparent:true,opacity:.34,side:T.DoubleSide,depthWrite:false}),built,'Mesh fence');m.renderOrder=4}}
  fence(site.fence);fence(site.fence2);fence(site.back,1.5)
  for(const [x,z,a,l] of site.old)put(bus(T,{long:l,old:true}),x,z,a)
  for(const [kind,x,z,a,colour] of site.parked)put(parkedThing(T,kind,colour),x,z,a)
  {const [x,z]=at(site.slab.tank);hard.box(0x8f4a2c,x,height(x,z)+.75,z,3,1.3,1.8,[0,.62,0]);hard.box(0x6e3a24,x,height(x,z)+1.44,z,3.1,.08,1.9,[0,.62,0])}
  {const [x,z]=at(site.gate);for(const s of [-1,1])hard.box(0x24574b,x+s*2.6,height(x,z)+1,z+s*3.3,.16,2,.16);pin('Gate',site.gate,2.6,{close:34,size:5})}
  // Each bus has its own spot. Left side of the road both ways.
  const lane=s=>site.road.map(([x,z],i,l)=>{const [a,b]=[l[max(0,i-1)],l[min(l.length-1,i+1)]],d=hypot(b[0]-a[0],b[1]-a[1]);return [x+s*(b[1]-a[1])/d*1.75,z-s*(b[0]-a[0])/d*1.75]})
  const toTown=lane(-1).filter(([,z])=>z>-1862).reverse(),fromTown=lane(1).filter(([,z])=>z>-1868)
  const fleet=site.buses.map(([x,z,a,l],i)=>{
   const v=bus(T,{long:l,trim:[0x1f7f86,0x1f7f86,0xc98a1d,0x1f7f86,0x3c62a8][i]}),nose=[x+cos(a)*9,z+sin(a)*9],turn=[x+6.5,-1837.6];built.add(v.group)
   const out=road([[x,z],nose,[808.6+i*.4,-1843.4],[808.6,-1851.2],site.gate,[798.2,-1861.2],[791.2,-1866.4],[784.4,-1864.6],...toTown]),
    come=road([...fromTown,[787.8,-1872],[794,-1867.4],[798.8,-1861.4],site.gate,[809.4,-1850.6],[812+i*1.2,-1841.4],turn]),park=road([turn,[x+1.8,-1836.8],[x-cos(a)*-7.5,z+sin(a)*8.4],[x,z]],{reverse:true})
   const go=.12+i*.052,ret=.6+(4-i)*.062
   return {v,legs:[[out,go,go+.115],[come,ret,ret+.095],[park,ret+.1,ret+.145]],hide:[go+.112,ret+.004]}
  })
  move=t=>{for(const {v,legs,hide} of fleet){follow(v,legs,t);v.group.visible=(t<hide[0]||t>hide[1])&&inside(v.group.position)}}
  people=crew([[826.4,-1838.6,0xff8127,2.4],[831.6,-1839.6,0x2b7fb0,-2],[808.6,-1852.4,0x9c4fb0,2.8]],2)
  const [bx,bz]=[814.4,-1817.6];pin('Five buses',[bx,bz],4.6,{size:9,close:48,when:()=>state.t<.12||state.t>.97});pin('Open yard',[812,-1819],1.2,{size:12,close:60,when:()=>state.t>.44&&state.t<.6});pin('Old bus bodies',[796,-1802.6],4,{size:7,close:40})
 }
 for(const [text,x,z] of site.labels)pin(text,[x,z],2,{size:7,close:62,tone:'#ffd9a0'})
 hard.finish()
 // --- Trees ----------------------------------------------------------------------------------------
 const [tx,tz]=key==='plant'?at([1234,-1958]):at([820,-1840])
 plantBush(T,woods,land.trees.map(at),{near:([x,z])=>hypot(x-tx,z-tz),height,detail,full:150,draw:page,size:key==='plant'?.98:.92})
 const state={t:0,step:0}
 function set({t,clock=0,view}){
  state.t=t;state.step=max(0,stories[key].findIndex(s=>t<s[3]||s[3]===1));move(t,clock)
  for(const [i,w] of people.entries())w.pose({brief:.35+.35*sin(clock*.9+i*2)})
 }
 const yard=height(...at(key==='plant'?[1238,-1950]:[812,-1835])),{bearing,slope}=site.sun,b=bearing*PI/180,k=147/hypot(1,slope)
 set({t:0})
 return {scene,set,state,pins,tops,height,yard,site,land,outlines,surface,setLots(on){outlines.visible=on},
  // While a day plays, the camera follows the work until someone takes over.
  tour:key==='plant'?[[0,'all'],[.04,'bays'],[.31,'tower'],[.64,'street'],[.8,'all']]:[[0,'buses'],[.13,'street'],[.46,'top'],[.61,'all']],
  photos:[[site.photo,photo]],sun:{target:[0,yard,0],size:88,from:[sin(b)*k,slope*k,-cos(b)*k]},leafy:/^(Gum|Bush|Trunks|Wire|Mesh)/,near:.6,far:1400,reach:420}
}
