const {test}=require('node:test');
const assert=require('node:assert/strict');
const {linerOrder,createRun,advance,ledger}=require('../public/mallon-production.js');
const {materialBalance}=require('../public/mallon-materials.js');
const yard=patch=>createRun({...linerOrder({metres:84,lead:30},2),...patch});
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-7,`${x} vs ${y}`);

test('Opening stock supplies early pours before any spoil returns from the face',()=>{
 const s=yard();
 const opening=materialBalance(s);
 near(opening.starterNeeded,opening.sandPerRing);
 near(opening.reserveSand,s.plan.reserve*opening.sandPerRing);
 while(!s.pendingSpoil.length&&Number.isFinite(s.next))advance(s,s.next);
 const first=s.pendingSpoil[0];
 advance(s,(first.install+first.first)/2);
 const m=materialBalance(s,{starter:opening.reserveSand});
 assert.ok(m.dryCut>0);
 near(m.inTransit,m.dryCut);
 assert.equal(m.dryReceived,0);
 assert.equal(m.reused,0);
 near(m.starterNeeded,m.sandRequired);
 near(m.starterUsed,opening.reserveSand);
 assert.ok(m.importedSand>0); // Other batches are already in the moulds.
 advance(s,Infinity);
 const final=materialBalance(s,{starter:opening.reserveSand});
 assert.ok(final.available>0&&final.reused>0);
 assert.ok(final.importedSand>=m.importedSand);
 const stocked=materialBalance(s,{starter:final.starterNeeded+1});
 near(stocked.starterLeft,1);
 assert.equal(stocked.importedSand,0);
 near(stocked.available,final.available)
});

test('Dry tonnes balance at every yard event, including overlapping drives and zero recovery',()=>{
 for(const recovery of [0,90]){
   const s=yard({machines:2,yield:recovery,sandDose:.8});
   let previous=0;
   do{
     const a=ledger(s),m=materialBalance(s,{starter:12},a);
     near(m.dryCut,m.inTransit+m.dryReceived);
     near(m.dryReceived,m.rejected+m.recovered);
     near(m.recovered,m.reused+m.available);
     near(m.sandRequired,m.reused+m.starterUsed+m.importedSand);
     near(m.starterLeft+m.starterUsed,12);
     assert.ok(m.starterNeeded>=previous);
     previous=m.starterNeeded;
     if(!Number.isFinite(s.next))break;
     advance(s,s.next)
   }while(true);
   assert.equal(s.done,s.plan.rings);
   if(!recovery)assert.equal(materialBalance(s).reused,0)
 }
});

test('Binder follows reserved batch volume, grout follows excavation and blanks stay unknown',()=>{
 const s=yard();
 const inputs={binder:'10',grout:5};
 const start=materialBalance(s,inputs);
 near(start.binder,s.plan.volume*10/1000);
 assert.equal(start.grout,0);
 advance(s,Infinity);
 const a=ledger(s),end=materialBalance(s,inputs,a);
 near(end.binder,a.volume*10/1000);
 near(end.grout,a.excavated*5/1000);
 for(const bad of [null,undefined,' ','bad',-1,Infinity]){
   const m=materialBalance(s,{binder:bad,grout:bad},a);
   assert.equal(m.binder,null);
   assert.equal(m.grout,null)
 }
 assert.equal(materialBalance(s,{binder:0}).binder,0);
 const unknown=materialBalance(yard({sandDose:null}));
 for(const k of ['reused','available','sandRequired','starterNeeded','importedSand'])assert.equal(unknown[k],null)
});
