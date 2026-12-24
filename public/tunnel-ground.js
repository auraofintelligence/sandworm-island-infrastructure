import {local,lonLat,limits} from './tunnel-plan.js';

// The source grid is Web Mercator at zoom 16. Project the shared tile edges
// into the same local metres used by the editor, including a pixel of overlap.
const world=2**24,west=7147280,north=-1326643;
function position(x,y){
 return local([360*x/world,Math.atan(Math.sinh(2*Math.PI*y/world))*180/Math.PI])
}
export function satelliteGrid(step=1){
 const tiles=[];
 for(let row=0;row<Math.ceil(21/step);row++)for(let col=0;col<Math.ceil(10/step);col++){
   const u=west+col*1024*step,v=north-row*1024*step;
   const [x,z]=position(u-step,v+step),[right,bottom]=position(u+1025*step,v-1025*step);
   const file='images/qsat/'+(step===1?'':'overview-')+col+'-'+row+'.png';
   tiles.push({file,webp:file.replace(/\.png$/,'.webp'),x,z,w:right-x,h:bottom-z})
 }
 return tiles
}
const full=satelliteGrid(),overview=satelliteGrid(4);

// Fixed public grid cells only. No route, station or project data goes to the imagery service.
const aerialSource='https://spatial-img.information.qld.gov.au/arcgis/rest/services/Basemaps/LatestStateProgram_AllUsers/ImageServer/exportImage';
const radius=6378137,metres=2*Math.PI*radius/world;
function mercator(x,z){
 const [lon,lat]=lonLat([x,z]);
 return [radius*lon*Math.PI/180,radius*Math.asinh(Math.tan(lat*Math.PI/180))]
}
export function aerialGrid(left,top,right,bottom,pixels,bounds=limits){
 // 10 cm on the ground at Straddie's latitude is about 0.1125 m in Web Mercator.
 const pixel=.1125*2**Math.max(0,Math.min(4,Math.floor(Math.log2(10/pixels))));
 const size=1024*pixel,tiles=[];
 const [a,b]=mercator(Math.max(bounds[0][0]-1500,left),Math.max(bounds[0][1]-1500,top));
 const [c,d]=mercator(Math.min(bounds[1][0]+1500,right),Math.min(bounds[1][1]+1500,bottom));
 for(let i=Math.floor(a/size);i<=Math.floor(c/size);i++){
   for(let j=Math.floor(d/size);j<=Math.floor(b/size);j++){
     const l=i*size-pixel,r=(i+1)*size+pixel,s=j*size-pixel,n=(j+1)*size+pixel;
     const bbox=[l,s,r,n].map(m=>m.toFixed(4)).join(',');
     const file=aerialSource+'?bbox='+bbox+'&bboxSR=3857&imageSR=3857&size=1026,1026&format=jpg&compressionQuality=94&interpolation=RSP_BilinearInterpolation&f=image';
     const [x,z]=position(l/metres,n/metres),[end,base]=position(r/metres,s/metres);
     tiles.push({file,x,z,w:end-x,h:base-z})
   }
 }
 return tiles
}

