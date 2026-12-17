(()=>{"use strict";const $=id=>document.getElementById(id),valid=e=>e&&e.value.trim()!==""&&e.validity.valid&&Number.isFinite(Number(e.value)),v=id=>Number($(id).value),num=(n,d=1)=>n.toLocaleString("en-AU",{maximumFractionDigits:d}),money=n=>new Intl.NumberFormat("en-AU",{style:"currency",currency:"AUD",maximumFractionDigits:0}).format(n),mill=n=>(n<0?"−":"")+"$"+num(Math.abs(n),2)+"m",set=(id,s)=>{$(id).textContent=s},bar=(id,p)=>{$(id).style.width=Math.max(0,Math.min(100,p))+"%"},bind=(id,fn)=>{const el=$(id);if(el){el.addEventListener("input",fn);el.addEventListener("submit",e=>e.preventDefault());fn()}};bind("material-form",()=>{const d=v("diameter"),y=v("yield");set("diameter-label",num(d,4)+" m");set("yield-label",y+"%");bar("yield-bar",y);$("yield-chart").setAttribute("aria-label",y+" percent potentially usable");if(!valid($("length"))){["gross-vol","use-vol","rest-vol"].forEach(id=>set(id,"Enter length"));set("throughput-out","Enter a valid excavation length.");set("material-out","Enter a valid excavation length.");return}const area=Math.PI*d*d/4,gross=area*v("length"),use=gross*y/100;set("gross-vol",num(gross)+" m³");set("use-vol",num(use)+" m³");set("rest-vol",num(gross-use)+" m³");set("throughput-out",[valid($("advance"))?num(area*v("advance")*y/100)+" m³ potential usable material per week":"Enter weekly advance for throughput.",valid($("density"))?num(use*v("density"))+" tonnes usable in-situ mass equivalent for selected length":"Enter density for usable mass.",valid($("piece"))?num(Math.floor(use/v("piece")),0)+" raw-material-equivalent components":"Enter material per component for a count."].join("\n"));
  // A stockpile displaces no purchase. A local use cannot exceed the suitable supply.
  if(!["density","value","process"].every(id=>valid($(id))) || (use>0 && !valid($("local-use")))){
    set("material-out","Enter dry density, local need, delivered cost and total reuse costs.");
    return;
  }
  const usedTonnes=use>0 ? Math.min(use*v("density"),v("local-use")) : 0;
  const difference=usedTonnes*v("value")-v("process");
  set("material-out",num(usedTonnes)+" dry tonnes would replace local purchases. Estimated saving after reuse costs is "+money(difference)+"."+(difference<0?" Reuse would cost more than buying the material.":""));
});bind("cost-form",()=>{const r=valid($("ref"))?v("ref"):null,a=valid($("alternative"))?v("alternative"):null,max=Math.max(r||0,a||0,0.000001);set("ref-value",r===null?"Enter reference":mill(r));set("alt-value",a===null?"Not entered":mill(a));bar("ref-bar",r===null?0:r/max*100);bar("alt-bar",a===null?0:a/max*100);const ok=r!==null&&a!==null;set("cost-difference",ok?mill(a-r):"Enter estimate");set("cost-percent",ok&&r>0?num((a-r)/r*100,1)+"%": "Not calculated");if(a===null||!["opex","income","grant","rate","term"].every(id=>valid($(id)))){set("cost-out","Enter capital and annual operating costs to explore an annual scenario.");return}const p=a*1e6*(1-v("grant")/100),rate=v("rate")/100,term=v("term"),debt=rate===0?p/term:p*rate/(1-Math.pow(1+rate,-term)),annual=debt+1e6*(v("opex")-v("income"));let text="Illustrative annual debt service: "+money(debt)+"\nAnnual net cash requirement: "+money(annual);if(valid($("lots")))text+="\nAnnual amount per equivalent lot: "+money(annual/v("lots"));set("cost-out",text);});bind("gravity-form",()=>{const e=v("gravity-eff");set("gravity-eff-label",e+"%");bar("gravity-bar",e);$("gravity-chart").setAttribute("aria-label",e+" percent discharge efficiency");if(!["gravity-mass","gravity-height"].every(id=>valid($(id)))){set("gravity-gross","Enter inputs");set("gravity-net","Enter inputs");return}const kwh=v("gravity-mass")*1000*9.81*v("gravity-height")/3600000;set("gravity-gross",num(kwh,3)+" kWh");set("gravity-net",num(kwh*e/100,3)+" kWh");});})();

