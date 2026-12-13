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
 box(0,0,0,1,.94,2.85,amber);box(0,.12,0,1.03,.53,2.92,glass);
 box(0,.46,0,.92,.15,2.65,amber);box(0,-.43,0,.93,.14,2.86,base);
 for(const z of [-.97,-.2,.62])box(0,.13,z,1.045,.6,.1,amber);
 box(0,.02,1.48,.74,.12,.02,edge);
 let size=1,factor=1;
 function rebuild(traces,scale,exag){
   for(const mesh of route.children)mesh.geometry.dispose();route.clear();
   factor=exag;size=Math.max(2.15,4.25/scale);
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
     // Interpolate the very same samples used for the map trace and motion.
     const spline=new T.CatmullRomCurve3(path.map(xyz));
     const tube=new T.Mesh(new T.TubeGeometry(spline,Math.min(2800,Math.max(90,path.length)),size,12,false),skin);
     route.add(tube)
   }
   for(let i=0;i<points.length;i++){
     const p=points[i];if(!p.name)continue;
     const h=p.d*exag;
     const shaft=new T.Mesh(new T.CylinderGeometry(size*1.03,size*1.03,h,20),skin);
     shaft.position.set(p.x,-h/2,p.z);route.add(shaft);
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
 },render(p,q){
    car.visible=!!(p&&q);
    if(car.visible){
      car.position.set(p.x,-p.d*factor+size*1.32,p.z);
      car.lookAt(q.x,-q.d*factor+size*1.32,q.z);
      car.scale.setScalar(size*2.28)
    }
    renderer.render(scene,cam)
 }};
}
