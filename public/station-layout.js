// Dimensions are choices in a model. They are never derived from the route,
// its level datum, the number of lines, a land parcel or an aerial photo.
export const examples={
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
export function example(kind='tide'){
 const {width,depth,keep,room,length}=examples[kind];
 return {kind,width,depth,keep,room,length,above:'both',below:'art'}
}
export function validModel(v){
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
 const idea=k=>uses[l[k]]+(['art','both','work'].includes(l[k])?' ('+sculptures[l[k+'Art']]+')':'');
 return [examples[v.kind].name+' · editable example',
   'Trial plot '+l.width+' × '+l.depth+' m. The surface strip set aside is '+l.keep+' × '+l.depth+' m ('+l.openM2+' m²).',
   'Platform length '+l.length+' m. '+(l.room?'An optional bay beside the landing measures '+l.roomWidth+' × '+l.room+' m ('+l.lowerM2+' m²).':'No extra bay beside the landing.'),
   'Ideas to try above ground · '+idea('above')+'. Underground · '+idea('below')+'.',
   'All dimensions describe the 3D sketch. Site boundaries, ground levels and connections remain open.']
}
