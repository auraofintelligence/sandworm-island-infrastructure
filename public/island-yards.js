import {local,projection} from './tunnel-plan.js?v=offshore';
import {satelliteLayer} from './tunnel-ground.js?v=sea';
import {north,south} from './gumpi-boundaries.js';

// Fixed points in the supplied views, independent of the editable alignments.
// HQ is the centre of the marked clearing, not the launcher centreline.
export const sites={
 hq:{name:'Flinders HQ',centre:[153.4243,-27.5063],line:'Flinders loop',span:660,grid:'clearing'},
 depot:{name:'Industry Court',centre:[153.416706936,-27.479806168],line:'North link',span:480,grid:'industry'},
 mallon:{name:'Mallon North',centre:[153.409,-27.4993],line:'Dunwich',span:740}
};
const $=id=>document.getElementById(id);
const format=n=>n<1000?Math.round(n)+' m':(n/1000).toFixed(2)+' km';
const source='https://spatial-gis.information.qld.gov.au/arcgis/rest/services/PlanningCadastre/QSCF_LandParcelPropertyFramework/FeatureServer/120/query?f=pjson&geometry=';
const parcel=site=>source+site.centre.join(',')+'&geometryType=esriGeometryPoint&inSR=4326&spatialRel=esriSpatialRelIntersects&outFields=lotplan,tenure,statedarea&outSR=4326';

// Project onto the actual Studio polyline. Near a curve, average heading
// over a 55 m start and report the largest miss from the straight rails.
export function closestLaunch(route,[x,z]){
 if(!route?.length||!route.path?.length)return null;
 let best;
 for(let i=1;i<route.path.length;i++){
   const a=route.path[i-1],b=route.path[i],dx=b.x-a.x,dz=b.z-a.z;
   const t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));
   const X=a.x+t*dx,Z=a.z+t*dz,distance=Math.hypot(X-x,Z-z);
   if(!best||distance<best.distance)best={x:X,z:Z,distance,at:a.at+t*(b.at-a.at)}
 }
 if(!best)return null;
 const sample=m=>route.sample(route.loop?(m%route.length+route.length)%route.length:m);
 const a=sample(best.at-27.5),b=sample(best.at+27.5),theta=Math.atan2(b.z-a.z,b.x-a.x);
 let miss=0;
 for(let i=-55;i<=55;i++){
   const p=sample(best.at+i);
   miss=Math.max(miss,Math.abs((p.x-best.x)*Math.sin(theta)-(p.z-best.z)*Math.cos(theta)))
 }
 return {...best,theta,miss}
}

export function yardStudy(routes,key){
 const site=sites[key],centre=local(site.centre);
 const route=routes.find(r=>r.name===site.line);
 const axis=closestLaunch(route,centre);
 const beach=routes.find(r=>r.name==='Main Beach');
 const airport=beach?.points.find(p=>p.name==='Dunwich Airport');
 const airportGap=airport&&Math.hypot(airport.x-centre[0],airport.z-centre[1]);
 const drives=[route,key==='hq'?beach:null].filter(r=>r?.length);
 return {site,centre,route,axis,airport,airportGap,drives}
}

export function yardLoad(drives,diameter){
 const metres=drives.reduce((total,r)=>total+r.length,0);
 const volume=metres*Math.PI*(diameter/2)**2;
 return {metres,volume,dry:volume*1.6}
}

// The pad follows the line. The HQ stays on the nominated clearing, even
// as the line changes. A depot can be tested on either side of the launch.
export function yardLayout({site,centre,axis},compact=false,side=1){
 if(!axis||axis.distance>=site.span*.8||site===sites.mallon)return null;
 const hq=site===sites.hq,C=Math.cos(axis.theta),S=Math.sin(axis.theta);
 const offset=(S>0?-1:1)*58*side;
 const hub=hq?centre:[axis.x-S*offset-35*C,axis.z+C*offset-35*S];
 const length=hq?(compact?220:300):116,width=hq?(compact?168:220):84;
 const point=(u,v)=>[hub[0]+u*C-v*S,hub[1]+u*S+v*C];
 const blocks=hq?[[-55,-47,88,47],[48,-47,90,47],[-50,37,96,60],[51,37,83,60]]:
   [[-24,-14,52,34],[31,-14,40,34],[0,24,102,20]];
 const sx=hq?length/220:1,sz=hq?width/168:1;
 // Keep the ring dispatch apron next to the launch on both layouts.
 const cross=hq?sz:-Math.sign(offset);
 const plots=blocks.map(([x,z,w,d])=>[point(x*sx,z*cross),w*sx,d*sz]);
 const transfer=hq?null:[plots[2][0],point(0,-offset)];
 return {hub,length,width,plots,transfer,hectares:length*width/10000}
}

