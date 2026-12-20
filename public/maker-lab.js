// One millimetre model drives both the drawing and the downloadable print.
export function tray(diameter){
 if(!Number.isInteger(diameter)||diameter<30||diameter>75)throw RangeError('Choose a jar from 30 to 75 mm.')
 const pocket=diameter+4,wall=3,height=24
 const length=2*pocket+3*wall,width=pocket+2*wall
 const axes=[[0,wall,wall+pocket,2*wall+pocket,length-wall,length],[0,wall,width-wall,width],[0,wall,height]]
 const filled=([x,y,z])=>x>=0&&x<5&&y>=0&&y<3&&z>=0&&z<2&&(!z||y!==1||x%2===0)
 // Adjacent cells share edge vertices. Emit only exposed faces.
 const faces=[]
 for(let i=0;i<5;i++)for(let j=0;j<3;j++)for(let k=0;k<2;k++){
   const cell=[i,j,k]
   if(!filled(cell))continue
   for(let a=0;a<3;a++)for(const sign of [-1,1]){
     const neighbour=cell.slice()
     neighbour[a]+=sign
     if(filled(neighbour))continue
     const normal=[0,0,0]
     normal[a]=sign
     const points=[[0,0],[1,0],[1,1],[0,1]].map(([u,v])=>{
       const index=cell.slice()
       if(sign>0)index[a]++
       index[(a+1)%3]+=u
       index[(a+2)%3]+=v
       return index.map((n,t)=>axes[t][n])
     })
     if(sign<0)points.reverse()
     faces.push({normal,points,depth:i+j+k})
   }
 }
 return {diameter,pocket,wall,length,width,height,faces}
}

export function printFile(model){
 const count=model.faces.length*2
 const data=new DataView(new ArrayBuffer(84+50*count))
 data.setUint32(80,count,true)
 let offset=84
 for(const {points:[a,b,c,d],normal} of model.faces){
   for(const triangle of [[a,b,c],[a,c,d]]){
     for(const point of [normal,...triangle])for(const n of point){
       data.setFloat32(offset,n,true)
       offset+=4
     }
     offset+=2
   }
 }
 return data.buffer
}

function draw(canvas,model){
 const {length,width,height,faces}=model
 const ctx=canvas.getContext('2d')
 const scale=Math.min(670/(.85*length+.5*width),320/(.3*length+.51*width+.83*height))
 ctx.clearRect(0,0,canvas.width,canvas.height)
 for(const {normal,points} of faces.slice().sort((a,b)=>a.depth-b.depth)){
   const side=normal.indexOf(1)
   if(side<0)continue
   ctx.beginPath()
   for(const [x,y,z] of points){
     const dx=x-length/2,dy=y-width/2,dz=z-height/2
     ctx.lineTo(380+scale*(.85*dx-.5*dy),190+scale*(.3*dx+.51*dy-.83*dz))
   }
   ctx.closePath()
   ctx.fillStyle=side===2&&points[0][2]===model.wall?'#1b5660':['#257575','#3b9e94','#a6f8dc'][side]
   ctx.strokeStyle=ctx.fillStyle
   ctx.lineWidth=1.1
   ctx.stroke()
   ctx.fill()
 }
}

const money=n=>n.toLocaleString('en-AU',{style:'currency',currency:'AUD'})
export function compare(rows){
 const pending=rows.filter(r=>![r.cost,r.days].every(v=>Number.isFinite(v)&&v>=0))
 if(pending.length)return 'Waiting for cost and time figures for '+pending.map(r=>r.name.toLowerCase()).join(', ')+'.'
 function best(key){
   const min=Math.min(...rows.map(r=>r[key]))
   return rows.filter(r=>r[key]===min).map(r=>r.name).join(' and ')+' · '+(key==='cost'?money(min):min+(min===1?' day':' days'))
 }
 return 'Shortest wait · '+best('days')+'. Lowest cost · '+best('cost')+'. Check the fit before choosing.'
}

export function componentBrief(m,revision,rows,result,source){
 const file='sandworm-tray-r'+revision+'-'+m.diameter+'mm'
 const text=[
  'Sandworm · Surface sorting bench · Revision '+revision,
  'Trial component only. Use empty jars for the first fit check.',
  'Model file · '+file+'.stl',
  'All dimensions in millimetres. Print software must read the STL in millimetres.',
  'Jar diameter '+m.diameter+'. Two square pockets '+m.pocket+' wide. Walls and floor '+m.wall+' thick.',
  'Overall length × width × height · '+[m.length,m.width,m.height].join(' × '),
  'Fit test · Lift each jar independently and check both labels are readable.',
  'Change and result · '+(result.trim()||'Awaiting fit test'),
  '',
  'Compare one tray delivered, checked and ready to use. Include paid time.',
  ...rows.map(r=>r.name+' · '+(Number.isFinite(r.cost)?money(r.cost):'unpriced')+' · '+(Number.isFinite(r.days)?r.days+' days':'time unknown')),
  compare(rows),
  'Evidence · '+(source.trim()||'No supporting quotes or test logs recorded'),
  'Next revision · Record actual pocket width, material, settings, elapsed time and any failed attempts.',
  'Keep the design and repair record with the workshop. Share by permission.',
  'https://auraofintelligence.github.io/straddie-makerspace-lab/forms.html',
  'https://auraofintelligence.github.io/Right-to-repair/#workshop/custom'
 ].join('\n')
 return {file,text}
}

function mount(root){
 const $=id=>root.querySelector('#'+id)
 const fields=[...root.querySelectorAll('input')]
 const data=()=>['Repair','Make','Buy'].map(name=>{
   const key=name.toLowerCase()
   return {name,cost:$(key+'Cost').valueAsNumber,days:$(key+'Days').valueAsNumber}
 })
 const size=()=>$('trayDiameter').valueAsNumber
 let model=tray(size())
 const notes=fields.filter(el=>el.id!=='trayDiameter')
 const drafts=new Map()
 function refresh(){
   if(model.diameter!==size()){
     if(notes.some(el=>el.id!=='trayRev'&&el.value))drafts.set(model.diameter,notes.map(el=>el.value))
     else drafts.delete(model.diameter)
     const next=drafts.get(size())
     const revision=Math.min(9999,Math.max(0,...[...drafts.values()].map(values=>Number(values[notes.indexOf($('trayRev'))])||0))+1)
     notes.forEach((el,i)=>{el.value=next?next[i]:el.id==='trayRev'?revision:''})
     model=tray(size())
   }
   draw($('trayPreview'),model)
   $('trayDimensions').textContent='Tray · '+[model.length,model.width,model.height].join(' × ')+' mm · 3 mm walls and base'
   $('trayFit').textContent=model.diameter+' mm jar · '+model.pocket+' mm square pocket'
   $('trayTrade').textContent=compare(data())
 }
 function download(stl){
   if(!fields.every(el=>el.reportValidity()))return
   const {file,text}=componentBrief(model,$('trayRev').valueAsNumber,data(),$('trayResult').value,$('traySource').value)
   const a=document.createElement('a')
   a.download=file+(stl?'.stl':'.txt')
   a.href=URL.createObjectURL(new Blob([stl?printFile(model):text],{type:stl?'model/stl':'text/plain;charset=utf-8'}))
   a.click()
   setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 }
 root.addEventListener('input',refresh)
 $('trayPrint').onclick=()=>download(true)
 $('trayBrief').onclick=()=>download(false)
 refresh()
}
if(typeof document!=='undefined')mount(document.getElementById('maker-lab'))
