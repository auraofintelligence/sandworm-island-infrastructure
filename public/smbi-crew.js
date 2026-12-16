// Right-hand half of a Brisbane paired carriage. Dimensions in mm.
// The fixed tracks stay under root while the whole enclosed cab moves on Z.
import {podParts,wallGuides} from './brisbane-3d.js?v=smbi1';

export function crewPod(T,root,R=1500,L=6700){
 if(!Number.isFinite(R)||R<1350||!Number.isFinite(L)||L<=0)throw RangeError('Invalid crew bore or guide length');
 const p=R-120,f=100,h=Math.sqrt(p*p-f*f),edge=Math.acos(f/p),cx=(p+f)/2;
 const nose=1640,deck=-720;
 const {part,box,band,solid,radial}=podParts(T);
 const pod=radial(root,0);pod.name='Enclosed crew pod';
 const paint=(color,metalness=.12,roughness=.5)=>new T.MeshStandardMaterial({color,metalness,roughness});
 const iron=paint(0x384f5e,.54),steel=paint(0xb7ced6,.58,.32),rubber=paint(0x141f28),gasket=paint(0x0d262f);
 const pearl=paint(0xe3f1ef,.21,.31),teal=paint(0x008688,.33,.32),amber=paint(0xffae24);
 const glass=new T.MeshStandardMaterial({color:0x7ddcef,transparent:true,opacity:.15,roughness:.23,depthWrite:false});
 const light=new T.MeshBasicMaterial({color:0xe6ffff}),red=new T.MeshBasicMaterial({color:0xff5838});
 const {wheels,wheelRadius,sideRailX}=wallGuides(T,root,pod,{
   r:R,p,f,contactAngle:Math.acos((f+90)/p),end:L/2,stations:[-1530,1530]
 },{iron,steel,rubber,amber,gasket});
 pod.userData={length:3600,sideRailX,roll(z){for(const wheel of wheels)wheel.rotation.y=z/wheelRadius}};

 // Wrap the curved side in actual glazing between structural bands.
 // The transparent pieces occupy apertures, with no opaque cylinder behind.
 const body=radial(pod,0);body.name='D shell';
 const sill=Math.asin(-650/p),header=Math.asin(925/p);
 function arc(material,a,b,start=-nose,stop=nose,depth=40){
   return part(body,band(p-depth,p,a,b,stop-start),material,0,0,start);
 }
 const inner=p-40,innerEdge=Math.acos(f/inner);
 function crown(angle,side){
   const s=new T.Shape();
   s.absarc(0,0,p,angle,edge,false);
   s.absarc(0,0,inner,innerEdge,angle,true);s.closePath();
   part(body,solid(s,2*nose),pearl,0,0,-nose).scale.y=side;
 }
 crown(-sill+.13,-1);
 arc(teal,sill-.13,sill-.045);
 arc(gasket,sill-.045,sill);
 arc(gasket,header,header+.04);
 crown(header+.04,1);
 // Each fore/aft roller bracket lands on a solid end pillar.
 for(const [start,stop] of [[-nose,-1460],[-486,-442],[442,486],[1460,nose]]){
   arc(pearl,sill,header,start,stop);
 }
 for(const [start,stop] of [[-1460,-486],[-442,442],[486,1460]]){
   arc(gasket,sill,header,start,start+14);
   arc(glass,sill,header,start+14,stop-14,9).name='Panoramic glazing';
   arc(gasket,sill,header,stop-14,stop);
 }

 // The paired sliding doors meet on the flat face. Recess the glazing and
 // keep the handles inside so even the hardware clears the service half.
 const doorTop=1000;
 const wall=(mat,y0,y1,z0,z1)=>box(body,mat,120,(y0+y1)/2,(z0+z1)/2,40,y1-y0,z1-z0);
 wall(pearl,deck,doorTop,-nose,-470);
 wall(pearl,deck,doorTop,470,nose);
 // Close above and below the doors, including the two tips of the D.
 const lip=new T.Shape();
 lip.moveTo(f,doorTop);lip.lineTo(f,Math.sqrt(inner**2-f**2));
 lip.absarc(0,0,inner,innerEdge,Math.acos(140/inner),true);
 lip.lineTo(140,doorTop);lip.closePath();
 const trim=solid(lip,2*nose);
 part(body,trim,pearl,0,0,-nose);
 part(body,trim,pearl,0,0,-nose).scale.y=-1;
 wall(pearl,-doorTop,deck,-nose,nose);
 for(const sign of [-1,1]){
   const door=radial(body,0);door.name='Closed sliding door';door.scale.z=sign;
   box(door,teal,120,-440,235,40,560,470);
   box(door,teal,120,946,235,40,108,470);
   for(const z of [25,445])box(door,gasket,120,366,z,40,1052,50);
   box(door,glass,120,366,235,14,1052,370).name='Door glass';
   box(door,rubber,141,140,7,2,1720,14);
   box(door,amber,156,175,26,32,315,20);
   box(door,amber,141,-205,235,2,14,454);
   box(body,teal,143,85,sign*1055,6,222,1170);
   box(body,light,157,881,sign*1055,34,23,964);
 }
 const floorWidth=Math.sqrt((p-40)**2-(deck-32)**2)-140;
 box(body,iron,140+floorWidth/2,deck-16,0,floorWidth,32,2*nose).name='Cabin floor';
 for(const z of [-1,1])box(body,amber,174,deck+1,z*235,48,2,470);

 // Taper each end around the chord centre. A single continuous windscreen
 // fills the aperture in the end bulkhead right up to its gasket.
 function profile(scale,base=-h){
   const x=cx*(1-scale),radius=p*scale,a=Math.asin(Math.max(-h,base)/p);
   const s=new T.Shape();s.moveTo(x+scale*f,scale*base);
   s.lineTo(x+radius*Math.cos(a),scale*base);
   s.absarc(x,0,radius,a,edge,false);s.closePath();return s;
 }
 function taper(from,to,z0,z1){
   const points=[],triangles=[],count=81;
   for(const [scale,z] of [[from,z0],[to,z1]]){
     for(let i=0;i<count;i++){
       const a=edge*(i/40-1);
       points.push(cx+(p*Math.cos(a)-cx)*scale,p*Math.sin(a)*scale,z);
     }
   }
   for(let i=0;i<count;i++){
     const j=(i+1)%count;
     triangles.push(i,j,j+count,i,j+count,i+count);
   }
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(points,3));
   g.setIndex(triangles);g.computeVertexNormals();return g;
 }
 for(const sign of [-1,1]){
   const end=radial(body,0);end.scale.z=sign;end.name='Sealed end';
   part(end,taper(1,.986,nose,1690),steel);
   part(end,taper(.986,.915,1690,1760),teal);
   const panel=profile(.915),seal=profile(.832,-465),screen=profile(.765,-435);
   panel.holes.push(seal);seal.holes.push(screen);
   part(end,solid(panel,20),pearl,0,0,1760);
   part(end,solid(seal,20),gasket,0,0,1760);
   part(end,solid(screen,14),glass,0,0,1763).name='Windscreen';
   box(end,teal,cx,-464,1785,.55*(p-f),75,10);
   for(const side of [-1,1]){
     const x=cx+side*.20*(p-f);
     box(end,sign>0?light:red,x,-464,1795,124,34,10);
   }
   for(let i=0;i<3;i++)box(end,iron,cx-60,-590-i*37,1785,265,15,10);
 }

 // Two full-size seated figures face inwards. All fixed dimensions are
 // independent of bore diameter. The toolboxes lock into the seat bases.
 const navy=paint(0x1b354d),orange=paint(0xff6207),yellow=paint(0xffd52e),strap=paint(0x394350);
 const sphere=new T.SphereGeometry(1,20,14),cylinder=new T.CylinderGeometry(1,1,1,16);
 function oval(parent,material,x,y,z,w,d,l){
   const mesh=part(parent,sphere,material,x,y,z);mesh.scale.set(w/2,d/2,l/2);return mesh;
 }
 function rod(parent,material,a,b,radius){
   const start=new T.Vector3(...a),axis=new T.Vector3(...b).sub(start);
   const centre=start.addScaledVector(axis,.5);
   const m=part(parent,cylinder,material,centre.x,centre.y,centre.z);
   m.scale.set(radius,axis.length(),radius);
   m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize());return m;
 }
 for(const dir of [-1,1]){
   const seat=radial(pod,0);seat.position.set(550,0,-dir*1160);seat.scale.z=dir;
   seat.name='Crew station';
   const skin=paint(dir>0?0x9c5535:0xe1a477),helmet=dir>0?yellow:pearl,hiVis=dir>0?orange:yellow;
   box(seat,iron,0,-300,85,546,56,490);
   box(seat,iron,0,-698,85,546,44,490);
   for(const z of [-144,314])box(seat,iron,0,-502,z,540,348,32);
   oval(seat,navy,0,-251,86,539,102,484);
   oval(seat,navy,0,129,-170,478,828,166).rotation.x=-.08;
   oval(seat,navy,0,535,-191,324,235,156);
   // Locking case, hinges, corner protectors and fold-down handle.
   const kit=radial(seat,0);kit.name='Tool case';kit.position.set(0,-507,85);
   box(kit,dir>0?amber:orange,0,-28,0,470,282,404);
   box(kit,gasket,0,120,0,476,14,408);
   box(kit,dir>0?amber:orange,0,149,0,470,44,404);
   for(const z of [-156,156]){
     box(kit,iron,239,3,z,8,332,30);
     box(kit,steel,249,117,z,12,86,48);
   }
   box(kit,gasket,242,-12,0,14,87,170);
   box(kit,steel,257,0,0,16,21,141);
   // A spanner secured vertically beside the backrest.
   const tool=radial(seat,0);tool.name='Service spanner';
   tool.position.set(252,100,-187);
   box(tool,steel,0,0,0,18,327,34);
   for(const y of [-79,79])box(tool,teal,-22,y,0,72,29,89);
   part(tool,new T.TorusGeometry(30,11,8,24),steel,0,-184,0).rotation.y=Math.PI/2;
   for(const sign of [-1,1])rod(tool,steel,[0,148,0],[0,209,sign*42],13);

   const worker=radial(seat,0);worker.name='Seated technician';
   oval(worker,navy,0,-122,20,379,185,287);
   oval(worker,hiVis,0,157,12,405,600,263);
   for(const y of [51,108]){
     const stripe=part(worker,cylinder,pearl,0,y,12);
     stripe.scale.set(205,27,134);
   }
   rod(worker,skin,[0,375,10],[0,513,10],66);
   oval(worker,skin,0,542,27,189,244,205);
   oval(worker,skin,0,526,123,40,45,35);
   oval(worker,navy,0,560,43,204,53,194);
   oval(worker,helmet,0,639,17,252,155,246).name='Hard hat';
   oval(worker,helmet,0,612,35,264,32,296);
   for(const s of [-1,1]){
     const hip=[s*99,-124,34],knee=[s*116,-148,407],ankle=[s*113,-619,441];
     rod(worker,navy,hip,knee,82);
     oval(worker,navy,...knee,158,156,155);
     rod(worker,navy,knee,ankle,68);
     rod(worker,pearl,[s*114,-475,430],[s*114,-514,433],70);
     oval(worker,rubber,s*113,-646,487,152,144,257);
     box(worker,rubber,s*113,-704,490,138,32,238);
     const shoulder=[s*168,323,16],elbow=[s*217,88,103],hand=[s*145,125,337];
     oval(worker,hiVis,...shoulder,141,142,146);
     rod(worker,hiVis,shoulder,elbow,65);
     rod(worker,pearl,[s*190,220,54],[s*196,191,65],68);
     oval(worker,navy,...elbow,127,128,131);
     rod(worker,navy,elbow,hand,56);
     oval(worker,strap,...hand,99,96,112);
   }
   rod(worker,strap,[-158,352,78],[115,-76,117],19);
   const tablet=radial(worker,0);tablet.name='Diagnostic tablet';
   tablet.position.set(0,159,350);tablet.rotation.x=.47;
   box(tablet,gasket,0,0,0,283,192,21);
   box(tablet,light,0,0,-11,257,169,2);
   for(let i=0;i<4;i++)box(tablet,teal,-38,53-i*35,-13,151,12,2);
 }
 return pod;
}
