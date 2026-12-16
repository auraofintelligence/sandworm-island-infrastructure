const {test}=require('node:test');
const assert=require('node:assert/strict');
const {islands,landChange,renderLand}=require('../public/tour-land.js');
const {options}=require('../public/smbi-corridor.js');

test('Island scenarios use the residential property count and never add or average the medians',()=>{
  assert.deepEqual(islands,[
    ['Russell',75000,6399],['Macleay',95000,3258],['Lamb',80000,624],['Karragarra',140000,205]
  ]);
  assert.equal(landChange(1000),10486000);
  assert.equal(landChange(-1000,'Karragarra'),-205000);
  assert.equal(landChange(0),0);
  for(const change of [-1000,0,1000,5000])
    assert.equal(landChange(change),islands.reduce((n,[name])=>n+landChange(change,name),0));
  assert.throws(()=>landChange(1000,'unknown'),RangeError);
  assert.throws(()=>landChange(Infinity),RangeError)
});

class Panel{
  nodes=new Map();
  style={};
  setAttribute(key,value){this[key]=value}
  set innerHTML(html){
    this.html=html;
    this.children=Array.from(html.matchAll(/<button /g),()=>new Panel())
  }
  querySelector(key){
    if(!this.nodes.has(key))this.nodes.set(key,new Panel());
    return this.nodes.get(key)
  }
  querySelectorAll(key){return this.querySelector(key.split(' ')[0]).children}
  append(node){this.frame=node}
}
test('Bamboo Road draws the mapped addresses and highlights only the selected offsets',async t=>{
  const host=new Panel(),canvas=host.querySelector('.lot-map');
  const scene=host.querySelector('.land-scene'),choices=host.querySelector('.land-choices');
  const controller=new AbortController(),images=[];
  let dots=0,count=0,dashed=false,closed=false;
  Object.assign(canvas,{clientWidth:320,clientHeight:180,getContext:()=>({
    setTransform(){dots=0;count=0},fillRect(){},save(){},restore(){},transform(){},
    getTransform(){return {a:1}},beginPath(){},moveTo(){},lineTo(){if(dashed)count++},
    drawImage(){},arc(x,y){dots++;assert.ok(x>0&&x<320&&y>0&&y<180)},
    fill(){},stroke(){},fillText(){},setLineDash(list){dashed=!!list.length}
  })});
  const mocks={
    fetch:async file=>new Response(JSON.stringify(require('../public/'+file))),
    window:{devicePixelRatio:1},location:{search:'?imagery=local&tour=1'},
    Image:class {set src(value){images.push(value);queueMicrotask(()=>this.onload?.())}},
    ResizeObserver:class {observe(){} disconnect(){closed=true}}
  };
  for(const [key,value] of Object.entries(mocks)){
    const old=global[key];global[key]=value;
    t.after(()=>{if(old===undefined)delete global[key];else global[key]=old})
  }
  await renderLand(host,'lot',controller.signal);
  assert.match(host.html,/qsat-credits[.]txt/);
  assert.match(host.html,/© Queensland/);
  assert.match(host.html,/© Planet Labs/);
  assert.equal(images[0],'images/smbi-qsat.jpg');
  assert.ok(images.every(url=>!url.startsWith('http')));
  assert.match(canvas['aria-label'],/Russell Island[.] North up/);
  assert.match(scene.html,/406 m along Bamboo Road/);
  assert.match(scene.html,/29 mapped addresses/);
  assert.equal(dots,29);
  assert.equal(count,0);
  choices.children[1].onclick();
  assert.match(scene.html,/22 within 40 m/);
  assert.match(scene.html,/545 m/);
  assert.equal(count,22);
  choices.children[2].onclick();
  assert.match(scene.html,/7 farther away/);
  assert.equal(count,7);
  controller.abort();
  assert.ok(closed)
});

test('Current land medians and property counts have no assumed uplift',()=>{
  const host=new Panel();
  renderLand(host,'equity');
  assert.match(host.html,/qld.gov.au.*valuation/);
  assert.match(host.html,/1 October 2025/);
  assert.match(host.html,/10,486 properties/);
  for(const [name,median,n] of islands){
    assert.ok(host.html.includes(name));
    assert.ok(host.html.includes('$'+median.toLocaleString('en-AU')));
    assert.ok(host.html.includes('>'+n.toLocaleString('en-AU')+'<'))
  }
  assert.doesNotMatch(host.html,/<button|land-change|[+−][$]/)
});

test('Both cutaways use the same street length and show excavation without invented prices',async()=>{
  const host=new Panel(),part=key=>host.querySelector('.land-'+key);
  const {streetStudy}=require('../public/smbi-street.js');
  const {costs}=require('../public/tour-land.js');
  costs(host,streetStudy(require('../public/smbi-roads.json'),require('../public/smbi-points.json')));
  assert.match(host.html,/smbi[.]html#street-study/);
  assert.equal(part('choices').children.length,2);
  for(const [i,dimensions,volume,query] of [
    [0,'1.8 m cut · 1.5 m clear','1,033','robot=1&'],
    [1,'3.3 m cut · 3 m clear','3,471','']
  ]){
    part('choices').children[i].onclick();
    assert.ok(part('cut').html.includes('smbi-services.html?'+query+'view=cut&quick=1'));
    assert.ok(part('scene').html.includes(dimensions));
    assert.ok(part('scene').html.includes(volume+' m³'));
    assert.match(part('scene').html,/406 m along Bamboo Road/);
    assert.doesNotMatch(host.html+part('choices').html+part('scene').html,/[$%]|sav(?:e|ings)|allowance|cheaper/i)
  }
});

test('The future view selects ducts from the live tunnel catalogue and follows pipe taps',t=>{
  const host=new Panel(),part=key=>host.querySelector('.land-'+key);
  const frame={};
  let selected,observe,closed=false;
  const buttons=options('all').filter(o=>o.count).map(o=>({
    textContent:o.name,click(){selected=selected===this?undefined:this}
  }));
  global.document={createElement:()=>frame};
  global.MutationObserver=class{
    constructor(cb){observe=cb}
    observe(){}
    disconnect(){closed=true}
  };
  t.after(()=>{delete global.document;delete global.MutationObserver});
  const controller=new AbortController();
  renderLand(host,'future',controller.signal);
  assert.equal(frame.src,'smbi-services.html?view=end&quick=1');
  const legend={style:{}},selection={};
  frame.contentDocument={
    querySelector:key=>key.includes('.selected')?selected:buttons[0],querySelectorAll:()=>buttons,
    getElementById:id=>id==='selection'?selection:legend
  };
  frame.onload();
  assert.equal(selected.textContent,'Spare fibre duct');
  part('choices').children[1].onclick();
  assert.equal(selected.textContent,'Spare power duct');
  buttons.find(b=>b.textContent==='Drinking water').click();
  selection.textContent=selected.textContent;observe();
  assert.match(part('scene').html,/400 m/);
  assert.match(part('source').html,/seqwater.com.au/);
  part('choices').children[3].onclick();
  assert.equal(selected,undefined);
  assert.match(part('scene').html,/Trial only/);
  controller.abort();
  assert.ok(closed)
});
