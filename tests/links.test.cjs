'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..','public');
test('Sources and image links open separately. Local pages and downloads stay here.',()=>{
  let n=0;
  for(const file of fs.readdirSync(root).filter(n=>n.endsWith('.html'))){
    const html=fs.readFileSync(path.join(root,file),'utf8');
    for(const [a] of html.matchAll(/<a\b[^>]*>/gi)){
      const url=a.match(/\bhref=["']([^"']+)["']/i)?.[1];
      if(!url)continue;
      const outside=/^(?:https?:)?\/\//i.test(url)&&!/^https?:\/\/sandworm-subterranean-systems\.auraofintelligence\.workers\.dev\//i.test(url);
      const image=/\.(webp|avif|gif|jpe?g|png|svg|pdf)([?#]|$)/i.test(url);
      const separate=(outside||image)&&!/\sdownload\b/i.test(a);
      assert.equal(a.includes('target="_blank"'),separate,file+' '+url);
      if(separate){assert.match(a,/rel="[^"]*\bnoopener\b/,file+' '+url);n++}
    }
  }
  assert.ok(n>0);
});