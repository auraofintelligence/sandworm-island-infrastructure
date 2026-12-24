// Opens an Amity coast scene in the shared viewer: the reef terminal at the
// boat ramp, or a sand pump at Toompany or Amity Point. The study, the journey
// and any other page all use these two functions.
import {scenePlayer} from './scene-player.js'
import {photoCredit,siteNames} from './coast-sites.js'
import {yardNames} from './amity-network.js'

const {PI,cos,sin,round}=Math
// Points down a shaft, so no label sits on it in a cutaway.
const shaftParts=({x,z},top,low)=>{const out=[];for(let y=top-1.5;y>low-1;y-=3)out.push([[x,y,z],3.1]);return out}
// `mode` is today, the real place with nothing added, or upgrade, the idea.
export async function terminalViewer(T,host,{yard='claytons',online=true,mode='upgrade',size,onMode=()=>{}}={}){
 const [{createTerminal},{steps,seconds,barge,posts,landing,pontoon,oldRamp,blockSizes},{publicRamp,jetty}]=await Promise.all([import('./reef-terminal-3d.js'),import('./reef-terminal.js'),import('./ramp-site.js')])
 const small=Math.min(innerWidth,innerHeight)<700,still=['site','ramp','top']
 let world,place=mode,wide=size||blockSizes.start
 const change=key=>{place=key;viewer.press('mode',key);world?.setMode(key);onMode(key)}
 const viewer=scenePlayer(T,host,{about:'The Amity boat ramp as it is today, with an idea for a small reef terminal on the old ramp',steps,seconds,online,credit:photoCredit+'<br>Ground heights © State of Queensland, 2022',play:'Play loading',
  views:{site:'Whole site',ramp:'Old ramp',lift:'The lift',barge:'On the barge',reef:'On the reef',top:'From above'},cuts:['lift'],
  // Playing the story, or a view that only exists in the idea, brings the idea back.
  wake:view=>{if(place==='today'&&!still.includes(view))change('upgrade')},
  choices:[{key:'mode',label:'The place',options:{today:'Today',upgrade:'Our upgrade'},value:mode,pick(key){change(key);if(key==='today'){viewer.stop();if(!still.includes(viewer.view))viewer.choose('site',{glide:true})}viewer.refresh()}}]})
 function open(from){
  world=createTerminal(T,{yard:from,detail:small?.5:1,mode:place,size:wide})
  const {plan,ground,at,drop,parts}=world,{shaft,top}=plan,land=plan.tunnel.angle+PI,along=(s,y)=>[shaft.x+cos(land)*s,y,shaft.z+sin(land)*s]
  const idea=()=>place!=='today',boat=(s,y,across=0)=>()=>parts.boat.group.localToWorld(new T.Vector3(s,y,across)).toArray()
  const old=(r,y,o=0)=>{const [x,z]=oldRamp.at(r,o);return [x,y,z]},pub=(s,o,y)=>{const [x,z]=publicRamp.at(s,o);return [x,y,z]}
  const on=(views,pin)=>({views,...pin,when:()=>idea()&&(!pin.when||pin.when())}),now=(views,pin)=>({views,...pin,when:()=>!idea()})
  Object.assign(world,{
   sun:{target:[-20,0,8],size:66},leafy:/^(Gum|Bush|Trunks|Sea|Water face|Fish)/,
   tour:[[0,'site'],[.1,'lift'],[.22,'ramp'],[.5,'barge'],[.76,'site'],[.88,'reef']],start:{reef:[.88,1]},
   // The scene opens with the barge on the ramp. Play starts out on the water.
   poster:steps[0][3]-.001,
   caption:()=>idea()?'':'Today. The public ramp, the old ramp between the rocks, the swimming net and the jetty. Press play to see the idea.',
   view:(name,{aspect})=>({
    site:{centre:[-22,0,aspect<1.2?11:14],yaw:-2.42,pitch:aspect<1.2?.7:.62,range:aspect<.9?122:112},
    ramp:{centre:old(21,.6),yaw:-1.98,pitch:.45,range:55},
    lift:{centre:[-19,-6.2,5],yaw:ground.facing-.12,pitch:.14,range:62},
    barge:{centre:boat(0,2.6)(),yaw:-2.5,pitch:.5,range:36},
    reef:{centre:[drop[0],drop[1]+3.6,drop[2]],yaw:-1.75,pitch:.03,range:34},
    top:{centre:[-14,0,13],yaw:PI/2,pitch:1.53,range:138}
   })[name],
   ride:name=>name==='barge'&&idea()?at.barge():null,
   // Parts worth seeing that have no label of their own.
   avoid:name=>!idea()?[]:name==='lift'?shaftParts(shaft,top,plan.level):[0,1,2,3].map(i=>[boat(barge.nest(i),2.2)(),1.9]),
   mood:name=>name==='reef'?{sky:0x11707b,fog:[0x11707b,.0145],sun:2,fill:2.2}:null,
   lowest:name=>name==='reef'?-.7:name==='lift'?-.35:.04,
   pins:[
    on(['site','top'],{text:siteNames.reef,at:[0,7.5,0],tone:'#fa4357',look:[shaft.x,1.5,shaft.z],close:30}),
    {label:()=>idea()?'Public ramp · always open':'Public boat ramp',at:pub(9,0,2.6),views:['site','ramp','top'],look:pub(20,0,1),close:44},
    now(['site','ramp','top'],{text:'Old boat ramp',at:old(20,1.6),look:old(18,.4),close:30}),
    {text:'Swimming net',at:[-6,2.6,44],views:['site','top'],look:[-6,0,56],close:50},
    {text:'Jetty',at:[jetty.to[0]+16,4.6,jetty.to[1]+4],views:['site','top'],look:[-20,2,87],close:60},
    on(['site','ramp','top'],{text:'Lift lid',at:[shaft.x,top+2.9,shaft.z],look:[shaft.x,top,shaft.z],close:17}),
    on(['site','ramp'],{text:'New concrete, same slope',at:old(13,1.6,-2.4),look:old(13,.8),close:22}),
    on(['site','top'],{text:'Electric barge',at:boat(-6,5.8),look:boat(0,1.5),close:36}),
    on(['ramp','site','barge'],{text:'Mooring posts',at:old(posts.at[1],posts.top+.8,posts.side),look:old(posts.at[1],1.5,posts.side),close:20,when:()=>world.state.sail<.05}),
    on(['site','top'],{text:'New pontoon',at:pub((pontoon.from+pontoon.to)/2,pontoon.offset,2),look:pub(38,pontoon.offset,.5),close:26}),
    on(['ramp','barge','site','lift'],{label:()=>{const s=world.state,n=s.held??s.load;return n===null?'':'Block '+(n+1)+' of '+barge.nests+' · '+world.block.tonnes.toFixed(1)+' t'},at:()=>{const p=at.block();return p&&[p[0],p[1]+4.2,p[2]]},when:()=>at.block()&&world.state.step<3&&world.state.gone<.4&&(viewer.view==='lift'||world.state.lift>.8),look:()=>{const p=at.block();return p?[p[0],p[1]+1.3,p[2]]:at.barge()},close:14}),
    on(['lift'],{label:()=>world.state.lid>.05?'Lid open':'Sealed lid',at:()=>[shaft.x,top+2.6*world.state.lid+.5,shaft.z],look:()=>[shaft.x,top+2.4*world.state.lid,shaft.z],close:15}),
    on(['lift'],{label:()=>'Lift · '+round(plan.travel)+' m',at:[shaft.x-3.4,-6,shaft.z-1],look:[shaft.x,(top+plan.level)/2,shaft.z],close:26,size:3,from:'side'}),
    on(['lift'],{text:'Tunnel from '+yardNames[from],at:along(15,plan.level+2.6),look:along(6,plan.level),close:16}),
    on(['lift'],{text:'Electric carrier',at:()=>{const p=at.carrier();return [p[0],p[1]-3.4,p[2]]},look:()=>at.carrier(),close:12,size:3,when:()=>world.state.lift<.6&&world.state.gone<.4}),
    on(['lift'],{text:'Highest tide reaches here',at:old(plan.edge(1.22)+3,4.6),look:old(plan.edge(1.22),1.24),close:20}),
    on(['ramp'],{text:'Bow flap',at:()=>{const p=boat(barge.length/2+3,1.7)();return p},look:boat(barge.length/2+2,.6),close:16,when:()=>world.state.step===2}),
    on(['ramp'],{text:'Fence rises while it works',at:old(-1,2.7,5),look:old(2,1.4,5),close:20,when:()=>world.state.fence>.5}),
    on(['barge'],{text:'Four stands',at:boat(-4.6,5.6),look:boat(-1,2),close:20,when:()=>world.state.done<2}),
    on(['barge','ramp'],{text:'Barge’s own gantry',at:()=>boat(world.state.along,8)(),look:()=>boat(world.state.along,3.5)(),close:16}),
    on(['barge'],{text:'Slot to the sea',at:boat(-barge.length/2-1,1.6),look:boat(barge.well,.5),close:14}),
    on(['barge'],{text:'Batteries and solar',at:boat(-1,2.3,2.6),close:12}),
    on(['reef'],{text:'Lowered through the deck',at:()=>{const b=parts.blocks[0].group.position;return [b.x,b.y+3.6,b.z]},when:()=>world.state.step===4&&world.state.lower<.97,close:16}),
    on(['reef'],{text:'Example reef site',at:[drop[0]+7,drop[1]+3.4,drop[2]+3],look:[drop[0]+7,drop[1]+.4,drop[2]+3],close:22})
   ]})
  viewer.show(world,{look:'site'})
 }
 open(yard)
 return Object.assign(viewer,{open(from){viewer.busy();requestAnimationFrame(()=>setTimeout(()=>open(from)))},setBlock(next){wide=next;world?.setBlock(next);viewer.refresh?.()},mode:change})
}

