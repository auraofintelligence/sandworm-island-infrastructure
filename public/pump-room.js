// The pump room under a shaft. Carriers drive over a road of steel grid and drop
// their sand through it into a funnel. One slurry pump at its foot works while
// the other waits. Toompany, Amity Point and every cap on the shore line use this
// file, so nothing ever parks in the tunnel. Metres. The group sits on the shaft's
// centre line and its +X runs along the cut. docs/sand-pump.md holds the sums.
import {flatCarrier,bed,kit,ease,clamp} from './shaft-kit.js'
import {r as wall} from './amity-size.js'

const {PI,cos,sin,sqrt,max,floor}=Math
const steel=0x36505d,dark=0x17262f,yellow=0xffb122,teal=0x12858a,silver=0xc3d0d1,concrete=0xb8bcb1,orange=0xf0702c,sandy=0xe9cf98
const mix=(a,b,t)=>a+(b-a)*t
const vary=(a,b)=>{const v=sin(a*12.9898+b*78.233)*43758.5453;return v-floor(v)}
// Outline sizes of a real 8/6 slurry pump, from the maker's drawing: 1.32 m long,
// its middle .46 m above the frame, the outlet .32 m to one side and .46 m up.
export const pumpSize={long:1.318,middle:.457,side:.318,up:.46,suction:.292,casing:.5}
// How far each pump swings back from the cut, so both show side on.
const lean=.2,plinth=.26,pipe=.125

// One pump on its frame, in line with its motor. +X runs from the funnel to the
// motor, and y is up from the floor. Returns the coupling, which turns.
function slurryPump(T,group,material,{working=true}={}){
 const g=new T.Group(),k=kit(T,g,material),h=plinth+pumpSize.middle,body=working?teal:0x5f7d86,drive=working?orange:0x8fa3a8,c=.8,across=[0,0,PI/2];group.add(g)
 k.box(concrete,1.62,.08,0,2.36,.16,1);for(const z of [-.3,.3])k.box(dark,1.62,plinth-.05,z,2.3,.1,.12);for(const x of [.6,1.2,1.9,2.6])k.box(dark,x,plinth-.05,0,.1,.09,.66)
 // Suction: down from the funnel, round the bend, through a gate valve.
 k.tube(body,.1,h,0,.17,.24,across);k.tube(silver,.28,h,0,.24,.09,across);k.tube(silver,.28,h+.38,0,.025,.5);k.tube(yellow,.28,h+.62,0,.17,.035)
 k.tube(silver,c-pumpSize.suction-.03,h,0,.25,.05,across);k.tube(body,c-.24,h,0,.19,.26,across)
 // Casing: a ribbed drum held together by six long bolts.
 k.tube(body,c,h,0,pumpSize.casing,.28,across);k.tube(body,c,h,0,.42,.4,across);k.tube(working?0x0d6a70:0x4c666e,c,h,0,.3,.46,across)
 for(let i=0;i<6;i++){const a=i*PI/3+.5;k.tube(silver,c,h+cos(a)*.52,sin(a)*.52,.045,.44,across);k.box(body,c,h+cos(a)*.49,sin(a)*.49,.3,.15,.15,[a,0,0])}
 for(let i=0;i<12;i++){const a=i*PI/6;k.box(body,c-.205,h+cos(a)*.3,sin(a)*.3,.03,.26,.04,[a,0,0])}
 k.tube(body,c,h+.24,pumpSize.side,.15,.4);k.tube(silver,c,h+pumpSize.up,pumpSize.side,.21,.05)
 // Bearing frame, shaft and motor.
 k.box(body,1.28,plinth+.16,0,.44,.32,.56);k.tube(body,1.27,h,0,.17,.5,across);for(const x of [1.06,1.48])k.tube(silver,x,h,0,.2,.05,across);k.tube(silver,1.62,h,0,.05,.4,across)
 k.box(dark,2.26,plinth+.08,0,.8,.16,.46);k.tube(drive,2.26,h,0,.29,.86,across);for(let i=0;i<9;i++)k.tube(dark,1.94+i*.075,h,0,.305,.022,across);k.tube(dark,2.72,h,0,.27,.1,across);k.box(dark,2.18,h+.32,.06,.3,.14,.26)
 k.finish()
 const turn=new T.Group(),s=kit(T,turn,material);turn.position.set(1.68,h,0);s.tube(dark,0,0,0,.15,.2,across);for(let i=0;i<4;i++){const a=i*PI/2;s.box(yellow,0,cos(a)*.145,sin(a)*.145,.21,.03,.09,[a,0,0])}s.finish();g.add(turn)
 return {g,turn}
}

