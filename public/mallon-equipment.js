import {stockPoint,cassette} from "./mallon-production.js";
import {batchCount,berthOffset,entry,loadingPose,loadOrder,saddlePitch} from './mallon-loading.js';
import {stackPitch} from './mallon-stacks.js';
import {spine} from './mallon-layout.js';
import {progress,work,ledger,binVolume} from './mallon-production.js';
// Temporary equipment only. All dimensions are trial metres on a removable deck.
// "casting" keeps the mixer, moulds, gantry, roller beds and trolley lane for a
// yard that already washes its sand elsewhere. "mirror" says the caller has
// flipped the plant along Z, so signs still read the right way round.
export function equipment(T,root,workshop=false,geom,d,p,bay,{casting=false,mirror=false}={}){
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
   if(typeof document==='undefined')return;
   const c=document.createElement('canvas');c.width=768;c.height=128;
   const p=c.getContext('2d');p.fillStyle='#102934';p.fillRect(0,0,768,128);
   p.fillStyle='#ffbd4c';p.fillRect(0,0,13,128);p.fillStyle='#fffbea';
   p.font='bold 76px Arial';p.textAlign='center';p.fillText(title,384,92,708);
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
   const o=add(root,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}),x,y,z);
   o.castShadow=false;if(flat)o.rotation.x=-PI/2;
   if(mirror)o.scale[flat?'y':'x']=-1;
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
 const {beds,width:fullWidth}=spine(d.bays),width=casting?fullWidth-1:fullWidth,centre=width/2-8,single=casting&&d.bays===1;
 const bays=batchCount(p),spacing=saddlePitch(p),layers=stackPitch(p),order=loadOrder(p);
 const rackEnd=berthOffset(p,bays-1)+Math.max(.49,p.chord/2)+.018;
 // Leave the entire moving envelope clear of moulds and bridge posts,
 // even when a custom split requires more than two trolley bays.
 const extra=Math.max(0,rackEnd+.06-(11.14-p.rows*p.mouldPitch/2));
 if(extra)for(const bed of beds)bed[1]+=Math.sign(bed[1])*extra;
 const runway=16.1+extra;
 const slate=mat(0x465862),aqua=mat(0x3ebce8),reject=mat(0x754431),wet=mat(0x936237);
 // One transfer shaft, one separator and a single stream of prepared sand.
 // A lone mould bank needs only its own side of the slab and gantry.
 const inner=single?3.2:runway;
 if(casting){
   const near=single?3.4:17.4,depth=17.4+near,mid=(near-17.4)/2,length=width-21;
   block(steel,13+length/2,-.24,mid,length,.38,depth);block(deck,13+length/2,-.045,mid,length-.18,.09,depth-.2)
 }else{
 block(steel,centre,-.24,0,width,.38,44);
 block(deck,centre,-.045,0,width-.18,.09,43.8);
 }
 const serviceRoad=mat(0x686c6b,.02),joint=mat(0x454a49,.02);
 if(!casting)for(const side of [-1,1]){
   const z=side*19.2;
   block(serviceRoad,centre,.017,z,width,.034,5.2);
   for(let x=-3;x<width-8;x+=5)block(joint,x,.035,z,.024,.002,5.2);
   block(steel,centre,.045,side*16.5,width,.09,.15)
 }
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
 // The running slab meets the outside apron at x = −8. Leave the
 // transverse roller beds clear on both sides of the vehicle.
 const floor=.173,apron=mat(0xb1ada1,.01);
 apron.roughness=.88;
 block(apron,centre,floor/2,0,width,floor,2.48).name='Factory EV apron';
 // Open dispatch gate. A gauge arch checks the load at the roller end,
 // while the driver can see both stacks on their way to the launch shed.
 for(const side of [-1,1]){
   block(slate,-2.8,.24,side*1.64,10.32,.48,.14);
   block(orange,-2.8,.49,side*1.64,10.32,.025,.14);
   for(const x of [-7.76,2.34])block(steel,x,1.23,side*1.69,.18,2.46,.18);
   block(steel,-7.76,3.19,side*1.69,.18,1.46,.18)
 }
 block(orange,-7.76,3.96,0,.22,.32,3.56);
 const ring=add(root,new T.TorusGeometry(1.69,.092,8,36,PI),orange,2.34,2.46,0);
 ring.rotation.y=PI/2;
 if(!casting)sign('EV DISPATCH    ←',0,.07,4.55,8.5,1.44,true);
 sign('LINING    ←',15,.07,2.28,7,1.29,true);
 // The return belts, screen, water tanks and waste bays belong to a yard that
 // washes its own sand here. Later code animates these, so keep empty stand-ins.
 let spoil,slats=[],spoilTurn,reeves=[],lower,piles=[];
 const zinc=mat(0x8f9ea1);
 if(casting){
   lower=group(0,0,0);spoil=group(0,0,0);spoilTurn=group(0,0,0);
   for(const g of [lower,spoil,spoilTurn])g.visible=false
 }else{
 belt(0,-3,9,-3,1.22,1.48,orange);
 belt(9,-3,9,-7,1.22,1.48,orange);
 spoil=block(wet,5.6,1.34,-3,6.6,.22,1.1);
 slats=Array.from({length:8},()=>block(sand,0,1.46,-3,.13,.04,1));
 // Vertical return-belt cassette sits beside the collar. The loaded strand
 // continues to the screen. Only clean return belt runs through the take-up.
 lower=group(0,0,0);const wheel=mat(0x263137);
 for(const x of [.85,5.65])for(const z of [-5.06,-1.97]){
   block(chalk,x,5.65,z,.19,11.3,.19);
   block(steel,x,.2,z,.45,.4,.45)
 }
 for(let n=0;n<=4;n++){
   const y=2.8+2*n;
   for(const x of [.85,5.65]){
     block(chalk,x,y,-3.52,.19,.18,3.2);
     if(n<4)rod(chalk,[x,y,n%2?-5.06:-1.97],[x,y+2,n%2?-1.97:-5.06],.073)
   }
   for(const z of [-5.06,-1.97]){
     block(chalk,3.25,y,z,4.9,.18,.18);
     if(n<4)for(const side of [-1,1])rod(chalk,[3.25+side*2.4,y,z],[3.25,y+2,z],.067)
   }
 }
 for(const z of [-4.55,-2.5]){
   block(orange,3.25,0,z,4.56,.19,.17,lower);
   block(zinc,3.25,10.28,z,4.56,.2,.17);
 }
 for(let j=0;j<4;j++){
   const x=1.64+j*1.04;
   rod(wheel,[x,0,-4.64],[x,0,-2.4],.26,lower);
   rod(wheel,[x+.52,10.28,-4.64],[x+.52,10.28,-2.4],.26);
   for(const side of [-1,1])reeves.push(block(rubber,x+.26*side,6,-3.52,.038,1,1.4))
 }
 for(const z of [-5.1,-1.89]){
   for(let n=0;n<6;n++)block(orange,.85+.96*n,11.25,z,.05,1,.05);
   block(orange,3.25,11.75,z,4.85,.059,.059)
 }
 sign('RETURN   /   01',3.25,9.74,-1.84,4.68,.73);
 spoilTurn=block(wet,9,1.36,-4.5,1.1,.19,3);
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
 piles=[6.9,12.4].map((x,i)=>{
    const o=add(root,cube,i?sand:reject,x,.5,10.1);o.scale.set(4.77,1.8,7.8);return o
 });
 }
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
 rod(mint,[20,1,-6],[20,.18,-6.3],.17);
 // The cross-feed runs beneath the concrete apron.
 if(!single)rod(mint,[20,-.24,-6.3],[20,-.24,6.3],.12);
 for(const z of single?[-6.3]:[-6.3,6.3])rod(mint,[20,-.24,z],[20,.18,z],.12);
 rod(mint,[20,.18,-6.3],[end,.18,-6.3],.14);
 if(!single)rod(mint,[20,.18,6.3],[end,.18,6.3],.14);
 const pitch=p.mouldPitch,run=p.rows;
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
     rod(mint,[x,.18,6.3*Math.sign(zz)],[x,.18,(Math.abs(zz)-4.8)*Math.sign(zz)],.066);
     if(d.linerTrial||i===1){
       const near=1.265,len=rackEnd-near,s=Math.sign(zz),cz=s*(near+len/2);
       const span=p.width+.098;
       block(steel,x,.67,cz,span,.35,len);
       for(const v of [near+.3,rackEnd-.3])block(slate,x,.26,s*v,span*.85,.52,.23);
       for(const side of [-1,1])block(orange,x+side*span/2,.81,cz,.038,.13,len);
       const count=Math.ceil(len/.19);
       for(let j=0;j<count;j++){
         const u=s*(near+(j+.5)*len/count);
         rod(roller,[x-span/2,.913,u],[x+span/2,.913,u],.067)
       }
     }
   }
   sign('MOULDS   /   '+String(bay+1).padStart(2,'0'),xx,.08,Math.sign(zz)*15.15,7.2,1.22,true);
   return row
 });
 // Weathered concrete slab joints, edge lines, and a braced return truss.
 if(!casting){
 for(let x=-7;x<width-8;x+=5)block(zinc,x,.004,0,.026,.008,33);
 for(let z=-15;z<=15;z+=5)block(zinc,centre,.004,z,width,.008,.028);
 }
 if(!casting)for(const x of [6.9,12.4])for(const side of [-.57,.57]){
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
 for(const z of [-runway,inner]){
   for(let x=21;x<=end;x+=5)block(steel,x,2.9,z,.25,5.8,.25);
   block(steel,20+railLength/2,5.75,z,railLength,.4,.35);
   block(orange,20+railLength/2,6,z,railLength,.1,.33)
 }
 const bridge=group(27,6.24,0);
 for(const x of [-.47,.47])block(orange,x,0,(inner-runway)/2,.28,.52,runway+inner+.8,bridge);
 const hoist=block(steel,0,.32,0,1.49,.54,1.28,bridge);
 const cables=[-.21,.21].map(x=>drum(black,x,0,0,.038,1,bridge));
 // The shaft turns the head only once the concrete is above its mould.
 const fork=group(0,0,0);
 const crosshead=block(mint,0,0,0,.55,.12,.18,bridge);
 drum(steel,0,.135,0,.085,.094,fork);
 drum(steel,0,.05,0,.095,.08,fork);
 drum(rubber,0,.005,0,.085,.01,fork);
 const wheels=[],cart=group(0,0,0),rear=(bays-1)*spacing,carLength=bays*spacing-.02;
 cart.name='Tunnel trolley';
 block(steel,rear/2,.55,0,carLength,.19,1.15,cart);
 block(mint,rear/2,.739,0,carLength,.188,2.39,cart);
 for(const side of [-1,1]){
   block(orange,rear/2,.784,side*1.193,carLength,.048,.028,cart);
   for(const z of [-.81,.81])block(side<0?light:rust,rear/2+side*carLength/2,.71,z,.025,.085,.235,cart)
 }
 // Illustrative rubber tyres with rounded shoulders, two tread grooves
 // and inward lean. Set axle height from the tilted contact profile.
 const camber=4*PI/180,up=new T.Vector3(0,1,0);
 const half=[[.17,1],[.18,.967],[.23,.967],[.24,1],[.33,1],[.41,.974],[.49,.895],[.52,.80],[.52,.61]];
 const tread=new T.LatheGeometry([...half.map(([y,r])=>[r,-y]).reverse(),...half.map(([y,r])=>[r,y])]
   .map(([r,y])=>new T.Vector2(r,y)),48);
 const rise=Math.max(...half.map(([y,r])=>r*Math.cos(camber)+y*Math.sin(camber)));
 const r=Math.min(.2,.225*spacing),axle=floor+r*rise;
 function roll(distance,curvature=0){
   // For travel along −X the local velocity at (dx,z) is
   // (−1 + curvature*z, −curvature*dx). Each wheel follows its tangent.
   for(const {mount,side,dx} of wheels){
     mount.rotation.set(PI/2-side*camber,distance/r,0);
     if(curvature){
       const steer=Math.atan2(-curvature*dx,1-curvature*mount.position.z);
       mount.rotateOnWorldAxis(up,steer)
     }
   }
 }
 for(let b=0;b<bays;b++){
   const x=b*spacing;
   for(const side of [-1,1]){
     const u=x+side*spacing*.252;
     rod(steel,[u,axle,-.84],[u,axle,.84],r*.32,cart);
     for(const s of [-1,1]){
       const mount=new T.Group();
       mount.name='EV wheel';mount.position.set(u,axle,s*.84);mount.scale.setScalar(r);cart.add(mount);
       add(mount,tread,rubber,0,0,0).name='Rubber tyre';
       drum(roller,0,0,0,.62,1.04,mount);
       drum(steel,0,s*.535,0,.486,.035,mount);
       drum(zinc,0,s*.594,0,.235,.085,mount);
       block(orange,.37,s*.558,0,.205,.012,.078,mount);
       block(steel,u,(axle+.49)/2,s*.535,r*.9,.49-axle,.088,cart);
       wheels.push({mount,side:s,dx:u-rear/2})
     }
     block(steel,x+side*(spacing/2-.025),.844,0,.04,.092,2.39,cart)
   }
   for(let i=-6;i<=6;i++)rod(roller,[x-spacing/2+.037,.913,i*.184],[x+spacing/2-.037,.913,i*.184],.067,cart)
 }
 roll(0);
 const palletBottom=.98,palletTop=1.065;
 // Each batch travels on a rigid tray. Shelves come under the curved
 // shoulders from the axial ends, outside the overhead pickup path.
 function tray(b){
   const g=group(0,0,0),levels=Math.min(3,p.pieces-3*b);
   g.name='Transfer tray '+(b+1);
   g.userData.fingers=[];
   block(slate,0,(palletTop-palletBottom)/2,0,p.width+.095,palletTop-palletBottom,Math.max(.93,p.chord),g);
   const offset=Math.min(.32,(R-p.thickness)*Math.sin(Math.min(...p.parts.map(p=>p.half)))*.58);
   const foot=Math.min(.034,offset*.14),h=R-Math.sqrt(R*R-(offset-foot/2)**2);
   const gap=layers+h-R+Math.sqrt((R-p.thickness)**2-(offset+foot/2)**2);
   const thick=Math.min(.021,gap*.7);
   for(const side of [-1,1])for(const sign of [-1,1]){
     const z=sign*offset,x=side*(p.width/2+.031);
     const post=(levels-1)*layers+h+.085;
     block(deck,x,post/2,z,.043,post,foot,g);
     for(let l=0;l<levels;l++){
       const pad=l?thick:h;
       if(!l)block(orange,x-side*.046,.085+h-pad/2,z,.095,pad,foot,g);
       else{
         const tab=block(orange,x,.085+h+l*layers-pad/2,z,.052,pad,foot,g);
         g.userData.fingers.push({tab,x,side,l})
       }
     }
   }
   return g
 }
 const stock=Array.from({length:(d.linerTrial?p.slots:1)+1},()=>{
   const trays=Array.from({length:bays},(_,i)=>tray(i));
   const pieces=order.map((part,i)=>{
     const o=add(trays[Math.floor(i/3)],geom.make(p.parts[part],true,false),cured,0,
       palletTop-palletBottom+R+i%3*layers,0);
     o.rotation.y=-PI/2;o.name='Tray segment '+(part+1);return o
   });
   return {trays,pieces}
 });
 batchStatic(T,root,[...casts.flat(),spoil,...slats,...piles,...reeves,spoilTurn]);
 const ease=v=>{const x=Math.max(0,Math.min(1,v));return x*x*(3-2*x)};
 function fill({trays,pieces},lifts,sealed){
   const lifted=Math.floor(lifts);
   pieces.forEach((o,i)=>{
     o.visible=i<lifted;
     o.geometry=geom.make(p.parts[order[i]],i<sealed,false)
   });
   trays.forEach((g,i)=>{
     // Extend the next supports only while the empty hoist is rising.
     for(const {tab,x,side,l} of g.userData.fingers){
       tab.position.x=x-side*.04*ease((lifts-(3*i+l-.095))/.095)
     }
   })
 }
 let ready=false;
 const tick=s=>{
   const {plan:p,d,t}=s,k=p.pieces,jobs=s.active;
   const mix=jobs.find(j=>j.stage==='mix');
   rotor.rotation.y=mix?progress(mix,t,d)*Math.PI*12:0;
   for(const row of casts)for(const o of row)o.visible=false;
   const berth=(bank,slot=1,b=0)=>{
     const [x,z]=stockPoint(bank,slot);
     return [x,Math.sign(z)*berthOffset(p,b)]
   };
   const [prevX,prevZ]=berth(s.bridgeBay??0,s.bridgeSlot??1,bays-1);
   let cx=prevX,cz=prevZ,cy=4.35,turn=0;
   for(const j of jobs){
     if(!['mix','cure','ready','load'].includes(j.stage))continue;
     const n=progress(j,t,d)*k;
     for(let a=0;a<k;a++){
       const index=j.stage==='load'?order[a]:a;
       const i=j.bed*k+index,o=casts[j.bay][i],[x,z]=io(j.bay,i);
       o.visible=true;o.position.set(x,.49+R,z);o.rotation.y=0;
       o.material=j.stage==='mix'?wetCast:j.stage==='cure'?green:cured;
       o.scale.z=j.stage==='mix'?Math.min(1,Math.max(0,n-a)):1;
       if(!o.scale.z)o.visible=false;
       if(j.stage!=='load')continue;
       const b=Math.floor(a/3),[x0,z0]=berth(j.buffer??j.bay,j.slot,b);
       const stage=n-a,level=palletTop+a%3*layers;
       if(stage>=1){o.visible=false;continue}
       if(stage<0)continue;
       const travel=ease((stage-.4)/.3),reach=ease(stage/.16);
       const lift=ease((stage-.25)/.14),drop=ease((stage-.71)/.19);
       const h=.49+2.65*lift-(3.14-level)*drop;
       const [start,sz]=a?berth(j.buffer??j.bay,j.slot,Math.floor((a-1)/3)):berth(j.from??0,j.fromSlot??1,bays-1);
       cx=start+(x-start)*reach+(x0-x)*travel;cz=sz+(z-sz)*reach+(z0-z)*travel;
       cy=h+p.thickness;
       cy+=(4.35-cy)*(1-ease((stage-.17)/.08)+ease((stage-.9)/.1));
       turn=-PI/2*ease((stage-.4)/.3);
       if(stage>.25){o.position.set(cx,h+R,cz);o.rotation.y=turn}
     }
   }
   bridge.position.x=cx;hoist.position.z=cz;
   fork.position.set(cx,cy,cz);fork.rotation.y=turn;
   crosshead.position.set(0,cy+.20-6.24,cz);
   cables.forEach(wire=>{
     const len=6.24-cy-.20;
     wire.position.y=-len/2;wire.position.z=cz;wire.scale.y=len
   });
   // Follow the first pair from the hoist onto the trolley, then keep
   // them available for the replay as the line starts filling new trays.
   ready=s.firstDispatch!=null;
   let count=ready||jobs.some(j=>j.feed!=null)?0:-1;
   cart.visible=false;
   cart.position.set(0,0,0);cart.rotation.y=0;
   for(const g of stock[0].trays){g.visible=false;g.rotation.y=0}
   for(const j of jobs){
     if(!['load','waiting','seal','stock','feed','staged','out'].includes(j.stage))continue;
     const [x,z]=berth(j.buffer??j.bay,j.slot);
     const moved=j.stage==='out'?progress(j,t,d)*j.distance:0;
     if(moved>=x-entry)continue;
     const onEV=j.stage==='out'||(j.stage==='staged'&&j.feed!=null);
     const feeding=j.stage==='feed';
     const cargo=stock[onEV||feeding?0:++count];
     const pose=loadingPose(p,feeding?progress(j,t,d):onEV?1:0,x,Math.sign(z));
     if(feeding||onEV){
       ready||=pose.stacks.every(o=>o.loaded);
       cart.visible=true;cart.position.x=pose.front-moved;
       roll(-cart.position.x)
     }
     const sealed=['load','waiting'].includes(j.stage)?0:j.stage==='seal'?Math.floor(k*progress(j,t,d)):k;
     fill(cargo,j.stage==='load'?k*progress(j,t,d):k,sealed);
     cargo.trays.forEach((g,i)=>{
       const at=pose.stacks[i];g.visible=true;g.position.set(at.x-moved,palletBottom,at.z)
     })
   }
   for(let i=count+1;i<stock.length;i++)for(const g of stock[i].trays)g.visible=false;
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
     const o=piles[i];if(!o)continue;o.visible=stock>1e-7&&d.bulk>0;
     // Show only the fraction held in this bunker. Overflow is an unallocated requirement.
     if(o.visible){o.scale.y=1.8*Math.min(1,stock/(d.bulk*binVolume));o.position.y=.5+o.scale.y/2}
   }
 };
 // Optional replay override after tick(s). The first saddle is the origin.
 // All distances are plant-local metres. Positive yaw steers -X toward +Z.
 // Supply signed rolling distance from entry to keep wheels still on a lift.
 tick.dispatch=(x=entry,z=0,yaw=0,yOffset=0,travelled=entry-x,curvature=0,loaded=true)=>{
   if(!ready)return false;
   if(!cart.visible)fill(stock[0],p.pieces,p.pieces);
   cart.visible=true;
   cart.position.set(x,yOffset,z);cart.rotation.y=yaw;
   roll(travelled-entry,curvature);
   stock[0].trays.forEach((g,i)=>{
     g.visible=loaded;g.rotation.y=yaw;
     g.position.set(i*spacing,palletBottom,0).applyQuaternion(cart.quaternion).add(cart.position)
   });
   return true
 };
 tick.deck=palletBottom;tick.saddle=spacing;
 // Segments change finish as they cure, so hand every finish to the caller.
 tick.finishes=[cured,wetCast,green];
 return tick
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
export {face} from './mallon-face.js';
