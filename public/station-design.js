import {validModel,describeModel} from './station-layout.js?v=gallery';

// The creative brief works without a map. Unknown values remain open.
const format='sandworm.station.v1';
export const unitTypes={
 surface:{name:'Surface',parts:['Arrival area','Entrance','Outdoor or covered space']},
 shaft:{name:'Well, stairs & lift',parts:['Well','Stairs','Lift shaft','Landings']},
 station:{name:'Underground station',parts:['Access passage','Platform','Pod lane']}
};
export function newStation(network,station){
 return {format,network,station,title:station,units:Object.entries(unitTypes).map(([id,u])=>({
   id,name:u.name,parts:[...u.parts],idea:'',materials:'',connections:''
 })),interfaces:[
   {from:'surface',to:'shaft',purpose:'Entrance to the well, stairs and lift'},
   {from:'shaft',to:'station',purpose:'Landing to the underground station'}
 ]}
}
export function stationReference(title,station){
 return {status:'Unverified sketch. Positions, levels and connections are guesses. No site measurements or simulation results.',
   drawing:title,context:station.context||'',ports:station.ports.map(port=>({...port}))}
}
// The 3D model spans all three spaces. A single-part file carries the
// connections at its edges, without importing or sharing the other spaces.
function checkModel(d){
 if(d.model3d==null||!Object.keys(unitTypes).every(id=>d.units.some(u=>u.id===id))){
   delete d.model3d;
   return
 }
 if(!validModel(d.model3d))throw Error('Check the 3D station settings.')
}
export function exportDesign(design,unitId,reference){
 const d=structuredClone(design);
 delete d.mapSketch;
 if(unitId){
   d.units=d.units.filter(u=>u.id===unitId);
   if(!d.units.length)throw Error('Choose a part to export.');
   // Keep the handover points visible even when the other part is separate.
   d.interfaces=d.interfaces.filter(c=>c.from===unitId||c.to===unitId)
 }
 checkModel(d);
 if(reference)d.mapSketch=structuredClone(reference);
 return d
}

// Keep additional JSON properties for other design tools on a round trip.
export function parseDesign(text){
 const d=JSON.parse(text),string=v=>typeof v==='string',named=v=>string(v)&&!!v.trim();
 const list=(a,fn)=>Array.isArray(a)&&a.every(fn);
 const ref=d?.mapSketch;
 if(d?.format!==format||![d.network,d.station,d.title].every(named)||
   !list(d.units,u=>u&&named(u.id)&&named(u.name)&&list(u.parts,string)&&[u.idea,u.materials,u.connections].every(string))||
   !d.units.length||new Set(d.units.map(u=>u.id)).size!==d.units.length||
   !list(d.interfaces,c=>c&&[c.from,c.to,c.purpose].every(named))||
   (ref!=null&&((ref.siteMeasure!=null&&(!list(ref.siteMeasure,p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite))||![2,3].includes(ref.siteMeasure.length)))||!named(ref.drawing)||!string(ref.context)||!list(ref.ports,p=>p&&named(p.line)&&
     named(p.datum)&&[p.lat,p.lon].every(Number.isFinite)&&(p.levelM===null||Number.isFinite(p.levelM))&&
     [p.marker,p.next,p.previous].every(v=>v==null||string(v)))))){
    throw Error('Choose a station design JSON file.')
 }
 checkModel(d);
 return d
}
export function fileName(d){
 const name=[d.title,...(d.units.length===1?[d.units[0].name]:[])].join(' ');
 return 'Sandworm-'+(name.replace(/[^\p{L}\p{N}.-]+/gu,'-').slice(0,105).replace(/[-.]+$/,'')||'station')
}
const plain=s=>s.replace(/\s+/g,' ').replace(/[\\`*_{}[\]()<>#!|~&]/g,'\\$&');
const note=s=>s.trim()?s.split(/\r\n?|\n/).map(line=>'    '+line).join('\n'):'Open';
export function asMarkdown(d){
 const out=['# '+plain(d.title),plain(d.network)+' · '+plain(d.station),
  'A design to explore. The location, levels and routes are open to change.'];
 if(d.model3d){
   out.push('## 3D station sketch',...describeModel(d.model3d),
    'The 12 m drop from the surface to the platform is illustrative. This sketch includes no site assessment.')
 }
 for(const u of d.units){
   out.push('## '+plain(u.name),u.parts.map(p=>'- '+plain(p)).join('\n'),
    '### Ideas',note(u.idea),'### Materials and reuse',note(u.materials),'### Connections',note(u.connections))
 }
 if(d.interfaces.length){
   const label=id=>d.units.find(u=>u.id===id)?.name??(Object.hasOwn(unitTypes,id)?unitTypes[id].name:id);
   out.push('## How the parts meet',d.interfaces.map(c=>'- '+plain(label(c.from))+' ↔ '+plain(label(c.to))+' · '+plain(c.purpose)).join('\n'))
 }
 const ref=d.mapSketch;
 if(ref){
   out.push('## Optional map sketch','These positions, levels and links are guesses.','Drawing · '+plain(ref.drawing),plain(ref.context));
   if(ref.siteMeasure)out.push('### Map measurement','Two points mark the edge. A third sets the perpendicular depth. All positions are approximate.',ref.siteMeasure.map(([lon,lat])=>'- Latitude '+lat+' · Longitude '+lon).join('\n'));
   for(const p of ref.ports){
     out.push('### '+plain(p.line),plain(p.previous||'Open end')+' ↔ '+plain(p.marker||d.station)+' ↔ '+plain(p.next||'Open end'),
       'Latitude '+p.lat+' · Longitude '+p.lon+' · '+(p.levelM==null?'Level open':p.levelM+' m relative to '+plain(p.datum)))
   }
 }
 return out.filter(Boolean).join('\n\n')+'\n'
}
