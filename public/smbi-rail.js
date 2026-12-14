// An illustrative rail and maintenance vehicle. Dimensions in millimetres.
export function maintenance(T,root,length,crew,robot,robotX,radius,core,gap){
 const steel=0x859eac,black=0x152934,yellow=0xffb323,dark=0x264553,light=0xe2f1ee;
 const v=(...a)=>new T.Vector3(...a);
 function part(parent,geo,c,x,y,z){
   const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:c,roughness:.62}));
   m.position.set(x,y,z);parent.add(m);return m
 }
 const box=(p,c,x,y,z,w,h,d)=>part(p,new T.BoxGeometry(w,h,d),c,x,y,z);
 const ball=(p,c,x,y,z,a,b=a,d=a)=>{
   const m=part(p,new T.SphereGeometry(1,18,12),c,x,y,z);m.scale.set(a,b,d);return m
 };
 function bar(p,c,r,a,b){
   const diff=v(...b).sub(v(...a)),mid=v(...a).addScaledVector(diff,.5);
   const m=part(p,new T.CylinderGeometry(r,r,diff.length(),12),c,mid.x,mid.y,mid.z);
   m.quaternion.setFromUnitVectors(v(0,1,0),diff.normalize());return m
 }
 const cart=new T.Group();root.add(cart);
 const margin=Math.max(0,core/2-gap);
 const shift=crew?Math.max(0,Math.sqrt(Math.max(0,margin**2-750**2))-750):0;
 cart.position.x=-300-shift;
 const posts=Array.from({length:5},(_,i)=>length*(i-2)/6);
 if(crew){
   // Side-mounted rail pair and backing ribs.
   for(const y of [-545,470]){
     box(root,dark,-718-shift,y,0,60,108,length);
     for(const z of posts){
       const x=-Math.sqrt(radius*radius-y*y);
       bar(root,steel,22,[x,y,z],[-718-shift,y,z]);
       box(root,black,x+15,y,z,43,129,100)
     }
     box(root,steel,-679-shift,y,0,21,138,length);
     for(let z=-length/2+250;z<length/2;z+=950)
       box(root,yellow,-748-shift,y,z,4,190,110)
   }
   box(cart,black,0,-694,0,810,85,2580);
   box(cart,yellow,0,-636,0,815,36,2570);
   for(const x of [-386,386]){
     for(const z of [-1250,-465,440,1250]){
       bar(cart,yellow,19,[x,-620,z],[x,720,z]);
       if(x<0)for(const y of [-545,470])ball(cart,black,-335,y,z,42,67,67)
     }
     for(const y of [720,-110,-420])bar(cart,yellow,16,[x,y,-1250],[x,y,1250])
   }
   for(const z of [-1250,-465,440,1250]){
     bar(cart,yellow,18,[-386,720,z],[386,720,z]);
     if(Math.abs(z)>500)for(const y of [-400,-110])bar(cart,yellow,15,[-386,y,z],[386,y,z])
   }
   for(let x=-300;x<=300;x+=100)bar(cart,steel,5,[x,720,-1250],[x,720,1250]);
   for(const x of [-290,290])box(cart,light,x,-550,1270,112,52,36);
   // Locking tool chest and two tandem seats, both facing +Z.
   box(cart,dark,0,-427,965,665,355,442);
   box(cart,0xff623c,0,-242,965,683,45,460);
   for(const x of [-210,210])box(cart,steel,x,-302,1190,50,97,12);
   box(cart,steel,0,-207,965,240,26,42);
   for(const z of [-960,-65]){
     const suit=z< -500?0x1fb6ac:0xef6331,skin=z< -500?0x8a5139:0xd08b60;
     box(cart,steel,0,-435,z,320,343,293);
     box(cart,black,0,-240,z+55,526,80,438);
     box(cart,black,0,33,z-139,510,550,63);
     ball(cart,suit,0,42,z,208,302,139);
     ball(cart,skin,0,425,z+25,108,141,112);
     ball(cart,black,0,454,z+89,110,51,60);
     ball(cart,light,0,531,z+20,135,92,146);
     ball(cart,yellow,0,514,z+60,158,18,182);
     for(const sign of [-1,1]){
       const x=sign*128;
       bar(cart,dark,85,[x,-145,z],[x,-155,z+384]);
       bar(cart,dark,71,[x,-155,z+384],[x,-529,z+425]);
       ball(cart,black,x,-553,z+490,95,63,148);
       bar(cart,suit,65,[sign*184,211,z],[sign*252,-8,z+66]);
       bar(cart,suit,54,[sign*252,-8,z+66],[x,4,z+269]);
       ball(cart,black,x,4,z+269,59);
       bar(cart,light,18,[x,218,z+86],[x*.65,-109,z+117])
     }
   }
 }
 if(robot){
   const lane=robotX-shift;
   const low=crew?-Math.min(550,Math.sqrt(Math.max(0,(margin-robot/2)**2-lane**2))):0;
   const bot=new T.Group();root.add(bot);bot.position.set(lane,low,length*.27);
   bot.scale.setScalar(robot/400);
   box(bot,light,0,-20,0,232,163,415);
   box(bot,dark,0,89,56,156,61,140);
   for(const x of [-119,119]){
     box(bot,black,x,-67,0,68,107,478);
     for(let z=-198;z<216;z+=66)bar(bot,steel,26,[x-37,-70,z],[x+37,-70,z]);
     ball(bot,0x66fff6,x*.69,22,208,22)
   }
   ball(bot,black,0,17,205,54);ball(bot,0x42d6ec,0,17,243,28);
   bar(bot,yellow,20,[0,94,60],[36,133,-67]);
   bar(bot,steel,13,[36,133,-67],[68,125,193]);
   for(const x of [43,93])bar(bot,yellow,8,[68,125,193],[x,114,257]);
   const track=box(root,steel,lane,low-.321*robot,0,.71*robot,.035*robot,length);
   for(const z of posts){
     const y=-Math.sqrt(Math.max(0,radius**2-lane**2));
     bar(root,dark,.048*robot,[lane,y,z],[lane,low-.337*robot,z]);
     box(root,yellow,lane,low-.365*robot,z,robot*.72,robot*.055,robot*.18)
   }
   track.name='Robot guide'
 }
 return cart
}
