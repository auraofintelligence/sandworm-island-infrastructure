import {stationStorage,stationDefaults as bank} from './station-storage.js';
import {estimate} from './island-power.js';

const names=['Illawong Crescent','East Coast Road','Rainbow Crescent','Junner Street'];
const fmt=(n,d=0)=>n.toLocaleString('en-AU',{maximumFractionDigits:d});
const cut=4.5,person=1.8; // Trial cut only. The energy model uses the diameter of the sand inside.

// Draw the person, sand column and trial bore on one scale, separate from the station section.
function weightDetail(r){
 const k=31.5,cx=119,bottom=208,h=r.body*k,top=bottom-h;
 const width=bank.diameter*k,x=cx-width/2,bore=cut*k,left=cx-bore/2;
 const cap=bank.casing*k/2,volume=r.volume/r.count;
 return `<div class="weight-detail">
  <div class="shaft-title"><b>One of ${r.count} weights</b>${cut} m trial bore</div>
  <svg viewBox="0 0 260 262" role="img" aria-label="A ${fmt(r.body,1)} m tall cylinder beside a ${person} m person. Each weight holds ${volume} cubic metres of sand, ${bank.diameter} m across inside, weighing ${bank.mass} tonnes.">
   <defs>
    <linearGradient id="shaft-gold">
     <stop stop-color="#ce7a29"/><stop offset=".23" stop-color="#ffc563"/><stop offset=".48" stop-color="#ffde87"/><stop offset=".86" stop-color="#f2a33d"/><stop offset="1" stop-color="#be6b1d"/>
    </linearGradient>
    <linearGradient id="shaft-steel"><stop stop-color="#6c949b"/><stop offset=".42" stop-color="#def2e9"/><stop offset="1" stop-color="#426972"/></linearGradient>
   </defs>
   <g stroke="#94e7d4" stroke-width="2" fill="none">
    <path d="M${left} 3v14m0 -7h${bore}m0 -7v14"/>
    <path d="M${left} 22V${bottom}m${bore} 0V22" stroke-dasharray="4 5" opacity=".63"/>
    <path d="M27 ${top}h11m-6 0V${bottom}m-5 0h11M${x} 215v12m0 -6h${width}m0 -6v12"/>
   </g>
   <g transform="translate(${cx} ${top})">
    <rect x="${-width/2}" width="${width}" height="${h}" rx="${cap}" fill="url(#shaft-steel)"/>
    <rect x="${-width/2}" y="${cap}" width="${width}" height="${h-2*cap}" fill="url(#shaft-gold)"/>
    <path d="M${-width/2} 24q${width/2} 8 ${width} 0m0 ${h-48}q${-width/2} 8 ${-width} 0" fill="none" stroke="url(#shaft-steel)" stroke-width="6"/>
    <ellipse cy="${cap/2}" rx="${width/2-2}" ry="${cap/2}" fill="#deefec"/>
    <g fill="#2c2117">
     <text y="${h/2-15}" font-size="37" font-weight="800">${bank.mass} t</text>
     <text y="${h/2+15}">${fmt(volume)} m³</text>
     <text y="${h/2+39}">sand</text>
    </g>
   </g>
   <g fill="#f9f7ed">
    <path d="M196 ${bottom}h49" stroke="#8aafad" stroke-width="2"/>
    <g transform="translate(222 ${bottom-person*k}) scale(${person*k/100})">
     <circle cy="6.5" r="6.5"/>
     <path d="M-4 14h8l2 3 8 3 5 29-5 1-6-20 1 20 4 48-9 2-5-41-4 40-9 1 4-50 1-20-6 20-5-1 5-29 8-3Z"/>
    </g>
    <text x="222" y="139">${person} m</text>
    <text transform="translate(22 ${bottom-h/2}) rotate(-90)">${fmt(r.body,1)} m tall</text>
    <text x="${cx}" y="251">${bank.diameter} m inside</text>
   </g>
  </svg></div>`
}

