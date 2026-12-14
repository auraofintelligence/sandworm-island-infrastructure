'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname,'..','public');
const read = f => fs.readFileSync(path.join(root,f),'utf8');
const universe = 'https://auraofintelligence.github.io/i-C-infinity-music-universe/';
const album = 'https://auraofintelligence.github.io/redlands-mayoral-campaign/music.html#top';

test('The Gumpi music section credits the two local songs and links only to the artist’s catalogues',()=>{
  const music = read('gumpi.html').split('<section id="ferry-songs">')[1].split('</section>')[0];
  const links = [...music.matchAll(/href="([^"]+)"/g)].map(m=>m[1]);
  assert.deepEqual(links,[
    universe+'songs/straddie-fun-05-gumpi-ferry-terminal-groove/',
    universe+'songs/straddie-fun-07-gumpi-ferry-terminal-trip/',
    album, universe
  ]);
  for(const url of [album,universe]) assert.ok(read('sources.html').includes(url));
  assert.doesNotMatch(music, /<iframe|data-youtube|<audio/);
});

test('Ferry connections lead with the proposal and stations. Music is in the footer',()=>{
  const centre = read('command-centre.js');
  const gumpi = centre.slice(centre.indexOf('const areas='),centre.indexOf(' straddie:['));
  assert.match(gumpi,/'Ferry proposal'.*?\r?\n\s*\['rail','Stations in 3D'/);
  assert.doesNotMatch(gumpi,/music|song/i);
  assert.match(read('command-centre.html'),/<footer>.*href="gumpi.html#ferry-songs"/);
});

test('Infrastructure pages and controls no longer send visitors to the story game',()=>{
  for(const file of fs.readdirSync(root).filter(p=>/\.(html|js)$/.test(p))){
    assert.doesNotMatch(read(file),/One more song|possibilities\.html|possibilities-data\.js|shared-song|music-night|next-rehearsal|\bMia\b|\bGran\b|new AudioContext\(/i,file);
  }
});

test('Old bookmarks lead to the music section unless browser copies are available for export',async()=>{
  const page = read('possibilities.html'), script = page.match(/<script>([\s\S]*?)<\/script>/)[1];
  for (const data of [null,'[]','[{"name":"Example"}]','blocked']) {
    const nodes = {music:{href:'gumpi.html#ferry-songs'},saved:{hidden:true},export:{}};
    let redirected, blob;
    vm.runInNewContext(script,{
      document:{getElementById:id=>nodes[id]},
      location:{replace:url=>{redirected=url}},
      Blob, URL:{createObjectURL:value=>{blob=value;return 'blob:test'}},
      localStorage:{getItem(key){assert.equal(key,'sandworm.possibilities.1');if(data==='blocked')throw Error('unavailable');return data}}
    });
    if(data?.includes('Example')){
      assert.equal(redirected,undefined);
      assert.equal(nodes.saved.hidden,false);
      assert.equal(await blob.text(),data);
    } else assert.equal(redirected,nodes.music.href);
  }
});
