import {buildHead} from './cutterhead-model.js';
import {train} from './cutterhead-train.js';

// Render once at twice the largest intended display size. The visible canvas
// holds just the transparent still, so the page retains no WebGL scene.
export function drawMachine(canvas,T){
 const scene=new T.Scene(),head=buildHead(T,'radial');
 scene.add(train(T,head));
 const camera=new T.PerspectiveCamera(26.5,1.8,.25,32);
 camera.position.copy(head.position).add(new T.Vector3(3.9,1.52,3.6));
 camera.lookAt(0,.68,head.position.z-2.52)
 scene.add(new T.HemisphereLight(0xe5f3ff,0x516076,1.02));
 function light(colour,strength,x,y,z){
   const key=new T.DirectionalLight(colour,strength);
   key.position.set(x,y,z);scene.add(key)
 }
 light(0xfff1d8,2.55,-3,5,6);
 light(0xb6d8ff,1.55,4,1,3);
 light(0x7edfff,3.25,-2,4,-4);
 light(0xffc48a,2.2,3,-3,-4);

 const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
 try{
   const height=700;
   renderer.setSize(1260,height,false);
   renderer.setClearColor(0,0);
   renderer.toneMapping=T.ACESFilmicToneMapping;
   renderer.toneMappingExposure=1.12;
   renderer.render(scene,camera);
   canvas.width=1260;canvas.height=height;
   canvas.style.objectFit='contain';
   canvas.getContext('2d').drawImage(renderer.domElement,0,0)
 }finally{
   renderer.dispose();
   renderer.forceContextLoss?.()
 }
}
