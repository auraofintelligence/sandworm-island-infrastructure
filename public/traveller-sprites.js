export const portraitSheet=new Image()
portraitSheet.src='images/landing-people.webp'
const cuts=[0,317,629,943,1254]

// Repeatable rows, drawn from the back. All vessels use the same reference
// crowd so moving the slider changes the area occupied, not the person size.
export function layoutCrowd(canvas,count,reference=398){
 const w=canvas.width,h=canvas.height
 if(!w||!h||!count)return []
 const cols=Math.max(1,Math.round(Math.sqrt(count*w/h*.94)))
 const rows=Math.ceil(count/cols)
 const full=Math.max(1,Math.round(Math.sqrt(reference*w/h*.94)))
 const pitch=Math.min(w/(full+1),h/(Math.ceil(reference/full)*.89+2.15))
 const people=[]
 let seed=41237
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let r=0;r<rows;r++){
  const amount=Math.min(cols,count-people.length)
  const half=amount/2
  for(let j=0;j<amount;j++){
   const x=j-half+.5+(r%2-.5)*.42+(rand()-.5)*.27
   const y=r*.89+(rand()-.5)*.2-.27*(x/half)**2
   people.push({x:w/2+x*pitch,y:(h+pitch*(2.07-(rows-1)*.89))/2+y*pitch,
    size:pitch*(1.55+rand()*.36),sprite:Math.floor(rand()*16)})
  }
 }
 return people
}
export function drawTraveller(ctx,p){
 const row=Math.floor(p.sprite/4),col=p.sprite%4
 ctx.fillStyle='#281c1940'
 ctx.beginPath()
 ctx.ellipse(p.x,p.y-p.size*.05,p.size*.25,p.size*.058,0,0,2*Math.PI)
 ctx.fill()
 ctx.drawImage(portraitSheet,Math.round(col*313.5),cuts[row],312,cuts[row+1]-cuts[row],p.x-p.size/2,p.y-p.size,p.size,p.size)
}

let refresh
const observer=new ResizeObserver(()=>refresh?.())
portraitSheet.addEventListener('load',()=>refresh?.())
export function drawQueues(parent,sizes){
 const canvases=parent.querySelectorAll('canvas')
 const group=Math.max(1,Math.ceil(Math.max(...sizes)/1200))
 const counts=sizes.map(n=>Math.ceil(n/group))
 const reference=Math.max(225,...counts)
 observer.disconnect()
 refresh=()=>{
  if(!portraitSheet.naturalWidth)return
  for(const [i,canvas] of canvases.entries()){
   canvas.width=canvas.clientWidth*2
   canvas.height=canvas.clientHeight*2
   const ctx=canvas.getContext('2d')
   for(const p of layoutCrowd(canvas,counts[i],reference))drawTraveller(ctx,p)
  }
 }
 for(const canvas of canvases)observer.observe(canvas)
 refresh()
}
