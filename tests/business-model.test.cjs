const test=require('node:test');
const assert=require('node:assert/strict');
const {model}=require('./business-fixture.cjs');

test('Machine payments, support, metered billing and retention use their own dates',()=>{
 const {rows,contracts}=model({sites:1});
 assert.equal(rows.length,60);
 assert.deepEqual(contracts,[{start:13,factory:18,site:21,first:22,finish:34,paid:36}]);
 assert.ok(rows.slice(0,12).every(row=>row.cash===0&&row.outlays===0));
 assert.deepEqual(rows.filter(r=>r.machineReceipts).map(r=>[r.month,r.machineCosts,r.machineReceipts]),
   [[13,8,7],[18,6.4,9],[21,1.6,3],[36,0,1]]);
 const at=month=>rows[month-1];
 assert.equal(at(21).accepted,0);
 assert.equal(at(22).supportCosts,.36);
 assert.equal(at(23).feeReceipts,0);
 assert.equal(at(24).feeReceipts,.72);
 assert.equal(at(34).accepted,200);
 assert.equal(at(34).supportCosts,.18);
 assert.equal(at(35).accepted,0);
 assert.equal(at(36).feeReceipts,.36)
});

test('The funding peak includes costs paid before the second deposit',()=>{
 const m=model();
 assert.deepEqual(m.contracts.map(c=>c.start),[13,16]);
 assert.equal(m.gapMonth,16);
 assert.equal(m.gap,10);
 assert.equal(m.rows[15].cash,-3);
 assert.equal(m.accepted,10000);
 assert.equal(m.machineReceipts,40);
 assert.equal(m.feeReceipts,18);
 assert.equal(m.machineCosts,32);
 assert.equal(m.supportCosts,9);
 assert.equal(m.overhead,12);
 assert.equal(m.receipts,58);
 assert.equal(m.outlays,53);
 assert.equal(m.cash,5);
 assert.equal(m.surplus,5);
 assert.equal(m.reserve,1.5);
 assert.equal(m.straddie,1.75);
 assert.equal(m.retained,1.75);
 assert.equal(model({share:0}).retained,3.5);
 assert.equal(model({share:100}).straddie,3.5)
});

test('Explicit 48-month overhead continues through M60 with no orders or a loss-making contract',()=>{
 const none=model({sites:0});
 assert.equal(none.cash,-12);
 assert.equal(none.gap,12);
 assert.equal(none.gapMonth,60);
 assert.equal(model({sites:0,burden:0}).gapMonth,null);
 const loss=model({price:10,fee:700});
 assert.equal(loss.collected,2);
 assert.equal(loss.cash,-26);
 for(const m of [none,loss,model({sites:1})]){
   assert.equal(m.surplus,0);
   assert.equal(m.reserve,0);
   assert.equal(m.straddie,0)
 }
});

test('M60 can collect the last invoice, while M61 holds the entire transfer back',()=>{
 const onTime=model({delay:21});
 assert.equal(onTime.contracts[1].paid,60);
 assert.equal(onTime.rows[59].collections,1);
 assert.equal(onTime.straddie,1.75);
 const late=model({delay:22});
 assert.equal(late.contracts[1].paid,61);
 assert.equal(late.completed,2);
 assert.equal(late.collected,1);
 assert.equal(late.open,1);
 assert.equal(late.overhead,12);
 assert.equal(late.cash,3.64);
 assert.equal(late.gap,15.5);
 assert.equal(late.surplus,0);
 assert.equal(late.straddie,0)
});

test('Deposits on incomplete machines stay in export cash and rows reconcile',()=>{
 const m=model({sites:8,delay:24,rate:100,price:40});
 assert.equal(m.contracts[7].start,58);
 assert.equal(m.completed,0);
 assert.equal(m.open,8);
 assert.equal(m.accepted,(15+12+9+6+3)*100);
 assert.ok(m.cash>0);
 assert.equal(m.straddie,0);
 let cash=0;
 for(const r of m.rows){
   assert.ok(Math.abs(cash-r.outlays-r.beforeReceipts)<1e-7);
   assert.ok(Math.abs(r.beforeReceipts+r.receipts-r.cash)<1e-7);
   cash=r.cash
 }
 assert.equal(cash,m.cash);
 assert.equal(m.gap,-Math.min(...m.rows.map(r=>r.beforeReceipts)))
});

test('Invalid assumptions cannot create export orders or surplus',()=>{
 for(const opts of [{sites:-1},{sites:9},{sites:.5},{delay:25},{delay:.5},{rate:0},
    {metres:-1},{cost:-1},{fee:NaN},{support:Infinity},{share:101},{share:-1}])
   assert.throws(()=>model(opts),RangeError)
});
