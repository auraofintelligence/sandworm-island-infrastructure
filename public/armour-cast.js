// Scale studies. Coordinates are metres, Z up. The widest outline is
// the parting plane. Each half tapers towards a flat end without overhangs.
const sub=([x,y,z],[a,b,c])=>[x-a,y-b,z-c]
const dot=([x,y,z],[a,b,c])=>x*a+y*b+z*c
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
function normal([a,b,c]){
 const n=cross(sub(b,a),sub(c,a)),length=Math.hypot(...n)
 return n.map(v=>v/length)
}
const volume=faces=>faces.reduce((sum,[a,b,c])=>sum+dot(a,cross(b,c))/6,0)
const reverse=faces=>faces.map(([a,b,c])=>[a,c,b])
function cap(ring){
 return ring.slice(1,-1).map((b,i)=>[ring[0],b,ring[i+2]])
}
function band(a,b,faceted=false){
 return a.flatMap((p,i)=>{
   const j=(i+1)%a.length
   return !faceted||i%2?[[p,a[j],b[i]],[a[j],b[j],b[i]]]:[[p,a[j],b[j]],[p,b[j],b[i]]]
 })
}
function model(name,id,outline,foot,crown,steps=[]){
 const edge=outline.map(([x,y])=>[x,y,0])
 const ring=([x,y,z,sx,sy])=>outline.map(([u,v])=>[x+u*sx,y+v*sy,z])
 const base=ring(foot),top=ring(crown),lower=band(base,edge,true)
 const layers=[edge,...steps.map(ring),top]
 const shoulders=layers.slice(1).map((layer,i)=>band(layers[i],layer,true))
 const upper=shoulders.flat()
 const cast=[...reverse(cap(base)),...lower,...upper,...cap(top)]
 const extent=i=>Math.max(...edge.map(p=>p[i]))-Math.min(...edge.map(p=>p[i]))
 const width=extent(0),depth=extent(1),height=crown[2]-foot[2]
 // Allow 5 mm of backing at 1:20. A wider clipped corner indexes the two
 // halves. The filling opening is tapered outwards through the top backing.
 const x=width/2+.1,y=depth/2+.1
 const frame=z=>[[x,-y+.07],[x,y-.07],[x-.07,y],[-x+.07,y],[-x,y-.07],[-x,-y+.15],[-x+.15,-y],[x-.07,-y]].map(([a,b])=>[a,b,z])
 const rim=frame(0),lid=frame(crown[2]+.1),floor=frame(foot[2]-.1)
 const port=(r,z)=>ring([crown[0],crown[1],z,r/width,r/depth])
 const throat=port(.21,crown[2]),mouth=port(.27,lid[0][2])
 const flange=band(rim,edge)
 const baseFaces=[...reverse(cap(floor)),...reverse(lower),...cap(base)]
 const lidFaces=[...band(mouth,throat),...reverse(band(top,throat)),...reverse(shoulders.reverse().flat())]
 const bottom=[...baseFaces,...flange,...band(floor,rim)]
 const cover=[...lidFaces,...reverse(flange),...band(lid,mouth),...band(rim,lid)]
 const m3=volume(cast)
 return {name,id,width,depth,height,volume:m3,massKg:m3*2400,parts:{cast,top:cover,bottom},
   recessed:{bottom:baseFaces.length,top:lidFaces.length,cast:0}}
}

export const armourCasts=[
 model('Low wedge','wedge',[
   [.92,-.28],[.67,.24],[.16,.49],[-.46,.43],[-.92,.2],[-.85,-.24],[-.37,-.49],[.42,-.4]
 ],[-.04,0,-.24,.73,.7],[-.39,.015,.39,.31,.53]),
 model('Angular boulder','boulder',[
   [.77,-.12],[.59,.44],[.18,.71],[-.49,.53],[-.77,.02],[-.61,-.55],[.03,-.71],[.49,-.52]
 ],[.05,-.08,-.51,.57,.55],[-.12,.14,.72,.45,.39]),
 // Original test tile. Two offset terraces and a high rib leave a broad
 // shoulder on one side. Each terrace slopes outwards to keep positive draft.
 model('Stepped slope tile','tile',[
   [.85,-.43],[.85,.43],[.67,.62],[-.67,.62],[-.85,.43],[-.85,-.43],[-.67,-.62],[.67,-.62]
 ],[0,0,-.17,.9,.9],[-.24,0,.39,.36,.6],[
   [0,0,.10,.96,.96],[-.07,0,.12,.79,.8],[-.09,0,.24,.73,.75],[-.22,0,.26,.43,.66]
 ])
]

