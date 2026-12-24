import {initial,roadIndex,model} from './smbi-passenger.js'
import {lonLat} from './tunnel-plan.js'
import {serviceMap} from './tour-services-model.js'

import {bayAerial,lineColours,imageSize,metrePerUnit,aspect as ratio,imagePoint as paper} from './smbi-map.js'

const path=points=>'M'+points.map(([x,y])=>x.toFixed(1)+' '+y.toFixed(1)).join('L')
const services={
  Macleay:['High Central Road','If a sewer ran under this road, how would each home connect?'],
  Lamb:['Lucas Drive','Could a crew repair a water pipe here without digging up the road?'],
  Karragarra:['The Esplanade','Could a camera travel inside a tunnel to find a leaking joint?'],
  Russell:['High Street','Could power and fibre share a tunnel and still be easy to repair separately?']
}
const passengers={
  Coochiemudlo:['Optional shuttle','The shuttle would run via Macleay North and Central to the loop at Macleay South.'],
  Macleay:['Macleay South','Change here for a proposed shuttle to Macleay Central, Macleay North and Coochiemudlo.'],
  Lamb:['Island loop','The proposed stops on either side of Lamb are Russell and Macleay South.'],
  Karragarra:['Island loop','You could ride from here to Russell or Macleay South without changing.'],
  Russell:['Local line','A local line from Glendale Road could take you to the island loop at High Street.']
}

export function bayData(records,mode,T){
  const subway=mode==='passengers'
  if(!subway&&mode!=='services')throw RangeError('Unknown Bay Islands tour')
  const items=Object.entries(subway?passengers:services).map(([name,[topic,copy]])=>{
    const local=records.filter(([,place])=>place===name+' Island')
    const paths=local.flatMap(([street,,,lines])=>street==='Jetty'?[]:lines)
    const street=local.flatMap(([key,,,lines])=>key===topic?lines:[])
    const roads=paths.map(line=>path(line.map(paper))).join('')
    if(!roads||(!subway&&!street.length))throw Error('Missing street data for '+name)
    const focus=street.map(line=>path(line.map(paper))).join('')
    const points=street.flat().map(paper).sort((a,b)=>a[1]-b[1])
    return {name,topic,copy,roads,focus,anchor:points[Math.floor(points.length/2)]}
  })
  const lines=[]
  if(subway){
    const roads=roadIndex(records),plan=initial(roads)
    // No WebGL context needed. With Three available, sample the very same
    // curves as the editor. Otherwise join its stops with straight lines.
    const routes=T?model(T,plan,roads).active:[
      {id:'main',points:plan.main},{id:'spur',points:[plan.main.find(p=>p.hub),...plan.spur]},
      {id:'russell',points:[plan.main.find(p=>p.russellHub),...plan.russell]}
    ]
    for(const {id,points,route} of routes){
      const stops=points.map(p=>paper([p.lon,p.lat]))
      const track=route?route.path.map(p=>paper(lonLat([p.x,p.z]))):stops
      lines.push({id,stops,d:path(track)+(id==='main'?'Z':'')})
      for(const [i,p] of points.entries()){
        const {island}=roads.snap([p.lon,p.lat])
        const item=items.find(o=>o.name===island)
        if(item&&(!item.anchor||p.name==='Macleay Central'||p.name==='Magnolia Street'))item.anchor=stops[i]
      }
    }
    if(items.some(i=>!i.anchor))throw Error('Incomplete passenger route')
  }
  return {items,lines}
}

const svgNS='http://www.w3.org/2000/svg'
function graphic(parent,tag,attrs={}){
  const node=document.createElementNS(svgNS,tag)
  for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value)
  parent.append(node)
  return node
}
function element(parent,tag,cls,text){
  const node=document.createElement(tag)
  node.className=cls
  if(text)node.textContent=text
  parent.append(node)
  return node
}

// Fit the records from the builder, leaving a margin beyond the last road.
function bounds(rows){
  let west=Infinity,north=Infinity,east=-Infinity,south=-Infinity
  for(const {points,paths} of rows)for(const p of [...points,...paths.flat()]){
    const [x,y]=paper(p)
    west=Math.min(west,x);north=Math.min(north,y);east=Math.max(east,x);south=Math.max(south,y)
  }
  return [west-18,north-18,east+18,south+18]
}
const number=n=>n.toLocaleString('en-AU')

