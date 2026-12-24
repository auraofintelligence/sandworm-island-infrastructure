import {islandMap} from './mallon-route.js'
import {newBuild} from './new-build.js'
import {scenes} from './journey-catalogue.js'

// One entry per current HTML destination. The legacy recovery page stays unlisted.
export const pageGroups=[
 ['Ferry terminal upgrade',[
  ['gumpi','Gumpi ferry proposal'],['gumpi-terminal','Ferry hall and shops'],
  ['gumpi-access','Parking and the pod loop'],['gumpi-stations','3D ferry stations'],
  ['gumpi-industry','Island industry and C-hours'],['gumpi-costs','Ferry costs and jobs'],
  ['gumpi-evidence','Evidence register']
 ]],
 ['Routes and services',[
  ['tunnel-studio','Straddie tunnel studio'],['station-ideas','Station ideas to vote on'],['mobility','Island mobility'],
  ['smbi','Bay island household services'],['smbi-builder','SMBI utility network'],
  ['smbi-services','3D utility tunnel'],['smbi-subway','Inter-island subway'],
  ['spaceport','Point Lookout spaceport']
 ]],
 ['Machines and construction',[
  ['mallon-yard','Mallon North and South construction yards'],['brisbane-2032','Brisbane 2032'],
  ['tbm-control','TBM command centre · 24 cameras'],
  ['tbm-section','TBM side cutaway'],['cutterheads','Cutterhead library'],
  ['flinders-plant','Flinders sand washing and sorting plant'],
  ['wet-sand','Wet-sand engineering'],['lateral','Side tunnels and access'],
  ['sensorium','Sensors and computers']
 ]],
 ['Spoil and local uses',[
  ['spoil','Sand reuse and energy'],['materials','Building materials'],
  ['gravity-battery','Gravity battery'],['gravity-hoist','Single-block hoist'],
  ['smbi-shafts','Overnight power and SMBI shafts'],['solar-paving','Solar roads and paths'],
  ['aquaculture','Robotic aquaculture'],['resilience','Disaster resilience']
 ]],
 ['Business and ownership',[
  ['business','Business case and funding'],['economics','Budget comparison'],
  ['ownership','Local ownership and wealth'],['workforce','Skills and training'],
  ['pathway','Development pathway']
 ]],
 ['About Sandworm',[
  ['index','Project overview'],['site-map','Site map'],['island-tour','Island journey · Maps, machines and community'],
  ['command-centre','Command centre'],['updates','Update log'],['page-register','Page register'],
  ['sources','Sources and maps'],['licence','Strange But True Public Source Licence']
 ]]
]
export const pages=pageGroups.flatMap(([group,rows])=>rows.map(([file,title])=>({title,group,href:file+'.html'})))

