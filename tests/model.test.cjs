'use strict';
// Run using node --test tests/*.cjs. Numbers below are arithmetic
// fixtures and are never assigned to the public calculator.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const filename = process.env.SANDWORM_MODEL || path.join(__dirname, '../public/gumpi-model.js');
const m = require(filename);
const signed = {source:'Cost sheet, reviewed revision', verified:true};
const row = {qty:4, hours:3, rate:50, inputs:25, fixed:20, local:75, ...signed};
const funding = {commitment:13000, spent:1000, other:500, ...signed};
const full = () => Object.fromEntries(m.packages.map(p => [p.id,{...row}]));
const kit = {
  kg:2,priceKg:3,minutes:6,machineRate:60,peopleMinutes:3,labourRate:40,consumables:2,
  rejectPct:20,tooling:80,batch:80,parts:10,assembly:90,fixedOpening:200,
  reused:8,recovery:30,refit:18,fixedRefit:100,days:1,fixedDays:3,dailyLoss:10,changes:3
};

test('browser and Node interfaces expose the same model and no starting prices', () => {
  const ctx = {window:{}};
  vm.runInNewContext(fs.readFileSync(filename,'utf8'),ctx);
  assert.deepEqual(Object.keys(ctx.window.GumpiModel),Object.keys(m));
  assert.ok(m.packages.length>=10 && m.packages.length<=12);
  for (const list of [m.packages,m.fields,m.fundingFields,m.componentFields]) {
    assert.equal(list.length, new Set(list.map(x=>x.id)).size);
    for(const item of list) {
      assert.ok(item.id && item.unit);
      assert.ok(item.basis ? item.name && item.skill && item.asset : item.label && item.help && item.group);
      assert.equal(item.value,undefined);
    }
  }
  assert.equal(ctx.window.GumpiModel.bid().subtotal,null);
});
test('a blank, null or malformed field cannot turn an unpriced quantity into zero',()=>{
  const empty = m.bid();
  assert.equal(empty.priced,0);
  for (const key of ['hours','localHours','available','subtotal','gap']) assert.equal(empty[key],null);
  assert.equal(empty.complete,false);
  assert.equal(empty.verified,false);
  for(const bad of [null,'','   ',undefined,false,[],{},'0x200','1,2','NaN',NaN,Infinity,-3,'1e700']) {
    const b = m.bid({design:{...row,qty:bad}});
    assert.equal(b.rows[0].cost,null);
    assert.ok(b.rows[0].missing.includes('qty'));
    assert.equal(b.subtotal,null);
  }
});
test('a priced row gives a scoped subtotal, withholds whole-bid totals on missing inputs',()=>{
  const b=m.bid({design:{...row,qty:' 4 '},hall:{...row,local:45,rate:''}},funding);
  assert.equal(b.priced,1);
  assert.equal(b.rows[0].hours,12);
  assert.equal(b.rows[0].localHours,9);
  assert.equal(b.subtotal,720);
  assert.equal(b.hours,null);
  assert.equal(b.localHours,null);
  assert.equal(b.gap,null);
  assert.equal(b.verified,false);
});
test('confirmed zeros, decimals and negative balances remain visible',()=>{
  const x=full();
  const zero = Object.fromEntries(m.fields.map(f=>[f.id,'0']));
  const b = m.bid({design:{...zero,...signed}});
  assert.equal(b.subtotal,0);
  assert.equal(b.priced,1);
  assert.equal(b.rows[0].verified,true);
  x.design.qty='0.5';
  const c=m.bid(x,{...funding,commitment:800});
  assert.equal(c.rows[0].cost,107.5);
  assert.equal(c.gap, -700-c.subtotal);
});
test('a full evidenced bid covers paid hours, resident hours, capital and remaining funds',()=>{
  const inputs=full(),b=m.bid(inputs,funding);
  assert.equal(b.priced,b.count);
  assert.equal(b.hours,b.count*12);
  assert.equal(b.localHours,b.count*9);
  assert.equal(b.verified,true);
  assert.equal(b.subtotal,b.count*720);
  assert.equal(b.available,11500);
  assert.equal(b.gap,11500-b.count*720);
  assert.deepEqual(inputs,full());
});
test('incomplete, unsigned, or unsourced packages and funding withhold the gap',()=>{
  for(const patch of [{verified:'true'},{source:'   '},{verified:false},{source:null}]){
    const x=full();
    Object.assign(x.power,patch);
    assert.equal(m.bid(x,funding).gap,null);
    assert.equal(m.bid(full(),{...funding,...patch}).gap,null);
  }
  const x=full();
  x.marine.local='100.1';
  assert.equal(m.bid(x,funding).complete,false);
  assert.equal(m.bid(x,funding).localHours,null);
  assert.equal(m.bid(x,funding).gap,null);
  const b=m.bid(full(),{...funding,other:null});
  assert.deepEqual(b.missingFunding,['other']);
  assert.equal(b.gap,null);
  assert.equal(b.available,null);
});
test('batch yield, robot hours, assembly and trading effects are distinct',()=>{
  const c=m.component(kit);
  // Cost per attempt = 6 material + 6 robot + 2 crew + 2 consumables.
  assert.equal(c.attempts,100);
  assert.equal(c.robotHours,10);
  assert.equal(c.acceptedCost,21);
  assert.equal(c.opening,300);
  assert.equal(c.conventionalOpening,200);
  assert.equal(c.cashChangeover,90);
  assert.equal(c.changeover,100);
  assert.equal(c.conventionalChangeover,130);
  assert.equal(c.daysSaved,2);
  assert.equal(c.net,-10);
  assert.equal(c.breakEven,4);
  assert.equal(m.component({...kit,changes:4}).net,20);
  assert.deepEqual(c.missing,[]);
});
test('zero changes, full reuse, loss of advantage and no recovery',()=>{
  assert.equal(m.component({...kit,changes:0,reused:null}).net,-100);
  assert.equal(m.component({...kit,reused:10}).cashChangeover,48);
  assert.equal(m.component({...kit,reused:0}).cashChangeover,258);
  assert.equal(m.component({...kit,fixedOpening:400}).breakEven,0);
  assert.equal(m.component({...kit,fixedRefit:10}).breakEven,null);
  assert.equal(m.component({...kit,rejectPct:0,tooling:0}).acceptedCost,16);
});
test('invalid batches and re-use keep the affected outputs unpriced',()=>{
  for(const patch of [{batch:0},{rejectPct:100},{rejectPct:150},{minutes:' '},{batch:3.2}]){
    const c=m.component({...kit,...patch});
    assert.equal(c.opening,null);
    assert.equal(c.net,null);
  }
  for(const patch of [{reused:11},{reused:-1},{reused:0.5},{changes:1.2},{dailyLoss:undefined}]){
    const c=m.component({...kit,...patch});
    assert.equal(c.net,null);
    assert.ok(c.missing.length);
  }
  assert.equal(m.component().acceptedCost,null);
});
test('excessive cost inputs fail closed, and component costs are rounded only at bay level',()=>{
  const x=full();
  x.shore.inputs=Number.MAX_SAFE_INTEGER;
  assert.equal(m.bid(x,funding).gap,null);
  const y=m.component({...kit,kg:0,priceKg:0,minutes:0,peopleMinutes:0,consumables:0,rejectPct:0,tooling:1,batch:3,parts:3,assembly:0});
  assert.equal(y.opening,1);
});
