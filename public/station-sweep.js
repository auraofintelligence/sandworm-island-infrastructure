// Static geometry in metres. A rigid, full-width skate has two steering
// centres on a level circular path. Ignore cant, body motion and fittings.
export const containerLength=12.192;
export const highCube={width:2.438,body:2.896};
export function sweptFit(load,bend,pivots,railDrop=load.height/2,length=containerLength){
  const half=load.width/2;
  if(![length,bend,pivots,railDrop].every(Number.isFinite)||bend<=length/2||
    pivots<=0||pivots>length||railDrop<0)throw new RangeError('Invalid bend or carrier geometry');
  // The inside limit is at mid-body. At each end the outside corner
  // describes a larger circle. Distances are relative to the track centre.
  const chordRadius=Math.sqrt(bend*bend-(pivots/2)**2);
  const inner=bend-chordRadius;
  const outer=Math.hypot(chordRadius+half,length/2)-bend-half;
  const vertical=Math.max(railDrop,load.height-railDrop);
  const straight=2*Math.hypot(half,vertical);
  const required=2*Math.hypot(half+Math.max(inner,outer),vertical);
  return {...load,length,bend,pivots,railDrop,inner,outer,straight,required,
    gap:load.radius-required/2,straightGap:load.radius-straight/2};
}

// Re-centre the full height on the bore axis, allow 100 mm radially,
// then round the clear diameter upwards to the next centimetre.
export function trialDiameter(load,bend,pivots){
  return Math.ceil((sweptFit(load,bend,pivots).required+.2)*100)/100;
}
