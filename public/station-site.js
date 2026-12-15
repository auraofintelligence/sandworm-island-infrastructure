import {local} from './tunnel-plan.js';

export const distance=([a,b],[x,y])=>Math.hypot(a-x,b-y);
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
 [153.38219,-27.645901,'russell','Look at the ferry ramp, the turning area and the parking beside it. Switch on contours to see how the land rises away from the water.'],
 [153.440776603,-27.395412647,'amity','The marker is under trees near the bend in Ballow Street. Compare the small pitched roofs, driveways and gaps between the trees.'],
 [153.403241889,-27.493514634,'one','The idea here includes the public toilet block. Look at the bank behind it and the crossing towards the ferry. How could people still reach the toilets and the boat?'],
 [153.530126709,-27.427004036,'hotel','The hotel’s basement includes a car park and bottle shop. Could a lift and stairs connect that level to the pods? Space and access still need checking.'],
 [153.402146576,-27.503026167,'junner','The marker sits between the shoreline and parking. Trace the way from the ferry past the vehicle queue. The shoreline and terminal may have changed since this photo.'],
 [153.407814832,-27.49909524,'mallon','Compare the trees around the marker with the homes to the west and the clearing to the east. The trial launch yard and the later park and ride may need different approaches.']
];
export function siteNote(p){
 const match=places.find(([x,y])=>distance(local([x,y]),p)<5);
 return match?{key:match[2],text:match[3]}:{key:'',text:'Look for paths, trees and changes in height. Compare the gaps between them with the size and shape of nearby roofs.'}
}
