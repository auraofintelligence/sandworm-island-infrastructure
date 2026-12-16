// One entry per current HTML destination. The legacy recovery page stays unlisted.
export const pageGroups=[
 ['Ferry terminal upgrade',[
  ['gumpi','Gumpi ferry proposal'],['gumpi-terminal','Ferry hall and shops'],
  ['gumpi-access','Parking and the pod loop'],['gumpi-stations','3D ferry stations'],
  ['gumpi-industry','Island industry and C-hours'],['gumpi-costs','Ferry costs and jobs'],
  ['gumpi-evidence','Evidence register']
 ]],
 ['Routes and services',[
  ['tunnel-studio','Straddie tunnel studio'],['mobility','Island mobility'],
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
  ['index','Project overview'],['island-tour','Island journey · Maps, machines and community'],
  ['command-centre','Command centre'],['updates','Update log'],['page-register','Page register'],
  ['sources','Sources and maps'],['licence','Strange But True Public Source Licence']
 ]]
]
export const pages=pageGroups.flatMap(([group,rows])=>rows.map(([file,title])=>({title,group,href:file+'.html'})))

// Search aliases also work in the article menu without lengthening page titles.
export const pageKeywords={
 'flinders-plant.html':'wash plant sorting graded sand beach courts Sandy Sports Club Flinders headquarters',
 'tunnel-studio.html?service=yards':'Industry Court launch bus depot Flinders HQ land sites',
 'island-tour.html':'quick tour highlights',
 'business.html':'TBM build cost price Australian fabrication quote Straddie machine worksheet parts freight supplier',
 'island-tour.html#brisbane':'public tour',
 'brisbane-2032.html':'four metre 1m 1 m 1.5 m 4m 4.5m 4.5 m Brisbane highway lane cost city network TBMs tunnel boring machines continuous manufacturing manufacture production factory assembly fleet Olympics Games mirrored D pods wall hung roller junction three contact guides branch merge short links 3m reversible pods one way demand population frequency timetable investment'
}
