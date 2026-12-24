import {local,projection} from './tunnel-plan.js'
import {satelliteLayer} from './tunnel-ground.js'
import {parcels} from './amity-map.js'
import {layouts,clubSize,clubPlace,reservePlan,drawSports} from './amity-layout.js'
import {drawYard} from './amity-yard-map.js'
import {armLabels,yardNames} from './amity-network.js'
import {drawShore,shorePath,mapPumps,shoreName,shoreColour,pumpColour,goneColour,goneSpot,reefColour,reefSpot} from './shore-route.js'

export function atlas(canvas,online,status){
 const ctx=canvas.getContext('2d')
 let frame,state
 const queue=()=>{
  if(!frame&&canvas.clientWidth)frame=requestAnimationFrame(draw)
 }
 const imagery=satelliteLayer(queue,status)
 new ResizeObserver(queue).observe(canvas)
 function draw(){
  frame=null
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h||!state)return
  const {study,phase,chosen}=state,{routes,yard,tie,loop}=study
  const other=phase==='routes'?state.other:null
  const r=Math.min(devicePixelRatio||1,2),wide=w>535
  canvas.width=w*r;canvas.height=h*r
  ctx.setTransform(r,0,0,r,0,0)
  const club=phase==='sports'
  const {centre}=club?clubPlace:layouts[yard],{width,height}=club?{width:Math.hypot(clubSize.width,clubSize.height),height:Math.hypot(clubSize.width,clubSize.height)}:clubSize
  if(state.launch&&(phase==='yard'||phase==='restore')){
   ctx.fillStyle='#0b2731';ctx.fillRect(0,0,w,h)
   drawYard(ctx,w,h,state.launch,phase==='restore',queue,status)
   return
  }
  let [x,z]=local(centre),scale=Math.min((w-42)/width,(h-68)/height)
  if(phase==='routes'){
   const points=[...[...routes,...(other?.routes??[])].flatMap(t=>t.path),...shorePath]
   const xs=points.map(p=>p.x),zs=points.map(p=>p.z)
   x=(Math.min(...xs)+Math.max(...xs))/2;z=(Math.min(...zs)+Math.max(...zs))/2
   scale=Math.min((w-76)/(Math.max(...xs)-Math.min(...xs)),(h-94)/(Math.max(...zs)-Math.min(...zs)))
  }
  if(scale<=0)return
  const cam=projection(x,z,w/2,h/2-5,scale,0,0,1)
  const at=p=>cam.screen(p.x,p.z)
  ctx.fillStyle='#123a45';ctx.fillRect(0,0,w,h)
  ctx.save();ctx.transform(...cam.matrix);imagery(ctx,w,h,r*scale,cam,online);ctx.restore()
  ctx.fillStyle='#061d26'+(phase==='routes'?'47':'54');ctx.fillRect(0,0,w,h)
  ctx.lineCap='round';ctx.lineJoin='round'
  function line(path,colour,weight,dash=[]){
   ctx.beginPath()
   for(const p of path)ctx.lineTo(...at(p))
   ctx.setLineDash(dash);ctx.strokeStyle=colour;ctx.lineWidth=weight;ctx.stroke();ctx.setLineDash([])
  }
  function dot([a,b],colour,radius=5){
   ctx.beginPath();ctx.arc(a,b,radius,0,2*Math.PI)
   ctx.strokeStyle='#07212b';ctx.lineWidth=3;ctx.stroke();ctx.fillStyle=colour;ctx.fill()
  }
  const size=[500,200,100,50,20,10,5,2,1].find(n=>n*scale<=74)||1
  // Labels keep off the scale bar.
  const used=[[8,h-38,size*scale+14]]
  function tag([a,b],text,colour,align=0,below=false){
   const fs=wide?13:11
   ctx.font='bold '+fs+'px system-ui'
   const tw=ctx.measureText(text).width+14,th=fs+10
   const left=Math.max(4,Math.min(w-tw-4,a-tw/2+(tw/2+5)*align))
   const clamp=v=>Math.max(4,Math.min(h-th-25,v))
   const top=[below?11:-th-11,below?-th-11:11,th+14,-2*th-14].map(d=>clamp(b+d))
    .find(y=>used.every(([u,v,l])=>u+l+2<left||left+tw+2<u||y+th+2<v||v+th+2<y))
   if(top==null)return
   used.push([left,top,tw])
   ctx.beginPath();ctx.roundRect(left,top,tw,th,6)
   ctx.fillStyle='#051a24f5';ctx.fill();ctx.lineWidth=1;ctx.strokeStyle=colour;ctx.stroke()
   ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,left+tw/2,top+th/2)
  }
  for(const [id,ring] of parcels){
   if(phase!=='routes'&&(id==='23SL3665')!==(yard==='claytons'))continue
   ctx.beginPath()
   for(const pt of ring)ctx.lineTo(...cam.screen(...local(pt)))
   ctx.closePath();ctx.fillStyle='#ffcf761c';ctx.fill();ctx.strokeStyle='#ffcf76'
   ctx.lineWidth=phase==='routes'?1:2;ctx.stroke()
  }
  const sports=at(routes.find(t=>t.amity==='sports').anchors.at(-1))
  const origin=at(routes[0].anchors[0])
  if(phase==='routes'){
   const orange='#ff9867',gold='#ffcf76'
   line(loop.path,'#041e27a8',5);line(loop.path,orange,3,[8,6])
   // The second yard reaches the same stations with dashed lines.
   if(other)for(const t of other.routes){
    line(t.path,'#021923d0',t.amity===chosen?8:6);line(t.path,t.colour,t.amity===chosen?5:3,[9,8])
   }
   const sorted=routes.slice().sort((a,b)=>Number(a.amity===chosen)-Number(b.amity===chosen))
   for(const t of sorted){
    const size=t.amity===chosen?7:4
    line(t.path,'#021923d0',size+3);line(t.path,t.colour,size)
   }
   // An extra option beside the arms, so it is never part of their total.
   drawShore(ctx,at,{width:chosen==='shore'?7:4,edge:'#021923'})
   for(const t of routes){
    const end=at(t.anchors.at(-1))
    if(t.amity==='transfer'){
     ctx.beginPath();ctx.arc(...end,12,0,Math.PI*2);ctx.lineWidth=3;ctx.strokeStyle=t.colour;ctx.stroke()
     tag(end,tie==='bend'?'Bend':'Campground',t.colour,tie==='bend'?-1:1,true)
    }else{
     dot(end,t.colour,t.amity===chosen?6:4)
     tag(end,armLabels[t.amity],t.colour,t.amity==='reef'?-1:0,t.amity==='sports')
    }
   }
   dot(origin,gold,6)
   tag(origin,yardNames[yard],gold,1,false)
   tag(at(shorePath[52]),shoreName,shoreColour,0,true)
   tag(at(goneSpot),'Beach gone since 2022',goneColour,.35)
   tag(at(reefSpot),'Reef · idea',reefColour,.6)
   for(const c of mapPumps)tag(at(c),'Pump '+c.pump,pumpColour,0,true)
   if(other){
    const second=at(other.routes[0].anchors[0])
    dot(second,'#fff',6)
    tag(second,yardNames[other.yard],'#fff',1,true)
   }
   const bend=loop.path.map(at).filter(([u,v])=>u>w*.48&&u<w-20&&v>5&&v<h*.55)
    .sort(([u],[v])=>Math.abs(u-w*.57)-Math.abs(v-w*.57))[0]
   if(bend)tag(bend,'Flinders loop',orange,0,true)
  }else if(phase==='sports'){
   const xz=ll=>{const [x,z]=local(ll);return {x,z}}
   line([...reservePlan.area,reservePlan.area[0]].map(xz),'#a8f03c',2)
   drawSports(ctx,...at(xz(clubPlace.centre)),scale)
   dot(sports,'#46ebc9',6);tag(sports,'Proposed stop','#46ebc9',0,true)
  }
  ctx.fillStyle='#031823d9';ctx.fillRect(8,h-36,size*scale+14,29)
  ctx.fillStyle='#fff';ctx.fillRect(15,h-14,size*scale,2)
  ctx.font='bold 11px system-ui';ctx.textBaseline='alphabetic';ctx.textAlign='center'
  ctx.fillText(size+' m',15+size*scale/2,h-19)
  ctx.textAlign='left';ctx.lineWidth=3;ctx.strokeStyle='#041a21'
  ctx.strokeText('↑ N',10,19);ctx.fillText('↑ N',10,19)
 }
 return (study,phase,chosen,launch,other)=>{state={study,phase,chosen,launch,other};queue()}
}