// `site` is toompany or point. The buttons swap between them.
export async function pumpViewer(T,host,{yard='claytons',online=true,site='toompany',onSite=()=>{}}={}){
 const [{createPump},{steps,seconds}]=await Promise.all([import('./sand-pump-3d.js'),import('./sand-pump.js')])
 const small=Math.min(innerWidth,innerHeight)<700
 let world,from=yard,here=site
 const viewer=scenePlayer(T,host,{about:'3D idea for a sand pump at the end of an Amity tunnel',steps,seconds,online,credit:photoCredit,play:'Play pumping',
  views:{site:'Whole beach',cut:'Cutaway',pump:'Pump room',beach:'Outlet',top:'From above'},cuts:['cut','pump'],
  choices:[{key:'site',label:'Pump site',options:{toompany:'Toompany',point:'Amity Point'},value:site,pick(key){if(key!==here){here=key;onSite(key);change()}}}]})
 function open(){
  world=createPump(T,here,{yard:from,detail:small?.5:1})
  const {plan,ground,along,at,course,bush,away}=world,{outlet,pit,floor,road,ground:pad}=plan,land=plan.tunnel.angle+PI,point=here==='point',L=outlet.length
  const swing=((land-ground.facing+3*PI)%(2*PI)+2*PI)%(2*PI)-PI,inland=(s,y)=>[cos(land)*s,y,sin(land)*s]
  Object.assign(world,{
   sun:point?{target:[-120,0,0],size:165}:{target:[-24,0,-2],size:70},leafy:/^(Gum|Bush|Trunks|Sea|Water face|Falling|Sand on|Seawater)/,
   tour:[[0,'cut'],[.05,'pump'],[.37,'cut'],[.5,'beach'],[.62,'site']],
   start:{beach:[.42,1]},
   // On a tall screen, look from the sea so the pipe and the beach run up the picture.
   view:(name,{aspect})=>({
    site:point?aspect<.9?{centre:[-172,0,34],yaw:-2.92,pitch:.74,range:470,fixed:true}:{centre:[-150,0,6],yaw:-2.12,pitch:.62,range:390}:{centre:[-32,0,2],yaw:-2.12,pitch:.56,range:122},
    cut:{centre:along(point?46:19.5,point?-8.4:-6.8),yaw:ground.facing+(point?.92:-swing*.09),pitch:point?.17:.18,range:point?126:66},
    pump:{centre:along(.2,road-1.35),yaw:ground.facing-.2,pitch:.14,range:17},
    beach:{centre:along(L+1,plan.beach+.4),yaw:outlet.angle+.75,pitch:.34,range:30},
    top:{centre:point?[-140,0,4]:[-26,0,2],yaw:PI/2,pitch:1.53,range:point?455:168}
   })[name],
   mood:()=>null,lowest:name=>name==='cut'||name==='pump'?-.35:.04,
   avoid:name=>name==='cut'?shaftParts(plan.shaft,pad,floor):name==='pump'?[[inland(2.4,plan.level),1.1],...[-2.4,-1.7,-1,1,1.7,2.4].map(s=>[along(s,floor+.75,.3*away),.62])]:[],
   says:n=>point&&n===3?'The incoming tide and the waves carry the sand down the sheltered side of the point, towards the houses.':n===3?'The incoming tide and the waves carry the sand along the beach to the worn corner beside the rock wall.':'',
   pins:[
    {text:siteNames[here],at:[0,pad+(point?8:9.5),0],views:['site','top'],tone:point?'#9088ff':'#dec294',look:[0,pad,0],close:26},
    {text:'Beach outlet',at:along(L,outlet.y+1.6),views:['site','cut','top'],look:along(L,outlet.y),close:16},
    {text:'Pipe to the beach',at:()=>world.parts.pipes[0].at(point?.6:.72).toArray(),views:['site','top'],close:20},
    {text:point?'Macland Street':'End of the rock wall',at:point?[-132,3,127]:[-67,3.6,53],views:['site','top'],close:40},
    {label:()=>'Tree line · '+round(bush.d)+' m from the lid',at:[bush.x,pad+(point?2:2.6),bush.z],views:['site','top'],look:[bush.x*.6,pad,bush.z*.6],close:26,when:()=>world.state.step<2},
    {text:'Sand could settle here',at:()=>at.front(),views:['site','top'],when:()=>world.state.spread>.12&&world.state.step<4,close:40},
    {text:'Survey drone',at:()=>{const p=at.drone();return [p[0],p[1]+1,p[2]]},views:['site','beach','top'],when:()=>world.state.step===4,look:()=>at.drone(),close:16},
    {text:'Tunnel from '+yardNames[from],at:inland(world.reach*.5,pad+1),views:['site','top'],tone:point?'#9088ff':'#dec294',close:60},
    {text:'Tunnel from '+yardNames[from],at:inland(point?2.2:14,plan.level+2.7),views:['cut'],look:inland(point?2.4:5,plan.level),close:16},
    {text:'Sealed lid',at:[0,pad+1.6,0],views:['cut'],look:[0,pad,0],close:14},
    {text:'Pump room',at:along(-3.6,floor+1.2),views:['cut'],look:along(.4,floor+1),close:17,size:3,from:'side'},
    {text:point?'Pipe runs under the trees and the sand':'Pipe runs under the trees',at:along(point?30:15,pad-1.1),views:['cut'],look:()=>world.parts.pipes[0].at(point?.55:.6).toArray(),close:18},
    {text:'Seawater soaks in here',at:along(Math.hypot(plan.well[0],plan.well[2]),plan.well[1]-1.4),views:['cut'],look:along(Math.hypot(plan.well[0],plan.well[2]),plan.well[1]),close:18},
    {label:()=>world.state.dropped>.02&&world.state.dropped<.98?'Sand drops through':'Sand carrier',at:()=>{const p=at.carrier();return [p[0],p[1]+1.05,p[2]]},views:['pump'],look:()=>at.carrier(),close:8,when:()=>world.state.along<.09},
    {text:'Funnel',at:along(-1.5,pit.top-.75),views:['pump'],look:[0,(pit.top+pit.bottom)/2+.4,0],close:9,size:1.7,from:'side'},
    {text:'Seawater in',at:along(3.6,pit.top+1.6),views:['pump'],look:along(2.9,pit.top+.35),close:8},
    {text:'Pump · '+plan.motor+' kW motor',at:along(2.3,floor+1.1,.45*away),views:['pump'],look:along(1.5,floor+.9,.3*away),close:7,size:.6},
    {text:'Sand and water out',at:along(2.78,floor+4.2),views:['pump'],look:along(1.9,floor+2.4),close:8},
    {text:'Spare pump',at:along(-2.3,floor+1.1,.45*away),views:['pump'],look:along(-1.5,floor+.9,.3*away),close:7,size:.6}
   ]})
  viewer.show(world,{look:'site'})
 }
 const change=()=>{viewer.stop();viewer.busy();requestAnimationFrame(()=>setTimeout(open))}
 open()
 return Object.assign(viewer,{open(next){from=next;change()},site(key){if(key!==here){here=key;viewer.press('site',key);change()}},get here(){return here}})
}

