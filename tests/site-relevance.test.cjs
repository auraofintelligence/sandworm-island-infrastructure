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
  'gumpi-terminal.html':{noticeboard:'noticeboard.webp','island-stories':'possible museum display','work-training':'robotics-research.webp','ferry-delays':'kiosk.webp',arrival:'gumpi-hall.webp',gifts:'gumpi-makers.webp',cafe:'gumpi-cafe.webp',catch:'gumpi-catch.webp'},
  'gumpi-industry.html':{'shop-parts':'gumpi-makers.webp',repairs:'gumpi-cafe.webp','solar-roofs':'gumpi-mallon-site.webp',screens:'kiosk.webp'},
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

test('The C-hour introduction and Amity Point example come before the optional paid comparison',()=>{
 const intro='href="https://auraofintelligence.github.io/C-Hour-introduction/"';
 for(const file of ['gumpi-industry.html','gumpi-costs.html','ownership.html']){
  assert.ok(read(file).includes(intro),file);
 }
 const [example,comparison]=read('gumpi-industry.html').split('<section id="time">')[1].split('</section>')[0].split('<details class="reading-detail" id="crew-time">');
 assert.ok(example.includes(intro));
 assert.match(example,/Amity Point/);
 assert.match(example,/src="images\/amity-jetty\.webp"/);
 assert.match(example,/Photo by Pacificwizard/);
 assert.doesNotMatch(example,/<svg\b/);
 assert.match(example,/checks each entry/);
 assert.match(example,/no dollar value/);
 assert.doesNotMatch(example,/robot/i);
 assert.match(comparison,/Machine time and hours saved earn no C-hours/);
});

test('Verified time counts per person and paid crew inputs and resets stay separate',()=>{
 const html=read('gumpi-industry.html');
 const nodes={};
 for(const [,tag,key] of html.matchAll(/(<\w+ [^>]*\bid="([^"]+)"[^>]*>)/g)){
  const value=tag.match(/value="([^"]+)"/)?.[1];
  nodes[key]={value,defaultValue:value,get valueAsNumber(){return parseFloat(this.value)},
   getAttribute(name){return tag.match(new RegExp(name+'="([^"]+)"'))[1]},setAttribute(name,value){this[name]=value},
   validity:{valid:true},addEventListener(event,fn){this[event]=fn}};
 }
 Object.defineProperty(nodes.recognised,'textContent',{get(){return nodes['amity-equation'].textContent+nodes['amity-total'].textContent}});
 const document={getElementById:id=>nodes[id],querySelectorAll:()=>[]};
 vm.runInNewContext(read('gumpi-bid.js'),{document,window:{addEventListener(){}},location:{hash:''}});
 assert.equal(nodes.released.textContent,'3 hours freed up');
 assert.equal(nodes.recognised.textContent,'4 × 1.5 hours = 6 C-hours');
 nodes.volunteers.value='11';
 nodes.volunteers.input();
 assert.equal(nodes.recognised.textContent,'11 × 1.5 hours = 16.5 C-hours');
 nodes.volunteers.value='2';
 nodes.volunteers.input();
 assert.equal(nodes.recognised.textContent,'2 × 1.5 hours = 3 C-hours');
 nodes.voluntary.value='0.5';
 nodes.voluntary.input();
 for(const [hours,result] of [[9,'1 hour extra with the robot'],[8,'Same crew time either way'],[0,'8 hours freed up']]){
  nodes.assisted.value=hours;
  nodes.assisted.input();
  assert.equal(nodes.released.textContent,result);
  assert.equal(nodes.recognised.textContent,'2 × 0.5 hours = 1 C-hour');
 }
 nodes.volunteers.value='1.5';
 nodes.volunteers.input();
 assert.match(nodes.recognised.textContent,/whole number/);
 nodes.volunteers.value='2';
 nodes.voluntary.validity.valid=false;
 nodes.voluntary.input();
 assert.match(nodes.recognised.textContent,/Enter hours/);
 nodes.voluntary.validity.valid=true;
 nodes['reset-time'].click();
 assert.equal(nodes.recognised.textContent,'4 × 1.5 hours = 6 C-hours');
 assert.equal(nodes.released.textContent,'8 hours freed up');
 nodes['reset-crew'].click();
 assert.equal(nodes.released.textContent,'3 hours freed up');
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
