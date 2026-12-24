import {local} from './tunnel-plan.js'
import {drawCastSymbol} from './reef-cast.js'
import {groundAt} from './amity-relief.js'
import {contains} from './yard-plans.js'
import {offset,relative} from './yard-geometry.js'
import {launchFrame,direction,degrees,machine} from './yard-launcher.js'
import {r as wallRadius} from './amity-size.js'

// Unaltered Queensland Latest State Program exports. Both the photo and
// the land records stay fixed when the editor moves the launch.
const frames={
 claytons:['images/amity-claytons-site.jpg',153.4425,-27.4049,153.447,-27.4009],
 reserve:['images/amity-reserve-site.jpg',153.436,-27.4075,153.443,-27.4]
}
const photos=new Map(),ink='#041e29',gold='#ffcf69',cyan='#80ffe2',red='#ff967e'
export function drawYard(ctx,w,h,state,restore,queue,status,{names=true,near={k:1,x:0,y:0},blocked=[]}={}){
 const {plan,view,target,bearing,progress,targets}=state
 const {site,parts,axis,issues}=plan
 const reserve=site.yard==='reserve',wide=w>510
 const land=view==='ground',dial=view==='table'&&parts&&!restore,shaded=view==='levels'
 const span=dial?parts.table.radius*2.75:0
 const [x,z,width,height]=dial?[...axis.origin,span,span]:land?
  (reserve?[-22,-56,590,650]:[0,-35,265,280]):
  (reserve?[24,0,262,222]:[0,-8,145,150])
 const scale=Math.min((w-12)/width,(h-34)/height)*near.k
 const mid=[w/2+near.x-x*scale,h/2+near.y-z*scale-7*near.k]
 const screen=([a,b])=>[mid[0]+a*scale,mid[1]+b*scale]
 const [src,west,south,east,north]=frames[site.yard]
 if(!photos.has(src)){
  const img=new Image()
  img.onload=img.onerror=queue;img.src=src
  photos.set(src,img)
 }
 const image=photos.get(src)
 if(image.naturalWidth){
  const [u,v]=screen(relative(local([west,north]),site.origin))
  const [r,b]=screen(relative(local([east,south]),site.origin))
  ctx.drawImage(image,u,v,r-u,b-v)
  status('QLD aerial · dates vary')
 }
 ctx.fillStyle=land?'#00192330':'#00192365';ctx.fillRect(0,0,w,h)
 ctx.lineJoin='round';ctx.lineCap='round'
 function line(points,colour,thick,dash=[],fill=null){
  ctx.beginPath()
  for(const p of points)ctx.lineTo(...screen(p))
  if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill()}
  ctx.lineWidth=thick;ctx.strokeStyle=colour;ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([])
 }
 function disc(p,r,fill,stroke=ink,weight=1){
  ctx.beginPath();ctx.arc(...screen(p),r,0,2*Math.PI);ctx.fillStyle=fill;ctx.fill()
  ctx.lineWidth=weight;ctx.strokeStyle=stroke;ctx.stroke()
 }
 function arrow(p,a,colour,r=7){
  ctx.save();ctx.translate(...screen(p));ctx.rotate(a)
  ctx.beginPath();ctx.moveTo(r,0);ctx.lineTo(-r*.8,r*.65);ctx.lineTo(-r*.35,0);ctx.lineTo(-r*.8,-r*.65);ctx.closePath()
  ctx.lineWidth=1;ctx.strokeStyle=ink;ctx.stroke();ctx.fillStyle=colour;ctx.fill();ctx.restore()
 }
 const occupied=[[0,0,49,43],[0,h-39,w,39],...blocked.map(([l,t,r,b])=>[l,t,r-l,b-t])]
 function tag(p,text,dx=0,dy=0,colour='#fff'){
  const [u,v]=screen(p)
  if(!names||u<0||v<0||u>w||v>h)return
  const font=wide?12:10,dh=font+10
  ctx.font='650 '+font+'px system-ui'
  const dw=ctx.measureText(text).width+14
  const a=Math.max(4,Math.min(w-dw-4,u+dx-dw/2))
  const b=[0,1,-1,2,-2].map(i=>v+dy-dh/2+i*(dh+4)).find(b=>b>=4&&b+dh<h-4&&
   occupied.every(([l,t,r,d])=>a+dw+3<l||a>l+r+3||b+dh+2<t||b>t+d+2))
  if(b==null)return
  occupied.push([a,b,dw,dh])
  ctx.beginPath();ctx.moveTo(u,v);ctx.lineTo(a+dw/2,b+dh/2);ctx.strokeStyle=ink;ctx.lineWidth=3;ctx.stroke()
  ctx.lineWidth=1.2;ctx.strokeStyle=colour;ctx.stroke()
  ctx.beginPath();ctx.roundRect(a,b,dw,dh,6);ctx.fillStyle='#031d27f5';ctx.fill()
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=colour;ctx.fillText(text,a+dw/2,b+dh/2)
 }
 if(shaded){
  const d=5
  const min=site.lotStats.min,range=site.lotStats.range||1
  for(let i=-120;i<=160;i+=d)for(let j=-130;j<=120;j+=d){
   const level=groundAt(site.yard,i,j)
   if(level==null||!contains(site.lot,[i,j]))continue
   const [a,b]=screen([i-d/2,j-d/2])
   ctx.fillStyle='hsla('+(194-163*(level-min)/range)+' 84% 57% / .55)'
   ctx.fillRect(a,b,d*scale+.5,d*scale+.5)
  }
 }
 if(site.lot)line(site.lot,gold,2,[],'#fff0b10a')
 if(site.area){line([...site.area,site.area[0]],'#052b10',5);line([...site.area,site.area[0]],'#a8f03c',2.2,[],'#a8f03c14')}
 for(const f of site.sensitive)line(f.path,'#ffe9c69e',1.2,[4,4],'#ffc77d22')
 for(const road of site.roads){
  line(road.path,'#0d2230da',Math.max(4,scale*5))
  line(road.path,'#e9f1ef',Math.max(1.4,scale*1.1),[6,4])
 }
 for(const water of site.water){
  line(water.path,'#00274d9a',6);line(water.path,'#70dfff',2.5)
 }
 if(!restore&&axis){
  for(const t of targets){
   const selected=t===target
   const path=t.route.path.map(p=>relative([p.x,p.z],site.origin))
   line(path,ink,selected?6:3)
   line(path,selected?gold:t.route.colour,selected?3.5:1.8,selected?[]:[6,5])
  }
 }
 if(parts&&restore){
  for(const p of plan.footprint)line(p.ring,cyan,1.4,[5,4],'#7ce6d71a')
  tag(axis.origin,'Remove pit and plant',0,0,cyan)
 }else if(parts){
  const {turn,table,wash,water,bins,assembly,rack,belt}=parts
  const q=table.centre,r=table.radius,arm=direction(bearing)
  const colour=issues.length?red:cyan
  line(plan.lane,ink,6*scale+3);line(plan.lane,'#6b8189',6*scale)
  line(plan.lane,'#ffffffcc',1.5,[6,5])
  disc(turn.centre,(turn.radius+3)*scale,'#546974',ink,2)
  disc(turn.centre,turn.radius*scale,'#506773','#e9f0e3',1)
  disc(turn.centre,(turn.radius-3)*scale,'#547666',ink)
  for(let i=0;i<3;i++)arrow(offset(turn.centre,i*2.094,turn.radius),i*2.094+Math.PI/2,'white',Math.min(6,scale*2.5))
  disc(site.access.point,5,gold)
  function pad(part,fill,decorate){
   const {length:l,width:b}=part
   line(part.ring,ink,2,[],fill)
   ctx.save();ctx.translate(...screen(part.centre));ctx.rotate(part.angle);ctx.scale(scale,scale)
   decorate(l,b);ctx.restore()
  }
  pad(rack,'#3a525c',(l,b)=>{
   for(let u=2.7;u<l-1.9;u+=4.7)for(let v=2.6;v<b-1.9;v+=4.5)drawCastSymbol(ctx,u-l/2,v-b/2)
  })
  pad(assembly,'#b0cbc8',(l,b)=>{
   ctx.fillStyle='#709099';ctx.fillRect(-l/2,0,l,b/2)
   for(let u=-l/2+1;u<l/2;u+=2){ctx.fillStyle='#36546788';ctx.fillRect(u,-b/2,.25,b)}
  })
  pad(parts.lane,'#8f948c',(l,b)=>{
   ctx.strokeStyle='#ffcf69';ctx.lineWidth=.2;ctx.strokeRect(-l/2+.4,-b/2,l-.8,b)
  })
  pad(parts.cast,'#5d717a',(l,b)=>{
   for(let u=-l/2+1.6;u<l/2-2;u+=2.8)for(let v=-b/2+7;v<b/2-1.5;v+=1.5){ctx.fillStyle=(Math.round(u+v)%3)?'#1f5f92':'#b4432c';ctx.fillRect(u,v,2.3,1.1)}
   ctx.fillStyle='#f4eedc';for(const v of [-b/2+2.6])for(const u of [-3,1.2]){ctx.beginPath();ctx.arc(u,v,1.7,0,7);ctx.fill()}
  })
  for(const link of plan.links)line(link.ring,ink,1,[],link.id==='water'?'#76ddff':gold)
  pad(bins,'#af7c46',(l,b)=>{
   for(let i=0;i<plan.bays;i++){
    ctx.fillStyle='#fbd590';ctx.fillRect(-l/2+i*5+.45,-b/2+.4,4.1,b-.8)
    ctx.fillStyle='#efd0a8';ctx.fillRect(-l/2+i*5+.6,-b/2+.4,.6,b-.8)
   }
  })
  pad(water,'#1d4455',(l,b)=>{
   for(const sign of [-1,1]){
    ctx.beginPath();ctx.arc(l/4*sign,0,l*.209,0,Math.PI*2);ctx.fillStyle='#399fcb';ctx.fill()
    ctx.strokeStyle='#b5f6ff';ctx.lineWidth=.48;ctx.stroke()
   }
  })
  pad(wash,'#245865',(l,b)=>{
   for(let i=0;i<plan.lines;i++){
    const v=i*b/plan.lines-b/2+.85
    ctx.fillStyle='#72deb9';ctx.fillRect(-l/2+1,v,l-2,b/plan.lines-1.7)
    for(let x=2;x<l-1;x+=1.4){ctx.fillStyle='#147b74';ctx.fillRect(x-l/2,v+.3,.5,b/plan.lines-2.3)}
   }
  })
  pad(belt,'#354755',(l,b)=>{
   for(let u=-l/2;u<l/2;u+=1){ctx.fillStyle=gold;ctx.fillRect(u,-b/2,.3,b)}
  })
  arrow(belt.centre,belt.angle+Math.PI,gold,Math.min(7,scale*1.55))
  disc(q,r*scale,'#102e39f5',colour,3)
  disc(q,(r-2)*scale,'#0b2029','#4f7479',1)
  const f=launchFrame(plan,bearing,progress,target)
  if(f){
   line(f.ring,gold,Math.max(3,scale*.74))
   line([f.rear,f.lift],gold,Math.max(2,scale))
   disc(plan.paths.belt[0],4,gold)
  }
  for(let deg=0;deg<360;deg+=5){
   const a=direction(deg),major=deg%30===0
   if(land&&!major)continue
   line([offset(q,a,r*.97),offset(q,a,r*(major?.81:.91))],major?'#c5f7fd':'#6796a1',major?1.6:1)
   // The deck covers the numbers at both of its ends.
   if(dial&&major&&!(f&&Math.abs(Math.sin((deg-bearing)*Math.PI/180))<.37)){
    ctx.font='bold '+(wide?13:10)+'px system-ui'
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff'
    ctx.fillText(deg?deg+'°':'N 0°',...screen(offset(q,a,r*.72)))
   }
  }
  for(const t of targets)disc(offset(q,direction(t.bearing),r),dial?6:3,t.route.colour)
  if(f){
   const bed=site.spec.width
   const end=offset(q,arm,site.spec.pit/2)
   line([f.rear,end],'#8399a3',scale*bed)
   for(const s of [-1,1])line([offset(f.rear,arm,0,s*bed*.33),offset(end,arm,0,s*bed*.33)],'#bfd0d2',Math.max(1,scale*.34))
   line([q,offset(q,arm,r*1.23)],gold,2,target?[]:[4,4])
   arrow(offset(q,arm,r*1.16),arm,gold,dial?10:6)
   // The head follows the sampled curve and the machine's body trails it.
   const a=Math.atan2(f.nose[1]-f.tail[1],f.nose[0]-f.tail[0])
   ctx.save();ctx.translate(...screen(f.nose));ctx.rotate(a);ctx.scale(scale,scale)
   const part=(color,from,to)=>{ctx.fillStyle=color;ctx.fillRect(-machine*from,-wallRadius,machine*(from-to),wallRadius*2)}
   part('#f0ede2',1,0);part('#21827f',.84,.63);part('#21827f',.4,.32);part('#ff9c32',.1,0)
   ctx.restore()
   if(!land)disc(q,2.8,gold)
  }
  if(dial){
   tag(offset(q,arm,r*1.23),degrees(bearing),0,0,gold)
  }else if(land){
   tag(q,issues.length?'Check launch':'Launch · '+degrees(bearing),0,32,colour)
   tag(site.access.point,site.access.road,30,-20)
   tag(reserve?[107.11,15.51]:[-52.28,-118.22],'Wallum Creek',reserve?36:-15,22,'#85e4ff')
   if(reserve){
    tag([27,-200],'Playing field',-30,-12)
    tag([-165,-128],'Campground',-26,9)
    tag([109,-123],'Community centre',35,-14)
   }
  }else{
   tag(site.access.point,site.access.road,0,-19)
   tag(turn.centre,'Truck turn',wide?59:39,0)
   tag(rack.centre,'Reef blocks',-41,-23)
   if(!shaded){
    tag(wash.centre,plan.lines===2?'Twin wash':'Wash plant',-55,20,cyan)
    tag(parts.cast.centre,'Segment casting',0,30)
    tag(assembly.centre,'Wall segments',assembly.centre[0]<0?-53:54,-7)
    tag(bins.centre,'Sand bays',-9,28,gold)
    tag(water.centre,'Water return',-8,-31,'#97e4ff')
   }else tag(q,'Ground range · '+plan.ground.range?.toFixed(1)+' m',0,-18)
  }
 }
 const size=[100,50,20,10,5,2,1].find(n=>n*scale<=65)||1
 ctx.fillStyle='#031a23ef';ctx.fillRect(7,h-36,size*scale+14,28)
 ctx.fillRect(9,9,37,26);ctx.fillStyle='#fff';ctx.fillRect(14,h-14,size*scale,2)
 ctx.font='bold 12px system-ui';ctx.textAlign='center';ctx.textBaseline='middle'
 ctx.fillText(size+' m',14+size*scale/2,h-24);ctx.fillText('↑ N',27,22)
}
