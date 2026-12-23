const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {pages} = require('../public/page-directory.js');
const {stopFor} = require('../public/tour-scenes.js');
const root = path.join(__dirname,'../public');
const read = file => fs.readFileSync(path.join(root,file),'utf8');

test('Every Sandworm page includes the reminder once and the directory lists the log', () => {
  for (const file of fs.readdirSync(root,{recursive:true}).filter(name=>name.endsWith('.html'))) {
    const html = read(file);
    assert.equal(html.match(/<script defer src="site-updates\.js"><\/script>/g)?.length,1,file);
    assert.match(html,/<header class="mast"|<a href="licence.html" rel="license"/,file);
  }
  assert.equal(pages.filter(p=>p.href==='updates.html' && p.title==='Update log').length,1);
});

test('One island journey comes before technical choices on the homepage and in the command centre', () => {
  for (const [file,technical] of [['index.html','command-centre.html#journey'],['command-centre.html','#scene/garden']]) {
    const html = read(file);
    const content = html.slice(html.indexOf(file==='index.html'?'<main ':'<header '));
    const quick = content.match(/<a class="quick-tour" href="island-tour.html">.*?Island journey.*?Maps, machines &amp; community.*?<\/a>/);
    assert.ok(quick,file);
    assert.ok(html.includes('href="https://github.com/auraofintelligence/sandworm-island-infrastructure"'),file);
    assert.ok(content.indexOf('href="'+technical+'"') > quick.index,file);
    assert.match(html,/href="tour-link\.css(?:\?[^"]*)?"/);
    assert.equal(html.match(/href="island-tour\.html"/g)?.length,1);
  }
  assert.equal(pages.filter(p=>p.href==='island-tour.html' && p.title.startsWith('Island journey')).length,1);
  assert.match(read('updates.html'),/href="island-tour.html"/);
  const firstShortcut = read('site.js').match(/add\(shortcut,'([^']+)'/);
  assert.equal(firstShortcut[1],'island-tour.html');
});

test('Tour navigation makes no timed promises and offers no length selector', () => {
  for(const file of ['index.html','command-centre.html','command-centre.js','page-directory.js','site.js','updates.html']){
    const source=read(file);
    assert.doesNotMatch(source,/5,\s*15 or 30 min|island-tour\.html#\d|tour-link\.js|data-tour-route|(?:tour|visit) [^<>\n]{0,25}\d+ minutes?/i,file);
    // Named scenes are valid entry points. The old duration routes are not.
    for(const [,fragment] of source.matchAll(/island-tour\.html#([^'"\s]*)/g))assert.ok(stopFor(fragment),file+'#'+fragment);
  }
});

test('The page register is accessible from the log and both technical menus', () => {
  const html=read('updates.html');
  assert.equal(pages.filter(p=>p.href==='page-register.html'&&p.title==='Page register').length,1);
  assert.match(html,/href="page-register\.html">Page register<\/a>/);
  assert.equal(html.match(/<script type="module" src="register-alerts\.js"><\/script>/g)?.length,1);
  const target=html.indexOf('<section id="related-updates" hidden></section>');
  assert.ok(target>0&&target<html.indexOf('<time '));
  assert.match(read('site.js'),/add\(shortcut,'page-register\.html','Page register'\)/);
  assert.match(read('command-centre.html'),/href="page-register\.html">Page register<\/a>/);
});

test('The Pages view counts destinations, excluding duplicate shortcuts to the register and log', t => {
  const previous=Object.getOwnPropertyDescriptor(globalThis,'document');
  const nodes={player:{replaceChildren(){}},explore:{}};
  const doc={body:{classList:{toggle(){}}},getElementById:id=>nodes[id]};
  Object.defineProperty(globalThis,'document',{value:doc,configurable:true});
  t.after(()=>{
    if(previous)Object.defineProperty(globalThis,'document',previous);
    else delete globalThis.document;
  });
  require('../public/journey.js').display('pages');
  const [heading,entries]=nodes.explore.innerHTML.split('<div class="shelves directories">');
  assert.ok(heading.includes('<h2>'+pages.length+' pages</h2>'));
  assert.match(heading,/href="page-register\.html">Page register<\/a>/);
  assert.match(heading,/href="updates\.html">Update log<\/a>/);
  const destinations=[...entries.matchAll(/href="([^"]+)"/g)].map(m=>m[1]);
  assert.deepEqual(destinations.sort(),pages.map(page=>page.href).sort());
});

test('Command centre search takes visitors directly to the tour and change history', t => {
  const previous = Object.getOwnPropertyDescriptor(globalThis,'location');
  Object.defineProperty(globalThis,'location',{value:new URL('https://example.test/command-centre.html'),configurable:true});
  t.after(()=>{
    if (previous) Object.defineProperty(globalThis,'location',previous);
    else delete globalThis.location;
  });
  const search = require('../public/journey.js').makeSearch({},[]);
  for(const query of ['quick tour','highlights','island journey']){
    assert.equal(search(query)[0][3],'island-tour.html',query);
  }
  assert.equal(search('update log')[0][3],'updates.html');
  assert.equal(search('page register')[0][3],'page-register.html');
});

test('Public log has a dated entry, both yard routes and working local destinations', () => {
  const html = read('updates.html');
  assert.match(html,/<time datetime="2026-12-15">15 December 2026<\/time>/);
  assert.match(html,/refresh regularly/);
  const links = [...html.matchAll(/<a [^>]*href="([^"]+)"/g)].map(m=>m[1].replaceAll('&amp;','&'));
  assert.ok(links.includes('mallon-yard.html?view=entry'));
  assert.ok(links.includes('mallon-yard.html?site=south&view=loading&step=entry'));
  for (const href of links) {
    const {host,pathname,hash} = new URL(href,'https://example.test/updates.html');
    // Links to other sites, such as Luke's own in the footer, are not local pages.
    if (host!=='example.test') continue;
    const source = read(pathname.slice(1));
    if (hash && pathname==='/island-tour.html') assert.ok(stopFor(hash),href);
    else if (hash) assert.ok(source.includes('id="'+hash.slice(1)+'"'),href);
  }
});

test('The inline reminder leaves the journey player and interactive models uninterrupted', () => {
  for (const mode of ['chapter','centre','yard','log']) {
    const nodes = [];
    const insert = value => nodes.push(value);
    const licence = {after:insert,parentElement:{matches:()=>false}};
    const document = {
      getElementById:id=>mode==='log'||nodes.find(n=>n.id===id),
      querySelector:selector=>({
        'header.mast':mode==='chapter'?{after:insert}:null,
        '#centreTitle':mode==='centre'?{closest:()=>({prepend:insert})}:null,
        'a[rel="license"]':licence
      })[selector],
      createElement:tag=>({tag,style:{},append(...parts){this.parts=parts},setAttribute(k,v){this[k]=v}})
    };
    // No timers, location, storage, overlays or dialog methods available.
    const script = read('site-updates.js');
    vm.runInNewContext(script,{document});
    vm.runInNewContext(script,{document});
    if (mode==='log') {
      assert.equal(nodes.length,0);
      continue;
    }
    assert.equal(nodes.length,1);
    const link = mode==='yard'?nodes[0]:nodes[0].parts[0];
    assert.equal(link.href,'updates.html');
    assert.match(link.title,/any time.*Refresh regularly/);
    if (mode==='yard') {
      assert.equal(link.target,'_blank');
      assert.match(link['aria-label'],/opens in a new tab/);
    } else assert.ok(nodes[0].parts.includes(link.title));
  }
});