// The printed halves sit on their backs with the cavities facing up.
// Rotating the upper half about X preserves the winding and the handedness.
function oriented(index,part){
 const faces=armourCasts[index]?.parts[part]
 if(!Array.isArray(faces))throw RangeError('Unknown model or part')
 return part==='top'?faces.map(f=>f.map(([x,y,z])=>[x,-y,-z])):faces
}
export function armourSTL(index,part){
 const faces=oriented(index,part)
 const min=[0,1,2].map(i=>Math.min(...faces.flat().map(p=>p[i])))
 const data=new DataView(new ArrayBuffer(84+50*faces.length))
 data.setUint32(80,faces.length,true)
 let at=84
 for(const face of faces){
   const mm=face.map(p=>sub(p,min).map(n=>n*1000/20))
   for(const vector of [normal(face),...mm])for(const n of vector){
     data.setFloat32(at,n,true)
     at+=4
   }
   at+=2
 }
 return data.buffer
}
export function downloadSTL(index,part){
 const url=URL.createObjectURL(new Blob([armourSTL(index,part)],{type:'model/stl'}))
 const link=document.createElement('a')
 link.href=url
 link.download='sandworm-'+armourCasts[index].id+'-'+part+'-1-20-mm.stl'
 document.body.append(link)
 link.click()
 link.remove()
 setTimeout(()=>URL.revokeObjectURL(url),30000)
}

// Draw from the same triangles as the print. Mould interiors are drawn
// before the flange and outer walls, so the near lip masks the recess.
function project(faces,yaw,tilt){
 const c=Math.cos(yaw),s=Math.sin(yaw),u=Math.cos(tilt),v=Math.sin(tilt)
 function turn([x,y,z]){
   const depth=x*s+y*c
   return [x*c-y*s,depth*v+z*u,z*v-depth*u]
 }
 const visible=[]
 let left=Infinity,right=-Infinity,low=Infinity,high=-Infinity
 faces.forEach((face,i)=>{
   const n=turn(normal(face))
   if(n[2]<=0)return
   const points=face.map(turn)
   for(const [x,y] of points){
     left=Math.min(left,x);right=Math.max(right,x)
     low=Math.min(low,y);high=Math.max(high,y)
   }
   visible.push({i,n,points,depth:points.reduce((a,p)=>a+p[2],0)})
 })
 return {visible,width:right-left,height:high-low,cx:(left+right)/2,cy:(low+high)/2}
}
const tones={cast:[212,174,122],bottom:[61,181,166],top:[224,157,62]}
function shade(ctx,part,view,scale,x,y,recessed){
 const stone=part==='cast',base=tones[part]
 if(stone)view.visible.sort((a,b)=>a.depth-b.depth)
 ctx.lineJoin='round'
 for(const {i,n,points} of view.visible){
   const projected=points.map(([u,v])=>[x+(u-view.cx)*scale,y-(v-view.cy)*scale])
   const light=dot(n,[-.52,.74,.43])
   // The cavity faces precede the flat flanges in each mesh.
   const tone=(.65+.48*light)*(i<recessed ? .72 : 1)
   const colour='rgb('+base.map((c,j)=>Math.min(255,Math.round(c*tone+7*j+6))).join(',')+')'
   ctx.beginPath()
   for(const p of projected)ctx.lineTo(...p)
   ctx.closePath()
   ctx.fillStyle=ctx.strokeStyle=colour
   ctx.lineWidth=1.1
   ctx.stroke();ctx.fill()
   if(!stone)continue
   // Seed each facet separately to keep the grains still as the stone turns.
   let seed=29+i
   const random=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296
   const [a,b,c]=projected
   for(let k=0;k<190;k++){
     let r=random(),s=random()
     if(r+s>1){r=1-r;s=1-s}
     const at=j=>a[j]+r*(b[j]-a[j])+s*(c[j]-a[j])
     const grain=.3+random()**4*1.8
     ctx.fillStyle=random()>.45?'#fff4d549':'#39251c3d'
     ctx.fillRect(at(0),at(1),grain,grain*.7)
   }
 }
}

