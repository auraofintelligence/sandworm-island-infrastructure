import {atlas} from './amity-atlas.js'
import {amityStudy,armLabels} from './amity-network.js'
import {layouts,sportsLegend,clubSize} from './amity-layout.js'
import {planYard,firstDrives} from './amity-yard.js'
import {launcher,degrees} from './yard-launcher.js'
import {local} from './tunnel-plan.js?v=offshore'
import {reefCast,attachCast} from './reef-cast.js'

const metres=n=>Math.round(n).toLocaleString('en-AU')+' m'
const size=reefCast.diameter.toFixed(2)+' m'
const notes={
 reef:'Could a small barge collect reef blocks here? The Mallon cast spans '+size+' and cannot pass whole through a 2 m bore. Compare casting near the landing with surface delivery.',
 toompany:'What if a sand pump served Toompany? Check local sand size, outlet access and whether the next beach would lose sand.',
 point:'What if a pump delivered sand near Amity Point? Compare surveys before and after storms to see where the sand went.',
 sports:'What if the reserve had its own stop? The line reaches the proposed Sandy Sports site. A club and a passenger connection would each need their own approval.',
 transfer:'What if materials could change lines here? Check vertical clearance, loading space and how to keep passenger operations separate.'
}
export function attachAmity(T,online,yard,tie){
 const $=id=>document.getElementById(id),dialog=$('amityStudy')
 const buttons=key=>Array.from(dialog.querySelectorAll('[data-'+key+']'))
 const params=new URLSearchParams(location.search)
 const views=buttons('phase-view').map(b=>b.dataset.phaseView)
 let phase=views.includes(params.get('phase'))?params.get('phase'):'routes'
 let activeDraft,first=firstDrives.includes(params.get('arm'))?params.get('arm'):'point'
 let yardView=['table','levels','ground'].includes(params.get('inspect'))?params.get('inspect'):'plant'
 let study,chosen=first,split=false,disposeReef,renderRock,armour,coast
 let mode=['ebb','flood','storm','spit','tweed','amity','jumpinpin','jumpEbb','jumpFlood','north','south'].includes(params.get('sand'))?params.get('sand'):'drift'
 let cast=Math.max(0,['mallon','wedge','boulder','tile'].indexOf(params.get('cast')))
 const map=atlas($('amityAtlas'),online,text=>$('amityAerial').textContent=text)
 const set=(id,text)=>{$(id).textContent=text}
 const press=(key,value)=>buttons(key).forEach(b=>b.setAttribute('aria-pressed',b.getAttribute('data-'+key)===String(value)))
 function story(question,body){
  set('acQuestion',question);set('acStory',body);$('acStory').hidden=!body
 }
 function editLink(){
  $('acEdit').href='tunnel-studio.html?'+new URLSearchParams({view:'amity-line',yard,tie,arm:chosen})
 }
 function highlight(key){
  chosen=key
  if(firstDrives.includes(key))first=key
  press('ac-arm',key)
  const {length}=study.routes.find(t=>t.amity===key)
  set('acInfo',notes[key])
  const trial=$('acTrial')
  trial.hidden=key==='sports'||key==='transfer'
  trial.href='spoil.html?'+new URLSearchParams({arm:key,metres:Math.round(length),yard})+'#amity-haul'
  trial.textContent='Test hauling sand over '+metres(length)+' ↗'
  map(study,phase,key)
  editLink()
 }
 function routes(){
  story('What if one yard served three coastal sites?',(yard==='reserve'?'Start at the south end of the recreation reserve.':'Start at the centre of the mapped Claytons lot.')+' One line branches to two pump sites and a reef landing. The green branch reaches the proposed Sandy Sports stop.')
  press('tie',tie)
  const transfer=study.routes.find(t=>t.amity==='transfer')
  set('acTie',transfer?'Allow about '+metres(transfer.length)+' for a transfer at the '+(tie==='bend'?'bend':'campground')+'. The dashed orange Flinders loop stays in place.':'The dashed orange Flinders loop stays separate. A crossing on the map does not connect the tunnels.')
  set('acTotal',(study.metres/1000).toFixed(2)+' km')
  $('acArms').replaceChildren(...study.routes.map(t=>{
   const b=document.createElement('button'),n=document.createElement('span')
   b.dataset.acArm=t.amity
   b.style.setProperty('--arm',t.colour)
   b.textContent=armLabels[t.amity];n.textContent=metres(t.length);b.append(n)
   b.onclick=()=>highlight(t.amity)
   return b
  }))
  highlight(chosen)
 }
 const machine=launcher(state=>map(study,phase,chosen,state))
 const help={
  plant:'Gold marks the first drive and the belt to the wash plant. The other tunnel lines are dashed.',
  ground:'Gold outlines the mapped lot. Blue marks water, white marks roads. The grey spur is proposed.',
  levels:'Blue is lower ground and orange is higher. Colours compare heights within this lot. The grid is 5 m.',
  table:'Turn clockwise from north. Pick a line to lock on, or slide to test a new direction. The plant stays put.'
 }
 const selectView=value=>{
  yardView=value;press('yard-view',value);set('acViewHelp',help[value]);machine.view(value)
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
    story('Where would the first dig start?',(live?'Your Studio route. ':'Original sketch. ')+(axis?'The '+armLabels[arm]+' drive starts at '+degrees(axis.bearing)+' clockwise from north.':'Check the origin and direction.'))
    set('acCheck',issues.length?'Launch on hold · '+issues.join(', '):'Model fit only · '+layout.options+' of '+layout.tested+' layouts clear the mapped constraints.')
    $('acCheck').toggleAttribute('data-blocked',!!issues.length)
    set('acFitNote','Changing the first dig redesigns the plant. Turning the launcher above only changes its aim.')
    const {access,evidence,reliefSource}=site
    const text=(x,n=1)=>Number.isFinite(x)?x.toFixed(n):'unknown'
    const link=(url,title)=>'<a target="_blank" rel="noopener" href="'+url+'">'+title+' ↗</a>'
    $('acAssessment').innerHTML=parts?
     '<h4>Ground and access</h4><p>'+site.spec.lot+' · '+text(site.lotArea/10000,2)+' ha in this mapped piece. '+evidence.land+'</p>'+
     '<div class="acData"><div>Height range across works<b>'+text(ground.range)+' m</b></div><div>Average fall<b>'+text(ground.slopePct)+'% '+(ground.downhillDeg==null?'':'to '+Math.round(ground.downhillDeg)+'°')+'</b></div></div>'+
     '<p>The launch bed spans '+text(stats.range,2)+' m of ground height across '+stats.count+' grid points. The whole parcel section spans '+text(site.lotStats.range)+' m.</p>'+
     '<p>'+access.road+' · '+metres(layout.roadMetres)+' to the turn centre. '+access.note+' Test a '+2*parts.turn.radius+' m turning circle with the actual vehicles.</p>'+
     '<p>'+evidence.water+' The nearest modelled works are about '+metres(layout.creek)+' from the mapped water line. This is not a surveyed setback.</p>'+
     '<h4>How would the yard run?</h4><p>A '+2*parts.table.radius+' m turntable holds the '+site.spec.pit+' m launch bed. Stop the feed before turning. Lock onto a tunnel, then test the lift and ring conveyor before restarting.</p>'+
     '<p>Excavated sand would travel back to the lift, around the ring and along a fixed '+layout.reach+' m belt to '+layout.lines+(reserve?' wash lines':' wash line')+'. Sort it into '+layout.bays+' bays and return water to the washer. Keep whole reef blocks on the surface.</p>'+
     '<p class="acFine">We test both sides of the bed and two belt lengths. Clear layouts with a shorter belt come first, then those with less height variation. The tunnel starts at '+axis.level+' m relative to mean sea level. Survey the ground datum, water table, road turns and clearances. The lifting system and rotation still need engineering tests. No site approval is assumed.</p>'+
     '<p class="acFine">'+link(reliefSource.url,'Geoscience Australia · 5 m terrain')+' · '+link(reliefSource.licence,'CC BY 4.0')+' · '+link(evidence.url,evidence.source)+' · '+link(evidence.report,'Creek study')+' · © State of Queensland cadastre</p>':
     '<p>Choose an attached tunnel with a measurable first metre.</p>'
   }
   machine.bind(layout,routes,armLabels,restore?'plant':yardView)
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
   set('acSize','About '+size+' across the base. This block is wider than the 2 m trial bore. How would it reach a barge?')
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
    coast=coastView($('acCoast'),key=>{
     $('acBypass').querySelector('[data-drift="'+key+'"]').click()
     $('acNotes').scrollTop=0
    })
   }
  }
  drawCoast()
 }
 function render(reset=true){
  machine.stop()
  if(phase==='sports'&&yard!=='reserve')phase='yard'
  if(study?.yard!==yard||study.tie!==tie)study=amityStudy(T,yard,tie)
  if(chosen==='transfer'&&tie==='separate')chosen='point'
  press('yard',yard);press('phase-view',phase)
  dialog.querySelector('[data-phase-view="sports"]').hidden=yard!=='reserve'
  const isCast=phase==='casts',isDrift=phase==='coast',isRoutes=phase==='routes'
  $('acCasts').hidden=$('acShapes').hidden=!isCast
  $('amityAtlas').hidden=dialog.querySelector('.acCredit').hidden=isCast||isDrift
  $('acCoast').hidden=$('acBypass').hidden=$('acMapTools').hidden=$('acSource').hidden=!isDrift
  $('acRoutes').hidden=!isRoutes;$('acPlan').hidden=isRoutes||isCast||isDrift
  set('acStatus',isDrift?'Coastal evidence':isCast?'Model study':phase==='sports'?'Club · Unapproved':'What if? · Unapproved')
  $('amityAtlas').setAttribute('aria-label',({routes:'One proposed line with three coastal branches and a link to Sandy Sports',yard:'Proposed yard with numbered equipment and circulation',sports:'Possible club layout with a proposed stop',restore:'Outline of the former yard'})[phase]||'Amity')
  editLink()
  if(isRoutes)routes()
  else if(isCast)casts()
  else if(isDrift)drift()
  else plan()
  if(reset)$('acNotes').scrollTop=0
 }
 for(const b of buttons('yard'))b.onclick=()=>{yard=b.dataset.yard;render()}
 for(const b of buttons('phase-view'))b.onclick=()=>{phase=b.dataset.phaseView;render()}
 for(const b of buttons('tie'))b.onclick=()=>{tie=b.dataset.tie;chosen=tie==='separate'?'point':'transfer';render(false)}
 for(const b of buttons('ac-cast'))b.onclick=()=>{cast=Number(b.dataset.acCast);casts()}
 for(const b of buttons('download'))b.onclick=()=>armour?.downloadSTL(cast-1,b.dataset.download)
 $('acSolid').onclick=()=>{split=false;casts()}
 $('acSplit').onclick=()=>{split=true;casts()}
 $('closeAmity').onclick=()=>dialog.close()
 dialog.addEventListener('close',machine.stop)
 return {open(routes=[],active){
  const source=routes.find(t=>t.amity===active&&firstDrives.includes(active))||routes.find(t=>firstDrives.includes(t.amity))
  if(source?.anchors?.length){
   const p=source.anchors[0]
   const dist=k=>{const [x,z]=local(layouts[k].centre);return Math.hypot(x-p.x,z-p.z)}
   yard=dist('claytons')<dist('reserve')?'claytons':'reserve'
   activeDraft={yard,routes}
   first=source.amity
  }else activeDraft=null
  dialog.showModal();render()
 }}
}
