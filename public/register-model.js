import {pages} from './page-directory.js';
import {stops} from './tour-scenes.js';

// Editorial relationships are distinct from the build's source dependencies.
// A related change prompts a review. It does not silently rewrite a narrative.
export const defaultThreshold=3;
const briefs={
 'site-map':['Check each reading path, scene sequence and return link.','index command-centre island-tour'],
 'gumpi':['Explain the ferry proposal. Check the arrival sequence against the terminal, access and cost studies.','gumpi-terminal gumpi-access gumpi-costs gumpi-evidence'],
 'gumpi-terminal':['Show how the ferry hall might work. Check shops, shelter and walking space against the plan.','gumpi-industry gumpi-stations gumpi-evidence'],
 'gumpi-access':['Compare parking and walking routes. Match station sites and loop distances to the map.','gumpi-stations tunnel-studio mallon-yard'],
 'gumpi-stations':['Show the trip between street and platform. Check entrances and boarding in each camera.','mobility'],
 'gumpi-industry':['Describe local work and community time. Verify who supplies each service and on what terms.','workforce ownership'],
 'gumpi-costs':['Show who pays for each terminal package. Reconcile estimates with evidence and job descriptions.','gumpi-evidence workforce economics'],
 'gumpi-evidence':['Identify the basis of the ferry proposal. Check source dates and the claims that use them.','sources'],
 'tunnel-studio':['Compare lines and stages. Check stop names, connections and distances before updating the public map.','mobility mallon-yard spoil business'],
 'station-ideas':['Let people vote on 38 station ideas that Claude designed. Keep the exact prompts on the page.','tunnel-studio'],
 mobility:['Show who could use a passenger route. Check the destinations and assumed transfers.','pathway'],
 smbi:['Connect each island’s needs to service options. Check the household examples and alternatives.','smbi-builder smbi-services smbi-subway economics'],
 'smbi-builder':['Locate utilities. Compare the mapped streets with the individual service sections.','smbi-services smbi-shafts'],
 'smbi-services':['Test access for repairs. Check the robot passage, 360° inspection and enclosed crew pod.','lateral sensorium'],
 'smbi-subway':['Explore passenger trips. Verify the island loop, Russell stops and Coochiemudlo option.','mobility spoil'],
 spaceport:['Keep the offshore proposal separate. Check depths, shore connections and study assumptions.','sources mobility'],
 'flinders-plant':['Trace the four wash lines. Check the clearing, separate stock routes and court sand hold.','mallon-yard tunnel-studio spoil materials island-tour'],
 'mallon-yard':['Show assembly and delivery. Check both sites, the road, the office footprint and machine clearances.','tbm-section tbm-control workforce materials'],
 'brisbane-2032':['Compare the 1–4.5 m fleets, city network and highway lane cost target. Review three-point wall guides, the branch and merge, and short trips against walking.','mallon-yard tbm-section workforce spoil business smbi-services smbi-subway mobility'],
 'tbm-control':['Show the machine in action. Recheck camera positions when equipment moves.','tbm-section sensorium'],
 'tbm-section':['Show how the borer advances and installs rings. Replay launch, lining and recovery.','cutterheads wet-sand'],
 cutterheads:['Compare cutting faces. Check each design against the ground assumptions.','wet-sand'],
 'wet-sand':['Explain the ground risks. Check site data before carrying an assumption to a new location.','business sources'],
 lateral:['Show repair and branch access. Check how crews or equipment enter and leave.','resilience'],
 sensorium:['Explain what operators monitor. Check that simulated readings remain clearly identified.','resilience'],
 spoil:['Account for excavated material. Reconcile bore volume, sand used, held and rejected.','materials gravity-battery solar-paving business'],
 materials:['Explain how to test a product. Check the proposed use against sample quality and demand.','solar-paving aquaculture'],
 'gravity-battery':['Demonstrate energy storage. Check mass, lift, losses and which prototype is current.','gravity-hoist smbi-shafts'],
 'gravity-hoist':['Preserve the single-block trial. Keep its original limitations visible in the garden.','mallon-yard'],
 'smbi-shafts':['Compare overnight demand and storage. Verify household counts and the assumed usable drop.','smbi'],
 'solar-paving':['Test local paving ideas. Compare delivered cost and durability with the alternatives.','economics'],
 aquaculture:['Explore other local uses of infrastructure. Check water quality and site needs.','resilience'],
 resilience:['Explain continuity during outages. Check what still works without mains power.','smbi'],
 business:['Test the export case. Reconcile delivery costs, collected cash and the proposed island allocation.','economics ownership pathway workforce'],
 economics:['Compare like-for-like costs. Check scope, year and excluded expenses.','pathway'],
 ownership:['Describe proposed ownership and patient capital. Separate repayment from earnings.','pathway'],
 workforce:['Show skills and shift needs. Check training and staffing against actual tasks.','pathway'],
 pathway:['Explain when expansion makes sense. Verify evidence and local decisions for each stage.','gumpi'],
 index:['Give first-time visitors a clear way in. Check the public and technical entry points.','island-tour command-centre'],
 'island-tour':['Turn technical studies into one visual journey. Replay changed scenes and check their captions.','command-centre'],
 'command-centre':['Group technical tools and animations. Verify navigation and working scene links.','page-register'],
 updates:['Explain releases to returning visitors. Describe material changes and review related alerts.','page-register'],
 'page-register':['Track the purpose and sources of each page. Check dependencies and record review decisions.','sources'],
 sources:['Credit data and images. Recheck links, dates and usage conditions.','licence'],
 licence:['State the terms for original work. Verify third-party exclusions and download links.','index']
};
export const catalogue=new Map(pages.map(p=>{
 const id=p.href.slice(0,-5),[brief,refs]=briefs[id]??['Add the purpose and review steps.',''];
 return [id,{...p,id,brief,related:new Set(refs.split(' ').filter(Boolean)),scenes:[]}]
}));
for(const s of stops){
 const ids=new Set([s.href.split('.')[0],...s.related]);
 for(const id of ids){
   catalogue.get(id)?.scenes.push(s);
   catalogue.get('island-tour').related.add(id)
 }
 catalogue.get('island-tour').scenes.push(s);
}
for(const p of catalogue.values())for(const id of p.related)catalogue.get(id)?.related.add(p.id);

