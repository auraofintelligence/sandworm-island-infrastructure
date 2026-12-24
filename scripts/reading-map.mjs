import {cast} from '../public/digger-cast.js'
import {readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {routes,journeys} from '../public/reading-routes.js'
import {pages} from '../public/page-directory.js'
import {newBuild,buildDate,buildCard,buildMenu,buildParts,buildTools,toolMenu} from '../public/new-build.js'
const luke='https://strangebuttrue.xyz',mine='<a href="'+luke+'" target="_blank" rel="noopener" style="white-space:nowrap">strangebuttrue.xyz ↗</a>'
const labels=new Map(pages.map(p=>[p.href.split('.')[0],p.title]))
const sprites=['gumpi','smbi','wet-sand','lateral','aquaculture','spoil','solar-paving','resilience','materials','sensorium','mobility','workforce','economics','pathway','ownership','gumpi-terminal']
const title=id=>labels.get(id).replaceAll('&','&amp;')
const link=id=>{
 if(id==='licence')return '<a href="licence.html" rel="license">Licence</a><a href="'+luke+'" target="_blank" rel="noopener">strangebuttrue.xyz ↗</a>'
 const i=sprites.indexOf(id)
 return '<a href="'+id+'.html">'+(i<0?'':'<span class="isle i'+i+'" aria-hidden="true"></span>')+title(id)+'</a>'
}
const alt={ferry:'Proposed ferry hall',build:'Tunnel workshop',bay:'Satellite view of the Bay Islands',sand:'Oyster habitat',energy:'Station energy storage',community:'Community design discussion'}
const homeSizes={ferry:[1672,941],build:[1716,917],bay:[506,506],sand:[506,506],energy:[1536,1024],community:[1800,1350]}
// Home page cards open the island journey. On the site map they jump to a chapter.
const cards=(home=false)=>routes.map(({id,image,title,reason,stop})=>{
 const src=home&&id==='bay'?'images/smbi-qsat.webp':image
 const [width,height]=homeSizes[id]
 const attributes=home?'width="'+width+'" height="'+height+'"':'loading="lazy"'
 return '<a href="'+(home?'island-tour.html#'+stop:'#'+id)+'"><img alt="'+alt[id]+'" src="'+src+'" '+attributes+'><span><strong>'+title+'</strong>'+reason+'</span></a>'
}).join('\n')
const shortcuts=[["ferry","tunnel-studio.html?view=moreton","Build a Mulgumpin network"],["build","sources.html#permits","Check rights and permits"],["ferry","mobility.html#peak","Grow the eight island lines"],["ferry","mobility.html#traffic","Test ferries, buses and pods"],["build","tunnel-studio.html?start=straddie&service=stages","Test the Dunwich build"],["build","materials.html#lab","Test a geopolymer mix"],["sand","spoil.html#amity","Explore Amity Point"],["sand","tunnel-studio.html?view=amity&phase=yard","Amity yard"],["sand","tunnel-studio.html?view=amity&phase=yard&inspect=table","Amity launch turntable"],["sand","tunnel-studio.html?view=amity&phase=coast","Amity coastal flows"],...newBuild.parts.map(p=>["sand",p.href,p.name]),["community","business.html#partner","Partner funding"],["community","workforce.html#maker-lab","Print a prototype"],["community","business.html#machine-cost","Estimate fabrication costs"]]
const chapters=routes.map(({id,title,reason,image,story,tools})=>
 '<section class="mapChapter" id="'+id+'"><div><img src="'+image+'" alt="'+alt[id]+'" loading="lazy"><h2>'+title+'</h2><p>'+reason+'</p><a href="#top">↑ All routes</a></div><div><h3>Read in order</h3><ol>'+
 story.map(name=>'<li>'+link(name)+'</li>').join('')+'</ol></div><div><h3>Watch the process</h3>'+
 journeys.filter(j=>j.route===id).map(j=>'<a href="command-centre.html#scene/'+j.ids[0]+'">'+j.title+' · '+j.ids.length+' scenes →</a>').join('')+
 '<h3>Tools and studies</h3>'+[...shortcuts,...newBuild.tools.map(t=>['build',t.href,t.name])].filter(([route])=>route===id).map(([,href,text])=>'<a href="'+href.replaceAll('&','&amp;')+'">'+text+' →</a>').join('')+tools.map(link).join('')+'</div></section>').join('\n')
const files=new Set(routes.flatMap(r=>[...r.story,...r.tools]))
const extra=pages.map(p=>p.href.split('.')[0]).filter(id=>!files.has(id)&&id!=='site-map')
const roster=cast.map(c=>'<button type="button" data-digger="'+c.id+'" aria-pressed="false"><img src="images/diggers/'+c.id+'.webp" aria-hidden="true" alt="'+c.species+'" loading="lazy">'+c.name+'</button>').join('')
const invite='<a class="crewInvite" href="#diggers"><img src="images/diggers/sandy.webp" alt="Sandy the giant beachworm" aria-hidden="true" width="54" height="54">Meet the six diggers →</a>'
const guide='<section id="diggers" aria-label="Meet the diggers" hidden><div class="dgBar"><h2>Natural born diggers</h2><a href="#top">All routes ↑</a></div><div class="dgCast" role="group" aria-label="Choose your guide">'+roster+'</div><div class="dgBody"><figure><div role="img" id="diggerStage"><img id="diggerPoster" alt="Island guide" width="320" height="320"><canvas hidden width="320" height="320" id="diggerFrames" aria-hidden="true"></canvas></div><button id="diggerMotion">Pause animation</button></figure><div><div aria-live="polite" aria-atomic="true"><div id="diggerName"></div><h3 id="diggerTitle"></h3><p id="diggerNote"></p></div><a id="diggerLink"></a><div class="dgControls"><button id="diggerBack">← Back</button><span id="diggerCount"></span><button id="diggerNext">Next →</button></div></div></div></section>'
const map='<!doctype html><html lang="en-AU"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Site map | Sandworm</title><link rel="icon" type="image/png" sizes="78x78" href="sandworm-mark-full.png"><link rel="license" href="licence.html"><link rel="stylesheet" href="site.css"><link rel="stylesheet" href="navigation.css"><script defer src="site-updates.js"></script><link rel="stylesheet" href="diggers.css"><link rel="stylesheet" href="new-build.css"><script type="module" src="diggers.js"></script><noscript><style>.crewInvite{display:none}</style></noscript></head><body id="top"><header class="mast"><div class="wrap"><a class="wordmark" href="index.html" target="_top" aria-label="Sandworm home"><img src="sandworm-mark-full.png" width="48" height="48" alt="">Sandworm</a><a href="island-tour.html">Island journey</a></div></header><main class="wrap readingMap"><h1>Site map</h1><p>Choose a route. Follow its numbered pages or watch the same process in motion. Each path leads back here.</p>'+buildCard(newBuild,{place:'onMap',lazy:false})+buildParts()+buildTools()+invite+guide+'<nav class="mapCards" aria-label="Routes">'+cards()+'</nav>'+chapters+'<section><h2>Project information and indexes</h2><nav class="mapExtra">'+extra.map(link).join('')+'<a href="#top">↑ All routes</a></nav></section></main></body></html>\n'
function update(file,fn){
 const path='public/'+file+'.html'
 const before=file==='site-map'&&!process.argv.includes('--check')?'':readFileSync(path,'utf8')
 const after=fn(before)
 if(after!==before){
  if(process.argv.includes('--check'))throw Error('Refresh '+file+' with node scripts/reading-map.mjs')
  writeFileSync(path,after)
 }
}
update('site-map',()=>map)
update('index',s=>s.replace(/<nav class="mapCards"[^]*?<\/nav>/,'<nav class="mapCards" aria-label="Journeys">'+cards(true)+'</nav>').replace(/<a class="newBuild[^]*?<\/a>(?:<nav class="nb(?:Parts|Tools)"[^]*?<\/nav>)*/,buildCard(newBuild,{place:'onHome',lazy:false})+buildParts()+buildTools()))
// The menu's own lists carry the same links, so search finds them once.
const anchor=([href,text])=>'<a href="'+href.replaceAll('&','&amp;')+'">'+text+'</a>'
const fresh=[...newBuild.parts,...newBuild.tools],models=fresh.map(p=>anchor([p.href,p.name])).join(''),money=[['business.html','Business plan'],['business.html#partner','Partner funding']].map(anchor).join('')
// Old copies of these links go first, whichever parts and tools there are now.
const exact=text=>text.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
const partLinks=new RegExp('(>Amity coastal flows</a>)(?:<a href="(?:tunnel-studio\\.html\\?view=amity&amp;phase=[a-z]+|'+newBuild.tools.map(t=>exact(t.href.replaceAll('&','&amp;'))).join('|')+')">[^<]*</a>)*','g')
const lists=s=>s.replace(partLinks,'$1'+models)
 .replace(/(<a href="ownership\.html"[^>]*>Local ownership (?:&amp;|&|and) wealth<\/a>)(?:<a href="business\.html(?:#partner)?">[^<]*<\/a>)*/g,'$1'+money)
const menu='<a class="menuBuild" href="'+newBuild.href+'"><img src="'+newBuild.image+'" loading="lazy" width="'+newBuild.width+'" height="'+newBuild.height+'" alt="'+newBuild.alt+'"><span><small>New build · '+buildDate(newBuild)+'</small><b>'+newBuild.title+' '+newBuild.version+'</b>'+newBuild.text+'</span></a>'+buildMenu()+toolMenu()
for(const name of readdirSync('public').filter(f=>f.endsWith('.html')))update(name.slice(0,-5),s=>{
 if(!s.includes('id="site-menu"'))return s
 if(!s.includes('new-build.css'))s=s.replace('</head>','<link rel="stylesheet" href="new-build.css"></head>')
 return s.replace(/<a class="menuBuild[^]*?<\/a>(?:<div class="menu(?:Parts|Tools)"[^]*?<\/div>)*/,'').replace(/(<dialog id="site-menu"[^]*?<\/form>)/,(_,head)=>head+menu).replace(/<dialog id="site-menu"[^]*?<\/dialog>/,lists).replace(/<noscript><nav class="wrap basic-nav">[^]*?<\/nav>/,lists)
})
// Every footer links to Luke's own site. A tool with no footer, or with buttons
// where the footer would be, carries it beside the licence in its notes. Two
// tools keep the licence in a tight top bar, so they are left alone.
const licence=/<a href="licence\.html" rel="license"[^>]*>[^<]*<\/a>/
for(const name of readdirSync('public').filter(f=>f.endsWith('.html')&&f!=='site-map.html'))update(name.slice(0,-5),s=>{
 s=s.replaceAll(' · '+mine,'').replaceAll(mine,'')
 const at=s.lastIndexOf('<footer'),end=at<0?-1:s.indexOf('</footer>',at),foot=s.slice(at,end)
 // Words in a sentence need a dot between them. A row of links has its own gaps.
 const inLine=m=>m+' · '+mine,inRow=m=>m+mine
 if(foot.includes('<button'))return s.replace(licence,inLine)
 if(end<0)return /<header[^]*?rel="license"[^]*?<\/header>/.test(s.slice(s.indexOf('<body')))?s:s.replace(licence,inLine)
 const nav=foot.lastIndexOf('</nav>'),alone=foot.split('<a ').length===2
 return s.slice(0,at)+(licence.test(foot)?foot.replace(licence,alone?inLine:inRow):nav<0?foot+mine:foot.slice(0,nav)+mine+foot.slice(nav))+s.slice(end)
})
for(const {story,id,title:heading} of routes)story.forEach((file,i)=>update(file,s=>{
 const next=story[i+1],end='site-map.html#'+id
 const nav='<nav class="pager readingPath" aria-label="Reading route">'+(next?'<a href="'+end+'">':'<span>')+heading+' · '+(i+1)+' of '+story.length+(next?'</a>':'</span>')+'<a href="'+(next?next+'.html':end)+'">'+(next?title(next):'Return to the site map')+' →</a></nav>'
 if(s.includes('<nav class="pager'))return s.replace(/<nav class="pager[^]*?<\/nav>/,nav)
 return s.replace('</main>',nav+'</main>')
}))