function addressLayer(group,points){
  // Two paths keep even the 11,000+ Russell dots light enough for phones.
  const nearby=[],farther=[]
  for(const point of points){
    const [x,y]=paper(point)
    const layer=point[2]?nearby:farther
    layer.push('M'+x.toFixed(2)+' '+y.toFixed(2)+'h.02')
  }
  graphic(group,'path',{d:nearby.join(''),class:'bay-dots'})
  graphic(group,'path',{d:farther.join(''),class:'bay-dots bay-far'})
}

function coveragePanel(scene,frame,bar,summary,items){
  const all=element(frame,'button','bay-return','All islands')
  const extent=bounds(summary.islands)
  const toggle=element(bar,'button','bay-toggle','Address dots')
  toggle.type='button'
  toggle.setAttribute('aria-pressed','false')
  // The map opens with the address layer off. Build its paths only on demand.
  toggle.addEventListener('click',()=>{
    for(const item of items)addressLayer(item.group,item.coverage.points)
  },{once:true})
  toggle.addEventListener('click',()=>{
    const on=scene.classList.toggle('bay-show-dots')
    toggle.setAttribute('aria-pressed',String(on))
  })
  all.type='button'
  const scaleBar=element(frame,'span','bay-scale')
  const data=element(frame,'a','bay-data-credit','Roads & addresses · CC BY 4.0')
  data.href='smbi-builder.html'
  data.target='_blank'
  data.rel='noopener'
  data.title='Modified roads and property addresses © State of Queensland · Open the detailed map and sources'
  const labels=element(bar,'div','bay-distances')
  const near=element(labels,'span','bay-within')
  const far=element(labels,'span','bay-outside')
  const meter=element(bar,'div','bay-proportion')
  meter.setAttribute('aria-hidden','true')
  const small=element(meter,'span','')
  const note=element(bar,'p','bay-distance-note')
  for(const item of items){
    item.coverage=summary.islands.find(i=>i.name===item.name)
    item.extent=bounds([item.coverage])
    element(item.button,'small','',number(item.coverage.addresses)+' addresses')
  }
  function update(chosen,title,desc){
    const row=chosen?chosen.coverage:summary
    scene.classList.toggle('bay-zoom',!!chosen)
    all.hidden=!chosen
    title.textContent=(chosen?chosen.name:'Four islands')+' · '+number(row.addresses)+' address records'
    desc.textContent=row.km.toFixed(1)+' km of mapped streets'
    near.textContent=number(row.near)+' within '+summary.limit+' m'
    far.textContent=number(row.far)+' farther away'
    small.style.width=100*row.near/row.addresses+'%'
    note.textContent='Straight lines from nearby addresses to the nearest street centreline total '+
      row.branchKm.toFixed(1)+' km. Property access still needs checking.'
  }
  function fit(chosen,w,h){
    const [west,north,east,south]=chosen?.extent??extent
    const widest=Math.max(...items.map(item=>item.button.offsetWidth))
    const left=widest+20,right=chosen?18:left
    const top=chosen?52:35,bottom=36
    const scale=Math.min(Math.max(65,w-left-right)/((east-west)*ratio),Math.max(65,h-top-bottom)/(south-north))
    const tx=(w+left-right-(west+east)*scale*ratio)/2
    const ty=(h+top-bottom-(north+south)*scale)/2
    const pixelsPerMetre=scale/metrePerUnit
    const metres=[10,20,50,100,200,500,1000,2000,5000].filter(m=>m*pixelsPerMetre<=Math.min(96,.26*w)).pop()||10
    scaleBar.textContent=metres>=1000?metres/1000+' km':metres+' m'
    scaleBar.style.width=metres*pixelsPerMetre+'px'
    for(const [index,item] of items.entries()){
      const leftSide=index%2===0
      const [x,y]=item.anchor
      const a=tx+x*scale*ratio,b=ty+y*scale
      const u=chosen||leftSide?left/2:w-right/2
      const span=h-88
      const v=49+span*(chosen?(index+.5)/4:[.16,.33,.60,.78][index])
      item.button.style.left=u+'px'
      item.button.style.top=v+'px'
      item.line.setAttribute('d','M'+u+' '+v+'L'+a+' '+b)
      item.dot.setAttribute('cx',a)
      item.dot.setAttribute('cy',b)
    }
    return {tx,ty,scale}
  }
  return {all,update,fit}
}

