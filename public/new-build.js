// The featured build. Change it here, then run node scripts/reading-map.mjs.
// Home, the site map, the menu, the island journey and the command centre
// all read this record, so one edit moves every placement together.
// `parts` belong to the featured build. `tools` are other new things: add one line
// there and it shows on the home page, the site map, every menu, the search and
// the island journey, beside the `line` it belongs to or the whole island.
export const newBuild={
 title:'Amity Erosion Control',version:'V0.1',date:'2026-12-23',
 href:'tunnel-studio.html?view=amity',stop:'amity',scene:'amity-history',
 image:'images/amity-erosion-control.webp',width:1200,height:900,
 alt:'Satellite view of Amity Point with storm waves in mint and possible sand movement along the beach in gold',
 text:'See how far the sea has come since 1886. Run pumps along the shore, load a reef barge and compare yard sites in 3D.',
 note:'Independent concept · Not approved works',credit:'Sentinel-2 2025 · EOxCloudless',
 // Quick ways into the parts people ask about most. `name` is the menu label
 // and `find` holds extra words for the search box.
 parts:[
  {title:'Through time',name:'Amity through time',find:'old maps history 1886 1936 1953 1980 lost streets lots race track horse racecourse pilot station jetty Swing Basin aerial photos timeline erosion Welsby 3D',text:'Old maps and photos since 1886, and the streets that went under',href:'tunnel-studio.html?view=amity&phase=history',image:'images/amity-through-time.webp',alt:'Amity Point today in 3D, with the lots of the first town survey drawn in pink where the sea now is'},
  {title:'Shore line',name:'Amity shore line',find:'green line caps funnel hopper lid pumps Toompany Amity Point ocean side Flinders Beach erosion satellite beach gone reef sand 3D',text:'Pumps along 2 km of shore, and how much beach has gone since 2022',href:'tunnel-studio.html?view=amity&phase=shore',image:'images/amity-shore-line.webp',alt:'3D idea for a green tunnel line behind the trees with pumps along the beach, and the beach lost since 2022 in red'},
  {title:'Reef terminal',name:'Amity reef terminal',find:'reef loading station barge gantry crane lift old boat ramp today pontoon mooring module blocks Amity 3D',text:'The real boat ramp, and a barge that lands and loads itself',href:'tunnel-studio.html?view=amity&phase=terminal',image:'images/amity-reef-terminal.webp',alt:'3D idea for a barge on the old Amity boat ramp, lifting reef blocks aboard with its own gantry'},
  {title:'Sand pumps',name:'Amity sand pumps',find:'Toompany Amity Point pump room funnel hopper slurry beach nourishment outlet pipe tide erosion 3D',text:'From the tunnel to the beach',href:'tunnel-studio.html?view=amity&phase=pumps',image:'images/amity-sand-pump.webp',alt:'3D cutaway of a sand pump under the trees with pipes running to the beach'}],
 tools:[
  {title:'Heights',go:'See how high the island is',name:'Heights and flat ground',find:'elevation contour level slope hill dune terrain how high LiDAR survey yard size site headquarters HQ',text:'How high the island is, and where a big yard would fit',href:'tunnel-studio.html?start=straddie&layer=heights',image:'images/island-heights.webp',alt:'Map of the island by height, with ground flat enough for a yard in green'},
  {title:'Concrete plant',go:'Concrete plant in 3D',line:'North link',name:'Industry Court · Concrete plant in 3D',find:'Stradcrete cement silo trucks sand gravel bays wheel loader launch depot today',text:'The working yard at Industry Court, as it is today',href:'tunnel-studio.html?start=straddie&service=yards&yard=depot',image:'images/concrete-plant.webp',alt:'3D model of the concrete plant with its silo, sand bays, sheds and trucks'},
  {title:'Bus depot',go:'Bus depot in 3D',line:'North link',name:'Bus depot in 3D',find:'buses workshop East Coast Road alternative launch site today',text:'The buses and workshop beside East Coast Road, as they are today',href:'tunnel-studio.html?start=straddie&service=yards&yard=bus',image:'images/bus-depot.webp',alt:'3D model of the bus depot with five parked buses and the workshop'}],
 // Two more buttons for the menu.
 more:[{title:'Compare yards',href:'tunnel-studio.html?view=amity&phase=yard'},{title:'Who could pay?',href:'business.html#partner'}]
}
export const buildDate=({date})=>new Date(date+'T00:00:00Z').toLocaleDateString('en-AU',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'})
export function buildCard(b=newBuild,{href=b.href,place='',lazy=true}={}){
 return '<a class="newBuild '+place+'" href="'+href+'"><img src="'+b.image+'" width="'+b.width+'" height="'+b.height+'" alt="'+b.alt+'"'+(lazy?' loading="lazy"':' fetchpriority="high"')+'>'+
  '<small class="nbCredit">'+b.credit+'</small><span class="nbText"><span class="nbFlag">New build · <time datetime="'+b.date+'">'+buildDate(b)+'</time></span>'+
  '<strong>'+b.title+' '+b.version+'</strong><span>'+b.text+'</span><small>'+b.note+'</small><b class="nbGo">Open the build →</b></span></a>'
}
// Buttons under the card in every menu. They hide while someone searches.
export function buildMenu(b=newBuild){
 return '<div class="menuParts" role="group" aria-label="Inside '+b.title+'">'+[...b.parts,...b.more].map(p=>'<a href="'+p.href.replaceAll('&','&amp;')+'">'+p.title+'</a>').join('')+'</div>'
}
const link=p=>p.href.replaceAll('&','&amp;')
// The other new things, in a slimmer row. The menu has them as a line of links.
export function buildTools(b=newBuild){
 return '<nav class="nbTools" aria-label="Also new"><h2>Also new</h2><div>'+b.tools.map(t=>'<a href="'+link(t)+'"><img src="'+t.image+'" width="1200" height="900" loading="lazy" alt="'+t.alt+'"><span><strong>'+t.title+'</strong><small>'+t.text+'</small></span></a>').join('')+'</div></nav>'
}
export function toolMenu(b=newBuild){
 return '<div class="menuTools" role="group" aria-label="Also new"><span>Also new</span>'+b.tools.map(t=>'<a href="'+link(t)+'">'+t.title+'</a>').join('')+'</div>'
}
// Links under the journey's map, for one line or for the whole island.
export const toolLinks=(line,b=newBuild)=>b.tools.filter(t=>t.line===line).map(t=>'<a href="'+link(t)+'">'+t.go+' →</a>').join(' ')
export function buildParts(b=newBuild){
 return '<nav class="nbParts" aria-label="Inside '+b.title+'">'+b.parts.map(p=>'<a href="'+p.href.replaceAll('&','&amp;')+'"><img src="'+p.image+'" width="1200" height="900" loading="lazy" alt="'+p.alt+'"><span><strong>'+p.title+'</strong><small>'+p.text+' · 3D</small></span></a>').join('')+'</nav>'
}
