// From the repository root with the local static preview running, run
// node scripts/render-market-fleet.mjs [preview URL] [Playwright module path] [browser path]
// Each portrait is an orthographic view of the shared front assembly.
// Keep the public tour lightweight. Only the inspection tab loads WebGL.
import {writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {markets} from '../public/tour-markets.js';

const [preview='http://127.0.0.1:4512/',modulePath,executablePath]=process.argv.slice(2);
const {chromium}=await import(modulePath?pathToFileURL(modulePath).href:'playwright');
const browser=await chromium.launch({executablePath,headless:true,args:['--enable-unsafe-swiftshader']});
try{
  for(const item of markets){
    const page=await browser.newPage();
    await page.route('**/*',r=>r.request().url().startsWith(preview)?r.continue():r.abort());
    await page.goto(new URL('tour-markets.js',preview).href);
    await page.addScriptTag({url:new URL('three.min.js',preview).href});
    const data=await page.evaluate(portrait,item);
    if(!data.startsWith('data:image/webp;base64,'))throw Error('WebP encoding unavailable');
    const file=new URL('../public/'+item.photo,import.meta.url);
    await writeFile(file,Buffer.from(data.split(',')[1],'base64'));
    console.log(item.place,item.cut,file.pathname);
    await page.close()
  }
}finally{await browser.close()}

async function portrait({cut,id,pattern}){
 const T=window.THREE;
 const {buildHead}=await import('./cutterhead-model.js');
 const {train}=await import('./cutterhead-train.js');
 const {referenceWorker}=await import('./brisbane-scale.js');
 const {aggregate,horizon,shieldSkin}=await import('./tour-inspect.js');
 const scene=new T.Scene(),r=cut/2,stand=.1;
 const width=1536,height=1024,workerX=r+.48+.18*r;
 const span=Math.max(2.62,(cut+.2)*1.43,(workerX+2.13*r+.85)/1.5);
 const x=(workerX+.24-2.09*r)/2,centre=span*.35;
 const camera=new T.OrthographicCamera(-span*.75,span*.75,span/2,-span/2,.01,100);
 camera.position.set(x,centre+1.9,20);camera.lookAt(x,centre,0);
 camera.updateMatrixWorld();
 const worker=referenceWorker(T,workerX,-.55);
 worker.rotation.y=-.63;scene.add(worker);
 const face=buildHead(T,pattern),front=train(T,face,{articulated:true});
 const unit=new T.Group(),machine=new T.Group(),grain=aggregate(T);
 unit.add(front.getObjectByName('Shield'),shieldSkin(T,grain));
 unit.position.set(0,-1,-6.31);
 machine.add(unit);machine.rotation.y=.66;
 machine.scale.setScalar(r);machine.position.y=r+stand;
 scene.add(machine);
 scene.updateMatrixWorld(true);
 const hat=new T.Box3().setFromObject(worker,true);
 const edge=new T.Box3().setFromObject(face);
 if(Math.abs(hat.max.y-1.75)>1e-5||Math.abs(hat.min.y)>1e-5||
    Math.abs(edge.max.y-edge.min.y-cut)>1e-5||Math.abs(edge.min.y-stand)>1e-5)
   throw Error('Cutter and worker must share one scale '+[hat.min.y,hat.max.y,edge.min.y,edge.max.y]);

 // A low, removable transport skid beneath the shell.
 const cube=new T.BoxGeometry();
 function box(parent,color,x,y,z,w,h,d,tilt=0){
   const m=new T.Mesh(cube,new T.MeshStandardMaterial({color,roughness:.59,metalness:.28}));
   m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.z=tilt;
   m.castShadow=m.receiveShadow=true;parent.add(m);return m
 }
 const skid=new T.Group();skid.rotation.y=machine.rotation.y;scene.add(skid);
 for(const side of [-1,1]){
   box(skid,0x273847,.48*r*side,.032,-1.16*r,.24*r,.064,2.12*r);
   for(const z of [-.38*r,-1.91*r]){
     const a=side*.51,t=stand+r*(1-Math.cos(a));
     box(skid,0x3c5260,r*Math.sin(a),t/2-.015,z,.21*r,t-.03,.22*r);
     box(skid,0xe9a322,(r+.02)*Math.sin(a),t-.02,z,.29*r,.039,.25*r,a)
   }
 }
 const floor=grain.clone();floor.repeat.set(14,14);
 const concrete=new T.MeshStandardMaterial({color:0xd0c4ae,map:floor,roughness:.93,bumpMap:floor,bumpScale:.003});
 const ground=new T.Mesh(new T.PlaneGeometry(38,38),concrete);
 ground.position.z=19-span*1.7;ground.rotation.x=-Math.PI/2;
 ground.receiveShadow=true;scene.add(ground);
 for(let i=-4;i<5;i++){
   const pos=i*1.5-.7;
   box(scene,0x78786f,pos,0,-span*.45,.006,.002,span*2.5);
   if(pos>-span*1.7)box(scene,0x78786f,x,0,pos,span*2,.002,.006)
 }
 box(scene,0xe3a23a,x,0,.25+span*.097,span*2,.003,.036);
 // Fenced hardstand. Keep the skyline a quiet location cue, behind the scale study.
 const back=-span*1.69;
 for(let n=-6;n<=6;n++){
   const px=x+n*span/6;
   box(scene,0x62737e,px,.41,back,.039,.82,.04);
   box(scene,0xffb430,px,.805,back,.044,.055,.045)
 }
 for(const y of [.22,.75])box(scene,0x738997,x,y,back,span*2,.026,.035);
 box(scene,0x9c9185,x,.061,back,span*2,.122,.21);

 // Procedural, illustrative horizon. No location photograph or additional site geometry.
 const sky=document.createElement('canvas');sky.width=width;sky.height=height;
 const ctx=sky.getContext('2d'),water=id==='egypt'||id==='doha';
 let seed=18349;
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const gradient=ctx.createLinearGradient(0,0,0,680);
 gradient.addColorStop(0,id==='dubai'?'#82acc8':'#5ba8d3');
 gradient.addColorStop(.64,water?'#e2f3fa':'#f0e4d2');gradient.addColorStop(1,'#ffedce');
 ctx.fillStyle=gradient;ctx.fillRect(0,0,width,height);
 const sunX=id==='doha'?1120:1280;
 ctx.fillStyle='#fff6da';ctx.beginPath();ctx.arc(sunX,150,55,0,2*Math.PI);ctx.fill();
 const horizonY=water?480:590;
 if(id==='egypt'){
   ctx.fillStyle='#d8bc91';ctx.beginPath();ctx.moveTo(0,382);
   ctx.bezierCurveTo(260,395,320,479,814,480);ctx.lineTo(0,480);ctx.fill();
 }
 for(let j=0;j<2;j++)for(let i=0;i<64;i++){
   const bx=rand()*width,bw=21+rand()*55;
   const bh=id==='egypt'?rand()*40:(rand()*rand()*240+46)*(j?.49:1);
   if(id==='egypt'&&bx>520)continue;
   ctx.fillStyle=id==='egypt'?'#fcf4de':j?'#94aaba':'#afc6d3';
   ctx.fillRect(bx,horizonY-bh,bw,bh);
   ctx.fillStyle='#456b871e';ctx.fillRect(bx,horizonY-bh,bw*.31,bh);
   ctx.fillStyle='#fef9eec0';
   for(let n=4;n<bh;n+=9)ctx.fillRect(bx+4,horizonY-bh+n,bw-9,2)
 }
 if(id==='dubai')for(let j=0;j<8;j++){
   const w=81-10*j;ctx.fillStyle=j%2?'#547b92':'#7096a9';
   ctx.fillRect(1195-w/2,316-32*j,w,300+32*j)
 }
 if(id==='riyadh'){
   ctx.translate(964,0);
   ctx.fillStyle='#7297ac';ctx.beginPath();ctx.moveTo(115,130);
   ctx.bezierCurveTo(126,311,242,311,253,130);ctx.lineTo(253,600);ctx.lineTo(115,600);ctx.fill();
   ctx.fillRect(115,130,138,12);ctx.fillStyle='#a8c2ca';ctx.fillRect(123,144,7,446)
   ctx.resetTransform()
 }
 if(water){
   const sea=ctx.createLinearGradient(0,480,0,760);
   sea.addColorStop(0,'#5cafd0');sea.addColorStop(1,'#45c6ba');
   ctx.fillStyle=sea;ctx.fillRect(0,480,width,390);
   ctx.fillStyle='#fff9ee60';
   for(let i=0;i<640;i++)ctx.fillRect(rand()*width,480+rand()*210,rand()*61,1+rand()*2)
 }
 scene.background=new T.CanvasTexture(sky);scene.background.colorSpace=T.SRGBColorSpace;
 scene.environment=horizon(T);
 const sun=new T.DirectionalLight(0xffebcf,3.2);sun.position.set(5,7,5);sun.castShadow=true;
 Object.assign(sun.shadow.camera,{left:-6,right:6,bottom:-6,top:6,near:.2,far:26});
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(2048,2048);
 sun.shadow.bias=-.00008;sun.shadow.normalBias=.002;
 const fill=new T.DirectionalLight(0xf1fbff,1.35);fill.position.set(-4,2,5);
 scene.add(sun,fill,new T.HemisphereLight(0xe7faff,0xd5ad80,.77));
 const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
 renderer.setSize(width,height);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.98;
 renderer.render(scene,camera);
 const result=renderer.domElement.toDataURL('image/webp',.94);
 renderer.dispose();return result
}
