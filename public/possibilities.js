import {stories, startingPoint, invitations, exampleTune, noteNames, readVersion, libraryKey} from './possibilities-data.js';

const $ = id => document.getElementById(id);
const say = (id, text) => { $(id).textContent = text; };
function button(text, click) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = text;
  b.addEventListener('click', click);
  return b;
}

const tabs = [...$('chapters').querySelectorAll('a')];
const keys = tabs.map(t=>t.id);
const drafts = new Map();
let current, scene, base;
const starter = $('starter');
for (const [id,[name]] of Object.entries(invitations)) starter.add(new Option(name,id));
const requestedIdea = new URLSearchParams(location.search).get('idea');
if(Object.hasOwn(invitations,requestedIdea)) starter.value = requestedIdea;
function keepDraft() {
  drafts.set(current, {scene, base, name:$('name').value, idea:$('idea').value, future:$('future').value});
}
function setScene(value) {
  scene = value;
  say('where', scene.setting);
  say('title', scene.scene);
  say('start', scene.start);
  say('prompt', scene.prompt);
  for (const [i,b] of [...$('paths').children].entries()) b.setAttribute('aria-pressed', String(i === scene.choice));
  $('result').hidden = current === 'own';
  $('wild').hidden = current !== 'own';
  say('now', scene.now);
  say('later', scene.later);
  reveal(false);
  say('context', scene.decision ? scene.scene+' · '+scene.decision : 'Make a new beginning. A place, a person and a wish are enough.');
  say('message', '');
}
function reveal(show) {
  $('later').hidden = !show;
  $('jump').setAttribute('aria-expanded', String(show));
  say('jump', show ? 'Back to this moment' : scene.time+' →');
}
$('jump').onclick = () => reveal($('later').hidden);

function showStory(key) {
  if (current === key) return;
  if (current) keepDraft();
  current = key;
  const story = stories[key], draft = drafts.get(key);
  base = draft?.base || '';
  $('from').hidden = !base;
  say('from', base ? 'Working from a copy of “'+base+'”.' : '');
  for (const field of ['name','idea','future']) $(field).value = draft?.[field] || '';
  for (const t of tabs) {
    if(t.id === key) t.setAttribute('aria-current','step');
    else t.removeAttribute('aria-current');
  }
  say('question', story.question);
  $('paths').replaceChildren(...story.paths.map(([label], i)=>button(label,()=>{
    setScene(startingPoint(key,i));
  })));
  setScene(draft?.scene || startingPoint(key,0));
  say('related', story.link[0]);
  $('related').href = story.link[1];
  const next = tabs[(keys.indexOf(key)+1)%keys.length];
  $('next').href = next.hash;
  say('next', (next.id === 'own' ? 'Start your own' : next.textContent)+' →');
}
function navigate() {
  const hash = location.hash.slice(1);
  if(keys.includes(hash)) showStory(hash);
  else if(!current) showStory('travel');
}
window.addEventListener('hashchange', navigate);
navigate();

const showStarter = () => say('spark',invitations[starter.value][1]);
showStarter();
starter.onchange = showStarter;
$('another').onclick = () => {
  starter.selectedIndex = (starter.selectedIndex+1)%starter.options.length;
  showStarter();
};
$('use').onclick = () => {
  const idea = $('idea'), text = $('spark').textContent;
  if(!idea.value.trim()) idea.value = text+'\n';
  else if(idea.value.length+text.length+3 <= idea.maxLength) idea.value += '\n\n'+text+'\n';
  else say('message','There’s no room left to add this beginning. Your words are unchanged.');
  idea.focus();
  idea.setSelectionRange(idea.value.length,idea.value.length);
};

// A local eight-beat instrument. Editing remains available without audio.
let tune = [...exampleTune], audio, timer, position = 0;
const frequencies = [261.63,293.66,329.63,392,440,523.25];
$('mute').onclick = () => {
  const muted = $('mute').getAttribute('aria-pressed') !== 'true';
  $('mute').setAttribute('aria-pressed', String(muted));
  say('sound', muted ? 'Sound off. Follow the highlighted notes.' : '');
};
function tone(n) {
  if($('mute').getAttribute('aria-pressed') === 'true') return;
  try {
    audio ??= new AudioContext();
    if(audio.state === 'suspended') audio.resume().catch(soundOff);
    const osc = audio.createOscillator(), gain = audio.createGain(), t = audio.currentTime;
    osc.type = 'sine';
    osc.frequency.value = frequencies[n];
    gain.gain.setValueAtTime(0.0001,t);
    gain.gain.exponentialRampToValueAtTime(0.12,t+.016);
    gain.gain.exponentialRampToValueAtTime(0.0001,t+.43);
    osc.connect(gain).connect(audio.destination);
    osc.start(t);
    osc.stop(t+.44);
  } catch { soundOff(); }
}
function soundOff() { say('sound','Audio is unavailable. The notes still work by sight.'); }
function updateNote(i) {
  const b = $('notes').children[i];
  b.textContent = noteNames[tune[i]] === 'High C' ? 'C↑' : noteNames[tune[i]];
  b.setAttribute('aria-label','Change note '+(i+1)+', now '+noteNames[tune[i]]);
  b.style.setProperty('--height',(34+12*tune[i])+'%');
}
function stop() {
  clearTimeout(timer);
  timer = null;
  position = 0;
  for(const b of $('notes').children) b.classList.remove('sounding');
  say('play','▶ Play tune');
}
function beat() {
  if(position === tune.length) return stop();
  for(const [i,b] of [...$('notes').children].entries()) b.classList.toggle('sounding',i === position);
  tone(tune[position++]);
  timer = setTimeout(beat,430);
}
function setTune(notes) {
  stop();
  tune = [...notes];
  tune.forEach((n,i)=>updateNote(i));
}
for (let i=0; i<tune.length; i++) {
  $('notes').append(button('',()=>{
    stop();
    tune[i] = (tune[i]+1)%noteNames.length;
    updateNote(i);
    tone(tune[i]);
    say('message','');
  }));
  updateNote(i);
}
$('play').onclick = () => {
  if(timer) return stop();
  say('play','■ Stop tune');
  beat();
};
$('reset').onclick = () => { setTune(exampleTune); say('message',''); };
document.addEventListener('visibilitychange',()=>{ if(document.hidden) stop(); });

