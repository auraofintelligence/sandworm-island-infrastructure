import {createHoist} from './section-hoist.js';
import {thrustStations} from './section-thrust.js';
import {linerKit} from './mallon-liners.js';
import {createEV} from './section-ev.js?v=2';
import {joint,track} from './section-path.js';
import {breaks} from './cutterhead-train.js';
import {pieces,portal,pickup,ringOffset,ringWidth,inner} from './section-cycle.js';

// All six sectors keep the same geometry from the deck to the installed ring.
// The pickup mechanism is illustrative. Local X is parallel to the bore.
export function sectionLining(T,mode='nested'){
 const group=new T.Group(),vehicle=new T.Group(),ring=new T.Group(),rotor=new T.Group();
 const carriers=[1,2].map(id=>createEV(T,id));
 group.add(vehicle,ring);ring.add(rotor);
 for(const car of carriers)vehicle.add(car.group);
 vehicle.name='Delivery lane';ring.name='Working ring';rotor.name='Rotary erector';
 const kit=linerKit(T,{inner:2*inner,outer:2},{width:ringWidth,thickness:1-inner});
 const concrete=kit.material(),placed=kit.material(0xd1dcd7),moving=kit.material(0xffcf84);
 const geometry=new Map();
 const load=pieces.map(p=>{
   if(!geometry.has(p.type)){
     const g=kit.make(p,true,true).rotateY(-Math.PI/2).translate(0,1,0);
     geometry.set(p.type,g)
   }
   const o=new T.Mesh(geometry.get(p.type),concrete);
   o.name=p.name;return o
 });
 // Retain the last installed ring at the end of the section. Cut away
 // its two near wall panels optically, keeping the sockets behind the pins.
 const prior=new T.Group(),old=kit.material(0xaabbbf),ghost=kit.material(0xb5d4d6);
 ghost.transparent=true;ghost.depthWrite=false;ghost.opacity=.16;
 prior.name='Previous ring';ring.add(prior);
 for(const p of pieces){
   const sector=new T.Mesh(geometry.get(p.type),p.angle>0&&p.angle<Math.PI?ghost:old);
   sector.name='Previous '+p.name;sector.rotation.x=-p.angle;
   sector.position.set(0,-Math.cos(p.angle),Math.sin(p.angle));prior.add(sector)
 }
 // Separators between layers are omitted once the upper panel is lifted.
 const box=new T.BoxGeometry(),round=new T.CylinderGeometry(1,1,1,20);
 const metal=(color,m=.25)=>new T.MeshStandardMaterial({color,metalness:m,roughness:.45});
 const steel=metal(0x465568),chrome=metal(0xb4cacf,.53),dark=metal(0x182630),
   amber=metal(0xf48a28),red=metal(0xae372a),ivory=metal(0xe8e8d8);
 function add(host,g,m,x,y,z,w=1,h=1,d=1){
   const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(w,h,d);host.add(o);return o
 }
 // Form each separator between the two actual nested curvatures.
 const pads=[-1,1].map(side=>{
   const profile=[];
   const spacing=pieces[1].r-pieces[0].r;
   for(const top of [true,false])for(let j=0;j<=8;j++){
     const z=side*(.21+(top?j:8-j)*.005);
     const y=top?1-Math.sqrt(1-z*z)-.0001:1-spacing-Math.sqrt(inner**2-z*z)+.0001;
     profile.push(new T.Vector2(z,y))
   }
   return new T.ExtrudeGeometry(new T.Shape(profile),{depth:.296,bevelEnabled:false})
     .translate(0,0,-.148).rotateY(-Math.PI/2)
 });
 const packers=pieces.map((p,i)=>i%3===2?[]:pads.map(g=>{
   const pad=add(vehicle,g,dark,p.x,-p.r,0);
   pad.name='Stack separator';return pad
 }));
 const bearing=ringOffset-2.197;
 // Bolt a carriage to the rear face of the slew bearing. The radial ways
 // carry two parallel, fixed-length nested slides either side of the screw.
 const shoe=new T.Group(),slide=new T.Group();
 shoe.name='Pickup shoe';slide.name='Radial carriage';rotor.add(shoe,slide);
 function sleeveSection(w){
   const shape=new T.Shape(),hole=new T.Path();
   for(const [path,r] of [[shape,w/2],[hole,w/2-.004]]){
     path.moveTo(-r,-r);path.lineTo(r,-r);path.lineTo(r,r);path.lineTo(-r,r);path.closePath()
   }
   shape.holes.push(hole);
   return new T.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false}).translate(0,0,-.5).rotateY(Math.PI/2)
 }
 // The sliding shoe runs on the exposed rear face of the rail, clear
 // of its bolts. Keep the drive link underneath the nested sleeves.
 const slides=[],railX=bearing-.057,rootX=railX-.101,span=.372,standoff=.297;
 for(const side of [-1,1]){
   const z=side*.226;
   add(rotor,box,steel,railX,-.386,z,.085,.715,.079);
   add(rotor,box,chrome,railX-.052,-.386,z,.02,.704,.051);
   add(rotor,box,ivory,bearing-.046,-.49,z,.09,.151,.156);
   for(const v of [-1,1])add(rotor,round,dark,bearing-.094,-.49+v*.047,z+side*.066,.010,.008,.010).rotation.z=Math.PI/2;
   add(slide,box,amber,rootX+.0195,0,z,.039,.114,.108);
   for(let i=0;i<5;i++){
     const w=.095-i*.013;
     const sleeve=add(slide,sleeveSection(w),i%2?chrome:steel,0,0,z,span);
     const collar=add(slide,sleeveSection(w+.006),i%2?dark:amber,0,0,z,.018);
     slides.push({i,sleeve,collar})
   }
   add(shoe,box,steel,-standoff/2,.112,z,standoff+.035,.03,.056);
   add(shoe,box,red,-standoff-.011,.149,z,.04,.099,.066);
   add(shoe,round,chrome,-standoff-.011,.149,z+side*.034,.021,.018,.021).rotation.x=Math.PI/2;
   add(shoe,box,ivory,-.022,.098,z,.056,.067,.069);
   add(shoe,box,steel,0,.071,side*.196,.14,.044,.115);
   add(shoe,box,dark,0,.024,side*.093,.193,.028,.061);
   add(shoe,round,ivory,0,.066,side*.083,.016,.036,.016)
 }
 add(shoe,box,amber,0,.048,0,.222,.039,.424);
 add(shoe,box,steel,0,.088,0,.133,.052,.114);
 const pin=add(shoe,round,chrome,0,.009,0,.013,.064,.013);
 pin.name='Threaded centre pin';
 const thread=[];
 for(let i=0;i<=108;i++){
   const a=i*Math.PI/9;
   thread.push(new T.Vector3(.014*Math.cos(a),-.42+i*.84/108,.014*Math.sin(a)))
 }
 const ridge=new T.TubeGeometry(new T.CatmullRomCurve3(thread),108,.0026,6,false);
 const helix=add(shoe,ridge,steel,0,.009,0,1,.064,1);
 const indicator=add(shoe,box,new T.MeshBasicMaterial({color:0x64ffbb}),0,.05,.217,.108,.017,.009);
 function setPose(o,u){
   const pos=track(u);o.position.set(pos.x,pos.y,0);o.rotation.z=pos.angle
 }
 function pose(o,{x,r,angle}){
   o.position.set(x,-r*Math.cos(angle),r*Math.sin(angle));o.rotation.x=-angle
 }
 const axis=new T.Vector3(0,0,1);
 const thrust=thrustStations(T,ring),hoist=createHoist(T,ring);
 function update(s,op,completed,push=mode){
   vehicle.visible=!!op;
   if(op){
     setPose(vehicle,op.u);
     carriers.forEach(({group,roll},j)=>{
       group.visible=j===op.id-1;
       if(group.visible)roll(op.u)
     })
   }
   setPose(ring,s-ringOffset);
   prior.visible=!!op;
   if(op)prior.position.x=portal+(completed-.5)*ringWidth-(s-ringOffset);
   const tool=op?.working?pickup(op.i,op.phase):pickup(0,0);
   // The support belongs to the rigid leading module. During a grade
   // change its chord and the tangent under the hoist are different.
   const nose=joint(s,0,breaks[1]),pitch=nose.angle-ring.rotation.z;
   const reach=ringOffset-breaks[1]/2;
   rotor.position.set(nose.x-ring.position.x,nose.y-ring.position.y,0)
     .applyAxisAngle(axis,-ring.rotation.z);
   rotor.position.x-=reach*Math.cos(pitch);rotor.position.y-=reach*Math.sin(pitch);
   rotor.rotation.set(-tool.angle,0,pitch,'ZXY');
   shoe.position.set(tool.x,-tool.r+1-inner,0);
   slide.position.y=shoe.position.y+.185;
   hoist(tool.hoist);
   const lock=op?.working?Math.max(0,Math.min(1,(op.phase-.486)/.014,(.934-op.phase)/.019)):0;
   pin.position.y=helix.position.y=.036-.027*lock;
   helix.rotation.y=lock*5*Math.PI;
   indicator.visible=op?.inHand&&op.phase>=.5;
   const stroke=(rootX-span+standoff-tool.x)/4;
   for(const {sleeve,collar,i} of slides){
     sleeve.position.x=rootX-span/2-i*stroke;
     collar.position.x=rootX-span+.009-i*stroke
   }
   tool.stroke=thrust(s,op,tool,completed,rotor.position,pitch,push);
   for(const [i,o] of load.entries()){
     o.visible=!!op;
     if(!op)continue;
     const p=pieces[i],fitted=i<op.placed,carried=i>=6-op.onboard;
     const host=carried?vehicle:ring;
     if(o.parent!==host)host.add(o);
     // Look through completed near-side panels while the remaining work
     // takes place behind them. Restore the full wall for ring closure.
     const cutaway=fitted&&op.placed<6&&p.angle>0&&p.angle<Math.PI;
     o.material=carried?concrete:cutaway?ghost:fitted?placed:moving;
     pose(o,carried?{...p,angle:0}:fitted?{x:0,r:1,angle:p.angle}:tool.segment);
     for(const spacer of packers[i])spacer.visible=carried
   }
   return tool
 }
 return {group,update}
}
