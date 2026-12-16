import {duration,stages} from './section-path.js';
import {start,trip,step,build,cycle,ringOffset} from './section-cycle.js';

// Short inspection windows into the same side cutaway. The whole tour and
// the camera wall share a renderer. Each tile samples its own event window.
const docked=start+trip,near=docked+2*step,second=docked+cycle;
export const clipSeconds=8;
const inspectionAreas=['train','shield','ev','hoist','hoist','lining','lining','thrust','joint','train','train'];
export const sections=[
 ['Launch ramp','The shield leaves its launch cradle. The trailing gantries still sit on the apron.',18,31,14,13,3.8],
 ['Cutter face','The cutterhead rotates at the front of the shield. Cut material moves back through the inclined screw.',43,50,51,4.45,.6],
 ['EV approach','The battery carrier brings one ring in two stacks of three. The return trip uses the same lane.',start+13,start+21,26,3.82,'ev',-.30],
 ['Overhead lift','The folding lift takes the top segment towards the shield on two overhead rails.',docked+step*.05,docked+step*.32,12,3.25,ringOffset+1.41,-.04],
 ['Saddle handoff','The lifting frame puts the segment on the receiving saddle and withdraws. A second pickup engages the centre socket.',docked+step*.28,docked+step*.54,-13,2.42,ringOffset+.71,-.17],
 ['Erector carriage','Short paired slides draw the segment towards the bearing. The carriage swings with the bearing around the screw.',near+step*.455,near+step*.704,-34,3.65,ringOffset-.04],
 ['Crown closure','The sixth piece swings into the crown. The other five sectors stay in place.',docked+step*5.59,docked+build,-58,4.06,ringOffset-.16],
 ['Thrust shoes','Local thrust shoes withdraw to clear the next segment. The other stations brace the wall.',second+step*.39,second+step*.79,7,2.92,ringOffset-.52,-.62],
 ['Ring joint','The highlighted shoes push the invert against the previous ring. The diagram shows the locator pin entering its socket before the bolt engages.',second+step*.754,second+step*.932,4,1.82,ringOffset-.18,-.873],
 ['Breakthrough','The shield emerges above the exit ramp while the train is still climbing behind it.',stages[3].time-5,stages[3].time+5,23,11,1.05],
 ['Cradle recovery','The hydraulic receiving cradle travels with the shield as the rear gantries clear the opening.',stages[4].time,duration,15,16.35,5.84]
].map(([name,description,from,to,yaw,width,offset,h=0],i)=>({name,description,copy:description,clip:{from,to,yaw,width,offset,h,area:inspectionAreas[i],joint:name==='Ring joint'}}));
export function clipTime({from,to},elapsed){
 const fraction=(elapsed%clipSeconds+clipSeconds)%clipSeconds/clipSeconds;
 return from+fraction*(to-from)
}
