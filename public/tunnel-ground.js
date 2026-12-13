import {local} from './tunnel-plan.js';
export function basemap(geo,refresh){
 const tile=(file,west,north,width,height)=>{
   const img=new Image();img.onload=refresh;img.onerror=refresh;img.src='images/'+file+'-qsat.webp';
   const [x,z]=local([west,north]),[right,bottom]=local([west+width,north-height]);
   return {img,x,z,w:right-x,h:bottom-z}
 };
 const near=tile('dunwich',153.38,-27.48,.04,.04),wide=tile('straddie',153.32,-27.32,.30,.50);
 // Replace the simplified Dunwich coast between two shared shoreline nodes.
 const coast=geo.island.land[0].slice(),detail=geo.town.land[0];
 const join=([x,y],a,b)=>Math.abs(x-a)<.00001&&Math.abs(y-b)<.00001;
 const south=pt=>join(pt,153.40951,-27.50604),north=pt=>join(pt,153.40607,-27.49071);
 const i=coast.findIndex(south),j=coast.findIndex(north);
 const start=detail.findIndex(south),end=detail.findIndex(north);
 if(i>=0&&j>i&&start>=0&&end>start)coast.splice(i,j-i+1,...detail.slice(start,end+1));
 const land=[coast,...geo.island.land.slice(1)].map(r=>r.map(local));
 const roads=g=>g.roads.filter(([,type])=>!['footway','crossing','pedestrian','steps','path'].includes(type))
   .map(([name,type,line])=>({name,major:['secondary','tertiary','primary'].includes(type)||['Mallon Street','Yabby Street','Junner Street'].includes(name),pts:line.map(local)}));
 const town=roads(geo.town),island=roads(geo.island);
 const short=[['Dunwich',153.40455,-27.49848],['Little Ship Club',153.40399,-27.49296],['QUAMPI',153.40568,-27.50320],
    ['Mallon St',153.40475,-27.50045],['Ballow Rd',153.40330,-27.49979],['Yabby St',153.40525,-27.49406],
    ['East Coast Rd',153.40502,-27.49575],['Bayly St',153.40350,-27.50225]];
 return function draw(ctx,w,h,scale,view,sat,stations){
   const {screen,matrix}=view;
   ctx.fillStyle='#134859';ctx.fillRect(0,0,w,h);
   ctx.save();ctx.transform(...matrix);
   function path(pts){
     ctx.beginPath();for(const [x,z] of pts)ctx.lineTo(x,z)
   }
   for(const ring of land){
     path(ring);ctx.closePath();ctx.fillStyle='#355952';ctx.fill();ctx.lineWidth=3/scale;ctx.strokeStyle='#aec5a2';ctx.stroke()
   }
   const images=sat&&wide.img.naturalWidth;
   if(images)ctx.drawImage(wide.img,wide.x,wide.z,wide.w,wide.h);
   if(sat&&near.img.naturalWidth&&scale>.065)ctx.drawImage(near.img,near.x,near.z,near.w,near.h);
   if(!sat){
     for(const [key,col] of [['green','#426c50'],['beach','#c0ae82'],['piers','#d5d7c6']]){
       for(const pts of geo.town[key]){path(pts.map(local));ctx.fillStyle=col;ctx.fill()}
     }
     const step=10**Math.ceil(Math.log10(43/scale));
     ctx.beginPath();
     for(let x=-5500;x<=24000;x+=step) {ctx.moveTo(x,-18000);ctx.lineTo(x,31000)}
     for(let z=-18000;z<=31000;z+=step){ctx.moveTo(-5500,z);ctx.lineTo(24000,z)}
     ctx.lineWidth=1/scale;ctx.strokeStyle='#e1fff716';ctx.stroke()
   }
   ctx.lineCap='round';ctx.lineJoin='round';
   for(const list of scale>.095?[island,town]:[island]){
     for(const {major,pts} of list){
       if(!major&&scale<.17)continue;
       path(pts);ctx.strokeStyle=sat?(major?'#fff2c384':'#e2ebe444'):(major?'#f2e5bf':'#a9beba');
       ctx.lineWidth=(major?2.3:1.1)*(sat?.68:1)*Math.min(2.5,Math.max(.52,scale*2))/scale;ctx.stroke()
     }
   }
   ctx.restore();
   ctx.fillStyle=sat?'#03172450':'#06243024';ctx.fillRect(0,0,w,h);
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
