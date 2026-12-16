import {streetStudy,boreQuantities} from './smbi-street.js';
import {streets} from './smbi-coverage.js';

const num=n=>n.toLocaleString('en-AU',{maximumFractionDigits:1});
const money=new Intl.NumberFormat('en-AU',{style:'currency',currency:'AUD'});
const models={robot:[1.8,1.5],crew:[3.3,3]};
export function streetJobs(study,mode){
 const {length,branchLength,near}=study;
 const volumes=boreQuantities(length,...models[mode]);
 return {...volumes,rows:[
   ['Survey, design and approvals',1,'job'],
   ['Freight, setup and access pits',1,'job'],
   ['Boring crew, machine and power',length,'m'],
   ['Lining, seals and grout',length,'m'],
   ['Spoil handling per in-place m³',volumes.excavation,'m³'],
   ['Street pipes and fittings',length,'m'],
   ['Branch installation',branchLength,'m'],
   ['Property tie-ins',near.length,'point'],
   ['Testing and reinstatement',1,'job']
 ].filter(([,qty])=>qty>0)}
}

// Round each extension to cents before adding. A blank quote cannot be zero.
export function streetPrice(rows,rates){
 const cents=rows.map(([,qty],i)=>{
   const rate=rates[i];
   if(!Number.isFinite(rate)||rate<0)return null;
   const value=Math.round(qty*Math.round(rate*100));
   return Number.isSafeInteger(value)?value:null
 });
 const unpriced=cents.filter(c=>c===null).length;
 const sum=unpriced?null:cents.reduce((a,b)=>a+b,0);
 return {cents,unpriced,total:Number.isSafeInteger(sum)?sum/100:null}
}

function map(svg,{street,island,spans,near,far}){
 const points=[...spans,...near,...far];
 const xs=points.flatMap(p=>[p.x,p.u]),ys=points.flatMap(p=>[p.y,p.v]);
 const left=Math.min(...xs),top=Math.min(...ys),width=Math.max(...xs)-left,height=Math.max(...ys)-top;
 const scale=Math.min(466/width,191/height);
 const X=x=>250+(x-left-width/2)*scale,Y=y=>112+(y-top-height/2)*scale;
 const path=p=>'M'+X(p.x)+' '+Y(p.y)+'L'+X(p.u)+' '+Y(p.v);
 const dots=rows=>rows.map(p=>'<circle cx="'+X(p.x)+'" cy="'+Y(p.y)+'" r="3.8"/>').join('');
 svg.setAttribute('aria-label',street+', '+island+' Island. North up. '+near.length+' address points within reach and '+far.length+' beyond.');
 svg.innerHTML='<path fill="none" stroke="#89eddd" stroke-width="5" stroke-linecap="round" d="'+spans.map(path).join('')+'"/>'+
   '<path fill="none" stroke="#ffd684" stroke-width="1.6" d="'+near.map(path).join('')+'"/>'+
   '<g fill="#ffd684" stroke="#08202a">'+dots(near)+'</g><g stroke="#dc9a85" stroke-width="2" fill="none">'+dots(far)+'</g>'+
   '<text x="12" y="19" fill="#f1eee6" font-size="14">↑ N</text>'
}

async function loadStudy(){
 const get=id=>document.getElementById('ss-'+id);
 const form=get('form'),island=get('island'),street=get('street'),bore=get('bore'),limit=get('limit');
 const [roads,addresses]=await Promise.all(['smbi-roads.json','smbi-points.json'].map(async path=>(await fetch(path)).json()));
 function list(){
   const net=streets(roads.filter(row=>row[1]===island.value+' Island'));
   const names=[...new Set(net.edges.map(e=>e.street))].sort();
   street.replaceChildren(...names.map(name=>new Option(name,name)));
   if(island.value==='Russell')street.value='Bamboo Road'
 }
 let rows=[],fields=[];
 function price(){
   const {cents,total,unpriced}=streetPrice(rows,fields.map(f=>f.validity.valid?f.valueAsNumber:null));
   fields.forEach((f,i)=>f.nextElementSibling.textContent=cents[i]===null?'—':money.format(cents[i]/100));
   get('result').textContent=total!==null?'Street trial · '+money.format(total):
     unpriced?unpriced+' of '+rows.length+' items unpriced. Complete each quote to see the trial cost.':'Check the quote values.'
 }
 function measure(){
   const valid=limit.validity.valid;
   get('state').hidden=valid;
   get('state').textContent=valid?'':'Use a branch limit from 1 to 500 metres.';
   for(const node of form.children)if(!node.classList.contains('ss-controls'))node.hidden=!valid;
   get('jobs').replaceChildren();fields=[];rows=[];
   if(!valid)return;
   const study=streetStudy(roads,addresses,{island:island.value,street:street.value,limit:limit.valueAsNumber});
   const jobs=streetJobs(study,bore.value);
   rows=jobs.rows;
   map(get('map'),study);
   get('model').href='smbi-services.html'+(bore.value==='robot'?'?robot':'');
   get('counts').innerHTML=[
     ['Street main',num(study.length)+' m'],['Branches',num(study.branchLength)+' m'],
     ['Within limit',study.near.length],['Beyond limit',study.far.length],
     ['Excavation',num(jobs.excavation)+' m³'],['Annulus',num(jobs.annulus)+' m³']
   ].map(([key,value])=>'<div><dt>'+key+'</dt><dd>'+value+'</dd></div>').join('');
   for(const [name,qty,unit] of rows){
     const row=document.createElement('div');
     row.innerHTML='<span>'+name+'</span><small>'+num(qty)+' '+unit+' ×</small>'+
       '<input type="number" min="0" step="0.01" inputmode="decimal" placeholder="$ / '+unit+'" aria-label="'+name+', AUD per '+unit+'" required><span></span>';
     fields.push(row.querySelector('input'));
     get('jobs').append(row)
   }
   price()
 }
 form.addEventListener('submit',e=>e.preventDefault());
 form.addEventListener('input',e=>{
   if(e.target===island)list();
   if(e.target.closest('.ss-controls'))measure();else price()
 });
 get('clear').onclick=()=>{for(const field of fields)field.value='';price()};
 list();measure();form.hidden=false
}
if(typeof document!=='undefined'&&document.getElementById('ss-form')){
 loadStudy().catch(e=>{
   document.getElementById('ss-state').hidden=false;
   document.getElementById('ss-state').textContent='Street data unavailable. Reload to retry.';
   console.warn('Street study',e)
 })
}
