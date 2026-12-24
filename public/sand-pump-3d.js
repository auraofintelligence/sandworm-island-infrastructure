// A sand pump under an Amity shaft, in 3D. The plan, sums and timing live in
// sand-pump.js. One builder serves Toompany, Amity Point and every pump along the
// shore line. Metres from the lid, y above mean sea level. The photo is the real site.
import {coastGround} from './coast-ground.js'
import {coastTrees} from './coast-trees.js'
import {siteOf,groundHeight,nearestOn} from './coast-sites.js'
import {shoreColour} from './shore-route.js'
import {plantBush} from './bush.js'
import {createShaft,tunnelRun,roadDown,r as tube,kit,ease,clamp} from './shaft-kit.js'
import {createPumpRoom,sandCarrier,risePath,pipeRadius} from './pump-room.js'
import {createWorker} from './mallon-crew.js'
import {pumpPlan,pumpPose,steps,seconds,trips} from './sand-pump.js'

const {PI,cos,sin,max,min,hypot,atan2,abs,floor,round,sqrt}=Math
const steel=0x36505d,dark=0x17262f,yellow=0xffb122,teal=0x12858a,silver=0xc3d0d1,concrete=0xb8bcb1,orange=0xf0702c,sandy=0xe9cf98,blue=0x3aa7d6
const mix=(a,b,t)=>a+(b-a)*t
const vary=(a,b)=>{const v=sin(a*12.9898+b*78.233)*43758.5453;return v-floor(v)}
// A run of points to follow by distance.
function track(points){
 const gaps=points.slice(1).map((p,i)=>hypot(...p.map((v,d)=>v-points[i][d]))),total=gaps.reduce((a,b)=>a+b,0)
 return {total,at(s){let w=max(0,min(total,s)),i=0;while(i<gaps.length-1&&w>gaps[i])w-=gaps[i++];const t=gaps[i]?w/gaps[i]:0;return points[i].map((v,d)=>mix(v,points[i+1][d],t))}}
}

