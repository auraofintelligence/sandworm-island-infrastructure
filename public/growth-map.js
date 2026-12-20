import {local} from './tunnel-plan.js'
import {layout} from './island-growth.js'

const {lines,stops}=layout([])
const bounds=[local([153.32,-27.32]),local([153.62,-27.82])]
const position=p=>local([p.lon,p.lat])

export function islandMap(canvas,choose){
 const photo=new Image()
 const coords=stops.map(position)
 let stage=[],trip=[],points=[],dest,origin
 function paint(){
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  const ratio=Math.min(2,window.devicePixelRatio||1)
  canvas.width=w*ratio
  canvas.height=h*ratio
  const ctx=canvas.getContext('2d')
  ctx.scale(ratio,ratio)
  const xs=coords.map(a=>a[0]),zs=coords.map(a=>a[1])
  const x1=Math.min(...xs),x2=Math.max(...xs),z1=Math.min(...zs),z2=Math.max(...zs)
  const k=Math.min((w-70)/(x2-x1),(h-74)/(z2-z1))
  const project=([x,z])=>[w/2+(x-(x1+x2)/2)*k,h/2+(z-(z1+z2)/2)*k]
  points=coords.map(project)
  const [x,y]=project(bounds[0]),[r,b]=project(bounds[1])
  ctx.fillStyle='#0b2a34'
  ctx.fillRect(0,0,w,h)
  if(photo.naturalWidth)ctx.drawImage(photo,x,y,r-x,b-y)
  ctx.fillStyle='#04172160'
  ctx.fillRect(0,0,w,h)
  ctx.lineCap=ctx.lineJoin='round'
  function draw(path,width,colour){
   ctx.beginPath()
   for(const p of path)ctx.lineTo(...project([p.x,p.z]))
   ctx.lineWidth=width
   ctx.strokeStyle=colour
   ctx.stroke()
  }
  ctx.setLineDash([3,5])
  for(const line of lines)if(!stage.includes(line.id))draw(line.path,1.8,'#d5ebf0a0')
  ctx.setLineDash([])
  for(const id of stage){
   const l=lines[id]
   draw(l.path,6.5,'#05212b')
   draw(l.path,id===stage.at(-1)?4.7:3.2,l.colour)
  }
  for(const leg of trip){
   const line=lines[leg.line]
   const stopAt=id=>line.distances.slice(0,line.stops.indexOf(id)).reduce((s,n)=>s+n,0)
   const a=stopAt(leg.dir>0?leg.from:leg.to),b=stopAt(leg.dir>0?leg.to:leg.from)
   for(const [start,end] of (b>a?[[a,b]]:[[a,line.length],[0,b]])){
    draw(line.path.filter(p=>p.at>=start&&p.at<=end),2,'white')
   }
  }
  for(const s of stops){
   const [x,y]=points[s.id],active=s.lines.filter(i=>stage.includes(i))
   const end=s.id===dest||s.id===origin
   if(!active.length&&!end)continue
   ctx.beginPath()
   ctx.arc(x,y,end?6:active.length>1?4:2.4,0,2*Math.PI)
   ctx.fillStyle=end?'#ffd273':'#f4fffa'
   ctx.fill()
   ctx.lineWidth=1.5
   ctx.strokeStyle='#001c28'
   ctx.stroke()
  }
  ctx.font='bold 12px system-ui'
  const tag=(id,name,offset,side)=>{
   const [x,y]=points[id],width=ctx.measureText(name).width+14
   const left=Math.max(5,Math.min(w-width-5,x+(side?-width-6:6)))
   ctx.fillStyle='#06202bef'
   ctx.beginPath()
   ctx.roundRect(left,y+offset-12,width,21,6)
   ctx.fill()
   ctx.fillStyle='#f9f4df'
   ctx.fillText(name,left+7,y+offset+3)
  }
  tag(7,'Amity',-13,true)
  tag(18,'Point Lookout',-18,true)
  tag(4,'Dunwich',14,true)
  tag(21,'Airport',23,false)
  tag(41,'Main Beach',-3,true)
  ctx.fillStyle='#021719df'
  ctx.fillRect(0,h-18,w,18)
  ctx.fillStyle='#d6e6e6'
  ctx.font='10px system-ui'
  ctx.fillText('QSat 2017 · © Queensland · © Planet Labs',9,h-6)
 }
 new ResizeObserver(paint).observe(canvas)
 photo.onload=paint
 photo.src='images/straddie-qsat.webp'
 canvas.onclick=e=>{
  const nearest=points.map(([x,y],id)=>({id,d:Math.hypot(x-e.offsetX,y-e.offsetY)})).sort((a,b)=>a.d-b.d)[0]
  if(nearest?.d<20)choose(nearest.id)
 }
 return (ids,path,from,to)=>{
  stage=ids;trip=path||[];origin=from;dest=to
  paint()
 }
}