// A single directory for articles, maps and tools. The page links also work without JS.
(() => {
  const dialog = document.querySelector('#site-menu');
  if (!dialog) return;
  const open = document.querySelector('.open-menu');
  const main = document.getElementById('main');
  const search = dialog.querySelector('input');
  const page = document.querySelector('.case-nav [aria-current]')?.getAttribute('href');
  const add = (group, href, title) => {
    const a = document.createElement('a');
    a.href = href;
    a.textContent = title;
    group.append(a);
    return a;
  };
  const shortcut=document.createElement('div');
  shortcut.className='directory-shortcuts';
  add(shortcut,'island-tour.html','Island journey');
  add(shortcut,'command-centre.html#journey','Ferry proposal');
  add(shortcut,'command-centre.html#scenes','3D & animations');
  add(shortcut,'command-centre.html#pages','All pages');
  add(shortcut,'business.html#tracker','Funding tracker');
  add(shortcut,'updates.html','Update log');
  add(shortcut,'page-register.html','Page register');
  search.before(shortcut);
  const complete = dialog.querySelector('.all-tools');
  complete.href='command-centre.html#scenes';
  complete.textContent='Browse every scene →';
  const here = dialog.querySelector('.on-page');
  const tools = dialog.querySelector('nav div:nth-child(2)');
  const named = {
    offer:'Two ferry landings', 'town-loop':'Dunwich loop', 'field-record':'Station sites',
    scope:'Contract scope', 'growth-path':page==='gumpi.html'?'Funding':null,
    'island-fund':'Straddie Sovereign Wealth Fund', 'community-context':'One Mile decisions', 'ferry-songs':'Music by i C. infinity',
    loop:'Parking options and capacity', stations:'Passenger stations and trips',
    'build-station':'Station construction', parking:'Parking limits', evening:'Evening journeys',
    hall:'Passenger information', layout:'Site plan and access', power:'Walls and services',
    coast:'Waterfront and 360° views', sequence:'Construction stages',
    works:'Workshop skills', time:'Time and C-hours', jobs:'Paid shifts', orders:'Workshop orders', future:'Future technology',
    packages:'Work packages', parts:'Shop fit-out', workforce:'Jobs and income', lifecycle:'Operating costs',
    register:'Evidence register', cliff:'Bayly Street cliff', agreement:'Community agreement'
  };
  if (page==='gumpi-terminal.html') {
    for (const button of main.querySelectorAll('.design-options button')) {
      add(here, '#'+button.getAttribute('aria-controls'), button.textContent);
    }
  } else if (page==='gumpi-access.html') {
    add(here,'#sites','Route map');
    add(here,'#capacity','Parking capacity');
    add(here,'#station-prices','Station costs');
  } else add(here, '#top', 'Overview');

  // Keep the complete article available in print and make each subject directly addressable.
  const sections = [...main.querySelectorAll(':scope > section:not(#related-updates)')];
  for (const [index, section] of sections.entries()) {
    const heading = section.querySelector('h2');
    const label = named[section.id] || heading?.textContent.trim();
    if (!label) continue;
    section.id ||= 'topic-' + (index+1);
    add(here,'#'+section.id,label);
    if(section.classList.contains('quick-access') || main.classList.contains('cost-book')) continue;
    const details = document.createElement('details');
    details.className = 'topic';
    const summary = document.createElement('summary');
    summary.textContent = label;
    if (heading && label===heading.textContent.trim()) heading.classList.add('topic-heading');
    section.before(details);
    details.append(summary,section);
    // The evidence register and cost inputs stay in view on their dedicated pages.
    if (['register','packages','works'].includes(section.id)) details.open=true;
  }

  const model = tools.querySelector('a[href^="gumpi-stations"]');
  add(tools,'gumpi-stations.html?site=junner&view=train','Junner Street pods');
  add(tools,'tunnel-studio.html?view=loop&start=original&alignment=central','Dunwich loop');
  add(tools,'spoil.html#material-form','Sand and materials');
  const parking=add(tools,page==='gumpi-access.html'?'#capacity':'gumpi-access.html#capacity','Parking capacity');
  add(tools,'gumpi-industry.html#time','Time and C-hours');
  add(tools,'mallon-yard.html?view=shed','Machine assembly shed');
  function selectStation(site,label){
    model.href='gumpi-stations.html?site='+site;
    model.textContent='Station walkthrough · '+label;
  }
  const lots={mallon:'Mallon south',north:'Mallon north',junner:'Junner Street',one:'One Mile'};
  const lot=new URLSearchParams(location.search).get('lot');
  if(Object.hasOwn(lots,lot)){
    selectStation(lot,lots[lot]);
    if(page!=='gumpi-access.html')parking.search='?lot='+lot;
  } else if(page==='gumpi-access.html') selectStation('one',lots.one);
  for(const button of main.querySelectorAll('[data-lot],.station-gallery [data-choice]')){
    const id=button.getAttribute('aria-controls');
    const anchor=id && document.getElementById(id)?.querySelector('a.go');
    const site=button.dataset.lot || (anchor && new URL(anchor.href).searchParams.get('site'));
    if(!Object.hasOwn(lots,site))continue;
    const update=()=>selectStation(site,lots[site]);
    button.addEventListener('click',update);
    if(id){
      const linked=()=>{if(location.hash==='#'+id) update()};
      linked();
      window.addEventListener('hashchange',linked);
    }
  }
  // Keep same-page jumps in this tab so unsaved form entries survive.
  const file=(location.pathname.split('/').pop()?.replace(/\.html$/,'')||'index')+'.html';
  const localLink=href=>href.startsWith(file+'#')?href.slice(file.length):href;
  for(const a of dialog.querySelectorAll('a[href]')){
    if(a.hash)a.setAttribute('href',localLink(a.getAttribute('href')));
  }
  const normalise=value=>value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
  const subjects=dialog.querySelector('nav .subjects');
  let keywords={},shortcuts=()=>[];
  const matches=document.createElement('div');
  matches.className='subjects';
  matches.hidden=true;
  const label=document.createElement('h3');
  label.textContent='Go directly to';
  dialog.querySelector('nav').prepend(matches);
  function filter(){
    const query=normalise(search.value),words=query.split(' ');
    const accepts=text=>words.every(word=>text.includes(word));
    // Keep individual lines and stops out of the unfiltered menu. A line
    // named Main Beach comes before other lines that also stop there.
    matches.replaceChildren(label);
    const direct=shortcuts(query);
    for(const [href,name] of direct)add(matches,localLink(href),name);
    matches.hidden=!direct.length;
    let total=direct.length;
    for(const group of dialog.querySelectorAll('nav > div')){
      if(group===matches)continue;
      let count=0;
      for(const a of group.querySelectorAll('a')){
        const href=a.getAttribute('href');
        const key=href.startsWith('#')?file+href:href;
        const name=[group.querySelector('h3').textContent,a.textContent,href,keywords[key]].join(' ');
        a.hidden=!accepts(normalise(name));
        if(!a.hidden) count++;
      }
      group.hidden=!count;
      total+=count;
    }
    dialog.querySelector('[role=status]').hidden=!!total;
  }
  // Supplement the static chapter links with any new destinations.
  import('./page-directory.js?v=7').then(({pages,pageKeywords,articleShortcuts})=>{
    keywords=pageKeywords;
    shortcuts=articleShortcuts;
    const listed=new Set(Array.from(dialog.querySelectorAll('nav a'),a=>a.getAttribute('href').split(/[?#]/)[0]));
    for(const {href,title} of pages)if(!listed.has(href))add(subjects,href,title);
    add(subjects,'island-tour.html#brisbane','Brisbane 2032 · Island journey');
    add(subjects,'business.html#tracker','Funding and patient capital · Straddie Sovereign Wealth Fund');
    add(subjects,'mallon-yard.html?view=garden','Machine garden · archived models');
    if(dialog.open)filter();
  }).catch(()=>{}); // The original HTML links remain available offline.
  search.addEventListener('input',filter);
  search.addEventListener('keydown',e=>{
    if(e.key==='Enter')dialog.querySelector('nav a:not([hidden])')?.click();
  });
  open.hidden=false;
  open.onclick=()=>{
    search.value='';
    filter();
    dialog.showModal();
    dialog.scrollTop=0;
    search.focus({preventScroll:true});
  };
  dialog.addEventListener('click', e=>{
    if(e.target.closest('a')) dialog.close();
    if(e.target===dialog){
      const b=dialog.getBoundingClientRect();
      if(e.clientX<b.left || e.clientX>b.right || e.clientY<b.top || e.clientY>b.bottom)dialog.close();
    }
  });
  function reveal(){
    const target=document.getElementById(location.hash.slice(1));
    if(!target)return;
    for(let p=target;p && p!==main;p=p.parentElement){
      if(p.matches('details'))p.open=true;
    }
    if(target.closest('.design-book')){
      requestAnimationFrame(()=>window.scrollTo({top:0,behavior:'instant'}));
    }else if(target.closest('.topic')){
      const dest=target.closest('[data-switch]') || (target.matches('section')?target.parentElement:target);
      requestAnimationFrame(()=>dest.scrollIntoView({block:'start',behavior:'instant'}));
    }
  }
  window.addEventListener('hashchange',reveal);
  // Run after the calculators have inserted their individual package panels.
  window.addEventListener('DOMContentLoaded',reveal);
  document.addEventListener('click',event=>{
    const a=event.target.closest('a[href^="#"]');
    if(a && a.hash===location.hash)reveal();
  });
  window.addEventListener('beforeprint',()=>{
    for(const el of main.querySelectorAll('details.topic:not([open])')){
      el.dataset.forPrint='';el.open=true;
    }
  });
  window.addEventListener('afterprint',()=>{
    for(const el of main.querySelectorAll('details[data-for-print]')){
      el.open=false;delete el.dataset.forPrint;
    }
  });
})();