// Keep the same vertical scale at every station. Only shaft widths are enlarged.
// Follow the top of the weight between both limits and clip the moving cable at ground level.
function stationSection(r){
 const floor=222,k=1.15,top=floor-r.depth*k,high=top+bank.head*k,drop=r.travel*k;
 const mid=high+drop/2,label=Math.min(mid,floor-31);
 const shafts=Array.from({length:r.count},(_,j)=>`<g transform="translate(${19+19*j} 0)">
   <path d="M0 ${top}V${floor}" stroke="#b8c7bb" stroke-width="16"/>
   <path d="M0 ${top}V${floor}" stroke="#0a2933" stroke-width="13"/>
   <g clip-path="url(#shaft-cut)">
    <g class="shaft-weight" style="--drop:${drop}px">
     <path d="M0 ${top-drop}V${high}" stroke="#a4c4c3" stroke-width="1.5"/>
     <rect x="-5.8" y="${high}" width="11.6" height="${r.body*k}" fill="#ffca62" rx="1"/>
    </g>
   </g>
   <circle cy="${top-6}" r="6" fill="#082938"/><circle cy="${top-6}" r="3.5" fill="#ffca62"/>
  </g>`).join('');
 const sea=floor+r.platform*k;
 return `<div class="shaft-title"><b>${r.name}</b>${fmt(r.depth,1)} m deep</div>
  <svg viewBox="0 0 260 262" role="img" aria-label="${r.count} separate shafts at ${r.name}. Each weight drops ${fmt(r.travel,1)} metres. Shaft widths enlarged.">
   <defs>
    <linearGradient id="shaft-clay" x2=".3" y2="1"><stop stop-color="#ac6744"/><stop offset="1" stop-color="#553932"/></linearGradient>
    <clipPath id="shaft-cut"><rect x="-9" y="${top}" width="18" height="${r.depth*k}"/></clipPath>
   </defs>
   <circle cx="210" cy="44" r="32" fill="#ffc969"/>
   <path d="M0 ${sea}H260V262H0Z" fill="#339caa"/>
   <path d="M0 ${top}H148Q180 ${top} 239 ${sea}L260 ${sea+11}V262H0Z" fill="url(#shaft-clay)"/>
   <path d="M0 ${top-3}H148Q180 ${top-3} 239 ${sea-3}" stroke="#447857" stroke-width="6" fill="none"/>
   <g transform="translate(5 ${top})"><path d="M0 0v-22H123V0" fill="#335f66"/><path d="M-3 -25H126" stroke="#133641" stroke-width="7"/><path d="M6 -12H118" stroke="#b8eae7" stroke-width="12" stroke-dasharray="16 3"/></g>
   ${shafts}
   <path d="M6 ${floor}H127" stroke="#c8b596" stroke-width="4"/>
   <path d="M130 ${high}h12m-6 0v${drop}m-6 0h12M136 ${mid}L148 ${label}" fill="none" stroke="#ffe7a8" stroke-width="2.5"/>
   <rect x="146" y="${label-29}" width="109" height="58" rx="8" fill="#082932"/>
   <text x="200" y="${label-4}" fill="#ffda8c">${fmt(r.travel,1)} m</text>
   <text x="200" y="${label+19}" fill="#fff3ce">drop</text>
   <path d="M0 225H260V262H0Z" fill="#392f2a"/>
   <text x="130" y="251" fill="#fff5df">Platform ${r.platform} m</text>
  </svg>`
}

function checkNumbers(r){
 return `<p>Ground ≈ ${fmt(r.ground,1)} m above sea level. The trial platform is ${Math.abs(r.platform)} m below it. Subtract the ${fmt(r.body,1)} m weight, ${bank.head} m for the hoist and ${bank.landing} m at the bottom from ${fmt(r.depth,1)} m. That leaves ${fmt(r.travel,1)} m of travel. Shaft widths are enlarged in the hill view.</p>
  <p>Each weight holds ${bank.mass} t of sand at ${bank.density} t/m³. That’s ${fmt(r.volume/r.count)} m³, or ${fmt(r.body-bank.casing,1)} m of sand plus ${bank.casing} m for both end caps. All ${r.count} weights need ${r.volume} m³.</p>
  <p>Stored energy = ${fmt(r.tonnes*1000)} kg × 9.81 m/s² × ${fmt(r.travel,1)} m ÷ 3,600,000 ≈ ${fmt(r.stored,1)} kWh. Raising the weights takes ${fmt(r.charge,1)} kWh at ${bank.motor}% efficiency. Lowering returns ${fmt(r.kwh/r.count,1)} kWh per shaft at ${bank.generator}% efficiency.</p>
  <p>Average power is energy returned divided by hours. Actual output depends on the hoists and generators. These estimates exclude cable and casing mass and auxiliary power.</p>`
}

