import {northSite,spine} from './mallon-layout.js?v=2';
import {profile} from './station-profile.js';
import {shedMachine} from './mallon-shed-machine.js';

// Separate, demountable pilot equipment. Coordinates in metres relative to the transfer hub.
export const apron={width:52,depth:34,area:52*34};
export function workshopSite(x,z,bays,regional=false,siteLayout=northSite){
 const {width,height}=spine(bays),w=apron.width/2,h=apron.depth/2;
 for(const sign of [1,-1]){
   const dz=-sign*(height/2+h);
   // One or two banks are narrower than the shed apron. Test the
   // left-aligned position once, still checking the entire rectangle.
   for(let shift=0;shift<=Math.max(0,width-apron.width);shift++){
     const dx=w-8+shift;
     if(regional||siteLayout.fits(x+dx,z+dz,w,h))return {dx,dz,sign}
   }
 }
 return null
}

const slab=.12;
export function inserts(p,r){
 const liner={title:'Liner conveyor',width:2.52,height:Math.max(...p.parts.map((part,i)=>
   i*(p.thickness+.04)+p.thickness+r*(1-Math.cos(part.half)))),length:p.width};
 const load=.17+Math.max(...p.parts.map((part,i)=>
   (i%3)*(p.thickness+.04)+p.thickness+r*(1-Math.cos(part.half))));
 return {
   ...(p.parts.length===6?{carrier:{title:'2 × 3 stacks + empty return',width:2.52,height:load+.38,
     frameTop:load+.45,returnTop:load+.90,returnWidth:.94,length:p.width*2+.54}}:{}),
   empty:{title:'Bare shell'},
   liner,
   twin:{...liner,frameTop:liner.height+.07,title:'Liners + wet return',returnWidth:.94,returnTop:liner.height+.52},
   pod:{title:'Pod',width:profile.trainWidth,height:profile.trainHeight,length:4.5},
   walk:{title:'Pedestrian',width:1.8,height:2.1,length:.7},
   freight:{title:'Freight',width:2.3,height:2.4,length:6},
   utility:{title:'Services',width:2.5,height:1.1,length:1.5}
 }
}
// Conservative rectangular templates, measured from the top face of each insert.
// Margins are radial distances in a straight circular cross-section.
export function gauge(radius,insert,drop){
 if(!insert.width)return null;
 const base=insert.width/2,low=Math.hypot(base,drop+slab);
 const upper=[[base,insert.frameTop??insert.height,'top']];
 if(insert.returnWidth)upper.push([insert.returnWidth/2,insert.returnTop,'wet return']);
 // Each upper corner is level in radial distance with the base at one drop.
 // The last such crossing minimises the largest radius for these stacked gauges.
 let distance=low,edge='base',balanced=0;
 for(const [x,y,name] of upper){
   const high=Math.hypot(x,y-drop);
   if(high>distance){edge=name;distance=high}
   balanced=Math.max(balanced,(x*x-base*base+y*y-slab*slab)/(2*(y+slab)))
 }
 return {margin:radius-distance,edge,balanced}
}