export async function bay(host,mode,signal){
  if(signal?.aborted)return
  const subway=mode==='passengers'
  async function read(file){
    const response=await fetch(file,{signal})
    if(!response.ok)throw Error('Bay map unavailable')
    return response.json()
  }
  // Without address data we can still show the four street examples,
  // but cannot infer how many nearby properties there might be.
  const [roads,extra]=await Promise.all([
    read('smbi-roads.json'),subway?read('coochi-roads.json'):read('smbi-points.json').catch(()=>null)
  ])
  if(signal?.aborted)return
  const {items,lines}=bayData(subway?roads.concat(extra):roads,mode,window.THREE)
  const summary=!subway&&extra?.length?serviceMap(roads,extra):null
  const scene=element(host,'div',summary?'bay-chart bay-coverage':'bay-chart')
  scene.setAttribute('role','group')
  scene.setAttribute('aria-label',subway?'Proposed passenger routes. Choose an island.':
    summary?'Street distances. Choose an island to zoom in. Each dot is an address record.':'Example streets. Choose an island.')
  const frame=element(scene,'div','bay-atlas')
  const svg=graphic(frame,'svg',{'aria-hidden':true,width:'100%',height:'100%'})
  const chart=graphic(svg,'g')
  graphic(chart,'image',{href:bayAerial.file,width:imageSize,height:imageSize,preserveAspectRatio:'none',class:'bay-aerial'})
  const islands=graphic(chart,'g')
  const overlay=graphic(chart,'g',{'pointer-events':'none'})
  for(const {id,d,stops} of lines){
    graphic(overlay,'path',{d,class:'bay-line-base'})
    graphic(overlay,'path',{d,class:'bay-line bay-'+id,style:'stroke:'+lineColours[id]})
    for(const [cx,cy] of stops)graphic(overlay,'circle',{cx,cy,r:7,class:'bay-station'})
  }
  const bar=element(scene,'div','bay-notes')
  const title=element(bar,'strong','bay-name')
  const desc=element(bar,'p','bay-question')
  const credits=element(frame,'a','bay-credits','QSat · © Planet Labs')
  credits.href='qsat-credits.txt'
  credits.target='_blank'
  credits.rel='noopener'
  element(frame,'span','bay-north','N')
  const legend=element(frame,'div','bay-key')
  if(subway){
    for(const [id,name] of [['main','Loop'],['russell','Russell'],['spur','Shuttle']]){
      element(legend,'span','bay-'+id,name).style.borderColor=lineColours[id]
    }
  }else if(!summary)element(legend,'span','','Example street').style.borderColor='#fff5b7'
  // What the colours mean, for the key in full screen.
  function rows(){
    const dots=scene.classList.contains('bay-show-dots')
    return subway?[['main','Loop'],['russell','Russell local'],['spur','Shuttle']].map(([id,text])=>({kind:id==='spur'?'dash':'line',colour:lineColours[id],text})):
      summary?[{colour:'#73f5d8',text:'Street'},...(dots?[{kind:'dot',colour:'#91f6d1',text:'Address within '+summary.limit+' m'},{kind:'dot',colour:'#ffb258',text:'Address farther away'}]:[])]:[{colour:'#fff5b7',text:'Example street'}]
  }
  let panel,active
  const select=chosen=>{
    active=chosen
    for(const item of items){
      item.button.setAttribute('aria-pressed',String(item===chosen))
      item.group.classList.toggle('bay-chosen',item===chosen)
      item.callout.classList.toggle('bay-chosen',item===chosen)
    }
    if(panel){
      panel.update(chosen,title,desc)
      layout()
      return
    }
    title.textContent=chosen.name+' · '+chosen.topic
    desc.textContent=(subway?'':'Address data unavailable. ')+chosen.copy
  }
  for(const [index,item] of items.entries()){
    const group=item.group=graphic(islands,'g',{class:'bay-island'})
    graphic(group,'path',{d:item.roads,class:'bay-hit'})
    graphic(group,'path',{d:item.roads,class:'bay-roads'})
    if(item.focus&&!summary){
      graphic(group,'path',{d:item.focus,class:'bay-line-base'})
      graphic(group,'path',{d:item.focus,class:'bay-line'})
    }
    const callout=item.callout=graphic(svg,'g',{class:'bay-leader','pointer-events':'none'})
    item.line=graphic(callout,'path')
    item.dot=graphic(callout,'circle',{r:4.5})
    item.button=element(frame,'button','bay-choice',item.name)
    item.button.type='button'
    item.button.addEventListener('click',()=>select(item),{signal})
    item.button.addEventListener('keydown',event=>{
      const shift={ArrowUp:-1,ArrowLeft:-1,ArrowDown:1,ArrowRight:1}[event.key]
      if(!shift)return
      event.preventDefault()
      const next=items[(index+shift+items.length)%items.length]
      next.button.focus()
      select(next)
    },{signal})
    group.addEventListener('click',()=>select(item),{signal})
  }
  if(summary){
    panel=coveragePanel(scene,frame,bar,summary,items)
    const overview=()=>{
      const prior=active
      select(null)
      prior?.button.focus({preventScroll:true})
    }
    panel.all.addEventListener('click',overview,{signal})
    scene.addEventListener('keydown',event=>{
      if(event.key==='Escape'&&active){event.preventDefault();overview()}
    },{signal})
    select(null)
  }else select(items.find(i=>i.name===(subway?'Russell':'Lamb')))
  bar.setAttribute('role','status')
  bar.setAttribute('aria-atomic','true')

  function layout(){
    const w=frame.clientWidth,h=frame.clientHeight
    if(!w||!h)return
    if(panel){
      const {tx,ty,scale}=panel.fit(active,w,h)
      chart.setAttribute('transform','translate('+tx+' '+ty+') scale('+scale*ratio+' '+scale+')')
      return
    }
    const top=w<540?46:26,bottom=h-18,span=Math.max(80,bottom-top)
    const scale=Math.min(span/(subway?1250:1110),w/(subway?1150:990))
    const cx=subway?1095:1150,cy=subway?1090:1160
    const tx=w/2-cx*scale*ratio,ty=top+span/2-cy*scale
    chart.setAttribute('transform','translate('+tx+' '+ty+') scale('+scale*ratio+' '+scale+')')
    const rows=subway?{Coochiemudlo:.08,Macleay:.23,Lamb:.46,Karragarra:.62,Russell:.83}:
      {Macleay:.18,Lamb:.31,Karragarra:.55,Russell:.73}
    for(const item of items){
      const [x,y]=item.anchor,a=tx+x*scale*ratio,b=ty+y*scale
      const left=['Macleay','Karragarra'].includes(item.name)
      const pad=item.button.offsetWidth/2+9
      const u=left?Math.max(pad,Math.min(.23*w,a-pad-20)):Math.min(w-pad,Math.max(.77*w,a+pad+20))
      const side=items.filter(i=>['Macleay','Karragarra'].includes(i.name)===left)
      const rank=side.indexOf(item),height=item.button.offsetHeight
      const min=(w<540||left?45:5)+height/2,max=h-19-height/2
      const gap=Math.min(height+5,(max-min)/(side.length-1))
      const v=Math.max(min+rank*gap,Math.min(max-(side.length-1-rank)*gap,top+span*rows[item.name]))
      item.button.style.left=u+'px'
      item.button.style.top=v+'px'
      item.line.setAttribute('d','M'+u+' '+v+'L'+a+' '+b)
      item.dot.setAttribute('cx',a)
      item.dot.setAttribute('cy',b)
    }
  }
  const observer=new ResizeObserver(layout)
  observer.observe(frame)
  layout()
  signal?.addEventListener('abort',()=>{observer.disconnect();scene.remove()},{once:true})
  return {scene,svg,rows}
}
