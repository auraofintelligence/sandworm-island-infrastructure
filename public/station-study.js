import {stationStorage,stationDefaults} from './station-storage.js';
import {estimate} from './island-power.js';

const $=id=>document.getElementById(id);
const fmt=(n,d=1)=>n===null?'—':n.toLocaleString('en-AU',{maximumFractionDigits:d});
const text=(id,value)=>$(id).textContent=value;
const picks=['Illawong Crescent','Rainbow Crescent','East Coast Road'];
const night=estimate({area:'straddie'}).night*1000;
const fields=[
  ['count','Shafts per station',1],['mass','Sand per weight (t)'],['density','Sand density (t/m³)'],
  ['diameter','Inside fill diameter (m)'],['casing','End caps combined (m)',0],
  ['head','Hoist space (m)',0],['landing','Bottom clearance (m)',0],
  ['motor','Motor efficiency (%)',1,100],['generator','Generator efficiency (%)',1,100]
];
const settings=$('stationInputs');
let options={...stationDefaults,grounds:{}},terrain,rows;
let selected=new URLSearchParams(location.search).get('station')||picks[0];

function cycle(r){
  if(r.ground===null)return 'Enter an assumed ground level to include this site.';
  if(!r.travel)return 'The weight and clearances leave no room for travel. This site contributes zero to the total.';
  return fmt(r.charge)+' kWh to charge → '+fmt(r.stored)+' kWh stored → '+fmt(r.kwh)+' kWh delivered.'
}
function focusStation(){
  const r=rows.find(r=>r.name===selected)||rows[0];
  selected=r.name;
  text('stationName',r.name);
  const levels=r.levels.map(n=>fmt(n)+' m').join(' and ');
  text('stationRoute',r.lines.join(' · ')+(r.shared?' · Shared stop':'')+
    (r.manual?' · Manual level':'')+(r.levels.length>1?' · Levels '+levels+'. Using the first.':''));
  text('stationMath',r.ground===null?'Trial platform level '+fmt(r.platform)+' m.':
    'Ground '+fmt(r.ground)+' m to platform '+fmt(r.platform)+' m gives '+fmt(r.depth)+' m depth. Allow '+
    fmt(r.reserve,2)+' m for the weight, hoist and landing. Usable travel is '+fmt(r.travel,2)+' m.');
  text('stationCycle',cycle(r));
  $('stationMetres').value=r.ground??'';
  text('stationSample',(r.source==='assumed'?'Using your test level. ':'')+
    (r.sample===null?'No terrain sample here.':'Terrain sample '+fmt(r.sample)+' m at '+r.lon.toFixed(5)+', '+r.lat.toFixed(5)+'.'));
  $('clearGround').disabled=r.source!=='assumed';
  for(const b of $('stationPicks').children)b.setAttribute('aria-pressed',String(b.dataset.place===selected));
  for(const b of $('stationRows').querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.place===selected))
}
function selectStation(e){
  const b=e.target.closest('button[data-place]');
  if(!b)return;
  selected=b.dataset.place;
  focusStation();
  if($('stationRows').contains(b)){
    $('stationName').tabIndex=-1;
    $('stationName').focus({preventScroll:true});
    $('stationFocus').scrollIntoView({block:'center'})
  }
}
function table(){
  const query=$('stationSearch').value.toLowerCase().trim();
  const list=rows.filter(r=>[r.name,...r.lines].join(' ').toLowerCase().includes(query));
  if($('stationOrder').value==='ground')list.sort((a,b)=>(b.ground??-Infinity)-(a.ground??-Infinity));
  if($('stationOrder').value==='name')list.sort((a,b)=>a.name.localeCompare(b.name,'en-AU'));
  const peak=rows[0]?.kwh||1;
  $('stationRows').innerHTML=list.map(r=>{
    const tags=[r.shared?'Shared':'',r.manual?'Manual':'',r.source==='assumed'?'Test level':''].filter(Boolean);
    return '<tr><th scope="row"><button type="button" data-place="'+r.name+'" aria-pressed="'+(r.name===selected)+'">'+r.name+'</button>'+
      (tags.length?'<span>'+tags.join(' · ')+'</span>':'')+'</th>'+
      [r.ground,r.platform,r.depth,r.travel].map(n=>'<td>'+fmt(n)+'</td>').join('')+
      '<td style="--yield:'+(r.kwh||0)/peak*100+'%">'+fmt(r.kwh)+'</td></tr>'
  }).join('');
  text('stationCount',list.length+' of '+rows.length+' stations')
}
function refresh(){
  rows=stationStorage(terrain,options);
  const viable=rows.filter(r=>r.travel>0);
  const missing=rows.filter(r=>r.ground===null).length;
  const sum=field=>viable.reduce((total,r)=>total+r[field],0);
  const energy=sum('kwh'),input=sum('charge');
  const totals=[['Delivered per cycle',fmt(energy/1000,3)+' MWh'],['Electricity to charge',fmt(input/1000,3)+' MWh'],
    ['Share of one night',fmt(100*energy/night,2)+'%'],['Sand in the weights',fmt(sum('volume'))+' m³']];
  $('stationTotals').innerHTML=totals.map(([label,value])=>'<div>'+label+'<strong>'+(missing===rows.length?'—':value)+'</strong></div>').join('');
  const r=rows[0];
  $('stationScale').innerHTML=viable.length+' of '+rows.length+' sites have room for travel in this model'+
    (missing?' ('+missing+' missing ground levels)':'')+'. With '+r.count+' × '+fmt(options.mass)+' t at each, that’s '+
    fmt(sum('count'))+' separate shafts and '+fmt(sum('tonnes'))+' t of sand. Compare one discharge to the '+
    '<a href="smbi-shafts.html#overnight">three-town overnight estimate</a> of '+fmt(night/1000,2)+' MWh before reserve. '+
    'The percentage compares energy only. Delivery speed and peak demand still matter.';
  $('stationPicks').innerHTML=picks.map(name=>{
    const p=rows.find(row=>row.name===name);
    return '<button type="button" data-place="'+name+'"><span>'+name+'</span><small>'+
      (p.ground===null?'Enter ground level':fmt(p.ground)+' m ground · '+fmt(p.travel)+' m travel')+
      '</small><strong>'+fmt(p.kwh)+' kWh</strong></button>'
  }).join('');
  text('weightVolume',fmt(r.volume)+' m³ of sand per station. Each weight needs '+fmt(r.volume/r.count)+' m³, making its body '+
    fmt(r.body,2)+' m high including caps. Set aside '+fmt(options.head+options.landing)+' m for the hoist and landing. '+
    'Round-trip efficiency is '+fmt(options.motor*options.generator/100)+'%.');
  table();focusStation()
}

