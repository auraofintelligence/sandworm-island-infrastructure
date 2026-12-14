import {stockPoint,cassette} from "./mallon-production.js";
import {spine} from './mallon-layout.js';
import {progress,work,ledger,binVolume} from './mallon-production.js';
// Temporary equipment only. All dimensions are trial metres on a removable deck.
export function equipment(T,root,workshop=false,geom,d,p,bay){
 const PI=Math.PI;
 const mat=(color,metalness=.12)=>new T.MeshStandardMaterial({color,metalness,roughness:.62});
 const chalk=mat(0xf4eedc),steel=mat(0x24404c,.36),black=mat(0x152328),mint=mat(0x00a798),
   orange=mat(0xffa41e),deck=mat(0x939c99),concrete=mat(0xddd3be),sand=mat(0xebc58c),
   copper=mat(0xba5a24),blue=mat(0x215b76),rubber=mat(0x20252a);
 const light=new T.MeshBasicMaterial({color:0x91ffff});
 const cube=new T.BoxGeometry(),round=new T.CylinderGeometry(1,1,1,32);
 function add(parent,geometry,material,x,y,z){
   const m=new T.Mesh(geometry,material);m.position.set(x,y,z);
   m.castShadow=m.receiveShadow=true;parent.add(m);return m
 }
 function block(m,x,y,z,w,h,d,parent=root){
   const o=add(parent,cube,m,x,y,z);o.scale.set(w,h,d);return o
 }
 function drum(m,x,y,z,r,h,parent=root){
   const o=add(parent,round,m,x,y,z);o.scale.set(r,h,r);return o
 }
 function rod(m,a,b,r=.05,parent=root){
   const v=new T.Vector3(...b).sub(new T.Vector3(...a));
   const o=drum(m,0,0,0,r,v.length(),parent);
   o.position.set(...a).addScaledVector(v,.5);
   o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o
 }
 function group(x,y,z){
   const g=new T.Group();g.position.set(x,y,z);root.add(g);return g
 }
 function sign(title,x,y,z,w,h,flat=false){
   const c=document.createElement('canvas');c.width=768;c.height=128;
   const p=c.getContext('2d');p.fillStyle='#102934';p.fillRect(0,0,768,128);
   p.fillStyle='#ffbd4c';p.fillRect(0,0,13,128);p.fillStyle='#fffbea';
   p.font='bold 76px Arial';p.textAlign='center';p.fillText(title,384,92,708);
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
   const o=add(root,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}),x,y,z);
   o.castShadow=false;if(flat)o.rotation.x=-PI/2;
 }
 if(workshop){
   // Prototype components on independent pads. No output is inferred from the display.
   for(const x of [-9,9]){
     block(steel,x,-.18,0,17,.35,12);block(deck,x,.01,0,16.8,.08,11.8);
     for(const z of [-5,3]){
       for(const dx of [-7.6,7.6])block(steel,x+dx,2,z,.23,4,.23);
       block(orange,x,4,z,16,.28,.3)
     }
     for(const dx of [-7.6,7.6])block(orange,x+dx,4.15,-1,.28,.28,8.32);
     sign(x<0?'REEF   /   MODULES':'BUILDING   /   PANELS',x,.07,4.4,10,1.6,true)
   }
   const ring=new T.TorusGeometry(1.12,.235,10,32);
   for(let col=0;col<4;col++)for(let row=0;row<2;row++){
     const x=-14.4+col*3.55,z=-3+row*3.65;
     for(const y of [.32,1.97]){
       const rim=add(root,ring,concrete,x,y,z);rim.rotation.x=Math.PI/2;
       if(y>1)rim.scale.setScalar(.59)
     }
     for(let k=0;k<5;k++){
       const a=k*PI*.4;
       rod(concrete,[x+Math.cos(a)*1.11,.32,z+Math.sin(a)*1.11],[x+Math.cos(a)*.66,1.97,z+Math.sin(a)*.66],.17)
     }
     const u=3.6+col*3.6;
     block(steel,u,.2,z,3.1,.28,2.65);
     for(let k=0;k<6;k++)block(concrete,u,.48+k*.32,z,3,.275,2.47)
   }
   return
 }
 const {beds,width,centre}=spine(d.bays);
 const slate=mat(0x465862),aqua=mat(0x3ebce8),reject=mat(0x754431),wet=mat(0x936237);
 // One transfer shaft, one separator and a single stream of prepared sand.
 block(steel,centre,-.24,0,width,.38,44);
 block(deck,centre,-.045,0,width-.18,.09,43.8);
 for(const z of [-19.2,19.2]){
   block(slate,centre,.018,z,width,.032,5.2);
   for(let x=-7;x<width-9;x+=3)block(chalk,x,.04,z,1.55,.01,.08)
 }
 for(const z of [-16.5,16.5])block(orange,centre,.04,z,width,.06,.13);
 function belt(x1,z1,x2,z2,y,w,edge){
   const dx=x2-x1,dz=z2-z1,len=Math.hypot(dx,dz),g=group(x1,y,z1);
   g.rotation.y=-Math.atan2(dz,dx);
   block(black,len/2,-.15,0,len,.3,w,g);
   for(const side of [-1,1])block(edge,len/2,-.04,side*w/2,len,.19,.1,g);
   for(let i=1;i<len-1;i+=3.2){
     if(Math.abs(z1+i*dz/len)<2&&y>3)continue;
     block(steel,i,-y/2-.1,0,.19,y-.2,w*.72,g)
   }
   for(let i=1;i<len-1;i+=3.2)for(const side of [-1,1])
     block(edge,i,.015,side*w*.16,w*.44,.025,.09,g).rotation.y=side*.75
   return g
 }
 const end=beds.at(-1)[0]+4;
 belt(end,0,1,0,1.01,Math.max(1.75,p.width+.12),mint);
 belt(0,-2,9,-2,1.22,1.48,orange);
 belt(9,-2,9,-7,1.22,1.48,orange);
 drum(steel,0,.32,0,3.17,.61);drum(black,0,.64,0,2.8,.055);
 for(const r of [2.88,3.12]){
   const rim=add(root,new T.TorusGeometry(r,.085,8,64),orange,0,.69,0);rim.rotation.x=PI/2
 }
 for(let i=0;i<11;i++){
   const a=.28+i*.405;
   rod(orange,[3*Math.cos(a),.6,3*Math.sin(a)],[3*Math.cos(a),1.55,3*Math.sin(a)],.05)
 }
 sign('FACE   /   TRANSFER',0,.07,4.55,8.5,1.44,true);
 sign('LINING    ←',15,.07,2.28,7,1.29,true);
 const spoil=block(wet,5.6,1.34,-2,6.6,.22,1.1);
 const slats=Array.from({length:8},()=>block(sand,0,1.46,-2,.13,.04,1));
 // Vertical return-belt cassette sits beside the collar. The loaded strand
 // continues to the screen. Only clean return belt runs through the take-up.
 const zinc=mat(0x8f9ea1),reeves=[],lower=group(0,0,0),wheel=mat(0x263137);
 for(const x of [.85,5.65])for(const z of [-4.06,-.97]){
   block(chalk,x,5.65,z,.19,11.3,.19);
   block(steel,x,.2,z,.45,.4,.45)
 }
 for(let n=0;n<=4;n++){
   const y=2.8+2*n;
   for(const x of [.85,5.65]){
     block(chalk,x,y,-2.52,.19,.18,3.2);
     if(n<4)rod(chalk,[x,y,n%2?-4.06:-.97],[x,y+2,n%2?-.97:-4.06],.073)
   }
   for(const z of [-4.06,-.97]){
     block(chalk,3.25,y,z,4.9,.18,.18);
     if(n<4)for(const side of [-1,1])rod(chalk,[3.25+side*2.4,y,z],[3.25,y+2,z],.067)
   }
 }
 for(const z of [-3.55,-1.5]){
   block(orange,3.25,0,z,4.56,.19,.17,lower);
   block(zinc,3.25,10.28,z,4.56,.2,.17);
 }
 for(let j=0;j<4;j++){
   const x=1.64+j*1.04;
   rod(wheel,[x,0,-3.64],[x,0,-1.4],.26,lower);
   rod(wheel,[x+.52,10.28,-3.64],[x+.52,10.28,-1.4],.26);
   for(const side of [-1,1])reeves.push(block(rubber,x+.26*side,6,-2.52,.038,1,1.4))
 }
 for(const z of [-4.1,-.89]){
   for(let n=0;n<6;n++)block(orange,.85+.96*n,11.25,z,.05,1,.05);
   block(orange,3.25,11.75,z,4.85,.059,.059)
 }
 sign('RETURN   /   01',3.25,9.74,-.84,4.68,.73);
 const spoilTurn=block(wet,9,1.36,-4,1.1,.19,4);
 // Screen and dewatering unit. The pipe carries separated water to the two tanks.
 for(const x of [6.5,11.5])for(const z of [-11,-6])block(steel,x,2.15,z,.3,4.3,.3);
 block(steel,9,1.58,-8.5,5.7,.56,5.7);
 for(let i=0;i<12;i++)block(i%2?deck:chalk,9,2.07,-11+i*.45,5.6,.19,.36);
 for(const x of [6.1,11.9])block(orange,x,2.42,-8.5,.21,1.2,5.82);
 for(const z of [-11.4,-5.6])block(orange,9,2.42,z,6,.8,.19);
 sign('01   SCREEN',9,2.48,-5.48,5.6,.86);
 for(const x of [-4,1.7]){
   drum(blue,x,1.57,-10,2.54,3.14);
   drum(aqua,x,3.15,-10,2.32,.06);
   for(const h of [.27,2.85])drum(chalk,x,h,-10,2.57,.09)
 }
 rod(aqua,[-4,3.55,-10],[7.5,3.55,-10],.19);
 for(const x of [-4,1.7,7.5])rod(aqua,[x,3.55,-10],[x,2.2,-10],.19);
 sign('WATER',-1,.07,-5.92,6,1.38,true);
 // Two high-level branches keep excess material away from the lining conveyor.
 for(const [x,z,label,col] of [[6.9,9,'RESIDUE',copper],[12.4,9,'SURPLUS',orange]]){
   belt(x,-7,x,z,5.1,1.08,col);
   rod(col,[x,2,-8],[x,5,-7],.38);
   block(slate,x,.25,10,5.16,.5,8);
   for(const side of [-1,1])block(chalk,x+2.48*side,1.16,10,.19,2.3,8);
   block(chalk,x,1.16,6,.18+4.98,2.3,.2);
   sign(label,x,.07,15.2,4.82,.93,true);
 }
 const piles=[6.9,12.4].map((x,i)=>{
    const o=add(root,cube,i?sand:reject,x,.5,10.1);o.scale.set(4.77,1.8,7.8);return o
 });
 // Recovered feed moves a few metres from the screen to one mixer.
 belt(11.6,-9,17.5,-9,3.6,1.32,mint);
 for(let i=0;i<2;i++){
   const x=16+i*4.1;
   for(const a of [-1,1])for(const b of [-1,1])block(steel,x+a,1.6,-13+b,.19,3.2,.19);
   add(root,new T.CylinderGeometry(1.72,.28,1.66,32),chalk,x,2.66,-13);
   drum(chalk,x,6.46,-13,1.72,6);
   drum(i?blue:mint,x,8,-13,1.735,1.32);
   for(const y of [3.53,5,6.5,9.42])drum(steel,x,y,-13,1.74,.065);
   drum(steel,x,9.59,-13,.5,.28);
   for(const dx of [-.26,.26])rod(orange,[x+dx,.14,-11.2],[x+dx,9.6,-11.2],.04);
   for(let j=0;j<26;j++)rod(orange,[x-.26,.22+j*.36,-11.2],[x+.26,.22+j*.36,-11.2],.031);
   rod(steel,[x,2.2,-13],[18,4,-6],.18)
 }
 drum(steel,18,2,-6,1.76,3.69);drum(mint,18,3.98,-6,1.82,.36);
 const rotor=group(18,4.24,-6);
 for(let i=0;i<3;i++)block(chalk,0,0,0,3.28,.16,.17,rotor).rotation.y=PI*i/3;
 sign('02   MIX',18,2.5,-4.19,4.5,.86);
 // Fixed feed manifold with drops at each mould bank.
 rod(mint,[18,1,-6],[20,1,-6],.18);
 rod(mint,[20,1,-6],[20,.18,-3.34],.17);rod(mint,[20,.18,-3.34],[20,.18,3.34],.17);
 rod(mint,[20,.18,-3.34],[end,.18,-3.34],.14);
 rod(mint,[20,.18,3.34],[end,.18,3.34],.14);
 const pitch=p.mouldPitch,run=p.rows,berthLength=Math.max(1.4,p.width+.2);
 const io=(bay,i)=>{
   const [x,z]=beds[bay];
   return [x-2.7+Math.floor(i/run)*2.7,z+(i%run-(run-1)/2)*pitch]
 };
 const rust=mat(0xb4432c),azure=mat(0x135486),roller=mat(0xced7d7,.62);
 const cured=geom.material(),wetCast=geom.material(0x969993),green=geom.material(0xc9c7bd);
 // Each mould matches its own liner. The steel cradle stays behind when the piece is lifted.
 const R=d.outer/2;
 const casts=beds.map(([xx,zz],bay)=>{
   const row=[];
   for(let i=0;i<3;i++){
     const x=xx-2.7+i*2.7;
     for(const side of [-1,1])block(steel,x+.84*side,.13,zz,.14,.26,10);
     for(let j=0;j<run;j++){
       const index=i*run+j;
       if(index>=p.beds*p.pieces)continue;
       const part=p.parts[index%p.pieces],col=part.type==='A'?rust:azure;
       const z=io(bay,index)[1],half=R*Math.sin(part.half),rise=R*(1-Math.cos(part.half));
       block(col,x,.28,z,2.52,.22,pitch-.08);
       for(const side of [-1,1]){
         block(col,x+side*(half+.035),.385+rise/2,z,.092,rise+.17,pitch-.10);
         for(const v of [.17-pitch/2,pitch/2-.17])block(zinc,x+side*(half+.037),.46+rise,z+v,.14,.12,.094);
         for(let f=0;f<4;f++){
           const w=half/4,offset=(f+.5)*w,ang=Math.asin(offset/R);
           block(col,x+offset*side,.435+R*(1-Math.cos(ang)),z,w/Math.cos(ang)+.01,.11,pitch-.10).rotation.z=ang*side
         }
       }
       row.push(add(root,geom.make(part,false,false),cured,x,.49+R,z))
     }
     rod(mint,[x,.18,3.34*Math.sign(zz)],[x,.18,4.5*Math.sign(zz)],.066);
     if(d.linerTrial){
       const z=Math.sign(zz)*2.35;
       block(steel,x,.49,z,2.48,.96,berthLength);
       const count=Math.floor(berthLength/.18);
       for(let k=0;k<count;k++){
         const u=z+(k-(count-1)/2)*(berthLength-.20)/(count-1);
         rod(roller,[x-1.2,.93,u],[x+1.2,.93,u],.08)
       }
       for(const side of [-1,1])block(orange,x+1.24*side,.88,z,.075,.31,berthLength)
     }
   }
   sign('MOULDS   /   '+String(bay+1).padStart(2,'0'),xx,.08,Math.sign(zz)*15.15,7.2,1.22,true);
   return row
 });
 // Weathered concrete slab joints, edge lines, and a braced return truss.
 for(let x=-7;x<width-8;x+=5)block(zinc,x,.004,0,.026,.008,33);
 for(let z=-15;z<=15;z+=5)block(zinc,centre,.004,z,width,.008,.028);
 for(const x of [6.9,12.4])for(const side of [-.57,.57]){
   const u=x+side;
   rod(steel,[u,4.22,-7],[u,4.22,9],.061);
   for(let i=0;i<16;i++)rod(zinc,[u,i%2?4.22:5,i-7],[u,i%2?5:4.22,i-6],.05)
 }
 for(const x of [16,20.1]){
   for(let i=0;i<4;i++){
     const a=i*PI/2,b=a+PI/2;
     rod(zinc,[x+Math.cos(a)*1.41,.23,-13+Math.sin(a)*1.41],[x+Math.cos(b)*1.41,3.28,-13+Math.sin(b)*1.41],.067)
   }
   const rail=add(root,new T.TorusGeometry(1.6,.045,6,36),orange,x,10.22,-13);
   rail.rotation.x=PI/2;
   for(let i=0;i<12;i++)rod(orange,[x+1.6*Math.cos(i*PI/6),9.44,-13+1.6*Math.sin(i*PI/6)],[x+1.6*Math.cos(i*PI/6),10.22,-13+1.6*Math.sin(i*PI/6)],.031)
 }
 const railLength=end-20;
 for(const z of [-16.1,16.1]){
   for(let x=21;x<=end;x+=5)block(steel,x,2.9,z,.25,5.8,.25);
   block(steel,20+railLength/2,5.75,z,railLength,.4,.35);
   block(orange,20+railLength/2,6,z,railLength,.1,.33)
 }
 const bridge=group(27,6.24,0);
 for(const x of [-.47,.47])block(orange,x,0,0,.28,.52,33,bridge);
 const hoist=block(steel,0,.32,0,1.49,.54,1.28,bridge);
 const cables=[-.21,.21].map(x=>drum(black,x,0,0,.038,1,bridge));
 const fork=block(mint,0,0,0,.57,.24,.45,bridge);
 const stock=Array.from({length:d.linerTrial?p.slots:d.bays},()=>{
   const g=group(0,0,0);
   const pieces=p.parts.map((part,i)=>add(g,geom.make(part,true,false),cured,0,i*(p.thickness+.04),0));
   return {g,pieces}
 });
 batchStatic(T,root,[...casts.flat(),spoil,...slats,...piles,...reeves,spoilTurn]);
 const ease=v=>{const x=Math.max(0,Math.min(1,v));return x*x*(3-2*x)};
 return s=>{
   const {plan:p,d,t}=s,k=p.pieces,jobs=s.active;
   const mix=jobs.find(j=>j.stage==='mix');
   rotor.rotation.y=mix?progress(mix,t,d)*Math.PI*12:0;
   for(const row of casts)for(const o of row)o.visible=false;
   const berth=(bay,slot)=>d.linerTrial?stockPoint(bay,slot):[beds[bay][0],0];
   const [prevX,prevZ]=berth(s.bridgeBay??0,s.bridgeSlot??1);
   let cx=prevX,cz=prevZ,cy=4.35;
   for(const j of jobs){
     if(!['mix','cure','ready','load'].includes(j.stage))continue;
     const n=progress(j,t,d)*k;
     for(let a=0;a<k;a++){
       const i=j.bed*k+a,o=casts[j.bay][i],[x,z]=io(j.bay,i);
       o.visible=true;o.position.set(x,.49+R,z);
       o.material=j.stage==='mix'?wetCast:j.stage==='cure'?green:cured;
       o.scale.z=j.stage==='mix'?Math.min(1,Math.max(0,n-a)):1;
       if(!o.scale.z)o.visible=false;
       if(j.stage!=='load')continue;
       const [x0,z0]=berth(j.buffer??j.bay,j.slot);
       const stage=n-a,deck=1.01+a*(p.thickness+.04);
       if(stage>=1){o.position.set(x0,deck+R,z0);continue}
       if(stage<0)continue;
       const travel=ease((stage-.4)/.3),reach=ease(stage/.19);
       const lift=ease((stage-.25)/.14),drop=ease((stage-.71)/.19);
       const h=.49+2.65*lift-(3.14-deck)*drop;
       const [start,sz]=a?[x0,z0]:berth(j.from??0,j.fromSlot??1);
       cx=start+(x-start)*reach+(x0-x)*travel;cz=sz+(z-sz)*reach+(z0-z)*travel;
       cy=h+p.thickness+.12;
       cy+=(4.35-cy)*(1-ease((stage-.17)/.08)+ease((stage-.9)/.1));
       if(stage>.25)o.position.set(cx,h+R,cz)
     }
   }
   bridge.position.x=cx;hoist.position.z=cz;
   fork.position.set(0,cy-6.24,cz);
   cables.forEach(wire=>{wire.position.y=(cy-6.24)/2;wire.position.z=cz;wire.scale.y=6.24-cy});
   let count=0;
   for(const j of jobs){
     if(!['waiting','seal','stock','feed','staged','out'].includes(j.stage))continue;
     const [x,z]=berth(j.buffer??j.bay,j.slot);
     const moved=j.stage==='out'?progress(j,t,d)*j.distance:0;
     if(moved>x+3.8)continue;
     const {g,pieces}=stock[count++];
     g.visible=true;
     const sealed=j.stage==='waiting'?0:j.stage==='seal'?Math.floor(k*progress(j,t,d)):k;
     pieces.forEach((o,i)=>{o.geometry=geom.make(p.parts[i],i<sealed,false)});
     const lateral=j.stage==='feed'?1-progress(j,t,d):['out','staged'].includes(j.stage)?0:1;
     g.position.set(Math.max(0,x-moved),1.01+R-Math.max(0,moved-x),z*lateral)
   }
   for(;count<stock.length;count++)stock[count].g.visible=false;
   spoil.visible=s.pendingSpoil.some(j=>t>=j.first&&t<j.arrival);
   spoilTurn.visible=spoil.visible;
   const {lift}=cassette(ledger(s).excavated/d.machines);
   lower.position.y=3.28+lift;
   for(const strip of reeves){
     strip.position.y=(10.28+lower.position.y)/2;strip.scale.y=10.28-lower.position.y
   }
   slats.forEach((o,i)=>{o.visible=spoil.visible;o.position.x=2.5+((i*.8+work(t,d)*60*d.outSpeed)%6.4)});
   const a=ledger(s);
   for(const [i,stock] of [a.reject,a.surplus].entries()){
     const o=piles[i];o.visible=stock>1e-7&&d.bulk>0;
     // Show only the fraction held in this bunker. Overflow is an unallocated requirement.
     if(o.visible){o.scale.y=1.8*Math.min(1,stock/(d.bulk*binVolume));o.position.y=.5+o.scale.y/2}
   }
 }
}
// Batch fixed geometry before replicating bays. Animated parts stay independent.
function batchStatic(T,root,skip){
 const sets=new Map();
 for(const m of [...root.children]){
   if(!m.isMesh||skip.includes(m))continue;
   const key=m.geometry.uuid+m.material.uuid;
   if(!sets.has(key))sets.set(key,[]);
   sets.get(key).push(m)
 }
 for(const group of sets.values()){
   if(group.length<2)continue;
   const o=new T.InstancedMesh(group[0].geometry,group[0].material,group.length);
   o.castShadow=o.receiveShadow=true;
   group.forEach((m,i)=>{m.updateMatrix();o.setMatrixAt(i,m.matrix);root.remove(m)});
   root.add(o)
 }
}
export function face(T,root,kit,d,p){
 const R=d.outer/2,k=p.pieces,steel=new T.MeshStandardMaterial({color:0x38515b});
 const grey=kit.material(),fresh=kit.material(0xbceee2),orange=new T.MeshStandardMaterial({color:0xe8982e});
 const sectors=[],incoming=[],waiting=[];
 function piece(part,mat,detail){
   const o=new T.Mesh(kit.make(part,true,detail),mat);o.castShadow=o.receiveShadow=true;root.add(o);return o
 }
 for(let row=0;row<=Math.ceil(8/p.width);row++){
   for(const [i,part] of p.parts.entries()){
     const o=piece(part,row===0?fresh:grey,row<=1);
     o.rotation.z=part.angle+(row%2?Math.PI/2:0);
     o.position.z=-row*p.width;sectors.push(o)
   }
 }
 const rim=new T.Mesh(new T.TorusGeometry(R+.17,.078,10,80),orange);
 rim.position.z=p.width/2;root.add(rim);
 for(const [i,part] of p.parts.entries()){
   incoming.push(piece(part,grey,true));
   const o=piece(part,grey,false);waiting.push(o);
   o.position.set(4,.12+i*(p.thickness+.04),-2.1)
 }
 const stand=new T.Mesh(new T.BoxGeometry(2.7,.22,4.4),steel);stand.position.set(4,-R,-.8);root.add(stand);
 for(let j=0;j<18;j++){
   const bar=new T.Mesh(new T.CylinderGeometry(.07,.07,2.52,10),grey.clone());
   bar.material.vertexColors=false;bar.position.set(4,-R+.05,-2.9+j*.24);bar.rotation.z=Math.PI/2;root.add(bar)
 }
 // A cutaway assembly test rig. A travelling mast positions the socket head
 // in front of the ring. The telescopic wrist reaches back along the bore.
 const zinc=new T.MeshStandardMaterial({color:0xbac9ce,metalness:.46,roughness:.42});
 function box(mat,x,y,z,w,h,l,parent=root){
   const o=new T.Mesh(new T.BoxGeometry(w,h,l),mat);o.position.set(x,y,z);
   o.castShadow=o.receiveShadow=true;parent.add(o);return o
 }
 const top=R+1.32,rail=p.width+1.15;
 for(const x of [-R-.62,5.61]){
   box(steel,x,(top-R-.19)/2,rail,.19,top+R+.19,.22);
   box(zinc,x,-R-.28,rail,.67,.18,.84)
 }
 box(orange,(5-R)/2,top,rail,R+6.54,.24,.28);
 for(const dx of [-1,1])box(steel,dx*(R+.17),-R/2-.17,p.width/2,.16,R+.38,.22);
 box(steel,0,-R-.32,0,2*R+1,.33,1.4);
 const slide=box(steel,0,top,rail,.74,.53,.72);
 const ram=box(zinc,0,0,rail,.15,1,.16);
 const arm=box(steel,0,0,0,.24,.24,1);
 const holder=new T.Group();root.add(holder);
 box(orange,0,0,0,.57,.17,.29,holder);
 box(steel,0,-.125,0,.088,.15,.086,holder);
 for(const side of [-1,1])box(zinc,.218*side,-.112,0,.06,.095,.18,holder);
 const boltTools=[-1,1].map(sign=>box(orange,sign*.25,.055,.18,.12,.13,.24,holder));
 function tool(x,y,z,a,lock){
   slide.position.x=x;
   ram.position.set(x,(top+y)/2,rail);ram.scale.y=top-y;
   arm.position.set(x,y,(rail+z)/2);arm.scale.z=rail-z;
   holder.position.set(x,y,z);holder.rotation.z=a;
   boltTools.forEach((o,i)=>{o.position.x=(i?1:-1)*(.24+.17*lock);o.position.y=.055-.092*lock})
 }
 let last=0,counts=new Map();
 return (s,drive)=>{
   while(last<s.history.length){const j=s.history[last++];counts.set(j.drive,(counts.get(j.drive)||0)+1)}
   waiting.forEach(o=>o.visible=s.active.filter(v=>v.stage==='queue').length>=drive);
   const j=s.active.find(v=>v.drive===drive),done=counts.get(drive)||0;
   const f=j?progress(j,s.t,d)*k:0;
   // The body follows the face. The previous ring keeps its joint orientation after each advance.
   const phase=(done%2)*Math.PI/2;
   sectors.forEach((o,i)=>{
     const row=Math.floor(i/k);
     o.visible=row===0?k-1-i<Math.floor(f):row<=done;
     o.rotation.z=p.parts[i%k].angle+((done-row)%2)*Math.PI/2
   });
   if(!j)tool(3.6,1.4,0,0,0);
   incoming.forEach((o,i)=>{
     // Lift the top piece first. Move it forward clear of the ring, then seat it axially.
     const step=k-i-1;
     o.visible=!!j&&step>=Math.floor(f);
     const t=Math.min(1,Math.max(0,f-step)),ease=v=>{v=Math.min(1,Math.max(0,v));return v*v*(3-2*v)};
     const u=ease((t-.28)/.33),v=ease((t-.16)/.12)-ease((t-.61)/.13);
     const theta=p.parts[i].angle+phase;
     const r=(d.inner+d.outer)/4,a=o.rotation.z=u*Math.atan2(Math.sin(theta),Math.cos(theta));
     const y=.12+i*(p.thickness+.04);
     o.position.set((4-r*Math.sin(a))*(1-u),(y-r+r*Math.cos(a))*(1-u)+.2*v,v*(p.width+.22));
     if(o.visible&&step===Math.floor(f)){
       const contact=d.inner/2-.2;
       const x=o.position.x+contact*Math.sin(a),y=o.position.y-contact*Math.cos(a);
       const reach=ease(t/.16)-ease((t-.87)/.13);
       tool(3.6+(x-3.6)*reach,1.4+(y-1.4)*reach,o.position.z+(1-reach)*(p.width+.38),
         a*reach,ease((t-.74)/.06)-ease((t-.81)/.06))
     }
   })
 }
}
