// The vertical depth through a curved segment is greatest at the edge of
// its concave face. Keep at least 5 mm there even on the widest sector.
export function stackPitch(p){
 const half=Math.max(...p.parts.map(part=>part.half));
 const R=p.chord/(2*Math.sin(half)),r=R-p.thickness;
 const x=r*Math.sin(half);
 return Math.max(p.thickness+.04,Math.sqrt(R*R-x*x)-r*Math.cos(half)+.005)
}
// Trial ring starts at the invert, builds both sides and closes at the
// crown. Read each group of three from the top of its trolley bay down.
export function unloadOrder(p){
 return p.pieces===6?[0,5,1,4,2,3]:p.parts.map((_,i)=>p.pieces-1-i)
}
