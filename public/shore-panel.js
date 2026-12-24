// The notes beside the 3D shore line: sliders for the pumps, one pump
// at a time, and what it would take. The sums come from shore-line.js, so the
// words follow the sliders. Sources sit beside the claims they support.
import {capPlan,home,houseOn,landNames,gone,pace} from './shore-line.js'
import {reefRow,spacing,pumpLimit,shoreSetting,shoreLink} from './shore-route.js'
import {lineReport,limits} from './shore-move.js'
import {pumpSite} from './shore-pump.js'
import {reefCast} from './reef-cast.js'
import {cut} from './amity-size.js'
import {barge} from './reef-terminal.js'
import {pumpPlan,lostEachYear} from './sand-pump.js'

const {round,max,min,floor,hypot,PI}=Math
const count=n=>round(n).toLocaleString('en-AU'),tidy=(n,k)=>count(round(n/k)*k),km=m=>(m/1000).toFixed(1)+' km'
const fact=(label,value)=>'<div>'+label+'<b>'+value+'</b></div>'
const list=items=>'<ul>'+items.map(i=>'<li>'+i+'</li>').join('')+'</ul>'
const few=n=>['no pumps','one pump','two pumps','three pumps'][n]||n+' pumps'
const joined=words=>words.length<2?words.join(''):words.slice(0,-1).join(', ')+' and '+words.at(-1)

// --- What it would take --------------------------------------------------------------
// The beach goes on down under the water, so each square metre put back needs a
// column of sand from the top of the beach to the seabed. Six to ten metres is a
// working guess to check with a survey.
export const depth=[6,10]
export const hectares=gone.beach.town+gone.beach.ocean
export const refill=depth.map(d=>hectares*1e4*d)
// What one tunnel could carry: a load every five minutes, twelve hours a day.
export const skip=()=>pumpPlan('toompany').load
export const carried=skip()*12*12
// How many pumps that keeps busy while the tide comes in, twelve hours a day.
export const feeds=()=>carried/(pumpPlan('toompany').run.sand*12)
export const digs=(line=home)=>line.length*PI*cut**2/4
export const reefLength=reefRow.reduce((n,r)=>n+r.slice(1).reduce((m,p,i)=>m+hypot(p[0]-r[i][0],p[1]-r[i][1]),0),0)
// Three rows of Mallon blocks, five metres from middle to middle.
export const reefBlocks=round(reefLength/5)*3
export const first=()=>shoreSetting()
const sides={town:'the town side',ocean:'the ocean side'}

