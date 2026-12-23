import {pumpStory} from './amity-pumps.js'

// Sources describe conditions at specific sites and times. The arrows compare
// directions. Neither their size nor their number is a transport measurement.
const plan='https://www.redland.qld.gov.au/files/assets/public/v/1/roads-and-marine/marine-facilities-permits-and-licences/amity-point-semp/amity-point-semp-central-reach/documents/shorleine-erosion-management-plan.pdf'
const waves='https://www.frontiersin.org/journals/marine-science/articles/10.3389/fmars.2022.832193/full'
const inlet='https://research-repository.griffith.edu.au/bitstreams/1c26a520-0dd3-43e8-b6db-b19cd667149d/download#page=29'
const study='https://research-repository.griffith.edu.au/server/api/core/bitstreams/721fc513-251e-59de-bfad-55c397acda2e/content#page=6'
const modes={
 drift:['Coast',47,'Sand usually moves north along the open coast. Waves from the north-east can reverse that drift on exposed beaches. Around Point Lookout, some sand turns west along Flinders Beach towards Amity.'],
 north:['SE swell',47,'Waves arriving from the south-east break at an angle and can push sand north along Main Beach. Strong southerly swells are common in winter.'],
 south:['NE swell',47,'Waves arriving from the north-east can drive sand south on east-facing beaches. On the north shore of Straddie the same swell can push sand west towards Amity.'],
 amity:['Amity',46,'The pale sandbars mark the edges of Rainbow Channel. The tide runs both ways in this channel. Choose Tide in or Tide out to follow one phase at a time.'],
 ebb:['Tide out',46,'The outgoing tide carries sand north along Rainbow Channel towards South Passage Bar. In the council model, the strongest current ran along the Amity shore.'],
 flood:['Tide in',46,'The incoming tide flows south through the same Rainbow Channel. In the council model, the strongest current shifted to the western bank.'],
 jumpinpin:['Jumpinpin',null,'This inlet separates North and South Stradbroke. Tides can carry loose sand both into the bay and back to sea. Choose Tide in or Tide out to follow the water through Jumpinpin.'],
 jumpEbb:['Tide out',null,'At Jumpinpin, the outgoing tide runs from the bay towards the ocean. It can carry sand through the narrow mouth and onto the outer bars.'],
 jumpFlood:['Tide in',null,'At Jumpinpin, the incoming tide runs from the ocean into the bay. It can carry loose sand across the bars and through the inlet. Channels shift as the bars move.'],
 storm:['Storm',74,'Sand builds a narrow spit at the eastern end of Amity Beach. Storm waves from the north-east can sweep that sand onto the beach. As the spit regrows, erosion can shift along the shore.']
}
const offshore=['drift','north','south']
const channel=['jumpinpin','jumpEbb','jumpFlood']
const tideKey={jumpEbb:'ebb',jumpFlood:'flood'}

// NSW / Queensland Tweed Sand Bypassing, May 2023 to April 2024, Table 4.
// Each figure is sand pumped to Snapper Rocks East. Dredging is in Table 5.
export const tweedPumped=[35478,23324,32493,22418,44687,39147,37414,14328,29653,38262,49535,42896]
const total=tweedPumped.reduce((n,v)=>n+v,0)
// A proposed one-off placement at the campground, not an annual rate.
const compartments=[['North',800],['Middle',1700],['South',2500]]
const campground=compartments.reduce((n,[,v])=>n+v,0)
const gcwa='https://gcwa.qld.gov.au/wp-content/uploads/2022/06/Sand-Bypass-System-Brochure-V2.pdf#page=4'
const peak=Math.max(...tweedPumped)
const volume=n=>n.toLocaleString('en-AU')+' m³'
const month=i=>new Date(Date.UTC(2023,4+i,1)).toLocaleDateString('en-AU',{month:'short',year:'numeric',timeZone:'UTC'})
const source=(url,title)=>`<a href="${url}" target="_blank" rel="noopener">${title}&nbsp;↗</a>`

