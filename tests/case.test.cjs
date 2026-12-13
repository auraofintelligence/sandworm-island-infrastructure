'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..','public');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const pages=Object.fromEntries(fs.readdirSync(root).filter(n=>n.endsWith('.html')).map(name=>[name,read(name)]));
const packages=JSON.parse(read('gumpi-tools.js').match(/const sources=(.*?);/)[1]);
test('The published pages link to local files and working section IDs',()=>{
 const failed=[];
 for(const [file,html] of Object.entries(pages)){
  const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
  if(ids.length!==new Set(ids).size)failed.push(file+' duplicate ID');
  for(const [,url] of html.matchAll(/\b(?:src|href)="([^"]+)"/g)){
   if(/^(?:\w+:|\/\/)/i.test(url))continue;
   const [filePart,hash]=url.split('#'),name=filePart.split('?')[0]||file;
   const part=hash?.replace(/^panel-/,'');
   const dynamic=name==='gumpi-costs.html'&&hash?.startsWith('panel-')&&(Object.hasOwn(packages,part)||(part==='funding'&&read('gumpi-tools.js').includes("panel('bid-fields','funding'")));
   if(!fs.existsSync(path.join(root,name))||(hash&&pages[name]&&!pages[name].includes('id="'+hash+'"')&&!dynamic))failed.push(file+' → '+url);
  }
 }
 assert.deepEqual(failed,[]);
});
test('Each of the twelve terminal packages leads to its design and evidence',()=>{
 assert.equal(Object.keys(packages).length,12);
 for(const [design,rows] of Object.values(packages)){
   const [page,id]=design.split('#');
   assert.ok(pages[page+'.html'].includes('id="'+id+'"'),design);
   for(const [n] of rows)assert.ok(pages['gumpi-evidence.html'].includes('id="item-'+n+'"'),String(n));
 }
});
test('Station access, route and build comparison use the same underground network',()=>{
 const access=pages['gumpi-access.html'],register=read('gumpi-register.csv');
 for(const id of ['loop-map','sites','stations','journey','station-prices'])assert.ok(access.includes('id="'+id+'"'));
 for(const area of ['mallon','one','junner'])assert.ok(access.includes('class="sketch-'+area+'"'));
 assert.doesNotMatch(register+access,/surface option and an underground option|surface network|surface train/i);
 const records=pages['gumpi-evidence.html'].match(/class="record" data-status/g);
 assert.equal(register.trim().split(/\r?\n/).length-1,records.length);
 assert.ok(register.includes('Underground passenger stations'));
});
