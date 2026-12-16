import {streetStudy,boreQuantities} from './smbi-street.js';
import {local,projection} from './tunnel-plan.js';
import {satelliteLayer} from './tunnel-ground.js';
import {bayAerial} from './smbi-map.js';
import {catalogue} from './smbi-corridor.js';

const valuation='https://www.qld.gov.au/environment/land/title/valuation/2026-valuations/redland-city-council';
const repairs='https://www.seqwater.com.au/project/macleay-island-pipeline-replacement';
const link=(url,text)=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${text} ↗</a>`;
const fmt=n=>n.toLocaleString('en-AU',{maximumFractionDigits:2});

// Queensland 2026 valuation release, residential land at 1 October 2025.
// These are the published localities, counts and medians. A median times a
// count does not give total land value. Only sum the hypothetical changes.
export const islands=[
  ['Russell',75000,6399],['Macleay',95000,3258],['Lamb',80000,624],['Karragarra',140000,205]
];
const count=islands.reduce((n,row)=>n+row[2],0);
export function landChange(average,island='All four'){
  const n=island==='All four'?count:islands.find(row=>row[0]===island)?.[2];
  if(!n||!Number.isFinite(average))throw RangeError('Choose a listed island and a numeric change');
  return n*average
}

function choices(box,group,labels,start,choose){
  box.setAttribute('role','group');
  box.setAttribute('aria-label',group);
  box.innerHTML=labels.map(label=>`<button type="button">${label}</button>`).join('');
  const buttons=[...box.children];
  function pick(i){
    buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
    choose(i)
  }
  buttons.forEach((button,i)=>button.onclick=()=>pick(i));
  pick(start);
  return pick
}

// Use the same centreline, nearest-street test and aerial as the SMBI builder.
// No cadastral access, sewer grade, construction route or uptake is inferred.
let study;
async function bamboo(signal){
  if(study)return study;
  const rows=await Promise.all(['smbi-roads.json','smbi-points.json'].map(async file=>{
    const r=await fetch(file,{signal});
    if(!r.ok)throw Error('Street data unavailable');
    return r.json()
  }));
  return study=streetStudy(...rows)
}

function drawStreet(canvas,street,signal){
  const ctx=canvas.getContext('2d');
  const {spans,context,drops,near,far}=street;
  const xs=[...drops.map(d=>d.x),...spans.flatMap(s=>[s.x,s.u])];
  const ys=[...drops.map(d=>d.y),...spans.flatMap(s=>[s.y,s.v])];
  const west=Math.min(...xs),east=Math.max(...xs),north=Math.min(...ys),south=Math.max(...ys);
  const cx=(west+east)/2,cy=(north+south)/2;
  const roads=context.filter(s=>Math.abs(s.x-cx)<1200&&Math.abs(s.y-cy)<1200);
  let step=0;
  const aerial=satelliteLayer(paint,()=>{},false,[local(bayAerial.nw),local(bayAerial.se)],bayAerial);
  function paint(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(signal?.aborted||!w||h<30)return;
    const scale=Math.min((w-36)/(east-west),(h-26)/(south-north));
    const cam=projection(cx,cy,w/2,h/2,scale,0,0,1);
    const px=Math.min(2,window.devicePixelRatio||1);
    canvas.width=w*px;canvas.height=h*px;
    ctx.setTransform(px,0,0,px,0,0);
    ctx.fillStyle='#073038';ctx.fillRect(0,0,w,h);
    ctx.save();ctx.transform(...cam.matrix);
    aerial(ctx,w,h,scale,cam,new URLSearchParams(location.search).get('imagery')!=='local');ctx.restore();
    ctx.fillStyle='#021f2896';ctx.fillRect(0,0,w,h);
    ctx.lineCap='round';
    function paths(lines,color,weight){
      ctx.beginPath();
      for(const {x,y,u,v} of lines){ctx.moveTo(...cam.screen(x,y));ctx.lineTo(...cam.screen(u,v))}
      ctx.strokeStyle=color;ctx.lineWidth=weight;ctx.stroke()
    }
    paths(roads,'#fffbd65e',2);
    paths(spans,'#001621',8);paths(spans,'#5cf2d7',4.5);
    const highlight=step===1?near:step===2?far:[];
    const tone=step===1?'#fffbe4':'#ffbf61';
    ctx.setLineDash([3,4]);paths(highlight,tone,1.9);ctx.setLineDash([]);
    for(const p of drops){
      const focus=highlight.includes(p);
      ctx.beginPath();ctx.arc(...cam.screen(p.x,p.y),focus?4.5:w>450?3.6:2.7,0,2*Math.PI);
      ctx.strokeStyle='#031e24';ctx.lineWidth=1.6;
      ctx.fillStyle=focus?tone:step?'#9fb3ad':'#fffbe4';ctx.fill();ctx.stroke()
    }
    const m=scale*100>w*.26?50:100;
    ctx.fillStyle='#062531d9';ctx.fillRect(7,h-26,scale*m+14,24);
    ctx.fillStyle='#fff';ctx.fillRect(14,h-8,m*scale,2);ctx.font='bold 11px system-ui';ctx.fillText(m+' m',14,h-12)
  }
  const resize=new ResizeObserver(paint);resize.observe(canvas);
  signal?.addEventListener('abort',()=>resize.disconnect(),{once:true});
  return i=>{step=i;paint()}
}

export function lot(host,street,signal){
  const {island,street:name,length,limit,drops,near,far,branchLength}=street;
  const scenes=[
    ['The street',`${Math.round(length)} m along ${name}`,
      `The green line follows the road centre. It’s the nearest street for ${drops.length} mapped addresses. How much extra pipe would it take to reach them?`],
    ['Connections',`${near.length} within ${limit} m`,
      `The dashed lines add up to ${Math.round(branchLength)} m, even before bends. They measure straight to address points. A survey would find the actual pipe routes.`],
    ['Access',`${far.length} farther away`,
      'Could neighbours share a branch? Check the land slope, property boundaries and permission to cross before counting anyone as connected.']
  ];
  host.innerHTML=`<div class="land-source">${link('qsat-credits.txt','Aerial © Planet Labs')}${link('smbi-builder.html','Data © Queensland')}</div>
    <div class="land-body">
      <canvas class="lot-map" role="img" aria-label="${name}, ${island} Island. North up."></canvas>
      <div class="land-scene" role="status"></div>
      <div class="land-choices"></div>
    </div>`;
  const canvas=host.querySelector('.lot-map');
  const draw=drawStreet(canvas,street,signal);
  choices(host.querySelector('.land-choices'),'Follow the street connections',scenes.map(s=>s[0]),0,i=>{
    const [,title,text]=scenes[i];
    host.querySelector('.land-scene').innerHTML=`<strong>${title}</strong><span>${text}</span>`;
    canvas.setAttribute('aria-label',`${name}, ${island} Island. North up. ${title}. ${text}`);draw(i)
  })
}

function equity(host){
  host.innerHTML=`<div class="land-source">${link(valuation,'QLD valuations')}</div>
    <div class="land-body">
      <div class="land-scene"><small>1 October 2025 · Residential land</small><strong>${fmt(count)} properties</strong></div>
      <div class="land-header"><span>Island</span><span>Median value</span><span>Properties</span></div>
      <div class="land-islands">${islands.map(([name,median,n])=>
        `<div><span>${name}</span><span style="--median:${100*median/Math.max(...islands.map(r=>r[1]))}%">$${fmt(median)}</span><span>${fmt(n)}</span></div>`).join('')}</div>
      <p class="land-evidence">To test a change in value, compare sales of similar blocks with and without a connection over the same period.</p>
    </div>`
}

export function costs(host,street){
  const {length}=street;
  const sizes=[['Robot access',1.8,1.5,'robot=1&'],['Crew access',3.3,3,'']];
  host.innerHTML=`<div class="land-source">${link('smbi.html#street-study','How it’s measured')}</div>
    <div class="land-body">
      <div class="land-cut"></div>
      <div class="land-scene" role="status"></div>
      <div class="land-choices"></div>
    </div>`;
  choices(host.querySelector('.land-choices'),'Compare excavation for the same street',sizes.map(o=>o[0]),0,i=>{
    const [label,cut,clear,query]=sizes[i];
    const {excavation}=boreQuantities(length,cut,clear);
    host.querySelector('.land-cut').innerHTML=`<iframe title="${label} · service tunnel concept" src="smbi-services.html?${query}view=cut&quick=1"></iframe>`;
    host.querySelector('.land-scene').innerHTML=`<small>${cut} m cut · ${clear} m clear</small>
      <strong>About ${fmt(Math.round(excavation))} m³ of ground</strong>
      <span>Area of the circular cut × ${fmt(Math.round(length))} m along ${street.street}. Shafts, side connections and ground treatment would add work.</span>`
  })
}

function future(host,signal){
  // Reuse the study's section and selection controls so duct sizes and
  // locations match the editable tunnel instead of drawing a second model.
  const options=[
    ['Fibre','Spare fibre duct','Pull new fibre','An empty duct leaves room for a later cable. Check the bends and pulling distance before counting on it.'],
    ['Power','Spare power duct','Keep a spare','An extra duct could take a new feeder without reopening the street. Check heat and clearance first.'],
    ['Water','Drinking water','$2.5m for 400 m','A damaged water main between Lamb and Macleay was hard to reach through mudflats. Seqwater replaced the full section.'],
    ['Upkeep',null,'Time a repair','Compare crew hours, parts and road closures for the same repair. Include robot maintenance and access to the tunnel.']
  ];
  host.innerHTML=`<div class="land-source"></div>
    <div class="land-body">
      <div class="land-section">
        <div class="land-view"></div>
        <div class="land-scene" role="status"></div>
      </div>
      <div class="land-choices"></div>
    </div>`;
  const frame=document.createElement('iframe');
  frame.title='3D utility tunnel cross-section. Tap any pipe for its name.';
  let active,direct;
  function trace(){
    const doc=frame.contentDocument;
    if(!doc)return;
    const current=doc.querySelector('.service.selected button');
    const target=[...doc.querySelectorAll('.service[data-id] button')].find(b=>b.textContent===active);
    if(target!==current)(target||current)?.click()
  }
  const choose=choices(host.querySelector('.land-choices'),'Inspect the service tunnel',options.map(s=>s[0]),0,i=>{
    const [label,part,title,text]=options[i]||direct;
    active=part;
    const item=catalogue.find(o=>o.name===part);
    const description=label==='Water'?'Lamb – Macleay':item?fmt(item.od)+' mm OD':'Trial only';
    host.querySelector('.land-source').innerHTML=label==='Water'?link(repairs,'Seqwater'):link('smbi-services.html','Full section');
    host.querySelector('.land-scene').innerHTML=`<small>${description}</small><strong>${title}</strong><span>${text}</span>`;
    trace()
  });
  frame.onload=()=>{
    const doc=frame.contentDocument;
    if(!doc?.querySelector('.service[data-id]')){
      frame.remove();
      return
    }
    // Move the legend beside the section so it never covers a small pipe.
    doc.getElementById('legend').style.visibility='hidden';
    trace();
    const selection=doc.getElementById('selection');
    const observer=new MutationObserver(()=>{
      const name=selection.textContent||null;
      if(name===active)return;
      const found=catalogue.find(o=>o.name===name);
      direct=['Study',name,found?.name||'Explore the section',found?
        `${found.family}. The diameter shown is the outside of the pipe or duct. Allow space for joints and maintenance.`:
        'Select a service in the tunnel or use the four examples below.'];
      choose(name?options.findIndex(option=>option[1]===name):-1)
    });
    observer.observe(selection,{childList:true});
    signal?.addEventListener('abort',()=>observer.disconnect(),{once:true})
  };
  frame.src='smbi-services.html?view=end&quick=1';
  host.querySelector('.land-view').append(frame)
}

export function renderLand(host,action,signal){
  const views={lot,equity,costs,future};
  if(!Object.hasOwn(views,action))throw RangeError('Unknown land scene');
  host.className='tour-land land-'+action;
  if(action==='lot'||action==='costs')return bamboo(signal).then(street=>{
    if(!signal?.aborted)views[action](host,street,signal)
  });
  views[action](host,signal)
}
