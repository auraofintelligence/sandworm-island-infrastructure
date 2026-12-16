import {spine} from './mallon-layout.js?v=2';
import {apron,workshopSite} from './mallon-workshop.js?v=3';
import {campusLayout,padConflict} from './mallon-campus.js?v=6';
import {mallonReserve,yardVariant} from './mallon-route.js?v=4';
import {gumpiLoop} from './straddie-start.js?v=12';

// Candidate transfer points in site metres. The original yard stays put
// wherever possible. At North, try the east side of a westward approach,
// then the long southern edge when the line bisects the site. At South,
// swap the casting and workshop sides to clear the diagonal near the centre.
const north=[[-59.738,-24.215],[-27,32],[-87,88.6]];
const south=[-58.6,-20.5];
const cache=new WeakMap();

function layoutOptions(T,parcel,route){
 const pads=mallonReserve(T,route??gumpiLoop(),!!parcel.compact);
 const key=JSON.stringify(pads);
 const previous=cache.get(parcel);
 if(previous?.key===key)return previous;
 // The revised line crosses the earlier mould-bank site. Keep every
 // bank count on the southern edge, clear of both launch directions.
 const revised=route&&yardVariant(route)==='shared-north';
 const choices=parcel.compact?[parcel.hub,south]:revised?[[-30,86],...north]:north;
 // Leave the South plant on the same side of the workshop as it grows
 // from one bank, even if a smaller run could squeeze into either space.
 if(parcel.compact){
   const {x,angle,w,d}=pads[0];
   const west=x-(w*Math.abs(Math.cos(angle))+d*Math.abs(Math.sin(angle)))/2;
   if(west<parcel.hub[0]+spine(parcel.maxBays).width-8)choices.reverse()
 }
 // Bank pairs occupy equal footprints. Cache just the current geometry per
 // parcel, and invalidate it whenever Studio moves or turns the approach.
 const options={key,pads,choices,byWidth:new Map()};
 cache.set(parcel,options);
 return options
}

function fit(parcel,options,bays){
 const {centre,width,height}=spine(bays);
 const {pads,choices,byWidth}=options;
 if(byWidth.has(width))return byWidth.get(width);
 let found=null;
 for(const point of choices){
   const [x,z]=point;
   if(!parcel.fits(x+centre,z,width/2,height/2))continue;
   const workshop=workshopSite(x,z,bays,false,parcel);
   if(!workshop)continue;
   // Reject an obstructed plant before packing roads, panels and trees.
   const occupied=[{x:x+centre,z,width,depth:height},
     {x:x+workshop.dx,z:z+workshop.dz,width:apron.width,depth:apron.depth}];
   if(padConflict(pads,{occupied,roads:[],zones:[],solar:[],trees:[]}))continue;
   const plan=campusLayout(x,z,bays,workshop,pads,parcel);
   if(!plan.office||!plan.garden||padConflict(pads,plan))continue;
   // Keep all six reuse pads where possible. A smaller North layout still
   // needs a complete plant, workshop, crew building and machine garden.
   if(!found)found=point;
   if(parcel.compact||plan.zones.length===6){found=point;break}
 }
 byWidth.set(width,found);
 return found
}

// This limit applies to the proposed layouts, not to land capacity in general.
export function siteLimit(T,parcel,route){
 const options=layoutOptions(T,parcel,route);
 for(let n=parcel.maxBays;n>0;n-=2)if(fit(parcel,options,n))return n;
 return 0
}

export function siteHub(T,parcel,route,bays){
 if(!Number.isInteger(bays)||bays<1||bays>parcel.maxBays)return null;
 const point=fit(parcel,layoutOptions(T,parcel,route),bays);
 return point&&[...point]
}