export function attachBypass(root,onMode,initial='drift'){
 root.innerHTML=`
  <div class="acModes" role="group" aria-label="Sand movement at Amity">
   ${['drift','ebb','flood','storm'].map(key=>`<button type="button" data-drift="${key}">${modes[key][0]}</button>`).join('')}
  </div>
  <div class="acModes" role="group" aria-label="Explore from south to north">
   <button type="button" data-drift="tweed">Tweed</button>
   <button type="button" data-drift="spit">The Spit</button>
   <button type="button" data-drift="jumpinpin">Jumpinpin</button>
   <button type="button" data-drift="amity">Amity</button>
  </div>
  <div class="acModes acWaves" role="group" aria-label="Compare waves arriving from different directions">
   <button type="button" data-swell="drift">Both ways</button>
   <button type="button" data-swell="north">SE swell</button>
   <button type="button" data-swell="south">NE swell</button>
  </div>
  <div data-study="coast">
  <p role="status" class="acDrift"></p>
  <p class="acFine acFlowKey"></p>
  </div>
  <div data-study="spit">${pumpStory('spit')}</div>
  <div data-study="tweed">
  ${pumpStory('tweed')}
  <div class="acBars" aria-hidden="true">${tweedPumped.map(v=>`<span style="height:${100*v/peak}%"></span>`).join('')}</div>
  <input type="range" min="0" max="11" step="1" value="0" aria-label="Tweed pump deliveries by month">
  <div class="between acFine"><span>May 2023</span><span>Apr 2024</span></div>
  <div class="between acSum"><b></b><strong></strong></div>
  <p>Over those 12 months, the pumps sent <b>${volume(total)}</b> to Snapper Rocks East and <b>0 m³</b> directly to Kirra. Dredges delivered another 259,527 m³ separately.</p>
  <p class="acFine">${source('https://www.tweedsandbypass.nsw.gov.au/__data/assets/pdf_file/2025/april/CA25_TSB_EMR_May_2023-April_2024.pdf#page=14','Tweed report · Tables 4 and 5')}</p>
  <p class="acFine">The two systems may move some of the same sand. Adding their totals would risk counting it twice.</p>
  </div>
  <p class="acFine" id="acDirections">Drag to explore. Pinch or use + and − to zoom. Arrow keys pan the map.</p>
  <div class="acSources">The satellite mosaic combines dates and tides. Aerial dates vary. <a href="qsat-credits.txt">Imagery credits</a><br>
  EOxCloudless <a href="https://cloudless.eox.at/" target="_blank" rel="noopener">https://cloudless.eox.at</a> by <a href="https://eox.at/" target="_blank" rel="noopener">EOX IT Services GmbH</a> (Contains modified Copernicus Sentinel data 2025) · ${source('https://creativecommons.org/licenses/by-nc-sa/4.0/','CC BY-NC-SA 4.0')}</div>
  <div data-study="local">
  <h4>How much sand did Amity plan for?</h4>
  <p>The ${source('https://www.redland.qld.gov.au/files/assets/public/v/1/roads-and-marine/marine-facilities-permits-and-licences/amity-point-semp/amity-point-semp-central-reach/documents/shorleine-erosion-management-plan.pdf#page=8','2019 Amity plan')} proposed about <b>${volume(campground)}</b> for three sections of the campground beach.</p>
  <div class="acCompartments">${compartments.map(([name,v])=>`<div style="flex:${v}"><b>${name}</b>${v.toLocaleString('en-AU')}</div>`).join('')}</div>
  <p class="acFine">Volumes in cubic metres (m³). One cubic metre fills a box one metre on each side. The two proposed pump sites need their own surveys.</p>
  <p>At ${source(gcwa,'250–400 m³ of sand per operating hour')}, the campground volume would take <b>${campground/400}–${campground/250} pumping hours</b> at The Spit. That comparison excludes setup, downtime and spreading the sand.</p>
  </div>
  <h4>What should we measure at Amity?</h4>
  <p>Compare beach and seabed surveys at both proposed outlets and the next stretch of beach. Measure currents on both tides and repeat after storms. Track how much compatible sand stays in place before choosing a pump size.</p>`
 const buttons=root.querySelectorAll('[data-drift]')
 const story=root.querySelector('.acDrift'),legend=root.querySelector('.acFlowKey')
 const waveGroup=root.querySelector('.acWaves'),waveButtons=root.querySelectorAll('[data-swell]')
 let current
 function show(key){
  current=key
  const coast=Object.hasOwn(modes,key),pin=channel.includes(key)
  const selected=offshore.includes(key)?'drift':(tideKey[key]||key)
  for(const b of buttons){
   const id=b.dataset.drift
   b.setAttribute('aria-pressed',String(id===selected||pin&&id==='jumpinpin'))
   if(id==='ebb'||id==='flood')b.setAttribute('aria-label',modes[id][0]+' at '+(pin?'Jumpinpin':'Amity'))
  }
  waveGroup.hidden=!offshore.includes(key)
  for(const b of waveButtons)b.setAttribute('aria-pressed',String(b.dataset.swell===key))
  for(const section of root.querySelectorAll('[data-study]')){
   const id=section.dataset.study
   section.hidden=id==='local'?key==='tweed':id!==(coast?'coast':key)
  }
  if(coast){
   const [,page,text]=modes[key]
   story.innerHTML=text+' '+(pin?source(inlet,'Inlet study'):source(plan+'#page='+page,'Council study'))
   if(offshore.includes(key)){
    const guide=key==='drift'?'<b style="color:#ffcf60">Gold ↑</b> and <b style="color:#ff8979">coral ↓</b> show drift under different wave conditions.':'Mint arrows show incoming waves. '+(key==='north'?'Gold':'Coral and gold')+' arrows show possible sand drift.'
    legend.innerHTML=guide+' A low-pressure system can change wave height and direction. Spring is often calmer, but drift can reverse in any season. Arrow size does not measure volume. '+source(waves,'Gold Coast wave study')+'<br>How much Gold Coast sand reaches Amity and how long it takes remain unknown.'
   }else if(key==='storm'){
    legend.innerHTML='Mint shows waves. Gold shows where sand may move along Amity Beach.'
   }else{
    const both=key==='jumpinpin'||key==='amity'
    legend.innerHTML='Mint shows tidal flow. Gold arrows show where loose sand could travel. '+(both?'The arrows show opposite phases of the tide. ':'')+'The path is illustrative. Flow strength varies across the channel.'+(pin?' '+source(study,'Tide observations'):'')
   }
  }
 }
 function select(key){
  show(key)
  onMode(key)
 }
 for(const b of buttons)b.onclick=()=>{
  const id=b.dataset.drift
  select(channel.includes(current)&&id==='ebb'?'jumpEbb':channel.includes(current)&&id==='flood'?'jumpFlood':id)
 }
 for(const b of waveButtons)b.onclick=()=>select(b.dataset.swell)
 show(initial)
 const slider=root.querySelector('input'),bars=root.querySelectorAll('.acBars span')
 const date=root.querySelector('.acSum b'),amount=root.querySelector('.acSum strong')
 slider.oninput=()=>{
  const i=slider.valueAsNumber
  bars.forEach((bar,j)=>bar.toggleAttribute('data-current',i===j))
  date.textContent=month(i)
  amount.textContent=volume(tweedPumped[i])
  slider.setAttribute('aria-valuetext',date.textContent+', '+amount.textContent)
 }
 slider.oninput()
}
