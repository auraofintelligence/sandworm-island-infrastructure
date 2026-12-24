// Coordinates are longitude, latitude. The arrows interpret the studies linked
// beside the map. They are not particle tracks, instrument data or pipe surveys.
import {pumpAnnotations,pumpSites,pumpViews} from './amity-pumps.js'
import {sceneTools} from './scene-tools.js'
import {zoomButtons} from './scene-controls.js'
const rad=Math.PI/180
const south=lat=>-Math.asinh(Math.tan(lat*rad))/rad
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const gold='#ffcf60',coral='#ff8979',mint='#78ffed',ink='#031c27'
// Centre and visible spans before padding. North is always up.
const views={
 drift:[153.47,-27.748,.42,.89],
 amity:[153.435,-27.389,.121,.083],
 storm:[153.4515,-27.3905,.028,.019],
 jumpinpin:[153.447,-27.731,.057,.048],
 ...pumpViews
}
const focus=view=>({north:'drift',south:'drift',ebb:'amity',flood:'amity',jumpEbb:'jumpinpin',jumpFlood:'jumpinpin'})[view]||view
function fit(view,w,h){
 const [lon,lat,dx,dy]=views[focus(view)]
 const scale=Math.min((w-34)/dx,(h-86)/(south(lat-dy/2)-south(lat+dy/2)))
 return {x:lon,y:south(lat)-10/scale,scale}
}

// A common channel axis on the imagery keeps the two phases registered.
// Actual peak velocities can occur on opposite banks. The overview splits
// the centreline at its midpoint to show alternate directions without overlap.
const rainbow=[[153.422,-27.42],[153.427,-27.41],[153.433,-27.399],[153.438,-27.387],[153.441,-27.371]]
const pin=[[153.427,-27.742],[153.433,-27.74],[153.438,-27.729],[153.442,-27.728],[153.447,-27.7295],[153.451,-27.730],[153.455,-27.73],[153.46,-27.728],[153.465,-27.726]]
function tide(mode,axis,arrow){
 if(mode==='ebb'||mode==='jumpEbb')return arrow(axis,'tide')
 if(mode==='flood'||mode==='jumpFlood')return arrow([...axis].reverse(),'tide')
 const middle=Math.floor(axis.length/2)
 arrow(axis.slice(0,middle+1).reverse(),'tide')
 arrow(axis.slice(middle),'tide')
}