// These open a particular view. Keep them out of the page count and the
// unfiltered article menu. The route order is the one used by the tour map.
export const searchLinks=[
 ["tunnel-studio.html?view=moreton","Build on Mulgumpin (Moreton Island)","Tunnel Studio","Bulwer Cowan Kooringal Tangalooma fishing camping Moreton"],
 ["sources.html#permits","Rights, planning and permits","Legal sources","QYAC native title ILUA development law legal RAG permits zone approval ethics heritage environment Moreton Amity"],
 ["mobility.html#year","A year of travel on Straddie","Island travel","Minjerribah economic transition strategy UQ visitors spending nights commuters seasons tourism annual"],
 ["mobility.html#peak","Grow the eight island lines","Island travel","Straddie network simulator rail stages pod transfers peak Amity airport capacity lines"],
 ["mobility.html#traffic","Test ferries, buses and pods","Site map","timetables travel 880 881 events breakdowns overnight holidays high season 30000 peak ferry queues two terminals carriages buses cars depot power traffic camp camping freight goods waste frozen chilled food parking"],
 ["tunnel-studio.html?start=straddie&service=stages","Test the Dunwich build","Site map","Mallon bottleneck schedule ring cost lining"],
 ["materials.html#lab","Test a geopolymer mix","Site map","chemistry lab strength test cure"],
 ["spoil.html#amity","Explore Amity Point","Site map","Amity erosion Claytons reserve shore reef South Passage bank Moreton aquaculture transport cost allocation"],
 ["tunnel-studio.html?view=amity&phase=yard","Amity yard","Site map","Amity Point yard Claytons reserve construction launcher plant"],
 ["tunnel-studio.html?view=amity&phase=yard&inspect=table","Amity launch turntable","Site map","Amity Point 3D yard turntable elevator lift launcher bearing rotation first drive"],
 ["tunnel-studio.html?view=amity&phase=coast","Amity coastal flows","Site map","Amity Point coastal flows sand drift tides waves pump"],
 ...newBuild.parts.map(p=>[p.href,p.name,newBuild.title+" "+newBuild.version,p.find]),
 ...newBuild.tools.map(t=>[t.href,t.name,"Also new",t.find]),
 [newBuild.href,"Sand from each tunnel size",newBuild.title,"how much sand volume bore size diameter 2 m 4.5 m slider cubic metres dig use left over budget"],
 ["business.html#partner","Partner funding","Business plan","Ras El Hekma Egypt UAE Abu Dhabi Middle East investor licence non-dilutive grant fund Amity trial council state federal"],
 ["workforce.html#maker-lab","Print a prototype","Site map","maker space 3D printer right to repair workshop STL"],
 ["business.html#machine-cost","Estimate fabrication costs","Site map","machine price business make buy quote supplier budget TBM"],

 ['workforce.html#ideas','From an idea to an engineering specification','Skills and training','creative arts artist design model game 3D simulation community workshop'],
 ['workforce.html#get-involved','Get involved · Ready SET Co-op training','Skills and training','join readysetcoop readysetco employment work jobs paid training apprenticeship mentor volunteering compliance'],
 ['tunnel-studio.html?start=straddie&service=yards','Flinders HQ · Island yards','Launch sites','land sites launch headquarters'],
 ['mallon-yard.html?view=site','Mallon North yard','Island yards','Mallon Street North central launch'],
 ['mallon-yard.html?site=south&view=site','Mallon South yard','Island yards','Mallon Street South'],
 ['mallon-yard.html?view=wash','Mallon North wash plant','Island yards','sand washing sorting truck circuit hopper'],
 ...islandMap().lines.map(({name,points},i)=>{
   const branch=name==='Adder Rock link'
   return ['island-tour.html#straddie/'+(branch?'adder-link':'line-'+(i+1)),
     branch?name:'Line '+(i+1)+' · '+name,'Straddie · Island journey',points.map(p=>p.name).filter(Boolean).join(' ')]
 })
]

const words=value=>value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim()
// Links above come first because their words are chosen. Every scene in the
// catalogue follows, so a new one can be found without adding it anywhere else.
export function articleShortcuts(value){
 const query=words(value)
 if(!query)return []
 const tokens=query.split(' ')
 const accepts=text=>tokens.every(token=>text.includes(token))
 // Match stops separately. A search for Dunwich loop should never jump to
 // the Flinders loop solely because it has a stop at Dunwich Airport.
 const direct=searchLinks.filter(([href,name,,terms])=>{
   const title=words(name)
   return href.includes('#straddie/')?accepts(title)||accepts(words(terms)):accepts(title+' '+words(terms))
 })
 const rank=([,name])=>words(name).includes(query)?0:1
 const found=new Set(direct.map(([href])=>href))
 const more=scenes.filter(s=>!found.has(s.href)&&accepts(words([s.title,s.group,s.kind,s.description].join(' ')))).map(s=>[s.href,s.title,s.group,s.description])
 return [...direct,...more].sort((a,b)=>rank(a)-rank(b))
}

// Search aliases also work in the article menu without lengthening page titles.
export const pageKeywords={
 ...Object.fromEntries(searchLinks.map(([href,,,keywords])=>[href,keywords])),
 'flinders-plant.html':'wash plant sorting graded sand beach courts Sandy Sports Club Flinders headquarters',
 'sensorium.html':'Missing Middle community compute computing AI',
 'resilience.html':'emergency storms recovery disasters',
 'gumpi-industry.html#time':'community hours C-hours voluntary time',
 'gumpi-stations.html?site=junner':'Dunwich station ferry',
 'island-tour.html':'quick tour highlights',
 'business.html':'TBM build cost price Australian fabrication quote Straddie machine worksheet parts freight supplier',
 'island-tour.html#brisbane':'public tour',
 'brisbane-2032.html':'four metre 1m 1 m 1.5 m 4m 4.5m 4.5 m Brisbane highway lane cost city network TBMs tunnel boring machines continuous manufacturing manufacture production factory assembly fleet Olympics Games mirrored D pods wall hung roller junction three contact guides branch merge short links 3m reversible pods one way demand population frequency timetable investment'
}
