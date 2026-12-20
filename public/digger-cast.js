// Each guide leads back to one of the six existing reading routes.
export const cast=[
 {id:'sandy',name:'Sandy',species:'Giant beachworm',route:'build',poster:0,action:'bows in a yellow hard hat',steps:[
  ['Where does the borer come out?', 'Start at Mallon Street and trace the loop back to the yard. Leave room to recover the machine and finish the last stretch.', 'Trace the loop','tunnel-studio.html?start=straddie&service=stages'],
  ['What holds the tunnel open?', 'Watch six curved pieces come together to make one ring. The next ring needs to be strong enough before it leaves the mould.', 'Follow a ring','command-centre.html#scene/factory'],
  ['Would a second machine help?', 'Two borers would share the same belt. Try doubling the amount of wet sand it can carry each hour and see what slows the job next.', 'Try the conveyor','tunnel-studio.html?start=straddie&service=stages']
 ]},
 {id:'nipper',name:'Nipper',species:'Marine yabby',route:'bay',poster:2,action:'waves a big pale claw',steps:[
  ['What runs under your street?', 'Pick a street in the Southern Moreton Bay Islands. Follow the water pipe from the main to a home.', 'Follow the pipe','command-centre.html#scene/mains'],
  ['How much room does it need?', 'A cable, a water pipe and a repair robot take up different amounts of space. See what fits before choosing a bore.', 'Compare services','smbi-services.html'],
  ['What happens when a pipe leaks?', 'A crew needs to reach the fault. Compare access points and the cost of opening the street again.', 'Compare costs','economics.html']
 ]},
 {id:'blue',name:'Blue',species:'Soldier crab',route:'ferry',poster:0,action:'crouches and grins under a teal cap',steps:[
  ['The ferry just got in.', 'A whole boatload of us arrives at once. Follow the path from the ramp to the bus stop and look for the first place people have to queue.', 'Walk through Gumpi','gumpi-access.html'],
  ['Where would you wait?', 'Find a seat in the proposed hall. Can you see the departure screen and reach the boat with a pram?', 'Look around the hall','gumpi-terminal.html#quiet-seat'],
  ['Can everyone get home?', 'Add passengers and camping gear to the pod trial. Watch who has to wait and how many empty pods have to come back.', 'Try a busy hour','mobility.html#mixed-trial']
 ]},
 {id:'muddy',name:'Muddy',species:'Mud crab',route:'sand',poster:5,action:'lifts a block between two claws',steps:[
  ['Could tunnel sand become this block?', 'First, follow a batch through the wash plant. The water, fine particles and usable grains all need somewhere to go.', 'Follow the sand','command-centre.html#scene/wash'],
  ['Will the block hold up?', 'Change one ingredient at a time. Compare the test batches and record how strong they get as they cure.', 'Visit the lab','materials.html#lab'],
  ['What about Amity?', 'Beach repair needs a different test. Check how much suitable sand the shore could receive before planning any deliveries.', 'Explore Amity','spoil.html#amity']
 ]},
 {id:'pip',name:'Pip',species:'Pipi',route:'community',poster:1,action:'rocks on one foot and laughs',steps:[
  ['What would you change?', 'Start with a sketch of something your neighbours could use. Turn it into a design that people can try together in a 3D world.', 'Bring an idea','workforce.html#ideas'],
  ['Make one and try it.', 'Choose a part for the makerspace. Build a small prototype, see where it fails and leave notes for the next person.', 'Make a prototype','workforce.html#maker-lab'],
  ['Who keeps it working?', 'A good handover tells the next crew what stopped, what was checked and which part needs attention.', 'Join a handover','command-centre.html#scene/handover']
 ]},
 {id:'spanner',name:'Spanner',species:'Spanner crab',route:'energy',poster:11,action:'raises a silver nut to inspect it',steps:[
  ['Where does spare solar power go?', 'Picture a lift carrying a heavy load. When the sun is out, a motor winds a cable and lifts the weight.', 'Watch the lift','command-centre.html#scene/gravity'],
  ['How much comes back?', 'Lowering the weight turns the motor as a generator. Compare a short drop near the ferry with a longer one under a hill.', 'Compare the drops','island-tour.html#power'],
  ['What needs power first?', 'If the grid goes down, decide which services have to keep running and how long the reserve needs to last.', 'Plan for an outage','resilience.html']
 ]}
]
// A short gesture followed by a quiet rest. Hold the expressive pose briefly.
// Avoid a second blink on the way back from a greeting.
export function sequence(id){
 const castMember=cast.find(c=>c.id===id)
 if(!castMember)throw Error('Unknown guide')
 const returning=({nipper:[10,9,8,5,4,3,2,1],sandy:[10,9,8,6,5,4,3,2,1]})[id]||[10,9,8,7,6,5,4,3,2,1]
 const frames=[0,1,2,3,4,5,6,7,8,9,10,11,...returning]
 const start=frames.indexOf(castMember.poster)
 const beat=({blue:115,pip:105,sandy:110,spanner:115})[id]||100
 const cycle=frames.slice(start).concat(frames.slice(0,start))
 const times=cycle.map(i=>[i,i===11&&id!=='blue'?400:beat])
 times.push([castMember.poster,6000-times.reduce((sum,[,ms])=>sum+ms,0)])
 return times
}
