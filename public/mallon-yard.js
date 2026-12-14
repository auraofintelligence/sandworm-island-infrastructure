import {launchPreview,yardSettings,readLaunchOrder,startLaunch} from './mallon-preview.js?v=4';
import {materialBalance} from './mallon-materials.js';
import {gumpiLoop,straddieStart} from './straddie-start.js?v=12';
import {apron,workshopSite,workshop,gauge} from './mallon-workshop.js';
import {linerKit,inspect} from './mallon-liners.js';
import {comparison,cassette,progress} from './mallon-production.js?v=2';
import {equipment,face} from './mallon-equipment.js';
import {origin,lot,spine,fits} from './mallon-layout.js';
import {clear,advance,design,createRun,ledger,streams,binVolume} from './mallon-production.js?v=2';
import {projection,local,trace,example} from './tunnel-plan.js';
import {satelliteLayer} from './tunnel-ground.js';
import {defaultDig,ranges,trialLining} from './tunnel-concept.js?v=production1';

const $=id=>document.getElementById(id);
const canvas=$('scene'),T=window.THREE;
const renderer=new T.WebGLRenderer({canvas,antialias:true});
renderer.setPixelRatio(Math.min(1.75,devicePixelRatio));
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.1,2200);
scene.background=new T.Color(0xABC6C8);
scene.fog=new T.Fog(0xabc6c8,850,1650);
scene.add(new T.HemisphereLight(0xfff9ee,0xb4d7e3,1.55));
const sun=new T.DirectionalLight(0xfff0d5,2.14);
sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);
sun.shadow.normalBias=.025;sun.shadow.bias=-.00024;
scene.add(sun,sun.target);
const map=document.createElement('canvas');map.width=map.height=2048;
const tex=new T.CanvasTexture(map);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
const scale=2048/420,pr=projection(...origin,1024,1024,scale,0,0,1);
const imagery=satelliteLayer(paint,s=>$('credit').textContent=s+' · © Planet Labs',true);
let dirty=true;
function paint(){
 const ctx=map.getContext('2d');
 ctx.fillStyle='#637259';ctx.fillRect(0,0,2048,2048);
 ctx.save();ctx.transform(...pr.matrix);
 imagery(ctx,2048,2048,scale,pr,true);
 ctx.restore();
 ctx.beginPath();lot.forEach(([x,z])=>ctx.lineTo(1024+x*scale,1024+z*scale));
 ctx.closePath();ctx.lineWidth=6;ctx.strokeStyle='#ffe08f';ctx.stroke();
 ctx.rect(0,0,2048,2048);ctx.fillStyle='#06203588';ctx.fill('evenodd');
 tex.needsUpdate=true;dirty=true
}
paint();
const ground=new T.Mesh(new T.PlaneGeometry(420,420),new T.MeshStandardMaterial({map:tex}));
ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
const base=new T.GridHelper(1400,280,0x719396,0x345058);
const field=new T.Mesh(new T.PlaneGeometry(1800,1800),new T.MeshStandardMaterial({color:0x1c373d}));
field.rotation.x=-Math.PI/2;field.position.y=-.5;field.receiveShadow=true;
scene.add(field,base);
// Carve the same rectangle through the map, grid and regional ground plane.
// A negative half length disables the cut when the pilot is packed up.
const launch=launchPreview(T,{scene,dirty:()=>{dirty=true},focus:()=>focus('launch'),inventory:()=>$('audit').click(),
 newRun(machines){
   save();startLaunch(book,{...cfg,machines,enableAt:0});
   restore();focus('launch');save();sharePilot()
 }});
const opening=new T.Vector4(0,0,-1,-1);
for(const surface of [ground,field,base]){
 surface.material.onBeforeCompile=shader=>{
   shader.uniforms.laneCut={value:opening};
   shader.vertexShader='varying vec2 yardXZ;\n'+shader.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\nyardXZ=(modelMatrix*vec4(position,1.)).xz;');
   shader.fragmentShader='varying vec2 yardXZ;uniform vec4 laneCut;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',
     '#include <clipping_planes_fragment>\nif(all(lessThan(abs(yardXZ-laneCut.xy),laneCut.zw)))discard;')
   launch.shade(shader)
 }
}
const args=new URLSearchParams(location.hash.slice(1)),ref=gumpiLoop();
const anchor=ref.points.find(o=>o.name.startsWith('Mallon'));
const locationOf=p=>local([p.lon,p.lat]).map((n,i)=>n-origin[i]);
// Older saved offsets refer to the original Studio example, ~34 m from V11.
const legacyExit=locationOf(example().points.find(o=>o.name.startsWith('Mallon')));
const transfer=d=>d.exit??legacyExit;

const route=trace(T,ref).length;
const overrides=yardSettings(args);
const initial={...defaultDig,...trialLining,diameter:straddieStart().dig.diameter,hours:24,workDays:7,machines:1,method:1,...overrides};
// Keep the excavation diameter separate from the outside of the lining.
// A wider cut must not be reset when a solid wall of that thickness won't stack.
Object.assign(initial,{metres:initial.metres??route,inner:clear,outer:Math.min(initial.diameter,defaultDig.diameter),
 width:Math.min(2,Math.max(.2,initial.loadLength)),pick:2,spacing:0,source:'',bays:1,
 water:null,inSpeed:null,outSpeed:null,wetRate:null,lead:null,exit:locationOf(anchor),offset:[0,0]});
