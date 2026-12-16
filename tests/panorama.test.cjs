'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..','public');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
const viewer=read('gumpi-360.js');
const photos=[...viewer.matchAll(/^\s*(\w+): \['([^']+\.webp)'/gm)].map(m=>m.slice(1));
test('Only the spherical viewer can reference panorama files, including in share cards',()=>{
  assert.ok(photos.length>=4);
  for(const [,file] of photos)assert.ok(fs.existsSync(path.join(root,'images',file)),file);
  const banned=[...photos.map(([,file])=>file),'gumpi-site.webp'];
  for (const name of fs.readdirSync(root,{recursive:true})){
    if(!/\.(html|css|js|json|xml|md)$/i.test(name)||name==='gumpi-360.js')continue;
    let text=read(name);
    if(name==='page-history.json'){
      // The update register indexes actual source filenames as plain text.
      // Keep checking all editorial fields and reject links or embeds there.
      const record=JSON.parse(text);
      for(const item of [...Object.values(record.pages),...record.history]){
        assert.ok(item.files.every(path=>/^[a-zA-Z0-9_./ -]+$/.test(path)));
        delete item.files
      }
      delete record.digests;
      text=JSON.stringify(record)
    }
    for (const file of banned)assert.equal(text.includes(file),false,name+' displays '+file+' outside the viewer');
    assert.doesNotMatch(text,/(?:360-\d+|[\w-]+-360)\.(?:jpe?g|webp|png)/i,name);
  }
});
test('Each Gumpi viewer offers all locations and starts in the right place',()=>{
  for(const [page,scene] of [['gumpi','berth'],['gumpi-terminal','rocks'],['gumpi-access','approach']]){
    const html=read(page+'.html');
    assert.equal(html.match(/class="field360"/g)?.length,1);
    assert.ok(html.includes('data-initial="'+scene+'"'));
    assert.match(html,/src="gumpi-360.js"/);
    assert.match(html,/href="gumpi-360.css"/);
    for(const [key] of photos)assert.ok(html.includes('<option value="'+key+'">'),key);
  }
});