// Examples along exposed, east-facing sections. Neither inlet is drawn
// as a continuous sand conveyor. The northern shore faces a different way.
const beaches=[
 [[153.548,-28.148],[153.486,-28.13],[153.46,-28.075]],
 [[153.456,-28.061],[153.447,-28.024],[153.445,-27.957]],
 [[153.445,-27.917],[153.447,-27.85],[153.459,-27.789],[153.468,-27.751]],
 [[153.47,-27.713],[153.477,-27.646],[153.49,-27.59]],
 [[153.492,-27.577],[153.526,-27.48],[153.562,-27.439]]
]
export function annotations(mode,arrow,label){
 if(mode==='spit'||mode==='tweed'){
  pumpAnnotations(mode,arrow,label)
 }else if(focus(mode)==='jumpinpin'){
  tide(mode,pin,arrow)
  if(mode==='jumpinpin'){
   arrow([[153.453,-27.753],[153.456,-27.743],[153.457,-27.736]])
   arrow([[153.458,-27.721],[153.458,-27.713],[153.459,-27.707]])
  }
  label('Jumpinpin',153.45,-27.7296,-1,-32)
  label('North Stradbroke',153.444,-27.714,-1,0)
  label('South Stradbroke',153.445,-27.743,-1,18)
  label('Sandbars',153.463,-27.728,1,27)
 }else if(mode==='storm'){
  for(const [x,y] of [[153.447,-27.392],[153.452,-27.389],[153.456,-27.39]]){
   arrow([[x+.005,y+.008],[x,y+.0015]],'water')
  }
  arrow([[153.4535,-27.3888],[153.45,-27.3906],[153.4475,-27.3916],[153.444,-27.3922]])
  label('Amity Beach',153.443,-27.3928,-1,16)
  label('Sand spit',153.4534,-27.38952,1,20)
  label('Flinders Beach',153.461,-27.394,1,24)
 }else if(focus(mode)==='amity'){
  tide(mode,rainbow,arrow)
  if(mode==='amity'){
   arrow([[153.498,-27.416],[153.482,-27.413],[153.459,-27.383],[153.445,-27.387]])
   arrow([[153.489,-27.395],[153.476,-27.376],[153.463,-27.352]])
  }
  label('Amity Point',153.44,-27.396,1,15)
  label('Moreton Island',153.424,-27.355,-1,0)
  label('South Passage',153.434,-27.374,-1,0)
  label('Rainbow Channel',153.426,-27.406,-1,0)
  label('Flinders Beach',153.473,-27.406,-1,38)
 }else{
  for(const [i,path] of beaches.entries()){
   if(mode!=='south')arrow(path)
   // Leave the curved, sheltered headland reach out of the reversal example.
   if(i&&mode!=='north')arrow([...path].reverse(),mode==='south'?'south':'opposite')
  }
  arrow([[153.564,-27.422],[153.527,-27.397],[153.488,-27.407],[153.464,-27.373],[153.443,-27.378]])
  if(mode!=='south'){
   arrow([[153.571,-27.419],[153.525,-27.39],[153.477,-27.361],[153.458,-27.318]])
  }
  if(mode!=='drift'){
   for(const [lon,lat] of [[153.48,-28.02],[153.48,-27.838],[153.518,-27.56]]){
    arrow([[lon+.068,lat+(mode==='north'?-.06:.06)],[lon,lat]],'water')
   }
  }
  label('Amity',153.44,-27.396,-1,0,'amity')
  label('Jumpinpin',153.45,-27.73,-1,0,'jumpinpin')
  label('The Spit · Seaway',...pumpSites.spit.house.slice(1,3),-1,0,'spit')
  label('Tweed · Snapper',...pumpSites.tweed.outlet.slice(1,3),1,0,'tweed')
  label('Point Lookout',153.546,-27.435,1,0)
  label('North Stradbroke',153.444,-27.546,-1,0)
  label('South Stradbroke',153.434,-27.837,-1,0)
  label('Gold Coast',153.427,-28.046,-1,0)
  label('Moreton Island',153.419,-27.327,-1,0)
  label('Main Beach',153.468,-27.626,1,0)
  label('Moreton Bay',153.349,-27.47,-1,0)
 }
}