export function satelliteLayer(refresh,status,webgl=false,bounds=limits,backdrop={}){
 const base=new Image();
 base.onload=refresh;base.src=backdrop.file||'images/straddie-qsat.webp';
 const [x,z]=local(backdrop.nw||[153.32,-27.32]),[right,bottom]=local(backdrop.se||[153.62,-27.82]);
 // The full island fits in two overview cells. Fetch only when the map reaches north.
 const moreton=[]
 function northern(ctx,w,h,view){
   if(!backdrop.moreton)return
   const corners=[view.ground(0,0),view.ground(w,0),view.ground(0,h),view.ground(w,h)]
   for(let i=0;i<2;i++){
     const [left,top]=local([153.30,-26.94-i*.24]),[right,bottom]=local([153.54,-27.18-i*.24])
     if(corners.every(([x,z])=>x<left)||corners.every(([x,z])=>x>right)||corners.every(([x,z])=>z<top)||corners.every(([x,z])=>z>bottom))continue
     if(!moreton[i]){
       const img=moreton[i]=new Image()
       img.onload=refresh;img.src=i?'images/moreton-qsat-1.webp':'images/moreton-qsat-0.webp'
     }
     if(moreton[i].naturalWidth)ctx.drawImage(moreton[i],left,top,right-left,bottom-top+.1)
   }
 }
 const cache=new Map(),loading=new Map(),failed=new Set();
 let requestTimer,remote=[],lastPixels;
 function cancelOutside(tiles){
   if(!loading.size)return;
   const visible=new Set(tiles.map(t=>t.file));
   for(const [file,cancel] of loading)if(!visible.has(file))cancel()
 }
 function request(tile){
   const {file}=tile;
   const img=new Image();
   img.decoding='async';img.referrerPolicy='no-referrer';
   // An unresponsive imagery service must not leave a loading label or occupy
   // a request slot forever. A late response cannot replace a newer retry.
   const timeout=setTimeout(()=>{finish(false);img.removeAttribute?.('src')},15000);
   loading.set(file,()=>{
     clearTimeout(timeout);
     img.onload=img.onerror=null;
     loading.delete(file);
     img.removeAttribute?.('src')
   });
   function finish(ok){
     clearTimeout(timeout);
     img.onload=img.onerror=null;
     loading.delete(file);
     if(ok)cache.set(file,img);
     else{
       failed.add(file);
       setTimeout(()=>{failed.delete(file);refresh()},30000)
     }
     refresh()
   }
   img.onload=()=>finish(true);
   img.onerror=tile.webp?()=>{
     img.onerror=()=>finish(false);
     img.src=file
   }:()=>finish(false);
   if(webgl&&file.startsWith('https:'))img.crossOrigin='anonymous';
   img.src=tile.webp||file
 }
 return function drawSatellite(ctx,w,h,pixels,view,online){
   remote=[];
   if(base.naturalWidth)ctx.drawImage(base,x,z,right-x,bottom-z);
   northern(ctx,w,h,view);
   // The island overview already has 2,880 pixels over 55.6 km. Stay
   // with that single file while it covers every displayed device pixel.
   if(pixels<.052){cancelOutside([]);status('QSat 2017');return}
   const {ground,screen}=view;
   const corners=[ground(0,0),ground(w,0),ground(0,h),ground(w,h)];
   const xs=corners.map(p=>p[0]),zs=corners.map(p=>p[1]);
   const left=Math.min(...xs),rightEdge=Math.max(...xs),top=Math.min(...zs),bottomEdge=Math.max(...zs);
   function visible(t){
     if(t.x>rightEdge||t.x+t.w<left||t.z>bottomEdge||t.z+t.h<top)return false;
     const [u,v]=screen(t.x+t.w/2,t.z+t.h/2);
     const [a,b,c,d]=view.matrix;
     return Math.abs(u-w/2)<=(w+Math.abs(a)*t.w+Math.abs(c)*t.h)/2&&
        Math.abs(v-h/2)<=(h+Math.abs(b)*t.w+Math.abs(d)*t.h)/2
   }
   // The 4x overview tiles supply about 0.118 pixels per metre.
   const localGrid=(pixels>=.115?full:overview).filter(visible);
   const cells=p=>aerialGrid(left,top,rightEdge,bottomEdge,p,bounds).filter(visible);
   const aerial=online&&pixels>=.15?cells(pixels):[];
   cancelOutside([...localGrid,...aerial]);
   function collect(tiles,list){
     for(const t of tiles){
       if(!cache.has(t.file)&&!loading.has(t.file)&&!failed.has(t.file)){
         const [u,v]=screen(t.x+t.w/2,t.z+t.h/2);
         list.push({tile:t,distance:Math.hypot(u-w/2,v-h/2)})
       }
     }
   }
   const missing=[];
   collect(localGrid,missing);collect(aerial,remote);
   // Different survey dates can have very different colours and tide lines.
   // Switch an entire visible layer at once, keeping the last complete aerial
   // at its real coordinates during zoom rather than exposing patchwork.
   const complete=tiles=>tiles.length>0&&tiles.every(t=>cache.has(t.file));
   function paint(tiles){
     for(const t of tiles)ctx.drawImage(cache.get(t.file),t.x,t.z,t.w,t.h)
   }
   // All local cells belong to the same 2017 mosaic. Show the first sharp
   // cells immediately, but still switch survey dates as a complete layer.
   paint(localGrid.filter(t=>cache.has(t.file)));
   let preview=[],label='QSat 2017';
   if(complete(aerial)){
     paint(aerial);lastPixels=pixels;label='Aerial · © Queensland'
   }else if(aerial.length){
     if(lastPixels&&lastPixels!==pixels&&lastPixels<=pixels*2){
       const other=cells(lastPixels);
       if(complete(other)){
         preview=other;paint(preview);label='Aerial · © Queensland'
       }
     }
     label+=aerial.some(t=>failed.has(t.file))?' · detail unavailable':' · loading detail…'
   }
   // Prefer the centre of the current viewport after a fast pan. Retain all
   // visible tiles, even on large displays, and evict older off-screen images.
   function load(list){
     list.sort((a,b)=>a.distance-b.distance);
     for(const t of list){
       if(loading.size>=6)break;
       request(t.tile)
     }
   }
   load(missing);
   // Redraws update the queue, but cannot postpone its timer indefinitely.
   if(remote.length&&!requestTimer)requestTimer=setTimeout(()=>{requestTimer=null;load(remote)},130);
   status(label);
   const capacity=Math.max(24,localGrid.length+aerial.length+preview.length+6);
   if(cache.size>capacity){
     const keep=new Set([...localGrid,...aerial,...preview].map(t=>t.file));
     for(const file of cache.keys()){
       if(cache.size<=capacity)break;
       if(!keep.has(file))cache.delete(file)
     }
   }
 }
}

