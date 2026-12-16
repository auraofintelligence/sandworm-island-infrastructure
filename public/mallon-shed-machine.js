import {parkedTBM} from './garden-machine.js';

// Use the current cutaway, with its actual drive, two banks of rams and
// three trailing gantries. The building and hoist work in metres, while
// the cutaway is drawn in radii. Keep that conversion at the root.
export function shedMachine(T){
 const model=parkedTBM(T,'tandem');
 const part=name=>model.getObjectByName(name);
 model.remove(part('Display bed'));
 const radius=model.scale.x;
 const bounds=new T.Box3().setFromObject(model);
 const origin=-(bounds.min.x+bounds.max.x)/2;
 const length=bounds.max.x-bounds.min.x;
 const axis=part('Cutterhead · rollerCross').getWorldPosition(new T.Vector3()).y;
 // Capture each subassembly in place. In particular, the pickup slides
 // stay on the erector, and the transfer hoist travels with its rails.
 // Separate the head before moving its parent shield.
 function station(name,...parts){
   const group=new T.Group();
   group.name=name;model.add(group);
   for(const node of parts)group.attach(node);
   return group
 }
 const groups=[
   station('Cutter jig',part('Cutterhead · rollerCross')),
   station('Shield jig',part('Shield')),
   station('Tandem jig',...['Hydraulic thrust legs','Thrust sleeves','Thrust pistons',
     'Thrust rings','Thrust shoes','Ram collars'].map(part)),
   station('Erector jig',part('Rotary erector'),part('Receiving saddle')),
   station('Conveyor jig',part('Shield and back-up train'),part('Working ring'),part('Machine and tunnel conveyors'))
 ];
 const centres=['Cutterhead · rollerCross','Shield','Thrust rings','Rotary erector','Short machine belt']
   .map(name=>new T.Box3().setFromObject(part(name)).getCenter(new T.Vector3()).x);
 model.position.set(origin,.05,0);
 return {
   model,groups,axis:axis+.05,radius,
   // A reversible exploded inspection, not a lifting sequence. Always
   // resolve positions from the assembled state, including on a reset.
   pose(separation,station){
     const gap=2.25*separation;
     groups.forEach((group,i)=>group.position.x=(i-2)*gap/radius);
     const x=i=>origin+centres[i]+(i-2)*gap;
     return {cutter:x(0),hoist:x(station),length:length+4*gap}
   }
 }
}
