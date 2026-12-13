'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),vm=require('node:vm');
const file=process.env.SANDWORM_CREW||path.join(__dirname,'../public/gumpi-crew.js');
const c=require(file);
const first={...c.blank('build'),role:'Terminal',people:'6',local:'4',hours:'140',start:'1',end:'6'};
const second={...first,people:'5',local:'3',start:'6',end:'7'};
const ongoing={...c.blank('ongoing'),people:'10',local:'8',hours:'80'};
const draft=()=>({...c.shape(),rows:[first,second,ongoing],fullTimeHours:'160'});
test('overlap, resident hours and ongoing equivalents stay separate',()=>{
  const s=c.tally(c.checked(draft()));
  assert.equal(s.peak,11);assert.equal(s.month,6);
  assert.equal(s.paid,6440);assert.equal(s.local,4200);
  assert.equal(s.positions,10);assert.equal(s.fte,5);assert.equal(s.localFte,4);
});
test('non-overlap and very long projects use change points, not a month-by-month array',()=>{
  const s=c.tally({...c.shape(),rows:[first,{...second,start:'7',end:'10000000'}]});
  assert.equal(s.peak,6);assert.equal(s.month,1);
});
test('missing values stay pending independently',()=>{
  const s=c.tally({...c.shape(),rows:[{...first,local:''},ongoing]});
  assert.equal(s.peak,6);assert.equal(s.paid,5040);assert.equal(s.local,null);
  assert.equal(s.ongoing,800);assert.equal(s.fte,null);
  const e=c.tally({...c.shape(),rows:[c.blank('build')]});
  assert.equal(e.paid,null);assert.equal(e.peak,null);
});
test('reject impossible loads and malformed imports',()=>{
  for(const row of [{end:'0'},{end:'2',start:'3'},{people:'5.4'},{people:'0'}, {local:'8'}, {local:'-2'}, {base:'a',role:undefined}, {hours:'900'}, {hours:'-1'}, {people:'3a'}]){
    assert.throws(()=>c.checked({...c.shape(),rows:[{...first,...row}]}));
  }
  assert.throws(()=>c.checked({version:1}));
  assert.deepEqual(c.checked({}),c.shape());
  assert.deepEqual(c.checked(draft()),draft());
});
test('income stays incomplete with partial pricing or allocations and flags double counts',()=>{
  const inc={wages:'120.40',earnings:'15.10',other:'10',outside:'2'};
  const p={count:12,priced:12,subtotal:147.5};
  assert.equal(c.allocation(inc,p).traced,135.5);
  assert.equal(c.allocation(inc,p).delta,0);
  assert.equal(c.allocation({...inc,other:''},p).delta,null);
  assert.equal(c.allocation(inc,{...p,priced:7}).delta,null);
  assert.equal(c.allocation(inc,{...p,subtotal:100}).delta,-47.5);
});
test('public API, change event, round trip, failed restore leaves current roster intact',()=>{
  class Elem{
    constructor(tag){this.tag=tag;this.kids=[];this.handlers={}}
    appendChild(x){this.kids.push(x)}
    replaceChildren(){this.kids=[]}
    addEventListener(key,f){this.handlers[key]=f}
    querySelectorAll(tag){return this.kids.flatMap(k=>(k.tag===tag?[k]:[]).concat(k.querySelectorAll(tag)))}
    querySelector(tag){return this.querySelectorAll(tag)[0]}
    setAttribute(){} focus(){}
  }
  const host=new Elem('div'),changes=[];
  const document={head:new Elem('head'),createElement:t=>new Elem(t),getElementById:id=>id==='crew-lab'?host:null,dispatchEvent:e=>changes.push(e.type)};
  const window={document,Event};vm.runInNewContext(fs.readFileSync(file,'utf8'),{window});
  window.crewRefresh({hours:6500,localHours:5000});
  host.querySelector('button').handlers.click();assert.equal(changes[0],'crewinput');
  const field=host.querySelector('input');field.value='<script>bad()</script>';field.handlers.input();
  assert.equal(window.crewInputs().rows[0].role,field.value);assert.equal(changes.length,2);
  window.crewRestore(draft());assert.equal(JSON.stringify(window.crewInputs()),JSON.stringify(draft()));
  assert.throws(()=>window.crewRestore({rows:[{wrong:true}]}));assert.equal(window.crewInputs().rows.length,3);
  window.crewRestore({});assert.equal(window.crewInputs().rows.length,0);
});