initial.pieces=[6,8,10,12].find(n=>initial.outer*Math.sin(Math.PI/n)<=2.43)??12;
function expandedLimit(d){return d.regionalTrial?24:22}
function recommended(d){return Math.min(expandedLimit(d),Math.max(1,design(d).bays))}
if(initial.outer<=initial.inner)initial.inner=initial.outer*.9;
try{initial.bays=recommended(initial)}catch{
 initial.inner=clear;initial.outer=initial.diameter=defaultDig.diameter;initial.pieces=6;initial.bays=recommended(initial)
}
function connect(d,lead=anchor.depth+Math.hypot(...d.offset)){
 const layout=spine(d.bays),exit=transfer(d);
 if(!fits(exit[0]+layout.centre+d.offset[0],exit[1]+d.offset[1],layout.width/2,layout.height/2))return false;
 if(d.bays>=3&&!workshopSite(exit[0]+d.offset[0],exit[1]+d.offset[1],d.bays))return false;
 d.lead=lead;d.paths=layout.beds.map(([x])=>lead+x);d.returnLead=lead+14;return true
}
initial.closest=true;initial.sandDose=initial.sand!=null?initial.sand*initial.width/design(initial).volume:null;
connect(initial);
const storeKey='mallon.shared.v1.'+location.hash;
let book={pilot:[],regional:[],chosen:[0,0],cleared:false},storageWarning='';
try{book=JSON.parse(localStorage.getItem(storeKey))||book}catch{storageWarning='Local saving unavailable'}
// Keep existing trials and clocks. Opening a comparison selects a separate run.
const studyUrl=new URL(location.href);
function newTrial(base,launching=false){
 const d=readLaunchOrder(base,overrides,studyUrl.searchParams.get('drive'));
 if(!d)return null;
 if(!connect(d,d.closest?undefined:d.lead))return null;
 if(launching)return {d,t:0};
 const s=createRun(d);
 // Open with inventory produced by the actual start-up and curing events.
 if(!s.plan.stop&&!s.plan.hold){
   while(Number.isFinite(s.next)&&!s.active.some(j=>j.stage==='feed'))advance(s,s.next);
   advance(s,s.t+85)
 }
 return {d,t:s.t}
}
const openingLaunch=studyUrl.searchParams.get('view')==='launch';
if(openingLaunch){
 startLaunch(book,newTrial(initial,true)?.d??initial)
}else if(!book.pilot.length)book.pilot.push(newTrial(initial)??{d:initial,t:0});
if(!openingLaunch&&studyUrl.searchParams.get('study')==='liners'){
 let i=book.pilot.findIndex(o=>o.d.linerTrial);
 if(i===-1){
   const trial=newTrial(book.pilot[book.chosen[0]].d);
   if(trial){book.pilot.push(trial);i=book.pilot.length-1}
 }
 if(i>=0)book.chosen[0]=i
}
$('study').onclick=()=>{save();studyUrl.searchParams.delete('view');studyUrl.searchParams.set('study','liners');location.assign(studyUrl.href)};

