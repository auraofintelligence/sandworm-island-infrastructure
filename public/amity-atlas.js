import {local,projection} from './tunnel-plan.js'
import {satelliteLayer} from './tunnel-ground.js'
import {parcels} from './amity-map.js'
import {layouts,clubSize,clubPlace,reservePlan,drawSports,sportsLegend} from './amity-layout.js'
import {drawYard} from './amity-yard-map.js'
import {armLabels,yardNames} from './amity-network.js'
import {drawShore,shorePath,mapPumps,shoreName,shoreColour,pumpColour,goneColour,goneSpot,reefColour,reefSpot} from './shore-route.js'
import {sceneTools} from './scene-tools.js'
import {flatView} from './flat-view.js'
import {twoLines} from './scene-labels.js'

// What the lines and colours mean on each flat drawing. Places carry their own names.
const orange='#ff9867',gold='#ffcf76',cyan='#80ffe2',green='#a8f03c'
export function atlasKey({phase,view,yard,other}){
 if(phase==='routes')return [{kind:'dash',colour:orange,text:'Flinders loop tunnel'},{colour:shoreColour,text:shoreName},{kind:'dot',colour:pumpColour,also:'#ffffff',text:'Pumps, running and waiting'},
  {kind:'area',colour:goneColour,text:'Beach gone since 2022'},{kind:'dot',colour:reefColour,text:'Row of reef, an idea'},...(other?[{kind:'dash',colour:'#dfe9e7',text:'From '+other}]:[])]
 if(phase==='restore')return [{kind:'dash',colour:cyan,text:'What would come out'}]
 if(phase==='sports')return sportsLegend.map((text,i)=>({n:i+1,text}))
 const lot={colour:'#ffcf69',text:'Edge of the lot'},area=yard==='reserve'?[{colour:green,text:'Planning area'}]:[],water={colour:'#70dfff',text:'Water'}
 if(view==='levels')return [{kind:'area',colour:'#2fb4e6',text:'Lower ground'},{kind:'area',colour:'#ee8f33',text:'Higher ground'},...area]
 if(view==='ground')return [lot,...area,water,{kind:'dash',colour:'#e9f1ef',text:'Road'}]
 return [{colour:'#ffcf69',text:'First tunnel, and the belt to the wash plant'},{kind:'dash',colour:'#c9d6d8',text:'The other tunnels'}]
}
export function atlas(host,online,status){
 const canvas=host.querySelector('canvas'),ctx=canvas.getContext('2d')
 let frame,state
 const queue=()=>{
  if(!frame&&canvas.clientWidth)frame=requestAnimationFrame(draw)
 }
 const imagery=satelliteLayer(queue,status),near=flatView(canvas,{changed:queue,least:.6,roam:.5}),tools=sceneTools(host,{canvas,about:'Amity map',changed:queue})
 new ResizeObserver(queue).observe(canvas)
 function draw(){
  frame=null
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h||!state)return
  const {study,phase,chosen}=state,{routes,yard,tie,loop}=study
  const other=phase==='routes'?state.other:null,names=tools.names
  const r=Math.min(devicePixelRatio||1,2),wide=w>535
  canvas.width=w*r;canvas.height=h*r
  ctx.setTransform(r,0,0,r,0,0)
  const club=phase==='sports'
  const {centre}=club?clubPlace:layouts[yard],{width,height}=club?{width:Math.hypot(clubSize.width,clubSize.height),height:Math.hypot(clubSize.width,clubSize.height)}:clubSize
  if(state.launch&&(phase==='yard'||phase==='restore')){
   ctx.fillStyle='#0b2731';ctx.fillRect(0,0,w,h)
   drawYard(ctx,w,h,state.launch,phase==='restore',queue,status,{names,near,blocked:tools.blocked()})
   return
  }
  const room=tools.room
  let [x,z]=local(centre),scale=Math.min((w-42)/width,(room.low<h?room.low:h-68)/height)
  if(phase==='routes'){
   const points=[...[...routes,...(other?.routes??[])].flatMap(t=>t.path),...shorePath]
   const xs=points.map(p=>p.x),zs=points.map(p=>p.z)
   x=(Math.min(...xs)+Math.max(...xs))/2;z=(Math.min(...zs)+Math.max(...zs))/2
   scale=Math.min((w-(wide?90:44))/(Math.max(...xs)-Math.min(...xs)),(room.low-room.top-(wide?64:94))/(Math.max(...zs)-Math.min(...zs)))
  }
  if(scale<=0)return
  scale*=near.k
  // Routes sit in the clear part of the picture, and so does the club on a phone.
  const middle=phase==='routes'||room.low<h?(room.top+room.low-h)/2+(room.low<h?3:0):-5
  const cam=projection(x,z,w/2+near.x,h/2+middle*near.k+near.y,scale,0,0,1)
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
  // Names keep off the scale bar, the buttons and each other. A small map shows a few
  // places until someone zooms in, and leaves the lines and dots to the key.
  const used=[[0,h-40,size*scale+28,h],[0,0,32,28],...tools.blocked()]
  let spare=wide||near.k>1.5?99:5
  function tag([a,b],text,colour,align=0,below=false,place=true){
   if(!names||!spare||a<0||b<0||a>w||b>h||!place&&(!wide||tools.keyed))return
   const fs=wide?13:12,lines=twoLines(text,wide)
   ctx.font='bold '+fs+'px system-ui'
   const tw=Math.max(...lines.map(t=>ctx.measureText(t).width))+14,th=fs*1.2*lines.length+7
   const spots=[[align,below?12:-th-12],[align,below?-th-12:12],[1.2,-th/2],[-1.2,-th/2],[align,th+16],[align,-2*th-16]]
   const spot=spots.map(([side,d])=>[Math.max(4,Math.min(w-tw-4,a-tw/2+(tw/2+8)*side)),Math.max(4,Math.min(h-th-4,b+d))])
    .find(([u,v])=>used.every(([l,t,r,e])=>u+tw+3<l||u>r+3||v+th+3<t||v>e+3))
   if(!spot)return
   const [left,top]=spot;spare--;used.push([left,top,left+tw,top+th])
   ctx.beginPath();ctx.roundRect(left,top,tw,th,6)
   ctx.fillStyle='#051a24f5';ctx.fill();ctx.lineWidth=1;ctx.strokeStyle=colour;ctx.stroke()
   ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';lines.forEach((t,i)=>ctx.fillText(t,left+tw/2,top+th/2+(i-(lines.length-1)/2)*fs*1.2))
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
   const ends=routes.map(t=>[t,at(t.anchors.at(-1))]),second=other&&at(other.routes[0].anchors[0])
   for(const [t,end] of ends){
    if(t.amity==='transfer'){ctx.beginPath();ctx.arc(...end,12,0,Math.PI*2);ctx.lineWidth=3;ctx.strokeStyle=t.colour;ctx.stroke()}
    else dot(end,t.colour,t.amity===chosen?6:4)
   }
   dot(origin,gold,6);if(second)dot(second,'#fff',6)
   // The most useful names first: the station picked, the yards, then the other stops.
   const name=([t,end])=>t.amity==='transfer'?tag(end,tie==='bend'?'Bend':'Campground',t.colour,tie==='bend'?-1:1,true):tag(end,armLabels[t.amity],t.colour,t.amity==='reef'?-1:0,t.amity==='sports')
   const picked=ends.find(([t])=>t.amity===chosen);if(picked)name(picked)
   tag(origin,yardNames[yard],gold,1,false)
   if(second)tag(second,yardNames[other.yard],'#fff',1,true)
   for(const e of ends)if(e!==picked&&e[0].amity!=='transfer'&&e[0].amity!=='sports')name(e)
   for(const e of ends)if(e!==picked&&(e[0].amity==='transfer'||e[0].amity==='sports'))name(e)
   tag(at(shorePath[52]),shoreName,shoreColour,0,true,false)
   tag(at(goneSpot),'Beach gone since 2022',goneColour,.35,false,false)
   tag(at(reefSpot),'Reef · idea',reefColour,.6,false,false)
   if(near.k>1.8)for(const c of mapPumps)tag(at(c),'Pump '+c.n,pumpColour,0,true)
   const bend=loop.path.map(at).filter(([u,v])=>u>w*.48&&u<w-20&&v>5&&v<h*.55)
    .sort(([u],[v])=>Math.abs(u-w*.57)-Math.abs(v-w*.57))[0]
   if(bend)tag(bend,'Flinders loop',orange,0,true,false)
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
 return (study,phase,chosen,launch,other)=>{
  if(state?.phase!==phase||state?.study.yard!==study.yard||state?.launch?.view!==launch?.view)near.home()
  state={study,phase,chosen,launch,other};tools.naming(phase!=='yard'||launch?.view!=='table')
  tools.key(atlasKey({phase,view:launch?.view,yard:study.yard,other:other&&yardNames[other.yard]}));queue()
 }
}
