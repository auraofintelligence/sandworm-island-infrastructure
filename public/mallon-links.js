import {yardChoice} from './mallon-options.js?v=lot2';
import {northOnly} from './mallon-route.js?v=lot2';

// Resolve site and drive exactly as the yard does. The yard can still reject
// a linked layout if its entry track does not fit the selected parcel.
export function yardContext(params){
 const choice=yardChoice(params);
 const south=choice==='south'||!northOnly(choice)&&params.get('site')==='south';
 const linked=params.get('layout')!=='free'&&!['reverse','both'].includes(params.get('drive'));
 return {choice,south,linked}
}

export function yardRunKey(south,linked,variant,hash){
 return (south?'mallon.south.v1.':'mallon.shared.v1.')+(linked?'entry.':'')+
   (variant==='original'?'':variant+'.')+hash
}

// The camera, cutaway and cutterhead pages have their own view controls.
// Carry the yard's view separately. Keep the production order in the fragment
// and never use an incoming URL as the return destination.
export function trialHref(href,source,origin){
 const url=new URL(href,source),p=source.searchParams,q=url.searchParams;
 const {south,choice,linked}=yardContext(p);
 const yard=/\/mallon-yard(?:\.html)?$/.test(url.pathname);
 const studio=/\/tunnel-studio(?:\.html)?$/.test(url.pathname);
 const view=q.get('view');
 if(yard&&((view==='wash'&&(!linked||south))||(view==='products'&&south))){
   // Wash equipment is on the North entry layout. South has no reuse pads.
   q.set('site','north');q.set('alignment','central');q.set('layout','entry');
   return url.href
 }
 if(origin||p.has('site')||p.has('alignment')||p.has('layout')||p.has('drive')){
   q.set('site',south?'south':'north');
   q.set('alignment',choice);
   q.set('layout',(origin?.linked??linked)?'entry':'free');
   if(['forward','both','reverse'].includes(p.get('drive')))q.set('drive',p.get('drive'));
   if(south&&northOnly(p.get('fromNorth')))q.set('fromNorth',p.get('fromNorth'));
   const back=origin?.view||p.get('yardView');
   if(yard&&!view&&back){
     if(back==='after'||back==='aerial'){q.set('view','site');q.set(back,'1')}
     else if(back==='hopper'||back==='cutaway'){q.set('view','launch');q.set('step',back==='hopper'?'hopper':'section')}
     else q.set('view',back)
   }else if(!yard&&back)q.set('yardView',back)
 }
 // Studio already uses #route, #local and #z for editable map links.
 const hash=/\/tunnel-studio(?:\.html)?$/.test(source.pathname)?
   (source.hash.startsWith('#yard=')?source.hash.slice(6):''):source.hash.slice(1);
 url.hash=studio&&hash?'yard='+hash:hash;
 return url.href
}

export function connectTrialLinks(source){
 for(const a of document.querySelectorAll('a[href^="mallon-yard.html"],a[href^="tbm-control.html"],a[href^="tbm-section.html"],a[href^="cutterheads.html"]')){
   a.href=trialHref(a.href,source)
 }
}
