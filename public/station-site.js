import {local,lonLat,inStudy} from './tunnel-plan.js?v=offshore';

export const distance=([a,b],[x,y])=>Math.hypot(a-x,b-y);
// Keep the original Straddie and SMBI imagery extent separate from the
// larger drawing area. The station editor also opens standalone sketches.
export const stationBounds=[local([153.21,-27.31]),local([153.63,-27.83])];
function mapped([x,z]){
 const [[west,north],[east,south]]=stationBounds;
 return x>=west&&x<=east&&z>=north&&z<=south
}
export function stationPin(lon,lat){
 if(!Number.isFinite(lon)||!Number.isFinite(lat))return null;
 const p=local([lon,lat]);
 return mapped(p)||inStudy(lon,lat)?p:null
}
export function measure(points){
 const [a,b,c]=points;
 if(!a||!b)return null;
 const width=distance(a,b);
 if(width<.5)return null;
 if(!c)return {width};
 const dx=(a[1]-b[1])/width,dz=(b[0]-a[0])/width;
 const h=(c[0]-a[0])*dx+(c[1]-a[1])*dz;
 const offset=([x,z])=>[x+h*dx,z+h*dz];
 const depth=Math.abs(h);
 return {width,depth,area:width*depth,corners:[a,b,offset(b),offset(a)]}
}

// Keep the optional example inside the rectangle, aligned with its first edge.
export function outline({width,depth,corners:[a,b,,d]},model){
 const point=(i,j)=>a.map((v,k)=>v+(b[k]-v)*(.5+i*model.width/width)+(d[k]-v)*(.5+j*model.depth/depth));
 return [point(-.5,-.5),point(.5,-.5),point(.5,.5),point(-.5,.5)]
}

const places=[
 [153.38219,-27.645901,'russell','The ferry ramp, turning area and parking share this approach. Contours show the rise from the water.'],
 [153.440776603,-27.395412647,'amity','The marker sits under trees on the Ballow Street bend. Compare the nearby roofs and driveways.'],
 [153.403241889,-27.493514634,'one','Check the bank behind the public toilet block. How could people reach both the toilets and the ferry?'],
 [153.530126709,-27.427004036,'hotel','The hotel basement has a car park and bottle shop. Try the basement concept to explore a connection to the pods.'],
 [153.402146576,-27.503026167,'junner','Trace a path from the ferry past the vehicle queue. The shoreline may have changed since this photo.'],
 [153.407814832,-27.49909524,'mallon','Homes lie west of the marker, with a clearing to the east. Compare access for the launch yard and later parking.']
];
export function siteNote(p){
 if(!mapped(p)){
   const [lon,lat]=lonLat(p);
   return {key:'offshore',text:'Draft marker at '+Math.abs(lat).toFixed(5)+'° S, '+lon.toFixed(5)+'° E. The grid shows approximate distances. No site survey, parcel lines or seabed levels are available here.'}
 }
 const match=places.find(([x,y])=>distance(local([x,y]),p)<5);
 return match?{key:match[2],text:match[3]}:{key:'',text:'Compare nearby paths, trees and roofs. Turn on contours to check the slope.'}
}
