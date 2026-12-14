'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname,'..','public');
const read = f => fs.readFileSync(path.join(root,f),'utf8');
const game = read('possibilities.html');
const api = import('../public/possibilities-data.js');
const version = (scene, tune) => ({
  format:'sandworm.story.1', saved: Date.now(), name:'A spare afternoon',
  idea:'Leave a space next to the bench.\nTwo people, one tune.', future:'What came next?', scene, tune
});

test('Each scene and related chapter link to each other and each turn has a future',async ()=>{
  const {stories,startingPoint,invitations} = await api;
  const ids = [...game.matchAll(/<a id="(\w+)" href="#\1">/g)].map(m=>m[1]);
  assert.deepEqual(ids,Object.keys(stories));
  for(const key of ids.filter(k=>k!=='own')){
    const story = stories[key], [page,id] = story.link[1].split('#');
    assert.ok(read(page).includes('id="'+id+'"'));
    assert.ok(read(page).includes('href="possibilities.html#'+key+'"'));
    assert.equal(story.paths.length,2);
    const [a,b] = [0,1].map(n=>startingPoint(key,n));
    for(const name of ['now','decision','later']){
      assert.ok(a[name] && b[name]);
      assert.notEqual(a[name], b[name]);
    }
  }
  for(const file of fs.readdirSync(root).filter(f=>f.endsWith('.html'))){
    for(const [,id] of read(file).matchAll(/possibilities\.html\?idea=(\w+)#own/g)){
      assert.ok(Object.hasOwn(invitations,id),file+' → '+id);
      assert.ok(invitations[id][1].length>50);
    }
  }
});

test('A file preserves words, an edited tune and its own starting scene independently',async ()=>{
  const {readVersion,startingPoint,stories,exampleTune} = await api;
  for(const key of Object.keys(stories)){
    const original = version(startingPoint(key, key==='own'?0:1), [...exampleTune]);
    original.tune[5] = 1;
    const copy = readVersion(JSON.parse(JSON.stringify(original)));
    assert.deepEqual(copy,original);
    copy.tune[5] = 4;
    copy.scene.start = 'A new story';
    assert.equal(original.tune[5],1);
    assert.equal(original.scene.start,stories[key].start);
    assert.equal(exampleTune[5],0);
  }
});

test('Incomplete files, extra notes, unknown scenes and oversized fields are rejected',async ()=>{
  const {readVersion,startingPoint,exampleTune} = await api;
  const good = version(startingPoint('travel',0),exampleTune);
  for(const attrs of [
    {idea:42},{name:''},{name:'a'.repeat(91)},{saved:'today'},{format:'route'},
    {tune:[0]},{tune:[...exampleTune,4]},{tune:Array(8).fill(7)},
    {scene:{...good.scene,key:'constructor'}},{scene:{...good.scene,choice:3}},
    {scene:{...good.scene,now:'a'.repeat(2000)}}
  ]) assert.throws(()=>readVersion({...good,...attrs}));
  assert.deepEqual(readVersion({...good,other:'ignore'}),good);
  assert.throws(()=>readVersion(null));
});

test('The story tools use local files and text, with no data submission or external assets',()=>{
  const js = read('possibilities.js')+read('possibilities-data.js');
  assert.doesNotMatch(js,/\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|\.innerHTML\b|insertAdjacentHTML/);
  assert.doesNotMatch(game,/<form\b|(?:src|href)="(?:https?:)?\/\//);
  assert.match(js,/localStorage\.setItem/);
  assert.match(js,/readVersion\(JSON\.parse\(await file\.text\(\)\)\)/);
  for(const [,id] of js.matchAll(/\$\('([\w-]+)'\)/g)) assert.ok(game.includes('id="'+id+'"'),id);
});
