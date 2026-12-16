// Illustrative signal generator, with no pressure, speed or fault limits.
// All signals depend only on the replay clock so any frame can be revisited.
const tau=2*Math.PI,letters='ABCDEFGH';
const mean=list=>Math.round(list.reduce((a,b)=>a+b,0)/list.length);
const faceInk='#86ead8',ramInk='#ffc486',white='#edf5f7',dim='#adc2cb';
export function instrumentFrame(seconds){
 const a=seconds*tau/12;
 const face=Array.from({length:12},(_,i)=>{
   const s=(i+.5)*tau/12;
   return Math.round(53+10*Math.sin(2*a)+5*Math.cos(5*a)+17*Math.cos(s-a)+8*Math.sin(2*s+3*a)+5*Math.cos(5*s-9*a))
 });
 const quarters=Array.from({length:4},(_,i)=>face.slice(i*3,i*3+3));
 const hydraulic=Array.from({length:8},(_,i)=>{
   const s=i*tau/8;
   return Math.round(47+9*Math.sin(a-.7)+5*Math.sin(4*a)+11*Math.sin(2*a-s)+12*Math.cos(a-2*s)+8*Math.sin(4*a+s))
 });
 return {face,hydraulic,average:quarters.map(mean),peak:quarters.map(q=>Math.max(...q)),levels:[mean(face),mean(hydraulic)]}
}

function panel(canvas,ratio){
 const ctx=canvas.getContext('2d'),w=canvas.clientWidth,h=canvas.clientHeight;
 if(!ctx||!w||!h)return null;
 if(canvas.width!==Math.round(w*ratio))canvas.width=Math.round(w*ratio);
 if(canvas.height!==Math.round(h*ratio))canvas.height=Math.round(h*ratio);
 ctx.setTransform(ratio,0,0,ratio,0,0);
 const font=Math.min(14,Math.max(11,w/31));
 function rect(x,y,width,height,colour){
   ctx.fillStyle=colour;ctx.fillRect(x,y,width,height)
 }
 function text(value,x,y,colour=white,size=font,align='center'){
   ctx.fillStyle=colour;ctx.font='600 '+size+'px ui-monospace,Consolas,monospace';
   ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(value,x,y)
 }
 function disc(x,y,r,fill,edge,width=1){
   ctx.beginPath();ctx.arc(x,y,r,0,tau);
   ctx.fillStyle=fill;ctx.fill();
   if(edge){ctx.strokeStyle=edge;ctx.lineWidth=width;ctx.stroke()}
 }
 function gradient(x,y,u,v,colours){
   const g=ctx.createLinearGradient(x,y,u,v);
   colours.forEach((c,i)=>g.addColorStop(i/(colours.length-1),c));return g
 }
 function gauge(x,y,width,height,value,ink){
   const f=value/100;
   rect(x-width/2-1,y-1,width+2,height+2,'#49606a');
   rect(x-width/2,y,width,height,'#07151c');
   rect(x-width/2,y+height*(1-f),width,height*f,gradient(0,y,0,y+height,[ink,ink+'70']));
   for(let i=1;i<height/4;i++)rect(x-width/2,y+height-i*4,width,1,'#061116a8');
   rect(x-width/2-1,y+height*(1-f)-1,width+2,2,ink)
 }
 rect(0,0,w,h,gradient(0,0,0,h,['#162631','#09141c']));
 return {ctx,w,h,font,rect,text,disc,gradient,gauge}
}

function cutter({ctx,w,h,font,rect,text,disc,gradient,gauge},{face,average,peak}){
 const diameter=Math.min(h,w*.56),cx=Math.max(.3*w,diameter*.56),cy=h/2,r=diameter*.325;
 const chrome=gradient(cx-r,cy-r,cx+r,cy+r,['#697987','#e4eef2','#9caeb6','#e0eaf0','#526570']);
 const metal=gradient(cx-r,cy+r,cx+r,cy-r,['#475966','#86969e','#43545f','#97a6ae']);
 disc(cx,cy,r+3,'#081017','#506570');
 disc(cx,cy,r,chrome);
 disc(cx,cy,r*.94,metal);
 disc(cx,cy,r*.72,'#20343f','#a3b3bb');
 disc(cx,cy,r*.66,'#101e28','#0a131a');
 for(let i=0;i<4;i++){
   ctx.save();ctx.translate(cx,cy);ctx.rotate(i*tau/4);
   rect(-r*.108,-r*.91,r*.216,r*.86,'#2c3e49');
   rect(-r*.092,-r*.91,r*.184,r*.86,gradient(-r*.1,0,r*.1,0,['#5e707a','#dce7ee','#99afb7','#667a84']));
   rect(-r*.029,-r*.81,r*.058,r*.43,'#728692');
   ctx.restore();
   const a=(i+.5)*tau/4;
   text(i+1,cx+r*.471*Math.sin(a),cy-r*.471*Math.cos(a),faceInk,font)
 }
 disc(cx,cy,r*.296,chrome,'#283c48',2);
 disc(cx,cy,r*.221,metal,'#d6e1e5');
 disc(cx,cy,r*.13,'#273742','#6e838d');
 face.forEach((value,i)=>{
   const a=(i+.5)*tau/12,u=Math.sin(a),v=-Math.cos(a);
   const x=cx+r*.834*u,y=cy+r*.834*v;
   disc(x,y,r*.098,'#223540');
   disc(x,y,r*.072,white);
   disc(x,y,r*.038,'#78979e');
   text(value,cx+diameter*.432*u,cy+diameter*.432*v,white,font+.4)
 });
 const start=cx+diameter*.562+4,span=(w-start-9)/4;
 rect(start-7,11,1,h-22,'#37515e');
 for(const [j,values] of [average,peak].entries()){
   const top=6+j*(h-5)/2,bottom=top+h/2-9;
   text(j?'Peak':'Mean',start,top+font*.5,dim,font,'left');
   const edge=start+font*3.35;
   rect(edge,top+4,w-edge-9,3,'#3a525d');
   rect(edge,top+4,(w-edge-9)*mean(values)/100,3,faceInk);
   values.forEach((value,i)=>{
     const x=start+span*(i+.5);
     gauge(x,top+font+7,Math.min(15,span*.42),h/2-font*2-20,value,faceInk);
     text(i+1,x,bottom-font*.5,white)
   })
 }
}

