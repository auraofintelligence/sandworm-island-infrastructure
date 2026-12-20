(()=>{
 function revealReading(){
   const target=document.getElementById(location.hash.slice(1));
   if(!target?.matches('details.reading-detail'))return;
   target.open=true;
   requestAnimationFrame(()=>target.scrollIntoView({block:'start',behavior:'instant'}));
 }
 window.addEventListener('hashchange',revealReading);
 revealReading();
 for(const group of document.querySelectorAll('[data-switch]')){
   const buttons=[...group.querySelectorAll('[data-choice]')];
   const panels=[...group.querySelectorAll('[data-panel]')];
   function show(value){
     for(const el of buttons)el.setAttribute('aria-pressed',String(el.dataset.choice===value));
     for(const el of panels)el.hidden=el.dataset.panel!==value;
   }
   for(const el of buttons)el.addEventListener("click",()=>{
     show(el.dataset.choice);
     const id=el.getAttribute("aria-controls");
     if(id && location.hash!=="#"+id)history.pushState(history.state,"","#"+id);
   });
   const site=new URLSearchParams(location.search).get('lot');
   function openLinkedPanel(event){
     const linked=panels.find(panel=>panel.id && panel.id===location.hash.slice(1));
     if(linked){
       show(linked.dataset.panel);
       if(!group.classList.contains("design-book"))requestAnimationFrame(()=>group.scrollIntoView({block:"start",behavior:"instant"}));
     }else if(group.classList.contains("design-book")){
       if(!event || ["","#top","#kit"].includes(location.hash))show(location.hash==="#kit"?"1":"0");
     }else if(group.classList.contains("station-gallery")){
       if(event && location.hash!=="#stations")return;
       show(({mallon:"1",north:"2",junner:"3"}[site]||"0"));
     }else if(!event || location.hash==="#"+group.closest("section")?.id)show("0");
   }
   window.addEventListener("hashchange",openLinkedPanel);
   openLinkedPanel();
 }
})();
(()=>{
 const station=document.getElementById('stations');
 if(!station)return;
 const format=n=>n.toLocaleString('en-AU',{maximumFractionDigits:2});
 const value=input=>input.value!==''&&input.validity.valid&&Number.isFinite(input.valueAsNumber)?input.valueAsNumber:null;
 const complete=v=>v.every(Number.isFinite);
 const sum=v=>complete(v)?v.reduce((n,x)=>n+x,0):null;
 function activate(el,update){
  el.addEventListener('input',update);
  el.querySelector('[data-reset]').onclick=()=>{for(const i of el.querySelectorAll('input'))i.value='';update()};
  update();
 }
 const trip=document.querySelector('[data-trip]');
 activate(trip,()=>{
  const times=[...trip.querySelectorAll('fieldset')].map(set=>{
    const n=sum([...set.querySelectorAll('input')].map(value));
    set.querySelector('output').textContent=n==null?'Time needed':format(n)+' min';
    return n;
  });
  const diff=Number((times[0]-times[1]).toFixed(2));
  trip.querySelector('[role=status]').textContent=trip.querySelector(':invalid')?'Check the minutes for each stage.':!complete(times)?'Fill both journeys to compare travel times.':diff===0?'Both trips take the same time.':'Via Mallon Street takes '+format(Math.abs(diff))+' min '+(diff>0?'less.':'longer.');
 });
 const build=document.querySelector('[data-build]');
 activate(build,()=>{
  const years=value(build.querySelector('[data-years]'));
  const measures=[...build.querySelectorAll('[data-measure]')];
  const report=[];
  if(build.querySelector(':invalid'))report.push('Use non-negative numbers and whole years of one or more.');
  const columns=['Built on site','Sandworm'].map((name,j)=>{
    const m=Object.fromEntries(measures.map(row=>[row.dataset.measure,value(row.querySelectorAll('input')[j])]));
    const off=complete([m.dug,m.reuse])?m.dug-m.reuse:null;
    const over=complete([m.local,m.hours])&&m.local>m.hours;
    if(off<0)report.push(name+' · Reuse exceeds excavation.');
    if(over)report.push(name+' · Local hours exceed all paid hours.');
    const cost=complete([m.build,m.keep,m.renew,years])?m.build+years*m.keep+m.renew:null;
    const write=(k,s)=>build.querySelectorAll('[data-result="'+k+'"] output')[j].textContent=s;
    write('off',off==null?'—':off<0?'Check volume':format(off)+' m³');
    write('labour',over?'Check hours':m.hours&&m.local!=null?format(100*m.local/m.hours)+'%':'—');
    write('cost',Number.isFinite(cost)?'$'+format(cost):'—');
    return {...m,off,cost};
  });
  if(!report.length)for(const [k,unit] of [['off','m³ off site'],['hours','paid hours'],['local','local hours'],['closures','hours of road closure'],['cost','AUD over the period']]){
   const a=columns[0][k],b=columns[1][k];
   if(complete([a,b])){
    const d=Number((b-a).toFixed(2));
    report.push((d>0?'+':d<0?'−':'')+format(Math.abs(d))+' '+unit);
   }
  }
  const errors=build.querySelector(':invalid')||report.some(s=>s.includes('exceed'));
  build.querySelector('[role=status]').textContent=report.length?(errors?'':'Sandworm compared with building on site · ')+report.join(' / '):'Enter comparable figures in both columns.';
 });
})();
(function communityTime(){
 const byId=id=>document.getElementById(id);
 const format=n=>n.toLocaleString('en-AU',{maximumFractionDigits:2});
 const count=n=>format(n)+(n===1?' hour':' hours');
 const help='Enter hours of zero or more, with up to two decimal places.';
 function trial(resetId,outputId,render){
   const reset=byId(resetId);
   if(!reset)return;
   const output=byId(outputId);
   const inputs=output.getAttribute('for').split(' ').map(byId);
   function update(){
     render(...inputs.map(el=>el.validity.valid?el.valueAsNumber:NaN));
   }
   for(const el of inputs)el.addEventListener('input',update);
   reset.addEventListener('click',()=>{
     for(const el of inputs)el.value=el.defaultValue;
     update();
   });
   update();
 }
 for(const button of document.querySelectorAll('#time [data-add]')){
   button.addEventListener('click',()=>{
     const input=byId(button.dataset.field);
     const start=Number.isFinite(input.valueAsNumber)?input.valueAsNumber:Number(input.min);
     const next=Math.max(Number(input.min),start+Number(button.dataset.add));
     input.value=Number(next.toFixed(2));
     input.dispatchEvent(new Event('input',{bubbles:true}));
   });
 }
 trial('reset-time','recognised',(volunteers,hours)=>{
   const validTeam=Number.isSafeInteger(volunteers)&&volunteers>=1;
   const total=volunteers*hours;
   const error=!validTeam?'Enter a whole number of volunteers, starting at 1.':!Number.isFinite(total)?help:'';
   byId('amity-equation').textContent=error||format(volunteers)+' × '+count(hours)+' = ';
   byId('amity-total').textContent=error?'':format(total)+(total===1?' C-hour':' C-hours');
 });
 trial('reset-crew','released',(manual,assisted)=>{
   const saved=Math.round((manual-assisted)*100)/100;
   byId('released').textContent=!Number.isFinite(saved)?help:
     saved===0?'Same crew time either way':saved>0?count(saved)+' freed up':count(-saved)+' extra with the robot';
 });
})();
