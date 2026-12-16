import {saddle,inner} from './section-cycle.js';

// Two side runways leave an opening for the screw. A folding lift presents
// one segment at a time to the short-stroke erector on the shield.
export function createHoist(T,ring){
 const rail=new T.Group(),truck=new T.Group(),grip=new T.Group(),bed=new T.Group();
 rail.name='Overhead transfer frame';truck.name='Hoist trolley';grip.name='Lifting frame';
 bed.name='Receiving saddle';
 ring.add(rail,truck,bed);truck.add(grip);
 const cube=new T.BoxGeometry(),cyl=new T.CylinderGeometry(1,1,1,16).rotateX(Math.PI/2);
 const paint=c=>new T.MeshStandardMaterial({color:c,roughness:.44,metalness:.32});
 const steel=paint(0x4c5c69),chrome=paint(0xb6c4c6),enamel=paint(0xe7e7df),dark=paint(0x12212f),
   blue=paint(0x254b80),red=paint(0xb1422e),amber=paint(0xec9a32);
 function part(parent,m,x,y,z,w,h,d,g=cube){
   const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(w,h,d);parent.add(o);return o
 }
 // Cross-sections are in the YZ plane. Follow the inner arc from above
 // at pickup and the outer arc from below at the saddle. A small allowance
 // keeps the rubber on the surface of the faceted concrete mesh.
 function pad(radius,from,to,flat,width){
   const edge=[];
   for(let i=0;i<=12;i++){
     const z=from+(to-from)*i/12;
     edge.push(new T.Vector2(z,radius-Math.sqrt(radius*radius-z*z)+(flat>0?.00009:-.00009)))
   }
   const outline=new T.Shape([...edge,new T.Vector2(to,flat),new T.Vector2(from,flat)]);
   return new T.ExtrudeGeometry(outline,{depth:width,bevelEnabled:false})
     .translate(0,0,-width/2).rotateY(-Math.PI/2)
 }
 const pivots=[],pins=[],link=.272,upper=.318,lower=.116;
 for(const side of [-1,1]){
   const z=.312*side;
   // Outboard posts stand on the gantry rails. The crossheads sit above
   // the runway so the trolley can pass either post without a collision.
   for(const x of [-1.075,-2.31]){
     part(rail,enamel,x,-.031,.601*side,.079,.998,.046);
     part(rail,steel,x,-.55,.601*side,.157,.04,.069);
     part(rail,steel,x,.488,.46*side,.079,.04,.332);
     part(rail,chrome,x,.502,.312*side,.106,.018,.072)
   }
   part(rail,enamel,-1.43,.415,z,2.15,.068,.024);
   part(rail,steel,-1.43,.458,z,2.15,.020,.091);
   part(rail,blue,-1.43,.37,z,2.15,.022,.09);
   part(rail,amber,-1.43,.37,z+.045*side,2.15,.009,.005);
   part(truck,steel,0,.332,z,.435,.046,.082);
   part(grip,enamel,0,lower,z,.335,.052,.066);
   // Between the locating pockets and edge recesses on both sector sizes.
   const rubber=pad(inner,side*.174,side*.216,.042,.079);
   for(let i=0;i<3;i++)pins.push({i,pin:part(truck,steel,0,0,z,.012,.012,.063,cyl)});
   for(const sign of [-1,1]){
     // The roller treads rest on the lower flange at y=.381. A hanger
     // around its outer lip connects each axle to the crosshead below.
     const axle=.156*sign;
     part(truck,chrome,axle,.41,.341*side,.029,.029,.022,cyl).name='Runway roller';
     part(truck,steel,axle,.381,.375*side,.06,.092,.018);
     part(truck,dark,axle,.41,.364*side,.012,.012,.055,cyl);
     part(truck,blue,axle,.332,.363*side,.079,.034,.04);
     part(grip,red,.094*sign,.065,.195*side,.062,.046,.038);
     part(grip,dark,.094*sign,0,0,1,1,1,rubber).name='Inside grip pad';
     const links=[0,1,2].map(i=>part(truck,i===1?steel:enamel,0,0,z+.016*side*sign,link,.024,.017));
     const ends=[0,1,2,3].map(()=>part(truck,chrome,0,0,z+.03*side*sign,.017,.017,.021,cyl));
     pivots.push({sign,links,ends})
   }
   // The fixed bed lands on the concrete road, short of the EV nose.
   const x=saddle.x;
   part(bed,steel,x,-.668,.32*side,.415,.232,.066);
   part(bed,chrome,x,-saddle.r-.054,.245*side,.411,.048,.277);
   part(bed,dark,x,-saddle.r,0,1,1,1,pad(1,side*.135,side*.263,-.03,.345)).name='Outer saddle pad';
   part(bed,amber,x,-saddle.r-.054,.389*side,.268,.019,.015)
 }
 for(const side of [-1,1])part(grip,enamel,side*.094,.106,0,.062,.036,.66);
 part(grip,steel,0,.087,0,.17,.035,.227);
 part(grip,chrome,0,.057,0,.051,.025,.054);
 return ({x,r})=>{
   truck.position.x=x;grip.position.y=-r+1-inner;
   const dy=(grip.position.y+lower-upper)/3,dx=Math.sqrt(link**2-dy**2);
   for(const {i,pin} of pins)pin.position.y=upper+(i+.5)*dy;
   for(const {sign,links,ends} of pivots){
     for(let i=0;i<4;i++){
       const a=sign*(i%2?-1:1)*dx/2;
       ends[i].position.setX(a).setY(upper+i*dy);
       if(i===3)break;
       links[i].position.setY(upper+(i+.5)*dy);
       links[i].rotation.z=Math.atan2(dy,-2*a)
     }
   }
 }
}