// The notes for one spacing and number of pumps, with one cap picked out.
export function shoreNotes(plan,cap,{link,sources,rules}){
 const {caps,live,lowest,line}=plan,own=line!==home,on=key=>caps.filter(c=>c.land===key).length
 const land=[on('state')&&few(on('state'))+' on state land',on('road')&&few(on('road'))+' on a public road'].filter(Boolean)
 const tight=floor(min(...caps.map(c=>c.outlet.gap))),near=round(min(...caps.map(c=>c.edge))),far=round(max(...caps.map(c=>c.edge)))
 const years=refill.map(v=>round(v/carried/365)),worst=max(gone.town.most,gone.ocean.most)
 return {
  question:'What if pumps lined the whole shore?',
  story:'One tunnel runs behind the houses and the trees, from Toompany round Amity Point to the ocean side. Pumps sit along it, each under a covered lid. Carriers drop sand at whichever pump the beach needs.',
  facts:fact('Tunnel',count(line.length)+' m')+fact('Pumps along it',caps.length)+fact('Working now',live.length)+fact('Beach they feed',km(plan.fed)),
  cap:'<div class="acData acFour">'+fact('Above the highest tide',cap.above.toFixed(1)+' m')+fact('Behind the trees’ edge',round(cap.edge)+' m')+fact('Nearest house',round(cap.house)+' m')+fact('Pipe to the beach',round(cap.outlet.length)+' m')+'</div><p><button type="button" class="acLink" data-go-pump>See pump '+cap.n+' at work, up close</button></p>'+
   '<p>'+(cap.pump?'<b>Working now.</b> It feeds about '+tidy(cap.from-cap.to,10)+' m of beach. ':'<b>Shut for now.</b> The lid sits flush with the ground and the pipe stays empty. ')+(cap.moved?'You moved it here. ':'')+(cap.land?landNames[cap.land]+'. ':'')+
   (cap.above<1.1?'This ground is low, so the lid needs a raised rim or a better spot. ':'')+'Since 2022 the trees on this side have gone back about '+pace[cap.side].toFixed(1)+' m a year. At that pace the beach gets here in about '+cap.years+' years if nothing holds it.</p>',
  more:'<h4>How much has gone?</h4><p>In red: beach that was there in August 2022 and had gone by December 2026. The sand spit off the point went with it.</p>'+
   '<div class="acData acFour">'+fact('Beach gone','about '+hectares+' hectares')+fact('Trees gone back','up to '+worst+' m')+'</div>'+
   '<p>On the town side the trees are back '+gone.town.mean+' m on average. On the ocean side they are back '+gone.ocean.mean+' m, and the water is about '+gone.ocean.water+' m closer. Measured from Sentinel-2 satellite pictures, good to about 10 m. '+link(sources.satellite,'Look for yourself')+'</p>'+
   '<h4>How much sand would it take?</h4><p>Roughly '+(refill[0]/1e6).toFixed(1)+' to '+(refill[1]/1e6).toFixed(1)+' million m³ to put that beach back, if the sand is '+depth[0]+' to '+depth[1]+' m thick from the top of the beach to the seabed. Digging this whole line gives about '+tidy(digs(line),100)+' m³, once.</p>'+
   '<p>Moving it is the easy part. One 4.5 m tunnel could carry about '+tidy(carried,10)+' m³ a day, so it would take '+years[0]+' to '+years[1]+' years. Outgoing tides also take about '+count(lostEachYear)+' m³ a year. The hard part is finding that much matching sand, from other tunnels or the banks offshore. '+link(sources.study,'Council’s 2024 study')+'</p>'+
   '<h4>What would the reef do?</h4><p>Big waves could break on it before they reach the beach, so new sand might stay longer. The six lengths drawn here add up to '+tidy(reefLength,50)+' m. Three rows of Mallon blocks would be about '+tidy(reefBlocks,10)+' blocks, or '+tidy(reefBlocks/barge.nests,5)+' barge trips. It needs wave tests first, because a reef in the wrong place can starve the next beach.</p>'+
   '<h4>Why so far back?</h4><p>The pumps sit '+near+' to '+far+' m behind today’s trees, so the beach has room to move while the pumps catch up. The tunnel keeps at least '+floor(houseOn(line).d)+' m from every house we could trace. The pipes stay '+tight+' m or more from any roof.</p>'+
   '<h4>Why so many pumps?</h4><p>Beaches change after every big storm. A survey shows which stretch is thin. Carriers then drop their sand at the nearest pump and it starts. Nothing new has to be dug.</p>'+
   '<h4>Can every pump run at once?</h4><p>Not with one tunnel. A load every five minutes feeds about '+feeds().toFixed(1)+' pumps, so they would take turns along the shore. More carriers would feed more.</p>'+
   '<h4>Whose land is it?</h4><p>'+(own?'You moved the line, so nobody has looked up whose land it crosses now. Luke’s own line keeps to state land and public roads.':'On the state’s land map: '+joined(land)+'. None sits on private land.')+'</p>'+
   '<h4>What could stop it?</h4>'+list([
    'Pump '+lowest.n+' is the lowest. Its ground is only about '+lowest.above.toFixed(1)+' m above the highest tide on the 2022 laser survey.',
    'Luke’s Amity Point pin is now at the edge of the beach. That station would have to move back to this line.',
    'Each pump needs a clearing about 14 m across and a way in for the builders. Some trees would go.',
    'Digging this close to homes means checking for settling ground, noise and groundwater first.',
    'Sand that helps one beach can smother the next. Survey both, and check turtle nesting, before pumping.'])+
   rules(['<b>The land.</b> The state, council and Quandamooka rights holders would each have a say.',
    '<b>The beach and the reef.</b> Marine park approval, coastal approval and Quandamooka agreement come before any pipe, shaft or block.'])+
   '<p class="acFine">'+(own?'You bent this line. Luke drew the first one by hand.':'Luke drew this line by hand. We smoothed it, moved it behind the houses and carried it round the point.')+' The photo is from July to September 2022, so the shore in it was redrawn to match the satellite. Every size and place is a first guess. Nothing here has been engineered or approved.</p>'}
}
// One pump as its own place, for the Sand pumps tab: the site to draw, and the words
// that only it can say.
export function pumpSpot(state,n){
 const plan=capPlan(state.gap,state.pumps,state),cap=plan.caps[min(plan.count,max(1,n))-1],{line}=plan
 const where='<h4>Where is it?</h4><p>Pump '+cap.n+' of '+plan.count+' on the green line, on '+sides[cap.side]+'. The lid is '+round(cap.edge)+' m behind the edge of the trees, '+(cap.house>400?'more than 400':round(cap.house))+' m from the nearest house we could trace and '+cap.above.toFixed(1)+' m above the highest tide.'+(cap.moved||line!==home?' You moved it here.':'')+'</p>'+
  '<p>'+(cap.pump?'It is one of the '+plan.pumps+' working now.':'It is shut for now. This is what it would do when its turn comes.')+' <button type="button" class="acLink" data-go-shore>See the whole green line</button> <button type="button" class="acLink" data-go-shore="move">Move it</button></p>'
 const sand='<p>Carriers bring it along the green line. Digging that line would leave about '+tidy(digs(line),100)+' m³ of clean sand, once. After that every pump needs a steady source of clean, matching sand. Other tunnels on the island could be one. That is the hardest question here.</p>'
 const risk=(cap.above<1.1?'This ground is only about '+cap.above.toFixed(1)+' m above the highest tide, so the lid needs a raised rim or a better spot. ':'')+'The pump needs a clearing about 14 m across and a way in for the builders. Some trees would go.'
 return {plan,cap,site:pumpSite(plan,cap.n),where,sand,risk}
}
// What a moved line needs another look at, as a short list.
function check(plan,moved){
 const r=lineReport(plan),good=(ok,text)=>'<li class="'+(ok?'acOk':'acLook')+'">'+text+'</li>'
 return '<ul class="acCheck">'+good(r.house.d>=limits.house,r.house.d<1?'It runs under a house.':'Nearest house '+round(r.house.d)+' m. We aim for '+limits.house+' m or more.')+
  good(r.bend.r>=limits.bend,'Tightest bend '+(r.bend.r>2000?'very gentle':round(r.bend.r)+' m')+'. We aim for '+limits.bend+' m or more.')+
  good(true,'It stays '+round(r.trees.d)+' m or more behind the edge of the trees.')+
  good(plan.lowest.above>=limits.above,'Pump '+plan.lowest.n+' is the lowest, '+plan.lowest.above.toFixed(1)+' m above the highest tide.')+
  (r.own?good(false,'Nobody has looked up whose land it crosses.'):'')+'</ul>'
}
// Words change as you drag. The 3D scene follows when you let go.
export function shorePanel(notes,story,{viewer,state,...tools}){
 notes.innerHTML='<div class="acData acFour" data-facts></div>'+
  '<div class="acSlide"><div class="between"><label for="acGap">How far apart are the pumps?</label><output for="acGap"></output></div><input type="range" id="acGap" min="'+spacing.min+'" max="'+spacing.max+'" step="'+spacing.step+'" value="'+state.gap+'"></div>'+
  '<div class="acSlide"><div class="between"><label for="acPumps">How many are working?</label><output for="acPumps"></output></div><input type="range" id="acPumps" min="1" max="'+pumpLimit+'" step="1" value="'+state.pumps+'"></div>'+
  '<div class="acCap" role="group" aria-label="Look at one pump"><div class="between"><button type="button" data-step="-1" aria-label="Next pump towards Toompany">←</button><b aria-live="polite"></b><button type="button" data-step="1" aria-label="Next pump towards the ocean side">→</button></div><div data-cap></div></div><p class="acFine">Pump 1 is at the Toompany end and the last one is on the ocean side. Orange pumps are working. White ones are shut, ready to take over.</p>'+
  '<div class="acMove"><h4>What if it went somewhere else?</h4><p>Slide a pump along the line, or bend the line itself. The pipes, the pumps and every scene follow.</p><div data-check></div><div class="acDo" role="group" aria-label="Move the line"><button type="button" data-do="move">Move things</button><button type="button" data-do="undo">Undo</button><button type="button" data-do="again">Back to Luke’s line</button><button type="button" data-do="link">Copy a link</button></div><p class="acFine" data-said role="status"></p></div><div data-more></div>'
 const q=s=>notes.querySelector(s),gap=q('#acGap'),pumps=q('#acPumps'),act=key=>q('[data-do='+key+']'),was=[]
 let last={line:state.line,moved:state.moved}
 function paint(){
  // Each move that arrives from the scene can be undone.
  if(state.line!==last.line||state.moved!==last.moved){was.push(last);last={line:state.line,moved:state.moved}}
  const plan=capPlan(state.gap,state.pumps,state),cap=plan.caps.find(c=>c.n===state.cap)||plan.live[floor(plan.live.length/2)];state.cap=cap.n
  const n=shoreNotes(plan,cap,tools),touched=!!state.line||Object.keys(state.moved).length>0;story(n.question,n.story)
  q('[data-facts]').innerHTML=n.facts;q('[data-cap]').innerHTML=n.cap;q('[data-more]').innerHTML=n.more
  q('[for=acGap]+output').textContent=round(plan.step)+' m · '+plan.count+' pumps';pumps.max=min(pumpLimit,plan.count);pumps.value=plan.pumps;q('[for=acPumps]+output').textContent=plan.pumps+' of '+plan.count
  gap.setAttribute('aria-valuetext','about '+round(plan.step)+' metres, '+plan.count+' pumps')
  q('.acCap b').textContent='Pump '+cap.n+' of '+plan.count
  q('[data-step="-1"]').disabled=cap.n===1;q('[data-step="1"]').disabled=cap.n===plan.count
  q('[data-check]').innerHTML=touched?check(plan):'';act('undo').hidden=!was.length;act('again').hidden=act('link').hidden=!touched;q('[data-said]').textContent=''
 }
 const redraw=()=>viewer()?.change({gap:state.gap,pumps:state.pumps,cap:state.cap,line:state.line,moved:state.moved})
 // A different spacing makes different pumps, so moved ones go back in line.
 gap.oninput=()=>{state.gap=gap.valueAsNumber;state.cap=0;state.moved={};paint()}
 pumps.oninput=()=>{state.pumps=pumps.valueAsNumber;paint()}
 gap.onchange=pumps.onchange=redraw
 q('.acCap').onclick=e=>{const b=e.target.closest('[data-step]');if(!b)return;state.cap+=Number(b.dataset.step);paint();const v=viewer();v?.choose(state.cap,v.moving?null:undefined)}
 const put=next=>{Object.assign(state,next);last={...next};paint();viewer()?.put(next)}
 q('.acMove').onclick=async e=>{
  const key=e.target.closest('[data-do]')?.dataset.do
  if(key==='move')viewer()?.move(true)
  if(key==='undo')put(was.pop())
  if(key==='again'){was.push(last);put({line:null,moved:{}})}
  if(key==='link'){
   const to=new URL(location.href);to.search=new URLSearchParams({view:'amity',phase:'shore',...Object.fromEntries(shoreLink(state))});to.hash=''
   try{await navigator.clipboard.writeText(to.href);q('[data-said]').textContent='Copied. Anyone with the link sees your line.'}catch{q('[data-said]').innerHTML='<a href="'+to.href.replace(/"/g,'')+'">This link opens your line.</a>'}
  }
 }
 paint()
 return {paint,pick(n){if(n!==state.cap){state.cap=n;paint()}}}
}