export function threshold(value){
 const n=Number(value);
 return Number.isInteger(n)&&n>=1&&n<=catalogue.size?n:defaultThreshold
}
// A release counts each distinct changed page once, including changes across
// several small publishes. The page that reaches the threshold closes a batch.
export function batches(history,limit){
 const events=[],ids=new Set();
 for(const entry of history.slice().reverse()){
   for(const id of entry.pages)ids.add(id);
   const system=ids.size>=threshold(limit);
   events.push({...entry,system,batch:[...ids]});
   if(system)ids.clear()
 }
 return {events:events.reverse(),pending:[...ids]}
}
export function affected(ids){
 const exclude=new Set(ids),result=new Set();
 for(const id of ids)for(const ref of catalogue.get(id)?.related??[]){
   if(!exclude.has(ref)&&catalogue.has(ref))result.add(ref)
 }
 return [...result]
}
export function changes(id,history,since=''){
 const links=catalogue.get(id)?.related??new Set();
 const changed=new Set();
 for(const event of history)if(event.at>since)for(const ref of event.pages){
   if(id===ref||links.has(ref))changed.add(ref)
 }
 return [...changed]
}
const key='sandworm.pageRegister.v1';
export function preferences(){
 let raw;
 try{raw=JSON.parse(localStorage.getItem(key))}catch{}
 return {limit:threshold(raw?.limit),checked:raw?.checked||{},when:raw?.when||{},notes:raw?.notes||{},seen:raw?.seen||''}
}
export function save(prefs){
 try{localStorage.setItem(key,JSON.stringify(prefs));return true}catch{return false}
}
export const title=id=>catalogue.get(id)?.title||id;
export const date=stamp=>new Date(stamp).toLocaleString('en-AU',{dateStyle:'medium',timeStyle:'short',timeZone:'Australia/Brisbane'});
export async function historyData(){
 const result=await fetch('page-history.json',{cache:'no-cache'});
 if(!result.ok)throw Error('History unavailable');
 return result.json()
}
