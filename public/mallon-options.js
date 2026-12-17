import {mallonRoute,northOnly,alignmentChoice} from './mallon-route.js?v=lot2';
import {trace,tightestBend} from './tunnel-plan.js';
import {northSite,centralSite,southSite} from './mallon-layout.js?v=lot2';

export const alignmentName={original:'Current map',central:'Centred North','shared-north':'North bend',north:'North only',south:'South only',both:'Both stops'};
export function yardChoice(params){
 if(params.has('alignment'))return alignmentChoice(params.get('alignment'));
 return params.get('site')==='south'?'south':'central'
}
export function compareSite(params,choice,south){
 params.set('site',south?'north':'south');
 if(northOnly(choice)){
   params.set('fromNorth',choice);params.set('alignment','south')
 }else if(choice==='south'){
   const back=params.get('fromNorth');
   params.set('alignment',northOnly(back)?back:'central');params.delete('fromNorth')
 }
}
const descriptions={
 original:'Keep the current loop and its existing stops. Compare the two possible works yards.',
 central:'The first drive starts its descent at the centre of North. The station and solar parking follow the same 45° line.',
 'shared-north':'Earlier option with a bend through North and separate spur endpoints.',
 north:'Earlier straight approach. The rear of the launch bed sits at the station.',
 south:'Put the stop near the middle of South. Leave room for the casting banks to its west.',
 both:'Keep the western North point and run straight through to the South stop.'
};
const number=n=>Math.round(n).toLocaleString('en-AU');
export function routeStudies(T,draft,diameter){
 const current=trace(T,draft).length;
 return Object.keys(alignmentName).map(key=>{
   const line=mallonRoute(T,draft,key),curve=trace(T,line);
   const {path,length,anchors}=curve;
   const stations=anchors.filter((_,i)=>line.points[i].name.startsWith('Mallon'));
   return {key,path,stations,length,radius:tightestBend(curve),delta:length-current,volume:Math.PI*diameter**2/4*length}
 })
}
export function targetYard(source,key,south){
 const url=new URL(source);
 url.searchParams.set('site',south&&!northOnly(key)?'south':'north');
 url.searchParams.set('view','site');
 url.searchParams.set('alignment',key);
 url.searchParams.delete('fromNorth');
 for(const k of ['aerial','drive','asset','revision','chapter','room','options'])url.searchParams.delete(k);
 // The new alignment sets its own distance. A previous Studio order is
 // retained in its own run and must not silently set this trial's length.
 const args=new URLSearchParams(url.hash.slice(1));
 if(args.has('metres')){
   args.delete('metres');args.delete('scope');url.hash=args.toString()
 }
 return url.href
}
function sketch({key,path,stations}){
 // Fixed map extent and common scale make lateral shifts comparable.
 const polygon=site=>site.lot.map(([x,z])=>(x+site.origin[0])+','+(z+site.origin[1])).join(' ');
 const stroke=path.map(p=>p.x.toFixed(1)+','+p.z.toFixed(1)).join(' ');
 return `<svg viewBox="83 -5 550 399" aria-hidden="true">
  <polygon points="${polygon(key==='central'?centralSite:northSite)}"/><polygon points="${polygon(southSite)}"/>
  <polyline points="${stroke}"/>
  ${stations.map(p=>'<circle cx="'+p.x+'" cy="'+p.z+'" r="12"/>').join('')}
  <text x="530" y="156">N</text><text x="154" y="338">S</text>
 </svg>`
}
export function routeChooser(T,draft,choice,settings,stop){
 const $=id=>document.getElementById(id),panel=$('routeChoices');
 $('closeRoutes').onclick=()=>panel.close();
 $('routes').onclick=()=>{
   stop();
   const cfg=settings(),host=$('routeCards');
   host.replaceChildren();
   const edit=new URL($('editMap').href);
   edit.searchParams.set('alignment',choice);
   $('editChoice').href=edit.href;
   for(const row of routeStudies(T,draft,cfg.diameter)){
     const {key,length,delta,volume,radius}=row;
     const card=document.createElement('section');
     const diff=Math.abs(delta)<.5?'Baseline':number(Math.abs(delta))+' m '+(delta>0?'longer':'shorter');
     card.classList.toggle('chosen',choice===key);
     card.innerHTML='<h3>'+alignmentName[key]+'</h3>'+sketch(row)+
       '<span><strong>'+number(length)+' m</strong> &nbsp;'+diff+'</span>'+
       '<small>'+number(volume)+' m³ in situ</small>'+
       '<small>Tightest bend '+(Number.isFinite(radius)?'≈ '+number(radius)+' m radius':'unavailable')+'</small><p>'+descriptions[key]+'</p>';
     const links=document.createElement('div');
     for(const site of ['north','south']){
       if(northOnly(key)&&site!=='north'||key==='south'&&site!=='south')continue;
       const link=document.createElement('a');
       link.href=targetYard(location.href,key,site==='south');
       link.textContent=site==='south'?'South →':'North →';
       link.setAttribute('aria-label',alignmentName[key]+' · Open '+site+' yard');
       links.append(link)
     }
     card.append(links);host.append(card)
   }
   $('routeBasis').textContent='White dots mark stops. Gold outlines show study areas. Volumes assume a '+Number(cfg.diameter.toFixed(3))+' m cut. Sampled bends need engineering review.';
   panel.showModal();panel.scrollTop=0
 }
}
