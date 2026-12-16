// The Boring Company confirms an upper carry run with more rollers than
// the lower return. The shared hangers, spacing and profile are our trial.
// https://x.com/boringcompany/status/2085893054678831187
const both=[0,-.195],carryOnly=[0];
export const runSeparation=-both[1];
export function hangerOffsets(station){
 return station%2===0?both:carryOnly
}
