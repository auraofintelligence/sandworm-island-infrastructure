// The real boat ramp, point, beach and jetty at Amity, in 3D. Shapes and places
// are in ramp-site.js. Nothing in here is a proposal. The reef terminal stands on
// top of it, so visitors can flip between today and the idea.
import {survey,publicRamp,lanePiles,oldWall,bollards,tyres,slabs,kerbStones,roped,poles,tables,net,jetty,groyne,rocks,oldRamp} from './ramp-site.js'
import {clearLane,inTheWay} from './reef-terminal.js'
import {kit} from './box-kit.js'

const {PI,cos,sin,hypot,atan2,min,max,abs,round,floor,atan}=Math
const mix=(a,b,t)=>a+(b-a)*t,vary=(a,b)=>{const v=sin(a*12.9898+b*78.233)*43758.5453;return v-floor(v)}
const timber=0x7a6a55,white=0xf1f3ec,silver=0xc3d0d1,concrete=0xb4b1a6
const along=(path,s)=>{let w=s,i=1;const long=k=>hypot(path[k][0]-path[k-1][0],path[k][1]-path[k-1][1]);while(i<path.length-1&&w>long(i))w-=long(i++);const [a,b]=[path[i-1],path[i]],l=long(i)||1,t=w/l;return [mix(a[0],b[0],t),mix(a[1],b[1],t),(b[0]-a[0])/l,(b[1]-a[1])/l]}
const total=path=>path.slice(1).reduce((n,p,i)=>n+hypot(p[0]-path[i][0],p[1]-path[i][1]),0)