export function basemap(geo,refresh,status=()=>{},northernCoast){
 const bounds=northernCoast?[local([153.30,-26.94]),limits[1]]:limits
 const drawSatellite=satelliteLayer(refresh,status,false,bounds,{moreton:!!northernCoast});
 // Replace the simplified Dunwich coast between two shared shoreline nodes.
 const coast=geo.island.land[0].slice(),detail=geo.town.land[0];
 const join=([x,y],a,b)=>Math.abs(x-a)<.00001&&Math.abs(y-b)<.00001;
 const south=pt=>join(pt,153.40951,-27.50604),north=pt=>join(pt,153.40607,-27.49071);
 const i=coast.findIndex(south),j=coast.findIndex(north);
 const start=detail.findIndex(south),end=detail.findIndex(north);
 if(i>=0&&j>i&&start>=0&&end>start)coast.splice(i,j-i+1,...detail.slice(start,end+1));
 const land=[coast,...geo.island.land.slice(1)].map(r=>r.map(local));
 if(northernCoast)land.push(northernCoast.map(local));
 const roads=g=>g.roads.filter(([,type])=>!['footway','crossing','pedestrian','steps','path'].includes(type))
   .map(([name,type,line])=>({name,major:['secondary','tertiary','primary'].includes(type)||['Mallon Street','Yabby Street','Junner Street'].includes(name),pts:line.map(local)}));
 const town=roads(geo.town),island=roads(geo.island);
 const short=[['Dunwich',153.40455,-27.49848],['Little Ship Club',153.40399,-27.49296],['QUAMPI',153.40568,-27.50320],
    ['Mallon St',153.40475,-27.50045],['Ballow Rd',153.40330,-27.49979],['Yabby St',153.40525,-27.49406],
    ['East Coast Rd',153.40502,-27.49575],['Bayly St',153.40350,-27.50225]];
 return function draw(ctx,w,h,scale,view,sat,stations,online=false,names=true){
   const {screen,matrix}=view;
   ctx.fillStyle='#134859';ctx.fillRect(0,0,w,h);
   const pixels=scale*ctx.getTransform().a;
   ctx.save();ctx.transform(...matrix);
   function path(pts){
     ctx.beginPath();for(const [x,z] of pts)ctx.lineTo(x,z)
   }
   for(const ring of land){
     path(ring);ctx.closePath();ctx.fillStyle='#355952';ctx.fill();ctx.lineWidth=3/scale;ctx.strokeStyle='#aec5a2';ctx.stroke()
   }
   if(sat)drawSatellite(ctx,w,h,pixels,view,online);
   if(!sat){
     for(const [key,col] of [['green','#426c50'],['beach','#c0ae82'],['piers','#d5d7c6']]){
       for(const pts of geo.town[key]){path(pts.map(local));ctx.fillStyle=col;ctx.fill()}
     }
     const step=10**Math.ceil(Math.log10(43/scale));
     ctx.beginPath();
     const points=[[0,0],[w,0],[0,h],[w,h]].map(([x,y])=>view.ground(x,y));
     const [l,t]=[0,1].map(i=>Math.floor(Math.min(...points.map(p=>p[i]))/step)*step);
     const [r,b]=[0,1].map(i=>Math.max(...points.map(p=>p[i])));
     for(let x=l;x<=r;x+=step){ctx.moveTo(x,t);ctx.lineTo(x,b)}
     for(let z=t;z<=b;z+=step){ctx.moveTo(l,z);ctx.lineTo(r,z)}
     ctx.lineWidth=1/scale;ctx.strokeStyle='#e1fff716';ctx.stroke()
   }
   ctx.lineCap='round';ctx.lineJoin='round';
   if(sat)ctx.globalAlpha=Math.max(0,Math.min(1,(1.5-scale)/1.1));
   for(const list of scale>.095?[island,town]:[island]){
     for(const {major,pts} of list){
       if(!major&&scale<.17)continue;
       path(pts);ctx.strokeStyle=sat?(major?'#fff2c384':'#e2ebe444'):(major?'#f2e5bf':'#a9beba');
       ctx.lineWidth=(major?2.3:1.1)*(sat?.68:1)*Math.min(2.5,Math.max(.52,scale*2))/scale;ctx.stroke()
     }
   }
   ctx.restore();
   ctx.fillStyle=sat?'#03172417':'#06243024';ctx.fillRect(0,0,w,h);
   if(!names)return;
   const field=geo.island.places.filter(([name])=>scale<.10||name!=='Dunwich').map(([name,pt])=>[name,...pt]);
   if(scale>=.10)field.push(...short);
   const reserved=stations.filter(p=>p.name).map(p=>screen(p.x,p.z));
   ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineWidth=3;ctx.lineJoin='round';
   for(const [name,lon,lat] of field){
     if(scale<.33&&scale>=.1&&!['Dunwich','Point Lookout','Amity Point'].includes(name))continue;
     let [x,y]=screen(...local([lon,lat]));
     if(scale<.026&&name==='Dunwich')y+=32;
     if(reserved.some(([u,v])=>Math.abs(x-u)<94&&y>v-55&&y<v+14))continue;
     if(x<-70||x>w+70||y<0||y>h)continue;
     const big=['Dunwich','Amity Point','Point Lookout'].includes(name);
     ctx.font=big?'650 15px Segoe UI, sans-serif':'550 11px Segoe UI, sans-serif';
     ctx.strokeStyle='#092431b0';ctx.fillStyle=big?'#eef7ea':'#e1eadc';ctx.strokeText(name,x,y);ctx.fillText(name,x,y)
   }
 }
}
