import {createCampus} from './mallon-campus.js';
import {workshopSite} from './mallon-workshop.js';
import {local} from './tunnel-plan.js';
import {origin} from './mallon-layout.js';
import {gumpiLoop} from './straddie-start.js?v=12';


// A close view of the same reuse areas as the North site model.
export function reuseView(T,d){
 const scene=new T.Scene();
 scene.background=new T.Color(0xbbd9e3);scene.fog=new T.Fog(0xc4d7d9,160,360);
 const marker=gumpiLoop().points.find(o=>o.name.startsWith('Mallon'));
 const [sx,sz]=(d.exit||local([marker.lon,marker.lat]).map((n,i)=>n-origin[i])).map((v,i)=>v+(d.offset?.[i]||0));
 const layout=createCampus(T,scene,sx,sz,d.bays,workshopSite(sx,sz,d.bays));
 const ground=new T.Mesh(new T.PlaneGeometry(650,650),new T.MeshStandardMaterial({color:0x71865c}));
 ground.rotation.x=-Math.PI/2;scene.add(ground);
 const sun=new T.DirectionalLight(0xfff1d9,2.3);sun.position.set(-54,80,35);
 scene.add(sun,new T.HemisphereLight(0xfffbed,0xadc8de,1.75));
 const [x,z,size]=layout.products;
 return {scene,cameras:[{name:'Back at Mallon North',description:'Recover the water. Use suitable sand for new wall segments, sandbags, artificial reefs, bus stops, station buildings and gravity battery weights. Then build a better machine.',
   eye:[x+size*.048,size*1.105,z+size*.51],target:[x,0,z],fov:43}],update(){}}
}

// Seconds on the storytelling clock. The unloading replay begins at 12 s.
export const beats=[0,6,12,15,18,24,36,41,49,53,57,61,66];
export const duration=75;
export const shotAt=t=>beats.reduce((k,v,i)=>v<=t?i:k,0);
export function sequence(tunnel,erector,dock,site,d){
 const [behind,inside,fixings,rollers,,lines,delivery]=tunnel.cameras;
 const shot=(set,v,copy)=>({...v,set,copy:copy||v.description});

 return [
  shot(tunnel,behind,'At Mallon Street North, imagine building a tunnel with everyone above ground. Machines carry wall pieces in and wet sand out.'),
  shot(tunnel,delivery,'The next wall arrives in curved pieces, stacked low enough to travel under the spoil conveyor.'),
  ...erector.cameras.map(v=>shot(erector,v)),
  shot(tunnel,inside,'The extending tunnel conveyor takes wet sand to Mallon Street North. Its empty run travels back to the TBM.'),
  shot(tunnel,fixings,'As the machine advances, how could robots fit each new hanger to the lining and check its bolts?'),
  shot(tunnel,rollers),
  shot(tunnel,{...lines,name:'Temporary supplies'},'A second job for robots is to extend the temporary lines that supply the machine. Both jobs would keep the crew above ground.'),
  shot(dock,dock.cameras[0],'The conveyor comes up at Mallon Street North. The sand stays here.'),
  shot(dock,dock.cameras[1],'In the Las Vegas tour, the crew described filling five dump trucks during a single push.'),
  shot(dock,dock.cameras[2],'At Mallon North a tipper could take the wet sand straight to the washing plant, all within the yard.'),
  shot(site,site.cameras[0])
 ]
}
