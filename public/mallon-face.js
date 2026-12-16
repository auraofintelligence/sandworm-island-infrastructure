import {progress} from './mallon-production.js';
import {stackPitch,unloadOrder} from './mallon-stacks.js';

// Assembly test rig. +Z is towards the open end of the ring and the travelling mast.
export function face(T,root,kit,d,p){
 const R=d.outer/2,r=d.inner/2,k=p.pieces,w=p.width;
 const pitch=stackPitch(p),bay=w+.14,bays=Math.ceil(k/3),deck=.12;
 const sequence=unloadOrder(p),steps=p.parts.map((_,i)=>sequence.indexOf(i));
 const lane=Math.max(4,R+.6+Math.max(1,p.chord/2)),berth=bays*bay+.38;
 const steel=new T.MeshStandardMaterial({color:0x38515b}),zinc=new T.MeshStandardMaterial({color:0xbac9ce,metalness:.46,roughness:.42});
 const grey=kit.material(),fresh=kit.material(0xbceee2),orange=new T.MeshStandardMaterial({color:0xe8982e});
 const rubber=new T.MeshStandardMaterial({color:0x17222b}),mint=new T.MeshStandardMaterial({color:0x00a798});
 function mesh(parent,geometry,material,x,y,z,name){
   const o=new T.Mesh(geometry,material);o.position.set(x,y,z);o.name=name||'';
   o.castShadow=o.receiveShadow=true;parent.add(o);return o
 }
 const cube=new T.BoxGeometry(1,1,1),round=new T.CylinderGeometry(1,1,1,24);
 function box(mat,x,y,z,w,h,l,parent=root,name){
   const o=mesh(parent,cube,mat,x,y,z,name);o.scale.set(w,h,l);return o
 }
 const sectors=[];
 for(let row=0;row<=Math.ceil(8/w);row++){
   for(const part of p.parts){
     sectors.push(mesh(root,kit.make(part,true,row<=1),row===0?fresh:grey,0,0,-row*w,'Installed lining'))
   }
 }
 mesh(root,new T.TorusGeometry(R+.17,.078,10,80),orange,0,0,w/2,'Assembly rim');

 // A ring travels on one trolley. Pick from the leading bay first and
 // reach over the cleared bay to the next. The second trolley waits astern.
 const front=w+.26,runout=berth+14;
 for(const sign of [-1,1])box(steel,lane+sign*.84,-R-.19,-berth,.13,.08,2*(runout+berth+bay),root,'Trolley rail');
 function trolley(name,active){
   const cart=new T.Group();cart.name=name;root.add(cart);
   const pieces=[],fingers=[],wheels=[];
   const centre=-bay*(bays-1)/2,length=bay*bays-.02;
   box(steel,0,-R+.014,centre,1.53,.15,length,cart,'Chassis');
   box(mint,0,-R+deck-.0155,centre,1.53,.031,length,cart,'Load deck');
   for(const s of [-1,1])box(orange,0,-R+.014,centre+s*(length/2+.005),1.48,.067,.01,cart);
   // Retracting shelves at the axial ends support each upper segment.
   // Leave the midline open for the socket head and its horizontal ram.
   const x=Math.min(.39,.62*r*Math.sin(Math.min(...p.parts.map(v=>v.half))));
   const foot=Math.min(.044,x*.13),rise=R-Math.sqrt(R*R-(x-foot/2)**2);
   const gap=pitch+rise-R+Math.sqrt(r*r-(x+foot/2)**2),thick=Math.min(.022,gap*.72);
   for(let b=0;b<bays;b++){
     const z=-b*bay,levels=Math.min(3,k-3*b);
     for(const s of [-1,1])for(const end of [-1,1]){
       const at=z+end*.25*bay,rad=Math.min(.135,.23*bay);
       const wheel=mesh(cart,round,rubber,s*.84,-R-.15+rad,at,'Trolley wheel');
       wheel.scale.set(rad,.117,rad);wheel.rotation.z=Math.PI/2;
       const hub=mesh(cart,round,zinc,s*.836,-R-.15+rad,at,'Wheel hub');
       hub.scale.set(rad*.52,.15,rad*.52);hub.rotation.z=Math.PI/2;
       const mark=box(orange,s*.914,hub.position.y,at,.01,rad*.73,rad*.19,cart,'Wheel stripe');
       wheels.push({mark,rad});
       if(levels===1)continue;
       const height=(levels-1)*pitch+rise+.02;
       box(zinc,s*x,-R+deck+height/2,z+end*(w/2+.035),foot+.01,height,.048,cart,'Shelf post');
       for(let level=1;level<levels;level++){
         const y=-R+deck+level*pitch+rise-thick/2;
         const pad=box(orange,s*x,y,0,foot,thick,.048,cart,'Shelf finger');
         fingers.push({pad,end,z,step:3*b+levels-1-level})
       }
     }
   }
   for(let i=0;i<k;i++){
     const step=steps[i],b=Math.floor(step/3),level=Math.min(3,k-3*b)-1-step%3;
     const y=deck+level*pitch,z=-b*bay;
     const part=mesh(cart,kit.make(p.parts[i],true,active),grey,0,y,z,'Segment '+i);
     pieces.push({part,y,z,step})
   }
   function move(z,f){
     cart.position.set(lane,0,z);
     for(const {mark,rad} of wheels)mark.rotation.x=z/rad;
     for(const {pad,end,z,step} of fingers)pad.position.z=z+end*(w/2-.017+.047*ease((f-step-.2)/.08))
   }
   return {cart,pieces,move}
 }
 const incoming=trolley('Tunnel trolley',true),waiting=trolley('Waiting trolley',false);

 // Lift clear of the end posts, bring the whole panel in front of the rim,
 // then rotate it on the bore axis. Only the final stroke enters the ring.
 const lift=deck+2*pitch+p.sag+.29,top=R+Math.max(1.32,lift+.44),rail=front+w/2+.42;
 const left=-R-.62,right=lane+1.61;
 for(const x of [left,right]){
   box(steel,x,(top-R-.19)/2,rail,.19,top+R+.19,.22);
   box(zinc,x,-R-.28,rail,.67,.18,.84)
 }
 box(orange,(left+right)/2,top,rail,right-left+.28,.24,.28);
 for(const dx of [-1,1])box(steel,dx*(R+.17),-R/2-.17,w/2,.16,R+.38,.22);
 box(steel,0,-R-.32,0,2*R+1,.33,1.4);
 const slide=box(steel,0,top,rail,.74,.53,.72),ram=box(zinc,0,0,rail,.15,1,.16);
 const size=Math.min(1,r/1.25,w/.4),neck=.2*size,contact=r-neck;
 const arm=box(steel,0,0,0,.2*size,.2*size,1,root,'Axial ram');
 const holder=new T.Group();holder.name='Socket head';root.add(holder);
 const shoe=box(orange,0,0,0,1,.15*size,.27*size,holder);
 const pin=mesh(holder,round,zinc,0,0,0,'Pickup pin');
 const bolts=[-1,1].map(()=>mesh(holder,round,steel,0,0,0,'Bolt tool'));
 function tool(x,y,z,a,part,lock){
   slide.position.x=x;
   ram.position.set(x,(top+y)/2,rail);ram.scale.y=top-y;
   arm.position.set(x,y,(rail+z)/2);arm.scale.z=rail-z;
   holder.position.set(x,y,z);holder.rotation.z=a;
   const span=r*part.half-.004,angle=.27*span/r,b=w/2-Math.min(.004,w*.03);
   const depth=b>.14&&span>.33?Math.min(.03,p.thickness*.23):0;
   pin.scale.set(.021*size,neck+depth,.021*size);pin.position.y=-pin.scale.y/2;
   const offset=r*Math.sin(angle);
   shoe.scale.x=2*(offset+.038*size);
   bolts.forEach((o,i)=>{
     const travel=neck-r*(1-Math.cos(angle))+depth*.4;
     o.scale.set(.015*size,travel*(.7+.3*lock),.015*size);
     o.position.set((i?1:-1)*offset,-o.scale.y/2,0)
   })
 }
 function ease(v){v=Math.min(1,Math.max(0,v));return v*v*(3-2*v)}
 let last=0;
 const counts=new Map();
 return (s,drive)=>{
   if(last>s.history.length){last=0;counts.clear()}
   while(last<s.history.length){const j=s.history[last++];counts.set(j.drive,(counts.get(j.drive)||0)+1)}
   const j=s.active.find(v=>v.stage==='install'&&v.drive===drive),done=counts.get(drive)||0;
   const f=j?progress(j,s.t,d)*k:0,step=Math.floor(f),t=f-step;
   sectors.forEach((o,i)=>{
     const row=Math.floor(i/k);
     o.visible=row===0?steps[i]<step:row<=done;
     o.rotation.z=p.parts[i%k].angle+(k===6?0:((done-row)%2)*Math.PI/2)
   });
   const approach=-berth*(1-ease(f/.08)),exit=runout*ease((f-k+.52)/.39);
   incoming.cart.visible=!!j;
   incoming.move(approach+exit,f);
   const next=s.active.filter(v=>v.stage==='queue'||v.stage==='out')
     .sort((a,b)=>(a.queue??a.end)-(b.queue??b.end)||a.id-b.id)[drive-1];
   const arriving=next?.stage==='out'?ease((progress(next,s.t,d)-.65)/.35):1;
   waiting.cart.visible=!!next&&arriving>0;
   waiting.move(-berth+(j?approach:0)-12*(1-arriving),0);
   const parkY=lift-contact;
   if(!j||step===k)tool(lane,parkY,front,0,p.parts[sequence[0]],0);
   incoming.pieces.forEach(({part,y,z,step:order},i)=>{
     part.visible=order>=step;
     part.position.set(0,y,z);part.rotation.z=0;
     if(!j||order!==step)return;
     const angle=sectors[i].rotation.z;
     const turn=ease((t-.475)/.135),a=part.rotation.z=turn*Math.atan2(Math.sin(angle),Math.cos(angle));
     const x=lane*(1-ease((t-.38)/.095));
     const h=(y+(lift-y)*ease((t-.16)/.12))*(1-turn);
     const depth=(z+(front-z)*ease((t-.28)/.1))*(1-ease((t-.61)/.13));
     // Keep the trolley free to leave after lifting the last piece.
     part.position.set(x-lane,h,depth-exit);
     const lower=ease((t-.08)/.08),release=ease((t-.87)/.04);
     const radius=contact-.27*size*release;
     const back=ease((t-.91)/.04),home=ease((t-.95)/.05);
     const sx=x+radius*Math.sin(a),sy=h-radius*Math.cos(a);
     tool(sx+(lane-sx)*home,parkY+(sy-parkY)*lower*(1-home),
       front+(depth-front)*ease(t/.08)*(1-back),a*(1-home),p.parts[i],
       ease((t-.74)/.06)-ease((t-.81)/.06))
   })
 }
}