// A sloping slab with sides, drawn along a line. `at` gives the spot s metres along
// and o metres to one side. `height` gives its level there. `tone` can darken it.
export function rampSurface(T,{at,height,from=0,to,width,deep=.7,up=0,uv,tone,material}){
 const p=[],t=[],c=[],ix=[],n=max(2,round((to-from)/.8)),cols=8,h=width/2,g=new T.BufferGeometry()
 const add=(x,y,z,k=1)=>{p.push(x,y,z);t.push(...(uv?uv(x,z):[0,0]));c.push(k,k,k)}
 for(let i=0;i<=n;i++)for(let j=0;j<=cols;j++){const s=from+(to-from)*i/n,[x,z]=at(s,mix(-h,h,j/cols)),y=height(s)+up;add(x,y,z,tone?.(y))}
 for(let i=1;i<=n;i++)for(let j=1;j<=cols;j++){const q=i*(cols+1)+j;ix.push(q-cols-2,q-cols-1,q-1,q-cols-1,q,q-1)}
 const wall=(a,b)=>{const m=p.length/3;for(const q of [a,b]){const [x,y,z]=p.slice(q*3,q*3+3),k=c[q*3];add(x,y,z,k);add(x,y-deep,z,k*.7)}ix.push(m,m+1,m+2,m+2,m+1,m+3)}
 for(let i=0;i<n;i++)for(const j of [0,cols])wall(i*(cols+1)+j,(i+1)*(cols+1)+j)
 for(let j=0;j<cols;j++)for(const i of [0,n])wall(i*(cols+1)+j,i*(cols+1)+j+1)
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(t,2));if(tone)g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(ix);g.computeVertexNormals()
 material.side=T.DoubleSide;const m=new T.Mesh(g,material);m.castShadow=m.receiveShadow=true;return m
}
export function rampToday(T,ground,{detail=1}={}){
 const group=new T.Group(),{near}=ground.site,on=ground.height,uv=(x,z)=>[(x-near.west)/near.width,1-(z-near.north)/near.height]
 group.name='The place today'
 const k=kit(T,group,ground.mat(0xffffff,{roughness:.8}))
 // Old bits that the upgrade would take away. They have a group of their own.
 const old=new T.Group(),ok=kit(T,old,ground.mat(0xffffff,{roughness:.85}));old.name='Goes in the upgrade';group.add(old)
 // Concrete that is really there wears the photo, so its stains and joints are real.
 const worn=ground.mat(0xb9b5aa,{roughness:.95,side:T.DoubleSide});ground.photos[0][1].push(worn)
 function patch(ring,top,deep=.3,parent=group){
  const p=[],t=[],ix=[],flat=T.ShapeUtils.triangulateShape(ring.map(q=>new T.Vector2(q[0],-q[1])),[]),n=ring.length
  for(const [x,z] of ring){p.push(x,top(x,z),z);t.push(...uv(x,z))}for(const f of flat)ix.push(...f)
  ring.forEach(([x,z],i)=>{const [a,b]=ring[(i+1)%n],m=p.length/3,y=top(x,z),q=top(a,b);p.push(x,y,z,a,q,b,x,y-deep,z,a,q-deep,b);for(let j=0;j<4;j++)t.push(...uv(x,z));ix.push(m,m+2,m+1,m+1,m+2,m+3)})
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(t,2));g.setIndex(ix);g.computeVertexNormals()
  const m=new T.Mesh(g,worn);m.name='Old slab';m.castShadow=m.receiveShadow=true;parent.add(m)
 }
 // --- The public ramp --------------------------------------------------------------
 {
  const {width,length,at,height,flat,turn,joints,planks,fall}=publicRamp,h=width/2,m=rampSurface(T,{at,height,to:length,width,up:.03,uv,material:worn});m.name='Public boat ramp';group.add(m)
  const tilt=s=>s>flat?-atan(fall):0,line=(s,o,w,d,color,up=.036)=>{const [x,z]=at(s,o);k.box(color,x,height(s)+up,z,w,.02,d,[0,-turn,tilt(s)])}
  for(const s of joints)line(s,0,.07,width-.3,0x6f6b62)
  for(let s=planks[0];s<planks[1];s+=.95)line(s,0,.03,width-.5,0x8b877d)
  for(let s=1.5;s<length-6;s+=3)if(abs(s-flat)>1.6)line(s,0,2.9,.05,0x7b776d)
  // A low kerb each side. The flat part and the slope are separate runs.
  for(const o of [-1,1])for(const [a,b] of [[.2,flat],[flat,length-1]]){const s=(a+b)/2,[x,z]=at(s,o*(h-.16));k.box(0xcfcabd,x,height(s)+.1,z,(b-a)/cos(tilt(s)),.17,.3,[0,-turn,tilt(s)])}
 }
 // --- The point -----------------------------------------------------------------------
 for(let i=1;i<oldWall.length;i++){
  const [a,b]=[oldWall[i-1],oldWall[i]],l=hypot(b[0]-a[0],b[1]-a[1]),x=(a[0]+b[0])/2,z=(a[1]+b[1])/2,top=max(survey(a[0],a[1]-1.3),survey(b[0],b[1]-1.3))+.1
  k.box(0x96938a,x,top-.75,z,l+.12,1.5,.34,[0,-atan2(b[1]-a[1],b[0]-a[0]),0])
 }
 slabs.forEach((ring,i)=>patch(ring,(x,z)=>on(x,z)+.09,.34,i===3?old:group))
 for(const [x,z] of kerbStones)ok.box(concrete,x,on(x,z)-.12,z,.85,.34,.86,[0,.03,0])
 // A bollard is taken away only where the new concrete needs the room.
 for(const [x,z] of bollards){const y=on(x,z),c=abs(oldRamp.locate(x,z)[1])<2.8?ok:k;c.tube(0x2c2a28,x,y+.24,z,.4,.92);c.tube(0x3a3734,x,y+.71,z,.36,.03);c.tube(0x98928a,x,y+.725,z,.21,.03)}
 for(let i=1;i<roped.length;i++){const [[a,b],[c,d]]=[roped[i-1],roped[i]],ya=on(a,b)+.62,yc=on(c,d)+.62;let last=[a,ya,b];for(let j=1;j<=8;j++){const t=j/8,x=mix(a,c,t),z=mix(b,d,t),q=[x,max(on(x,z)+.05,mix(ya,yc,t)-1.6*t*(1-t)),z];k.rod(0x6b4a33,last,q,.028);last=q}}
 {
  const m=new T.InstancedMesh(new T.TorusGeometry(.33,.125,8,20).rotateX(PI/2),ground.mat(0x23262a,{roughness:.95}),tyres.length),o=new T.Object3D()
  tyres.forEach(([x,z],i)=>{o.position.set(x,on(x,z)+.13+(i===2?.02:0),z);o.updateMatrix();m.setMatrixAt(i,o.matrix)});m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.name='Tyres';group.add(m)
 }
 // --- Rocks: each big one is where the photo shows it. Small ones fill the gaps -------
 const lump=new T.IcosahedronGeometry(1,1),lp=lump.attributes.position
 for(let i=0;i<lp.count;i++){const x=lp.getX(i),y=lp.getY(i),z=lp.getZ(i),n=1+.2*sin(x*3.1+y*4.3)*cos(z*3.7-y*1.9)+.09*sin(x*7.7+z*6.1);lp.setXYZ(i,x*n,y*n,z*n)}
 lump.computeVertexNormals()
 const field=(list,name)=>{
  const m=new T.InstancedMesh(lump,ground.mat(0xffffff,{roughness:.96}),list.length),o=new T.Object3D(),c=new T.Color();m.name=name;m.castShadow=m.receiveShadow=true;m.frustumCulled=false
  list.forEach(([, , ,color],i)=>m.setColorAt(i,c.set(color)));group.add(m)
  const put=(i,x,z,size,lift=0)=>{o.position.set(x,on(x,z)+size*.16+lift,z);o.rotation.set(vary(i,7)*6,vary(i,8)*6,vary(i,9)*6);o.scale.set(size*.62,size*(.4+.14*vary(i,3)),size*(.48+.14*vary(i,4)));o.updateMatrix();m.setMatrixAt(i,o.matrix)}
  list.forEach(([x,z,size,,lift],i)=>put(i,x,z,size,lift));return {m,put}
 }
 // The photo's brightest tones are glare, so take them down like the ground.
 const dull=hex=>{const c=[hex>>16&255,hex>>8&255,hex&255].map((v,i)=>round(min(v,mix(v,150,max(0,(v-150)/190)))*[1,.97,.91][i]));return c[0]<<16|c[1]<<8|c[2]}
 const real=rocks.map(([x,z,size,c])=>[x,z,size,dull(c)]),big=field(real,'Rocks at the point'),small=[]
 real.forEach(([x,z,size,c],i)=>{const n=round((detail<1?1.4:3.2)*size+.6);for(let j=0;j<n;j++){const a=vary(i,j+20)*2*PI,d=size*(.45+.6*vary(i,j+40)),q=[x+cos(a)*d,z+sin(a)*d];if(abs(oldRamp.locate(...q)[1])<clearLane&&oldRamp.locate(...q)[0]>13)continue;small.push([...q,.2+.34*vary(i,j+60),dull(mix(.6,1,vary(i,j))>.8?c:0x8d8371),-.02])}})
 field(small,'Small rocks')
 // The far side of the public ramp and the groyne are rock banks too.
 const bank=[],tones=[0xb7ab94,0xa89b84,0x94886f,0xc3b8a3,0x7f7564]
 for(let i=0;i<(detail<1?90:190);i++){const s=1+36*vary(i,1),o=-(publicRamp.width/2+.15+1.9*vary(i,2)**1.3),[x,z]=publicRamp.at(s,o),size=.42+.62*vary(i,5),top=publicRamp.height(s)-(-o-publicRamp.width/2)*.72;bank.push([x,z,size,tones[floor(vary(i,6)*5)],max(0,top-survey(x,z)-size*.3)])}
 for(let i=0;i<(detail<1?24:46);i++){const s=20+15*vary(i,11),[x,z]=publicRamp.at(s,publicRamp.width/2+.1+1.2*vary(i,12));bank.push([x,z,.35+.4*vary(i,15),tones[floor(vary(i,16)*5)],.05])}
 {const l=total(groyne);for(let i=0;i<(detail<1?90:210);i++){const [x,z,dx,dz]=along(groyne,l*vary(i,21)),o=(vary(i,22)-.5)*4.6;bank.push([x-dz*o,z+dx*o,.6+.75*vary(i,25),tones[floor(vary(i,26)*5)],.05])}}
 field(bank,'Rock banks')
 // Rocks that stand in the barge's way, and where they would go: up on the pile
 // beside them. `clear` true shows them moved.
 function clear(yes){old.visible=!yes;for(const q of inTheWay){const [x,z,size]=real[q.i],side=q.o<0?-1:1,to=yes?oldRamp.at(q.r-1.5,side*(clearLane+1.2+size*.6+vary(q.i,2))):[x,z];big.put(q.i,...to,size,yes?.3:0)}big.m.instanceMatrix.needsUpdate=true}
 // --- Posts, the net and the jetty ----------------------------------------------------
 for(const [i,row] of lanePiles.entries())for(const [x,z] of row){const y=survey(x,z),c=i&&publicRamp.locate(x,z)[0]>31?ok:k;c.tube(timber,x,(y+1.9)/2-.2,z,.17,1.9-y+.4);c.tube(white,x,2,z,.19,.18)}
 net.forEach(([x,z],i)=>{const y=min(1.2,survey(x,z));k.tube(0x6b5b48,x,(y+1.7)/2,z,.13,1.7-y+.3);if(i){const [a,b]=net[i-1];k.rod(0x9aa7a4,[a,1.15,b],[x,1.15,z],.03);k.rod(0x9aa7a4,[a,.3,b],[x,.3,z],.025)}})
 {
  const p=[],t=[],ix=[];net.forEach(([x,z],i)=>{const s=total(net.slice(0,i+1)),low=min(.9,survey(x,z));p.push(x,1.15,z,x,low,z);t.push(s*2,1.15*2,s*2,low*2);if(i)ix.push(i*2-2,i*2-1,i*2,i*2,i*2-1,i*2+1)})
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(t,2));g.setIndex(ix);g.computeVertexNormals()
  const weave=new T.MeshBasicMaterial({color:0x26383a,transparent:true,opacity:.3,side:T.DoubleSide,depthWrite:false,...ground.cutting})
  if(typeof document!=='undefined'){const c=document.createElement('canvas');c.width=c.height=64;const q=c.getContext('2d');q.strokeStyle='#fff';q.lineWidth=5;q.strokeRect(0,0,64,64);q.lineWidth=3;q.beginPath();q.moveTo(32,0);q.lineTo(32,64);q.moveTo(0,32);q.lineTo(64,32);q.stroke();const map=new T.CanvasTexture(c);map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;weave.alphaMap=map;weave.opacity=.75}
  const m=new T.Mesh(g,weave);m.name='Swimming net';m.renderOrder=3.2;group.add(m)
 }
 const {from:[jx,jz],to:[kx,kz],end:[ex,ez,ew,ed],deck}=jetty,ja=-atan2(kz-jz,kx-jx);k.box(0xb7b6ac,(jx+kx)/2,deck,(jz+kz)/2,hypot(kx-jx,kz-jz),.22,2.1,[0,ja,0]);k.box(0xa5968a,ex,deck,ez,ew,.24,ed)
 const legs=[];for(let i=0;i<=11;i++)for(const s of [-1,1]){const x=jx+(kx-jx)*i/11+s*.25,z=jz+(kz-jz)*i/11+s*.95,y=survey(x,z);legs.push([x,z]);k.tube(timber,x,(y+2.3)/2,z,.14,2.3-y+.5)}
 for(const s of [-1,1])for(const h of [.55,1.05])k.rod(silver,[jx,deck+h,jz+s],[kx,deck+h,kz+s],.03);for(let i=0;i<=22;i++)for(const s of [-1,1])k.rod(silver,[jx+(kx-jx)*i/22,deck,jz+(kz-jz)*i/22+s],[jx+(kx-jx)*i/22,deck+1.05,jz+(kz-jz)*i/22+s],.025)
 // A little foam at every post, so it reads as standing in water.
 {
  const wet=[...lanePiles.flat(),...net,...legs].filter(([x,z])=>survey(x,z)<-.15),ringed=ground.foam(Array.from({length:10},(_,i)=>[cos(i*PI/5)*.19,sin(i*PI/5)*.19]),.34,.5),m=new T.InstancedMesh(ringed.geometry,ringed.material,wet.length),o=new T.Object3D()
  wet.forEach(([x,z],i)=>{o.position.set(x,.03,z);o.updateMatrix();m.setMatrixAt(i,o.matrix)});m.renderOrder=4;m.frustumCulled=false;m.name='Foam';ground.afloat.add(m)
 }
 // --- Poles, wires and tables ------------------------------------------------------------
 for(const {x,z,tall,light} of poles){const y=survey(x,z);k.tube(0x7d6d5a,x,y+tall/2,z,.15,tall);if(light){k.rod(silver,[x,y+tall-.4,z],[x-1.5,y+tall+.2,z+1.1],.05);k.box(white,x-1.6,y+tall+.2,z+1.18,.55,.1,.24,[0,.6,0])}else k.box(0x6b5c4a,x,y+tall-.6,z,2.2,.14,.14,[0,.4,0])}
 for(let i=1;i<poles.length;i++){const [a,b]=[poles[i-1],poles[i]],top=q=>survey(q.x,q.z)+q.tall-.35;let last=[a.x,top(a),a.z];for(let j=1;j<=8;j++){const t=j/8,p=[mix(a.x,b.x,t),mix(top(a),top(b),t)-1.1*4*t*(1-t),mix(a.z,b.z,t)];k.rod(0x2a3136,last,p,.022);last=p}}
 for(const [x,z,turn] of tables){const y=survey(x,z);k.box(0xb9b4a8,x,y+.03,z,2.9,.1,2.5,[0,turn,0]);const spin=(dx,dz)=>[x+dx*cos(turn)+dz*sin(turn),z-dx*sin(turn)+dz*cos(turn)];k.box(0x9c8468,x,y+.8,z,1.9,.07,.78,[0,turn,0]);for(const s of [-1,1]){const [a,b]=spin(0,s*.72);k.box(0x8d765c,a,y+.48,b,1.9,.06,.3,[0,turn,0]);const [c,d]=spin(s*.7,0);k.box(0x6b6257,c,y+.42,d,.1,.74,1.5,[0,turn,0])}}
 k.finish();ok.finish()
 // --- Things that move: a ute with a tinny on the ramp, and one afloat -------------------
 const tinny=(kk,x,y,z,c)=>{kk.box(c,x,y,z,3.7,.5,1.36);kk.box(c,x+1.95,y+.06,z,.5,.4,.9);kk.box(0xe8eee9,x,y+.22,z,3.3,.1,1.1);kk.box(0x5f6f73,x-.4,y+.32,z,.3,.12,1.1);kk.box(0x20272b,x-2,y+.35,z,.3,.75,.36)}
 const ute=new T.Group(),u=kit(T,ute,ground.mat(0xffffff,{roughness:.45,metalness:.2}));ute.name='Ute and trailer'
 u.box(white,0,.78,0,4.9,.62,1.8);u.box(white,.35,1.36,0,2,.66,1.62);u.box(0x1b2b34,.35,1.4,0,2.06,.44,1.5);u.box(0x26343d,-1.65,1.14,0,1.5,.12,1.6);for(const x of [-1.5,1.5])for(const s of [-1,1])u.tube(0x15191c,x,.4,s*.84,.4,.26,[PI/2,0,0])
 u.box(0x9aa7a4,-4.9,.55,0,4.4,.08,.16);for(const s of [-1,1]){u.box(0x9aa7a4,-5.2,.6,s*.62,3.4,.08,.08);u.tube(0x15191c,-5.6,.36,s*.86,.34,.2,[PI/2,0,0])}
 tinny(u,-5.4,.98,0,0x9fb7bd);u.finish()
 // Nose up the ramp, trailer towards the water.
 {const s=24.4,[x,z]=publicRamp.at(s,.4);ute.position.set(x,publicRamp.height(s)+.05,z);ute.rotation.set(0,-publicRamp.turn+PI,atan(publicRamp.fall))}
 group.add(ute)
 const boat=new T.Group(),bk=kit(T,boat,ground.mat(0xffffff,{roughness:.5}));tinny(bk,0,.2,0,0x3b7fa0);bk.finish();boat.name='Tinny';boat.add(ground.foam([[-1.9,-.7],[1.9,-.7],[2.3,0],[1.9,.7],[-1.9,.7]],.35,.45));boat.position.set(-24,0,37);boat.rotation.y=2.9;group.add(boat)
 group.traverse(m=>{if(m.isMesh&&!m.material.transparent)m.castShadow=m.receiveShadow=true})
 return {group,ute,boat,clear}
}