// Where the working pump's outlet sits, and its pipe's way under the funnel's slope
// to the wall at one bearing. Points from the shaft's centre line, y as heights.
export const pipeRadius=pipe,outletOf=(low,away)=>{const [x,y,z]=[.8,plinth+pumpSize.middle+pumpSize.up,pumpSize.side],a=away*lean;return [x*cos(a)-z*sin(a),low+y,x*sin(a)+z*cos(a)]}
export function risePath({inner=3.1,floor:low,away=1,bearing=0}){
 const out=outletOf(low,away),r=inner-.32,a0=Math.atan2(out[2],out[0]);let turn=(bearing-a0)%(2*PI);if(turn>PI)turn-=2*PI;if(turn<-PI)turn+=2*PI
 const p=(u,rr,y)=>[cos(a0+turn*u)*rr,low+y,sin(a0+turn*u)*rr]
 return [out,[out[0],out[1]+.3,out[2]],p(.3,1.5,1.95),p(.68,2.25,2.35),p(1,r,2.9)]
}
// `away` is the side that stays standing in a cutaway, +1 or -1 along Z.
// `track` is the tunnel's heading, measured from the group's +X. `sea` is the
// bearing a seawater pipe comes in from, if this room should draw its end.
export function createPumpRoom(T,{inner=3.1,road,pit,floor:low,away=1,track=0,cutting={},spare=true,sea=null}){
 const group=new T.Group(),cut=new T.MeshStandardMaterial({roughness:.6,metalness:.25,...cutting}),metal=new T.MeshStandardMaterial({roughness:.5,metalness:.3}),fixed=kit(T,group,cut);group.name='Pump room'
 // The road becomes a steel grid here. Sand falls through it.
 const grid=inner-.1,on=(s,o)=>[cos(track)*s-sin(track)*o,sin(track)*s+cos(track)*o]
 for(let i=-9;i<=9;i++){const w=2*sqrt(max(0,grid**2-(i*.33)**2)),[x,z]=on(0,i*.33);if(w>.3)fixed.box(steel,x,road-.06,z,w,.12,.05,[0,-track,0])}
 for(let i=-5;i<=5;i++){const w=2*sqrt(max(0,grid**2-(i*.5)**2)),[x,z]=on(i*.5,0);fixed.box(steel,x,road-.07,z,w,.1,.06,[0,-track-PI/2,0])}
 for(const s of [-1,1]){const [x,z]=on(0,s*.32*wall);fixed.box(0xa6a49c,x,road,z,2*grid-.4,.03,.4,[0,-track,0])}
 const cone=new T.Mesh(new T.CylinderGeometry(pit.wide,pit.narrow,pit.top-pit.bottom,48,1,true),new T.MeshStandardMaterial({color:0x5f8791,roughness:.5,metalness:.35,side:T.DoubleSide,...cutting}));cone.position.y=(pit.top+pit.bottom)/2;cone.name='Funnel';group.add(cone)
 const lip=new T.Mesh(new T.TorusGeometry(pit.wide,.07,8,48).rotateX(PI/2),new T.MeshStandardMaterial({color:yellow,roughness:.6,metalness:.25,...cutting}));lip.position.y=pit.top;group.add(lip)
 for(let i=0;i<8;i++){const a=i*PI/4;fixed.rod(steel,[cos(a)*pit.wide,pit.top-.1,sin(a)*pit.wide],[cos(a)*(inner-.05),pit.top-.1,sin(a)*(inner-.05)],.07)}
 fixed.finish()
 // The throat splits two ways, one to each pump.
 const throat=kit(T,group,metal),h=low+plinth+pumpSize.middle
 throat.tube(teal,0,(pit.bottom+h)/2+.02,0,.17,pit.bottom-h+.1);throat.tube(silver,0,pit.bottom-.02,0,pit.narrow+.03,.06);throat.tube(teal,0,h,0,.2,.34);throat.finish()
 if(sea!==null){
  const line=new T.CatmullRomCurve3([[inner+.5,pit.top+.42],[inner-.5,pit.top+.28],[1.9,pit.top+.12],[1.2,pit.top-.15]].map(([d,y])=>new T.Vector3(cos(sea)*d,y,sin(sea)*d))),m=new T.Mesh(new T.TubeGeometry(line,24,pipe,12),new T.MeshStandardMaterial({color:0x3aa7d6,roughness:.35,metalness:.1}));m.name='Seawater pipe';group.add(m)
 }
 // What is in the funnel: wet sand, resized as it fills and empties.
 const fill=new T.Mesh(new T.CylinderGeometry(1,1,1,40),new T.MeshStandardMaterial({color:0xc7a467,roughness:.9,side:T.DoubleSide,...cutting}));fill.name='Sand in the funnel';group.add(fill)
 const at=fill.geometry.attributes.position,from=Array.from({length:at.count},(_,i)=>[at.getX(i),at.getY(i),at.getZ(i)]),dry=new T.Color(0xc7a467),wet=new T.Color(0x8b8461)
 let surface=pit.bottom
 function setFill(k,water=0){
  surface=pit.bottom+(pit.top-pit.bottom-.25)*max(0,k)**.62;fill.visible=k>.02;fill.material.color.copy(dry).lerp(wet,clamp(water)*.75);if(!fill.visible)return
  const deep=surface-pit.bottom,rAt=y=>mix(pit.narrow,pit.wide,y/(pit.top-pit.bottom))-.03
  from.forEach(([x,y,z],i)=>{const up=y>0,r=rAt(up?deep:0);at.setXYZ(i,x*r,pit.bottom+(up?deep:0),z*r)});at.needsUpdate=true;fill.geometry.computeVertexNormals()
 }
 // Both pumps stand in the open half, so the cut leaves them whole.
 const pumps=(spare?[1,0]:[1]).map((working,i)=>{
  const p=slurryPump(T,group,metal,{working:!!working}),a=working?away*lean:PI-away*lean;p.g.position.y=low;p.g.rotation.y=-a;p.g.name=working?'Pump':'Spare pump';return p
 }),lead=pumps[0]
 // Sand on its way from a carrier to the funnel.
 const grains=new T.InstancedMesh(new T.DodecahedronGeometry(.11,0),new T.MeshStandardMaterial({color:0xe6c88f,roughness:1}),150),pose=new T.Object3D();grains.frustumCulled=false;grains.name='Falling sand';grains.visible=false;group.add(grains)
 function drop(falling,clock=0){
  grains.visible=falling;if(!falling)return
  for(let i=0;i<150;i++){const u=(vary(i,9)+clock*1.9)%1,[x,z]=on((vary(i,1)-.5)*3.1*(1-.5*u),(vary(i,2)-.5)*1.8);pose.position.set(x,mix(road-.05,surface,u*u),z);pose.rotation.set(i,i*2,0);pose.scale.setScalar(.7+.6*vary(i,4));pose.updateMatrix();grains.setMatrixAt(i,pose.matrix)}
  grains.instanceMatrix.needsUpdate=true
 }
 setFill(0)
 return {group,setFill,drop,axis:h,pumps,grains,fill,cone,spin:a=>{lead.turn.rotation.x=a},get surface(){return surface}}
}

