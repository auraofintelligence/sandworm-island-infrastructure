import {local} from './tunnel-plan.js'
import {layouts} from './amity-layout.js'
import {satelliteLayer} from './tunnel-ground.js'
import {sceneTools} from './scene-tools.js'

// Queensland Spatial Cadastre, QSCF FeatureServer 120. © State of Queensland 2026, CC BY 4.0.
// Preserve disconnected pieces of Lot 2. These polygons are graphical, never a survey.
export const parcels=[["23SL3665",[[153.4442326,-27.4025168],[153.4439116,-27.4030887],[153.4447076,-27.4036172],[153.4454526,-27.4030755],[153.4455722,-27.4026999],[153.4451653,-27.4024422],[153.4442326,-27.4025168]]],["2SP251715",[[153.4378186,-27.400871],[153.4376024,-27.4007678],[153.4375896,-27.4007618],[153.4375984,-27.4009305],[153.4377165,-27.4009261],[153.4377587,-27.4009496],[153.4378186,-27.400871]]],["2SP251715",[[153.4379189,-27.4012134],[153.4379231,-27.4012757],[153.4378681,-27.4013793],[153.437843,-27.4015337],[153.4378753,-27.4016869],[153.4379071,-27.4018146],[153.4378541,-27.4020037],[153.4377905,-27.4021502],[153.4377642,-27.4022534],[153.4376067,-27.4024786],[153.437551,-27.4025567],[153.437581,-27.4026074],[153.4375822,-27.4026586],[153.4374752,-27.4029941],[153.4374395,-27.403106],[153.4373001,-27.4032882],[153.4368014,-27.4040756],[153.4367079,-27.4041715],[153.4366365,-27.4043951],[153.4366163,-27.4047546],[153.4365808,-27.404875],[153.436452,-27.4050997],[153.4363156,-27.4054101],[153.4362594,-27.4054624],[153.4364042,-27.405511],[153.4365196,-27.405526],[153.4367035,-27.405608],[153.436849,-27.4056822],[153.4368707,-27.4057336],[153.4369669,-27.4058083],[153.4371124,-27.4058824],[153.4372593,-27.4060165],[153.4373179,-27.4060667],[153.4373754,-27.4060656],[153.4374616,-27.4060639],[153.4375184,-27.4060373],[153.4375454,-27.4059598],[153.4375501,-27.405941],[153.4375644,-27.4059022],[153.4375869,-27.4058691],[153.4376162,-27.4058408],[153.437656,-27.4058311],[153.4376896,-27.4058424],[153.4377508,-27.405869],[153.4377734,-27.4058786],[153.4378326,-27.4059544],[153.4378351,-27.4060569],[153.437895,-27.4061585],[153.4380441,-27.4063865],[153.4380921,-27.4065048],[153.4397496,-27.4058092],[153.4407714,-27.4053803],[153.4408934,-27.4049231],[153.4412188,-27.4037035],[153.4413681,-27.4031438],[153.4417188,-27.4021003],[153.440499,-27.4017556],[153.4396781,-27.4015237],[153.4396046,-27.4017042],[153.4393843,-27.4017471],[153.4393203,-27.4022441],[153.4392465,-27.4024692],[153.4389433,-27.4023949],[153.4389069,-27.4027362],[153.4389048,-27.4032703],[153.4385605,-27.4039767],[153.4384006,-27.4043221],[153.4382259,-27.4047034],[153.4380404,-27.4050807],[153.4378656,-27.4053594],[153.4376596,-27.4057422],[153.4371264,-27.4054575],[153.4370871,-27.4054994],[153.4368499,-27.40538],[153.4366834,-27.4053136],[153.436659,-27.405237],[153.4368349,-27.4047623],[153.4369135,-27.4043973],[153.4369861,-27.4042488],[153.4370069,-27.4039965],[153.4371754,-27.4037792],[153.4375063,-27.4032103],[153.4375911,-27.4032014],[153.4376337,-27.4028831],[153.4377958,-27.4023571],[153.4379626,-27.4019718],[153.4380336,-27.4019962],[153.4380793,-27.4019663],[153.4381828,-27.4014946],[153.4382194,-27.4014605],[153.4383433,-27.4014581],[153.4388501,-27.4014752],[153.4388955,-27.4013025],[153.4384937,-27.4011889],[153.4385028,-27.4011123],[153.4383803,-27.4010776],[153.438262,-27.4012108],[153.4379189,-27.4012134]]]]
// Approximate mark read from north-up Studio using Campground, Library and Brig & Gore as anchors.
export const bank=[153.4236,-27.3948]
const frames=[
 [153.434,-27.399,3230,2050],
 [153.442,-27.4035,1350,890],
 [...bank,1500,900]
]
export function mountMap(canvas){
 const ctx=canvas.getContext('2d'),controls=document.querySelectorAll('[data-amity-frame]')
 let mode=0,queued=false
 const tools=sceneTools(canvas.parentElement,{canvas,about:'Amity Point map',from:document.querySelector('.mapOptions'),changed:queue})
 function queue(){if(!queued){queued=true;requestAnimationFrame(draw)}}
 const aerial=satelliteLayer(queue,()=>{})
 function draw(){
  queued=false
  const w=canvas.clientWidth,h=canvas.clientHeight,r=Math.min(devicePixelRatio||1,2)
  if(!w||!h)return
  canvas.width=w*r;canvas.height=h*r
  const [lon,lat,span,rise]=frames[mode],s=Math.min(w/span,h/rise)
  const [x,y]=local([lon,lat]),tx=w/2-x*s,ty=h/2-y*s
  const screen=(a,b)=>[s*a+tx,s*b+ty]
  const ground=(a,b)=>[(a-tx)/s,(b-ty)/s]
  ctx.setTransform(s*r,0,0,s*r,tx*r,ty*r)
  aerial(ctx,w,h,s*r,{screen,ground,matrix:[s,0,0,s]},false)
  for(const [lot,ring] of parcels){
   ctx.beginPath()
   for(const p of ring)ctx.lineTo(...local(p))
   ctx.closePath()
   ctx.strokeStyle=lot==='23SL3665'?'#ffcb66':'#68ffe5';ctx.lineWidth=2/s
   ctx.fillStyle=ctx.strokeStyle+'38';ctx.fill();ctx.stroke()
  }
  ctx.setTransform(r,0,0,r,0,0)
  function tag(point,text,colour,offset=0){
   if(!tools.names)return
   const [u,v]=screen(...local(point))
   ctx.font='bold 13px system-ui'
   const width=ctx.measureText(text).width+18,left=Math.max(2,Math.min(w-width-2,u-width/2))
   ctx.fillStyle='#061e26ee';ctx.fillRect(left,v-12+offset,width,25)
   ctx.fillStyle=colour;ctx.fillText(text,left+9,v+5+offset)
  }
  if(mode!==1){
   const [u,v]=screen(...local(bank))
   ctx.lineWidth=2.5;ctx.strokeStyle='#fff'
   ctx.setLineDash([6,5]);ctx.beginPath();ctx.arc(u,v,s*170,0,Math.PI*2);ctx.stroke();ctx.setLineDash([])
   tag(bank,'Reported sandbank','#fff',-s*170-17)
  }
  if(mode!==2){
   tag(layouts.claytons.centre,'82 Claytons Road','#ffcb66',-19)
   tag(layouts.reserve.centre,'Reserve South','#68ffe5',15)
  }
  const scale=mode===0?500:200
  ctx.fillStyle='white';ctx.fillRect(16,h-20,scale*s,3)
  ctx.font='bold 13px system-ui';ctx.shadowColor='#000';ctx.shadowBlur=4;ctx.fillText(scale+' m · N ↑',16,h-25)
 }
 function select(i,recentre=true){
  if(recentre&&canvas.getBoundingClientRect().top<75)canvas.scrollIntoView({block:'center'})
  mode=i;tools.key(i===2?[]:[{kind:'area',colour:'#ffcb66',text:'82 Claytons Road'},{kind:'area',colour:'#68ffe5',text:'Reserve South'}]);controls.forEach((el,j)=>el.setAttribute('aria-pressed',i===j));queue()
 }
 controls.forEach((el,i)=>el.onclick=()=>select(i))
 new ResizeObserver(queue).observe(canvas)
 select(0,false)
}
if(typeof document!=='undefined'&&document.getElementById('amityMap')){
 const canvas=document.getElementById('amityMap')
 const observer=new IntersectionObserver(([entry])=>{
   if(entry.isIntersecting){observer.disconnect();mountMap(canvas)}
 },{rootMargin:'320px'})
 observer.observe(canvas)
}
