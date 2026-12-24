// The tunnel size slider in the Amity window. It shows how much sand each size
// gives, uses and can carry. Every tab shares one size from sand-budget.js.
import {bores,boreNow,setBore,onBore,boreSketch,budget,boreSize,carriedEachDay,needEachDay,skipLoad,every,hoursHauling,islandMetres} from './sand-budget.js'
import {lostEachYear} from './sand-pump.js'

const {round}=Math
export const tidy=n=>{const k=n>=1e6?1e5:n>=1e5?1e4:n>=1e4?100:n>=1000?50:n>=100?10:1,v=round(n/k)*k;return v>=1e6?(v/1e6).toFixed(1)+' million':v.toLocaleString('en-AU')}
const cubic=list=>list.map(tidy).filter((v,i,a)=>a.indexOf(v)===i).join(' or ')+' m³'
const fact=(label,value)=>'<div>'+label+'<b>'+value+'</b></div>'
const span=months=>months<1?'about '+Math.max(1,round(months*4.35))+' weeks':months<23.5?'about '+(round(months)===1?'a month':round(months)+' months'):'about '+(months/12).toFixed(months<120?1:0)+' years'
// `metres` is a list, so two yards can sit side by side. `show` is dig or carry.
export function boreFacts(size,{metres=[1000],show='dig'}={}){
 const all=metres.map(m=>budget(size,m)),day=carriedEachDay(size),times=day/needEachDay
 const lasts=all.map(a=>span(a.months)).filter((v,i,a)=>a.indexOf(v)===i).join(' or '),island=budget(size,islandMetres)
 if(show==='carry')return {facts:fact('One carrier load',skipLoad(size).toFixed(1)+' m³')+fact('Could carry a day',tidy(day)+' m³')+fact('Amity loses a day','about '+tidy(needEachDay)+' m³')+fact('Digging leaves',cubic(all.map(a=>a.left))),
  text:times>=1?'A tunnel this size could carry '+times.toFixed(times<10?1:0)+' times what the outgoing tides take. The hard part is finding the sand.':'Too small to keep up on its own. A tunnel this size could carry about '+round(100*times)+'% of what the outgoing tides take.'}
 return {facts:fact('Sand dug',cubic(all.map(a=>a.dug)))+fact('Cast into the walls',cubic(all.map(a=>a.walls)))+fact('Left for the beach',cubic(all.map(a=>a.left)))+fact('Replaces lost sand for',lasts),
  text:'Digging these tunnels would leave enough clean sand to replace what the outgoing tides take for '+lasts+', once. Digging every line on the island map would leave about '+tidy(island.left)+' m³.'}
}
export function boreControl(host,options=()=>({})){
 const id=host.id+'Size'
 host.classList.add('acBore')
 host.innerHTML='<div class="between"><label for="'+id+'">How big is the tunnel?</label><output for="'+id+'"></output></div>'+
  '<div class="acBoreRow"><div class="acBorePic"></div><div><input type="range" id="'+id+'" min="'+bores.min+'" max="'+bores.max+'" step="'+bores.step+'"><p class="acBoreIn"></p></div></div>'+
  '<div class="acData acFour"></div><p class="acBoreSay"></p><p class="acFine"></p>'
 const q=s=>host.querySelector(s),slider=q('input')
 function draw(){
  const size=boreNow(),o=options(),{facts,text}=boreFacts(size,o)
  slider.value=size;q('output').textContent=size.toFixed(1)+' m';slider.setAttribute('aria-valuetext',size.toFixed(1)+' metres across')
  q('.acBorePic').innerHTML=boreSketch(size)
  q('.acBoreIn').textContent=boreSize(size).inner.toFixed(1)+' m clear inside.'+(size===bores.start?' The same machine as the rest of the island.':' The 3D scenes stay at '+bores.start+' m.')
  q('.acData').innerHTML=facts;q('.acBoreSay').textContent=text
  q('.acFine').textContent=o.show==='carry'?'Assumes a carrier load every '+every+' minutes for '+hoursHauling+' hours a day. Council’s study estimated '+lostEachYear.toLocaleString('en-AU')+' m³ lost a year.':
   'Sand measured in the ground. Assumes a tenth washes out as fines. The beach would only take sand that matches it.'
 }
 slider.oninput=()=>setBore(slider.valueAsNumber)
 const off=onBore(()=>host.isConnected?draw():off());draw()
 return {draw,off}
}
