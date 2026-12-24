import {atlas} from './amity-atlas.js'
import {amityStudy,armLabels,yardNames} from './amity-network.js'
import {hubNotes,caution} from './amity-hubs.js'
import {castingRate} from './segment-plant.js'
import {layouts,sportsLegend,clubSize} from './amity-layout.js'
import {planYard,firstDrives,bore} from './amity-yard.js'
import {boreControl} from './bore-control.js'
import {launcher,degrees,indexes} from './yard-launcher.js'
import {local} from './tunnel-plan.js'
import {reefCast,attachCast} from './reef-cast.js'
import {attachCoastWorks} from './coast-panel.js'
import {shoreName,shoreColour,length as shoreLength} from './shore-route.js'

// Tabs that open a 3D coast scene from coast-panel.js.
const coastTabs=['history','terminal','pumps','shore']
const metres=n=>Math.round(n).toLocaleString('en-AU')+' m'
const size=reefCast.diameter.toFixed(2)+' m'
const notes={
 reef:'A small lift beside the boat ramp could bring whole reef blocks up. A barge would land on the old ramp and load itself.',
 toompany:'A pump could bring sand up from the tunnel and send it to the beach beside the rock wall. Check local sand size and whether the next beach would lose sand.',
 point:'A pump could feed the beach that carries sand west towards town. Compare surveys before and after storms to see where the sand went.',
 shore:'One tunnel behind the houses, from Toompany round Amity Point to the ocean side. Pumps sit along it, each under a covered lid with a funnel below the road, ready where the beach needs sand. Red marks beach that has gone since August 2022. The blue dots are a row of reef, drawn as an idea.',
 sports:'What if the reserve had its own stop? The line reaches the proposed Sandy Sports site. A club and a passenger connection would each need their own approval.',
 transfer:'What if materials could change lines here? Check vertical clearance, loading space and how to keep passenger operations separate.'
}
export function attachAmity(T,online,yard,tie){
 const $=id=>document.getElementById(id),dialog=$('amityStudy')
 const buttons=key=>Array.from(dialog.querySelectorAll('[data-'+key+']'))
 const params=new URLSearchParams(location.search)
 const views=buttons('phase-view').map(b=>b.dataset.phaseView)
 let phase=views.includes(params.get('phase'))?params.get('phase'):'routes'
 // Both yards are options for the same stations, so routes open side by side.
 let both=params.get('yard')==='both'||!params.has('yard')
 let activeDraft,first=firstDrives.includes(params.get('arm'))?params.get('arm'):'point'
 // 3D is the yard. The flat drawings stay as references for checking it.
 const inspect=params.get('inspect')
 let yardView=['levels','ground','plant'].includes(inspect)?inspect:'3d'
 let scene3d,loading3d,wanted
 let study,chosen=first,split=false,disposeReef,renderRock,armour,coast
 let mode=['ebb','flood','storm','spit','tweed','amity','jumpinpin','jumpEbb','jumpFlood','north','south'].includes(params.get('sand'))?params.get('sand'):'drift'
 let cast=Math.max(0,['mallon','wedge','boulder','tile'].indexOf(params.get('cast')))
 const map=atlas($('acFlat'),online,text=>$('amityAerial').textContent=text)
 const set=(id,text)=>{$(id).textContent=text}
 const press=(key,value)=>buttons(key).forEach(b=>b.setAttribute('aria-pressed',b.getAttribute('data-'+key)===String(value)))
 function story(question,body){
  set('acQuestion',question);set('acStory',body);$('acStory').hidden=!body
 }
 let pumpSite=null,moving=false
 const works=attachCoastWorks(T,{box:$('acWorks3d'),notes:$('acWorks'),story,online,site:params.get('site')||'toompany',ramp:params.get('ramp'),
  onCoast(key){mode=key;phase='coast';render();coastPick(key)},onShore(move){phase='shore';moving=move;render()},onPump(key){pumpSite=key;phase='pumps';render()},
  // A pump on the green line is the same from either yard.
  onSite(key){if(phase==='pumps')for(const b of buttons('yard'))b.hidden=key.startsWith('pump-')}})
 const coastPick=key=>$('acBypass').querySelector('[data-drift="'+key+'"]')?.click()
 let sand,lengths=[]
 const compare=()=>both&&phase==='routes'?amityStudy(T,yard==='claytons'?'reserve':'claytons',tie):null
 function editLink(){
  $('acEdit').href='tunnel-studio.html?'+new URLSearchParams({view:'amity-line',yard,tie,arm:chosen==='shore'?first:chosen})
 }
 function highlight(key){
  chosen=key
  if(firstDrives.includes(key))first=key
  press('ac-arm',key)
  const shore=key==='shore',{length}=shore?{length:shoreLength}:study.routes.find(t=>t.amity===key)
  set('acInfo',notes[key])
  const trial=$('acTrial')
  trial.hidden=shore||key==='sports'||key==='transfer'
  trial.href='spoil.html?'+new URLSearchParams({arm:key,metres:Math.round(length),yard})+'#amity-haul'
  trial.textContent='Test hauling sand over '+metres(length)+' ↗'
  map(study,phase,key,undefined,compare())
  const go=$('acGo'),tab=key==='reef'?'terminal':key==='toompany'||key==='point'?'pumps':shore?'shore':''
  go.hidden=!tab;go.textContent=shore?'See the shore line in 3D →':key==='reef'?'See the reef terminal in 3D →':'See this sand pump in 3D →'
  go.onclick=()=>{if(tab==='pumps')pumpSite=key;phase=tab;render()}
  editLink()
 }
 function routes(){
  const other=compare()
  story(other?'Which yard could serve the coast?':'What if '+yardNames[yard]+' served three coastal sites?','Two sand pump sites, a reef block landing and a stop at Sandy Sports Amity. Every station connects to either yard. Compare one, the other or both. The green line is one more option: pumps all along the shore. Red marks beach that has gone since August 2022.')
  set('acHubNote',hubNotes[other?'both':yard]+' '+caution)
  press('tie',tie)
  const transfer=study.routes.find(t=>t.amity==='transfer')
  set('acTie',transfer?'Allow about '+metres(transfer.length)+' for a transfer at the '+(tie==='bend'?'bend':'campground')+'. The dashed orange Flinders loop stays in place.':'The dashed orange Flinders loop stays separate. A crossing on the map does not connect the tunnels.')
  const both=[study,other].filter(Boolean);lengths=both.map(s=>s.metres);set('acTotal',both.map(s=>(s.metres/1000).toFixed(2)).join(' or ')+' km')
  sand??=boreControl($('acRouteBore'),()=>({metres:lengths}));sand.draw()
  $('acArms').replaceChildren(...study.routes.map(t=>{
   const b=document.createElement('button'),n=document.createElement('span')
   b.dataset.acArm=t.amity
   b.style.setProperty('--arm',t.colour)
   b.textContent=armLabels[t.amity];n.textContent=[t,other?.routes.find(r=>r.amity===t.amity)].filter(Boolean).map(r=>metres(r.length)).join(' or ');b.append(n)
   b.onclick=()=>highlight(t.amity)
   return b
  }))
  $('acShore').onclick=()=>highlight('shore')
  highlight(chosen)
 }
 const machine=launcher(state=>map(study,phase,chosen,state))
 const help={
  '3d':'Drag to turn it. Pick a station to aim the deck, then play the launch.',
  plant:'Gold marks the first drive and the belt to the wash plant. The other tunnel lines are dashed.',
  ground:'Gold outlines the mapped lot. Blue marks water, white marks roads. The grey spur is proposed.',
  levels:'Blue is lower ground and orange is higher. Colours compare heights within this lot. The grid is 5 m.',
  table:'Turn clockwise from north. Pick a line to lock on, or slide to test a new direction. The plant stays put.'
 }
 const selectView=value=>{
  yardView=value;press('yard-view',value);set('acViewHelp',help[value])
  const solid=value==='3d'&&phase==='yard'
  $('acYard3d').hidden=!solid;$('acFlat').hidden=solid
  $('acStations').hidden=!solid;dialog.querySelector('.acDeck').hidden=solid
  if(solid)model();else{scene3d?.stop();machine.view(value)}
 }
 function stations(key){
  for(const b of $('acStations').children)b.setAttribute('aria-pressed',b.dataset.station===key)
 }
 async function model(){
  const {plan,routes,arm}=wanted
  const targets=indexes(plan,routes)
  $('acStations').replaceChildren(...targets.map(({key,bearing,route})=>{
   const b=document.createElement('button');b.type='button';b.dataset.station=key;b.style.setProperty('--arm',route.colour)
   b.textContent=armLabels[key]+' · '+degrees(bearing)
   b.onclick=()=>{scene3d?.pick(key);stations(key)}
   return b
  }));stations(arm)
  try{
   loading3d??=import('./amity-yard-view.js')
   const {yardViewer}=await loading3d
   if(yardView!=='3d'||phase!=='yard')return
   if(!scene3d){
    scene3d=yardViewer(T,$('acYard3d'),{names:armLabels,onPick:stations,online})
    if(inspect==='table')scene3d.choose('cut')
   }
   scene3d.show(wanted.plan,wanted.routes,wanted.arm)
  }catch(error){
   console.error(error);loading3d=scene3d=null
   selectView('plant');set('acViewHelp','The 3D yard needs WebGL. This plan shows the same layout.')
  }
 }
 for(const b of buttons('yard-view'))b.onclick=()=>selectView(b.dataset.yardView)
 $('acFirst').onchange=()=>{first=$('acFirst').value;plan()}
 function plan(){
  const reserve=yard==='reserve',club=phase==='sports',restore=phase==='restore'
  const live=activeDraft?.yard===yard
  const routes=live?activeDraft.routes:study.routes
  $('acWork').hidden=club||restore
  $('acLegend').hidden=!club
  $('acArea').hidden=!club
  $('acLimit').hidden=!club&&!restore
  if(club){
   story('What if the community wanted a sports club?','After restoration, could a club share the reserve with existing sport? Sandy Sports and the proposed stop both need approval.')
   set('acArea',clubSize.width+' × '+clubSize.height+' m · possible club')
   $('acLegend').replaceChildren(...sportsLegend.map(item=>{
    const li=document.createElement('li');li.textContent=item;return li
   }))
   set('acLimit','This separate study would need its own access and environmental review.')
   map(study,phase,chosen)
  }else{
   const available=firstDrives.filter(k=>routes.some(t=>t.amity===k))
   const arm=available.includes(first)?first:available[0]
   $('acFirst').replaceChildren(...available.map(k=>new Option(armLabels[k],k)))
   $('acFirst').value=arm||''
   const layout=planYard({...study,routes},arm)
   const {site,axis,parts,stats,ground,issues}=layout
   if(restore){
    story('After the last drive',reserve?'What if the ground could return to community use?':'Could the grounds later support Living Well for Longer? The Diocese would need to agree separately.')
    set('acLimit','The dashed outlines show what would come out. Check for contamination, restore drainage and replant with local guidance.')
   }else{
    set('acYardNote',hubNotes[yard]+' '+caution)
    story('Where would the first dig start?',(live?'Your Studio route. ':'Original sketch. ')+(axis?'The '+armLabels[arm]+' drive starts at '+degrees(layout.drive.bearing)+' clockwise from north.'+(layout.feed===arm?'':' The plant stays lined up with '+armLabels[layout.feed]+', where it fits this site, and the deck turns the rest of the way.'):'Check the origin and direction.'))
    set('acCheck',issues.length?'Launch on hold · '+issues.join(', '):'Model fit only · '+layout.options+' of '+layout.tested+' layouts clear the mapped constraints.')
    $('acCheck').toggleAttribute('data-blocked',!!issues.length)
    set('acFitNote','Changing the first dig redesigns the plant. Turning the launcher above only changes its aim.')
    const {access,evidence,reliefSource}=site
    const {rings,metres:day,sets,cure}=castingRate(bore,layout.banks)
    const castingText='Wall segments would be cast here from washed sand. '+sets+' sets of moulds curing for '+cure+' hours could make about '+rings+' rings a day, enough for roughly '+Math.round(day)+' m of tunnel. Stacks of three go by trolley to the crane, down the lift, then in to the machine on an electric carrier.'
    const text=(x,n=1)=>Number.isFinite(x)?x.toFixed(n):'unknown'
    const link=(url,title)=>'<a target="_blank" rel="noopener" href="'+url+'">'+title+' ↗</a>'
    $('acAssessment').innerHTML=parts?
     '<h4>Ground and access</h4><p>'+site.spec.lot+' · '+text(site.lotArea/10000,2)+' ha in this mapped piece. '+evidence.land+'</p>'+
     '<div class="acData"><div>Height range across works<b>'+text(ground.range)+' m</b></div><div>Average fall<b>'+text(ground.slopePct)+'% '+(ground.downhillDeg==null?'':'to '+Math.round(ground.downhillDeg)+'°')+'</b></div></div>'+
     '<p>The lift spans '+text(stats.range,2)+' m of ground height across '+stats.count+' grid points. The whole parcel section spans '+text(site.lotStats.range)+' m.</p>'+
     '<p>'+access.road+' · '+metres(layout.roadMetres)+' to the turn centre. '+access.note+' Test a '+2*parts.turn.radius+' m turning circle with the actual vehicles.</p>'+
     '<p>'+evidence.water+' The plant stays about '+metres(layout.plantCreek)+' from the mapped creek line. '+(reserve?'Everything sits inside the planning area Luke marked, outlined in green on the Site view. ':'')+'That is a design aim, not an approved setback. Check the '+link('https://www.redland.qld.gov.au/download/downloads/id/3032/fact_sheet_-_waterway_corridors_and_wetlands_overlay.pdf','council waterway and wetland overlay')+' and the vegetation rules before going further.</p>'+
     '<h4>How would the yard run?</h4><p>A lift '+2*parts.table.radius+' m across lowers the machine about '+Math.round(layout.elevation-axis.level)+' m on a turning deck. It points at a station, locks and drives straight in. The same lift then serves the next tunnel. Shaft walls, groundwater and the lift itself all need engineering.</p>'+
     '<p>'+castingText+'</p><p>Sand would leave along the tunnel roof, drop past the deck and ride up a bucket elevator. A fixed '+layout.reach+' m belt would feed '+layout.lines+(reserve?' wash lines':' wash line')+'. Sort it into '+layout.bays+' bays and return water to the washer. Whole reef blocks would ride out through the tunnel on the same carriers.</p>'+
     '<p class="acFine">We test both sides of the bed and two belt lengths. Clear layouts with a shorter belt come first, then those with less height variation. The tunnel starts at '+axis.level+' m relative to mean sea level. Survey the ground datum, water table, road turns and clearances. The lifting system and rotation still need engineering tests. No site approval is assumed.</p>'+
     '<p class="acFine">'+link(reliefSource.url,'Geoscience Australia · 5 m terrain')+' · '+link(reliefSource.licence,'CC BY 4.0')+' · '+link(evidence.url,evidence.source)+' · '+link(evidence.report,'Creek study')+' · © State of Queensland cadastre</p>':
     '<p>Choose an attached tunnel with a measurable first metre.</p>'
   }
   wanted={plan:layout,routes,arm}
   machine.bind(layout,routes,armLabels,restore||yardView==='3d'?'plant':yardView)
   if(!restore)selectView(yardView)
  }
  const related=$('acRelated')
  related.textContent=reserve?'Explore the Sandy Sports proposal ↗':'Explore Living Well for Longer ↗'
  related.href=reserve?'https://sandysportsclub.com/':'https://auraofintelligence.github.io/Anglican-Diocese-82-Claytons-Amity/'
 }
 async function casts(){
  press('ac-cast',cast)
  $('acReef').hidden=cast!==0;$('acRock').hidden=cast===0
  $('acMould').hidden=!cast;$('acDutch').hidden=cast!==3;$('acDubai').hidden=cast!==1&&cast!==2
  if(!cast){
   story('Could the Mallon reef block also act as an anchor?','Turn the original two rings and six ribs. A tidal power anchor would need separate tests for pull, fatigue and sand washing out beneath it.')
   set('acSize','About '+size+' across the base. A copy up to 3.4 m across rides whole through the 4.5 m tunnel. Open Reef terminal to try the sizes.')
   disposeReef??=attachCast($('acReef'),T)
   return
  }
  armour??=await import('./armour-cast.js')
  if(phase!=='casts'||!cast)return
  const m=armour.armourCasts[cast-1]
  story(m.name+' · casting trial','Could we make different shapes in the same yard? Compare these small models before testing waves, lift points and placement. None has been rated for coastal use.')
  set('acSize','Full size · '+m.width+' m wide × '+m.depth+' m deep × '+m.height+' m high. About '+(m.massKg/1000).toFixed(2)+' tonnes at an assumed 2,400 kg per cubic metre.')
  $('acSolid').setAttribute('aria-pressed',!split);$('acSplit').setAttribute('aria-pressed',split)
  renderRock??=armour.attachArmour($('acRock'))
  renderRock(cast-1,split)
 }
 function drawCoast(reset=false){
  if(!coast||phase!=='coast'||!$('acCoast').clientWidth)return
  $('acCoast').setAttribute('aria-label',({spit:'Pumping sand under the Gold Coast Seaway to South Stradbroke',tweed:'Pumping from Letitia Spit to Snapper Rocks East with coastal drift towards Kirra'})[mode]||$('acBypass').querySelector('.acDrift').textContent)
  coast(mode,reset)
 }
 new ResizeObserver(()=>drawCoast()).observe($('acCoast'))
 async function drift(){
  story('Where does the sand go?','')
  if(!coast){
   const [{coastView},{attachBypass}]=await Promise.all([import('./amity-coast.js'),import('./amity-bypass.js')])
   if(!coast){
    attachBypass($('acBypass'),value=>{mode=value;drawCoast(true)},mode)
    coast=coastView($('acCoastMap'),key=>{
     $('acBypass').querySelector('[data-drift="'+key+'"]').click()
     $('acNotes').scrollTop=0
    })
   }
  }
  drawCoast()
 }
 function render(reset=true){
  // A new tab starts at its picture, even if a phone was scrolled down in the words.
  if(reset)dialog.querySelector('.acBody').scrollTop=0
  machine.stop();works.stop()
  if(phase==='sports'&&yard!=='reserve')phase='yard'
  if(study?.yard!==yard||study.tie!==tie)study=amityStudy(T,yard,tie)
  if(chosen==='transfer'&&tie==='separate')chosen='point'
  press('yard',compare()?'both':yard);press('phase-view',phase)
  // On a narrow screen the tabs scroll sideways, so keep the open one in view.
  dialog.querySelector('.acViews [aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'})
  dialog.querySelector('[data-phase-view="sports"]').hidden=yard!=='reserve'
  const isCast=phase==='casts',isDrift=phase==='coast',isRoutes=phase==='routes',isWorks=coastTabs.includes(phase)
  $('acCasts').hidden=$('acShapes').hidden=!isCast
  $('acFlat').hidden=isCast||isDrift||isWorks
  $('acWorks').hidden=$('acWorks3d').hidden=!isWorks
  $('acCoastMap').hidden=$('acBypass').hidden=!isDrift
  $('acYard3d').hidden=true;scene3d?.stop()
  $('acRoutes').hidden=!isRoutes;$('acPlan').hidden=isRoutes||isCast||isDrift||isWorks
  set('acStatus',isDrift?'Coastal evidence':phase==='history'?'Real maps and photos':isWorks?'Idea to test':isCast?'Model study':phase==='sports'?'Club · Unapproved':'What if? · Unapproved')
  $('amityAtlas').setAttribute('aria-label',({routes:'One proposed line with three coastal branches and a link to Sandy Sports',yard:'Proposed yard with numbered equipment and circulation',sports:'Possible club layout with a proposed stop',restore:'Outline of the former yard'})[phase]||'Amity')
  const shore=$('acShore');shore.style.setProperty('--arm',shoreColour);shore.firstChild.textContent=shoreName;shore.lastChild.textContent=metres(shoreLength)
  editLink()
  // Old maps have no tunnel to edit. They and the shore line are the same from either yard.
  $('acEdit').hidden=$('acEdit').nextElementSibling.hidden=dialog.querySelector('.acFlags b').hidden=phase==='history'
  for(const b of buttons('yard'))b.hidden=phase==='history'||phase==='shore'
  if(isRoutes)routes()
  else if(isCast)casts()
  else if(isDrift)drift()
  else if(isWorks){works.open(phase,yard,pumpSite,moving);pumpSite=null;moving=false}
  else plan()
  if(reset)$('acNotes').scrollTop=0
 }
 for(const b of buttons('yard'))b.onclick=()=>{
  both=b.dataset.yard==='both'
  if(both){yard='claytons';phase='routes'}else yard=b.dataset.yard
  render()
 }
 for(const b of buttons('phase-view'))b.onclick=()=>{phase=b.dataset.phaseView;render()}
 for(const b of buttons('tie'))b.onclick=()=>{tie=b.dataset.tie;chosen=tie==='separate'?'point':'transfer';render(false)}
 for(const b of buttons('ac-cast'))b.onclick=()=>{cast=Number(b.dataset.acCast);casts()}
 for(const b of buttons('download'))b.onclick=()=>armour?.downloadSTL(cast-1,b.dataset.download)
 $('acSolid').onclick=()=>{split=false;casts()}
 $('acSplit').onclick=()=>{split=true;casts()}
 $('closeAmity').onclick=()=>dialog.close()
 dialog.addEventListener('close',()=>{machine.stop();scene3d?.stop();works.stop()})
 return {open(routes=[],active){
  const source=routes.find(t=>t.amity===active&&firstDrives.includes(active))||routes.find(t=>firstDrives.includes(t.amity))
  if(source?.anchors?.length){
   const p=source.anchors[0]
   const dist=k=>{const [x,z]=local(layouts[k].centre);return Math.hypot(x-p.x,z-p.z)}
   yard=dist('claytons')<dist('reserve')?'claytons':'reserve'
   activeDraft={yard,routes}
   first=source.amity;both=false
  }else activeDraft=null
  dialog.showModal();render()
 }}
}
