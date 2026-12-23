'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '../public');
const read = file => fs.readFileSync(path.join(root, file));
const pages = fs.readdirSync(root,{recursive:true}).filter(f=>f.endsWith('.html'));

test('Every HTML page loads the full Sandworm icon and links to the public licence', () => {
  for (const file of pages) {
    const html = read(file).toString();
    const head = html.split('</head>')[0];
    assert.equal(head.match(/<link rel="icon"/g)?.length,1,file);
    assert.match(head,/<link rel="icon" type="image\/png" sizes="78x78" href="sandworm-mark-full.png">/,file);
    assert.match(head,/<link rel="license" href="licence.html">/,file);
    assert.doesNotMatch(html,/src="sandworm-mark\.png"/,file);
    if(file!=='licence.html')assert.match(html,/<a href="licence.html" rel="license"[^>]*>[^<]*Licence<\/a>/,file);
  }
});

test('Browser and fallback favicon files contain the declared PNG sizes', () => {
  function check(frame,size){
    assert.equal(frame.subarray(1,4).toString(),'PNG');
    assert.equal(frame.readUInt32BE(16),size);
    assert.equal(frame.readUInt32BE(20),size);
  }
  check(read('sandworm-mark-full.png'),78);
  const ico=read('favicon.ico');
  assert.equal(ico.readUInt16LE(2),1);
  assert.equal(ico.readUInt16LE(4),3);
  [16,32,48].forEach((size,i)=>{
    const at=6+16*i;
    const offset=ico.readUInt32LE(at+12);
    assert.equal(ico[at],size);
    assert.equal(ico[at+1],size);
    check(ico.subarray(offset,offset+ico.readUInt32LE(at+8)),size);
  });
});

test('Published licence and download reproduce the entire Sandworm licence', () => {
  const terms=read('../LICENCE.md').toString().replace(/\r/g,'');
  const html=read('licence.html').toString();
  const article=html.match(/<article>([\s\S]+?)<\/article>/)[1];
  const normalise=s=>s.replace(/\s+/g,' ').trim();
  assert.equal(read('LICENCE.md').toString().replace(/\r/g,''),terms);
  assert.equal(normalise(article.replace(/<[^>]+>/g,' ').replaceAll('&amp;','&')),
    normalise(terms.replace(/^(?:#{1,2}|-) /gm,'')));
  assert.equal(article.match(/<h2 /g)?.length,7);
  for (const target of ['LICENCE.md','three-LICENSE.txt','qsat-credits.txt']) {
    assert.ok(html.includes('href="'+target+'"') && read(target).length>0,target);
  }
});

test('Every footer and the licence link to Luke’s own site', () => {
  for (const file of pages) {
    const html = read(file).toString(), foot = html.match(/<footer[^]*<\/footer>/)?.[0], links = s => s.split('href="https://strangebuttrue.xyz"').length-1;
    // The Mallon yard uses its footer for buttons, so the link sits by the licence.
    if (foot) assert.equal(links(foot.includes('<button')?html:foot),1,file);
  }
  const terms = read('licence.html').toString().match(/<article>([\s\S]+?)<\/article>/)[1];
  assert.ok(terms.includes('href="https://strangebuttrue.xyz"') && read('LICENCE.md').includes('https://strangebuttrue.xyz'));
});