// The shore line behind the houses and the trees. `gap` is the distance between
// pumps in metres and `pumps` is how many are working. On screen every spot has one
// name, Pump 1 to 20 from Toompany. In the code a spot is a `cap`, after its lid.
// onCap hears which one was picked.
export async function shoreViewer(T,host,{online=true,gap=100,pumps=6,cap=0,onCap=()=>{}}={}){
 const [{createShore},{steps,seconds,lineAt,level,beachAt,shoreName},{goneSpot,reefRow,origin,goneColour,reefColour,shoreColour,pumpColour},{pumpPlan}]=await Promise.all([import('./shore-line-3d.js'),import('./shore-line.js'),import('./shore-route.js'),import('./sand-pump.js')]),{pit,floor}=pumpPlan('toompany')
 const small=Math.min(innerWidth,innerHeight)<700
 let world,chosen=cap,want={gap,pumps}
 const viewer=scenePlayer(T,host,{about:'3D idea for a tunnel behind the houses at Amity Point, with sand pumps under covered lids',steps,seconds,online,credit:'Aerial 2022 © State of Queensland · Planet Labs<br>Shore redrawn from Sentinel-2, December 2026',play:'Play the shore line',
  views:{line:'Whole line',town:'Town side',ocean:'Ocean side',homes:'Under the houses',cap:'Inside a pump',top:'From above'},cuts:['homes','cap']})
 const pick=()=>world.plan.caps.find(c=>c.n===chosen)||world.plan.live[Math.floor(world.plan.live.length/2)]
 function open(look='line',{at=0,stay=false}={}){
  world=createShore(T,{...want,detail:small?.5:1})
  const {plan,height}=world,{caps,live}=plan;chosen=pick().n
  // The stretch behind the Old Ballow Street houses, where the cutaway looks in.
  const house=lineAt(985),gone=[goneSpot.x-origin[0],3,goneSpot.z-origin[1]],reef=reefRow[3][1],all=['line','top','town','ocean']
  const facing=(p,turn=0)=>Math.atan2(p.dx,-p.dz)+turn
  // The wide cutaway follows the working cap closest to the houses.
  const nearest=live.reduce((a,b)=>Math.abs(b.s-house.s)<Math.abs(a.s-house.s)?b:a),inCap=(x,y,z=0)=>{const c=pick();return [c.x+x*c.dx-z*c.dz,y,c.z+x*c.dz+z*c.dx]}
  world.focus=()=>viewer.view==='homes'?nearest:pick()
  world.key=()=>[{colour:shoreColour,text:'Tunnel, deep under the ground'},{kind:'dot',colour:pumpColour,text:'Pump, working'},{kind:'dot',colour:'#ffffff',text:'Pump, shut for now'},{kind:'area',colour:goneColour,text:'Beach gone since 2022'},{kind:'dot',colour:reefColour,text:'Row of reef, an idea'}]
  Object.assign(world,{
   sun:{target:[480,0,-10],size:1180},sunFor:name=>name==='cap'?{target:[pick().x,0,pick().z],size:64}:name==='homes'?{target:[house.x,0,house.z-60],size:230}:name==='town'?{target:[60,0,-30],size:640}:name==='ocean'?{target:[1000,0,20],size:640}:null,leafy:/^(Bush|Trunks|Ground)/,
   tour:[[0,'homes'],[.24,'line'],[.44,'ocean'],[.58,'town'],[.7,'homes'],[.88,'line']],start:{town:[.4,1],ocean:[.4,1]},
   view:(name,{aspect})=>{
    // A tall screen looks along the shore, so the line runs up the picture.
    const tall=aspect<1.1,c=pick()
    return {
     line:tall?{centre:[420,0,-40],yaw:PI*.9,pitch:.7,range:1500}:{centre:[470,0,-10],yaw:PI/2+.02,pitch:.86,range:2280},
     town:{centre:[tall?0:40,0,-20],yaw:-PI/2-(tall?.95:.34),pitch:.4,range:tall?760:1120},
     ocean:{centre:[tall?960:930,0,-20],yaw:-PI/2+(tall?1.1:.66),pitch:.4,range:tall?800:1120},
     homes:{centre:[house.x-(tall?6:18),-1,house.z-14],yaw:facing(house,tall?.25:.14),pitch:.42,range:tall?170:196},
     cap:{centre:[c.x,-8.6,c.z],yaw:facing(c,.26),pitch:.2,range:tall?66:58},
     top:tall?{centre:[450,0,-40],yaw:PI,pitch:1.53,range:1780}:{centre:[520,0,-20],yaw:PI/2,pitch:1.53,range:2120}
    }[name]
   },
   ride:()=>null,mood:()=>null,lowest:name=>name==='homes'||name==='cap'?-.2:.06,
   pins:[
    {text:'Toompany Erosion Control',at:[-613,12,97],views:all,tone:'#dec294',look:[-613,3,97],close:160},
    {text:'Amity Point Erosion Control',at:[610,14,-262],views:all,tone:'#9088ff',look:[610,3,-262],close:160},
    {text:'Beach gone since 2022',at:[gone[0],12,gone[2]],views:all,tone:goneColour,look:gone,close:300},
    {text:'Row of reef · idea',at:[reef[0],10,reef[1]],views:all,tone:reefColour,look:[reef[0],0,reef[1]],close:300},
    ...live.map(c=>({text:'Pump '+c.n,title:'Look inside pump '+c.n+', working now',at:[c.x,c.y+12,c.z],look:[c.x,c.y,c.z],size:7,views:[...all,'homes'],tone:'#ff9b52',pick:()=>choose(c.n)})),
    // Pumps that are shut show only their number, so twenty of them still fit.
    ...caps.filter(c=>!c.pump).map(c=>({text:String(c.n),title:'Look inside pump '+c.n+', shut for now',at:[c.x,c.y+10,c.z],look:[c.x,c.y,c.z],size:7,views:['line','top','homes'],tone:'#ffffff',pick:()=>choose(c.n)})),
    {text:'Tunnel · '+Math.round(height(house.x,house.z)-level)+' m down',at:()=>{const p=lineAt(house.s-34);return [p.x,level+2.2,p.z]},look:()=>{const p=lineAt(house.s-34);return [p.x,level,p.z]},views:['homes'],close:24,size:1.4},
    {text:'Houses stay as they are',at:[322,9,-52],views:['homes','town'],look:[322,3,-52],close:90},
    {text:'New sand',at:()=>{const c=live[0],p=beachAt(c.from-(c.from-c.to)*.45);return [p.x,4,p.z]},views:['ocean'],when:()=>world.state.spread>.5&&world.state.step<4,close:140},
    {text:'Survey drone',at:()=>world.parts.drone.position.toArray(),views:all,when:()=>world.state.step===4,close:90},
    {label:()=>{const c=pick();return 'Pump '+c.n+(c.pump?' · working':' · shut for now')},at:()=>{const c=pick();return [c.x,c.y+4.2,c.z]},views:['cap'],look:()=>{const c=pick();return [c.x,c.y+.6,c.z]},close:14},
    {text:'The lid stays shut while it pumps',at:()=>{const c=pick();return [c.x-c.dx*1.6,c.y+.6,c.z-c.dz*1.6]},views:['cap'],close:12,size:.5},
    {text:'Tunnel · 4.5 m across',at:()=>{const c=pick(),p=lineAt(c.s-13);return [p.x,level,p.z]},views:['cap'],close:14,size:1.1},
    {label:()=>world.state.step>2===!!pick().pump?'Sand carrier rolls over':'Sand drops into the funnel',at:()=>inCap(0,level+1),look:()=>inCap(0,level),views:['cap'],size:1.8,when:()=>world.parts.carts.some(m=>m.group.visible&&Math.hypot(m.group.position.x-pick().x,m.group.position.z-pick().z)<1.2),close:12},
    {text:'Funnel',at:()=>inCap(-1.2,pit.top-1.2),look:()=>inCap(0,(pit.top+pit.bottom)/2),views:['cap'],close:12,size:1.6,from:'side'},
    {text:'Pump',at:()=>inCap(2.2,floor+.9,-.45),look:()=>inCap(1.4,floor+1,-.3),views:['cap'],close:9,size:.6},
    {text:'Pipe to the beach',at:()=>world.parts.pipes[pick().pump-1]?.at(.42)||[pick().x,pick().y-3,pick().z],views:['cap'],when:()=>!!pick().pump&&world.state.step<3,close:12}
   ]})
  viewer.show(world,{look,at,stay})
 }
 const goTo=viewer.choose
 function choose(n,look='cap'){chosen=n;onCap(n);if(look)goTo(look,{glide:true})}
 open()
 return Object.assign(viewer,{choose,get chosen(){return pick()},get plan(){return world.plan},
  // Rebuild with a different spacing or number of pumps. The camera stays put,
  // except in a cutaway, where the caps may have moved out of the picture.
  change({cap,...next}){
   want={...want,...next};if(cap)chosen=cap
   const now=viewer.view,stay=!['cap','homes'].includes(now);viewer.stop();viewer.busy()
   requestAnimationFrame(()=>setTimeout(()=>open(stay?now:'line',{stay})))
  }})
}
