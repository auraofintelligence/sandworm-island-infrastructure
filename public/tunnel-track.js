// Transparent orthographic layer over the map. The cross-section and the
// marker are exaggerated at town scale so the alignment remains legible.
export function trackView(T,canvas){
 let renderer;
 try{renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})}catch{return null}
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setClearColor(0,0);
 const scene=new T.Scene(),cam=new T.OrthographicCamera(),route=new T.Group(),car=new T.Group();
 scene.add(new T.HemisphereLight(0xffffff,0x577a95,1.9),route,car);
 const sun=new T.DirectionalLight(0xfff4df,2.6);sun.position.set(-3,8,6);scene.add(sun);
 const shade=(color,glow=.1)=>new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:glow,roughness:.55});
 const skins=[],base=shade(0x062533),edge=shade(0xb5ffea,.45),amber=shade(0xffb435,.3),glass=shade(0x102432);
 const cube=new T.BoxGeometry();
 function box(x,y,z,w,h,d,m){
   const a=new T.Mesh(cube,m);a.position.set(x,y,z);a.scale.set(w,h,d);car.add(a)
 }
 // Rounded driverless body with a glass belt and lights at the leading end.
 const shell=new T.SphereGeometry(1,20,12);
 function capsule(y,w,h,d,material){
   const m=new T.Mesh(shell,material);m.scale.set(w,h,d);m.position.y=y;car.add(m)
 }
 capsule(0,.54,.55,.98,amber);
 capsule(.06,.56,.43,1,glass);
 capsule(.37,.45,.21,.84,amber);
 box(0,.02,.985,.42,.085,.04,edge);
 box(0,.465,0,.35,.065,.72,glass);
 const pods=[car];
 for(let i=1;i<4;i++){const pod=car.clone();pods.push(pod);scene.add(pod)}
 const cutter=new T.Group();
 function drum(radius,length,z,material){
   const m=new T.Mesh(new T.CylinderGeometry(radius,radius,length,32),material);
   m.rotation.x=Math.PI/2;m.position.z=z;cutter.add(m)
 }
 drum(.9,2.4,-1.2,amber);drum(1.04,.26,0,edge);drum(.72,.28,-2.5,base);
 for(const z of [-.45,-1.75])drum(.94,.14,z,base);
 const cutters=[cutter,cutter.clone()];scene.add(...cutters);
 let size=1,factor=1;
 function rebuild(traces,scale,exag){
   for(const mesh of route.children)mesh.geometry.dispose();route.clear();
   // From far away the tubes and stops shrink, so a busy coast stays readable.
   factor=exag;size=Math.max(2.15,4.25*Math.max(.6,Math.min(1,scale/.05))/scale);
   const xyz=node=>new T.Vector3(node.x,-node.d*exag,node.z);
   while(skins.length>traces.length)skins.pop().dispose();
   traces.forEach(({path,points,colour},i)=>{
     const skin=skins[i]??=shade(colour,.14);
     skin.color.set(colour);skin.emissive.set(colour);
     buildLine(path,points,skin,xyz)
   })
 }
 function buildLine(path,points,skin,xyz){
   const exag=factor;
   if(path.length>1&&path.at(-1).at>0){
     // Place one tube ring on each playback sample. Fitting a second spline
     // here can move the displayed tube away from sharp edits and handles.
     const vertices=path.map(xyz),segments=vertices.length-1;
     const spine=new T.Curve();
     spine.getPointAt=spine.getPoint=(t,out=new T.Vector3())=>{
       const k=t*segments,i=Math.min(segments-1,Math.floor(k));
       return out.lerpVectors(vertices[i],vertices[i+1],k-i)
     };
     spine.getTangentAt=t=>spine.getTangent(t);
     const tube=new T.Mesh(new T.TubeGeometry(spine,segments,size,12,false),skin);
     route.add(tube)
   }
   for(let i=0;i<points.length;i++){
     const p=points[i];if(!p.name)continue;
     const h=p.d*exag;
     if(h){
        const shaft=new T.Mesh(new T.CylinderGeometry(size*1.03,size*1.03,Math.abs(h),20),skin);
     shaft.position.set(p.x,-h/2,p.z);route.add(shaft);
     }
     const stop=new T.Mesh(new T.CylinderGeometry(size*1.9,size*1.9,size*2.4,24),base);
     stop.position.copy(xyz(p));route.add(stop);
   }
 }
 return {setup(traces,w,h,cx,cz,scale,yaw,pitch,exag){
   if(canvas.clientWidth!==canvas.width/renderer.getPixelRatio()||canvas.clientHeight!==canvas.height/renderer.getPixelRatio())renderer.setSize(w,h,false);
   const a=w/scale/2,b=h/scale/2,sy=Math.sin(yaw),cy=Math.cos(yaw);
   Object.assign(cam,{left:-a,right:a,top:b,bottom:-b,near:1,far:200000});
   cam.up.set(-sy*Math.cos(pitch),Math.sin(pitch),-cy*Math.cos(pitch));
   cam.position.set(cx+sy*80000*Math.sin(pitch),80000*Math.cos(pitch),cz+cy*80000*Math.sin(pitch));
   cam.lookAt(cx,0,cz);cam.updateProjectionMatrix();
   if(traces)rebuild(traces,scale,exag);
 },render(faces=[],fleet=[],length=6){
    const offset=cam.getWorldDirection(new T.Vector3()).multiplyScalar(-size*2.3);
    function put(vehicle,a,b){
      vehicle.position.set(a.x,-a.d*factor,a.z);
      vehicle.lookAt(b.x,-b.d*factor,b.z);
      vehicle.position.add(offset)
    }
    for(const [i,head] of cutters.entries()){
      const face=faces[i];head.visible=!!face;
      if(face){put(head,face.point,face.next);head.scale.setScalar(size*2)}
    }
    for(const [i,pod] of pods.entries()){
      pod.visible=!faces.length&&!!fleet[i];
      if(!pod.visible)continue;
      put(pod,...fleet[i]);
      pod.scale.set(size*2.1,size*2.1,size*length*.45)
    }
    renderer.render(scene,cam)
 }};
}
