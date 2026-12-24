import {stops,stopFor} from './tour-scenes.js';
import {newBuild,buildDate} from './new-build.js';
import {markets} from './tour-markets.js';
import {grow,sceneTools} from './scene-tools.js';
const activeMarket=()=>markets.find(m=>location.hash.endsWith('/'+m.id));
const $=id=>document.getElementById(id);
const cover=$('cover'),story=$('story'),finish=$('finish'),drawer=$('drawer');
const visual=$('visual'),sphere=document.querySelector('.field360');
const path=name=>'images/'+(name.includes('.')?name:name+'.webp');
const key='sandworm.quickTour.';
function read(k,otherwise){try{return JSON.parse(localStorage.getItem(key+k))??otherwise}catch{return otherwise}}
function write(k,v){try{localStorage.setItem(key+k,JSON.stringify(v));return true}catch{return false}}
const saved=new Set((read('saved',[]) instanceof Array?read('saved',[]):[]).map(k=>typeof k==='string'&&stopFor(k)?.id).filter(Boolean));
let current,viewController,panorama,sessionOnly=false,shareTimer;
// Start only this map's dependencies together. A shared link can jump to
// any stop, and loading a large background first slows down the controls.
const hinted=new Set();
function mapFiles(...files){
 for(const file of files){
   if(hinted.has(file))continue;
   hinted.add(file);
   const link=el('link');
   if(file.endsWith('.json')){
     link.rel='preload';link.as='fetch';link.crossOrigin='anonymous'
   }else link.rel='modulepreload';
   link.href=file;document.head.append(link)
 }
}
const chapters=[['amity','Amity erosion','amity-erosion-control'],['straddie','Eight lines','point-lookout'],['bay','Bay Islands','smbi-qsat.jpg'],['dive','The big dig','tunnels'],['products','Island futures','island-fish'],['brisbane','Brisbane network','brisbane-shopping'],['export','Egypt & beyond','export-egypt-1000mm']];
$('build').textContent=newBuild.title+' '+newBuild.version+' →';
$('buildDate').textContent='New build · '+buildDate(newBuild);
$('build').href='#'+newBuild.stop;
function showCover(){
 if(cover.classList.contains('ready'))return;
 cover.classList.add('ready');
 for(const [id,label,img] of chapters){
   const link=el('a');link.href='#'+id;
   link.append(picture(img,'',true),el('strong',label),el('span','↗'));$('jump').append(link)
 }
}
$('share').onclick=async()=>{
 const url=new URL(location.hash,location.href).href;
 try{
   await navigator.clipboard.writeText(url);clearTimeout(shareTimer);
   $('share').textContent='Copied ✓';shareTimer=setTimeout(()=>$('share').textContent='Copy link',2000)
 }catch{window.prompt('Copy this scene link',url)}
};
function el(tag,label,className){
 const node=document.createElement(tag);
 if(label)node.textContent=label;
 if(className)node.className=className;
 return node
}
function keepState(){
 const yes=saved.has(current?.id);
 $('keep').textContent=yes?'♥ Saved':'♡ Save';
 $('keep').setAttribute('aria-pressed',String(yes));
 $('saved').querySelector('span').textContent=saved.size
}
function toggle(id){
 if(saved.has(id))saved.delete(id);else saved.add(id);
 sessionOnly=!write('saved',[...saved]);keepState()
}
function picture(name,alt,thumbnail=false){
 const img=new Image();
 if(thumbnail){img.loading='lazy';img.fetchPriority='low'}
 img.src=path(name);img.alt=alt;
 if(name.endsWith('-site'))img.className='contain';
 return img
}
function listed(s,href,label=s.place){
 const a=el('a');a.href=href;
 a.append(picture(s.image,'',true),document.createTextNode(label),el('span',href.startsWith('#')?'→':'↗'));
 return a
}
function list(bookmarks){
 const body=$('choices');body.replaceChildren();
 $('drawerTitle').textContent=bookmarks?'Saved for later':'Island journey';
 $('drawerText').textContent=bookmarks?(saved.size?
   'Revisit a scene. '+(sessionOnly?'Saved in this tab only.':'Saved on this device only.'):'Tap ♡ Save at any stop to keep the full story here.'):'Jump to any stop. Spend as long as you like.';
 for(const s of bookmarks?stops.filter(s=>saved.has(s.id)):stops){
   const row=el('div',null,'listed'),a=listed(s,'#'+s.id);
   a.onclick=()=>drawer.close();row.append(a);
   if(bookmarks){
     const remove=el('button','Remove');remove.setAttribute('aria-label','Remove '+s.title);
     remove.onclick=()=>{toggle(s.id);list(true)};row.append(remove)
   }
   body.append(row)
 }
 if(!drawer.open)drawer.showModal()
}
$('saved').onclick=()=>list(true);
$('keep').onclick=()=>toggle(current.id);
$('all').onclick=()=>list(false);
// A 3D view or a moving picture can fill the screen. Its box stays where it is in the page,
// because a view that moves starts again. The maps bring a button of their own.
let filled=false,asked=false;
function fill(on=!filled){
 if(on===filled)return;
 filled=on;$('stage').classList.toggle('filled',on);$('unfill').hidden=!on;
 for(const e of document.querySelectorAll('header,footer,#trip,article'))e.inert=on;
 if(on){asked=false;document.documentElement.requestFullscreen?.({navigationUI:'hide'})?.then(()=>{asked=true},()=>{})}
 else if(document.fullscreenElement)document.exitFullscreen?.().catch(()=>{});
 $(on?'unfill':'fill').focus({preventScroll:true})
}
$('fill').innerHTML=grow;$('fill').onclick=()=>fill();$('unfill').onclick=()=>fill(false);
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&asked)fill(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')fill(false)});

function showPhoto(action){
 if(!panorama){
   const script=el('script');script.src='gumpi-360.js';
   panorama=new Promise((res,rej)=>{script.onload=res;script.onerror=rej});
   document.head.append(script)
 }
 return panorama.then(()=>{
   const select=sphere.querySelector('select');
   if(select.value!==action){select.value=action;select.dispatchEvent(new Event('change'))}
   window.dispatchEvent(new Event('resize'))
 })
}
function frameView(action,signal){
 const frame=el('iframe');frame.title=current.title;
 frame.src=action+'&quick=1';
 frame.onload=()=>{
   if(signal.aborted)return;
   const doc=frame.contentDocument;
   if(!doc?.querySelector('canvas')){frame.remove();$('tag').textContent='Illustration';$('detail').textContent='The interactive view couldn’t load. Try refreshing this page.';return}
   const replay=action.startsWith('smbi-services')&&!action.includes('view=end')?doc.getElementById('play'):action.includes('room=handover')?doc.getElementById('shiftPlay'):action.includes('step=hopper')?doc.getElementById('roll'):action.includes('view=loading')?doc.getElementById('playLoading'):action.includes('stations.html')?doc.getElementById('pause'):null;
   if(replay){
     const pause=el('button','Pause','scene-control');
     const sync=()=>{pause.textContent=replay.textContent.replace(/^[^a-z]+/i,'')};
     const probe=new doc.defaultView.MutationObserver(sync);probe.observe(replay,{childList:true,subtree:true});
     signal.addEventListener('abort',()=>probe.disconnect(),{once:true});
     pause.onclick=()=>replay.click();sync();visual.append(pause)
   }
 };
 visual.append(frame)
}
function reset(){
 fill(false);
 viewController?.abort();visual.replaceChildren();sphere.hidden=true
}
const southSite=()=>/#site\/south(?:-|$)/.test(location.hash);
function siteKey(i,south){
 return (south?['south-before','south','south-after']:['before','north','after'])[i]
}
function siteChoice(i){
 const south=southSite();
 const options=el('nav','','yard-sites');
 options.setAttribute('role','group');options.setAttribute('aria-label','Mallon Street site');
 for(const [index,label] of ['North','South'].entries()){
   const b=el('button',label);
   b.setAttribute('aria-pressed',String(index===Number(south)));
   b.onclick=()=>{
     if(south===!!index)return;
     history.replaceState(null,'','#site/'+siteKey(i,!!index));view(i)
   };
   options.append(b)
 }
 visual.append(options)
}
// Families keep the public controls compact while each idea has its own URL.
function ideaPicker(views,choose){
 const groups=[...new Set(views.map(v=>v.group))];
 const strip=el('div',null,'families'),tiles=el('div',null,'ideas');
 strip.setAttribute('role','group');strip.setAttribute('aria-label','Island futures');
 tiles.setAttribute('role','group');tiles.setAttribute('aria-label','Explore an idea');
 const last=new Map();
 for(const group of groups){
   const b=el('button',group);
   b.onclick=()=>choose(last.get(group)??views.findIndex(v=>v.group===group));
   strip.append(b)
 }
 for(const [i,v] of views.entries()){
   const b=el('button');
   b.append(picture(v.thumb||v.image,'',true),el('span',v.label));
   b.onclick=()=>choose(i);tiles.append(b)
 }
 $('switches').replaceChildren(strip,tiles);
 return i=>{
   const group=views[i].group;last.set(group,i);
   [...strip.children].forEach((b,n)=>b.setAttribute('aria-pressed',String(group===groups[n])));
   [...tiles.children].forEach((b,n)=>{
     b.hidden=group!==views[n].group;b.setAttribute('aria-pressed',String(n===i))
   })
 }
}
let selectIdea;
function addLink(label,href){
 const a=el('a',label+(href.startsWith('https:')?' ↗':' →'));
 a.href=href;
 if(href.startsWith('https:')){a.target='_blank';a.rel='noopener noreferrer'}
 $('detail').append(document.createElement('br'),a)
}
async function view(i){
 reset();viewController=new AbortController();
 const {signal}=viewController,{image,action:baseAction,hint}=current.views[i];
 const action=current.id==='site'?baseAction+(southSite()?'&site=south&alignment=south':'&site=north&alignment=central'):baseAction;
 const option=current.views[i];
 if(selectIdea)selectIdea(i);
 else for(const [id,button] of [...$('switches').children].entries())button.setAttribute('aria-pressed',String(i===id));
 $('detail').textContent=hint;
 if(current.id==='site'&&!southSite()){
   $('detail').textContent=[
     'Lot 2 on D90450 is the mapped starting point. A site walk and a tree survey would help identify what to keep.',
     'The cutter starts its descent at the centre of the lot. Trucks would use Mallon Street, with separate staff access from Mitchell Crescent.',
     'The station and solar parking follow the same 45° line as the launch. The short Finnegan Street frontage could provide a walking link.'
   ][i]??hint
 }
 if(option.heading)$('detail').prepend(el('strong',option.heading));
 if(option.link)addLink(...option.link);
 if(option.example)addLink(...option.example);
 if(option.credit){
   const note=el('small',option.credit+' · '),[name,url]=option.licence;
   const licence=el('a',name);licence.href=url;licence.target='_blank';licence.rel='noopener noreferrer';
   note.append(licence);$('detail').append(note)
 }
 if(action==='costs'||action==='lot'||action==='equity'){
   const link=el('a',action==='equity'?'Check council planning requirements ↗':'See the street measurements →');
   link.href=action==='equity'?'https://www.redland.qld.gov.au/Planning-building-and-development/What-approvals-do-I-need/Residential-projects/Dwellings/Building-a-house-on-SMBI':'smbi.html#street-study';
   if(action==='equity'){link.target='_blank';link.rel='noopener'}
   $('detail').append(document.createElement('br'),link)
 }
 if(current.id==='bay'){
   const link=el('a',action==='services'?'Open the SMBI street map →':'Open the passenger map →');
   link.href=action==='services'?'smbi-builder.html':'smbi-subway.html';
   $('detail').append(document.createElement('br'),link)
 }
 if(action==='dive'){
   const link=el('a','See the side cutaway at Mallon →');
   link.href='mallon-yard.html?site=north&alignment=central&view=launch&step=section&drive=forward';
   $('detail').append(document.createElement('br'),link)
 }
 if(action?.includes('step=hopper')||current.id==='site'&&i===1){
   const link=el('a',action.includes('step=hopper')?'Open the launch controls →':'Follow the sand after launch →');
   link.href=action.includes('step=hopper')?action:southSite()?'mallon-yard.html?site=south&alignment=south&view=launch&step=hopper&drive=forward':'#dive/hopper';
   $('detail').append(document.createElement('br'),link)
 }
 if(current.id==='straddie'){
   const link=el('a','Open the map in Tunnel Studio →');
   link.href=current.href;
   $('detail').append(document.createElement('br'),link)
 }
 const place=action==='markets'&&activeMarket();
 if(current.id!=='site'&&!['scale','pods','layouts'].includes(action)&&!action?.startsWith('amity-'))visual.append(place?picture(place.photo.slice('images/'.length),place.alt)
                     :picture(image||option.thumb||current.image,option.alt||current.place+' · '+option.label));
 $('tag').textContent=option.tag||((['export-training','sandcourt','digital-manufacturing'].includes(image)||image?.startsWith('island-')||image?.startsWith('brisbane-'))?'AI concept · Hypothetical project':'Concept art');
 if(!action)return;
 try{
   if(['berth','shore','rocks'].includes(action)){
     $('tag').textContent='Field photo · Drag to look around';sphere.hidden=false;
     await showPhoto(action)
   }else if(action.includes('.html?')){
     $('tag').textContent=action.includes('step=hopper')?'Sand return · Simulation':action.includes('view=ride')?'Enclosed pod':action.includes('view=scan')?'360° · Drag to look around':action.includes('room=plan')?'Office plan':action.includes('view=end')?'3D · Tap a pipe':action.startsWith('smbi-services')?'3D · Tap a pipe or drag':'3D concept · Drag to turn';
     frameView(action,signal);
     if(current.id==='site'){
       $('tag').textContent=['Aerial','Launch yard','Proposed station'][i];
       siteChoice(i)
     }
   }else if(action.startsWith('amity-')){
     $('tag').textContent={history:'Real maps, and the same place in 3D',storm:'Storm waves',ebb:'Outgoing tide',yard:'3D yard · Guesswork',terminal:'3D reef terminal · Idea',pumps:'3D sand pump · Idea',shore:'3D shore line · Idea'}[action.slice(6)]+' · Drag or pinch';
     const host=el('div','','coastStop');visual.append(host);
     const {tourCoast,tourYard,tourWorks}=await import('./tour-amity.js');
     if(signal.aborted)return;
     if(action==='amity-yard')await tourYard(host,signal);else if(['amity-history','amity-terminal','amity-pumps','amity-shore'].includes(action))await tourWorks(host,action.slice(6),signal);else tourCoast(host,action.slice(6),signal)
   }else if(['lot','equity','costs','future'].includes(action)){
     $('tag').textContent={lot:'Russell Island',equity:'Land values · AUD',costs:'Bamboo Road',future:'3D · Tap a pipe'}[action];
     const host=el('div');visual.append(host);
     const {renderLand}=await import('./tour-land.js');
     if(!signal.aborted)await renderLand(host,action,signal)
   }else if(['city','pods','layouts','scale'].includes(action)){
     const host=el('div');visual.append(host);
     $('tag').textContent={city:'Brisbane · Concept',pods:'3D · Personal rail pods',layouts:'3D · Pod layouts',scale:'Fleet · Same scale'}[action];
     if(action==='city'){
       const {showNetwork}=await import('./brisbane-network.js');
       if(!signal.aborted)showNetwork(host,signal)
     }else if(action==='pods'||action==='layouts'){
       const [{ridePods}]=await Promise.all([import('./tour-pods.js'),import('./three.min.js')]);
       if(!signal.aborted)ridePods(host,signal,action==='layouts')
     }else{
       const [{showScale}]=await Promise.all([import('./brisbane-scale.js'),import('./three.min.js')]);
       if(!signal.aborted)showScale(host,signal)
     }
   }else if(action==='inspect'){
     $('tag').textContent='3D model · Drag to turn';
     const host=el('div');visual.append(host);
     const [{inspectBorer}]=await Promise.all([import('./tour-inspect.js'),import('./three.min.js')]);
     if(!signal.aborted)await inspectBorer(host,signal)
   }else if(['shafts','network'].includes(action)){
     $('tag').textContent='Station storage · Trial levels';
     const host=el('div');visual.append(host);
     const {showStorage}=await import('./tour-storage.js');
     if(!signal.aborted)await showStorage(host,action,signal)
   }else if(['lines','places','services','passengers','lining','outlets','residue','markets'].includes(action)){
     const host=el('div');visual.append(host);
     if(['lines','places'].includes(action)){
       $('tag').textContent='Proposed lines';
       mapFiles('straddie-start.js','tunnel-plan.js','tunnel-ground.js');
       const [{straddie}]=await Promise.all([import('./tour-straddie.js'),import('./gumpi-geography.js'),import('./three.min.js')]);
       if(!signal.aborted)straddie(host,action,signal)
     }else if(['services','passengers'].includes(action)){
       $('tag').textContent=action==='services'?'Street map':'Proposed subway';
       mapFiles('smbi-roads.json',action==='services'?'smbi-points.json':'coochi-roads.json',
         'smbi-passenger.js','smbi-coverage.js','smbi-network.js','smbi-corridor.js');
       const [{bay}]=await Promise.all([import('./tour-bay.js'),action==='passengers'&&import('./three.min.js')]);
       const map=!signal.aborted&&await bay(host,action,signal);
       if(!map||signal.aborted)return;
       map.scene.classList.add('mapBox');map.svg.parentElement.classList.add('mapStage');
       const tools=sceneTools(map.scene,{canvas:map.svg,about:'Southern Moreton Bay Islands map',changed:()=>tools.key(tools.open?map.rows():[])});
       signal.addEventListener('abort',()=>tools.dispose(),{once:true})
     }else{
       $('tag').textContent=action==='markets'?'Scale model · Proposed use':'Dunwich · Reuse target';
       const {showStory}=await import('./tour-stories.js');
       if(!signal.aborted)showStory(host,action,signal)
     }
   }else{
     $('tag').textContent='Concept animation';
     const [{machine}]=await Promise.all([import('./tour-machine.js'),import('./three.min.js')]);
     if(signal.aborted)return;
     const host=el('div');visual.append(host);
     await machine(host,action,signal)
   }
 }catch{
   if(signal.aborted)return;
   sphere.hidden=true;visual.replaceChildren(picture(current.image,current.place));
   $('tag').textContent='Illustration';$('detail').textContent='This interactive view couldn’t load. Save the stop to explore it later.'
 }
}
function go(){
 if(drawer.open)drawer.close();
 reset();$('share').textContent='Copy link';
 current=stopFor(location.hash);
 const end=/^#(?:(?:5|15|30)\/)?end$/.test(location.hash),home=!end&&!current;
 cover.hidden=!home;story.hidden=!current;finish.hidden=!end;
 $('choose').hidden=home;keepState();
 document.title=(current?current.place+' · ':'')+'Island journey | Sandworm';
 if(home){
   showCover();
   const last=read('recent',{}),s=typeof last.id==='string'&&stopFor(last.id);
   $('resume').hidden=!s;
   if(s){
     $('resume').href='#'+s.id;$('resume').textContent='Continue · '+s.place.split(' · ')[0]+' →'
   }
 }else if(end){
   write('recent',null);
   $('done').textContent='Back on Minjerribah';
   const links=saved.size?stops.filter(s=>saved.has(s.id)):['straddie','bay','products','brisbane','voice'].map(stopFor);
   $('more').replaceChildren(...links.map(s=>listed(s,'#'+s.id,s.title)))
 }else{
   const i=stops.indexOf(current);
   write('recent',{id:current.id});$('count').textContent=(i+1)+' / '+stops.length;
   $('progress').replaceChildren(...stops.map((s,j)=>{
     const a=el('a');a.href='#'+s.id;a.title=s.place;a.setAttribute('aria-label',s.place);
     if(j<i)a.className='past';if(i===j)a.setAttribute('aria-current','step');return a
   }));
   $('where').textContent=current.place;$('title').textContent=current.title;$('line').textContent=current.line;
   $('previous').href=i===0?'#home':'#'+stops[i-1].id;
   const next=stops[i+1];
   $('next').href='#'+(next?.id||'end');
   $('next').textContent=next?'Next · '+(next.id==='bay'?'Bay Islands':next.place.split(' · ')[0])+' →':'Finish the journey →';
   // Keep the selected place when switching between the machine and site.
   let market;
   selectIdea=null;
   if(current.id==='products')selectIdea=ideaPicker(current.views,j=>{
     history.replaceState(null,'','#products/'+current.views[j].key);view(j)
   });
   else $('switches').replaceChildren(...current.views.map((v,j)=>{
     const b=el('button',v.label);b.onclick=()=>{
       market=activeMarket()||market;
       const page=current.id==='site'?siteKey(j,southSite()):v.action==='markets'?market?.id:v.key;
       history.replaceState(null,'','#'+current.id+(page?'/'+page:''));view(j)
     };return b
   }));
   if(current.id==='site')view(location.hash.endsWith('before')?0:location.hash.endsWith('after')?2:1);
   else view(Math.max(0,current.views.findIndex(v=>v.key&&location.hash.endsWith('/'+v.key))))
 }
 if(location.hash)document.querySelector('main section:not([hidden]) [tabindex="-1"]').focus({preventScroll:true});
 window.scrollTo(0,0)
}
window.addEventListener('hashchange',go);
window.addEventListener('keydown',e=>{
 if(!current||drawer.open||e.metaKey||e.ctrlKey||e.altKey||e.target.closest('#stage'))return;
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();$(e.key==='ArrowRight'?'next':'previous').click()}
});
go()
