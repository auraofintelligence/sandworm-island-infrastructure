const {test}=require('node:test');
const assert=require('node:assert/strict');
const {streetJobs,streetPrice}=require('../public/smbi-study.js');
const {streetStudy}=require('../public/smbi-street.js');
const roads=require('../public/smbi-roads.json'),addresses=require('../public/smbi-points.json');

test('A street quote uses measured offsets, declared geometry and only confirmed rates',()=>{
 const study=streetStudy(roads,addresses),robot=streetJobs(study,'robot'),crew=streetJobs(study,'crew');
 assert.equal(robot.excavation,Math.PI*study.length/4*1.8**2);
 assert.equal(crew.annulus,Math.PI*study.length/4*(3.3**2-3**2));
 const {rows}=robot;
 assert.equal(rows.find(([name])=>name==='Branch installation')[1],study.branchLength);
 assert.equal(rows.find(([name])=>name==='Property tie-ins')[1],study.near.length);
 assert.equal(streetPrice(rows,[]).total,null);
 const rates=rows.map(()=>0);
 assert.equal(streetPrice(rows,rates).total,0);
 rates[0]=150.75;
 rates[2]=12.51;
 assert.equal(streetPrice(rows,rates).total,(15075+Math.round(study.length*1251))/100);
 for(const bad of ['',null,undefined,NaN,-1,Infinity]){
   rates[0]=bad;
   assert.equal(streetPrice(rows,rates).total,null)
 }
});

test('A street with no branches has no tie-in allowance',()=>{
 const {rows}=streetJobs({length:50,near:[],branchLength:0},'crew');
 assert.ok(rows.every(([,qty])=>qty>0));
 assert.ok(rows.every(([,qty,unit])=>unit!=='point'))
});