export function attachYards(routes,edit,online){
 const dialog=$('yardStudy'),canvas=$('yardMap'),ctx=canvas.getContext('2d');
 const buttons=[...dialog.querySelectorAll('[data-location]')];
 let key='hq',mode='plan',zoom=1,study,grid,imagery,frame,compact=false,side=1,layout;
 const queue=()=>{if(!frame&&dialog.open)frame=requestAnimationFrame(draw)};
 function showLoad(){
   const diameter=Number($('yardCut').value);
   const {metres,volume,dry}=yardLoad(study.drives,diameter);
   const amount=n=>n.toLocaleString('en-AU',{maximumSignificantDigits:3});
   $('yardQuantities').hidden=!metres;
   $('yardDiameter').textContent=diameter.toFixed(1)+' m';
   $('yardQty').textContent=study.drives.map(r=>r.name).join(' + ')+' · '+format(metres)+
     ' of tunnelling. About '+amount(volume)+' m³ or '+amount(dry)+' dry tonnes before sorting.'
 }
 const showDetail=()=>{
   const {site,axis,airportGap,route}=study;
   const hq=key==='hq',depot=key==='depot',data=grid?.[site.grid];
   layout=yardLayout(study,compact,side);
   $('yardFit').hidden=!layout||mode!=='plan';
   $('hqSize').hidden=!hq;$('depotSide').hidden=!depot;
   for(const b of dialog.querySelectorAll('[data-footprint]'))b.setAttribute('aria-pressed',String((b.dataset.footprint==='compact')===compact));
   for(const b of dialog.querySelectorAll('[data-side]'))b.setAttribute('aria-pressed',String(Number(b.dataset.side)===side));
   $('yardKey').textContent=layout?layout.hectares.toFixed(2)+' ha · '+(hq?'① Assembly  ② Ring casting  ③ Wash & stock  ④ Repair shop':'① Assembly & repairs  ② Parts  ③ Ring dispatch'):'';
   showLoad();
   $('yardName').textContent=hq?'Flinders loop HQ':depot?'Industry Court depot':'Mallon Street trial';
   $('yardRole').textContent=hq?'Assembly · Flinders loop & Main Beach':depot?'Launch & depot · North Link':'Dunwich · pilot production';
   $('yardPurpose').textContent=hq?'Assemble and service machines here. Cast rings in parallel, wash sand and hold tested batches for island projects. Stage the Main Beach drive at the airport junction.':
     depot?'Launch along North Link toward Myora Park or Yuli-Moopi. Keep a repair bay, parts store and ring dispatch beside the launch, then retain the depot to service the line.':
     'Prove the launch, liner deliveries and spoil handling at Mallon North. Compare the compact South yard before committing to larger sites.';
   $('yardMeasure').textContent=axis?format(axis.distance)+' from the study point to '+route.name+(hq&&airportGap!=null?' · '+format(airportGap)+' straight to Dunwich Airport on Main Beach':'')+'.':
     'This draft has no matching route. The reference point stays fixed.';
   $('yardTest').textContent=layout?'Over 55 m each way, the route bends up to '+axis.miss.toFixed(1)+' m away from the straight launch rails. Check the approach before siting the shed.':'';
   if(depot&&layout&&!route.loop){
     const from=route.points[0]?.name,to=route.points.at(-1)?.name;
     if(axis.distance<.5)$('yardMeasure').textContent='The launch sits on the North Link at Industry Court.';
     if(from&&to)$('yardMeasure').textContent+=' Along the line, '+format(axis.at)+' to '+from+' and '+format(route.length-axis.at)+' to '+to+'.'
   }
   $('yardLinkNotes').hidden=!depot;$('yardReserve').hidden=!hq;$('yardPilot').hidden=key!=='mallon';
   $('yardZoomInfo').textContent=mode==='region'?'Local routes · study points':mode==='terrain'?'Terrain · spot heights in metres':
     key==='mallon'?'Mallon study areas · North and South':!layout?'Study point · no nearby alignment':hq?'Trial footprints · gold launch, teal HQ':'Trial footprints · gold launch, teal depot';
   $('yardGrid').disabled=key==='mallon'||!data;
   $('yardGround').hidden=key==='mallon';
   if(data){
     const heights=data.metres.flat(),low=Math.min(...heights),high=Math.max(...heights);
     $('yardGround').textContent='Ground samples · '+low.toFixed(1)+'–'+high.toFixed(1)+' m across a 200 m square. '+(high-low).toFixed(1)+' m spread.'
   }else $('yardGround').textContent='Terrain samples unavailable.';
   $('yardParcel').href=parcel(site);
   $('yardAlign').disabled=!axis;
   $('yardAlign').textContent=axis?'Inspect '+route.name+' in Studio':'Route unavailable';
   for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.location===key));
   for(const b of dialog.querySelectorAll('[data-layer]'))b.setAttribute('aria-pressed',String(b.dataset.layer===mode));
   queue()
 };
 function select(k){
   key=k;study=yardStudy(routes(),k);zoom=1;
   if(key==='mallon'&&mode==='terrain')mode='plan';
   $('yardNotes').scrollTop=0;showDetail()
 }
 function draw(){
   frame=0;if(!dialog.open)return;
   const {site,centre,axis,route,airport}=study;
   const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(2,window.devicePixelRatio||1);
   if(!w||!h)return;
   canvas.width=w*d;canvas.height=h*d;ctx.setTransform(d,0,0,d,0,0);
   const region=mode==='region',terrain=mode==='terrain';
   const span=terrain?346:site.span;
   const [cx,cz]=region?local([153.418,-27.4996]):centre;
   const scale=zoom*(region?Math.min(w/4230,h/6030):Math.min(w,h)/span);
   const view=projection(cx,cz,w/2,h/2,scale,0,0,1),screen=view.screen;
   ctx.fillStyle='#123f49';ctx.fillRect(0,0,w,h);
   ctx.save();ctx.transform(...view.matrix);
   imagery(ctx,w,h,scale,view,online);ctx.restore();
   ctx.fillStyle=terrain?'#06161f96':'#0318244f';ctx.fillRect(0,0,w,h);
   ctx.lineJoin=ctx.lineCap='round';
   function path(points,colour,width=2,fill=null,dash=[]){
     ctx.beginPath();for(const [x,z] of points)ctx.lineTo(...screen(x,z));
     if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill()}
     ctx.setLineDash(dash);ctx.lineWidth=width;ctx.strokeStyle=colour;ctx.stroke();ctx.setLineDash([])
   }
   function dot(p,r,c){
     ctx.fillStyle=c;ctx.strokeStyle='#071e25';ctx.lineWidth=2;ctx.beginPath();ctx.arc(...screen(...p),r,0,Math.PI*2);ctx.fill();ctx.stroke()
   }
   function label(p,str,dx=0,dy=0,c='#fff'){
     ctx.font='bold 12px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
     const [a,b]=screen(...p),width=ctx.measureText(str).width+16;
     if(a<0||a>w||b<0||b>h)return;
     const x=Math.max(width/2+3,Math.min(w-width/2-3,a+dx)),y=b+dy;
     ctx.fillStyle='#061c26ed';ctx.beginPath();ctx.roundRect(x-width/2,y-11,width,22,6);ctx.fill();
     ctx.fillStyle=c;ctx.fillText(str,x,y)
   }
   for(const line of routes()){
     const pp=line.path.map(p=>[p.x,p.z]);
     ctx.globalAlpha=region||route===line?1:.5;
     path(pp,'#031c28dc',7);path(pp,line.colour,4);
     for(const p of line.points)if(p.name)dot([p.x,p.z],3.5,line.colour)
   }
   ctx.globalAlpha=1;
   if(region){
     for(const [k,o] of Object.entries(sites)){
       const p=local(o.centre);dot(p,7,k===key?'#ffc264':'#fff');
       label(p,o.name,0,-21,k===key?'#ffc264':'#fff')
     }
     if(airport)label([airport.x,airport.z],'Airport · Main Beach',0,21)
   }else if(terrain){
     const data=grid[site.grid];
     for(const [i,row] of data.metres.entries())for(const [j,m] of row.entries()){
       const p=local([data.lon[j],data.lat[i]]);
       label(p,m.toFixed(1),0,0,i===2&&j===2?'#ffcb70':'#c3ffef')
     }
   }else if(key==='mallon'){
     for(const [i,lot] of [north,south].entries()){
       const pts=lot.map(local);path(pts,'#ffc56c',2,'#ffc56c2b');
       label([0,1].map(j=>pts.reduce((s,p)=>s+p[j],0)/pts.length),i?'South':'North')
     }
   }else{
     const hq=key==='hq';
     if(layout){
       const theta=axis.theta,C=Math.cos(theta),S=Math.sin(theta);
       function rect([x,z],l,b,gold=false){
         path([[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,d])=>[x+(a*l*C-d*b*S)/2,z+(a*l*S+d*b*C)/2]),
           gold?'#ffcf76':'#8ff6de',2,gold?'#ffac39c2':'#126964bf')
       }
       const start=[axis.x,axis.z],{hub,length,width,plots}=layout;
       rect(start,110,12,true);
       rect(hub,length,width);
       for(const plot of plots)rect(...plot);
       path(hq?[centre,start]:layout.transfer,'#fff9cc',2,null,[5,5]);
       if(scale>(hq ? .37 : .62)){
         plots.forEach(([p],i)=>label(p,String(i+1),0,0,'#adffea'))
       }else label(hub,hq?'HQ':'Depot',0,0,'#adffea');
       dot(start,5,'#ffcc76');label(start,'Launch',hq?34:-36*side,hq?-22:-29*side,'#ffce80')
     }else{dot(centre,6,'#ffcf78');label(centre,'Study point',0,-21)}
   }
   const step=[1000,500,200,100,50,20,10].find(k=>k*scale<=w*.24)||10;
   ctx.fillStyle='white';ctx.fillRect(16,h-20,step*scale,3);
   ctx.textAlign='left';ctx.font='bold 12px system-ui';ctx.lineWidth=4;ctx.strokeStyle='#00171b';
   ctx.strokeText(format(step),16,h-32);ctx.fillText(format(step),16,h-32)
 }
 function open(choice='hq'){
   if(!imagery)imagery=satelliteLayer(queue,t=>$('yardAerial').textContent=t);
   dialog.showModal();mode='plan';select(Object.hasOwn(sites,choice)?choice:'hq');
   if(!grid)fetch('yard-terrain.json').then(r=>r.json()).then(g=>{grid=g;showDetail()}).catch(()=>{})
 }
 for(const b of buttons)b.onclick=()=>select(b.dataset.location);
 $('yardCut').oninput=showLoad;
 for(const b of dialog.querySelectorAll('[data-footprint]'))b.onclick=()=>{compact=b.dataset.footprint==='compact';showDetail()};
 for(const b of dialog.querySelectorAll('[data-side]'))b.onclick=()=>{side=Number(b.dataset.side);showDetail()};
 for(const b of dialog.querySelectorAll('[data-layer]'))b.onclick=()=>{mode=b.dataset.layer;zoom=1;showDetail()};
 for(const b of dialog.querySelectorAll('[data-zoom]'))b.onclick=()=>{zoom=Math.max(.45,Math.min(2,zoom*Number(b.dataset.zoom)));queue()};
 $('yardAlign').onclick=()=>{dialog.close();edit(study.route,study.axis)};
 $('closeYards').onclick=()=>dialog.close();
 $('showYards').onclick=$('viewYards').onclick=()=>open();
 new ResizeObserver(queue).observe(canvas);
 return {open}
}