// A carrier with a skip of sand. Two flaps in its floor open to let the sand out.
export function sandCarrier(T,skip,id=2){
 const {group,cargo}=flatCarrier(T,id),metal=new T.MeshStandardMaterial({roughness:.5,metalness:.3}),k=kit(T,cargo,metal),mid=bed+.06+skip.height/2;group.name='Sand carrier'
 for(const s of [-1,1]){k.box(teal,0,mid,s*skip.width/2,skip.length,skip.height,.05);k.box(yellow,0,mid+skip.height/2,s*skip.width/2,skip.length+.06,.06,.09);k.box(teal,s*skip.length/2,mid,0,.05,skip.height,skip.width);for(let i=-3;i<=3;i++)k.box(0x0d6a70,i*skip.length/7,mid,s*(skip.width/2+.035),.05,skip.height-.08,.04)}
 k.finish()
 const heap=new T.Mesh(new T.SphereGeometry(1,24,10,0,2*PI,0,PI/2),new T.MeshStandardMaterial({color:sandy,roughness:1}));heap.name='Sand in the skip';cargo.add(heap)
 const flaps=[-1,1].map(s=>{const g=new T.Group(),m=new T.Mesh(new T.BoxGeometry(skip.length-.2,.04,skip.width/2-.03),new T.MeshStandardMaterial({color:0x0d6a70,roughness:.5,metalness:.3}));m.position.z=-s*(skip.width/4);g.position.set(0,bed+.05,s*(skip.width/2-.02));g.add(m);cargo.add(g);return [g,s]})
 // `left` is the share of the load still in the skip. `open` is the flaps.
 function set(left=1,open=0){
  heap.visible=left>.03;heap.scale.set(skip.length/2-.06,max(.02,.55*left+.02),skip.width/2-.05);heap.position.y=mid-skip.height/2+(skip.height-.3)*max(0,left)**.8
  for(const [g,s] of flaps)g.rotation.x=s*ease(open)*1.25
 }
 set();return {group,cargo,heap,set}
}
