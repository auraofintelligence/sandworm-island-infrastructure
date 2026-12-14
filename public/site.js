(()=>{"use strict";const $=id=>document.getElementById(id),valid=e=>e&&e.value.trim()!==""&&e.validity.valid&&Number.isFinite(Number(e.value)),v=id=>Number($(id).value),num=(n,d=1)=>n.toLocaleString("en-AU",{maximumFractionDigits:d}),money=n=>new Intl.NumberFormat("en-AU",{style:"currency",currency:"AUD",maximumFractionDigits:0}).format(n),mill=n=>(n<0?"−":"")+"$"+num(Math.abs(n),2)+"m",set=(id,s)=>{$(id).textContent=s},bar=(id,p)=>{$(id).style.width=Math.max(0,Math.min(100,p))+"%"},bind=(id,fn)=>{const el=$(id);if(el){el.addEventListener("input",fn);el.addEventListener("submit",e=>e.preventDefault());fn()}};bind("material-form",()=>{const d=v("diameter"),y=v("yield");set("diameter-label",num(d,4)+" m");set("yield-label",y+"%");bar("yield-bar",y);$("yield-chart").setAttribute("aria-label",y+" percent potentially usable");if(!valid($("length"))){["gross-vol","use-vol","rest-vol"].forEach(id=>set(id,"Enter length"));set("throughput-out","Enter a valid excavation length.");set("material-out","Enter a valid excavation length.");return}const area=Math.PI*d*d/4,gross=area*v("length"),use=gross*y/100;set("gross-vol",num(gross)+" m³");set("use-vol",num(use)+" m³");set("rest-vol",num(gross-use)+" m³");set("throughput-out",[valid($("advance"))?num(area*v("advance")*y/100)+" m³ potential usable material per week":"Enter weekly advance for throughput.",valid($("density"))?num(use*v("density"))+" tonnes usable in-situ mass equivalent for selected length":"Enter density for usable mass.",valid($("piece"))?num(Math.floor(use/v("piece")),0)+" raw-material-equivalent components":"Enter material per component for a count."].join("\n"));if(["density","value","process"].every(id=>valid($(id))))set("material-out","Illustrative net material value: "+money(use*v("density")*v("value")-v("process")));else set("material-out","Enter valid material value assumptions.");});bind("cost-form",()=>{const r=valid($("ref"))?v("ref"):null,a=valid($("alternative"))?v("alternative"):null,max=Math.max(r||0,a||0,0.000001);set("ref-value",r===null?"Enter reference":mill(r));set("alt-value",a===null?"Not entered":mill(a));bar("ref-bar",r===null?0:r/max*100);bar("alt-bar",a===null?0:a/max*100);const ok=r!==null&&a!==null;set("cost-difference",ok?mill(a-r):"Enter estimate");set("cost-percent",ok&&r>0?num((a-r)/r*100,1)+"%": "Not calculated");if(a===null||!["opex","income","grant","rate","term"].every(id=>valid($(id)))){set("cost-out","Enter capital and annual operating costs to explore an annual scenario.");return}const p=a*1e6*(1-v("grant")/100),rate=v("rate")/100,term=v("term"),debt=rate===0?p/term:p*rate/(1-Math.pow(1+rate,-term)),annual=debt+1e6*(v("opex")-v("income"));let text="Illustrative annual debt service: "+money(debt)+"\nAnnual net cash requirement: "+money(annual);if(valid($("lots")))text+="\nAnnual amount per equivalent lot: "+money(annual/v("lots"));set("cost-out",text);});bind("gravity-form",()=>{const e=v("gravity-eff");set("gravity-eff-label",e+"%");bar("gravity-bar",e);$("gravity-chart").setAttribute("aria-label",e+" percent discharge efficiency");if(!["gravity-mass","gravity-height"].every(id=>valid($(id)))){set("gravity-gross","Enter inputs");set("gravity-net","Enter inputs");return}const kwh=v("gravity-mass")*1000*9.81*v("gravity-height")/3600000;set("gravity-gross",num(kwh,3)+" kWh");set("gravity-net",num(kwh*e/100,3)+" kWh");});})();
(()=>{"use strict";document.querySelectorAll(".song-load[data-youtube]").forEach(button=>{button.addEventListener("click",()=>{const id=button.dataset.youtube;if(!/^[A-Za-z0-9_-]{11}$/.test(id))return;const player=document.createElement("iframe");player.title=button.dataset.title;player.src="https://www.youtube-nocookie.com/embed/"+id+"?autoplay=1&playsinline=1&rel=0";player.allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen";player.allowFullscreen=true;player.referrerPolicy="strict-origin-when-cross-origin";button.replaceWith(player);player.focus();},{once:true});});})();

(()=>{const d=document.querySelector('.topbar details');if(!d)return;
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&d.open){d.open=false;d.querySelector('summary').focus()}});
document.addEventListener('click',e=>{if(!d.contains(e.target)||e.target.closest('nav a'))d.open=false});
})();

// Keep the six original links usable without JavaScript. Only the Gumpi case has this bar.
(() => {
  const nav = document.querySelector('.case-nav');
  if (!nav) return;
  const pages = [...nav.querySelectorAll('a')];
  const current = nav.querySelector('a[aria-current="page"]');
  if (!current) return;
  const page = current.getAttribute('href');
  const sections = {
    'gumpi.html': {view:'360° photographs', offer:'Two ferry landings', 'town-loop':'Town tunnel loop',
      'field-record':'Station site', scope:'Contract scope', 'growth-path':'Funding',
      'community-context':'One Mile decisions', 'ferry-songs':'Songs and open data'},
    'gumpi-access.html': {sites:'Route map', loop:'Park and ride', capacity:'Parking capacity',
      stations:'Station gallery', journey:'Compare journeys', 'build-station':'Station construction',
      'station-prices':'Station costs', parking:'Parking limits', view:'360° photographs', evening:'Evening demand'},
    'gumpi-terminal.html': {hall:'Passenger hall', layout:'Terminal layout', kit:'Shops',
      power:'Refitting the hall', coast:'Flooding', view:'360° photographs', sequence:'Construction stages'},
    'gumpi-industry.html': {works:'Local contracts', time:'Time and C-hours', jobs:'Paid shifts', orders:'Workshop orders', future:'Future technology'},
    'gumpi-costs.html': {packages:'Work packages', parts:'Robotic fit-out', workforce:'Jobs and income', lifecycle:'Operating costs'},
    'gumpi-evidence.html': {register:'Evidence register', cliff:'Bayly Street cliff', agreement:'Community agreement'}
  };

  function menu(label, name) {
    const box = document.createElement('details');
    const title = document.createElement('summary');
    const list = document.createElement('div');
    box.className = name;
    title.textContent = label;
    box.append(title, list);
    nav.append(box);
    return list;
  }
  function link(list, href, text) {
    const a = document.createElement('a');
    a.href = href;
    a.textContent = text;
    list.append(a);
    return a;
  }
  if (!sections[page]) return;
  const chapters = menu('Gumpi ' + (pages.indexOf(current) + 1) + '/' + pages.length, 'case-pages');
  const contents = menu('Sections', 'case-contents');
  for (const [id, label] of Object.entries(sections[page])) {
    const target = document.getElementById(id);
    if (!target) continue;
    const item = link(contents, '#' + id, label);
    if (target.matches('details')) item.addEventListener('click', () => { target.open = true; });
  }
  const tools = menu('Tools & 3D', 'case-tools');
  link(tools, 'tunnel-studio.html?view=loop', 'Edit the loop · Tunnel Studio');
  link(tools, 'smbi-builder.html', 'SMBI · Household services');
  link(tools, 'smbi-subway.html', 'SMBI · Passenger subway');
  link(tools, 'gumpi-access.html#loop-map', 'Ferries and parking map');
  const model = link(tools, 'gumpi-stations.html?site=one', '3D stations · One Mile');
  link(tools, 'gumpi-stations.html?site=junner&view=route', 'Junner Street · freight test');
  const parking = link(tools, 'gumpi-access.html#capacity', 'Parking capacity');
  link(tools, 'gumpi-industry.html#time', 'Time saved and C-hours');
  link(tools, 'gumpi-terminal.html#kit', 'Compare shop designs');
  link(tools, 'spoil.html#material-form', 'Excavation and materials');
  link(tools, 'mallon-yard.html?view=shed', 'Machine assembly shed');
  // Use fragments on this page so jumping between calculators keeps unsubmitted edits.
  for (const a of tools.children) {
    if (a.getAttribute('href').startsWith(page + '#')) a.href = a.hash;
  }
  current.href = '#top';
  function selectStation(site, label) {
    model.href = 'gumpi-stations.html?site=' + site;
    model.textContent = '3D stations · ' + label;
  }
  const lots = {mallon:'Mallon south', north:'Mallon north'};
  const lot = new URLSearchParams(location.search).get('lot');
  if (Object.hasOwn(lots, lot)) {
    selectStation(lot, lots[lot]);
    if (page !== 'gumpi-access.html') parking.search = '?lot=' + lot;
  } else if (lot === 'junner' || page === 'gumpi-terminal.html') {
    selectStation('junner', 'Junner Street');
  }
  nav.classList.add('case-bar');
  const small = matchMedia('(max-width: 63.99em)');
  function layout() {
    chapters.parentElement.hidden = !small.matches;
    chapters.parentElement.open = false;
    if (small.matches) chapters.append(...pages);
    else nav.prepend(...pages);
  }
  layout();
  small.addEventListener('change', layout);
  function closeExcept(keep) {
    for (const box of nav.querySelectorAll('details[open]')) {
      if (box !== keep) box.open = false;
    }
  }
  for (const button of document.querySelectorAll('[data-lot]')) {
    const site = button.dataset.lot;
    button.addEventListener('click', () => selectStation(site, lots[site]));
  }
  for (const button of document.querySelectorAll('.station-gallery [data-choice]')) {
    const anchor = document.querySelector('.station-gallery [data-panel="' + button.dataset.choice + '"] a.go');
    if (!anchor) continue;
    const site = new URL(anchor.href).searchParams.get('site');
    const sync=()=>{if(location.hash==='#'+button.getAttribute('aria-controls'))selectStation(site,button.textContent)};
    sync();
    window.addEventListener('hashchange',sync);
    button.addEventListener('click', () => selectStation(site, button.textContent));
  }
  document.addEventListener('click', event => {
    closeExcept(event.target.closest('a') ? null : event.target.closest('details'));
  });
  document.addEventListener('focusin', event => closeExcept(event.target.closest('details')));
  nav.addEventListener('keydown', event => {
    const open = nav.querySelector('details[open]');
    if (event.key === 'Escape' && open) {
      open.open = false;
      open.querySelector('summary').focus();
    }
  });
})();

(() => {
  const top=document.querySelector('.topinner'),menu=top?.querySelector('nav');
  if(!menu)return;
  const link=document.createElement('a');
  link.href='command-centre.html';link.textContent='Command centre';
  menu.prepend(link.cloneNode(true));
  link.className='jump centre-link';
  top.insertBefore(link,top.querySelector('details'));
})();