// No network storage. An opened file is previewed before it can affect a draft.
const version = () => readVersion({
  format:'sandworm.story.1', saved:Date.now(), scene, tune,
  name:$('name').value.trim() || (current === 'own' ? 'My own story' : scene.scene),
  idea:$('idea').value, future:$('future').value
});
const getCopies = () => {
  const items = JSON.parse(localStorage.getItem(libraryKey) || '[]');
  if(!Array.isArray(items)) throw Error('Bad library');
  return items.map(readVersion);
};
function changeCopies(fn) {
  try {
    const copies = fn(getCopies());
    localStorage.setItem(libraryKey,JSON.stringify(copies));
    listCopies();
    return true;
  } catch {
    say('library-status','Browser storage isn’t available. You can still use story files.');
    return false;
  }
}
let opened;
function preview(item) {
  opened = item;
  say('version-name',item.name);
  say('version-start',item.scene.start);
  say('version-turn',[item.scene.decision,item.scene.now,item.scene.later].filter(Boolean).join(' '));
  say('version-idea',item.idea);
  say('version-future',item.future);
  say('version-tune','Notes · '+item.tune.map(n=>noteNames[n]).join('  '));
  $('preview').hidden = false;
  $('version-name').tabIndex = -1;
  $('version-name').focus();
  $('preview').scrollIntoView({block:'nearest'});
}
function listCopies() {
  $('copies').replaceChildren();
  try {
    const copies = getCopies();
    say('library-status',copies.length ? '' : 'No stories saved in this browser yet.');
    for(const item of copies) {
      const row = document.createElement('div');
      row.className = 'row';
      const when = new Date(item.saved).toLocaleString('en-AU',{dateStyle:'medium',timeStyle:'short'});
      const remove = button('Delete',()=>{
        if(!confirm('Remove “'+item.name+'” from this browser?')) return;
        if(changeCopies(list=>list.filter(c=>JSON.stringify(c)!==JSON.stringify(item)))) {
          if(opened === item) $('preview').hidden = true;
          $('open').focus();
        }
      });
      remove.setAttribute('aria-label','Delete '+item.name+', '+when);
      row.append(button(item.name+' · '+when,()=>preview(item)),remove);
      $('copies').append(row);
    }
  } catch {
    say('library-status','Can’t read browser storage here. You can still open and download files.');
  }
}
$('save').onclick = () => {
  const item = version();
  say('message',changeCopies(items=>[item,...items]) ?
    'Saved “'+item.name+'” in My stories below.' : 'Couldn’t save here. Try Download story file instead.');
};
for (const id of ['name','idea','future']) $(id).oninput = () => say('message','');
$('download').onclick = () => {
  const item = version(), link = document.createElement('a');
  const url = URL.createObjectURL(new Blob([JSON.stringify(item,null,2)],{type:'application/json'}));
  link.href = url;
  link.download = (item.name.replace(/[^a-z0-9]+/gi,'-').slice(0,64)||'my')+'-story.json';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
  say('message','Open the downloaded file in My stories to pick up here again.');
};
$('open').onclick = () => $('file').click();
$('file').onchange = async () => {
  const file = $('file').files[0];
  if(!file) return;
  $('file').value = '';
  $('preview').hidden = true;
  try {
    if(file.size > 128*1024) throw Error('Too big');
    const item = readVersion(JSON.parse(await file.text()));
    say('library-status','File preview only. No copy has been saved.');
    preview(item);
  } catch {
    say('library-status','Couldn’t open that file. Choose a JSON story downloaded from this game.');
  }
};
$('close').onclick = () => { $('preview').hidden = true; $('open').focus(); };
$('continue').onclick = () => {
  const key = opened.scene.key;
  keepDraft();
  const prior = drafts.get(key);
  if((prior?.idea || prior?.future || prior?.name || tune.some((v,i)=>v!==exampleTune[i])) &&
      !confirm('Replace the open draft for this scene and the current tune? Saved copies will stay in My stories.')) return;
  drafts.set(key,{...opened,base:opened.name});
  current = null;
  showStory(key);
  setTune(opened.tune);
  $('preview').hidden = true;
  history.replaceState(null,'','#'+key);
  $('story').focus();
  $('story').scrollIntoView({block:'start'});
};
window.addEventListener('storage',e=>{ if(e.key===libraryKey || !e.key) listCopies(); });
listCopies();
