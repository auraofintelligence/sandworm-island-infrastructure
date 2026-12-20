import {markets} from './tour-markets.js?v=sizes2';

// Rounded, dry tonnes out of 100. The 80% use objective in spoil.html
// includes the ~8.9% lining requirement in business.html#coast.
export const sand=[
 ['lining',9,'Tunnel walls','#92efd7'],
 ['outlets',71,'Other uses needed','#ffc66b'],
 ['held',10,'In storage','#90baff'],
 ['rejected',10,'Left over','#e7a69b']
];
function cargo(host,mode){
 const active=mode==='residue'?['held','rejected']:[mode];
 const amount=sand.reduce((n,[key,v])=>n+(active.includes(key)?v:0),0);
 let count=0;
 const blocks=sand.flatMap(([key,total,,colour])=>Array.from({length:total},()=>{
   const n=count++,row=Math.floor(n/10),col=n%10;
   const x=260+(col-row)*24,y=44+(row+col)*12;
   return `<g transform="translate(${x},${y})" fill="${colour}" opacity="${active.includes(key)?1:.28}">
     <path d="M-22 0v20L0 31l22-11V0L0-11Z"/><path d="M-22 0 0 11v20l-22-11Z" fill="#0a2829" opacity=".24"/>
     <path d="M22 0 0 11v20l22-11Z" fill="#071b23" opacity=".52"/>
     <path d="M-22 0 0 11 22 0" fill="none" stroke="#fff" opacity=".45"/>
   </g>`
 })).join('');
 const label={lining:'could go back into the walls',outlets:'would need another use',residue:'would stay out of use'}[mode];
 host.innerHTML=`<div class="loads">
   <div class="load-key">Each block is one dry tonne</div>
   <svg viewBox="0 10 520 300" aria-hidden="true">${blocks}</svg>
   <div class="load-caption"><b>${amount} t</b> ${label}</div>
   <div class="load-list">${sand.map(([key,n,name,c])=>`<span style="--tint:${c}"><b>${n} t</b> ${name}</span>`).join('')}</div>
 </div>`
}

export {markets};

// A common baseline and 16 SVG units per metre in all four views. The
// figure runs from the top of the helmet at y=48 to the soles at y=76.
export function cutScale({cut,use}){
 const r=8*cut;
 const label=cut.toFixed(1)+' m cut';
 const diff=Math.round((cut-1.75)*100);
 const comparison=(Math.abs(diff)<100?Math.abs(diff)+' cm':Math.abs(diff)/100+' m')+
   (diff<0?' shorter':' taller')+' than the 1.75 m person';
 return `<svg viewBox="0 0 108 80" role="img" aria-label="${label} beside a 1.75 m person, drawn to scale">
   <path d="M2 77H106" stroke="#74999a"/>
   <g transform="translate(40 ${76-r})">
    <circle r="${r}" fill="#85bff6"/>
    <g transform="scale(${r/36})">
     <circle r="32" fill="#113b52"/>
     ${Array.from({length:8},(_,i)=>`<g transform="rotate(${45*i})"><path d="M-3 -34H3L4 -5H-4Z" fill="#85bff6"/><path d="M-3 -29H3M-3 -19H3" stroke="#fff" stroke-width="2.5"/></g>`).join('')}
     <circle r="9" fill="#bde8ff"/><circle r="5" fill="#1e6682"/>
    </g>
   </g>
   <g fill="#ffcc71" transform="translate(94 48)">
    <circle cy="2.4" r="2.4"/><path d="M-3 2H3V3H-3ZM-2 5H2L4 6.5 5.5 15.5 4 16 2.4 9V15L3.8 28H1L0 17-1 28H-3.8L-2.4 15V9L-4 16-5.5 15.5-4 6.5Z"/>
   </g>
  </svg><span><strong>${label} · ${use}</strong><small>${comparison}</small></span>`
}
function opportunities(host,signal){
 host.innerHTML=`<div class="markets">
   <button type="button" class="market-photo" aria-haspopup="dialog"><img alt=""><span>Enlarge ⤢</span></button>
   <div class="market-buttons" role="group" aria-label="Compare example cut diameters">${markets.map(m=>`<button type="button">${m.country}<b>${m.cut.toFixed(1)} m</b></button>`).join('')}</div>
   <div class="market-case" role="status">
     <div class="market-heading"><b></b><a target="_blank" rel="noopener noreferrer">Area map ↗</a></div>
     <div class="market-key"></div><p></p>
   </div>
   <dialog class="market-full" aria-label="Enlarged site concept">
     <img alt=""><div class="market-heading"><b></b><button type="button">Close ×</button></div>
     <div class="market-key"></div>
   </dialog>
 </div>`;
 const buttons=[...host.querySelectorAll('.market-buttons button')];
 const preview=host.previousElementSibling;
 if(preview?.tagName==='IMG')preview.hidden=true;
 const find=s=>host.querySelector(s),box=find('dialog'),hero=find('.market-photo'),picture=find('.market-photo img');
 let selected;
 function choose(m,update=false){
   selected=m;
   buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(markets[i]===m)));
   picture.alt=m.alt;picture.src=m.photo;
   hero.setAttribute('aria-label','Enlarge '+m.place+' concept');
   find('.market-case b').textContent=m.place;
   find('.market-case .market-key').innerHTML=cutScale(m);
   find('.market-case p').textContent=m.question;
   const map=find('.market-case a');
   map.href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(m.area);
   map.setAttribute('aria-label','Open area map of '+m.place+' in a new tab');
   if(update)history.replaceState(null,'','#export/'+m.id)
 }
 hero.onclick=()=>{
   const img=find('dialog img');img.src=selected.photo;img.alt=picture.alt;
   find('dialog b').textContent=selected.place+' · Scale model';
   find('dialog .market-key').innerHTML=cutScale(selected);
   box.showModal()
 };
 find('dialog button').onclick=()=>box.close();
 box.onclick=e=>{if(e.target===box)box.close()};
 signal.addEventListener('abort',()=>{if(box.open)box.close()},{once:true});
 buttons.forEach((b,i)=>b.addEventListener('click',()=>choose(markets[i],true),{signal}));
 choose(markets.find(m=>location.hash.endsWith('/'+m.id))||markets[0])
}
export function showStory(host,mode,signal){
 host.className='tour-story';
 if(mode==='markets')opportunities(host,signal);
 else cargo(host,mode)
}
