// Opens Amity through time in the shared viewer. One slider and one camera drive
// both halves: the original maps and photos, lying flat, and the same town in 3D.
// The study, the journey and any other page all use historyViewer().
import {scenePlayer} from './scene-player.js'
import {steps,seconds,stops,places,streets,originals,timeOf,shoreOf,lineColours,jetties,keyFor} from './amity-history.js'

const {PI,hypot,min,max,tan}=Math
export const modes={map:'Original map',land:'3D'}
export const views={all:'Whole town',point:'The old point',streets:'Lost streets',south:'Jetties and race track',beach:'North beach',top:'From above'}
// Where each view looks. In 3D the camera leans back. On a map it looks straight down.
const looks={
 all:{centre:[-540,0,470],yaw:1.98,pitch:.8,range:2700},
 point:{centre:[-330,0,-120],yaw:-2.35,pitch:.52,range:1080,flat:1050},
 streets:{centre:[-700,0,300],yaw:2.62,pitch:.62,range:1000,flat:1000},
 south:{centre:[-1040,0,1130],yaw:2.72,pitch:.5,range:960,flat:1000},
 beach:{centre:[140,0,-150],yaw:-1.86,pitch:.46,range:1040,flat:1050},
 top:{centre:[-480,0,420],yaw:PI/2,pitch:1.53,range:3000,flat:2700}
}
const overhead={yaw:PI/2,pitch:1.535}
export async function historyViewer(T,host,{online=true,mode='land',year=1886,lines=min(innerWidth,innerHeight)>=700,onStop=()=>{},onMode=()=>{},onLines=()=>{}}={}){
 const {createHistory}=await import('./history-3d.js')
 const small=Math.min(innerWidth,innerHeight)<700
 let world,now=modes[mode]?mode:'land'
 const viewer=scenePlayer(T,host,{about:'Amity Point since 1886, on the original maps and in 3D',views,steps,seconds,online,play:'Play',
  stops:stops.map(s=>({at:s.at,text:String(s.year),title:s.when})),onStep:i=>{credit(i);onStop(stops[i])},credit:' ',
  choices:[{key:'mode',label:'Show the original map or 3D',options:modes,short:{map:'Map'},value:now,pick:next=>setMode(next)}],
  toggles:[{key:'lines',text:'Old shores',on:()=>lines,set:on=>{setLines(on);onLines(on)}}]})
 host.classList.add('historyView')
 const line=host.querySelector('.y3Credit')
 function credit(i=world?.state.step??0){
  const s=stops[i],o=originals[now==='map'?s.sheet:s.ground||s.sheet],text=now==='map'||o.photo?(o.short||o.name)+' · '+o.credit:'Drawn from the '+(s.sheet==='map'?'1980 town map':'1953 town plan')+'. Trees are a sketch.'
  if(line.textContent!==text)line.textContent=text
 }
 // The first shoreline and the land that has gone always show in 3D. This switch is
 // for the shorelines in between, and it leaves an original photo clean.
 function setLines(on){lines=on;world.setLines(on);viewer.tools.press();viewer.refresh()}
 // Keep your place, and only lean the camera over.
 function setMode(next,quick=false){
  if(!modes[next]||next===now&&!quick)return
  now=next;world.setMode(next,quick);viewer.press('mode',next);credit()
  const look=looks[viewer.view]
  if(!viewer.moved)viewer.choose(viewer.view,{glide:true,stay:false})
  else viewer.glideTo(next==='map'?overhead:{yaw:look.yaw,pitch:look.pitch});onMode(next)
 }
 const all=Object.keys(views),wide=['all','top'],there=([from,to])=>()=>!paper()&&world.state.now>=from&&world.state.now<=to
 // An old plan has its own names and lines, so only this year's line is labelled.
 const paper=()=>now==='map'&&!originals[stops[world.state.step].sheet].photo
 world=createHistory(T,{detail:small?.5:1,limit:small?2048:4096,online,mode:now,lines,redraw:()=>viewer.refresh()})
 const up=(x,z,rise=6)=>[x,world.lift?world.lift+1:world.surfaceAt(x,z)+rise,z],drop=(x,z)=>[x,world.lift||world.surfaceAt(x,z),z]
 const pin=(text,x,z,more={})=>({text,at:()=>up(x,z),look:()=>drop(x,z),size:10,close:420,...more})
 const spot=(year,x,z)=>{let best=null,d=Infinity;for(const run of shoreOf(year))for(const p of run){const e=hypot(p[0]-x,p[1]-z);if(e<d){d=e;best=p}}return best}
 const shoreAt={1886:[-150,-330],1936:[-1238,1290],1953:[-640,-20],1994:[200,-420]}
 Object.assign(world,{
  sun:{target:[-300,0,600],size:1240},
  sunFor:name=>({point:{target:[-330,0,-60],size:560},streets:{target:[-700,0,320],size:520},south:{target:[-980,0,1130],size:480},beach:{target:[140,0,-60],size:600}})[name]||null,
  leafy:/^(Bush|Trunks|Sea|Shore|Race)/,
  tour:[[0,'all'],[.2,'point'],[.33,'all'],[.52,'beach'],[.76,'point'],[.9,'all']],
  view:(name,{room=.8,aspect=1.4}={})=>{
   const {centre,range,flat,...lean}=looks[name]
   // A tall screen follows the coast up the picture, close enough to see the lots.
   if(now!=='map')return name==='all'&&aspect<.9?{centre:[-640,0,370],yaw:2.06,pitch:.9,range:1980}:{centre,range,...lean}
   if(name!=='all')return {centre,range:flat,...overhead}
   // The whole sheet fills the space there is, so the title and the notes show too.
   const c=originals[stops[world.state.step].sheet].corners,[west,east,north,south]=[min(...c.map(p=>p[0])),max(...c.map(p=>p[0])),min(...c.map(p=>p[1])),max(...c.map(p=>p[1]))]
   return {centre:[(west+east)/2,0,(north+south)/2],range:1.05*max((south-north)/room,(east-west)/aspect)/(2*tan(PI*16/180)),fixed:true,...overhead}
  },
  ride:()=>null,mood:()=>null,lowest:()=>.1,key:()=>keyFor(world.state,{map:now==='map',lines}),
  pins:[
   ...places.map(p=>pin(p.name+(p.about?' · about here':''),...p.at,{key:p.key,when:there(p.show),close:p.close,views:p.key==='point'?['all','top','point','beach','streets']:p.key==='pilot'?['point','streets']:p.key==='track'?['all','top','south']:['south'],tone:p.about?'#f6e3ae':'#ffb3a6'})),
   ...jetties.filter(j=>j.key!=='jetty1936').map(j=>pin(j.name,...j.to,{when:there(j.show),views:['south'],close:260})),
   // On a phone the key names the shorelines, and only a few places are labelled.
   pin('Rainbow Channel',-1290,240,{when:()=>!paper(),views:wide,phone:[],close:900,tone:'#7fd3e6'}),pin('South Passage',-120,-500,{when:()=>!paper(),views:['beach','top'],phone:['beach'],close:900,tone:'#7fd3e6'}),
   pin('Boat ramp',-957,997,{when:there([2.7,99]),views:['south'],close:240}),
   ...Object.entries(shoreAt).map(([year,[x,z]])=>{const p=spot(year,x,z),i=stops.findIndex(s=>s.year===Number(year));return pin(year+' shore',...p,{tone:lineColours[year],phone:[],when:()=>lines&&!paper()&&world.state.now>i+.45,views:year==='1936'?['all','south','top']:year==='1994'?['beach','top']:all.filter(v=>v!=='south'),close:700})}),
   // A street keeps its name after the sea has taken it.
   ...streets.filter(([name])=>name).map(([name,[a,b]],i)=>{const f=[.4,.4,.3,.62,.3,.35,.3,.25][i]??.4,x=a[0]+(b[0]-a[0])*f,z=a[1]+(b[1]-a[1])*f;return pin(name,x,z,{when:()=>!paper(),views:['streets','point','beach'],phone:['streets'],close:360,tone:'#ffd9a0'})})
   ,...[[1886,'High tide, July 1886',-770,40],[1936,'High tide, September 1936',-1215,1130],[1953,'High tide, June 1953',-640,-20],[1979,'Coast from 1979 air photos',-905,640]].map(([year,text,x,z])=>{const p=spot(year,x,z),i=stops.findIndex(s=>s.year===year);return pin(text,...p,{when:()=>paper()&&world.state.step===i,tone:lineColours[year],close:700})})
  ]})
 viewer.show(world,{look:'all',at:timeOf(year)});if(now==='map')world.setMode('map',true);credit()
 const goTo=viewer.choose
 return Object.assign(viewer,{setMode,year(y){viewer.go(timeOf(y))},
  setLines,
  // Fly to one place in the view that names it, moving the slider first if it
  // had not been built yet or has gone.
  visit(key){
   const p=places.find(q=>q.key===key);if(!p)return
   const at=world.state.now,[from,to]=p.show,name=['track','basin','jetty1936'].includes(p.key)?'south':'point',look=looks[name]
   if(at<from||at>to)viewer.go(stops[min(stops.length-1,max(0,Math.ceil(from)))].at)
   goTo(name,{stay:true});viewer.glideTo({centre:[p.at[0],0,p.at[1]],range:p.close*(small?1.5:1.2),...(now==='map'?overhead:{yaw:look.yaw,pitch:look.pitch})})
  },
  look:name=>goTo(name,{glide:true}),get mode(){return now}})
}
