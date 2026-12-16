import {stationStorage,stationDefaults} from './station-storage.js';
import {estimate} from './island-power.js';

const names=['Illawong Crescent','East Coast Road','Rainbow Crescent','Junner Street'];
const fmt=(n,d=0)=>n.toLocaleString('en-AU',{maximumFractionDigits:d});
export async function showStorage(host,mode,signal){
 const response=await fetch('station-terrain.json',{signal});
 if(!response.ok)throw Error('Terrain unavailable');
 const terrain=await response.json();
 const rows=stationStorage(terrain).filter(r=>r.travel!==null);
 if(!rows.length||signal.aborted)return;
 const bank=stationDefaults;
 host.className='tour-story';
 const total=rows.reduce((e,r)=>e+r.kwh,0),night=estimate({area:'straddie'}).night;
 const units=rows.reduce((e,r)=>e+r.count,0);
 const sample=names.map(name=>rows.find(r=>r.name===name)).filter(Boolean);
 const whole=mode==='network';
 const picks=whole?rows:sample;
 host.innerHTML=`<div class="shaft-story">
   <div class="hill"></div>
   <div class="pick-site" role="group" aria-label="Compare stations"></div>
   <div class="hill-readout" aria-live="polite"></div>
   <small>Terrain © Geoscience Australia · 5 m grid · CC BY 4.0</small>
 </div>`;
 const find=selector=>host.querySelector(selector);
 const plot=find('.hill'),picker=find('.pick-site'),status=find('.hill-readout');
 function select(i){
   const r=picks[i];
   const floor=365,k=1.58,top=floor-r.depth*k,base=floor-bank.landing*k-r.body*k,high=base-r.travel*k;
   // Common vertical scale across views. Widths are exaggerated for legibility.
   const weights=Array.from({length:r.count},(_,j)=>`<g transform="translate(${87+23*j},0)">
     <path d="M0 ${top}V365" stroke="#b9aa89" stroke-width="20"/>
     <path d="M0 ${top}V365" stroke="#102c35" stroke-width="16"/>
     <path d="M0 ${top}V${base}" stroke="#819d9d" stroke-width="1.4"/>
     <rect x="-8" y="${top-12}" width="16" height="12" rx="2" fill="#092b39"/>
     <circle cy="${top-6}" r="4" fill="#ffca62"/>
     <g class="shaft-weight" style="--drop:${r.travel*k}px">
      <path d="M0 ${high+r.body*k}V${floor+r.travel*k}" stroke="#102c35" stroke-width="4"/>
      <rect x="-6.7" y="${high}" width="13.4" height="${r.body*k}" fill="#ffca62" rx="1"/>
     </g></g>`).join('');
   const sea=floor+r.platform*k;
   plot.innerHTML=`<svg viewBox="0 0 490 406" role="img" aria-label="${r.name}. Ground about ${fmt(r.ground,1)} metres. Weights travel ${fmt(r.travel,1)} metres to generate ${fmt(r.kwh,1)} kilowatt hours.">
     <defs><linearGradient id="clay" x2=".3" y2="1"><stop stop-color="#a25d39"/><stop offset="1" stop-color="#513c31"/></linearGradient>
       <clipPath id="bore"><rect width="490" height="365"/></clipPath></defs>
     <circle cx="380" cy="98" r="53" fill="#ffc969"/>
     <path d="M-300 ${sea}H790V420H-300Z" fill="#319eaa"/>
     <path d="M-300 ${top+44}L30 ${top}H245Q309 ${top} 389 ${sea}L492 359V420H-300Z" fill="url(#clay)"/>
     <path d="M-300 ${top+39}L30 ${top-4}H245Q309 ${top-4} 389 ${sea-4}" stroke="#447c55" stroke-width="10" fill="none"/>
     <g transform="translate(46 ${top})"><path d="M0 0v-24H175V0" fill="#376369"/><path d="M-6 -29H180" stroke="#133641" stroke-width="10"/><path d="M8 -13H170" stroke="#b8eae7" stroke-width="14" stroke-dasharray="19 4"/></g>
     <g clip-path="url(#bore)">${weights}</g>
     <path d="M72 365H218" stroke="#c6b498" stroke-width="5"/>
     <path d="M235 ${top+3}h15m-7 0V362m-8 0h15" fill="none" stroke="#ffdc8e" stroke-width="3"/>
     <g fill="#0b3035" font-family="system-ui,sans-serif" font-weight="750">
      <text x="38" y="48" font-size="${Math.min(25,760/r.name.split(' · ')[0].length)}">${r.name.split(' · ')[0]}</text>
      <text x="38" y="73" font-size="19">Ground ≈ ${fmt(r.ground,1)} m${whole?` · ${fmt(r.kwh,1)} kWh back`:''}</text>
      <rect x="259" y="${(top+365)/2-24}" width="184" height="44" rx="10"/>
      <text x="351" y="${(top+365)/2+5}" text-anchor="middle" font-size="20" fill="#fff3ce">${fmt(r.travel,1)} m travel</text>
      <text x="145" y="395" font-size="19" fill="#fff5df" text-anchor="middle">Platform ${r.platform} m</text>
     </g></svg>`;
   if(whole){
     status.innerHTML=`<b>${fmt(total/1000,2)} MWh back</b>${units} shafts across ${rows.length} stops could cover about ${fmt(total/(10*night))}% of the three towns’ modelled night.`
   }else{
     status.innerHTML=`<b>≈ ${fmt(r.kwh,1)} kWh back</b>${bank.count} weights × ${bank.mass} t · ${fmt(r.volume)} m³ of sand`
   }
   if(!whole)Array.from(picker.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
 }
 const labels=['Illawong','East Coast Rd','Rainbow','Junner St'];
 if(whole){
   let at=0;
   const move=by=>{at=by?(at+by+picks.length)%picks.length:0;select(at);picker.children[1].textContent=`${at+1} / ${picks.length} · ${at?'Back to first':'Highest output'}`};
   for(const [label,by] of [['←',-1],['Top site',0],['→',1]]){
     const b=document.createElement('button');b.textContent=label;b.setAttribute('aria-label',by<0?'Previous station':by?'Next station':'Return to top-ranked station');
     b.addEventListener('click',()=>move(by),{signal});picker.append(b)
   }
   move(0)
 }else{
   for(const [j,r] of picks.entries()){
     const b=document.createElement('button');b.textContent=labels[names.indexOf(r.name)];b.addEventListener('click',()=>select(j),{signal});picker.append(b)
   }
   select(0)
 }
}