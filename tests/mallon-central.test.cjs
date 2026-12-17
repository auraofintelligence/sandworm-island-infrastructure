const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {centralSite,studyCentre,launchCut}=require('../public/mallon-layout.js');
const {gumpiLoop,straddieStart}=require('../public/straddie-start.js');
const {mallonRoute,mallonStudy,mallonDatum,yardVariant,centralPoint}=require('../public/mallon-route.js');
const {mallonAxis}=require('../public/station-axis.js');
const {yardChoice,compareSite}=require('../public/mallon-options.js');
const {at,rear,entryPlan}=require('../public/mallon-entry.js');
const {clearance,accessPlan}=require('../public/mallon-access.js');
const {trace,local}=require('../public/tunnel-plan.js');
const {sites}=require('../public/island-yards.js');
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,`${a} ≠ ${b}`);

test('The actual first dive, station and Island yards marker share the projected area centre',()=>{
 const route=mallonRoute(T,undefined,'central'),axis=mallonAxis(T,route);
 const point=studyCentre(centralSite),pad=rear(mallonDatum(T,route),false);
 const entry=entryPlan(centralSite,pad,5,'central'),lip=at(pad,launchCut.maxX,0);
 near(axis.bearing,45);
 near(point[0],lip.x);near(point[1],lip.z);
 const target=local(sites.mallon.centre);
 near(axis.x,target[0]);near(axis.z,target[1]);
 const gaps=clearance(centralSite,entry.bed);
 near(gaps.centre,63.748392);near(gaps.bed,36.610382);
 const old=at(rear(mallonDatum(T,gumpiLoop()),false),-27.5,0,0,55,12);
 near(clearance(centralSite,old).bed,7.647634);
 const host={};
 accessPlan(host,entry,axis,false);assert.match(host.innerHTML,/37 m/);
 accessPlan(host,entry,axis,true);assert.match(host.innerHTML,/336 bays/);
 accessPlan(host,null,axis,false);assert.ok(host.hidden)
});

test('The two branches meet the centred loop without modifying the saved project',()=>{
 const original=straddieStart(),saved=structuredClone(original);
 const copy=mallonStudy(T,original,'central'),line=copy.lines[copy.active];
 assert.deepEqual(original,saved);
 assert.equal(yardVariant(line),'central');
 assert.equal(yardVariant({...line,points:line.points.slice().reverse()}),'central');
 for(const name of ['Airport line','Bummiera line']){
   const branch=trace(T,copy.lines.find(l=>l.name===name)),end=branch.anchors.at(-1);
   near(end.x,centralPoint[0]);near(end.z,centralPoint[1]);
   for(const {x,z} of branch.path){
     const dx=x-end.x,dz=z-end.z;
     if(Math.hypot(dx,dz)<140)assert.ok(dx+dz>=-1e-5)
   }
 }
});

test('A comparison returns to the chosen North design and preserves the selected phase',()=>{
 const args=new URLSearchParams('site=north&after=1');
 assert.equal(yardChoice(args),'central');
 for(const design of ['central','shared-north','north']){
   compareSite(args,design,false);assert.equal(yardChoice(args),'south');
   compareSite(args,'south',true);assert.equal(yardChoice(args),design);
   assert.equal(args.get('after'),'1');assert.equal(args.has('fromNorth'),false)
 }
 assert.equal(yardChoice(new URLSearchParams('site=south')),'south');
 assert.equal(yardChoice(new URLSearchParams('alignment=original')),'original')
});
