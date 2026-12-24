// What the reef terminal would add at the Amity boat ramp, in 3D: new concrete on
// the old ramp, mooring posts, a fence that rises only while it works, and a
// floating pontoon beside the public ramp. The plan is in reef-terminal.js.
import {landing,posts,barrier,pontoon,oldRamp,mix,clamp} from './reef-terminal.js'
import {publicRamp,survey} from './ramp-site.js'
import {rampSurface} from './ramp-today.js'
import {strut} from './reef-barge.js'
import {kit} from './box-kit.js'

const {PI,cos,sin,hypot,atan,atan2,max,min,round}=Math
const yellow=0xffb122,dark=0x17262f,silver=0xc3d0d1,white=0xf1f3ec,orange=0xf0702c,fresh=0xb9b9b2
export function rampUpgrade(T,ground,plan){
 const group=new T.Group(),k=kit(T,group,ground.mat(0xffffff,{roughness:.75}));group.name='Upgraded ramp'
 // --- New concrete, same slope as the old ramp ------------------------------------
 const {width,kerb,start,end,fall}=landing,tilt=-atan(fall),turn=-oldRamp.turn
 const slab=rampSurface(T,{at:oldRamp.at,height:plan.slab,from:start-.05,to:end,width,deep:1.1,
  // Darker where the sea wets it twice a day.
  tone:y=>mix(.62,1,clamp((y-.35)/.7)),material:ground.mat(fresh,{roughness:.93,vertexColors:true})});slab.name='New concrete on the old ramp';group.add(slab)
 const across=(r,w,d,color,up=.012,o=0)=>{const [x,z]=oldRamp.at(r,o);k.box(color,x,plan.slab(r)+up,z,w,.024,d,[0,turn,tilt])}
 for(let r=start+4.5;r<end;r+=4.5)across(r,.05,width,0x7d7a70);for(let r=start+7;r<end-.3;r+=.42)across(r,.07,width-.7,r>20?0x8e8a7e:0xaaa698,.018)
 for(const s of [-1,1]){
  const o=s*(width/2+kerb/2),mid=(start+end)/2,[x,z]=oldRamp.at(mid,o);k.box(0xb9b5a8,x,plan.slab(mid)-.18,z,(end-start)/cos(tilt),.8,kerb,[0,turn,tilt])
  for(let r=start+.9,i=0;r<18;r+=1.2,i++){const [a,b]=oldRamp.at(r,o);k.box(i%2?white:yellow,a,plan.slab(r)+.225,b,1.16,.02,kerb*.8,[0,turn,tilt])}
 }
 // --- Mooring posts, with rubber sleeves where the hull rubs -----------------------------
 const held=posts.at.flatMap(r=>[-1,1].map(s=>oldRamp.at(r,s*posts.side)))
 for(const [x,z] of held){const y=survey(x,z);k.tube(0x3d535e,x,(posts.top+y-4)/2,z,posts.radius,posts.top-y+4);k.tube(0x15191c,x,.75,z,posts.radius+.05,3.3);k.tube(yellow,x,posts.top-.25,z,posts.radius+.015,.5);k.tube(white,x,posts.top+.06,z,posts.radius*.9,.12)}
 // --- The pontoon's own posts and landing -----------------------------------------------
 const {from,to,offset,width:deckWide,piles,gangway}=pontoon,rt=-publicRamp.turn,P=(s,o)=>publicRamp.at(s,o)
 for(const s of piles){const [x,z]=P(s,offset-deckWide/2-.32),y=survey(x,z);k.tube(0x7a6a55,x,(2.9+y-2)/2,z,.17,2.9-y+2);k.tube(white,x,2.96,z,.19,.14)}
 {const [x,z]=P(...gangway),y=publicRamp.height(gangway[0]);k.box(0xb9b5a8,x,y-.6,z,2.4,1.24,1.5,[0,rt,0])}
 k.finish()
 // --- A fence that rises out of the ground, and posts that drop to let a carrier by -------
 const fence=new T.Group(),fk=kit(T,fence,ground.mat(0xffffff,{roughness:.7})),stops=new T.Group(),sk=kit(T,stops,ground.mat(0xffffff,{roughness:.7}));fence.name='Rising fence';stops.name='Drop-down posts'
 for(let i=1;i<barrier.length;i++){
  const [a,b]=[barrier[i-1],barrier[i]],n=round(hypot(b[0]-a[0],b[1]-a[1])/2.8),p=j=>{const x=mix(a[0],b[0],j/n),z=mix(a[1],b[1],j/n);return [x,max(.1,ground.height(x,z)),z]}
  for(let j=0;j<=n;j++){const [x,y,z]=p(j);if(j||i===1){fk.tube(j%2?orange:white,x,y+.56,z,.07,1.12);fk.tube(yellow,x,y+1.13,z,.085,.06)}if(j){const q=p(j-1);for(const h of [.45,.95])fk.rod(orange,[q[0],q[1]+h,q[2]],[x,y+h,z],.028)}}
 }
 for(const o of [-1.5,0,1.5]){const [x,z]=oldRamp.at(13.4,o),y=plan.slab(13.4);sk.tube(dark,x,y+.42,z,.1,.94);sk.tube(yellow,x,y+.74,z,.108,.12)}
 fk.finish();sk.finish();group.add(fence,stops)
 // --- Things that float ---------------------------------------------------------------------
 const float=new T.Group(),q=kit(T,float,ground.mat(0xffffff,{roughness:.75}));float.name='Floating pontoon';group.add(float)
 const mid=(from+to)/2,[fx,fz]=P(mid,offset),long=to-from,n=2;float.position.set(fx,0,fz);float.rotation.y=rt
 for(let i=0;i<n;i++){const x=(i-.5)*long/n,l=long/n-.12;q.box(0xe3e5dc,x,-.02,0,l,.5,deckWide-.1);q.box(0x9fa89f,x,.26,0,l,.07,deckWide);for(let j=0;j<round(l/.6);j++)q.box(0x8b958d,x-l/2+.3+j*.6,.3,0,.03,.012,deckWide-.1)}
 // z grows away from the ramp's middle, so boats tie up on the near side.
 q.box(0x15191c,0,.1,-deckWide/2-.05,long,.24,.1);for(const s of piles){const x=s-mid;q.box(dark,x,.28,deckWide/2+.2,.62,.1,.5);for(const d of [-.24,.24])q.box(dark,x+d,.28,deckWide/2+.44,.12,.1,.5)}
 for(let x=-long/2+1;x<long/2;x+=3)q.box(yellow,x,.36,-deckWide/2+.12,.34,.1,.1);q.finish()
 const bridge=new T.Group(),g=kit(T,bridge,ground.mat(0xffffff,{roughness:.6}));bridge.name='Gangway';group.add(bridge)
 // Drawn one metre long, then stretched between the landing and the pontoon.
 g.box(0xaab4ad,.5,-.05,0,1,.09,1.2);for(const s of [-1,1]){g.box(silver,.5,.95,s*.58,1,.05,.05);g.box(silver,.5,.5,s*.58,1,.04,.04);for(let i=0;i<=5;i++)g.box(silver,i/5,.47,s*.58,.008,.95,.05)}g.finish()
 const wash=ground.foam([[-long/2,-deckWide/2],[long/2,-deckWide/2],[long/2,deckWide/2],[-long/2,deckWide/2]],.35,.4);float.add(wash)
 const lines=held.map(()=>strut(T,group,.035,0xe9e4cf,{metalness:0,roughness:.9})),down=held.map(([x,z])=>[x,z])
 const bedUnder=min(...piles.map(s=>-survey(...P(s,offset))))
 // `up` is the fence, `tie` is a list of four points on the barge, or nothing.
 function set({tide=0,up=0,swell=0,tie=null}={}){
  fence.position.y=-1.3*(1-up);fence.visible=up>.01;stops.position.y=-.98*up;stops.visible=up<.99
  const y=max(tide+swell*.6,.3-bedUnder);float.position.y=y;wash.position.y=tide-y+.03
  const [lx,lz]=P(...gangway),ly=publicRamp.height(gangway[0])+.04,[ex,ez]=P(from+.7,offset),ey=y+.36,run=hypot(ex-lx,ez-lz);bridge.position.set(lx,ly,lz);bridge.rotation.set(0,-atan2(ez-lz,ex-lx),atan2(ey-ly,run));bridge.scale.set(hypot(run,ey-ly),1,1)
  lines.forEach((l,i)=>{l.mesh.visible=!!tie;if(tie)l.set([down[i][0],max(tide+1.5,1.7),down[i][1]],tie[i])})
 }
 group.traverse(o=>{if(o.isMesh&&!o.material.transparent)o.castShadow=o.receiveShadow=true});set()
 return {group,set,fence,stops,float,bridge,slab,held}
}
