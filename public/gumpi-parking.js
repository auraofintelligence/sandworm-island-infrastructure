(()=>{
const host=document.getElementById('parking-lab');
const fields=['Occupied legal bays at present','Cars left at home','Other cars moved to usable inland bays','New waterfront bays built','Existing bays removed for works or access','Other cars arriving to fill a space','Additional cars displaced onto local streets'];
const add=(p,t,s)=>{const e=document.createElement(t);e.textContent=s||'';p.append(e);return e};
add(host,'h3','Compare a single busy hour');add(host,'p','Use counts or try a scenario. Only include cars previously occupying a legal bay. Keep the two groups of cars separate. This worksheet resets when you leave.');
const grid=add(host,'div');grid.className='compare pair';
for(const title of ['One Mile · Flyer','Junner Street · SeaLink']){
 const pane=add(grid,'div');add(pane,'h3',title);
 const values=fields.map(label=>{let l=add(pane,'label',label),el=add(l,'input');el.type='number';el.min=0;el.step=1;el.placeholder='Unknown';el.inputMode='numeric';el.setAttribute('aria-label',title+' '+label);return el});
 const out=add(pane,'output','Enter all seven counts.');
 pane.oninput=()=>{
 if(values.some(x=>!x.value||!x.validity.valid||!Number.isSafeInteger(x.valueAsNumber))){out.textContent='Enter all seven counts as whole numbers.';return}
 let [total,home,moved,built,lost,fill,spill]=values.map(x=>x.valueAsNumber);
 if(home+moved>total){out.textContent='Cars removed exceed the starting count.';return}
 let gain=home+moved+built-lost-fill;
 out.textContent='Change in available bays · '+(gain>0?'+':'')+gain+'\nExtra cars in nearby streets · '+spill+(spill?'\nStreet overflow needs a remedy.':'')
 }
}
add(host,'small','Change in available bays = cars left at home + cars moved inland + bays built − bays removed − new demand. Report street spillover separately. A negative result uses existing spare capacity or leaves demand unmet.');
})();