// Original fiction inspired by Luke Hayes’s five proposals. No live requests or readings.
export const stories = {
  travel: {
    where: 'Dunwich · Saturday morning',
    title: 'Time for one more song?',
    start: 'Mia comes over on the ferry to see Gran. She follows the sound of a guitar into a hall and learns half a song. At lunch, Gran hums the other half. They’ve never played together. Mia has a boat to catch this afternoon.',
    question: 'How would you give them time together?',
    paths: [
      ['Join the afternoon session', 'The host invites them to play first. Gran asks for a few minutes to warm up. Mia can feel herself watching the clock.',
       'This time Mia leaves the afternoon free. Gran says her favourite bit last time was laughing together when they lost their place. How much room would you leave for a second go?'],
      ['Take the tune down to the water', 'They sit on a bench, tapping the rhythm on their lunch boxes. A stranger recognises it and asks to join in. Gran looks at Mia. She’d been looking forward to an afternoon for two.',
       'A year later Mia remembers the bench better than the tune. She wants to take Gran back. What would make that little spot worth keeping as the waterfront changes?']
    ],
    time: 'On the next visit',
    prompt: 'Mia’s map can mark a stop. What would she like to remember about it, and what might she keep to herself?',
    link: ['Try the journey to One Mile', 'mobility.html#shared-song']
  },
  verse: {
    where: 'Junner Street · A gathering at the proposed hall',
    title: '“I came to play.”',
    start: 'The host saves Gran a front-row spot. She’s brought her instrument and wants to play alongside Mia. At a Verse Box, a proposed public design station, a neighbour offers to help them try a different layout.',
    question: 'Where would you put the band?',
    paths: [
      ['Bring the band into a circle', 'Gran can see Mia’s fingers and pick up the chord changes. A ferry arrives. People wheeling bags have to cross the circle to get to the door.',
       'A dance group takes over the hall and a child asks to sit inside the circle to learn. The next version needs room for a beginner and a clear path for travellers. Which chairs would you move?'],
      ['Build a step-free stage', 'The duo can face the audience together. Their sketch gives the stage a long approach, right where passengers like to sit in the shade.',
       'The hall is due for a refit. A new tenant wants a kitchen. Could the stage blocks become a verandah for afternoon performances? What should the next designer know about getting on stage?']
    ],
    time: 'When the room changes hands',
    prompt: 'Gran wants to share her layout with another band. Which parts of the sketch would she take along, and which would she leave with the host?',
    link: ['Explore the Verse Box idea', 'sensorium.html#music-night']
  },
  support: {
    where: 'The waiting hall · The afternoon rush',
    title: '“Stay here with me.”',
    start: 'The music is getting loud. Gran wants a quieter seat beside Mia where they can still see the band. They settle in. A queue forms across the departure screen. Gran would like to know when boarding starts without telling the whole hall why she moved.',
    question: 'What could they try?',
    paths: [
      ['Ask for a quiet word', 'Gran asks the host to tell them when it’s time to go. They carry on chatting. The host’s shift ends before the ferry arrives. What would Gran like passed to the next host?',
       'On another visit Gran prefers to check for herself. How could she change yesterday’s arrangement without explaining herself all over again?'],
      ['Try a display by the seats', 'Gran can check the new display herself. Mia points out that its glare hides the players’ faces in the glass. They try a lower position together.',
       'Gran is moving house. She wants her new kitchen table to have the same feeling of being in the middle of things with a little quiet. What would she bring from the hall into her home?']
    ],
    time: 'When Gran wants something different',
    prompt: 'A meter could measure the noise here. Ask Gran where she still feels part of the gathering. How might her answer change the room?',
    link: ['Walk through the quiet corner', 'gumpi-terminal.html#quiet-seat']
  },
  youth: {
    where: 'After school · A young designer’s turn',
    title: 'A game from the back row',
    start: 'A young visitor sees Gran leaning sideways to read the screen. At home they make a model with a shoebox, string and a handful of coins for the queue. Gran offers to be the first player.',
    question: 'What would be fun to test?',
    paths: [
      ['Give Gran the controls', 'Gran moves the screen. The young designer adds another ferry queue. They end up moving the door instead. A friend wants to play without seeing their solution first.',
       'The designer has lost interest in ferry halls and is drawing a space station. A new player arrives upside down. What happens to their idea of a good view?'],
      ['Invent a signal you can feel', 'They tap a short pattern on the table to mean “boarding soon”. Mia thinks it means the music is starting. Gran invents a second pattern. Can a new player tell them apart?',
       'A friend wants to build a vibrating seat. The young designer would rather make the sounds. What would each like to learn, and which part of the experiment would they keep private?']
    ],
    time: 'Next school holidays',
    prompt: 'The young designer can keep a sketch, share one round with a mentor or put the whole thing away. What would they be excited to try next?',
    link: ['Play the game with coins and string', 'workforce.html#hall-game']
  },
  recovery: {
    where: 'Dunwich · Weeks after a storm',
    title: 'The first rehearsal back',
    start: 'The old hall is closed. The group has found a new place. Gran wants to lead the first song. She tries to ask for a lift at a practice kiosk. The connection drops. The request is still on the screen and nobody at the desk has seen it.',
    question: 'How might they pick up where she left off?',
    paths: [
      ['Take a note to the desk', 'Gran chooses what goes on the note. A host agrees to check back before lunch. The kiosk reconnects and a second copy arrives with an older time. How will the next shift know which one she meant?',
       'Gran made it to rehearsal. The group keeps the weekly check-in because other players enjoy the company. Who would like to host it, and what happens when they want a week off?'],
      ['Bring rehearsal closer', 'Gran suggests the covered courtyard near home. One player can now walk over. Another works nights and sleeps next door. What time might work for them both?',
       'Six months later the hall reopens. The courtyard has become a place where neighbours drop in. Would you keep both gatherings, move one or try something else?']
    ],
    time: 'Six months later',
    prompt: 'A log can show when a message arrived. What would tell Gran that someone had taken it on? What part of her week would she like back?',
    link: ['Try the handover with a friend', 'resilience.html#next-rehearsal']
  },
  own: {
    where: 'Any place · Any generation',
    title: 'Begin with someone you imagine',
    start: 'Give them something they’d love to do. You can start with a kitchen table, a whole city or a place nobody’s built yet.',
    question: 'Where does your story go?',
    paths: [],
    prompt: 'What would you want the next person to understand, change or question?',
    link: ['Explore the island projects', 'command-centre.html']
  }
};

