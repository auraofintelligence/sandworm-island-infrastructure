(()=>{
 for(const group of document.querySelectorAll('[data-switch]')){
   const buttons=[...group.querySelectorAll('[data-choice]')];
   const panels=[...group.querySelectorAll('[data-panel]')];
   function show(value){
     for(const el of buttons)el.setAttribute('aria-pressed',String(el.dataset.choice===value));
     for(const el of panels)el.hidden=el.dataset.panel!==value;
   }
   for(const el of buttons)el.addEventListener('click',()=>show(el.dataset.choice));
   show('0');
 }
})();
(()=>{
 const time=document.querySelector('.time-demo');
 if(!time)return;
 const hours=document.getElementById('trip-hours'), minutes=document.getElementById('trip-mins'), summary=document.getElementById('park-duration');
 const note=document.getElementById('trip-example'),example=note.textContent;
 const examples={'745':example,'5040':'Leave a vehicle at 6 am on Friday and collect it at 6 pm on Monday. That is 84 hours, even with both ferries running to time.','10080':'A car left for seven days takes up the same space for 168 hours. That could be a trip away or an island car awaiting its owner.'};
 const choices=[...time.querySelectorAll('[data-stay]')];
 function duration(n){const h=Math.floor(n/60),m=n%60;return (h?h+' h':'')+(m?(h?' ':'')+m+' min':'')||'0 min'}
 function refresh(key){
  for(const b of choices)b.setAttribute('aria-pressed',String(b.dataset.stay===key));
  note.textContent=examples[key]||'Use the whole time from parking the car to driving it away, including both walks, boarding and any wait for the return service.';
  const valid=[hours,minutes].every(e=>e.value!==''&&e.validity.valid);
  const n=hours.valueAsNumber*60+minutes.valueAsNumber;
  summary.textContent=valid?duration(n):'Check both times';
  for(const row of time.querySelectorAll('[data-band]')){
    const cap=Number(row.dataset.band)*60,extra=n-cap;
    row.classList.toggle('over',valid&&extra>0);
    row.querySelector('span').textContent=!valid?'':extra>0?duration(extra)+' over':extra===0?'At limit':duration(-extra)+' spare';
    row.querySelector('i').style.width=(valid?Math.min(100,100*n/cap):0)+'%';
  }
 }
 for(const button of choices)button.onclick=()=>{const n=Number(button.dataset.stay);hours.value=Math.floor(n/60);minutes.value=n%60;refresh(button.dataset.stay)};
 for(const field of [hours,minutes])field.oninput=()=>refresh(null);
 refresh('745');
})();
(()=>{
 const station=document.getElementById('stations');
 if(!station)return;
 const section=station.querySelector('.station-section');
 const labels=[['mallon','Mallon Street · solar parking'],['one','One Mile · jetty approach'],['junner','Junner Street · waiting hall']];
 for(const b of station.querySelectorAll('[data-choice]'))b.addEventListener('click',()=>{
   const [key,name]=labels[b.dataset.choice];
   section.dataset.entry=key;
   section.querySelector('#entry-name').textContent=name;
   section.querySelector('title').textContent=name+' to the underground train';
 });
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