settings.innerHTML=fields.map(([name,label,min=.001,max])=>
  '<label>'+label+'<input type="number" name="'+name+'" required min="'+min+'"'+
  (max?' max="'+max+'"':'')+' step="'+(name==='count'?'1':'any')+'" value="'+stationDefaults[name]+'"></label>'
).join('')+'<p id="weightVolume"></p><button>Recalculate stations</button><button type="button" id="stationReset">Reset all test levels and settings</button>';
settings.onsubmit=e=>{
  e.preventDefault();
  for(const [key] of fields)options[key]=settings.elements.namedItem(key).valueAsNumber;
  refresh()
};
$('stationReset').onclick=()=>{
  settings.reset();options={...stationDefaults,grounds:{}};refresh()
};
$('stationGround').onsubmit=e=>{
  e.preventDefault();
  options.grounds[selected]=$('stationMetres').valueAsNumber;refresh()
};
$('clearGround').onclick=()=>{delete options.grounds[selected];refresh()};
$('stationSearch').oninput=table;
$('stationOrder').onchange=table;
$('stationPicks').onclick=$('stationRows').onclick=selectStation;
refresh();
try{
  const response=await fetch('station-terrain.json');
  if(!response.ok)throw Error('Terrain unavailable');
  terrain=await response.json();
  const source=document.createElement('a');
  source.textContent=terrain.source;source.href=terrain.url;
  source.target='_blank';source.rel='noopener noreferrer';
  const licence=document.createElement('a');
  licence.textContent=terrain.attribution;licence.href=terrain.licence;
  licence.target='_blank';licence.rel='noopener noreferrer';
  $('stationData').replaceChildren(source,' · '+terrain.datum+' · '+terrain.resolution+' · ',licence,'. '+terrain.datumNote);
  refresh()
}catch{
  text('stationData','Terrain samples could not load. Enter test levels for individual stations or reload to try again.')
}