// Metres from the camera where the guide lines are gone, and where they are full.
const guide=[42,85]
export function createPump(T,key,{yard='claytons',detail=1}={}){
 const plan=pumpPlan(key,yard),{shaft,tunnel,ground:pad,road,pit,throat,floor:low,outlet,well}=plan,page=typeof document!=='undefined'
 const scene=new T.Group();scene.name='Sand pump 3D · '+plan.site.name
 const landward=tunnel.angle+PI,seaward=outlet.angle,{turns,through,site}=plan,surf=key==='point'
 // On the shore line the tunnel runs on past the pump, so there are two ways in.
 const ways=through?[landward,landward+PI]:[landward],pipeDeep=turns?3.4:through?2.6:2
 // Where the pipe turns away from the tunnel, the cut is one straight slice along
 // the pipe. The tunnel then comes in through the far wall of the shaft. On the shore
 // line a corner comes out instead: one face shows the pipe, the other the tunnel.
 const ground=coastGround(T,key,{shaft,level:pad,round:shaft.outer,detail,look:through?site.look:turns?-PI/2:-.3,landward:turns?seaward+PI:landward,seaward});scene.add(ground.group)
 const trees=new T.Group();trees.name='Trees';scene.add(trees)
 plantBush(T,trees,(site.trees||coastTrees(key)).filter(([x,z])=>hypot(x,z)>5.4),{near:([x,z])=>hypot(x-outlet.x*.3,z-outlet.z*.3),height:ground.height,clip:ground.clip,detail,full:80,draw:page,size:surf?.62:.74})
 trees.traverse(o=>{if(o.isMesh)Object.assign(o.material,ground.cutting)})
 // Axes of the cut: `along` runs from the shaft to the beach.
 const c=cos(seaward),q=sin(seaward),along=(s,y,over=0)=>[c*s-q*over,y,q*s+c*over],away=cos(seaward+PI/2-ground.facing)<0?1:-1
 // --- Shaft and pump room ---------------------------------------------------------
 const tint=through?+shoreColour.replace('#','0x'):surf?0x9088ff:0xdec294,mouths=ways.map(angle=>({angle,y:plan.level,r:1.03*tube,colour:tint}))
 const lining=createShaft(T,{...shaft,ground:pad,rim:.4,bottom:low,mouths,hinge:landward,cutting:ground.cutting});scene.add(lining.group)
 const run=new T.Group();run.visible=false;run.position.y=plan.level;scene.add(run);for(const angle of ways){const part=tunnelRun(T,{from:shaft.outer-.1,length:50,cutting:ground.cutting});part.rotation.y=-angle;run.add(part)}
 const metal=new T.MeshStandardMaterial({roughness:.5,metalness:.3}),bracket=new T.Group();scene.add(bracket)
 const works=createPumpRoom(T,{inner:shaft.inner,road,pit,floor:low,away,track:tunnel.angle-seaward,cutting:ground.cutting}),room=works.group;room.rotation.y=-seaward;scene.add(room)
 // Pipes. Orange carries sand and water out. Blue brings seawater in.
 const under=min(pad,groundHeight(key,...along(outlet.length*.5,0).filter((_,i)=>i!==1)))-pipeDeep,wall=shaft.inner-.32
 const sandPath=[...risePath({inner:shaft.inner,floor:low,away}).map(([x,y,z])=>along(x,y,z)),along(wall,low+4.5),along(wall,pad-3.2),along(wall+.6,under-.35),along(wall+2.4,under),along(outlet.length*.5,under-.15),along(outlet.length-5,outlet.y-1.7),along(outlet.length-1.6,outlet.y-.35),along(outlet.length,outlet.y)]
 const wellS=hypot(well[0],well[2]),waterPath=[along(wellS,well[1]),along(wellS-3,well[1]-.25),along(mix(wellS,wall,.5),mix(well[1],pit.top,.55)),along(shaft.outer+2,pit.top+.35),along(shaft.inner-.5,pit.top+.25),along(1.1,pit.top-.05)]
 const curve=p=>new T.CatmullRomCurve3(p.map(v=>new T.Vector3(...v)),false,'centripetal')
 const pipes=[[sandPath,pipeRadius,orange,.5],[waterPath,pipeRadius,blue,.5]].map(([p,r,color,opacity])=>{
  const line=curve(p),length=line.getLength(),m=new T.Mesh(new T.TubeGeometry(line,round(length*1.6)+30,r,12),new T.MeshStandardMaterial({color,roughness:.35,metalness:.1,transparent:true,opacity,depthWrite:false}));m.renderOrder=4;m.name=color===orange?'Sand pipe':'Seawater pipe';scene.add(m)
  const n=min(260,round(length*2.4)),beads=new T.InstancedMesh(new T.SphereGeometry(r*.62,7,5),new T.MeshStandardMaterial({color:color===orange?0xf3d08a:0x9fe2ff,roughness:.6,emissive:color===orange?0x6b4a12:0x0b4a66,emissiveIntensity:.5}),n);beads.frustumCulled=false;beads.name=color===orange?'Sand on the move':'Seawater on the move';scene.add(beads)
  const places=line.getSpacedPoints(400);return {m,beads,n,length,at:u=>{const k=clamp(u)*400,i=min(399,floor(k));return places[i].clone().lerp(places[i+1],k-i)}}
 })
 const o=new T.Object3D()
 function flow(p,clock,speed,front){
  // `front` is how far the first drop has got. Beads keep an even spacing.
  let n=0;for(let i=0;i<p.n;i++){const u=((i/p.n+clock*speed/p.length)%1+1)%1;if(u>front)continue;o.position.copy(p.at(u)).add(new T.Vector3((vary(i,1)-.5)*.09,(vary(i,2)-.5)*.09,(vary(i,3)-.5)*.09));o.scale.setScalar(.75+.5*vary(i,4));o.rotation.set(0,0,0);o.updateMatrix();p.beads.setMatrixAt(n++,o.matrix)}
  p.beads.count=n;p.beads.visible=n>0;p.beads.instanceMatrix.needsUpdate=true
 }
 // Slotted pipes under the wet sand. Seawater soaks in, sea life stays out.
 const slots=new T.Group(),sk=kit(T,slots,metal);slots.name='Buried intake';scene.add(slots)
 for(const s of [-1.6,0,1.6]){const a=along(wellS+s,well[1],-6),b=along(wellS+s,well[1],6);sk.rod(blue,a,b,.13);for(let i=0;i<=16;i++){const p=a.map((v,d)=>mix(v,b[d],i/16));sk.tube(0x0d4a63,...p,.145,.12,[PI/2,0,PI/2-seaward])}}
 sk.rod(blue,along(wellS-1.6,well[1]),along(wellS+1.6,well[1]),.13);sk.finish()
 const fixed=kit(T,bracket,new T.MeshStandardMaterial({roughness:.6,metalness:.25,...ground.cutting}));for(let y=low+4;y<pad-1;y+=2.2)fixed.box(dark,...along(wall+.05,y),.5,.08,.5,[0,-seaward,0])
 fixed.finish()
 // From high up, the buried pipe and the tunnel show through the ground. They are
 // map lines, far wider than the real thing, so they fade out on the way down.
 let reach=0;const ghost=new T.Group();ghost.name='Seen through the ground';scene.add(ghost)
 {
  const thread=(points,r,color)=>{const line=curve(points);for(const [wide,tone,order,opacity] of [[r*1.7,0x06222b,6,.7],[r,color,7,1]]){const m=new T.Mesh(new T.TubeGeometry(line,round(line.getLength()/2)+20,wide,6),new T.MeshBasicMaterial({color:tone,transparent:true,opacity,depthTest:false,depthWrite:false}));m.renderOrder=order;m.frustumCulled=false;const marks=line.getSpacedPoints(8);m.onBeforeRender=(_,__,camera)=>{m.material.opacity=opacity*ease((min(...marks.map(p=>p.distanceTo(camera.position)))-guide[0])/(guide[1]-guide[0]))};ghost.add(m)}},thick=turns||through?1.05:.5
  while(reach<420&&ground.inBlock(cos(landward)*(reach+4),sin(landward)*(reach+4)))reach+=4
  // Drawn at ground level, like the map, so the two lines meet at the lid.
  thread(through?site.route.map(([x,z])=>[x,pad,z]):[0,.5,1].map(k=>[cos(landward)*k*reach,pad,sin(landward)*k*reach]),thick*1.5,tint)
  thread([[0,pad,0],along(outlet.length*.5,outlet.y-1),[outlet.x,outlet.y,outlet.z]],thick,orange)
 }
 // --- Carrier and skip --------------------------------------------------------------
 const cart=sandCarrier(T,plan.skip,7),carrier=cart.group;carrier.rotation.y=-(through?through.to:tunnel.angle);scene.add(carrier)
 // --- The outlet ----------------------------------------------------------------------
 const end=new T.Group(),ek=kit(T,end,metal);end.name='Beach outlet';end.position.set(outlet.x,0,outlet.z);end.rotation.y=-seaward;scene.add(end)
 for(const [x,z] of [[-1.5,.5],[-1.5,-.5],[-.8,.52],[-.8,-.52],[-.1,.5],[-.1,-.5]])ek.box(0xcdbb8f,x,outlet.y-.42,z,.72,.34,.42,[0,vary(x,z)*.3,0]);for(const z of [-.5,.5])ek.box(0xd8c79c,-.9,outlet.y-.14,z,.8,.3,.4,[0,.1,0])
 // The real pipe: its last few metres climb out of the sand.
 const tail=new T.Mesh(new T.TubeGeometry(curve(sandPath.slice(-4)),40,pipeRadius,14),new T.MeshStandardMaterial({color:orange,roughness:.4,metalness:.1,...ground.cutting}));tail.name='Pipe at the beach';tail.castShadow=tail.receiveShadow=true;scene.add(tail)
 ek.tube(orange,.12,outlet.y,0,.2,.5,[0,0,PI/2]);ek.tube(dark,.36,outlet.y,0,.235,.08,[0,0,PI/2]);ek.finish()
 const arc=new T.CatmullRomCurve3(Array.from({length:9},(_,i)=>{const u=i/8;return new T.Vector3(...along(outlet.length+.4+3.1*u,outlet.y+.25*u-1.35*u*u))})),spout=new T.Mesh(new T.TubeGeometry(arc,20,.17,10),new T.MeshStandardMaterial({color:0xbfae84,roughness:.25,transparent:true,opacity:.72}));spout.name='Slurry stream';scene.add(spout)
 const jet=new T.InstancedMesh(new T.SphereGeometry(.085,6,5),new T.MeshStandardMaterial({color:0xd9bd86,roughness:.7}),130);jet.frustumCulled=false;jet.name='Sand and water';scene.add(jet)
 // New sand: a fan at the outlet, then a low bar that grows along the drift.
 // Edges fade out, so it reads as sand on a beach and not as a painted strip.
 const fresh=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:1,side:T.DoubleSide,transparent:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,...ground.cutting}),{drift}=site,course=track(drift)
 const wide=surf||through?17:12,tall=surf||through?1:.85,grain=new T.Color(0xcfc1a4),damp=new T.Color(0xa3947a),tone=new T.Color()
 function spread(count,place,index){
  const g=new T.BufferGeometry(),p=new Float32Array(count*3),c=new Float32Array(count*4);g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('color',new T.BufferAttribute(c,4));g.setIndex(index)
  const m=new T.Mesh(g,fresh),spots=Array.from({length:count},(_,i)=>place(i));m.receiveShadow=true;m.frustumCulled=false;m.renderOrder=1;scene.add(m)
  // `shape` gives each spot a share of the full height, 0 to 1.
  return {m,set(shape){spots.forEach((q,i)=>{const k=shape(q),y=q.y+k*tall;p[i*3]=q.x;p[i*3+1]=y+.03;p[i*3+2]=q.z;tone.copy(grain).lerp(damp,clamp(.75-y*.9)).multiplyScalar(.95+.09*vary(round(q.x*1.3),round(q.z*1.3)));c.set([tone.r,tone.g,tone.b,clamp(k*3.2)],i*4)});g.attributes.position.needsUpdate=g.attributes.color.needsUpdate=true;g.computeVertexNormals()}}
 }
 const rows=detail<1?64:120,cols=11,bi=[],fi=[];for(let i=1;i<rows;i++)for(let j=1;j<cols;j++){const k=i*cols+j;bi.push(k-cols-1,k-1,k-cols,k-cols,k-1,k)}
 const beach=spread(rows*cols,n=>{
  const i=floor(n/cols),j=n%cols,s=course.total*i/(rows-1),a=course.at(max(0,s-4)),b=course.at(min(course.total,s+4)),p=course.at(s),l=hypot(b[0]-a[0],b[1]-a[1])||1,w=(j/(cols-1)-.5)*wide*(.86+.2*sin(s*.19)+.1*sin(s*.43))
  const x=p[0]-(b[1]-a[1])/l*w,z=p[1]+(b[0]-a[0])/l*w;return {x,z,s,y:max(groundHeight(key,x,z),-1.2),edge:(1-(2*j/(cols-1)-1)**2)**.7}
 },bi);beach.m.name='Where sand could settle'
 const spokes=36,hoops=9;for(let i=0;i<spokes;i++)for(let j=1;j<hoops;j++){const a=i*hoops+j,b=((i+1)%spokes)*hoops+j;fi.push(a-1,a,b-1,b-1,a,b)}
 const fan=spread(spokes*hoops,n=>{const a=floor(n/hoops)*2*PI/spokes,r=n%hoops/(hoops-1),lobe=1+.14*sin(3*a+1)+.09*sin(5*a+2),[x,,z]=along(outlet.length+6.6+cos(a)*r*6*lobe,0,sin(a)*r*5*lobe);return {x,z,r,y:groundHeight(key,x,z)}},fi);fan.m.name='Fresh sand at the outlet'
 let grown=-1,fanned=-1
 function grow(k,f){
  if(abs(k-grown)>.004){grown=k;beach.m.visible=k>.01;const front=k*(course.total+26);beach.set(({s,edge})=>ease(clamp((front-s)/26))*edge*(1-.4*s/course.total)*ease(clamp(s/(wide*.7))))}
  if(abs(f-fanned)>.004){fanned=f;fan.m.visible=f>.01;fan.set(({r})=>f*(1-r*r)**1.4*1.05)}
 }
 // Arrows on the water: mint for the tide, gold for the sand it carries.
 const chevron=new T.Shape();[[1.5,0],[-.9,1.15],[-.35,0],[-.9,-1.15]].forEach(([x,y],i)=>i?chevron.lineTo(x,y):chevron.moveTo(x,y))
 const arrows=(color,n,size)=>{
  // A dark edge keeps the arrows readable over sand and over water.
  const [m,back]=[[color,1,5],[0x062733,1.28,4]].map(([c,k,order])=>{const a=new T.InstancedMesh(new T.ShapeGeometry(chevron).scale(k,k,1).rotateX(-PI/2),new T.MeshBasicMaterial({color:c,side:T.DoubleSide,transparent:true,opacity:.96,depthWrite:false}),n);a.frustumCulled=false;a.renderOrder=order;scene.add(a);return a});back.position.y=-.02;back.name='Arrow edges';return {m,back,n,size}}
 const big=surf||through?1.9:1.15,gold=arrows(0xffcf60,9,big),mint=arrows(0x78ffed,8,big*1.15);gold.m.name='Sand arrows';mint.m.name='Tide arrows'
 const offset=surf||through?30:19,sea=[];for(let i=0;i<=24;i++){const s=course.total*i/24,a=course.at(max(0,s-8)),b=course.at(min(course.total,s+8)),p=course.at(s),l=hypot(b[0]-a[0],b[1]-a[1])||1,side=groundHeight(key,p[0]-(b[1]-a[1])/l*offset,p[1]+(b[0]-a[0])/l*offset)<groundHeight(key,p[0]+(b[1]-a[1])/l*offset,p[1]-(b[0]-a[0])/l*offset)?1:-1;sea.push([p[0]-(b[1]-a[1])/l*offset*side,p[1]+(b[0]-a[0])/l*offset*side])}
 const stream=track(sea)
 function run2({m,back,n:most,size},path,clock,speed,k,lift,from=0,to=1){
  m.visible=back.visible=k>.02;if(!m.visible)return
  const n=max(2,round(most*(to-from)));m.count=back.count=n
  for(let i=0;i<n;i++){const u=((i/n+clock*speed)%1+1)%1,s=path.total*mix(from,to,u),a=path.at(s-1.5),b=path.at(s+1.5),p=path.at(s),dir=atan2(b[1]-a[1],b[0]-a[0])+(speed<0?PI:0),fade=min(1,u*7,(1-u)*7)*k;o.position.set(p[0],max(ground.tide+.12,groundHeight(key,p[0],p[1])+lift),p[1]);o.rotation.set(0,-dir,0);o.scale.setScalar(size*max(.001,fade));o.updateMatrix();m.setMatrixAt(i,o.matrix);back.setMatrixAt(i,o.matrix)}
  m.instanceMatrix.needsUpdate=back.instanceMatrix.needsUpdate=true
 }
 // --- Checking the beach ----------------------------------------------------------------
 const drone=new T.Group(),dk=kit(T,drone,metal);drone.name='Survey drone';dk.box(dark,0,0,0,.7,.2,.42);dk.box(orange,.2,.13,0,.24,.06,.3);for(const a of [-1,1])for(const b of [-1,1]){dk.rod(silver,[0,.02,0],[a*.62,.1,b*.62],.035);dk.tube(0xdfe9e8,a*.62,.17,b*.62,.36,.02)}dk.finish()
 const beam=new T.Mesh(new T.ConeGeometry(1,1,28,1,true).translate(0,-.5,0),new T.MeshBasicMaterial({color:0x78ffed,transparent:true,opacity:.17,side:T.DoubleSide,depthWrite:false}));drone.add(beam);scene.add(drone)
 const crew=[[outlet.length-9,3.2,0xff8127,.9],[outlet.length-3,-9,0x2b7fb0,-1],[outlet.length-4,-10.6,0x9c4fb0,.6]].map(([s,over,color,brief],i)=>{const w=createWorker(T,color,i+(surf?3:0)),[x,,z]=along(s,0,over*-away);w.root.position.set(x,ground.height(x,z)+.02,z);w.root.rotation.y=-seaward+PI/2+(i?.8:0);w.pose({brief:max(0,brief)});w.root.traverse(m=>{if(m.isMesh){m.castShadow=true;for(const a of [].concat(m.material))Object.assign(a,ground.cutting)}});scene.add(w.root);return w})
 for(const g of [room,carrier,end,drone])g.traverse(m=>{if(m.isMesh&&!m.material.transparent)m.castShadow=m.receiveShadow=true})
 // --- Poses ---------------------------------------------------------------------------------
 // A carrier goes out the way it came, unless the tunnel runs on.
 const come=through?through.from:landward,leave=through?through.to:landward,gone=through?70:44
 function set({t=0,clock=0,cut=false}={}){
  const s=pumpPose(t);api.state=s
  if(abs(s.tide-ground.tide)>.003)ground.setTide(s.tide);ground.ripple(clock)
  if(cut!==ground.section.visible){if(cut)ground.openCut({bottom:low,bore:turns?null:{y:plan.level,r:1.05*tube},wall:{inner:shaft.inner,top:lining.top,slab:.5,tunnel:.89*tube}});else ground.closeCut();run.visible=cut;ghost.visible=!cut}
  room.visible=bracket.visible=slots.visible=cut;for(const p of pipes){p.m.visible=cut||p===pipes[0]&&false;p.beads.visible=cut}
  const far=s.along*gone,way=s.step||s.u>=.62?leave:come;carrier.position.set(cos(way)*far,road+roadDown,sin(way)*far);carrier.visible=cut&&far<47
  cart.set(1-s.dropped,clamp(s.dropped*6)*(s.u<.75?1:0));works.setFill(s.level,s.water);works.drop(cut&&s.step===0&&s.dropped>.01&&s.dropped<.99,clock)
  if(cut){flow(pipes[1],clock,2.4,s.water);pipes[1].m.visible=true;pipes[0].m.visible=true;flow(pipes[0],clock,2.7,s.pumping?s.primed:0)}
  works.spin(s.pumping?clock*9:0)
  // At the beach.
  const gush=s.pumping?clamp((s.primed-.85)/.15):0;jet.visible=gush>0
  if(gush){for(let i=0;i<jet.count;i++){const u=(vary(i,7)+clock*1.35)%1,x=.4+3.1*u,y=outlet.y+.25*u-1.35*u*u,w=(vary(i,2)-.5)*(.2+.9*u);o.position.set(...along(outlet.length+x,max(plan.beach-.05,y+(vary(i,3)-.5)*.16),w));o.rotation.set(0,0,0);o.scale.setScalar((.6+.9*vary(i,4))*(1+u*.6));o.updateMatrix();jet.setMatrixAt(i,o.matrix)}jet.instanceMatrix.needsUpdate=true}
  grow(s.spread,s.fan);spout.visible=gush>0
  const slack=clamp(abs(t-.33)/.05)*(t<.97?1:0);run2(mint,stream,clock,s.rising?.05:-.05,slack*(s.step<4?1:0),.1)
  run2(gold,course,clock,.045,clamp((s.spread-.02)/.1)*(s.step<4?1:0),tall+.35,.02,max(.12,s.spread*.98))
  drone.visible=s.step===4;if(drone.visible){const u=course.total*(.05+.9*s.check),p=course.at(u),y=max(0,groundHeight(key,...p)),h=9;drone.position.set(p[0],y+h,p[1]);drone.rotation.y=-atan2(...course.at(u+3).map((v,i)=>v-p[i]).reverse());beam.scale.set(4.4,h-.4,4.4)}
 }
 const bush=nearestOn(site.bush,0,0)
 const api={scene,plan,ground,reach,set,state:null,steps,seconds,photos:ground.photos,along,away,course,bush,parts:{room,works,carrier,pipes,fill:works.fill,beach:beach.m,fan:fan.m,drone,lining,run,slots,pumps:works.pumps.map(p=>p.g),grains:works.grains,crew},
  at:{carrier:()=>carrier.position.toArray(),drone:()=>drone.position.toArray(),front:()=>{const p=course.at(course.total*max(.04,(api.state?.spread||0)*.92));return [p[0],max(.2,groundHeight(key,...p))+tall,p[1]]}}}
 ghost.visible=true;set();return api
}
