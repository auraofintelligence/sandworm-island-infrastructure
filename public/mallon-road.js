// Scenario inputs in AUD. These examples demonstrate the maths only.
export const finishes={gravel:'Gravel',asphalt:'Asphalt',panels:'Precast slabs'};
export const samples={gravel:40,asphalt:90,panels:180,rail:650,width:2.5};
export function roadTotals(rates,yard,loop){
 const {width,rail}=rates;
 if(![...Object.keys(samples).map(k=>rates[k]),yard,loop].every(v=>Number.isFinite(v)&&v>=0)||width<=0)return null;
 return [...Object.keys(finishes),'rail'].map(kind=>{
   const rate=rates[kind],perM=kind==='rail'?rail:width*rate;
   return {kind,gate:yard*(kind==='rail'?rail:4.6*rate),km:1000*perM,loop:loop*perM}
 })
}
export function roadPanel(url,route,changed){
 const $=id=>document.getElementById(id),panel=$('roadCosts');
 const key='sandworm.road.v1',money=n=>n.toLocaleString('en-AU',{style:'currency',currency:'AUD',maximumFractionDigits:0});
 let plan,model,stored={};
 try{stored=JSON.parse(localStorage.getItem(key))||{}}catch{}
 let kind=url.searchParams.get('surface')||stored.kind;
 if(!Object.hasOwn(finishes,kind))kind='panels';
 const fields=Object.keys(samples);
 const tabs=[...panel.querySelectorAll('[data-surface]')];
 const read=()=>Object.fromEntries(fields.map(k=>[k,$('cost-'+k).valueAsNumber]));
 function set(values){for(const k of fields)$('cost-'+k).value=values[k]??samples[k]}
 set(stored);
 function draw(){
   if(!plan)return;
   for(const b of tabs)b.setAttribute('aria-pressed',String(b.dataset.surface===kind));
   model.finish(kind);changed();
   const rates=read(),rows=roadTotals(rates,plan.length,route);
   const area=v=>Math.round(v).toLocaleString('en-AU');
   $('roadSummary').textContent=rows?plan.length.toFixed(1)+' m approach × 4.6 m = '+area(plan.length*4.6)+' m² · '+area(route)+' m loop × '+rates.width+' m ≈ '+area(route*rates.width)+' m²':'Enter non-negative rates and a positive tunnel width.';
   const body=$('roadOptions');body.replaceChildren();
   if(!rows){$('difference').textContent='';return}
   const rail=rows.at(-1);
   for(const o of rows){
     const tr=body.insertRow();
     tr.classList.toggle('selected',o.kind===kind);
     tr.insertCell().textContent=finishes[o.kind]??'Rail pair';
     for(const amount of [o.gate,o.km,o.loop])tr.insertCell().textContent=money(amount)
   }
   const delta=rows.find(r=>r.kind===kind).loop-rail.loop;
   $('difference').textContent=finishes[kind]+' · '+(Math.abs(delta)<.5?'Same example cost as rail':money(Math.abs(delta))+(delta<0?' less':' more')+' than rail on this loop');
   if(!url.searchParams.has('quick'))try{localStorage.setItem(key,JSON.stringify({...rates,kind}))}catch{}
 }
 for(const b of tabs)b.onclick=()=>{kind=b.dataset.surface;draw()};
 panel.oninput=draw;
 $('roadReset').onclick=()=>{set(samples);draw()};
 $('closeRoad').onclick=()=>{panel.hidden=true};
 document.addEventListener('keydown',e=>{if(e.key==='Escape')panel.hidden=true});
 return {
   attach(entry,track){
     plan=entry;model=track;
     $('roads').hidden=$('rideRoad').hidden=!plan;
     panel.hidden=true;if(plan)draw()
   },
   show(){if(plan){draw();panel.hidden=false}},
   hide(){panel.hidden=true}
 }
}
