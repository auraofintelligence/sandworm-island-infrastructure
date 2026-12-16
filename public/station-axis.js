import {trace} from './tunnel-plan.js';
import {gumpiLoop} from './straddie-start.js?v=12';

// Use the through line shown on the Gumpi map. The other two Mallon lines
// terminate here. Sample either side of the stop, not the distant map bends.
export function mallonAxis(T, route=gumpiLoop()){
  const index=route.points.findIndex(p=>p.name.startsWith('Mallon')&&p.name!=='Mallon Street South');
  const line=trace(T,route);
  return index<0?projectAxis(line,376,122):axisAt(line,line.anchors[index])
}

// When South has no named stop, use its eastern apron near (252,315)
// in Studio metres. Project that target onto the actual Dunwich polyline.
// The similarly named airport spur does not cross this study area.
export function mallonSouthAxis(T, route=gumpiLoop()){
  const line=trace(T,route);
  const index=route.points.findIndex(p=>p.name==='Mallon Street South');
  return index<0?projectAxis(line,252,315):axisAt(line,line.anchors[index])
}

function projectAxis(line,x,z){
  let best=Infinity,at=0;
  for(let i=1;i<line.path.length;i++){
    const a=line.path[i-1],b=line.path[i],dx=b.x-a.x,dz=b.z-a.z;
    const t=Math.min(1,Math.max(0,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));
    const dist=Math.hypot(x-a.x-t*dx,z-a.z-t*dz);
    if(dist<best){best=dist;at=a.at+t*(b.at-a.at)}
  }
  return axisAt(line,line.sample(at))
}

function axisAt({sample,length,loop},{x,z,at,d:depth}){
  const point=d=>sample(loop?(d+length)%length:d);
  const a=point(at-21), b=point(at+21);
  // Studio uses metres east (+X) and south (+Z). Adopt the northbound
  // end of the chord as local +X, independent of the order of the vertices.
  const sign=b.z<a.z||b.z===a.z&&b.x>a.x?1:-1;
  const yaw=Math.atan2(sign*(a.z-b.z),sign*(b.x-a.x));
  return {x,z,at,depth,yaw,bearing:(90-yaw*180/Math.PI+360)%360};
}
