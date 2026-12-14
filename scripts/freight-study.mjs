// Previous freight comparison, retained for an independent study outside the station UI.
import {profile} from '../public/station-profile.js';
import {sweptFit as sweep} from '../public/station-sweep.js';
export const containerLength=12.192;
export const highCube={width:2.438,body:2.896};
const loads={
  shuttle:[profile.trainWidth,profile.trainHeight,'Autonomous pod'],
  standard:[2.438,2.591,'Standard container'],
  high:[highCube.width,highCube.body,'High cube']
};
export function tunnelFit(vehicle='shuttle',diameter=profile.diameter,skate=profile.carrier){
  const [width,body,name]=loads[vehicle];
  const carrier=vehicle==='shuttle'?0:skate;
  const height=body+carrier,diagonal=Math.hypot(width,height);
  return {width,body,name,carrier,height,diagonal,radius:diameter/2,delta:diameter-diagonal};
}

export function sweptFit(load,bend,pivots,railDrop=load.height/2,length=containerLength){
  return sweep(load,bend,pivots,railDrop,length)
}

// Re-centre the full height on the bore axis, allow 100 mm radially,
// then round the clear diameter upwards to the next centimetre.
export function trialDiameter(load,bend,pivots){
  return Math.ceil((sweptFit(load,bend,pivots).required+.2)*100)/100;
}