export async function showStorage(host,mode,signal){
 const response=await fetch('station-terrain.json',{signal});
 if(!response.ok)throw Error('Terrain unavailable');
 const terrain=await response.json();
 const rows=stationStorage(terrain).filter(r=>r.travel>0);
 const whole=mode==='network';
 const picks=whole?rows:names.map(name=>rows.find(r=>r.name===name)).filter(Boolean);
 if(!picks.length||signal.aborted)return;
 const total=rows.reduce((e,r)=>e+r.kwh,0),night=estimate({area:'straddie'}).night;
 const units=rows.reduce((e,r)=>e+r.count,0);
 const hours=[1,2,4];
 let at=0,duration=2;
 host.className='tour-story';
 host.innerHTML=`<div class="shaft-story">
   <div class="pick-site" role="group" aria-label="Compare stations"></div>
   <div class="shaft-pair"><div class="hill"></div>${weightDetail(picks[0])}</div>
   <div class="shaft-fit">The ${cut} m cut leaves ${(cut-bank.diameter)/2} m each side for lining, casing, guides and clearance. The fit still needs checking.</div>
   <div class="shaft-hours" role="group" aria-label="Time to lower all six weights">Lower over ${hours.map(h=>`<button type="button">${h} hour${h===1?'':'s'}</button>`).join('')}</div>
   <div class="hill-readout" aria-live="polite" aria-atomic="true"></div>
   ${whole?`<div class="shaft-total">${units} shafts at ${rows.length} stops could return <b>${fmt(total/1000,2)} MWh</b> in total, about ${fmt(total/(10*night))}% of the three towns’ estimated overnight demand.</div>`:''}
   <details><summary>Check the numbers</summary><div class="shaft-maths"></div></details>
   <small>Terrain © Geoscience Australia · 5 m grid · CC BY 4.0</small>
 </div>`;
 const find=selector=>host.querySelector(selector);
 const picker=find('.pick-site'),timers=find('.shaft-hours').children;
 function output(){
   const r=picks[at];
   const minutes=Math.round(r.kwh/10*60);
   const time=[minutes>=60?Math.floor(minutes/60)+' h':'',minutes%60?minutes%60+' min':''].filter(Boolean).join(' ');
   Array.from(timers).forEach((b,j)=>b.setAttribute('aria-pressed',String(hours[j]===duration)));
   find('.hill-readout').innerHTML=`<div class="shaft-results">
     <div>To lift<b>${fmt(r.charge,1)} kWh</b></div>
     <div>Energy back<b>${fmt(r.kwh,1)} kWh</b></div>
     <div>Average power<b>${fmt(r.kwh/duration,1)} kW</b></div>
    </div>${r.name}’s ${r.count} weights could return as much energy as ten 1 kW heaters use in about <b>${time}</b>.`
 }
 function select(i){
   at=i;
   find('.hill').innerHTML=stationSection(picks[i]);
   find('.shaft-maths').innerHTML=checkNumbers(picks[i]);
   if(whole)picker.children[1].textContent=`${at+1} / ${picks.length} · ${at?'Back to first':'Most energy'}`;
   else Array.from(picker.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
   output()
 }
 Array.from(timers).forEach((b,j)=>b.addEventListener('click',()=>{duration=hours[j];output()},{signal}));
 if(whole){
   for(const [label,by] of [['←',-1],['Top site',0],['→',1]]){
     const b=document.createElement('button');b.textContent=label;b.setAttribute('aria-label',by<0?'Previous station':by?'Next station':'Return to top-ranked station');
     b.addEventListener('click',()=>select(by?(at+by+picks.length)%picks.length:0),{signal});picker.append(b)
   }
 }else{
   const labels=['Illawong','East Coast Rd','Rainbow','Junner St'];
   for(const [j,r] of picks.entries()){
     const b=document.createElement('button');b.textContent=labels[names.indexOf(r.name)];b.addEventListener('click',()=>select(j),{signal});picker.append(b)
   }
 }
 select(0)
}
