import {cast,sequence} from './digger-cast.js'
const $=id=>document.getElementById(id)
const guide=$('diggers'),motion=$('diggerMotion'),picture=$('diggerPoster'),canvas=$('diggerFrames')
const ctx=canvas.getContext('2d'),pref=matchMedia('(prefers-reduced-motion: reduce)')
const key='sandworm-diggers-paused'
let paused,active,step,visible=false,timer,started,elapsed=0,sheet=null,frames=[]
function preference(){
 try{return localStorage.getItem(key)==='yes'||pref.matches}catch{return pref.matches}
}
paused=preference()
function stop(){
 clearTimeout(timer)
 if(started!==undefined)elapsed=(performance.now()-started)%6000
 started=undefined
 canvas.hidden=true
 picture.hidden=false
}
function tick(){
 const t=(performance.now()-started)%6000
 let end=0
 for(const [i,delay] of frames){
   end+=delay
   if(t>=end)continue
   ctx.clearRect(0,0,320,320)
   ctx.drawImage(sheet,320*(i%4),320*Math.floor(i/4),320,320,0,0,320,320)
   picture.hidden=true
   canvas.hidden=false
   timer=setTimeout(tick,Math.max(12,end-t))
   break
 }
}
function sync(){
 motion.textContent=paused?'Play animation':'Pause animation'
 if(!active||paused||!visible||document.hidden||!ctx||guide.hidden){stop();return}
 if(!sheet){
   const asset=sheet=new Image()
   asset.onload=()=>{if(asset===sheet)sync()}
   asset.onerror=()=>{if(sheet===asset){stop();motion.hidden=true}}
   asset.src='images/diggers/'+active.id+'-frames.webp'
   return
 }
 if(!sheet.naturalWidth||started!==undefined)return
 started=performance.now()-elapsed
 tick()
}
function show(i){
 step=i
 const [heading,text,cta,href]=active.steps[i]
 $('diggerTitle').textContent=heading
 $('diggerNote').textContent=text
 $('diggerLink').href=href
 $('diggerLink').textContent=cta+' →'
 $('diggerCount').textContent=(i+1)+' of '+active.steps.length
 $('diggerBack').disabled=!i
 $('diggerNext').textContent=i===active.steps.length-1?'See route ↓':'Next →'
}
function choose(person){
 stop()
 active=person;elapsed=0;sheet=null
 frames=sequence(person.id)
 picture.alt=person.name+' the '+person.species.toLowerCase()
 picture.src='images/diggers/'+person.id+'.webp'
 $('diggerStage').setAttribute('aria-label',person.name+' the '+person.species.toLowerCase()+' '+person.action+'.')
 $('diggerName').textContent=person.name+' · '+person.species
 for(const b of guide.querySelectorAll('[data-digger]'))b.setAttribute('aria-pressed',b.dataset.digger===person.id)
 motion.hidden=!ctx
 show(0);sync()
}
function route(){
 const [section,name]=location.hash.slice(1).split('/')
 guide.hidden=section!=='diggers'
 if(guide.hidden){stop();return}
 choose(cast.find(c=>c.id===name)||cast[0])
 guide.scrollIntoView({block:'start'})
}
guide.querySelectorAll('[data-digger]').forEach(b=>b.onclick=()=>{
 const person=cast.find(c=>c.id===b.dataset.digger)
 history.replaceState(null,'','#diggers/'+person.id)
 choose(person)
})
$('diggerBack').onclick=()=>show(step-1)
$('diggerNext').onclick=()=>{
 if(step+1<active.steps.length)show(step+1)
 else {
   location.hash=active.route
   const chapter=$(active.route)
   chapter.tabIndex=-1
   chapter.focus({preventScroll:true})
 }
}
motion.onclick=()=>{
 paused=!paused
 try{if(paused)localStorage.setItem(key,'yes');else localStorage.removeItem(key)}catch{}
 sync()
}
pref.addEventListener('change',()=>{paused=preference();sync()})
window.addEventListener('storage',e=>{if(!e.key||e.key===key){paused=preference();sync()}})
document.addEventListener('visibilitychange',sync)
window.addEventListener('hashchange',route)
if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(guide)
else visible=true
route()
