// The first page gives the reason for each route. Full-screen studies are
// available alongside the reading sequence without interrupting it. The last
// name on each route is the island journey stop its home page card opens.
export const routes = [
 ['ferry','Getting to the ferry','From the bus stop to the boat at Gumpi.','gumpi-hall',
  'gumpi gumpi-access gumpi-terminal mobility gumpi-costs gumpi-evidence','gumpi-stations','ferry'],
 ['build','Building the Dunwich loop','Follow one machine from launch to recovery.','workshop',
  'wet-sand sensorium lateral materials','tunnel-studio mallon-yard tbm-section cutterheads tbm-control','dive'],
 ['bay','Serving the Bay Islands','Trace a pipe from the street to a home and compare costs.','smbi-qsat',
  'smbi economics','smbi-builder smbi-services smbi-subway','bay'],
 ['sand','Using sand locally','Follow the sand through washing, testing and local reuse.','island-oysters',
  'spoil aquaculture solar-paving','flinders-plant','sand'],
 ['energy','Keeping services running','Store electricity and plan for an interruption.','station-bank',
  'resilience','gravity-battery gravity-hoist smbi-shafts','power'],
 ['community','Designing together','Take a local idea through training, ownership and funding.','gumpi-consultation',
  'pathway workforce gumpi-industry ownership business','brisbane-2032 spaceport','fund']
].map(([id,title,reason,image,story,tools,stop])=>({
 id,title,reason,image:'images/'+image+(image==='smbi-qsat'?'.jpg':'.webp'),
 story:story.split(' '),tools:tools.split(' '),stop
}))

// Each scene has one successor. The last scene returns to its route on the map.
const walks=[
 ['sand','Amity erosion control','amity-history amity-coast amity-routes amity-yard amity-turntable amity-shore amity-terminal amity-pumps amity-casts amity-restored'],
 ['ferry','At the ferry','ferry panoramas hall junner one-mile parking mallon-north mallon-south loop boarding'],
 ['ferry','A trip across town','studio station-design pods junctions flow water'],
 ['build','One circuit','stages yard entry shed launch face lining cameras belt recovery'],
 ['build','Making the rings','factory batch moulds stacks loading ride-north portal liner ring'],
 ['build','Choosing a site','flat-ground island-yards plant-today bus-today yard-south entry-south ride-south'],
 ['build','Inside the machine','fleet cutterheads trailer equipment cutaway cradle modules test garden dig'],
 ['bay','From street to island','mains services trolley robot subway bay-station'],
 ['sand','From the wash plant','wash flinders-wash minerals reuse allocation ledger club-site'],
 ['energy','Storing power','gravity hoist tower cranes shafts overnight'],
 ['community','At work','growth office handover'],
 ['community','Paying for the work','ferry-budget evidence business forecast tracker fund'],
 ['community','Future connections','branch-pods branch-demand branch-turn branch-fleet offshore spaceport']
]
export const journeys=walks.map(([route,title,list])=>({route,title,ids:list.split(' ')}))
export function sceneStep(id){
 const path=journeys.find(j=>j.ids.includes(id))
 if(!path)return null
 const i=path.ids.indexOf(id)
 return {...path,position:i+1,next:path.ids[i+1]}
}