export const invitations = {
  shelter: ['At the bus stop', 'A neighbour misses the long chats at the bus stop now that the shuttle arrives on cue. Where could two strangers strike up a conversation without anyone having to wait?'],
  shop: ['From bakery to dance floor', 'A baker has five years in a shop made of interlocking blocks. At the end of the lease a group of friends wants a dance studio. What would they love to find hidden in the walls?'],
  crew: ['A morning of your own', 'An island crew has a morning free because a robot checked the pipes overnight. One wants to teach welding, one wants to go fishing and one wants to sleep. What does a good week look like to each of them?'],
  kitchen: ['The kitchen table', 'A family is leaving a home where three generations cooked together. Which smells, sounds and rituals would they want to take into the new kitchen? Who gets to decide what is recorded?'],
  ocean: ['The first glimpse of the ocean', 'A child growing up in an underground city has never seen the sea. Imagine a room where they could feel the waves through the floor. What could someone living by the sea share with them? What might the child send back?'],
  orbit: ['A welcome under another sky', 'Two hundred years from now, someone under another sky opens a design for a ferry hall. Which tiny detail would tell them how people here welcomed a stranger?'],
  workshop: ['A young inventor', 'A teenager wants to make a controller their friend can play with one hand. The friend wants the first game to be a ridiculous race against a pelican. Who gets to teach whom? What would they try before showing the club?'],
  holiday: ['A holiday without a timetable', 'Four friends want four different weekends. One loves crowds, one wants to draw alone, one misses home and one likes to go wherever the others go. Which moment would they all like to share? What could they leave unplanned?'],
  repairs: ['After the waters recede', 'The power is back. An old neighbour’s workbench is gone, along with the place where local kids brought their bikes to be fixed. How could the kids help bring it back in a way the neighbour would enjoy?'],
  home: ['A room beneath a home', 'One household imagines a cool room downstairs for night workers to sleep. Next door someone dreams of a pottery studio. A generation later the street imagines connecting its rooms. Which spaces would people want to share? What might stay private?'],
  night: ['A town awake at midnight', 'A night worker finishes a shift hungry and looking for company. There is fresh food available all night. Every table is empty. How could people find each other without anyone having to announce where they are?']
};

// Keep a readable snapshot of the example with each version so later wording changes
// cannot silently change the story that a player responded to.
export function startingPoint(key, choice) {
  const story = stories[key];
  const path = story.paths[choice];
  return {key, choice, scene:story.title, setting:story.where, start:story.start,
    decision:path?.[0] || '', now:path?.[1] || '', later:path?.[2] || '', time:story.time || '', prompt:story.prompt};
}
export const limits = {name:90, idea:1800, future:1800};
export const libraryKey = 'sandworm.possibilities.1';
export const exampleTune = [0, 2, 3, 2, 1, 0, 1, 0];
export const noteNames = ['C', 'D', 'E', 'G', 'A', 'High C'];

export function readVersion(value) {
  const bad = () => { throw new Error('Choose a Sandworm story file made on this page.'); };
  if (!value || value.format !== 'sandworm.story.1' || !value.scene || !Array.isArray(value.tune)) bad();
  const {scene, tune, saved, format} = value;
  if (!Object.hasOwn(stories, scene.key) || typeof scene.key !== 'string' ||
      !Number.isInteger(scene.choice) || scene.choice < 0 || scene.choice > Math.max(0,stories[scene.key].paths.length-1) ||
      tune.length !== exampleTune.length || !tune.every(n=>Number.isInteger(n) && n>=0 && n<noteNames.length) ||
      !Number.isSafeInteger(saved) || saved<=0 || saved>8640000000000000) bad();
  const clean = {format, saved, scene:{key:scene.key, choice:scene.choice}, tune:[...tune]};
  for(const key of ['scene','setting','start','decision','now','time','later','prompt']){
    if (typeof scene[key] !== 'string' || scene[key].length > 1800) bad();
    clean.scene[key] = scene[key];
  }
  for(const [key,max] of Object.entries(limits)){
    if(typeof value[key] !== 'string' || value[key].length>max) bad();
    clean[key] = value[key];
  }
  if(!clean.name.trim()) bad();
  return clean;
}