export function attachArmour(canvas){
 const ctx=canvas.getContext('2d')
 let index=0,mould=false,yaw=-.46,tilt=.45,drag=null
 function draw(){
   const w=canvas.clientWidth,h=canvas.clientHeight
   if(!w||!h)return
   const dpr=Math.min(2,window.devicePixelRatio||1)
   canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)
   ctx.setTransform(dpr,0,0,dpr,0,0)
   const bg=ctx.createLinearGradient(0,0,0,h)
   bg.addColorStop(0,'#1b4248');bg.addColorStop(1,'#091f29')
   ctx.fillStyle=bg;ctx.fillRect(0,0,w,h)
   const stacked=mould&&h>w
   const parts=mould?['bottom','top']:['cast']
   const cols=stacked?1:parts.length,rows=stacked?2:1
   const cw=w/cols,ch=h/rows
   const views=parts.map(part=>project(oriented(index,part),yaw,tilt))
   const scale=Math.min(...views.map(v=>Math.min(cw*.89/v.width,Math.max(1,ch-(mould?35:0))*.81/v.height)))
   views.forEach((view,i)=>{
     const x=cw*(.5+i%cols),y=ch*(.5+Math.floor(i/cols))-(mould?10:0)
     ctx.save()
     ctx.translate(x,y+view.height*scale*.46)
     ctx.scale(view.width*scale*.56,view.height*scale*.15)
     const shadow=ctx.createRadialGradient(0,0,0,0,0,1)
     shadow.addColorStop(0,'#000e13ce');shadow.addColorStop(1,'#000e1300')
     ctx.fillStyle=shadow;ctx.fillRect(-1,-1,2,2)
     ctx.restore()
     shade(ctx,parts[i],view,scale,x,y,armourCasts[index].recessed[parts[i]])
     if(mould){
       ctx.fillStyle=i?'#ffcd81':'#97eddb'
       ctx.font='bold 13px system-ui';ctx.textAlign='center'
       ctx.fillText(i?'Top · fill opening':'Base',x,y+ch/2-4,cw-5)
     }
   })
 }
 const turn=(dx,dy)=>{
   yaw+=dx
   tilt=Math.max(mould ? .15 : -1.5,Math.min(1.56,tilt+dy))
   draw()
 }
 canvas.tabIndex=0
 canvas.style.touchAction='none'
 canvas.style.cursor='grab'
 canvas.addEventListener('pointerdown',e=>{
   if(drag||e.button!==0)return
   drag=e;canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing'
 })
 canvas.addEventListener('pointermove',e=>{
   if(e.pointerId!==drag?.pointerId)return
   turn((e.clientX-drag.clientX)*.012,(e.clientY-drag.clientY)*.012);drag=e
 })
 canvas.addEventListener('lostpointercapture',()=>{drag=null;canvas.style.cursor='grab'})
 canvas.addEventListener('keydown',e=>{
   const delta={ArrowLeft:[-.2,0],ArrowRight:[.2,0],ArrowUp:[0,.14],ArrowDown:[0,-.14]}[e.key]
   if(delta){e.preventDefault();turn(...delta)}
 })
 new ResizeObserver(draw).observe(canvas)
 draw()
 return (selected,showMould=false)=>{
   index=selected
   if(mould!==showMould)tilt=showMould ? .98 : .45
   mould=showMould
   draw()
 }
}
