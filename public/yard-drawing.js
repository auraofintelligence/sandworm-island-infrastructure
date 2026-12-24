import {plot} from './flinders-layout.js';
import {local} from './tunnel-plan.js';
import {fieldGrid,rect,sportsAreas,plantPad} from './yard-plans.js';

// A common site grid keeps the factory and the community reuse plan in
// register with the same perimeter tracks. Dimensions are local metres.
export function drawHQ({centre,land,mode,club,axis,path,dot,label,scale,names=true}){
 if(!land.length)return;
 const [clearing,...parcels]=land,grid=fieldGrid(centre);
 const pin=local([153.42437,-27.506]);
 path(clearing.ring,'#93ffe3',2.4,'#50efc51a');
 if(mode==='lots'){
   for(const p of parcels)path(p.ring,'#ffce77',1.9,'#e5aa4017',[7,4]);
   label(grid(-87,-154),'123 SP311721',0,0,'#ffdc95');
   label(grid(9,130),'67 SP104056',0,0,'#ffdc95');
   label(grid(224,101),'123',0,0,'#ffdc95');
   dot(pin,6,'#6ecbff');label(pin,'RP1 · irrigation',0,-21,'#95e1ff');
   return
 }
 const pad=(p,fill='#184952ef',edge='#a3e9d8',line=1.3)=>path(rect(grid,...p),edge,line,fill);
 const road=(pts,w=12,colour='#647879')=>{
   const route=pts.map(p=>grid(...p));
   path(route,'#062630',w*scale+2);
   path(route,colour,w*scale);
   if(w>=10)path(route,'#ede8ca',1,null,[5,5])
 };
 const shed=([x,y,w,h],fill='#e6eee6')=>{
   pad([x,y,w,h],fill,'#0b3c45',1);
   pad([x,y+h*.23,w-1,h*.44],'#8aa9b7','#8aa9b7',.5);
   for(let u=x-w/2+6;u<x+w/2;u+=8)path([grid(u,y-h/2),grid(u,y+h/2)],'#10314359',.8)
 };
 const marker=(x,y,text,short)=>label(grid(x,y),names&&scale>.68?text:short,0,0,'#fff');
 // The access track meets the north-eastern corner. Keep the centre
 // available for circulation, growing space and a retained grove.
 road([[243,-33],[201,-11],[76,-10],[20,-9],[-73,-9]],club?8:13,club?'#dbc899':'#626e76');
 if(!club){
   road([[-82,-10],[-82,-84],[28,-84],[28,-229],[-191,-229],[-192,-85],[-82,-84]]);
   road([[19,-9],[19,88],[34,144]]);
   road([[-77,-10],[-77,182],[20,182],[34,144]]);
   pad(plantPad,'#103a43ed');
   const [px,py]=plantPad;
   for(const x of plot.roads)pad([px+x,py,16,plot.depth],'#647879','#a0b0a4');
   for(const [i,z] of plot.rows.entries()){
     const y=py+z;
     pad([px-25,y,116,22],'#517075',i===3?'#febc62':'#678789');
     pad([px+plot.feed,y,20,18],'#b48156','#eee0bf',.7);
     pad([px+plot.sorted,y,20,18],'#ebcf91','#fff1b4',.7);
     pad([px-21,y,80,3],'#febc62','#523d1f');
     shed([px+plot.washer,y,16,12],'#79d2cb');
     for(const x of plot.tanks)dot(grid(px+x,y-8.65),Math.max(1.5,2.65*scale),'#98e5f4');
     if(i%2===0){
       for(const x of [43,58,73])pad([px+x,y,13,17],'#819491','#bdccbc',.6)
     }else{
       pad([px+60,y,62,3],'#febc62','#523d1f');
       if(i===1)for(const x of [59,69])dot(grid(px+x,y),Math.max(2,4*scale),'#dff7ff')
     }
   }
   pad([88,-140,92,169]);
   for(let i=0;i<4;i++)shed([88,-201+i*40,80,28]);
   pad([-26,91,71,134]);
   for(const x of [-42,-11])shed([x,89,24,116]);
   pad([162,139,136,76]);
   for(let j=0;j<4;j++)for(let k=0;k<7;k++)pad([108+k*18,113+j*17,14,12],k%3?'#ddc595':'#e0b781','#dec696',.6);
   if(axis){
     const heading=(u,v)=>[axis.x+Math.cos(axis.theta)*u-Math.sin(axis.theta)*v,axis.z+Math.sin(axis.theta)*u+Math.cos(axis.theta)*v];
     path(rect(heading,0,0,110,14),'#ffca6b',2,'#c27c21ca');
     path([grid(-8,112),[axis.x,axis.z]],'#fff2bf',2,null,[4,3]);
     dot([axis.x,axis.z],5,'#ffce77')
   }
   marker(-85,-164,'1  Wash & sort','1');
   marker(88,-140,'2  Casting','2');
   marker(-24,91,'3  Assembly','3');
   marker(163,139,'4  Stock','4');
   if(axis)label([axis.x,axis.z],'Launch',25,19,'#ffcd76')
 }else{
   const {courts,fields}=sportsAreas();
   pad([-66,-180,263,88],'#146b69d4');
   road([[-185,-116],[87,-116],[87,-10]],8,'#ead5a6');
   road([[-98,-119],[-98,-14],[-56,30],[-56,140],[34,145]],8,'#ead5a6');
   road([[-56,61],[32,61],[32,141],[174,141]],6,'#ead5a6');
   for(const p of [...courts,...fields]){
     const [x,y,w,h]=p;
     pad(p,'#ffe1a6','#9b784b',.8);
     if(scale>.59){
       path(rect(grid,x,y,w===22?16:62,w===22?8:32),'#fff',.8,'#d5a86538');
       path([grid(x,y-h/2+1),grid(x,y+h/2-1)],'#367080',1.15)
     }
   }
   // Clubrooms, covered terraces, event space and shaded arrival.
   shed([-8,27,74,31],'#6fcfbd');
   shed([-7,95,59,23],'#6fcfbd');
   pad([165,142,113,78],'#477558','#8acb9d');
   shed([166,111,74,10]);
   for(let i=0;i<3;i++)shed([108,-174+i*42,52,18],'#5d9ca6');
   for(let i=0;i<3;i++)shed([147+i*30,30,12,56],'#4890ad');
   for(let i=0;i<16;i++)dot(grid(-185+15*i,-233),Math.max(2,4*scale),'#71b969');
   marker(-67,-179,'1  Volleyball','1');
   marker(-123,-55,'2  Fields','2');
   marker(-6,27,'3  Clubhouse','3');
   marker(166,145,'4  Cinema lawn','4');
   if(axis){
     const stop=[axis.x,axis.z];
     path([grid(34,145),stop],'#ffdf8b',3);
     dot(stop,10,'#ffe6af');dot(stop,5,'#0f6668');
     label(stop,'Sandy Sports',0,24,'#ffe2a0')
   }
 }
}
export function drawDepot({land,lot,strip,path,mode,scale,label,dot,axis,centre,bus}){
 for(const f of land){
   const selected=f.lotplan===lot?.lotplan;
   path(f.ring,selected?'#8dffe1':'#fff2c5',selected?2.6:1.6,selected?'#007b7055':'#f8d68b12',selected?[]:[6,4]);
   if(!selected&&f.lotplan==='136SL11785'&&!bus)label(local([153.41618,-27.48005]),'Lot 136',0,-5,'#fff2c5')
 }
 if(!lot)return;
 if(mode==='lots'||!axis||!strip){
   label(centre,bus?'99 SP128334':'137 SL11490',0,0,'#8dffe1');return
 }
 path(strip.ring,'#ffcf74',2,'#efaa40ab');
 dot(centre,6,'#ffca5c');
 label(centre,bus?'Lot 99 · Bus depot':'Lot 137 · Plant',0,Math.min(94,scale*29+18),'#c3ffef')
}
