const {test}=require('node:test');
const assert=require('node:assert/strict');
const {allocateSand,gravityStorage}=require('../public/mallon-allocation.js');
const {materialBalance}=require('../public/mallon-materials.js');
const {linerOrder,createRun,advance,ledger}=require('../public/mallon-production.js');
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-7,`${x} vs ${y}`);
const stock=Object.freeze({available:120,sandPerRing:5});

test('Only the stock left after reserving for unstarted rings can be assigned',()=>{
 const empty=allocateSand(stock,4);
 assert.equal(empty.reserved,20);
 assert.equal(empty.surplus,100);
 assert.equal(empty.percent,0);
 assert.equal(empty.unassigned,100);
 const partial=allocateSand(stock,4,[30,0,12.5]);
 assert.deepEqual(partial.amounts,[30,0,12.5]);
 assert.equal(partial.unassigned,57.5);
 const short=allocateSand(stock,30,[100]);
 assert.equal(short.reserved,120);
 assert.deepEqual(short.amounts,[0]);
 assert.equal(short.unassigned,0);
});

test('Unknown recipe blocks the plan while an explicit zero dose releases the stock',()=>{
 const missing=allocateSand({available:null,sandPerRing:null},5,[50]);
 assert.match(missing.warning,/mix/);
 assert.equal(missing.amounts,null);
 assert.equal(missing.surplus,null);
 const zero=allocateSand({...stock,sandPerRing:0},5,[100]);
 assert.deepEqual(zero.amounts,[120]);
 assert.equal(zero.unassigned,0)
});

test('An invalid share or total never allocates more than the available stock',()=>{
 for(const shares of [[100,0.01],[-1,70],[101],[NaN],[Infinity]]){
   const result=allocateSand(stock,4,shares);
   assert.ok(result.warning);
   assert.equal(result.surplus,100);
   assert.equal(result.amounts,null);
   assert.equal(result.unassigned,null)
 }
 const all=allocateSand(stock,0,[33.3,33.3,33.4]);
 near(all.amounts.reduce((a,b)=>a+b),120);
 near(all.unassigned,0)
});

test('Only the sand assigned to weights contributes potential energy for the chosen lift',()=>{
 const plan=allocateSand(stock,4,[30,20]);
 near(gravityStorage(plan.amounts[1],10),0.545);
 assert.equal(gravityStorage(plan.amounts[1],0),0);
 assert.equal(gravityStorage(0,30),0);
 for(const unknown of [null,undefined,NaN,-1,Infinity]){
   assert.equal(gravityStorage(10,unknown),null);
   assert.equal(gravityStorage(unknown,10),null)
 }
});

test('Every event keeps separate water, solids and sand accounts across two drives',()=>{
 const s=createRun({...linerOrder({metres:84,lead:30},2),machines:2,yield:75});
 let hadTransit=false,hadReuse=false,hadSurplus=false;
 for(;;){
   const a=ledger(s),m=materialBalance(s,{starter:500},a);
   const plan=allocateSand(m,s.plan.rings-s.started,[12.5,25,0,5]);
   const products=plan.amounts.reduce((a,b)=>a+b);
   near(m.dryCut,m.inTransit+m.rejected+m.reused+plan.reserved+products+plan.unassigned);
   near(a.wet,a.inTransit+a.waterOut+m.rejected+m.reused+plan.reserved+products+plan.unassigned);
   near(plan.surplus,Math.max(0,m.recovered-m.reused-(s.plan.rings-s.started)*m.sandPerRing));
   hadTransit||=m.inTransit>0;
   hadReuse||=m.reused>0;
   hadSurplus||=products>0&&s.started<s.plan.rings;
   if(!Number.isFinite(s.next))break;
   advance(s,s.next)
 }
 assert.ok(hadTransit&&hadReuse&&hadSurplus);
 assert.equal(s.done,s.plan.rings)
});
