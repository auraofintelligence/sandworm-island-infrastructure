// An illustrative rail and maintenance vehicle. Dimensions in millimetres.
export function maintenance(T,root,length,robot,radius){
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
 const posts=Array.from({length:5},(_,i)=>length*(i-2)/6);
 if(robot){
   const lane=0,low=0;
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
