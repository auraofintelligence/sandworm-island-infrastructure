// Static geometry in metres, excluding body motion, cant and fittings.
export function sweptFit(load,bend,pivots,railDrop=load.height/2,length){
  const half=load.width/2;
  if(![length,bend,pivots,railDrop].every(Number.isFinite)||bend<=length/2||
    pivots<=0||pivots>length||railDrop<0)throw new RangeError('Invalid bend or vehicle geometry');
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
