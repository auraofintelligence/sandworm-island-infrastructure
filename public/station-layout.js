// Only the covered entrance can be sized to a measured outline. All studies are illustrative.
export const examples={
 entry:{name:'Covered entrance',width:14,depth:12,keep:0,room:0,length:24,
    text:'A low hipped roof covers the approach to the stairs and lift. Timber screens shade the windows.'},
 bank:{name:'Hillside entrance',width:14,depth:12,keep:0,room:0,length:24,
    text:'A recessed entrance opens onto the lower path. The planted bank rises over the lift and stairs.'},
 indoor:{name:'Indoor connection',width:10,depth:10,keep:0,room:0,length:24,
    text:'Explore a lift and stairs from inside an existing building. The upper floor could be at street level or in a basement.'},
 dune:{name:'Dune shelter',width:18,depth:14,keep:4,room:3,length:24,
    text:'A single folded roof for a small entrance. The timber screen shades a seat beside the stairs.'},
 tide:{name:'Tidal hall',width:30,depth:22,keep:7,room:6,length:36,
    text:'Two sweeping wings meet over a glass skylight. A deep verandah opens onto the street.'},
 grove:{name:'Canopy court',width:48,depth:30,keep:12,room:9,length:52,
    text:'A family of branching columns carries overlapping canopies. Open bays run around the entrance.'}
};
export const uses={open:'Open',seat:'Seats',table:'Table',art:'Art',both:'Art + seats',work:'Art + table'};
export const sculptures={dune:'Spectrum fins',tide:'Tidal rings',grove:'Spiral garden'};
export const limits={width:[16,56],depth:[14,38],length:[24,54],room:[0,12]};
export const maxStrip=width=>width-13;
export function entrance(width,depth){
 if(![width,depth].every(m=>Number.isFinite(m)&&m>=10))throw Error('The entrance sketch needs at least 10 m each way.');
 const e=examples.entry;
 return {kind:'entry',width:Math.min(e.width,Math.floor(width)),depth:Math.min(e.depth,Math.floor(depth)),
   keep:e.keep,room:e.room,length:e.length,above:'open',below:'open'}
}
export function indoor(){
 return example('indoor')
}
export function example(kind='tide'){
 const {width,depth,keep,room,length}=examples[kind];
 if(kind==='entry')return entrance(width,depth);
 if(kind==='indoor'||kind==='bank')return {kind,width,depth,keep,room,length,above:'open',below:'open'};
 return {kind,width,depth,keep,room,length,above:'both',below:'art'}
}
export function validModel(v){
 if(['entry','indoor','bank'].includes(v?.kind)){
   const e=examples[v.kind];
   return ['width','depth'].every(k=>Number.isInteger(v[k])&&v[k]>=(v.kind==='entry'?10:e[k])&&v[k]<=e[k])&&
     v.keep===e.keep&&v.room===e.room&&v.length===e.length&&v.above==='open'&&v.below==='open'&&
     v.aboveArt===undefined&&v.belowArt===undefined
 }
 return v!=null&&['above','below'].every(k=>typeof v[k]==='string'&&Object.hasOwn(uses,v[k]))&&Object.hasOwn(examples,v.kind)&&typeof v.kind==='string'&&
   ['aboveArt','belowArt'].every(k=>v[k]===undefined||(typeof v[k]==='string'&&Object.hasOwn(sculptures,v[k])))&&
   Object.entries(limits).every(([k,[lo,hi]])=>Number.isInteger(v[k])&&v[k]>=lo&&v[k]<=hi)&&
   Number.isInteger(v.keep)&&v.keep>=0&&v.keep<=maxStrip(v.width)
}
export function layout(v){
 if(!validModel(v))throw Error('Check the trial dimensions.');
 const {kind,width,depth,keep,room,length}=v;
 const hall=width-keep;
 const span=Math.min(hall-1.2,kind==='dune'?17:kind==='tide'?32:46);
 const run=Math.min(depth-2,kind==='dune'?15:kind==='tide'?23:32);
 const roomWidth=length/2-5;
 return {kind,width,depth,keep,room,length,aboveArt:v.aboveArt||kind,belowArt:v.belowArt||kind,above:keep>=3?v.above:'open',below:room>=3?v.below:'open',roomWidth,span,run,centre:-keep/2,
   groundM2:width*depth,openM2:keep*depth,lowerM2:room*roomWidth}
}
export function describeModel(v){
 const l=layout(v);
 if(v.kind==='bank')return [examples.bank.name+' · access study',
   examples.bank.text,
   'The '+l.width+' × '+l.depth+' m section and '+l.length+' m platform are examples.',
   'The slope is illustrative. Ground levels, drainage and retaining structures need site-specific checks.'];
 if(v.kind==='indoor')return [examples.indoor.name+' · cutaway',
   examples.indoor.text,
   'The '+l.width+' × '+l.depth+' m floor section and '+l.length+' m platform are examples. The surrounding building is omitted.',
   'The internal layout, usable floor space and connection are unverified.'];
 if(v.kind==='entry')return [examples.entry.name+' · surface sketch',
   'Entrance footprint '+l.width+' × '+l.depth+' m ('+l.groundM2+' m²). '+examples.entry.text,
   'The '+l.length+' m example platform extends beyond the surface footprint. Its location and connections are unconfirmed.',
   'A site survey and structural design would be needed to check space and wind exposure.'];
 const idea=k=>uses[l[k]]+(['art','both','work'].includes(l[k])?' ('+sculptures[l[k+'Art']]+')':'');
 return [examples[v.kind].name+' · editable example',
   'Trial plot '+l.width+' × '+l.depth+' m. The surface strip set aside is '+l.keep+' × '+l.depth+' m ('+l.openM2+' m²).',
   'Platform length '+l.length+' m. '+(l.room?'An optional bay beside the landing measures '+l.roomWidth+' × '+l.room+' m ('+l.lowerM2+' m²).':'No extra bay beside the landing.'),
   'Ideas to try above ground · '+idea('above')+'. Underground · '+idea('below')+'.',
   'All dimensions describe the 3D sketch. Site boundaries, ground levels and connections remain open.']
}
