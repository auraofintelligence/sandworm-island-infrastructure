const {test}=require('node:test');
const assert=require('node:assert/strict');
const {mkdtempSync,mkdirSync,writeFileSync,readFileSync,existsSync,copyFileSync,rmSync,statSync}=require('node:fs');
const {spawnSync}=require('node:child_process');
const {tmpdir}=require('node:os');
const {join,dirname}=require('node:path');
const {snapshot}=require('../scripts/page-history.mjs');

function fixture(t){
 const base=mkdtempSync(join(tmpdir(),'sandworm-history-')),root=join(base,'public');
 t.after(()=>rmSync(base,{recursive:true,force:true}));
 const write=(name,body)=>{
   const file=join(root,name);
   mkdirSync(dirname(file),{recursive:true});
   writeFileSync(file,body)
 };
 const entries=['index','gumpi','workshop'].map(id=>({href:id+'.html'}));
 const head='<link rel="stylesheet" href="navigation.css"><script src="site-updates.js"></script>';
 write('page-directory.js','export const pages='+JSON.stringify(entries));
 write('index.html',head+'<nav><a href="gumpi.html">Visit</a></nav><main>Hello</main>');
 write('gumpi.html',head+'<script type="module" src="ui/scene.js?v=2"></script><link rel="stylesheet" href="ui/page.css">');
 write('workshop.html','<script src="/ui/data.js"></script><a href="gumpi.html">Proposal</a>');
 write('navigation.css','nav{height:3rem}');
 write('site-updates.js',"fetch('page-history.json')");
 write('ui/page.css','@import "./type.css";main{background:url(../images/shore.webp)}');
 write('ui/type.css','h1{font-size:2rem}');
 write('images/shore.webp',Buffer.from([1,255,0,78]));
 write('ui/scene.js',"import './data.js?v=3';import('./panel.js');");
 write('ui/panel.js',"export * from './scene.js';fetch('/page-history.json');");
 write('ui/data.js',"fetch('../data/map.json');");
 write('data/map.json','[1]');
 return {base,root,entries,write,read:(prev,options)=>snapshot(root,entries,prev,options)}
}
const at='2027-01-01T00:00:00.000Z',later='2027-01-02T00:00:00.000Z';

test('The baseline is silent and nested, shared and cyclic dependencies resolve once',t=>{
 const {read,write}=fixture(t);
 const initial=read(null,{at,message:'No alerts yet'});
 assert.equal(initial.version,1);
 assert.equal(initial.generatedAt,at);
 assert.deepEqual(initial.history,[]);
 assert.deepEqual(initial.pages.index.files,['index.html']);
 assert.deepEqual(initial.pages.gumpi.files,['gumpi.html','data/map.json','images/shore.webp','ui/data.js','ui/page.css','ui/panel.js','ui/scene.js','ui/type.css']);
 assert.match(initial.digests['data/map.json'],/^[a-f0-9]{64}$/);
 write('page-history.json',JSON.stringify(initial));
 write('site-updates.js','/* New site menu */');
 write('navigation.css','nav{height:5rem}');
 write('index.html','<nav><a href="workshop.html">Changed menu</a></nav><main>Hello</main>');
 write('ui/scene.js',"import './data.js?v=4';import('./panel.js');");
 assert.equal(read(initial,{at:later,message:'No timestamp churn'}),initial);
 write('data/map.json','[1,2]');
 const edited=read(initial,{at:later,message:'  New beach data  '});
 assert.equal(edited.pages.index.updated,at);
 assert.equal(edited.pages.gumpi.updated,later);
 assert.equal(edited.pages.workshop.updated,later);
 assert.deepEqual(edited.history,[{at:later,pages:['gumpi','workshop'],files:['data/map.json'],message:'New beach data'}]);
 write('images/shore.webp',Buffer.from([1,255,0,77]));
 write('ui/type.css','h1{font-size:3rem}');
 const design=read(edited,{at:'2027-01-03T00:00:00.000Z'});
 assert.deepEqual(design.history[0].pages,['gumpi']);
 assert.deepEqual(design.history[0].files,['images/shore.webp','ui/type.css']);
 assert.deepEqual(design.history[1],edited.history[0])
});

test('Only the newest 40 publications survive and unrelated pages retain their date',t=>{
 const {read,write}=fixture(t);
 let previous=read(null,{at});
 for(let i=1;i<=43;i++){
   write('gumpi.html','<h1>Version '+i+'</h1>');
   previous=read(previous,{at:new Date(Date.parse(at)+i*1000).toISOString(),message:String(i)})
 }
 assert.equal(previous.history.length,40);
 assert.equal(previous.history[0].message,'43');
 assert.equal(previous.history.at(-1).message,'4');
 assert.equal(previous.pages.index.updated,at);
 assert.equal(previous.pages.workshop.updated,at)
});

test('CLI checks are read-only and repeated builds leave the register untouched',t=>{
 const {root,base,write}=fixture(t);
 const file=join(root,'page-history.json'),script=join(base,'scripts','page-history.mjs');
 mkdirSync(dirname(script));
 copyFileSync(join(__dirname,'../scripts/page-history.mjs'),script);
 const run=(code,...args)=>{
   const child=spawnSync(process.execPath,[script,...args],{encoding:'utf8'});
   assert.equal(child.status,code,child.stderr)
 };
 run(1,'--check');
 assert.equal(existsSync(file),false);
 run(0);
 const original=readFileSync(file,'utf8'),time=statSync(file).mtimeMs;
 run(0,'--check');
 run(0,'--message','No content changes');
 assert.equal(statSync(file).mtimeMs,time);
 write('index.html','<main>New introduction</main>');
 run(1,'--check');
 assert.equal(readFileSync(file,'utf8'),original);
 run(0,'--message','First change');
 const next=JSON.parse(readFileSync(file,'utf8'));
 assert.deepEqual(next.history[0].pages,['index']);
 assert.equal(next.history[0].message,'First change');
 run(0,'--check')
});

test('A fresh checkout preserves the history of downloaded text across line endings',t=>{
 const {read,write}=fixture(t);
 write('index.html','<a href="LICENCE.md" download>Licence</a>');
 write('LICENCE.md','First line\r\nSecond line\r\n');
 const before=read(null,{at});
 assert.ok(before.pages.index.files.includes('LICENCE.md'));
 write('LICENCE.md','First line\nSecond line\n');
 assert.equal(read(before,{at:later}),before);
 write('LICENCE.md','Edited text\n');
 assert.deepEqual(read(before,{at:later}).history[0].files,['LICENCE.md']);
});
