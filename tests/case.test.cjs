'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..','public');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const pages=Object.fromEntries(fs.readdirSync(root).filter(n=>n.endsWith('.html')).map(name=>[name,read(name)]));
const {scenes}=require('../public/journey-catalogue.js');
const {stopFor}=require('../public/tour-scenes.js');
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
   const dynamic=(name==='command-centre.html'&&scenes.some(scene=>hash==='scene/'+scene.id))||(name==='island-tour.html'&&hash&&!!stopFor('#'+hash))||name==='gumpi-costs.html'&&hash?.startsWith('panel-')&&(Object.hasOwn(packages,part)||(part==='funding'&&read('gumpi-tools.js').includes("panel('bid-fields','funding'")));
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
 for(const area of ['mallon','north','one','junner']){
   assert.ok(access.includes('images/gumpi-'+area+(area==='one'?'':'-site')+'.webp'));
   assert.ok(access.includes('gumpi-stations.html?site='+area));
 }
 assert.doesNotMatch(access+pages['gumpi.html'],/class="sketch-/);
 assert.doesNotMatch(register+access,/surface option and an underground option|surface network|surface train/i);
 const records=pages['gumpi-evidence.html'].match(/class="record" data-status/g);
 assert.equal(register.trim().split(/\r?\n/).length-1,records.length);
 assert.ok(register.includes('Underground passenger stations'));
});

test('The cutaway retains a shared railway and independently switchable surface designs',()=>{
 const html=pages['gumpi-stations.html'];
 for(const id of ['pause','reset','speed','plus','minus'])assert.ok(html.includes('id="'+id+'"'));
 for(const key of ['shelter','verandah','market'])assert.ok(html.includes('data-design="'+key+'"'));
 for(const key of ['block','street','plan','lift','platform','train','local'])assert.ok(html.includes('data-cam="'+key+'"'));
 for(const [,path] of read('station-viewer.js').matchAll(/from '\.\/(.*?)'/g))assert.ok(fs.existsSync(require('node:path').join(root,path.split('?')[0])));
});

test('Dunwich shows parking limits without a trip form and retains the count worksheet',()=>{
 const page=pages['gumpi-access.html'];
 const parking=page.match(/<section id="parking">([\s\S]*?)<\/section>/)[1];
 assert.doesNotMatch(parking,/<(?:form|input)\b|ask about the trip/i);
 assert.doesNotMatch(page+read('gumpi-bid.js'),/data-stay|trip-hours|trip-mins|park-duration|Test a return trip/i);
 assert.match(parking,/Parking-in-Dunwich/);
 for(const hours of [12,24,72])assert.ok(parking.includes(hours+' hours'));
 for(const url of ['snn.readysetco-op.com/island#transport','readysetco-op.com/map.html']){
   assert.ok(parking.includes('href="https://'+url+'"'));
 }
 assert.match(parking,/<details[^>]*id="counts"[\s\S]*id="parking-lab"/);
 assert.ok(page.includes('src="gumpi-parking.js"'));
});

test('Mallon Street compares separate parking footprints and reserves a shared strip in each row',()=>{
 const panel=pages['gumpi-access.html'],views=pages['gumpi-stations.html'];
 const params=name=>Number(panel.match(new RegExp('name="'+name+'"[^>]*value="([0-9.]+)"'))[1]);
 const width=6*(2*params('depth')+params('aisle'))+params('station');
 const dimensions=read('station-capacity.js');
 for(const [site,slots,target,area,space] of [['mallon',26,300,12025.17,11615.04],['north',42,492,45849.88,17156.16]]){
   assert.match(dimensions,new RegExp(site+':\\{positions:'+slots+',.*?area:'+area+'\\}'));
   assert.ok(views.includes('data-site="'+site+'"'));
   assert.equal((slots-1)*12,target);
   assert.ok(panel.includes('data-lot="'+site+'"')&&panel.includes(target+' spaces'));
   const length=slots*params('pitch')+2*params('endLane')+params('crossing');
   assert.equal(Math.round(width*length*100)/100,space);
   assert.ok(space<area);
 }
 assert.ok(views.includes('id="roofs"'));
});

test('Junner Street matches the Queensland sheet scale and separates the passenger gangway from the three ramps',()=>{
 const site=read('junner-site.js'),hall=read('junner-hall.js'),berths=read('junner-berths.js');
 const scale=Number(site.match(/sheet = \{scale:([\d.]+)/)[1]);
 const [,u,v,U,V]=hall.match(/A=at\((\d+),(\d+)\), B=at\((\d+),(\d+)\)/).map(Number);
 assert.deepEqual([u,v,U,V],[1190,905,1246,760]);
 assert.equal((U-u)/scale,17.5);
 assert.equal((v-V)/scale,45.3125);
 const ramps=[...berths.matchAll(/barge\(\[.*?\],\[.*?\],[\d.]+,\[(\d+),(\d+)\]/g)].map(([,x,y])=>[+x,+y]);
 assert.deepEqual(ramps,[[760,814],[896,872],[950,885]]);
 assert.match(berths,/pier\(\[1222,906\],\[1261,1068\]/);
 assert.equal([...berths.matchAll(/passenger\(\[/g)].length,2);
 for(const name of ['gumpi-access','gumpi','gumpi-terminal'])assert.ok(pages[name+'.html'].includes('gumpi-stations.html?site=junner'));
 for(const key of ['hall','section'])assert.ok(pages['gumpi-stations.html'].includes('data-jump="'+key+'"'));
});
