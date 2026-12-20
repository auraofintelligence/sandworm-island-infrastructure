import {defaultRide,rideProfiles,rideKey} from './ride-motion.js'
import {maxCruise} from './pod-speed.js'

const key='sandworm.ride.v1'
const rates={accel:'Speeding up',brake:'Braking',corner:'Sideways pull on bends'}
const names={gentle:'Gentle',regular:'Regular',brisk:'Brisk',custom:'My own'}

export function rideControls(host,onChange){
 host.innerHTML=`<div class="grow-box rc-ride">
  <div id="rc-main">
   <div class="rc-line"><label for="rc-speed">Speed limit</label><strong id="rc-value"></strong></div>
   <input id="rc-speed" type="range" min="1" max="${maxCruise}" step="1">
  </div>
  <div>
   <p>Quick speeds in km/h</p><div class="rc-speeds" role="group" aria-label="Quick speeds in kilometres per hour">
    ${[20,36,60,80,100,120].map(n=>`<button type="button" data-speed="${n}" aria-label="${n} km/h">${n}</button>`).join('')}
   </div>
  </div>
  <div>
   <div class="rc-line"><b>Ride feel</b><label class="rc-save"><input type="checkbox" id="rc-remember" autocomplete="off">Remember on this browser</label></div>
   <div class="rc-profiles" role="group" aria-label="Ride feel">
    ${Object.entries(names).map(([k,name])=>`<button type="button" data-profile="${k}">${name}</button>`).join('')}
   </div>
   <p>Gentler rides take longer to reach speed and slow down more on bends.</p>
  </div>
  <div id="rc-custom" hidden>
   ${Object.entries(rates).map(([k,label])=>`<div>
    <div class="rc-line"><label for="rc-${k}">${label}</label><b id="rc-${k}-value"></b></div>
    <input type="range" id="rc-${k}" min="0.4" max="1.5" step="0.05">
   </div>`).join('')}
   <p>Lower values give a softer ride. Each number measures acceleration in metres per second squared.</p>
  </div>
  <p id="rc-error" role="status" hidden></p>
 </div>`
 const controls=new Map(Array.from(host.querySelectorAll('[id]'),item=>[item.id,item]))
 const el=k=>controls.get('rc-'+k)
 const speed=el('speed'),remember=el('remember')
 const presets=host.querySelectorAll('[data-speed]'),profiles=host.querySelectorAll('[data-profile]')
 let profile,customised
 const read=()=>({speed:speed.valueAsNumber,...(profile==='custom'?
   Object.fromEntries(Object.keys(rates).map(k=>[k,el(k).valueAsNumber])):rideProfiles[profile])})
 function render(){
  const ride=read()
  for(const k of ['speed',...Object.keys(rates)]){
   const text=k==='speed'?ride.speed+' km/h':ride[k].toFixed(2)+' m/s²'
   el(k==='speed'?'value':k+'-value').textContent=text
   el(k).setAttribute('aria-valuetext',text)
  }
  for(const b of presets)b.setAttribute('aria-pressed',Number(b.dataset.speed)===ride.speed)
  for(const b of profiles)b.setAttribute('aria-pressed',b.dataset.profile===profile)
  el('custom').hidden=profile!=='custom'
 }
 function save(){
  const error=el('error')
  error.hidden=true
  try{
   if(remember.checked)localStorage.setItem(key,JSON.stringify({profile,...read()}))
   else localStorage.removeItem(key)
  }catch{
   error.hidden=false
   error.textContent='This browser could not update your saved ride.'
   remember.checked=false
  }
 }
 function change(){
  render()
  if(remember.checked)save()
  onChange()
 }
 for(const b of presets)b.onclick=()=>{speed.value=b.dataset.speed;change()}
 for(const b of profiles)b.onclick=()=>{
  if(b.dataset.profile==='custom'&&!customised){
   for(const k of Object.keys(rates))el(k).value=rideProfiles[profile][k]
   customised=true
  }
  profile=b.dataset.profile
  change()
 }
 for(const k of ['speed',...Object.keys(rates)])el(k).oninput=change
 remember.onchange=save
 function load(ride=defaultRide,saved=false){
  profile=saved?ride.profile:'regular'
  customised=profile==='custom'
  speed.value=ride.speed
  for(const k of Object.keys(rates))el(k).value=ride[k]
  remember.checked=saved
  render()
 }
 let saved
 try{
  const data=JSON.parse(localStorage.getItem(key))
  if(data&&Object.hasOwn(names,data.profile)){
   rideKey(data)
   saved=data
  }
 }catch{} // Ignore invalid or inaccessible settings.
 load(saved,!!saved)
 return {read,reset(){const clear=remember.checked;load();if(clear)save()}}
}
