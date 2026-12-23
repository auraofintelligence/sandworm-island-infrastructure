// Fixed references in Studio. The actual launch follows the selected trace.
export const layouts={
 claytons:{centre:[153.4447505310742,-27.402950639740936]}, // Lot 23 centroid
 reserve:{centre:[153.439653,-27.404654]}
}
export const clubSize={width:180,height:120}

const ink='#082834',white='#fff6d9',gold='#ffc964'
// Canvas coordinates are CSS pixels. Draw facilities in local metres and
// reference numbers in pixels so they stay legible on small screens.
function plan(ctx,cx,cy,scale,width){
 ctx.save()
 ctx.translate(cx,cy)
 ctx.scale(scale,scale)
 ctx.lineJoin='round'
 ctx.setLineDash([])
 function box(x,y,a,b,fill,edge,weight=.4,r=0){
  ctx.beginPath()
  if(r)ctx.roundRect(x-a/2,y-b/2,a,b,r)
  else ctx.rect(x-a/2,y-b/2,a,b)
  if(fill){ctx.fillStyle=fill;ctx.fill()}
  if(edge){ctx.strokeStyle=edge;ctx.lineWidth=weight;ctx.stroke()}
 }
 function circle(x,y,r,fill,edge,weight=.35){
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2)
  ctx.fillStyle=fill;ctx.fill()
  if(edge){ctx.strokeStyle=edge;ctx.lineWidth=weight;ctx.stroke()}
 }
 function roof(x,y,a,b){
  box(x,y,a,b,'#dbf5eb',ink,.6)
  box(x,y+b/4,a-.6,b/2-.6,'#86aab3')
  for(let u=x-a/2+3;u<x+a/2;u+=3)box(u,y,.24,b-.5,'#3f657574')
 }
 function finish(pins){
  ctx.restore()
  const radius=Math.max(8,Math.min(12,width*scale/28))
  ctx.save()
  ctx.font='bold '+(radius+2)+'px system-ui'
  ctx.textAlign='center';ctx.textBaseline='middle'
  pins.forEach(([x,y],i)=>{
   const u=cx+x*scale,v=cy+y*scale
   circle(u,v,radius+1,ink,white,1.5)
   ctx.fillStyle=white;ctx.fillText(String(i+1),u,v)
  })
  ctx.restore()
 }
 return {box,circle,roof,finish}
}

export const sportsLegend=[
 'Clubhouse and step-free terrace',
 'Four beach volleyball courts',
 'Shared sand field for team games',
 'Lawn for outdoor cinema and picnics',
 'Walking loop and shade planting'
]

// Alternative use following removal of the yard and site restoration.
// Keep the western forecourt free for the proposed Sandy Sports stop.
export function drawSports(ctx,cx,cy,scale){
 const {width,height}=clubSize
 const {box,circle,roof,finish}=plan(ctx,cx,cy,scale,width)
 const path='#f4e6c2',sand='#f8cf89',grass='#6f9d6b'
 box(0,0,width,height,ink)
 box(0,0,width-1.3,height-1.3,'#285e4c','#82ffe2',.8)
 box(0,0,156,99,grass,null,0,15)
 function tree(x,y,r){
  circle(x+.7,y+.8,r,'#103d3577')
  circle(x,y,r,'#4d9566','#215745',.45)
  circle(x-.3*r,y-.27*r,r*.67,'#8ab96f')
  circle(x+.35*r,y-.17*r,r*.3,'#a8c980')
 }
 for(const side of [-1,1]){
  for(let i=0;i<19;i++)tree(-81+i*9,side*(53-(i%3)),4+i%2)
  for(let i=0;i<10;i++){
   const y=-42+i*9
   if(side>0||y< -28||y>5)tree(side*82,y,4+(i%3)*.5)
  }
 }
 box(0,0,146,91,null,path,3.4,14)
 box(0,-11.4,146,4.6,path)
 box(-77,-11.4,23,23,path,null,0,5)
 box(-12,17,3.6,57,path)
 box(-18.5,-29,3,33,path)
 // Arrival terrace and a covered viewing area east of the courts.
 box(-42,-17,40,8,'#c59962',ink,.4)
 roof(-42,-30,40,20)
 for(const x of [-54,-30])for(const u of [-4,4])circle(x+u,-17,1.9,'#218e90',white,.45)
 box(-42,-17,6,8,path)
 for(const y of [-22,-34])roof(59,y,10,10)
 box(51,-27,3,27,path)
 // 8 × 16 m playing lines on each 14 × 22 m sand bed.
 for(const x of [-8,8,24,40]){
  box(x,-30,14,22,sand,'#966a39',.55,1)
  box(x,-30,8,16,'#dca363','#fffcee',.6)
  box(x,-30,11,.55,ink)
  for(const dx of [-5.5,5.5])circle(x+dx,-30,.56,ink)
 }
 box(30,19,70,40,sand,'#966a39',.7,2)
 box(30,19,62,32,'#e4ae69',white,.8)
 box(30,19,.7,32,white)
 for(const x of [3,57])box(x,19,8,14,null,white,.65)
 ctx.beginPath();ctx.arc(30,19,5,0,2*Math.PI);ctx.stroke()
 // An open lawn, removable screen and shaded seats.
 box(-42,18,48,42,'#8aba79',null,0,8)
 box(-42,1,23,2,ink)
 box(-42,.5,22,.8,white)
 for(const side of [-1,1])for(const y of [9,19,29]){
  tree(-42+side*21,y,3.7)
  box(-42+side*16,y,1.5,5,'#ce9757',ink,.38)
 }
 finish([[-42,-30],[16,-30],[30,19],[-42,18],[73,4]])
}