let expanded=false,moving=false,cleared=book.cleared,run=!book.pilot[book.chosen[0]].t&&!book.cleared,speed=1;
let linerType='B',guides,yaw,pitch,size,view='yard',notice='',selected=0,sim,cfg,positions,assembly,drawFace,detail,sheds=[],centre,wide;
const target=new T.Vector3(),caster=new T.Raycaster(),floor=new T.Plane(new T.Vector3(0,1,0),0);
const buttons=[...document.querySelectorAll('[data-view]')];
const nfmt=n=>n==null?'—':Number.isFinite(n)?n.toLocaleString('en-AU',{maximumFractionDigits:2}):'—';
const list=()=>expanded?book.regional:book.pilot;
const record=()=>list()[book.chosen[+expanded]];
const stamp=t=>'Day '+(1+Math.floor(t/1440))+' · '+[Math.floor(t/60)%24,Math.floor(t)%60].map(v=>String(v).padStart(2,'0')).join(':');
function sharePilot(){
 if(expanded||!cfg.linerTrial)return;
 try{localStorage.setItem('mallon.loop.pilot',JSON.stringify(cfg))}catch{storageWarning='Local saving unavailable'}
}
function save(){
 record().t=sim.t;
 try{localStorage.setItem(storeKey,JSON.stringify(book))}catch{storageWarning='Local saving unavailable'}
}
function restore(){
 cfg=record().d;sim=createRun(cfg);advance(sim,record().t);
 selected=0;layout();focus(cleared?'site':'yard')
}
function hub(d){return expanded?[0,0]:transfer(d).map((n,i)=>n+d.offset[i])}
function locations(d){
 const [u,v]=hub(d);
 return spine(d.bays).beds.map(([x,z])=>[u+x,v+z])
}
function discard(group){
 if(!group)return;
 const assets=new Set();
 group.traverse(o=>{
   if(o.isInstancedMesh)o.dispose();
   if(o.geometry)assets.add(o.geometry);
   if(o.material){assets.add(o.material);if(o.material.map)assets.add(o.material.map)}
 });
 for(const a of assets)a.dispose();
 scene.remove(group)
}
let lab,site,roof=false;
$('foundation').value=studyUrl.searchParams.get('support')==='ground'?'ground':'raised';
$('foundation').onchange=()=>focus(view);
const workshopView=k=>['shed','test','cutter','section'].includes(k);
function labControls(){
 const active=workshopView(view),shop=view==='shed'||view==='cutter';
 $('workbench').hidden=!active;
 $('badge').hidden=cleared||active;
 $('assemblyTools').hidden=!shop;$('laneTools').hidden=shop;
 opening.set(0,0,-1,-1);
 renderer.clippingPlanes=[];
 if(!lab)return;
 const buried=$('foundation').value==='ground'&&!cleared;
 if(buried){
   const [sx,sz]=hub(cfg),cut=lab.opening;
   opening.set(sx+cut.x,sz+cut.z,cut.halfLength,cut.radius);
   if(view==='section'){
     // Clip the foreground apron only in section so the soil profile is exposed.
     renderer.clippingPlanes=[new T.Plane(new T.Vector3(site.sign,0,0),cut.halfLength+.045-site.sign*opening.x)]
   }
 }
 const key=$('insert').value,info=lab.options[key],drop=+$('drop').value/1000;
 const separation=+$('separate').value/100;
 const result=lab.pose(view,separation,roof,key,drop,+$('travel').value/100,$('modulePick').selectedIndex,buried);
 if(!active)return;
 $('supportNote').hidden=shop;
 $('supportNote').textContent=shop?'':(buried?'Flush rim · 180 mm trial bedding and backfill · Support capacity untested':'Raised steel frame')+' · '+Math.round(lab.length/sim.plan.width)+' rings at '+Math.round(sim.plan.width*1000)+' mm';
 $('reading').classList.toggle('warn',!shop&&result?.margin<0);
 $('cover').textContent=roof?'Open roof':'Show tent';
 $('cover').setAttribute('aria-pressed',String(roof));
 $('nose').textContent=view==='cutter'?'Whole machine':'Cutter detail';
 $('endView').textContent=view==='section'?'Along lane':'End section';
 $('dropValue').textContent=drop.toFixed(3)+' m';
 $('testPosition').textContent=info.length?((lab.length-info.length)*$('travel').value/100).toFixed(1)+' m':'';
 $('drop').parentElement.hidden=$('balanceDeck').hidden=!result;
 $('travel').parentElement.hidden=!result||key==='utility';
 if(shop){
   $('reading').textContent='42 × 18 m tent · Ø '+cfg.diameter.toFixed(3)+' m cut · '+(19.2+12*separation).toFixed(2)+' m on the jig';
 }else{
   const gap=result?Math.abs(result.margin*1000):0;
   $('reading').textContent='Ø '+cfg.inner.toFixed(3)+' m clear · '+lab.length.toFixed(2)+' m lane'+(result?
     ' · '+info.width.toFixed(2)+' × '+(info.frameTop??info.height).toFixed(2)+' m gauge'+(info.returnTop?' + return to '+info.returnTop.toFixed(2)+' m':'')+' · '+(gap<1?'<1':Math.round(gap))+' mm '+(result.margin<0?'intrusion':'radial margin')+' at '+result.edge:' · Open invert')
 }
}
function refreshLab(){
 if(view==='cutter')target.x=hub(cfg)[0]+site.dx-site.sign*(9+.06*+$('separate').value);
 labControls();dirty=true
}
$('cover').onclick=()=>{roof=!roof;focus('shed')};
$('nose').onclick=()=>{roof=false;focus(view==='cutter'?'shed':'cutter')};
$('endView').onclick=()=>focus(view==='section'?'test':'section');
for(const id of ['insert','separate','drop','travel','modulePick'])$(id).oninput=refreshLab;
$('balanceDeck').onclick=()=>{
 const info=lab.options[$('insert').value];
 $('drop').value=Math.round(gauge(cfg.inner/2,info,0).balanced*1000);refreshLab()
};
function layout(){
 discard(assembly);discard(drawFace?.root);discard(detail?.root);
 assembly=new T.Group();scene.add(assembly);
 positions=locations(cfg);
 const geom=linerKit(T,cfg,sim.plan);
 const [sx,sz]=hub(cfg),plant=spine(cfg.bays);
 if(!expanded&&!cleared)launch.reset(cfg,sim.plan.width,[sx,sz]);
 const g=new T.Group();g.position.set(sx,.36,sz);assembly.add(g);
 sheds=[{g,tick:equipment(T,g,false,geom,cfg,sim.plan)}];
 site=workshopSite(sx,sz,cfg.bays,expanded);
 lab=site?workshop(T,g,site,cfg,sim.plan,geom):null;
 if(lab){
   const requested=studyUrl.searchParams.get('insert');
   const previous=$('insert').value||(Object.hasOwn(lab.options,requested)?requested:'liner');
   $('insert').replaceChildren(...Object.entries(lab.options).map(([k,o])=>new Option(o.title,k)));
   $('insert').value=previous;
   $('drop').max=Math.ceil(Math.max(1.8,cfg.inner/2)*1000)
 }
 guides=new T.Group();assembly.add(guides);
 if(!expanded){
   const exit=transfer(cfg);
   const point=new T.Vector3(exit[0],2,exit[1]);
   const marker=new T.Mesh(new T.RingGeometry(3.2,4,48),new T.MeshBasicMaterial({color:0xffcf6f,depthTest:false}));
   marker.rotation.x=-Math.PI/2;marker.position.copy(point);marker.renderOrder=5;guides.add(marker);
   if(Math.hypot(...cfg.offset)>1){
     const link=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(sx,2,sz),point]),new T.LineBasicMaterial({color:0xffcf6f,depthTest:false}));
     link.renderOrder=4;guides.add(link)
   }
 }
 const cx=sx+plant.centre,cz=sz;
 centre=[cx,cz];wide=plant.width;
 if(expanded){
   const products=new T.Group();products.position.set(cx,.36,32);assembly.add(products);equipment(T,products,true)
 }
 const root=new T.Group();scene.add(root);
 drawFace={root,tick:face(T,root,geom,cfg,sim.plan)};
 const cutaway=new T.Group();scene.add(cutaway);
 detail={root:cutaway,tick:inspect(T,cutaway,cfg,sim.plan,geom)};
 $('study').hidden=expanded||cleared||cfg.linerTrial||cfg.diameter<comparison().outer;
 document.querySelector('[data-view=stock]').hidden=!cfg.linerTrial;
 $('reference').hidden=!cfg.linerTrial;
 for(const field of [$('reserve'),$('finishMin')]){field.disabled=!cfg.linerTrial;field.required=!!cfg.linerTrial}
 $('move').hidden=expanded||cleared;
 $('clear').hidden=expanded;$('clear').textContent=cleared?'Restore pilot':'Pack up';
 $('expand').textContent=expanded?'Dunwich pilot':'Scale up';
 $('setup').disabled=cleared;
 $('nearest').hidden=expanded;
 document.querySelector('h1').textContent=expanded?'Regional production yard':'Mallon Street North';
 $('phase').textContent=cleared?'Packed up · run retained':(expanded?'Unlocated regional trial':cfg.linerTrial?'Dunwich · liner trial':'Dunwich pilot')+' · '+cfg.bays+' banks · '+nfmt(sim.plan.area+(site?apron.area:0))+' m²'+(site?' incl. workshop':' · no room for workshop');
 $('products').hidden=!expanded;
 $('nextSite').hidden=!cleared;
 document.querySelector('[data-view=launch]').hidden=expanded||cleared;
 buttons[0].textContent=expanded?'Plan':'Site';
 buttons.forEach(b=>b.disabled=cleared&&b.dataset.view!=='site'||!site&&workshopView(b.dataset.view));
 $('badge').hidden=$('play').hidden=cleared;
 $('bay').textContent='Bank '+(selected+1);
 $('bay').disabled=cleared;
 dirty=true
}
function focus(key){
 view=key;
 const [x,z]=centre,closeup=['liner','ring'].includes(key),faceView=view==='face'||closeup;
 selected%=positions.length;
 const [a,b]=positions[selected],[sx,sz]=hub(cfg);
 const views={
   site:expanded?[x,0,z+12,0,1.5707,wide*1.36]:[0,0,0,0,1.5707,352],
   yard:[x,1,z+(site?site.dz*.34:0)+(expanded?9:0),.21,.98,Math.max(expanded?132:112,wide*1.03)],
   batch:[sx+12,3,sz-7,-.32,.66,24],cure:[a,2,b,.22,.83,16],
   dispatch:[sx+7,4.7,sz-1,-.5,.48,22],products:[x,1,32,.23,.65,25],
   stock:[a,1.15,sz,.56,.6,11],liner:[0,.22,0,-.41,.74,Math.max(2.5,sim.plan.width*1.84)],ring:[0,0,-sim.plan.width*.57,.52,.33,Math.max(9.55,sim.plan.width*5.35)],
   face:[1.15,.28,-1,.38,.27,12.5]
 };
 labControls();
 launch.show(key==='launch');
 $('play').hidden=cleared||launch.active;
 if(launch.active){
   run=false;views.launch=launch.camera();$('badge').hidden=true
 }
 if(lab)for(const [k,[dx,y,dz,angle,tilt,extent]] of Object.entries(lab.cameras)){
   const shift=k==='cutter'?.06*+$('separate').value:0;
   views[k]=[sx+site.dx+(dx-shift)*site.sign,.36+y,sz+site.dz+dz*site.sign,angle+(site.sign<0?Math.PI:0),tilt,extent]
 }
 const [u,v,w,r,e,h]=views[key==='shed'&&roof?'tent':key];
 target.set(u,v,w);yaw=r;pitch=e;size=h;dirty=true;
 guides.visible=key==='site';assembly.visible=!cleared&&!faceView;drawFace.root.visible=key==='face';detail.root.visible=closeup;
 $('inspect').hidden=!closeup;$('split').hidden=key==='liner';
 $('bay').hidden=closeup||workshopView(key)||launch.active;
 if(closeup){
   const p=sim.plan;
   if(!p.parts.some(v=>v.type===linerType))linerType='B';
   const part=p.parts.find(v=>v.type===linerType);
   detail.tick(key==='liner',+$('spread').value/100,linerType);
   $('inspectOther').hidden=key!=='liner'||!p.parts.some(v=>v.type==='A');
   $('inspectOther').textContent=linerType==='A'?'Show wide piece':'Show narrow piece';
   $('partTitle').textContent=key==='liner'?'Liner '+linerType+' · '+part.degrees+'° arc':p.pieces+' pieces per ring';
   $('partText').textContent=key==='liner'?
     nfmt(p.thickness*1000)+' mm wall · '+nfmt(p.width*1000)+' mm pitch\n'+nfmt(p.volume*part.degrees/360)+' m³ per piece'+(p.setMass?' · '+nfmt(p.setMass*part.degrees/360)+' t':'')+'\nLift socket, locating sockets, bolt pockets and black edge seal.':
     nfmt(cfg.inner)+' m clear · '+nfmt(cfg.outer)+' m outside\n'+(cfg.linerTrial&&p.pieces===6?'2 × 45° + 4 × 67.5° · trial split':'Equal sectors')+' · staggered joints'
 }
 base.visible=expanded&&!faceView;field.visible=!faceView;
 field.position.y=expanded?-.045:-2;
 ground.visible=!expanded&&!faceView;$('credit').hidden=!ground.visible;
 scene.background.set(faceView?0x112830:0xabc6c8);
 const span=launch.active?65:closeup?6:key==='yard'||key==='site'?wide:28;
 sun.target.position.copy(target);sun.position.copy(target).add(new T.Vector3(-70,180,110));
 Object.assign(sun.shadow.camera,{left:-span,right:span,top:span,bottom:-span,far:500});
 sun.shadow.camera.updateProjectionMatrix();
 buttons.forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.view===({cutter:'shed',section:'test'}[key]||key))))
}
function frame(){
 if(launch.active){
   const [x,y,z,,tilt]=launch.camera();target.set(x,y,z);
   if(launch.playing)pitch=tilt
 }
 camera.clearViewOffset();
 if(launch.active&&innerWidth>850)camera.setViewOffset(innerWidth,innerHeight,-135,0,innerWidth,innerHeight);
 const ratio=view==='site'?1.01:1.5;
 const dist=size*Math.max(1,ratio/camera.aspect)/(2*Math.tan(camera.fov*Math.PI/360));
 camera.near=Math.max(.1,dist/50);camera.far=Math.max(2200,dist*2);camera.updateProjectionMatrix();
 camera.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(dist).add(target);
 camera.lookAt(target);camera.updateMatrixWorld()
}
function resize(){
 renderer.setSize(innerWidth,innerHeight,false);
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();dirty=true
}
window.addEventListener('resize',resize);resize();
function place(active=false){
 moving=active;notice='';canvas.classList.toggle('move',active);
 $('move').textContent=active?'Cancel':'Reposition';
 if(active){run=false;focus('site')}
 dirty=true
}
$('inspectOther').onclick=()=>{linerType=linerType==='A'?'B':'A';focus('liner')};
$('spread').oninput=()=>{detail.tick(false,+$('spread').value/100);dirty=true};
buttons.forEach(btn=>btn.onclick=()=>{place();focus(btn.dataset.view)});
$('move').onclick=()=>place(!moving);
$('clear').onclick=()=>{
 place();cleared=book.cleared=!cleared;run=false;save();layout();focus(cleared?'site':'yard')
};
$('expand').onclick=()=>{
 place();save();run=false;expanded=!expanded;cleared=!expanded&&book.cleared;
 if(!list().length)list().push({d:{...cfg,regionalTrial:true,bays:Math.min(24,cfg.bays*2),lead:null,returnLead:null,closest:false,paths:null,enableAt:0},t:0});
 restore()
};
$('bay').onclick=()=>{
 selected=(selected+1)%(view==='face'?cfg.machines:cfg.bays);
 focus(view==='face'?'face':['site','yard','products'].includes(view)?'cure':view)
};
const fields=[...$('trial').querySelectorAll('input')];
for(const el of fields){
 if(ranges[el.id])[el.min,el.max]=ranges[el.id];
 if(el.type==='number'&&!el.step)el.step='any'
}
let closest=false;
function setup(){
 run=false;save();dirty=true;
 $('records').hidden=true;$('settings').hidden=false;
 $('runs').replaceChildren(...list().map((o,i)=>new Option('Run '+(i+1)+' · '+stamp(o.t)+' · '+o.d.machines+' TBM · '+o.d.bays+' banks',i)));
 $('runs').value=book.chosen[+expanded];
 $('bays').max=expanded?24:22;closest=cfg.closest;
 for(const el of fields)el.value=cfg[el.id]??'';
 $('context').textContent=(args.has('metres')?'Studio '+(args.get('scope')==='network'?'network':'line')+' length supplied':'Example 3D loop')+' · '+cfg.machines+' drive(s). '+(cfg.linerTrial?'Trial values include belt speed, moisture, density and mix recipe. ':'')+'Hoist time is editable. Zero spacing uses the sector chord. The common mixer draws from recovered stock first. External feed covers any shortfall.';
 preview()
}
$('runs').onchange=()=>{book.chosen[+expanded]=+$('runs').value;restore();sharePilot();setup()};
$('setup').onclick=setup;
$('close').onclick=()=>{$('settings').hidden=true};
$('audit').onclick=()=>{$('settings').hidden=true;$('records').hidden=false;dirty=true};
$('returns').oninput=()=>{dirty=true};
$('dismiss').onclick=()=>{$('records').hidden=true};
window.addEventListener('keydown',e=>{if(e.key==='Escape'){$('settings').hidden=$('records').hidden=true;place()}});
function candidate(){
 const d={...cfg,closest:!!closest};
 for(const el of fields)if(!el.disabled)d[el.id]=el.type==='text'?el.value:el.value===''?null:el.valueAsNumber;
 if(!expanded&&((d.bays>=3&&!workshopSite(...hub(d),d.bays))||!fits(hub(d)[0]+spine(d.bays).centre,hub(d)[1],spine(d.bays).width/2,22)))
   throw Error('Allow room for production and the attached workshop inside the outline.');
 if(closest){
   if(!connect(d))throw Error('The yard would cross the outline. Move it or reduce the number of banks.');
   $('lead').value=nfmt(d.lead).replaceAll(',','')
 }else{
   d.paths=d.lead==null?null:spine(d.bays).beds.map(([x])=>x+d.lead);
   d.returnLead=d.lead==null?null:d.lead+14
 }
 return d
}
const beltFields=['bulk','returnLead','inPower','outPower','basePower','tariff','water','lead','inSpeed','outSpeed','wetRate','spacing','paths','closest','source'];
function edits(d){
 return Object.keys(d).filter(k=>JSON.stringify(cfg[k]??null)!==JSON.stringify(d[k]??null))
}
function preview(){
 $('apply').disabled=true;$('size').disabled=true;
 $('pitchStats').textContent='';
 $('routing').textContent='';$('feedback').textContent='';$('report').textContent='';$('need').textContent='';
 if(!$('trial').checkValidity()){$('feedback').textContent='Check the highlighted inputs.';return}
 try{
   const d=candidate(),p=design(d);
   const mean=arr=>arr.reduce((n,v)=>n+v,0)/arr.length;
   
   const r=streams(d,p);
   const reference=Math.ceil(d.metres/.9144),diff=reference-p.rings;
   $('pitchStats').textContent=[
     p.width.toFixed(4)+' m per ring · '+nfmt(p.rings)+' rings',
     nfmt(p.rings*p.pieces)+' pieces · '+nfmt(p.volume)+' m³ per ring',
     nfmt(Math.abs(diff))+(diff<0?' more':' fewer')+' ring builds vs 3 ft',
     nfmt(p.beds*p.pieces)+' moulds in use per bank · '+p.beds+' full sets',
     p.peakLift==null?'':nfmt(p.peakLift)+' t heaviest lift'
   ].filter(Boolean).join('\n');
   for(const btn of document.querySelectorAll('[data-width]'))btn.setAttribute('aria-pressed',String(+btn.dataset.width===d.width));
   if(d.linerTrial){
     const ref=comparison(),baseline=d.metres*Math.PI*(ref.outer**2-ref.inner**2)/4;
     const delta=p.volume*p.rings-baseline;
     $('compare').textContent=[nfmt(p.rings)+' rings · '+nfmt(p.rings*p.pieces)+' pieces',
       nfmt(p.thickness*1000)+' mm wall · '+nfmt((d.diameter-d.outer)*500)+' mm radial gap',
       nfmt(p.volume*p.rings)+' m³ of mix · '+(delta>=0?'+':'')+nfmt(delta)+' m³ vs 9 in trial',
       nfmt(p.slots)+' places for complete sets · '+nfmt(p.slots*p.width)+' m of lining',
       p.setMass==null?'Enter cured density for lifting and conveyor loads.':nfmt(p.peakLift)+' t heaviest piece · '+nfmt(p.setMass)+' t per set · '+nfmt(p.setMass*p.rings)+' t total',
       'Ring joints are approximate. Strength and clearance need separate checks.'].join('\n')
   }
   $('routing').textContent=[
     'At target · '+nfmt(r.accepted)+' t/h recovered',
     'Sand reserved for lining · '+nfmt(r.required)+' t/h',
     'Surplus outlet · '+nfmt(r.surplus)+' t/h',
     'Residue outlet · '+nfmt(r.residue)+' t/h',
     d.bulk?'Bunker capacity · '+nfmt(d.bulk*binVolume)+' dry tonnes each':'Enter loose dry density to check bunker capacity.'
   ].join('\n');
   const changed=edits(d),resume=sim.shipped===0&&changed.every(k=>beltFields.includes(k));
   $('apply').disabled=!changed.length;
   $('apply').textContent=resume?'Apply to waiting run':'Start separate run';
   $('size').disabled=!Number.isFinite(p.bays)||p.bays>+$('bays').max;
   $('need').textContent=[
     'Demand · '+nfmt(p.dry*p.bound.target/d.hours)+' dry t/h · '+nfmt(p.wetNeed)+' wet t/h',
     'Minimum feed · '+nfmt(p.inletNeed*60)+' m/min at '+nfmt(p.feedPitch)+' m pitch',
     d.paths?'Mean lining path to first face · '+nfmt(mean(d.paths)+(d.linerTrial?2.35:0))+' m. Wet path · '+nfmt(d.returnLead)+' m. Includes surface runs and depth.':'Enter the distance from the transfer point to the first face.',
     p.stop||p.hold||'Rate ceiling · '+nfmt(p.ceiling)+' m/work day before queuing and cure delays'
   ].join('\n');
   $('report').textContent=[
    nfmt(p.rings)+' rings · '+nfmt(p.rings*p.pieces)+' sectors',
    nfmt(p.rings*p.volume)+' m³ net mix · '+nfmt(p.volume)+' m³/ring',
    nfmt(p.beds*d.bays)+' sets of moulds · '+nfmt(p.area)+' m² production',
     d.bays<3?'No room for workshop and test lane':nfmt(apron.area)+' m² workshop and test lane · '+nfmt(p.area+apron.area)+' m² total',
    'Minimum banks at target · '+nfmt(p.bays)+' (steady shifts, before queues)',
    ...p.needs.map(([name,value])=>name+' · '+(name==='Mould occupancy'?nfmt(value)+' banks':nfmt(100*value)+'% load')),
    'Untested Studio capacities · '+p.bound.unchecked
   ].join('\n');
   $('feedback').textContent=changed.length?(resume?'Existing stock stays in place.':'Your current run remains available in the run list.'):'Current inputs · resume with Play.'
 }catch(e){$('feedback').textContent=e.message}
}
for(const button of document.querySelectorAll('[data-width]'))button.onclick=()=>{
 $('width').value=button.dataset.width;preview()
};
for(const button of document.querySelectorAll('[data-wall]'))button.onclick=()=>{
 for(const [k,v] of Object.entries(comparison(+button.dataset.wall)))if(k!=='width')$(k).value=Number(v.toFixed(5));
 preview()
};
$('trial').oninput=e=>{if(e.target.id==='lead')closest=false;preview()};
$('nearest').onclick=()=>{closest=true;preview()};
$('size').onclick=()=>{$('bays').value=recommended(candidate());preview()};
$('trial').onsubmit=e=>{
 e.preventDefault();if($('apply').disabled)return;
 const d=candidate(),resume=!sim.shipped&&edits(d).every(k=>beltFields.includes(k));
 if(resume){d.enableAt=sim.t;record().d=d}
 else{d.enableAt=0;list().push({d,t:0});book.chosen[+expanded]=list().length-1}
 const returnView=view;
 $('settings').hidden=true;restore();save();sharePilot();run=true;
 if(['liner','ring','face','stock','cure','launch'].includes(returnView)||lab&&workshopView(returnView))focus(returnView)
};
$('pause').onclick=()=>{run=!run;dirty=true;save()};
const speeds=[1,5,30,120,720];
$('speed').onclick=()=>{speed=speeds[(speeds.indexOf(speed)+1)%speeds.length];$('speed').textContent=speed+' min/s'};
function jump(t){run=false;advance(sim,t);dirty=true;save()}
$('next').onclick=()=>jump(sim.next);
$('hour').onclick=()=>jump(sim.t+60);
$('day').onclick=()=>jump(sim.t+1440);
$('follow').onclick=()=>{
 run=false;const previous=sim.active.find(j=>j.stage==='load');
 let j;
 while(Number.isFinite(sim.next)){
   advance(sim,sim.next);j=sim.active.find(v=>v.stage==='load'&&v!==previous);
   if(j||sim.started===sim.plan.rings&&!sim.active.some(v=>['mix','cure','ready'].includes(v.stage)))break
 }
 if(j){
   selected=j.bay;focus('cure');speed=1;$('speed').textContent='1 min/s';run=true
 }
 dirty=true;save()
};
window.addEventListener('pagehide',save);
document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});
function zoom(f){size=T.MathUtils.clamp(size*f,.55,expanded?180:370);dirty=true}
$('out').onclick=()=>zoom(1.2);$('in').onclick=()=>zoom(1/1.2);
canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(e.deltaY*.001))};
const pointers=new Map();
function distance(){const [a,b]=[...pointers.values()];return Math.hypot(a.x-b.x,a.y-b.y)}
canvas.onpointerdown=e=>{
 canvas.setPointerCapture(e.pointerId);
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(!moving)return;
 frame();caster.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},camera);
 const p=caster.ray.intersectPlane(floor,new T.Vector3());
 if(!p)return;
 const exit=transfer(cfg),changed={...cfg,offset:[p.x-exit[0],p.z-exit[1]],closest:true};
 if(!connect(changed)){notice='Keep the whole plant within the study area.';dirty=true;return}
 if(sim.shipped){
   save();changed.enableAt=0;list().push({d:changed,t:0});book.chosen[+expanded]=list().length-1;run=false
 }else record().d=changed;
 place();restore();focus('site');pointers.clear();save()
};
canvas.onpointermove=e=>{
 const old=pointers.get(e.pointerId);if(!old||moving)return;
 const before=pointers.size===2?distance():0;
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(before)zoom(before/Math.max(1,distance()));
 else{yaw-=(e.clientX-old.x)*.007;pitch=T.MathUtils.clamp(pitch+(e.clientY-old.y)*.007,view==='section'?0:.16,1.5707);dirty=true}
};
canvas.onpointercancel=canvas.onpointerup=e=>pointers.delete(e.pointerId);
const names={mix:'Pour',cure:'Curing',ready:'Released',load:'Hoist',waiting:'Awaiting finish',seal:'Seal and check',stock:'In stock',feed:'Transfer',staged:'At merge',out:'Inbound',queue:'At face',install:'Installing'};
function rows(id,items){
 $(id).replaceChildren(...items.map(([name,value])=>{
   const div=document.createElement('div'),b=document.createElement('b');b.textContent=value;div.append(name,b);return div
 }))
}
function inventory(a){
 const p=sim.plan;
 const balance=materialBalance(sim,{starter:$('starter').value,binder:$('binder').value,grout:$('grout').value},a);
 const mass=x=>x==null?'—':nfmt(x)+' t';
 rows('sandFlow',[
   ['Dry sand needed for pours',balance.sandRequired],['Opening stock needed so far',balance.starterNeeded],
   ['Taken from opening stock',balance.starterUsed],['Extra sand to bring in',balance.importedSand],
   ['Dry material on its way back',balance.inTransit],['Recovered at yard',balance.recovered],
   ['Used in new rings',balance.reused],['Recovered sand left',balance.available],
   ['Imported binder',balance.binder],['Imported grout',balance.grout]
 ].map(([label,x])=>[label,mass(x)]));
 $('summary').textContent=[stamp(sim.t)+' · '+nfmt(cfg.metres)+' m order',nfmt(sim.started)+' / '+nfmt(p.rings)+' batches started',nfmt(a.volume)+' / '+nfmt(p.volume*p.rings)+' m³ mixed',cfg.source||'Uncalibrated trial'].join('\n');
 rows('counts',[['Not started',a.pending],['In pour',a.mix],['Curing',a.cure],['Released / lifting',a.ready],['Finishing',a.finishing],['Finished stock',a.stock],['On feed deck',a.loaded],['Segments inbound',a.road],['At face',a.face],['Installed',a.installed]].map(([k,v])=>[k,nfmt(v)]));
 $('balance').textContent=[(a.check?'Balanced · ':'Mismatch · ')+nfmt(p.rings*p.pieces)+' pieces',
   'Dry solids · '+nfmt(a.excavated*p.dry)+' t',
   'Wet spoil cut · '+nfmt(a.wet)+' t',
   'On return belt · '+nfmt(a.inTransit)+' t',
   'Belt extension · '+nfmt(2*a.excavated)+' m both strands',
   'Cassette refills per drive · '+cassette(a.excavated/cfg.machines).changes,
   'Received · '+nfmt(a.received)+' t',
   'Lining conveyor · '+nfmt(p.setMass==null?null:a.setKm*p.setMass)+' t-km',
   'Delivered · '+nfmt(a.setKm)+' set-km · '+nfmt(a.tonneKm)+' wet t-km',
   'Conveyors · '+nfmt(a.energy)+' kWh · AUD '+nfmt(a.cost),
   'Dry recovery at yard · '+nfmt(a.recovered)+' t',
   'Water removed · '+nfmt(a.waterOut)+' t',
   'Residue · '+nfmt(a.reject)+' t',
   'Reused in batches · '+nfmt(cfg.sandDose==null?null:sim.reuse)+' t',
   'Opening stock and deliveries · '+nfmt(cfg.sandDose==null?null:sim.imported)+' t',
   `Unallocated recovered sand · `+nfmt(a.surplus)+' t',
   'Beyond both bins · '+nfmt(a.overflow)+' t needing storage or removal'].join('\n');
 rows('jobs',sim.active.map(j=>['R'+j.id+' · B'+(j.bay+1)+' · '+names[j.stage],Number.isFinite(j.end)?stamp(j.end):'Waiting']));
 rows('finished',sim.history.slice(-12).reverse().map(j=>['R'+j.id+' · Drive '+j.drive,stamp(j.finish)]))
}
$('download').onclick=()=>{
 const keys=['id','bay','bed','mix','cure','ready','load','waiting','seal','stock','feed','buffer','slot','staged','out','distance','returnDistance','reused','imported','queue','drive','install','finish','arrival'];
 const data=[['ring_id','bay','bed','pour_min','cure_min','release_min','lift_min','demoulded_min','seal_min','checked_min','transfer_min','bank','berth','staged_min','inbound_min','inbound_m','outbound_m','reserved_recovered_t','external_sand_t','face_min','drive','install_min','installed_min','last_spoil_min','sectors','width_m','mix_m3'].join(',')];
 for(const j of [...sim.history,...sim.active].sort((a,b)=>a.id-b.id)){
   data.push([...keys.map(k=>['bay','bed','buffer','slot'].includes(k)?(j[k]??-1)+1||'':cfg.sandDose==null&&['reused','imported'].includes(k)?'':j[k]),cfg.pieces,sim.plan.width,sim.plan.volume].join(','))
 }
 const url=URL.createObjectURL(new Blob([data.join('\r\n')],{type:'text/csv'}));
 const link=document.createElement('a');link.href=url;link.download='lining-run-'+(book.chosen[+expanded]+1)+'.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
};
function display(){
 const p=sim.plan,a=ledger(sim),drive=selected%cfg.machines+1;
 const stopped=!Number.isFinite(sim.next);
 if(stopped)run=false;
 $('pause').textContent=run?'Ⅱ Pause':'▶ Play';
 for(const k of ['pause','next','hour','day'])$(k).disabled=stopped;
 $('bay').textContent=view==='face'?'Drive '+drive:'Bank '+(selected+1);
 $('pace').textContent=nfmt(sim.done*p.width)+' / '+nfmt(cfg.metres)+' m installed';
 $('store').textContent=cfg.linerTrial?nfmt(a.finishing)+' finishing · '+nfmt(a.stock/p.pieces)+' sets ready':'';
 $('follow').disabled=stopped||sim.started===p.rings&&!sim.active.some(j=>['mix','cure','ready','load'].includes(j.stage));
 $('capacityLine').textContent=nfmt(a.installed)+' / '+nfmt(p.rings*p.pieces)+' pieces · '+nfmt(a.cure)+' curing';
 $('limit').textContent=storageWarning||p.stop||p.hold||(a.overflow>0?nfmt(a.overflow)+' t beyond bins':stopped?'Order complete':nfmt(a.road)+' in · '+nfmt(a.received)+' t wet received');
 $('clock').textContent=stamp(sim.t)+' · '+(run?'running':'paused');
 if(!$('records').hidden)inventory(a);
 const j=view==='stock'?sim.active.find(o=>o.buffer===selected&&['waiting','seal','stock','feed'].includes(o.stage)):view==='face'?sim.active.find(j=>j.drive===drive):view==='batch'?sim.active.find(j=>j.stage==='mix'):view==='dispatch'?sim.active.find(j=>['out','load','staged'].includes(j.stage)):sim.active.find(j=>j.stage==='load'&&j.bay===selected)??sim.active.find(j=>j.bay===selected);
 const reel=cassette(a.excavated/cfg.machines);
 const unit=j?.stage==='install'?p.pieces*progress(j,sim.t,cfg):0;
 const action=unit%1<.16?'Grip':unit%1<.28?'Lift':unit%1<.61?'Rotate':unit%1<.74?'Seat':unit%1<.87?'Fasten':'Retract';
 const cap=launch.active?'Launch study · Drag to orbit. The production clock is paused.':view==='shed'||view==='cutter'?'Concept jig · Cutter → Shield → Thrust → Erector → Twin conveyors':
 view==='test'||view==='section'?($('insert').value==='carrier'?'Trial · 2 stacks of 3 in · Empty carrier back above · Wet belt on top · End lifts excluded':$('insert').value==='twin'?'Liners in below · Wet return above · Deck drop from bore centre · 120 mm base':$('insert').value==='empty'?'Dashed arc marks the inside of the crown':'Straight bore trial · Deck drop from bore centre · 120 mm base'):
 view==='dispatch'?'Return belt · '+nfmt(reel.left)+' m of advance left in cassette · '+reel.changes+' refills per drive':
 view==='face'&&j?'Assembly rig · R'+j.id+' · '+action+' · piece '+(Math.floor(unit)+1)+' of '+p.pieces:
 view==='liner'||view==='ring'?'Design detail · drag to orbit · scroll to zoom':view==='stock'?'Gaskets and checks · '+a.finishing+' pieces · '+a.stock/p.pieces+' sets ready across '+p.slots+' berths':cleared?'Pilot packed up · inventory retained':moving?notice||(sim.shipped&&cfg.paths?'Move the transfer point to start a new run. This run stays saved.':'Choose the new transfer point inside the study outline'):view==='products'?'Reef and building prototypes · separate from ring production':view==='site'?(expanded?'Regional plan · location open':cfg.paths?'Gold · provisional Mallon tunnel connection':'Mallon North · conceptual layout including aprons'):
 stopped?(p.stop||p.hold||'All rings installed · last spoil received'):
 j?'Ring '+j.id+' · '+names[j.stage]+(Number.isFinite(j.end)?' until '+stamp(j.end):' · waiting'):'Waiting for the next set';
 if($('caption').textContent!==cap)$('caption').textContent=cap;
 if(view==='face')drawFace.tick(sim,drive);
 else if(!cleared)for(const shed of sheds)shed.tick(sim)
}
restore();
const initialCamera=studyUrl.searchParams.get('view');
if(buttons.some(b=>b.dataset.view===initialCamera&&!b.hidden&&!b.disabled)||
   (lab&&!cleared&&['section','cutter'].includes(initialCamera)))focus(initialCamera);
let last=performance.now(),saved=last;
function render(now){
 requestAnimationFrame(render);
 const elapsed=Math.min(.5,(now-last)/1000);last=now;
 if(!document.hidden)launch.tick(elapsed);
 if(run&&!cleared&&!document.hidden){advance(sim,sim.t+speed*elapsed);dirty=true}
 if(!dirty)return;
 dirty=false;display();frame();renderer.render(scene,camera);
 if(!run||now-saved>1000){save();saved=now}
}
requestAnimationFrame(render);
