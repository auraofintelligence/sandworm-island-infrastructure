'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.join(__dirname,'..','public');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const pages=fs.readdirSync(root).filter(file=>file.endsWith('.html'));

test('Every page has an English language tag, one main heading and text alternatives',()=>{
 for(const file of pages){
  const html=read(file);
  assert.match(html,/<html[^>]*lang="en(?:-AU)?"/,file);
  assert.equal(html.match(/<h1\b/g)?.length,1,file);
  assert.doesNotMatch(html,/<meta[^>]*<[^>]+>/,file);
  for(const [tag] of html.matchAll(/<img\b[^>]*>/g)){
   if(tag.includes('i.ytimg.com')){
    assert.match(html.slice(0,html.indexOf(tag)),/<button[^>]*aria-label="Play [^"]+ on YouTube">$/);
    assert.match(tag,/alt=""/);
    continue;
   }
   assert.match(tag,tag.includes('sandworm-mark')?/alt="/:/alt="[^"]+"/,file);
  }
 }
});

test('Every Gumpi choice points at the corresponding panel and visual',()=>{
 const expected={
  'gumpi-terminal.html':{noticeboard:'noticeboard.webp','island-stories':'possible museum display','work-training':'robotics-research.webp','ferry-delays':'kiosk.webp',gifts:'data-hall-model="gifts"',cafe:'data-hall-model="cafe"',catch:'data-hall-model="catch"'},
  'gumpi-industry.html':{'shop-parts':'data-hall-model="parts"',repairs:'data-hall-model="repair"','solar-roofs':'gumpi-mallon-site.webp',screens:'kiosk.webp'},
  'gumpi-access.html':{'station-view-0':'gumpi-one-site.webp','station-view-1':'gumpi-mallon-site.webp','station-view-2':'gumpi-north-site.webp','station-view-3':'gumpi-junner-site.webp'}
 };
 for(const [file,panels] of Object.entries(expected)){
  const html=read(file);
  const buttons=[...html.matchAll(/<button[^>]*data-choice="(\d+)"[^>]*aria-controls="([^"]+)"/g)];
  assert.equal(buttons.length,Object.keys(panels).length);
  for(const [,index,id] of buttons){
   const tag='data-panel="'+index+'" id="'+id+'"';
   const start=html.indexOf(tag);
   assert.ok(start>=0,id);
   const panel=html.slice(start+tag.length).split(/data-panel=|<\/section>/)[0];
   assert.ok(panel.includes(panels[id]),id);
  }
 }
 for(const page of ['join','jobs']){
  assert.ok(read('gumpi-terminal.html').includes('href="https://readysetco-op.com/'+page+'.html"'));
 }
 assert.match(read('gumpi-industry.html'),/gumpi-terminal\.html#work-training">Ready SET/);
 assert.match(read('gumpi-terminal.html'),/gumpi-access\.html\?lot=junner#stations">underground station/);
});

test('Changing robot time cannot produce C-hours and a slower job stays visible',()=>{
 const nodes={};
 for(const [key,n] of Object.entries({manual:8,assisted:5,voluntary:0,released:0,recognised:0,'reset-time':0})){
  nodes[key]={valueAsNumber:n,validity:{valid:true},addEventListener(event,fn){this[event]=fn}};
 }
 const document={getElementById:id=>nodes[id],querySelectorAll:()=>[]};
 vm.runInNewContext(read('gumpi-bid.js'),{document,window:{addEventListener(){}},location:{hash:''}});
 assert.equal(nodes.released.textContent,'3 hours freed up');
 assert.match(nodes.recognised.textContent,/^0 C-hours/);
 nodes.voluntary.valueAsNumber=1.5;
 for(const [hours,result] of [[9,'1 hour extra with the robot'],[8,'Same crew time either way'],[0,'8 hours freed up']]){
  nodes.assisted.valueAsNumber=hours;
  nodes.assisted.input();
  assert.equal(nodes.released.textContent,result);
  assert.match(nodes.recognised.textContent,/^1\.5 C-hours/);
 }
 nodes.voluntary.validity.valid=false;
 nodes.voluntary.input();
 assert.match(nodes.recognised.textContent,/Enter hours/);
 assert.equal(nodes.released.textContent,'8 hours freed up');
});

test('Passenger stations and access links use the pod model and omit the obsolete freight view',()=>{
 for(const file of ['gumpi-stations.html','station-viewer.js','station-fit.js','station-sweep.js','station-rail.js','junner-path.js','junner-rail.js','site.js','gumpi-access.html']){
   assert.doesNotMatch(read(file),/freight test|view=route|high.?cube|containerLength|tf-skate|routeTools|4\.30 m/i,file)
 }
 assert.match(read('station-fit.js'),/import .*podBend.* from '.\/pod-service/);
 assert.match(read('site.js'),/gumpi-stations.html\?site=junner&view=train/);
 assert.match(read('gumpi-access.html'),/fit=pods/);
 assert.match(read('station-viewer.js')+read('gumpi-stations.html'),/tunnel-studio.html\?stop=junner/)
});
