// Who would put in what, with and without an overseas partner who pays early
// for a licence. The starting numbers are made up. Nothing here is a forecast.
export const example={cost:20,partner:30,investors:25,income:2,home:50}
export function partnerModel({cost,partner,investors,income,home}){
 const at=v=>Math.max(0,Number(v)||0),part=v=>Math.min(100,at(v))/100,c=at(cost)
 const split=left=>({partner:c-left,government:left*(1-part(investors)),investors:left*part(investors)})
 const alone=split(c),shared=split(c*(1-part(partner))),yearly=at(income)*part(home)
 return {alone,shared,yearly,saved:alone.government-shared.government,years:yearly?shared.government/yearly:null}
}
const money=v=>'A$'+v.toLocaleString('en-AU',{minimumFractionDigits:1,maximumFractionDigits:1})+'m'
const fields=[
 ['cost','Cost of the Amity trial',1,100,1,v=>'A$'+v+'m'],['partner','Partner pays up front',0,80,5,v=>v+'%'],['investors','Local investors’ share of the rest',0,80,5,v=>v+'%'],
 ['income','Licence income a year',0,20,.5,v=>'A$'+v+'m'],['home','Share of that sent home',0,100,5,v=>v+'%']
]
const names={partner:'Overseas partner',government:'Council, state and federal',investors:'Local investors'}
export function mountPartner(root){
 root.innerHTML='<div class="shareInputs">'+fields.map(([k,label,min,max,step])=>'<label>'+label+'<output></output><input type="range" data-k="'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+example[k]+'"></label>').join('')+'</div>'+
  '<div class="shareBars">'+['alone','shared'].map(k=>'<div><b>'+(k==='alone'?'On our own':'With a partner')+'</b><div class="shareBar" data-bar="'+k+'">'+Object.keys(names).map(n=>'<i data-n="'+n+'"></i>').join('')+'</div></div>').join('')+'</div>'+
  '<div class="legend shareKey">'+Object.entries(names).map(([k,v])=>'<span data-n="'+k+'">'+v+'</span>').join('')+'</div><p class="answer" aria-live="polite"></p>'
 const inputs=[...root.querySelectorAll('input')]
 function update(){
  const now=Object.fromEntries(inputs.map(i=>[i.dataset.k,i.valueAsNumber])),r=partnerModel(now)
  inputs.forEach((i,n)=>{const text=fields[n][5](i.valueAsNumber);i.previousElementSibling.textContent=text;i.setAttribute('aria-valuetext',text)})
  for(const bar of root.querySelectorAll('.shareBar'))for(const i of bar.children){const v=r[bar.dataset.bar][i.dataset.n];i.style.flexGrow=v;i.hidden=v<.005;i.textContent=v>now.cost*.11?money(v):'';i.title=names[i.dataset.n]+' · '+money(v)}
  root.querySelector('.answer').textContent='Governments put in '+money(r.shared.government)+' instead of '+money(r.alone.government)+'. Local investors risk '+money(r.shared.investors)+' instead of '+money(r.alone.investors)+'. '+
   (r.years===null?'With no licence income, nothing comes home later.':money(r.yearly)+' a year comes home. That takes about '+Math.max(1,Math.ceil(r.years))+(r.years<=1?' year':' years')+' to match what governments put in.')
 }
 root.oninput=update;update()
}