// What the arrows mean in the study on show. The notes beside the map use the same words.
export function driftKey(mode){
 if(mode==='spit'||mode==='tweed')return [{colour:gold,text:'Sand carried by waves'},{kind:'dash',colour:gold,text:'Sand pumped through a pipe'}]
 if(mode==='storm')return [{colour:mint,text:'Waves'},{colour:gold,text:'Where sand may move'}]
 if(focus(mode)==='amity'||focus(mode)==='jumpinpin')return [{colour:mint,text:/ebb/i.test(mode)?'Tide going out':/flood/i.test(mode)?'Tide coming in':'Tides, out and in'},{colour:gold,text:'Where loose sand could travel'}]
 if(mode==='north')return [{colour:mint,text:'Incoming waves'},{colour:gold,text:'Possible sand drift'}]
 if(mode==='south')return [{colour:mint,text:'Incoming waves'},{colour:coral,text:'Possible sand drift'}]
 return [{colour:gold,text:'Sand drifting north'},{colour:coral,text:'Sand drifting south'}]
}
function drawOverlay(c,mode,w,h,point,{names=true,arrows=true,blocked=[]}={}){
 const compact=h<440||w<510,size=compact?11:14
 const hits=[]
 const occupied=[[0,0,42,48],[0,h-31,210,31],[w-108,h-35,108,35],...blocked.map(([l,t,r,b])=>[l,t,r-l,b-t])]
 function arrow(coords,kind){
  if(!arrows)return
  // Offset the return arrow a few screen pixels for the comparison only.
  const pts=coords.map(p=>point(...p))
  if(kind==='opposite')for(const p of pts)p[0]+=compact?12:17
  const [endX,endY]=pts.at(-1),[prevX,prevY]=pts.at(-2)
  const angle=Math.atan2(endY-prevY,endX-prevX)
  const color=kind==='water'||kind==='tide'?mint:kind==='south'||kind==='opposite'?coral:gold
  const weight=compact?2.6:3.7, head=Math.min(weight*3.7,Math.hypot(endX-pts[0][0],endY-pts[0][1])*.38)
  const path=new Path2D()
  path.moveTo(...pts[0])
  for(let i=1;i<pts.length-1;i++){
   const [x,y]=pts[i],[nx,ny]=pts[i+1]
   if(kind==='pump')path.lineTo(x,y)
   else path.quadraticCurveTo(x,y,(x+nx)/2,(y+ny)/2)
  }
  path.lineTo(endX-head*.55*Math.cos(angle),endY-head*.55*Math.sin(angle))
  c.save()
  c.lineCap='round';c.lineJoin='round'
  if(kind==='pulse'||kind==='pump')c.setLineDash([weight*2.5,weight*2])
  const stroke=kind==='tide'?weight*2:weight
  c.strokeStyle=ink;c.lineWidth=stroke+2.5;c.stroke(path)
  c.strokeStyle=color;c.lineWidth=stroke;c.stroke(path)
  if(kind==='tide'){
   // Place a sand arrow on the actual quadratic, with a tangent matching
   // the water. Keep the marks apart when a small phone compresses the inlet.
   let last=pts[0]
   for(let i=1;i<pts.length-1;i++){
    const [u,v]=pts[i-1],[x,y]=pts[i],[a,b]=pts[i+1]
    const sx=i===1?u:(u+x)/2,sy=i===1?v:(v+y)/2,tx=(x+a)/2,ty=(y+b)/2
    const px=(sx+2*x+tx)/4,py=(sy+2*y+ty)/4
    if(Math.hypot(px-last[0],py-last[1])<head*2.3||Math.hypot(px-endX,py-endY)<head*1.8)continue
    last=[px,py]
    c.save();c.translate(px,py);c.rotate(Math.atan2(ty-sy,tx-sx))
    c.beginPath();c.moveTo(head*.55,0);c.lineTo(-head*.48,head*.48);c.lineTo(-head*.3,0);c.lineTo(-head*.48,-head*.48);c.closePath()
    c.lineWidth=1.5;c.strokeStyle=ink;c.stroke();c.fillStyle=gold;c.fill();c.restore()
   }
  }
  c.setLineDash([]);c.translate(endX,endY);c.rotate(angle)
  c.beginPath();c.moveTo(0,0);c.lineTo(-head,head*.55);c.lineTo(-head*.78,0);c.lineTo(-head,-head*.55);c.closePath()
  c.lineWidth=1.5;c.strokeStyle=ink;c.stroke();c.fillStyle=color;c.fill()
  c.restore()
 }
 function label(name,lon,lat,side,dy,key){
  if(!names||compact&&name==='Moreton Bay')return
  const [x,y]=point(lon,lat)
  if(x<1||y<1||x>w-1||y>h-1)return
  const color=key?gold:'#fff'
  c.font='650 '+size+'px system-ui'
  const width=c.measureText(name).width+(key?26:14),height=size+(key?14:10)
  const gap=name==='Main Beach'?(compact?28:43):compact?16:36
  const left=clamp(side>0?x+gap:x-gap-width,5,w-width-5)
  const right=left+width
  const collides=top=>occupied.some(([a,b,bw,bh])=>left<a+bw+3&&right>a-3&&top<b+bh+3&&top+height>b-3)
  const top=[0,-1,1,-2,2].map(i=>clamp(y+dy-height/2+i*(height+3),5,h-height-5))
   .find(t=>!collides(t)&&(key||Math.abs(t+height/2-y)<height*1.6))
  if(top===undefined)return
  occupied.push([left,top,width,height])
  c.beginPath();c.moveTo(x,y);c.lineTo(clamp(x,left,right),top+height/2)
  c.strokeStyle=ink;c.lineWidth=3;c.stroke();c.strokeStyle=color;c.lineWidth=1;c.stroke()
  c.fillStyle=color;c.beginPath();c.arc(x,y,key?4:2.5,0,Math.PI*2);c.fill()
  c.strokeStyle=ink;c.lineWidth=1.5;c.stroke()
  c.beginPath();c.roundRect(left,top,width,height,6)
  c.fillStyle=key?'#08252ef5':'#041e29c9';c.fill()
  if(key){
   c.strokeStyle=gold;c.lineWidth=1;c.stroke()
   hits.push({left,right,top,bottom:top+height,key})
  }
  c.fillStyle=color;c.textBaseline='middle';c.fillText(name+(key?' ›':''),left+7,top+height/2)
 }
 annotations(mode,arrow,label)
 return hits
}

