import {newBuild,buildCard} from './new-build.js'
import {sceneStep} from './reading-routes.js'
import {scenes,sceneTypes} from './journey-catalogue.js'
import {pageGroups,pages,pageKeywords,searchLinks} from './page-directory.js'

const byId=new Map(scenes.map(s=>[s.id,s]))
const groups=[...new Set(scenes.map(s=>s.group))]
const $=id=>document.getElementById(id)
const route=s=>'#scene/'+s.id
const memory='sandworm.journey.1'
const seen=new Set()
let latest,active
try{
 const data=typeof window==='undefined'?null:JSON.parse(localStorage.getItem(memory))
 for(const id of data?.seen||[])if(byId.has(id))seen.add(id)
 latest=byId.get(data?.last)
}catch{}
function remember(s){
 latest=s
 seen.add(s.id)
 try{localStorage.setItem(memory,JSON.stringify({last:s.id,seen:[...seen]}))}catch{}
}
// Content comes only from the local catalogue. Hashes select known entries.
function link(href,title,meta='',klass=''){
 return '<a class="'+klass+'" href="'+href+'"><span>'+title+(meta?'<small>'+meta+'</small>':'')+'</span><i aria-hidden="true">→</i></a>'
}
function intro(){
 const ferry=byId.get('ferry')
 const choices=link('site-map.html','Site map','Six routes through the project')
 const paths=[
   ['stages','workshop','Build the tunnel','Mallon North and South, the TBM and lining'],
   ['reuse','materials','Follow the sand','From the tunnel to reusable products'],
   ['tracker','mutual-ownership','Funding island projects','What local projects need and who could contribute']
 ]
 return buildCard(newBuild,{href:'#scene/'+newBuild.scene,place:'onCentre'})+'<div class="openingGrid"><section class="leadImage">'+
  '<div><div class="kicker">Dunwich &nbsp; / &nbsp; Start here</div><h2>Gumpi ferry<br>terminal upgrade</h2>'+
  '<p>Keep One Mile, rebuild Junner Street and connect the two landings by underground pod.</p>'+
  '<a class="start" href="'+route(ferry)+'">Explore the ferry proposal <i>→</i></a></div></section>'+
  '<section class="forks"><h2>Find your way</h2>'+choices+
  '<div class="visited">'+(latest?link(route(latest),'Resume · '+latest.title,seen.size+' of '+scenes.length+' scenes visited')+'<button type="button" id="clearJourney" title="Clear your visited scenes on this device">Clear progress</button>' :
   link('#scenes','See all '+scenes.length+' scenes','Choose any 3D model, animation or study'))+'</div></section></div>'+
  '<div class="jumpHeading"><h2>Jump ahead</h2><a href="site-map.html">Site map →</a></div>'+
  '<div class="shortPaths">'+paths.map(([id,image,title,desc])=>'<a href="'+route(byId.get(id))+'"><img alt="" src="images/'+image+'.webp"><span><b>'+title+'</b><small>'+desc+'</small></span><i>→</i></a>').join('')+'</div>'
}
const posters=['amity-erosion-control','gumpi-hall','station-inside','smbi-qsat','workshop','tunnels','materials','point-lookout','gumpi-consultation']
const types=['3D','Animation','360°','Map','Study']
function collection(filter){
 const chosen=types.find(kind=>encodeURIComponent(kind)===filter||kind===filter)
 const list=chosen?scenes.filter(s=>sceneTypes(s).includes(chosen)):scenes
 const menu=['All',...types].map((kind,i)=>'<a href="#scenes'+(i?'/'+encodeURIComponent(kind):'')+'"'+((chosen||'All')===kind?' aria-current="true"':'')+'>'+kind+'</a>').join('')
 return '<div class="collectionHeading"><h2>'+list.length+(chosen?' matching':'')+' scenes</h2><nav aria-label="Scene type">'+menu+'</nav></div>'+
  '<div class="shelves">'+groups.map((group,i)=>{
   const items=list.filter(s=>s.group===group)
   if(!items.length)return ''
   const img=posters[i]||'tunnels'
   const attrs=img==='station-inside'?'class="stationPoster" width="1536" height="1024" loading="eager"':'loading="lazy"'
   return '<section><div class="shelfTop"><img alt="" '+attrs+' src="images/'+img+(img==='smbi-qsat'?'.jpg':'.webp')+'"><h2>'+group+'</h2></div>'+
    items.map(s=>'<a class="sceneRow" href="'+route(s)+'"><span>'+s.title+'</span><small>'+(chosen||s.kind)+'</small><i aria-hidden="true">'+(seen.has(s.id)?'✓':'→')+'</i></a>').join('')+'</section>'
  }).join('')+'</div>'
}
function directory(){
 return '<aside class="featured"><div><strong>Site map</strong><p>Six illustrated routes through the project.</p></div><a href="site-map.html" target="_top">Choose a route →</a></aside><div class="collectionHeading"><h2>'+pages.length+' pages</h2><nav aria-label="Page tools">'+
  '<a href="page-register.html">Page register</a><a href="updates.html">Update log</a><a href="#scenes">Browse '+scenes.length+' scenes →</a></nav></div><div class="shelves directories">'+
 pageGroups.map(([title,rows])=>'<section><h2>'+title+'</h2>'+rows.map(([file,label])=>link(file+'.html',label)).join('')+'</section>').join('')+'</div>'
}
// Cloudflare serves extensionless paths. The offline pages use the same files with .html.
const pagePath=u=>u.pathname.replace(/\.html$/,'').replace(/\/index$/,'/')
function viewKey(url){
 const u=new URL(url,location.href)
 // Straddie is the starting map, so a link reads the same with or without it.
 if(u.searchParams.size>1&&u.searchParams.get('start')==='straddie')u.searchParams.delete('start')
 u.searchParams.sort()
 return pagePath(u)+u.search+u.hash
}
export function frameTarget(target,current,scene){
 if(target.origin!==current.origin)return null
 if(pagePath(target)==='/')return {page:target.href}
 const next=scenes.find(s=>viewKey(s.href)===viewKey(target))
 if(next&&next!==scene)return {scene:route(next)}
 if(pagePath(target)!==pagePath(current))return {page:target.href}
 if(target.pathname!==current.pathname&&target.search===current.search&&target.hash)return {anchor:target.hash}
 return null
}
const linkedDocuments=new WeakSet()
function prepareFrame(frame){
 const doc=frame.contentDocument
 if(!doc?.body||doc.URL==='about:blank'||!frame.isConnected)return
 doc.querySelector('.direct-journey')?.remove()
 const refresh=()=>{
   const url=doc.location.href
   if(!url.startsWith(location.origin+'/'))return
   $('openOriginal').href=url
 }
 refresh()
 if(linkedDocuments.has(doc))return
 linkedDocuments.add(doc)
 frame.contentWindow.addEventListener('hashchange',refresh)
 // Keep in-page controls working. A journey destination replaces the active
 // viewer, while a link out to another chapter leaves the viewer altogether.
 doc.addEventListener('click',e=>{
   const a=e.target.closest?.('a[href]')
   if(!a||e.defaultPrevented||e.button||e.metaKey||e.shiftKey||e.altKey||e.ctrlKey||a.hasAttribute('download')||a.target==='_blank')return
   const u=new URL(a.getAttribute('href'),doc.baseURI)
   if(u.origin!==location.origin)return
   if(a.getAttribute('href').startsWith('#')&&!active?.href.startsWith('business.html'))return
   const destination=frameTarget(u,doc.location,active)
   if(!destination)return
   e.preventDefault()
   if(destination.scene)location.hash=destination.scene
   else if(destination.anchor)doc.location.hash=destination.anchor
   else location.assign(destination.page)
 })
}
function player(scene){
 const host=$('player')
 if(scene===active)return
 // The business case, allocation and cash register share the same input fields.
 // Keep the document mounted when switching between those stops.
 const reuse=active?.href.startsWith('business.html')&&scene.href.startsWith('business.html')&&$('stage')?.querySelector('iframe')
 const from=Object.hasOwn(history.state||{},'journeyFrom')?history.state.journeyFrom:active?.id
 active=scene
 if(!from||from===scene.id)history.replaceState({journeyFrom:null},'')
 else history.replaceState({journeyFrom:from},'')
 remember(scene)
 document.title=scene.title+' · Sandworm command centre'
 const back=byId.get(from)
 if(!reuse)host.innerHTML='<div class="playerBar"></div><div id="stage"></div><nav class="nextChoices" aria-label="Where next?"></nav>'
 host.querySelector('.playerBar').innerHTML='<a class="homeJourney" href="index.html" aria-label="Sandworm home" title="Sandworm home"><img width="27" height="27" src="sandworm-mark-full.png" alt=""></a>'+
   '<a href="#journey" aria-label="Explore projects">Explore</a>'+
   (back&&back!==scene?'<button type="button" id="journeyBack" aria-label="Back to '+back.title+'">‹ Back</button>':'')+
   '<div class="where"><small>'+scene.group+'</small><strong>'+scene.title+'</strong></div>'+
   '<a href="site-map.html">Site map</a><a id="openOriginal" href="'+scene.href+'" title="View this page outside the command centre">Full page ↗</a>'
 const step=sceneStep(scene.id)
 const next=byId.get(step?.next)
 const map='site-map.html'+(step?'#'+step.route:'')
 host.querySelector('.nextChoices').innerHTML='<b>'+(step?step.title+' · '+step.position+' / '+step.ids.length:'')+'</b>'+
   (next?link(route(next),'Next · '+next.title):link(map,'Return to the site map'))
 if($('journeyBack'))$('journeyBack').onclick=()=>history.back()
 const full=$('openOriginal')
 // Viewers can change their URL with replaceState, e.g. a garden revision.
 const syncLink=()=>{
   const u=$('stage').querySelector('iframe')?.contentDocument?.location?.href
   if(u?.startsWith(location.origin+'/'))full.href=u
 }
 for(const event of ['pointerdown','click','focus','contextmenu'])full.addEventListener(event,syncLink)
 if(reuse){
   reuse.title=scene.title
   const u=new URL(scene.href,location.href)
   const win=reuse.contentWindow
   if(pagePath(win.location)===pagePath(u)){
     win.history.replaceState(win.history.state,'',win.location.pathname+u.hash)
     if(u.hash)win.document.getElementById(u.hash.slice(1))?.scrollIntoView()
     else win.scrollTo(0,0)
     syncLink()
   }else reuse.contentWindow.location.replace(u.href)
   return
 }
 const frame=document.createElement('iframe')
 frame.title=scene.title
 frame.allowFullscreen=true
 // Links can be visible long before images finish loading. Attach as soon as
 // the document has a body, then refresh the full-page link on every load.
 let waiting
 function connect(){
   if(!frame.isConnected)return
   if(frame.contentDocument?.body&&frame.contentDocument.URL!=='about:blank')prepareFrame(frame)
   else waiting=requestAnimationFrame(connect)
 }
 frame.addEventListener('load',()=>{
   cancelAnimationFrame(waiting)
   prepareFrame(frame)
 })
 frame.src=scene.href
 $('stage').append(frame)
 waiting=requestAnimationFrame(connect)
}
export function display(view){
 const [section,id]=view.split('/')
 const scene=section==='scene'?byId.get(id):null
 const host=$('player')
 document.body.classList.toggle('playing',!!scene)
 host.hidden=!scene
 if(scene){player(scene);return}
 active=null
 host.replaceChildren()
 document.title='Command centre · Sandworm'
 const panel=$('explore')
 panel.hidden=!['pages','journey','scenes','scene'].includes(section)
 panel.innerHTML=panel.hidden?'':section==='pages'?directory():section==='scenes'?collection(id):intro()
 const clear=$('clearJourney')
 if(clear)clear.onclick=()=>{
   try{localStorage.removeItem(memory)}catch{}
   seen.clear()
   latest=null
   panel.innerHTML=intro()
   panel.querySelector('.start').focus({preventScroll:true})
 }
}
const words=value=>value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim()
export function makeSearch(areas,extra){
 const rows=new Map()
 const aliases=new Map(Object.entries(pageKeywords).map(([href,value])=>[viewKey(href),words(value)]))
 function add(item,context=''){
   const [,name,description,href]=item
   const key=viewKey(href)
   const text=words([name,description,href,context].join(' '))
   const prior=rows.get(key)
   if(prior){prior.text+=' '+text;prior.titles.push(words(name))}
   else {
     const alias=aliases.get(key)||''
     rows.set(key,{item,text:text+' '+alias,titles:[words(name)],alias})
   }
 }
 for(const s of scenes){
   const key=viewKey(s.href)
   add(['cut',s.title,s.group+' · '+s.kind,s.href],s.id+' '+sceneTypes(s).join(' ')+' '+s.description+(s.href.includes('mallon-yard')?' TBM workshop':''))
   rows.get(key).item[3]=route(s)
 }
 for(const [key,set] of Object.entries(areas)){
   for(const t of set[6])add(t,key+' '+set[0])
 }
 for(const e of extra)add(e)
 for(const [href,name,group] of searchLinks)add([href.startsWith('workforce')?'book':'map',name,group,href])
 for(const p of pages)add(['book',p.title,p.group,p.href])
 return query=>{
   const q=words(query)
   if(!q)return []
   const match=q.split(' ')
   // Prefer explicit aliases (e.g. join) to incidental substrings (joining).
   const score=r=>Math.min(...r.titles.map(t=>t===q?0:t.startsWith(q)?1:t.includes(q)?2:4),(' '+r.alias+' ').includes(' '+q+' ')?3:4)
   return [...rows.values()].filter(r=>match.every(w=>r.text.includes(w))).sort((a,b)=>score(a)-score(b)).map(r=>r.item)
 }
}