function hydraulics({w,h,font,rect,text,gauge},values,history){
 const gap=Math.min(12,w*.023),span=(w*.558-gap*3)/8;
 const top=font+17,base=h-font-14;
 const center=i=>gap+span*(i+.5)+(i>=4?gap:0);
 for(let j=0;j<5;j++)rect(gap,top+(base-top)*j/4,w*.558-2*gap,1,'#394e5a');
 values.forEach((value,i)=>{
   const x=center(i);
   text(value,x,top-font,white);
   gauge(x,top,Math.min(16,span*.52),base-top,value,ramInk);
   text(letters[i],x,base+font,white)
 });
 const edge=w*.567,step=(w-edge-gap-6)/8,rows=history.length,dy=(base-top)/rows;
 rect(edge-1,11,1,h-22,'#37515e');
 text('Last 8 s',edge+6,top-font,dim,font,'left');
 for(let i=0;i<8;i++){
   const x=edge+6+i*step;
   text(letters[i],x+step/2,base+font,white);
   for(let j=0;j<rows;j++){
     const level=history[j]?.hydraulic[i];
     const ink=level==null?'#25343e':'rgba(255,190,115,'+(level/100)+')';
     rect(x+.6,top+dy*j+.5,step-1.2,dy-1.25,ink)
   }
 }
}

function lines({ctx,w,h,rect},seconds,phase){
 const x=1,y=2,span=w-2,height=h-4;
 for(let i=1;i<12;i++)rect(x+span*i/12,y,1,height,'#243942');
 for(let i=1;i<4;i++)rect(x,y+height*i/4,span,1,'#294049');
 const points=[];
 for(let i=0;i<=120;i++){
   const time=seconds-(120-i)/10;
   if(time>=0)points.push([x+span*i/120,instrumentFrame(time+phase).levels])
 }
 [faceInk,ramInk].forEach((ink,k)=>{
   ctx.beginPath();
   points.forEach(([u,v],j)=>{
     const row=y+height*(1-v[k]/100);
     if(!j)ctx.moveTo(u,row);else ctx.lineTo(u,row)
   });
   ctx.lineWidth=2;ctx.strokeStyle=ink;ctx.stroke()
 })
}

export function instruments(cutters,cylinders,trend){
 let drawn=-1;
 return (seconds,force=false,phase=0)=>{
   // Limit instrument repaints during playback. A seek or pause redraws the
   // exact frame immediately, even in the same tenth of a second.
   const step=Math.floor(seconds*10);
   if(!force&&step===drawn)return;
   drawn=step;
   const ratio=Math.min(2,globalThis.devicePixelRatio||1);
   const a=panel(cutters,ratio),b=panel(cylinders,ratio),c=panel(trend,ratio);
   const frame=instrumentFrame(seconds+phase);
   if(a)cutter(a,frame);
   if(b)hydraulics(b,frame.hydraulic,Array.from({length:8},(_,i)=>{
     const t=seconds-7+i;
     return t>=0?instrumentFrame(t+phase):null
   }));
   if(c)lines(c,seconds,phase);
   cutters.setAttribute('aria-label','Synthetic cutter signals, clockwise from the top. '+frame.face.join(', '));
   cylinders.setAttribute('aria-label','Synthetic hydraulics. '+frame.hydraulic.map((v,i)=>letters[i]+' '+v).join(', '));
   trend.setAttribute('aria-label','Mean signals over the last 12 seconds. Cutter '+frame.levels[0]+', hydraulics '+frame.levels[1]+'.')
 }
}
