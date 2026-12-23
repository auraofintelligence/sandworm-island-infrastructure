// The featured build. Change it here, then run node scripts/reading-map.mjs.
// Home, the site map, the menu, the island journey and the command centre
// all read this record, so one edit moves every placement together.
export const newBuild={
 title:'Amity Erosion Control',version:'V0.1',date:'2026-12-23',
 href:'tunnel-studio.html?view=amity',stop:'amity',scene:'amity-coast',
 image:'images/amity-erosion-control.webp',width:1200,height:900,
 alt:'Satellite view of Amity Point with storm waves in mint and possible sand movement along the beach in gold',
 text:'See where the sand could go. Compare pumps, reef blocks and yard sites.',
 note:'Independent concept · Not approved works',credit:'Sentinel-2 2025 · EOxCloudless'
}
export const buildDate=({date})=>new Date(date+'T00:00:00Z').toLocaleDateString('en-AU',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'})
export function buildCard(b=newBuild,{href=b.href,place='',lazy=true}={}){
 return '<a class="newBuild '+place+'" href="'+href+'"><img src="'+b.image+'" width="'+b.width+'" height="'+b.height+'" alt="'+b.alt+'"'+(lazy?' loading="lazy"':' fetchpriority="high"')+'>'+
  '<small class="nbCredit">'+b.credit+'</small><span class="nbText"><span class="nbFlag">New build · <time datetime="'+b.date+'">'+buildDate(b)+'</time></span>'+
  '<strong>'+b.title+' '+b.version+'</strong><span>'+b.text+'</span><small>'+b.note+'</small><b class="nbGo">Open the build →</b></span></a>'
}