function scaleBar(c,w,h,camera){
 const metresPerPixel=111319.49/Math.cosh(camera.y*rad)/camera.scale
 const m=[20000,10000,5000,2000,1000,500,200,100,50,20,10].find(x=>x/metresPerPixel<Math.min(90,w*.2))
 const len=Math.round(m/metresPerPixel)
 c.save()
 c.font='bold 12px system-ui';c.textAlign='center';c.textBaseline='middle'
 c.fillStyle='#031c27d9'
 c.beginPath();c.roundRect(9,9,29,32,7);c.fill()
 c.fillStyle='white';c.fillText('↑ N',23,25)
 c.fillStyle='#031c27d9'
 c.beginPath();c.roundRect(w-len-22,h-37,len+14,30,5);c.fill()
 c.fillStyle='white';c.fillText(m>=1000?m/1000+' km':m+' m',w-15-len/2,h-25)
 c.fillRect(w-len-15,h-16,len,2);c.fillRect(w-len-15,h-20,2,5);c.fillRect(w-17,h-20,2,5)
 c.restore()
}

// `host` holds the canvas and a `.mapCredit` link.
export function coastView(host,choose){
 const canvas=host.querySelector('canvas'),source=host.querySelector('.mapCredit'),c=canvas.getContext('2d')
 const cache=new Map(),pointers=new Map()
 let mode,camera,frames,queued,hits=[],show=true,start
 const w=()=>canvas.clientWidth,h=()=>canvas.clientHeight
 const queue=()=>{if(!queued&&w())queued=requestAnimationFrame(draw)}
 const folder='images/amity-coast/'
 fetch(folder+'frames.json').then(r=>r.json()).then(f=>{frames=f;queue()})
  .catch(()=>{source.textContent='Map unavailable · reload to retry'})
 const tools=sceneTools(host,{canvas,about:'Sand drift map',changed:queue,toggles:[{key:'arrows',text:'Arrows',on:()=>show,set:on=>{show=on}}]})

 function tile(key){
  if(!cache.has(key)){
   const img=new Image()
   cache.set(key,img)
   img.onload=img.onerror=queue
   img.src=folder+key+'.jpg'
  }
  return cache.get(key)
 }

 function draw(){
  queued=null
  const width=w(),height=h()
  if(!width||!height||!frames||!camera)return
  const dpr=Math.min(devicePixelRatio||1,2)
  if(canvas.width!==Math.round(width*dpr))canvas.width=Math.round(width*dpr)
  if(canvas.height!==Math.round(height*dpr))canvas.height=Math.round(height*dpr)
  c.setTransform(canvas.width/width,0,0,canvas.height/height,0,0)
  c.fillStyle=ink;c.fillRect(0,0,width,height)
  const {scale}=camera
  const bound=(x,lo,hi,half)=>hi-lo<2*half?(lo+hi)/2:clamp(x,lo+half,hi-half)
  // On short screens leave room to display both ends of the route.
  const [l,b,r,t]=frames.region
  const wide=width>(r-l)*scale||height>(south(b)-south(t))*scale
  const base=wide?'wide':'region'
  const [west,bottom,east,top]=frames[base]
  camera.x=bound(camera.x,west,east,width/(2*scale))
  camera.y=bound(camera.y,south(top),south(bottom),height/(2*scale))
  const point=(lon,lat)=>[width/2+(lon-camera.x)*scale,height/2+(south(lat)-camera.y)*scale]
  let layer='',pending=false
  // The base is continuous across the state border. Request finer extracts only
  // while zoomed in. Aerial insets use a geographic grid over a few kilometres
  // (less than one source pixel of Mercator curvature over these small spans).
  for(const [key,[left,low,right,high]] of Object.entries(frames)){
   if((key==='wide'||key==='region')&&key!==base)continue
   const [x,y]=point(left,high),[x2,y2]=point(right,low)
   if(x>=width||x2<=0||y>=height||y2<=0)continue
   const aerial=key==='spit'||key==='tweed'
   if(aerial&&key!==mode)continue
   if(key!==base&&x2-x<width*.52)continue
   const image=tile(key)
   if(!image.complete){pending=true;continue}
   if(!image.naturalWidth)continue
   c.drawImage(image,x,y,x2-x,y2-y)
   layer=aerial?'Aerial · © Queensland · © Planet Labs':'Sentinel-2 · 2025 · EOxCloudless'
  }
  const caption=layer||(pending?'Loading imagery…':'Map unavailable · reload to retry')
  if(source.textContent!==caption)source.textContent=caption
  hits=layer?drawOverlay(c,mode,width,height,point,{names:tools.names,arrows:show,blocked:tools.blocked()}):[]
  if(layer)scaleBar(c,width,height,camera)
 }

 function zoom(factor,x=w()/2,y=h()/2){
  const base=fit('drift',w(),h()).scale
  const next=clamp(camera.scale*factor,base,120000)
  if(next===base)return choose('drift')
  camera.x+=(x-w()/2)*(1/camera.scale-1/next)
  camera.y+=(y-h()/2)*(1/camera.scale-1/next)
  camera.scale=next;host.classList.add('y3Closer')
  queue()
 }
 function pan(dx,dy){
  camera.x-=dx/camera.scale
  camera.y-=dy/camera.scale
  queue()
 }
 zoomButtons(host,f=>zoom(1/f),()=>choose('drift'))
 canvas.onwheel=e=>{
  e.preventDefault()
  zoom(e.deltaY<0?1.28:1/1.28,e.offsetX,e.offsetY)
 }
 canvas.onkeydown=e=>{
  const step=55
  const direction={ArrowLeft:[step,0],ArrowRight:[-step,0],ArrowUp:[0,step],ArrowDown:[0,-step]}[e.key]
  if(direction)pan(...direction)
  else if(e.key==='+'||e.key==='=')zoom(1.7)
  else if(e.key==='-')zoom(1/1.7)
  else if(e.key==='Home')choose('drift')
  else return
  e.preventDefault()
 }
 const hit=(x,y)=>hits.find(p=>x>=p.left&&x<=p.right&&y>=p.top&&y<=p.bottom)
 const gesture=()=>{
  const [a,b=a]=pointers.values()
  return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)}
 }
 canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId,{x:e.offsetX,y:e.offsetY})
  start=pointers.size===1?gesture():null
 }
 canvas.onpointermove=e=>{
  const x=e.offsetX,y=e.offsetY
  if(!pointers.has(e.pointerId)){
   canvas.style.cursor=hit(x,y)?'pointer':'grab'
   return
  }
  const before=gesture()
  pointers.set(e.pointerId,{x,y})
  const after=gesture()
  if(start&&Math.hypot(start.x-x,start.y-y)<4)return
  start=null
  canvas.style.cursor='grabbing'
  if(before.d&&after.d)zoom(after.d/before.d,before.x,before.y)
  pan(after.x-before.x,after.y-before.y)
 }
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
  if(!pointers.delete(e.pointerId))return
  const button=start&&hit(start.x,start.y)
  start=null
  canvas.style.cursor='grab'
  if(button&&e.type==='pointerup')choose(button.key)
 }
 let lastFit
 return (view,reset)=>{
  const next=fit(view,w(),h())
  // Compare tides or swell without moving a zoomed map underneath the user.
  const compare=mode!==view&&focus(mode)===focus(view)&&view!=='drift'
  if(!compare&&(reset||mode!==view))camera={...next}
  else if(lastFit.scale!==next.scale){
   // Stay fitted on rotation and resizing, preserving a deliberate zoom.
   camera.x=next.x+(camera.x-lastFit.x)
   camera.y=next.y+(camera.y-lastFit.y)
   camera.scale*=next.scale/lastFit.scale
  }
  lastFit=next
  mode=view;tools.key(driftKey(view))
  // The way back shows once there is somewhere to go back to.
  host.classList.toggle('y3Closer',view!=='drift'||camera.scale>next.scale*1.02)
  queue()
 }
}