export function workshop(T,parent,site,d,p,kit){
 const pi=Math.PI,r=d.inner/2,R=d.outer/2;
 const options=inserts(p,r);
 const group=(parent,x=0,y=0,z=0)=>{
   const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g
 };
 const root=group(parent,site.dx,0,site.dz);
 const yaw=(site.shopYaw||0)+(site.sign===1?0:pi);
 root.rotation.y=yaw;
 // The apron offset is already in yard axes. Rotate only its local
 // coordinates, applying the same transform to the shell and the section.
 const lane=new T.Vector2(Math.cos(yaw),-Math.sin(yaw));
 const point=(x,z)=>[site.dx+x*lane.x-z*lane.y,site.dz+x*lane.y+z*lane.x];
 const mat=(color,metalness=.13)=>new T.MeshStandardMaterial({color,metalness,roughness:.55,side:T.DoubleSide});
 const steel=mat(0x243f50,.38),iron=mat(0x647986,.48),al=mat(0xc2d4d9,.38),gold=mat(0xffa311),
  white=mat(0xf7f7ee),blue=mat(0x09719c),red=mat(0xc72e24),mint=mat(0x18bca4),
  black=mat(0x182830),paving=mat(0xa8a49a),glass=mat(0x256178,.48);
 const cube=new T.BoxGeometry(),round=new T.CylinderGeometry(1,1,1,48);
 function add(g,geo,m,x,y,z){
   const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;g.add(o);return o
 }
 function block(g,m,x,y,z,w,h,l){
   const o=add(g,cube,m,x,y,z);o.scale.set(w,h,l);return o
 }
 function rod(g,m,a,b,radius){
   const u=new T.Vector3(...a),v=new T.Vector3(...b).sub(u),o=add(g,round,m,...a);
   o.scale.set(radius,v.length(),radius);o.position.addScaledVector(v,.5);
   o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o
 }
 function label(g,name,x,y,z,w,angle=0){
   const c=document.createElement('canvas');c.width=768;c.height=112;
   const ctx=c.getContext('2d');ctx.fillStyle='#102832';ctx.fillRect(0,0,768,112);
   ctx.fillStyle='#ffb328';ctx.fillRect(0,0,22,112);ctx.fillStyle='#fff';
   ctx.font='bold 70px Arial';ctx.textAlign='center';ctx.fillText(name,393,82,702);
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
   const o=add(g,new T.PlaneGeometry(w,w*112/768),new T.MeshBasicMaterial({map}),x,y,z);
   o.rotation.y=angle;o.castShadow=false
 }
 // Repeated fixed details share one draw per material and shape within their moving parent.
 function batch(g){
   for(const geo of [cube,round]){
     const sets=new Map();
     for(const o of g.children)if(o.geometry===geo){
       if(!sets.has(o.material))sets.set(o.material,[]);
       sets.get(o.material).push(o)
     }
     for(const [m,parts] of sets)if(parts.length>=3){
       const mesh=new T.InstancedMesh(geo,m,parts.length);
       parts.forEach((o,i)=>{o.updateMatrix();mesh.setMatrixAt(i,o.matrix);g.remove(o)});
       mesh.castShadow=mesh.receiveShadow=true;g.add(mesh)
     }
   }
 }
 // Four continuous strips around a real opening. The raised rig fills the opening with slab.
 const length=p.width*Math.floor(28/p.width),end=length/2;
 const pad=group(root),plug=group(root),front=group(root);
 function slabPart(g,x,z,w,l){
   block(g,steel,x,-.2,z,w,.3,l);
   block(g,paving,x,-.04,z,w,.08,l)
 }
 slabPart(pad,0,(-7-R)/2,52,27-R);
 slabPart(pad,0,(27+R)/2,52,7-R);
 for(const s of [-1,1])slabPart(s<0?front:pad,s*(26+end)/2,10,26-end,2*R);
 slabPart(plug,0,10,length,2*R);
 batch(pad);
 const floor=group(root,0,0,-6),cover=group(floor);
 floor.name='Parts shop and test lane';cover.name='Fabrication tent';
 block(floor,iron,0,.025,0,42,.05,18);
 for(const s of [-1,1]){
   block(floor,gold,0,.055,s*2.73,41,.01,.1);
   block(cover,white,0,3.3,s*9,42,6.6,.07);
   block(cover,steel,0,.48,s*9.05,42,.88,.08);
   for(let i=-21;i<=21;i+=3){
     block(cover,al,i,3.32,s*8.87,.13,6.64,.13);
     block(floor,steel,i,.14,s*8.85,.43,.2,.3)
   }
 }
 // Ribbed fabric vault, open through both gables for long modules.
 const roof=t=>[0,6.6+4.45*Math.sin(t),9*Math.cos(t)];
 for(let i=0;i<32;i++){
   const [,a,b]=roof(pi*i/32),[,c,e]=roof(pi*(i+1)/32);
   const skin=block(cover,white,0,(a+c)/2,(b+e)/2,42,.06,Math.hypot(c-a,e-b)+.012);
   skin.rotation.x=Math.atan2(c-a,b-e);
   for(let x=-21;x<=21;x+=3)
     rod(cover,al,[x,a,b],[x,c,e],.075)
 }
 label(cover,'01   FABRICATION',-21.08,8.18,0,9,-pi/2);
 block(cover,steel,-20.98,8.18,0,.12,1.5,10);
 // Store, fabrication jigs, drawing office and controls lab all face the same build axis.
 for(let i=0;i<4;i++){
   const x=-15+i*10;
   block(floor,white,x,2.2,-6.62,9.89,4.3,3.96);
   block(floor,steel,x,4.4,-6.62,9.9,.19,4.04);
   label(floor,['01   PARTS','02   MACHINE SHOP','03   DESIGN','04   AUTOMATION'][i],x,3.62,-4.56,7.3);
   block(floor,black,x,1.62,-4.6,9.24,2.99,.11);
   if(i===2){
     for(let k=0;k<6;k++){
       block(floor,glass,x+1.49*(k-2.5),2,-4.49,1.4,1.93,.09);
       block(floor,mint,x+1.49*(k-2.5),1.45,-3.98,.75,.47,.1)
     }
     block(floor,white,x,.96,-3.95,8,.13,.84);
     block(floor,steel,x,.51,-3.95,7.9,.88,.53)
   }else for(let j=-1;j<=1;j++){
     const u=x+3*j;
     if(!i){
       for(let k=0;k<4;k++){
         block(floor,gold,u,.28+k*.7,-4.09,2.89,.08,1);
         for(let b=-1;b<=1;b++)block(floor,[iron,blue,red][(b+k+1)%3],u+b*.88,.57+k*.7,-4.09,.79,.49,.77)
       }
     }else{
       block(floor,blue,u,.65,-4,2.55,1.2,1.25);
       block(floor,al,u,1.29,-4,2.6,.1,1.28);
       block(floor,white,u,2,-4.33,.55,1.9,.44);
       block(floor,gold,u,2.55,-4,.75,.55,1.14);
       rod(floor,steel,[u,1.61,-3.65],[u,2.4,-3.65],.14)
     }
   }
 }
 // The stockroom benches project to z = -3.36. Run the crane just
 // inside them, keeping a clear sight line down the front of the jig.
 const ways=[-3.06,4.97];
 for(const z of ways){
   for(const x of [-18,0,18])block(floor,steel,x,3.675,z,.25,7.25,.25);
   block(floor,steel,0,7.45,z,36.5,.31,.24)
 }
 const bridge=group(floor);
 bridge.name='Assembly hoist';
 block(bridge,gold,0,7.84,(ways[0]+ways[1])/2,.55,.51,ways[1]-ways[0]+.52);
 block(bridge,black,0,7.43,0,.7,.41,1.18);
 for(const z of ways)block(bridge,gold,0,7.75,z,1.25,.28,.58);
 const bar=block(bridge,gold,0,5.42,0,.36,.23,.74);
 bar.name='Hoist spreader';
 const cableBottom=bar.position.y+.115,cableTop=7.43-.205;
 for(const side of [-1,1])block(bridge,steel,0,(cableBottom+cableTop)/2,side*.23,.05,cableTop-cableBottom,.05);

 const machine=shedMachine(T),{axis,radius:unit,groups}=machine;
 floor.add(machine.model);
 block(floor,steel,-10,5.28,-4.76,10,1.57,.14);
 label(floor,'PARTS   /   TEST BENCH',-10,5.28,-4.68,9.9);
 // The workshop has its own long bed. Each moving saddle runs along
 // the top of the bed in the radius units of its assembly.
 const rail=.08;
 block(floor,steel,0,.05+unit*rail/2,0,36,unit*rail,3.24);
 for(const side of [-1,1])block(floor,gold,0,.05+unit*rail/2,side*1.625,36,.06,.01);
 function cradle(i,x,z,w,d,top){
   const jig=groups[i];
   block(jig,iron,x,rail+.019,z,w,.038,d);
   block(jig,red,x,(top+rail+.02)/2,z,w*.67,top-rail-.056,d*.84);
   block(jig,black,x,top-.009,z,w,.018,d)
 }
 cradle(0,.054,0,.126,.71,.24);
 for(const x of [.435,1.237])cradle(1,x,0,.155,.96,.249);
 // Support the transfer outlet on the two upper rail flanges. The
 // trolley wheels run below these flanges.
 block(groups[4],iron,4.56,1.7275,0,.14,.039,.70);
 for(const side of [-1,1]){
   cradle(2,3.202,.15*side,.12,.20,.25378);
   // Pick up the erector just aft of the extended thrust shoes, so the
   // slides stay supported when the slew bearing is separated.
   cradle(3,3.343,.226*side,.064,.10,1.03311);
   cradle(3,3.66,.32*side,.395,.12,.456);
   const z=.6*side;
   block(groups[4],al,8.23,.657,z,8.58,.026,.09);
   block(groups[4],steel,8.23,.613,z,8.58,.062,.045);
   for(let i=0;i<12;i++){
     const x=4.24+i*.72;
     block(groups[4],iron,x,.106,z,.23,.052,.22);
     block(groups[4],steel,x,.357,z,.092,.45,.091);
     block(groups[4],gold,x,.543,side*.648,.08,.031,.005)
   }
 }
 // The full exploded assembly is an inspection overlay only. In the
 // campus view this bench holds components, never a second working TBM.
 const racks=group(floor);racks.name='Fabrication stock';
 for(let i=0;i<6;i++){
   const x=-14+i*5.5;
   block(racks,steel,x,.47,0,4.3,.18,3);
   for(const s of [-1,1]){
     const base=.05+unit*rail;
     block(racks,gold,x,(base+.38)/2,s*1.2,4.24,.38-base,.16);
     block(racks,iron,x,.77,s*1.49,4.24,.54,.08)
   }
   for(let j=-2;j<=2;j++){
     const z=j*.54;
     rod(racks,i%2?al:blue,[x-1.9,.795,z],[x+1.9,.795,z],.235);
     rod(racks,black,[x+1.9,.795,z],[x+1.915,.795,z],.175)
   }
 }
 for(const g of [cover,floor,racks,...groups])batch(g);

 // Open half-tunnel. Local +Z points towards the entrance, along the same
 // axis as the production liner geometry. The dashed arc completes the gauge.
 const bed=group(root,0,R+.34,10);
 bed.rotation.y=-pi/2;
 const shell=new T.Shape();
 shell.absarc(0,0,R,pi,2*pi,false);
 shell.absarc(0,0,r,2*pi,pi,true);shell.closePath();
 const trough=new T.ExtrudeGeometry(shell,{depth:length,bevelEnabled:false,curveSegments:48});
 add(bed,trough,white,0,0,-end);
 const stripe=new T.CylinderGeometry(r-.006,r-.006,p.width*.96,64,1,true,pi/2,pi);
 stripe.rotateX(pi/2);
 // In the XZ plane, +Z rotates to -Y. Use the half facing the invert.
 stripe.rotateZ(pi);
 for(let i=0;i<Math.round(length/p.width);i+=2){
   const z=end-(i+.5)*p.width;
   add(bed,stripe,red,0,0,z);
   for(const sign of [-1,1])block(bed,red,sign*(R+r)/2,.005,z,R-r,.01,p.width*.96)
 }
 const trestles=group(bed),bedding=group(bed),marks=group(bed);
 trestles.name='Raised supports';bedding.name='Ground cradle';
 block(trestles,steel,0,-R-.17,0,2*R+.48,.34,length+.5);
 // Schematic continuous contact below and beside the shell. The near end
 // of each extrusion exposes the layers when the section camera cuts the site.
 function layer(path,m){
   path.closePath();
   add(bedding,new T.ExtrudeGeometry(path,{depth:length,bevelEnabled:false,curveSegments:48}),m,0,0,-end)
 }
 const seat=new T.Shape(),radius=R+.18,extent=R+1.5;
 seat.absarc(0,0,radius,pi,2*pi,false);
 seat.absarc(0,0,R,2*pi,pi,true);
 layer(seat,mat(0xd69c55));
 const backfill=new T.Shape();
 backfill.absarc(0,0,radius,pi,2*pi,false);
 backfill.lineTo(extent,-.081);backfill.lineTo(extent,-radius-.32);
 backfill.lineTo(-extent,-radius-.32);backfill.lineTo(-extent,-.081);
 layer(backfill,mat(0x976849));
 for(const s of [-1,1]){
   block(bedding,al,s*(R+.11),.015,0,.22,.03,length);
   block(bedding,gold,s*(R+.27),.012,0,.08,.024,length);
   block(marks,gold,s*(R+.64),.016,0,.087,.02,length+3);
   for(let i=0;i<=12;i++){
     const z=length*(i/12-.5);
     rod(trestles,iron,[s*(R+.12),-R,z],[s*R*.78,-R*.59,z],.091);
     block(marks,white,s*(R+.95),.01,z,.43,.02,.11)
   }
 }
 for(const x of [-18,18]){
   block(root,steel,x,1.1,5.4,5,2.2,2);
   block(root,white,x,2.25,5.4,5.2,.12,2.15);
   for(let j=-1;j<=1;j++)block(root,glass,x+j*1.5,1.3,6.42,1.26,.83,.08)
 }
 label(root,'02   INSERT LAB',-18,1.91,6.47,4.2);
 batch(root);batch(bed);batch(trestles);batch(marks);
 const gaugeLine=new T.LineDashedMaterial({color:0x173541,dashSize:.18,gapSize:.065});
 const arc=new T.Line(new T.BufferGeometry().setFromPoints(Array.from({length:97},(_,i)=>
   new T.Vector3(r*Math.cos(pi*i/96),r*Math.sin(pi*i/96),end+.025))),gaugeLine);
 arc.computeLineDistances();bed.add(arc);
 const mounts={},frame=new T.LineBasicMaterial({color:0x00ffe1,depthTest:false});
 const grey=kit.material();
 for(const [key,info] of Object.entries(options)){
   if(key==='empty')continue;
   const deck=group(bed),article=group(deck),w=info.width;
   mounts[key]={deck,article};
   const belt=key==='liner'||key==='twin'||key==='carrier';
   block(deck,steel,0,belt?-.11:-slab/2,0,w,belt?.02:slab,length);
   if(belt){
     if(info.returnTop){
       const y=info.returnTop;
       block(deck,iron,0,y-.335,0,.94,.05,length);
       block(deck,black,0,y-.25,0,.88,.1,length);
       block(deck,mat(0x8d5830),0,y-.14,0,.72,.12,length);
       for(const s of [-1,1]){
         block(deck,gold,s*.44,y-.18,0,.06,.36,length);
         for(let k=0;k<10;k++)rod(deck,steel,[s*1.24,0,(k+.5)*length/10-end],[s*1.24,info.height+.05,(k+.5)*length/10-end],.018)
       }
       for(let k=0;k<10;k++){
         const z=(k+.5)*length/10-end;
         block(deck,steel,0,info.height+.05,z,2.52,.04,.05);
         block(deck,iron,0,info.height+.11,z,.75,.1,.08)
       }
     }
     for(const s of [-1,1])block(deck,gold,s*(w/2-.04),-.06,0,.08,.12,length);
     for(let z=-end+.12;z<end;z+=.22)rod(deck,al,[-w/2+.08,-.048,z],[w/2-.08,-.048,z],.048);
     if(key==='carrier'){
       // The lower bed and the upper return hold distinct carriers.
       // Travel moves them in opposite directions. The end lifts are off this rig.
       const back=group(deck),seat=info.height-.17;
       mounts[key].back=back;back.position.y=seat;
       for(const vehicle of [article,back]){
         block(vehicle,steel,0,.085,0,2.24,.12,info.length);
         for(const s of [-1,1]){
           block(vehicle,gold,s*1.11,.115,0,.06,.11,info.length);
           for(const t of [-1,1]){
             const z=t*(info.length/2-.19);
             rod(vehicle,black,[s*.93,.08,z],[s*1.09,.08,z],.08);
             block(vehicle,al,s*.63,.155,t*(p.width+.14)/2,.16,.03,p.width)
           }
         }
       }
       for(const s of [-1,1]){
         block(deck,iron,s*1.13,seat-.06,0,.14,.12,length);
         block(deck,gold,s*1.2,seat+.02,0,.04,.12,length)
       }
       for(let z=-end+.12;z<end;z+=.3)rod(deck,al,[-1.11,seat-.04,z],[1.11,seat-.04,z],.04);
       batch(back)
     }
     for(const [i,part] of p.parts.entries()){
       const pair=key==='carrier',layer=pair?i%3:i;
       add(article,kit.make(part,true,true),grey,0,R+(pair?.17:0)+layer*(p.thickness+.04),pair?(i<3?1:-1)*(p.width+.14)/2:0)
     }
   }else if(key==='pod'){
     block(article,black,0,.16,0,1.92,.32,4.2);
     block(article,white,0,1.4,0,w,2.16,4.46);
     block(article,mint,0,2.51,0,2,.08,4.18);
     for(const s of [-1,1]){
       block(article,glass,0,1.69,2.24*s,1.98,1.13,.02);
       block(article,mint,0,.56,2.24*s,2.1,.19,.02);
       for(const f of [-1,1]){
         block(article,gold,.78*f,.89,2.24*s,.32,.11,.02);
         block(article,glass,1.095*f,1.69,1.06*s,.01,1.13,1.99)
       }
     }
     for(const s of [-1,1])block(deck,gold,(w/2-.06)*s,.003,0,.075,.006,length)
   }else if(key==='freight'){
     block(article,red,0,1.2,0,w-.08,2.4,5.93);
     for(const s of [-1,1]){
       for(let z=-2.86;z<3;z+=.23)block(article,red,s*(w/2-.02),1.2,z,.04,2.33,.085);
       block(article,steel,0,1.2,2.97*s,w,2.4,.06);
       for(const f of [-1,1]){
         block(article,red,f*.55,1.2,2.98*s,1.05,2.26,.04);
         block(article,white,f*.46,1.2,2.994*s,.05,2.2,.012)
       }
     }
   }else if(key==='utility'){
     for(const [x,y,t,m] of [[-.71,.55,.53,blue],[.32,.42,.4,iron],[.98,.26,.23,gold],[.98,.79,.23,mint]]){
       const pipe=new T.CylinderGeometry(t,t,length,40,1,true);pipe.rotateX(pi/2);
       add(deck,pipe,m,x,y,0);
       for(let z=-end+.05;z<end;z+=3) add(deck,new T.TorusGeometry(t,.018,8,36),al,x,y,z)
     }
   }else{
     for(const s of [-1,1]){
       rod(deck,gold,[s*.85,1.07,-end],[s*.85,1.07,end],.035);
       for(let z=-end;z<=end;z+=1.55)rod(deck,al,[s*.85,0,z],[s*.85,1.07,z],.027);
       const x=.38*s,z=s*.13;
       add(article,new T.SphereGeometry(.13,16,12),gold,x,1.68,z);
       block(article,s===1?mint:blue,x,1.19,z,.43,.67,.28);
       for(const f of [-1,1])rod(article,steel,[x+f*.13,.85,z],[x+f*.14,.04,z+f*.088],.083)
     }
   }
   batch(deck);batch(article)
 }
 const outline=new T.LineLoop(new T.BufferGeometry().setFromPoints([
   new T.Vector3(-.5,0,0),new T.Vector3(.5,0,0),new T.Vector3(.5,1,0),new T.Vector3(-.5,1,0)
 ]),frame);
 outline.renderOrder=8;bed.add(outline);
 const returnOutline=outline.clone();bed.add(returnOutline);
 // Support the deck from the lowest point of the invert.
 const supports=Array.from({length:11},(_,i)=>block(bed,iron,0,0,(i-5)*length/11,.17,1,.2));
 const [cx,cz]=point(0,10);
 return {
   options,length,point,
   opening:{x:cx,z:cz,halfLength:end,radius:R,axis:lane},
   clip(sx,sz){
     return new T.Plane(new T.Vector3(lane.x,0,lane.y),end+.045-(sx+cx)*lane.x-(sz+cz)*lane.y)
   },
   camera(key){
     const [x,y,z,angle,tilt,extent]=this.cameras[key];
     const [dx,dz]=point(x,z);
     return [dx,y,dz,angle+yaw,tilt,extent]
   },
   // Local view presets rotate with the apron if the opposite edge is used.
   cameras:{
     shed:[-1.8,2.3,-6,-.54,.42,24.5],
     tent:[-2,4,-6,-1.07,.43,38],
     cutter:[machine.pose(0,0).cutter,axis,-6,-1.34,.22,7.6],
     test:[-2,R*.7,10,-.78,.34,20],
     section:[-end,R+.34,10,-pi/2,0,Math.max(5,3.4*R)]
   },
   pose(view,separate,roof,insert,drop,travel,station=2,inGround=false){
     const section=view==='section',test=section||view==='test',shop=['shed','cutter'].includes(view);
     cover.visible=shop?roof:view!=='yard';
     machine.model.visible=shop;racks.visible=!shop;
     front.visible=!(section&&inGround);
     trestles.visible=plug.visible=!inGround;bedding.visible=inGround;
     bed.position.y=inGround?0:R+.34;
     marks.position.y=-bed.position.y;
     this.cameras.section[1]=bed.position.y-(inGround?.27:0);
     this.cameras.section[5]=Math.max(5,(inGround?4.6:3.9)*R);
     this.cameras.test[1]=inGround?-.45:R*.7;
     this.cameras.test[4]=inGround?.57:.34;
     this.cameras.test[5]=inGround?23:20;
     const pose=machine.pose(shop?separate:0,station);
     bridge.position.x=pose.hoist;
     this.cameras.cutter[0]=pose.cutter;
     this.machineLabel='Inspection model · '+machine.model.name+' · '+pose.length.toFixed(1)+' m';
     arc.visible=test;
     for(const [key,{deck,article}] of Object.entries(mounts)){
       deck.visible=key===insert&&(key!=='walk'||test);deck.position.y=-drop;
       article.position.z=(.5-travel)*(length-options[key].length);
       if(mounts[key].back)mounts[key].back.position.z=-article.position.z
     }
     const info=options[insert],result=gauge(r,info,drop);
     outline.visible=!!result&&test;
     for(const leg of supports){
       leg.visible=!!result&&drop+slab<r;
       leg.position.y=-(r+drop+slab)/2;
       leg.scale.y=Math.max(.001,r-drop-slab)
     }
     returnOutline.visible=test&&!!info.returnTop;
     if(returnOutline.visible){
       returnOutline.scale.set(info.returnWidth,.36,1);
       returnOutline.position.set(0,info.returnTop-.36-drop,end+.03)
     }
     if(result){
       outline.position.set(0,-drop-slab,end+.03);
       outline.scale.set(info.width,(info.frameTop??info.height)+slab,1);
       frame.color.set(result.margin<0?0xff5229:0x00ffe1)
     }
     return result
   }
 }
}
