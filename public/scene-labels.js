// Labels for the 3D viewers. A label sits beside the thing it names, with a thin
// line to it, so the words never cover the part people came to see.
// Used by scene-player.js and amity-yard-view.js. Never place labels by hand.
const {max,min,abs,cos,sin,tan,hypot,PI}=Math
const clamp=(x,a,b)=>max(a,min(b,x))
// Straight up reads best. Below the thing is the last resort.
const ways=[[-90,0],[-40,.3],[-140,.3],[0,.55],[180,.55],[40,1],[140,1],[90,1.1]].map(([a,cost])=>({x:cos(a*PI/180),y:sin(a*PI/180),cost}))
const steps=[12,30,58]
const meet=(a,b,gap=3)=>a[0]<b[2]+gap&&a[2]>b[0]-gap&&a[1]<b[3]+gap&&a[3]>b[1]-gap
const reach=(box,x,y)=>hypot(x-clamp(x,box[0],box[2]),y-clamp(y,box[1],box[3]))
// Does the line from a to b pass through a box?
function crosses([x0,y0],[x1,y1],box){
 for(let i=1;i<8;i++){const t=i/8,x=x0+(x1-x0)*t,y=y0+(y1-y0)*t;if(x>box[0]&&x<box[2]&&y>box[1]&&y<box[3])return true}
 return false
}
// On a small picture a long name takes two lines.
export function twoLines(text,wide){
 if(wide||text.length<16)return [text]
 const middle=text.length/2,cut=[...text.matchAll(/ /g)].map(m=>m.index).sort((a,b)=>abs(a-middle)-abs(b-middle))[0]
 return cut?[text.slice(0,cut),text.slice(cut+1)]:[text]
}
// Pure layout, so it can be tested. Each item is {x,y,keep,w,h,last}: where the
// thing is on screen, how many pixels around it to leave clear, the label's
// size and its last seat. `from` is 'side' for tall things such as a shaft.
// `seat` is a spot the scene suggests, used when it covers nothing. Things with
// `from: 'side'` skip it, because above them usually means on top of them. `avoid`
// lists other things to leave in view, as {x,y,keep}. `most` is how many words fit;
// numbers (`tiny`) do not count. Returns a seat for each label, or null where none
// is free.
export function seatLabels(items,{w,h,top=0,low=0,blocked=[],avoid=[],most=99}){
 const used=[...blocked],limit=w<520?2:3.6
 let left=most
 return items.map((p,n)=>{
  let best=null
  if(!p.tiny&&left<1)return null
  const attempt=(cx,cy,seat,base)=>{
   const box=[cx-p.w/2,cy-p.h/2,cx+p.w/2,cy+p.h/2]
   // Slide along an edge of the picture, but never back over the thing itself.
   const slide=clamp(box[0],5,max(5,w-p.w-5))-box[0];box[0]+=slide;box[2]+=slide
   if(box[1]<top||box[3]>h-low||reach(box,p.x,p.y)<p.keep+6||used.some(u=>meet(box,u)))return
   const from=[clamp(p.x,box[0]+8,box[2]-8),clamp(p.y,box[1],box[3])]
   let cost=base+abs(slide)*.01-(p.last===seat?.55:0)
   items.forEach((q,m)=>{if(m!==n&&reach(box,q.x,q.y)<q.keep*.8)cost+=1.5})
   for(const q of avoid)if(reach(box,q.x,q.y)<q.keep)cost+=1
   for(const u of used)if(crosses(from,[p.x,p.y],u))cost+=1.3
   if(cost<=limit&&(!best||cost<best.cost))best={cost,box,from,seat}
  }
  if(p.seat&&p.from!=='side')attempt(p.seat[0],p.seat[1]-p.h/2-5,99,-.6+max(0,hypot(p.seat[0]-p.x,p.seat[1]-p.y)-150)*.012)
  steps.forEach((step,k)=>ways.forEach((way,i)=>{
   const far=p.keep+step,side=(d,size)=>abs(d)<.01?0:d*far+Math.sign(d)*size/2*min(1,abs(d)*1.45)
   attempt(p.x+side(way.x,p.w),p.y+side(way.y,p.h),k*10+i,(p.from==='side'?abs(way.y)*.8:way.cost)+k*.75)
  }))
  if(best){used.push(best.box);if(!p.tiny)left--}
  return best
 })
}
export function sceneLabels(T,holder,camera){
 const make=name=>document.createElementNS('http://www.w3.org/2000/svg',name),svg=make('svg'),edge=make('path'),line=make('path')
 svg.classList.add('y3Lines');svg.setAttribute('aria-hidden','true');edge.classList.add('y3Edge');svg.append(edge,line);holder.prepend(svg)
 const v=new T.Vector3(),last=new WeakMap()
 return {
  // `pins` are {b,spot,seat,size,close,from}: the button, the exact point it
  // names, where the scene would like the label and how many metres around the
  // thing to leave clear. Without a size, use a tenth of `close`, which is how
  // near "go closer" takes you. `avoid` is a list of [point,size] with no label.
  place(pins,{avoid=[],...area}){
   const {w,h}=area,focal=h/2/tan(camera.fov*PI/360),seen=[]
   const project=(at,size,most)=>{
    v.set(...at).applyMatrix4(camera.matrixWorldInverse);const away=-v.z;v.applyMatrix4(camera.projectionMatrix)
    return away>0&&{out:abs(v.x)>1.02||abs(v.y)>.98,x:(v.x+1)*w/2,y:(1-v.y)*h/2,keep:clamp(size*focal/away,8,most)}
   }
   for(const p of pins){
    const at=project(p.spot,p.size??(p.close||14)*.1,p.size?110:54),like=p.seat&&project(p.seat,1,9)
    if(!at||at.out){p.b.hidden=true;continue}
    p.b.hidden=false;seen.push({b:p.b,...at,tiny:p.b.textContent.length<3,from:p.from,seat:like&&[like.x,like.y],w:p.b.offsetWidth,h:p.b.offsetHeight,last:last.get(p.b)})
   }
   area.avoid=avoid.map(([at,size])=>project(at,size,120)).filter(q=>q&&!q.out)
   let d='';const n=x=>x.toFixed(1)
   seatLabels(seen,area).forEach((seat,i)=>{
    const p=seen[i];p.b.hidden=!seat;if(!seat){last.delete(p.b);return}
    last.set(p.b,seat.seat);p.b.style.transform='translate('+n(seat.box[0])+'px,'+n(seat.box[1])+'px)'
    d+='M'+n(seat.from[0])+' '+n(seat.from[1])+'L'+n(p.x)+' '+n(p.y)+'m-2.4 0a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0 -4.8 0'
   })
   edge.setAttribute('d',d);line.setAttribute('d',d)
  },
  clear(){holder.replaceChildren(svg);edge.setAttribute('d','');line.setAttribute('d','')}
 }
}
