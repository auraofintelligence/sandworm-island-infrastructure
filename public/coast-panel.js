// The Through time, Reef terminal, Sand pumps and Shore line tabs of the Amity study. The 3D scenes come
// from coast-view.js. The words here use the same plans, so a changed size
// changes the sentence too. Sources sit beside the claims they support.
import {amityStudy,armLabels} from './amity-network.js'
import {terminalPlan,reefBlock,blockSizes,airAround,barge,landing,inTheWay} from './reef-terminal.js'
import {pumpPlan,lostEachYear,pumpModel} from './sand-pump.js'
import {coastSites,tides} from './coast-sites.js'
import {reefCast} from './reef-cast.js'
import {boreControl} from './bore-control.js'
import {budget,bores} from './sand-budget.js'
import {shoreSetting} from './shore-route.js'

const {round}=Math
const link=(url,text)=>'<a target="_blank" rel="noopener" href="'+url+'">'+text+'&nbsp;↗</a>'
const fact=(label,value)=>'<div>'+label+'<b>'+value+'</b></div>'
const list=items=>'<ul>'+items.map(i=>'<li>'+i+'</li>').join('')+'</ul>'
const count=n=>round(n).toLocaleString('en-AU')
export const sources={
 pump:'https://www.global.weir/globalassets/resources/product-pdfs/warman/warman-ah-pumps-brochure.pdf',
 bypass:'https://www.pumpindustry.com.au/the-nerang-sands-%E2%80%A8bypass-system',
 plan:'https://www.redland.qld.gov.au/files/assets/public/v/1/roads-and-marine/marine-facilities-permits-and-licences/amity-point-semp/amity-point-semp-central-reach/documents/shorleine-erosion-management-plan.pdf',
 crane:'https://www.offshore-mag.com/equipment-engineering/article/14300929/optilft-joins-palfinger-aker-bps-remotely-controlled-offshore-crane-initiative',
 vessel:'https://www.amsa.gov.au/vessels-operators/domestic-commercial-vessels/autonomous-vessels-australia',
 ramp:'https://publications.qld.gov.au/dataset/redland-city-council-l-plans/resource/e80c5046-d357-4d24-992c-63d56cd54dfd',
 heights:'https://spatial-img.information.qld.gov.au/arcgis/rest/services/Elevation/DEM_TimeSeries_AllUsers/ImageServer/info/iteminfo',
 study:'https://www.redland.qld.gov.au/files/assets/public/v/2/roads-and-marine/marine-facilities-permits-and-licences/amity-point-semp/amity-point-semp-northern-reach/northern-reach-amity-point-coastal-processes-assessment.pdf',
 tidal:'https://www.qld.gov.au/environment/coasts-waterways/plans/development/tidal-works',
 satellite:'https://browser.dataspace.copernicus.eu/?zoom=15&lat=-27.3905&lng=153.4535&themeId=DEFAULT-THEME&datasetId=S2_L2A_CDAS&fromTime=2026-12-15T00%3A00%3A00.000Z&toTime=2026-12-15T23%3A59%3A59.999Z&layerId=1_TRUE_COLOR',
 review:'https://www.qld.gov.au/government/engage/have-your-say'
}
const open=link(sources.review,'Comment by 5 February 2027')
// Luke's order: find what works, then list the rules it would need changed.
const rules=items=>'<h4>Which rules would need a yes?</h4><p>Design for what works first. Then ask for the changes it needs.</p>'+list([...items,'<b>Tidal works rules.</b> Queensland is reviewing them now. '+open])
// What one size of reef block means for the tunnel, the gantry and the barge.
export function blockFacts(size){
 const {tonnes,height}=reefBlock(size),air=airAround(size)
 return {facts:fact('One block',tonnes.toFixed(1)+' tonnes')+fact('Height',height.toFixed(1)+' m')+fact('Room to the tunnel wall',round(air*100)+' cm')+fact('A barge load',round(barge.nests*tonnes)+' tonnes'),
  text:'Each block is cast in one piece and rides standing up. '+(size>=blockSizes.max-.01?'This is the biggest that fits.':blockSizes.max.toFixed(1)+' m is the biggest that fits.')+' The barge’s gantry would lift '+tonnes.toFixed(1)+' tonnes at a time. The Mallon block is '+reefCast.diameter.toFixed(1)+' m across, so this is a smaller copy of it.'}
}
const words=['no','one','two','three','four','five','six','seven','eight','nine','ten']
export function terminalNotes(yard,size=blockSizes.start){
 const p=terminalPlan(yard,size),block=blockFacts(size),rocks=words[inTheWay.length]
 return {
  question:'Could the old boat ramp load a reef barge?',
  story:'A hidden lift brings whole reef blocks up from the tunnel. A barge lands on the old ramp and loads itself. The public ramp never closes.',
  html:'<div class="acData acFour">'+fact('Lift',round(p.travel)+' m')+fact('Barge',barge.length+' × '+barge.beam+' m')+fact('Blocks a trip',barge.nests)+fact('New concrete',round(p.concrete)+' m²')+'</div>'+
   '<h4>What is there today?</h4><p>A public ramp, and an older one that runs off the point between the rocks. The state owns the ramp and Redland City Council looks after it. '+link(sources.ramp,'State plan')+' Choose <b>Today</b> under the scene to see it with nothing added.</p>'+
   '<h4>How would they share it?</h4>'+list([
    '<b>The public ramp stays open.</b> The barge lands on the old one, about '+round(p.apart)+' m from the public ramp’s posts.',
    '<b>Same spot, same slope.</b> New concrete goes over the old ramp, falling 1 in '+(1/landing.fall).toFixed(1)+'. About '+rocks+' rocks and a little rubble would move.',
    '<b>No crane on the point.</b> The barge brings its own gantry. Posts hold it while it slides up and down the slope with the tide.',
    '<b>Open again after.</b> A fence rises from the ground while it works. When the barge leaves, the fence drops and the lid shuts.',
    '<b>Something for boaties.</b> A floating pontoon beside the public ramp would make it easier to launch alone.'])+
   '<h4>How big could a reef block be?</h4><div class="acSlide"><div class="between"><label for="acBlock">Size across the base</label><output for="acBlock">'+size.toFixed(1)+' m</output></div><input type="range" id="acBlock" min="'+blockSizes.min+'" max="'+blockSizes.max+'" step="'+blockSizes.step+'" value="'+size+'"></div>'+
   '<div class="acData acFour" data-block-facts>'+block.facts+'</div><p data-block-says>'+block.text+'</p>'+
   '<h4>What could stop it?</h4>'+list([
    'The gravel is only about '+(p.ground-tides.highest).toFixed(1)+' m above the highest tide on the laser survey. The lid would have to seal like a ship’s hatch.',
    'The bank can slump. Council’s plan says slides start about 10 m down. This shaft goes about '+round(p.travel)+' m down, and it is about '+round(p.shorewards)+' m from the water. Drill and test the ground first. '+link(sources.plan+'#page=12','Council plan'),
    'A king tide or a big swell would mean waiting. The posts hold the barge from the lowest tide to an ordinary high one.',
    'Lifting without a driver on a moving deck is new. Cranes that unload boats on their own are still being proven on Norwegian oil platforms. '+link(sources.crane,'Crane trial')])+
   rules(['<b>The ramp.</b> New concrete, posts and a pontoon would need a yes from the state and the council.',
    '<b>The barge.</b> A crewless vessel needs its own approval from the maritime safety authority. '+link(sources.vessel,'AMSA'),
    '<b>The reef site.</b> Marine park approval, seabed surveys and Quandamooka agreement come before any block goes in.'])+
   '<p class="acFine">The ground comes from the state’s 2022 laser survey. '+link(sources.heights,'State heights')+' That map fills deeper water with older soundings, so the seabed needs a fresh survey. Rocks, posts and slabs were traced from the 2022 aerial photo. Sizes of new things are first guesses. Nothing here has been engineered or approved.</p>'}
}
// `spot` is a pump on the shore line, from pumpSpot() in shore-panel.js. It brings its
// own site, and its own words about where it stands and where its sand comes from.
export function pumpNotes(T,key,yard,spot){
 const p=pumpPlan(spot?.site||key,yard),{run}=p,left=budget(bores.start,amityStudy(T,yard).metres).left,point=key==='point'
 return {
  question:'What if the sand came up from below?',
  story:'Electric carriers bring clean sand through the tunnel. Seawater turns it into slurry, and a pump sends it to the beach as the tide comes in.',
  html:'<div class="acData acFour">'+fact('Sand moved',round(run.sand)+' m³ an hour')+fact('Pump motor',p.motor+' kW')+fact('Pipe to the beach',round(p.outlet.length)+' m')+fact('Carrier loads',round(p.loads)+' an hour')+'</div>'+
   // Both beaches have moved since the photo. The distances were measured the same
   // way as the shore line's, from the same satellite pictures.
   (spot?spot.where:'<p class="acHub"><b>The beach has moved.</b> This photo is from 2022. '+(point?'Then the lid was about 30 m behind the trees. By December 2026 the trees had gone back past it, and the pipe’s end would be in the water.':'Then the lid was about 19 m behind the trees. By December 2026 it was about 9 m, and further along the trees had gone back up to 56 m.')+' <button type="button" class="acLink" data-go-shore>See the shore line instead</button></p>')+
   (point?'<h4>Why does the pipe go west?</h4><p>The front of the point faces the surf. The west side is more sheltered, and waves there push sand along the beach towards the houses and Toompany. The pipe runs '+round(p.outlet.length)+' m under the trees and the sand to reach it. '+link(sources.study,'Council’s 2024 study, page 31')+'</p><p>None of this is fixed. The tunnel could bend, and the lid could sit somewhere better.</p>':'')+
   '<h4>How big is the job?</h4><p>A 2024 council study estimated that outgoing tides take about '+count(lostEachYear)+' m³ of sand a year from this shore. One pump this size could move that in about '+p.hours.toFixed(1)+' hours a day, if it had the sand.</p>'+
   '<h4>How big is the pump?</h4><p>About the size of the slurry pumps mines use: '+pumpModel.long.toFixed(1)+' m long and '+pumpModel.tonnes+' tonnes, plus a '+p.motor+' kW motor. '+link(sources.pump,'Maker’s sizes')+' The mix of sand and seawater weighs '+(run.density/1000).toFixed(2)+' tonnes a cubic metre. The pump would lift '+round(run.flow)+' m³ of it an hour, '+round(run.lift)+' m up and then along the pipe.</p>'+
   '<p>The Gold Coast bypass works the same way. Sand and water drop into a funnel, and a 710 kW pump at its foot pushes them 1.4 km. '+link(sources.bypass,'See how')+' Our sums give about the right size for that pump too.</p>'+
   '<h4>Where would the sand come from?</h4>'+(spot?spot.sand:'<p>Digging the Amity tunnels would leave about '+count(round(left/100)*100)+' m³ of clean sand, once. After that the pump needs a steady source of clean, matching sand. Other tunnels on the island could be one. That is the hardest question here.</p><div id="acPumpBore"></div>'+
   (point?'<p>When the beach at the point is wide, as it was in 2022, the pipe could also run backwards and collect sand for Toompany. That needs its own study.</p>':'<p>Amity Point could sometimes help. When its beach is wide, a pump there could collect sand and send it here through the tunnels.</p>'))+
   '<h4>Has this been done?</h4><p>The Gold Coast and Tweed both pump sand to beaches past a river mouth. <button type="button" class="acLink" data-go-coast="spit">See The Spit</button> <button type="button" class="acLink" data-go-coast="tweed">See the Tweed</button></p>'+
   '<h4>What could stop it?</h4>'+list([
    spot?spot.risk:point?'The beach has already reached this lid. It would have to move back along the tunnel, to where the shore line crosses.':'The beach is close to this lid already. Moving it back along the tunnel would buy time.',
    'A 2022 planning report did not recommend adding sand here, on cost. Cheaper sand and new surveys would have to change that answer.',
    'Sand wears pumps out. Each one needs a spare beside it and new parts often.',
    'Sand that helps one beach can starve or smother the next. Survey both, and check turtle nesting, before pumping.'])+
   rules(['<b>The sand.</b> The state owns sand under tidal water. Taking any needs an allocation. '+link(sources.tidal,'Tidal works'),
    '<b>The beach.</b> Marine park approval, coastal approval and Quandamooka agreement come before any pipe or shaft.'])+
   '<p class="acFine">Pump sums assume 0.2 mm sand, a '+round(run.pipe*1000)+' mm pipe and 15% sand by volume. Tide and drift arrows are a sketch. '+(spot?'Ground heights are from the state’s 2022 laser survey. The photo is from 2022, with the shore redrawn to match the December 2026 satellite.':'Heights are estimated from the photo.')+'</p>'}
}
const onLine=key=>/^pump-\d+$/.test(key)
// `onSite` hears which pump is open. `onShore` and `onPump` switch between the shore
// line and one of its pumps. Both tabs share one shore line, with whatever has been moved.
export function attachCoastWorks(T,{box,notes,story,online,site='toompany',ramp='upgrade',onCoast=()=>{},onShore=()=>{},onPump=()=>{},onSite=()=>{}}){
 const shore=shoreSetting(new URLSearchParams(location.search))
 let viewer,kind,from,panel,past,block=blockSizes.start,loading=0,said=0,here=Object.hasOwn(coastSites,site)&&site!=='reef'||onLine(site)?site:'toompany'
 async function words(){
  const mine=++said;panel=null;notes.onclick=null
  if(kind==='history'){
   const made=await import('./history-panel.js');if(kind!=='history')return
   past??=made.first(new URLSearchParams(location.search));panel=made.historyPanel(notes,story,{viewer:()=>viewer,state:past,link});return
  }
  if(kind==='shore'){
   // The shore line's survey is a big file, so it loads with its tab.
   const made=await import('./shore-panel.js');if(kind!=='shore')return
   panel=made.shorePanel(notes,story,{viewer:()=>viewer,state:shore,link,sources,rules});return
  }
  let spot
  if(kind==='pumps'&&onLine(here)){
   const made=await import('./shore-panel.js');if(mine!==said)return
   spot=made.pumpSpot(shore,Number(here.slice(5)));here='pump-'+(shore.cap=spot.cap.n)
  }
  const n=kind==='terminal'?terminalNotes(from,block):pumpNotes(T,here,from,spot);story(n.question,n.story);notes.innerHTML=n.html
  if(kind==='pumps')onSite(here)
  if(kind==='pumps'&&!spot)boreControl(notes.querySelector('#acPumpBore'),()=>({metres:[amityStudy(T,from).metres],show:'carry'}))
 }
 // Words change as you drag. The 3D scene follows.
 notes.addEventListener('input',e=>{
  if(e.target.id!=='acBlock')return
  block=e.target.valueAsNumber;const n=blockFacts(block);notes.querySelector('[for=acBlock]+output').textContent=block.toFixed(1)+' m'
  notes.querySelector('[data-block-facts]').innerHTML=n.facts;notes.querySelector('[data-block-says]').textContent=n.text;viewer?.setBlock?.(block)
 })
 // On a phone the window is one long page, so a button in the words goes back up to
 // the picture it changes.
 notes.addEventListener('click',e=>{if(e.target.closest('button,[data-chart] [data-year]'))notes.closest('.acBody')?.scrollTo({top:0,behavior:'smooth'})})
 notes.addEventListener('click',e=>{const b=e.target.closest('[data-go-coast]');if(b)onCoast(b.dataset.goCoast);const s=e.target.closest('[data-go-shore]');if(s)onShore(s.dataset.goShore==='move');if(e.target.closest('[data-go-pump]'))onPump('pump-'+shore.cap)})
 return {
  async open(next,yard,pick,move=false){
   const swap=pick&&pick!==here;if(swap)here=pick
   const same=viewer&&kind===next,moved=from!==yard;kind=next;from=yard
   // The shore line and the old maps are the same from either yard, so they stay put.
   if(same&&(kind==='shore'||kind==='history')){if(move)viewer.move?.(true);return}
   const ready=words()
   if(same){if(moved)viewer.open(yard);else if(swap)viewer.site?.(here);return}
   viewer?.dispose();viewer=null;const mine=++loading
   box.innerHTML='<p class="y3Wait" role="status">Loading the 3D scene…</p>'
   try{
    if(next==='history'){
     const {historyViewer}=await import('./history-view.js');await ready;if(mine!==loading)return
     const made=await historyViewer(T,box,{online,...past,onStop:s=>panel?.show?.(s),onMode:m=>{past.mode=m},onLines:on=>{past.lines=on;panel?.press?.()}});if(mine!==loading){made.dispose();return}
     viewer=made;return
    }
    const {terminalViewer,pumpViewer,shoreViewer}=await import('./coast-view.js');await ready;if(mine!==loading)return
    const made=next==='terminal'?await terminalViewer(T,box,{yard,online,mode:ramp==='today'?ramp:'upgrade',size:block,onMode:next=>{ramp=next}}):next==='shore'?await shoreViewer(T,box,{online,...shore,moving:move,onCap:n=>panel?.pick(n),onMove:next=>{Object.assign(shore,next);panel?.paint?.()}}):await pumpViewer(T,box,{yard,online,site:here,shore,onSite:key=>{here=key;words()}})
    if(mine!==loading){made.dispose();return}
    viewer=made
   }catch(error){console.error(error);if(mine!==loading)return
    if(next==='history')box.innerHTML=(await import('./history-panel.js')).flatOriginals()
    else box.innerHTML='<p class="y3Wait">This 3D scene needs WebGL. The notes beside it cover the same plan.</p>'}
  },
  stop(){viewer?.stop()},get viewer(){return viewer}
 }
}
