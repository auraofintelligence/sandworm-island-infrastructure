// Names, key, full screen and the phone layout for every map and 3D scene. Both
// viewers, scene-player.js and amity-yard-view.js, hand their box to sceneTools().
//   On a phone the buttons sit under the picture, so nothing covers the map.
//   Full screen leaves the picture and one slim bar. A tap hides the bar as well.
//   Names and the key stay on or off, whichever the visitor chose, in every scene.
// Any other map or scene gives its box the class `mapBox`, with the canvas straight
// inside it and its own buttons, if it has any, in a `.mapTools` group. Names made of
// page elements only need the class `y3Name`. A picture with parts drawn over it goes in
// a `.mapStage`, and its play bar, just after that, is a `.mapBar`. A map that fills the whole page passes
// `menus`, a list of the parts that full screen puts away, and stays where it is.
// The styles are in scene-tools.css. Every page with a map links it.
const {max,hypot,ceil}=Math
export const phoneWidth=620
const lowest=400,store='sandworm-scene'
const read=()=>{try{return JSON.parse(localStorage.getItem(store))||{}}catch{return {}}}
const want={names:true,key:true,...read()},live=new Set()
const remember=()=>{try{localStorage.setItem(store,JSON.stringify(want))}catch{}}
export const grow='<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'

// One row of the key. `kind` is line, dash, area, lots or dot, and `also` adds a second
// dot. A place marked with a number is {n,text}. A row of years is
// {years:[[colour,text],...]}, so six shorelines still fit. A colour scale is
// {ramp:'colour 0%,colour 50%,...',marks:['Sea','200 m']}.
// Words are plain text. Someone's own line name can end up here, so it is escaped.
const safe=t=>String(t??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
export const keyRow=r=>r.years?'<li class="y3Years">'+r.years.map(([c,t])=>'<span><i class="line" style="--c:'+safe(c)+'"></i>'+safe(t)+'</span>').join('')+'</li>'
 :r.ramp?'<li class="y3Ramp"><i style="background:linear-gradient(90deg,'+safe(r.ramp)+')"></i>'+r.marks.map(m=>'<span>'+safe(m)+'</span>').join('')+'</li>'
 :r.n?'<li><b class="y3Num">'+safe(r.n)+'</b>'+safe(r.text)+'</li>':'<li><i class="'+(r.kind||'line')+'" style="--c:'+safe(r.colour)+'"></i>'+(r.also?'<i class="dot" style="--c:'+safe(r.also)+'"></i>':'')+safe(r.text)+'</li>'

// `toggles` are extra switches: {key,text,on(),set(on)}. `lines` lists every caption
// the scene can show, so the picture under a phone's caption never changes size.
// `changed` runs when the free part of the picture may have moved. `into` puts the
// switches in a toolbar the page already has. `taps: false` leaves a tap to the map.
// `from` is a group of view buttons elsewhere on the page. Full screen lists them too,
// after `none`, the name for nothing picked. `wear` is a class the full screen box needs.
export function sceneTools(host,{canvas,about='3D scene',toggles=[],lines=[],menus='',into=host,from=null,none='',wear='',taps=true,changed=()=>{}}){
 const q=s=>host.querySelector(s),views=q('.y3Views'),bar=q('.y3Bar,.mapBar'),caption=q('.y3Step'),stop=new AbortController()
 const add=(tag,name,html='',to=host)=>{const e=document.createElement(tag);e.className=name;e.innerHTML=html;to.append(e);return e}
 const pick=(views||from)&&add('label','y3Pick','<select aria-label="Choose a view">'+[...views?.children??[]].map(b=>'<option value="'+b.dataset.y3+'">'+b.textContent+'</option>').join('')+'</select>').firstChild
 const chosen=b=>['aria-pressed','aria-current','aria-selected'].some(a=>b.hasAttribute(a)&&b.getAttribute(a)!=='false')
 const choices=()=>[...from.querySelectorAll('button')].filter(b=>!b.hidden&&!b.disabled)
 function list(){
  if(!from)return
  const all=choices(),now=all.findIndex(chosen)
  pick.replaceChildren(...none?[new Option(none,-1)]:[],...all.map((b,i)=>new Option(b.textContent.trim().replace(/\s+/g,' '),i)));pick.value=now<0&&!none?0:now
 }
 const button=(key,text,more='')=>'<button type="button" data-tool="'+key+'"'+more+'>'+text+'</button>'
 const tools=add('div','y3Tools',button('names','Names',' title="Show or hide the names"')+button('key','Key',' title="Show or hide what the colours mean" hidden')+toggles.map(t=>button(t.key,t.text)).join('')+button('full',grow+'<span>Full screen</span>',' title="Full screen"'),into)
 tools.setAttribute('role','group');tools.setAttribute('aria-label','Show, hide or fill the screen')
 const key=add('div','y3Key'),year=add('p','y3Year'),tip=add('p','y3Tip','Tap the picture to hide the buttons')
 key.setAttribute('role','note');key.setAttribute('aria-label','What the colours mean');key.hidden=year.hidden=tip.hidden=true
 const tool=name=>tools.querySelector('[data-tool='+name+']')
 const small=host.classList.contains('mapBox')
 let box=null,mark=null,rows='',asked=false,saysAt=0,named=true,away=[]
 const phone=()=>host.classList.contains('y3Phone'),slim=()=>host.classList.contains('y3Slim')
 function press(){
  tool('names').hidden=!named;tool('names').setAttribute('aria-pressed',want.names);tool('key').setAttribute('aria-pressed',want.key);tool('key').hidden=!rows;key.hidden=!rows||!want.key
  for(const t of toggles)tool(t.key).setAttribute('aria-pressed',!!t.on())
  host.classList.toggle('y3NoNames',!want.names)
 }
 // --- Which layout fits ---------------------------------------------------------------
 function layout(){
  const w=host.clientWidth,h=host.clientHeight;if(menus||!w||!h)return
  // A low box, like a phone on its side, gets the slim bar whatever its width. A small
  // map in a page keeps its buttons underneath unless it is wide as well.
  const low=h<lowest&&(!small||w>phoneWidth),sheet=!box&&!low&&w<=phoneWidth
  host.classList.toggle('y3Phone',sheet);host.classList.toggle('y3Slim',!!box||low)
  host.style.setProperty('--tools',tools.offsetWidth+'px')
  free();if(!sheet||saysAt===w||!caption)return
  // Hold room for the longest caption, or the picture would jump at every step.
  saysAt=w;const trial=caption.cloneNode();trial.removeAttribute('aria-live');trial.style.cssText='position:absolute;visibility:hidden;height:auto;width:'+(w-24)+'px;padding:0';host.append(trial)
  let most=18;for(const line of lines){trial.textContent=line;most=max(most,trial.offsetHeight)}
  trial.remove();host.style.setProperty('--says',ceil(most)+'px')
 }
 const watch=new ResizeObserver(layout);watch.observe(host)
 // The part of the picture that the buttons and the play bar leave free. On a phone
 // and in full screen that is all of it.
 function free(){
  const b=canvas.getBoundingClientRect(),h=b.height||1,open=phone()||slim(),r=e=>e.getBoundingClientRect()
  const top=open||!views?0:max(0,r(views).bottom-b.top),low=open||!bar?0:max(0,b.bottom-r(bar).top)
  // The key sits just above whatever is at the bottom of the picture.
  const under=slim()&&bar?.offsetHeight?b.bottom-r(bar).top:low,gap=Math.round(r(host).bottom-b.bottom+under)+'px'
  if(host.style.getPropertyValue('--low')!==gap)host.style.setProperty('--low',gap)
  return {top,low,room:max(.4,(h-top-low)/h)}
 }
 // Boxes that no label may cover.
 function blocked(){
  const a=canvas.getBoundingClientRect(),out=[]
  for(const s of ['.sceneZoom','.y3Credit','.mapTools','.y3Key','.y3Tools','.y3Year',slim()&&bar?'.y3Bar,.mapBar':'.none',slim()?'.y3Pick':'.none']){
   const r=q(s)?.getBoundingClientRect();if(r&&r.width&&r.top<a.bottom&&r.bottom>a.top)out.push([r.left-a.left,r.top-a.top,r.right-a.left,r.bottom-a.top])
  }
  return out
 }
 // --- Full screen ------------------------------------------------------------------------
 // The scene moves into a dialog of its own, which sits above everything else on the
 // page. The browser is asked to hide its bars too. An iPhone says no to that, and the
 // dialog still fills all the room there is.
 function full(on=!box){
  if(on===!!box)return
  if(menus){
   box=on?document.body:null;host.classList.toggle('y3Full',on);if(!on)host.classList.remove('y3Bare')
   away.forEach(e=>e.classList.remove('y3Away'));away=on?[...document.querySelectorAll(menus)]:[];away.forEach(e=>e.classList.add('y3Away'))
  }else if(on){
   mark=document.createComment('3D scene');host.before(mark);box=document.createElement('dialog');box.className='y3Screen'+(wear?' '+wear:'');box.setAttribute('aria-label',about+', full screen')
   document.body.append(box);box.append(host);box.addEventListener('cancel',e=>{e.preventDefault();full(false)});box.showModal();host.classList.add('y3Full')
  }else{mark.replaceWith(host);box.close();box.remove();box=null;host.classList.remove('y3Full','y3Bare')}
  tip.hidden=!on||!taps;list()
  if(on){asked=false;document.documentElement.requestFullscreen?.({navigationUI:'hide'})?.then(()=>{asked=true},()=>{});setTimeout(()=>{tip.hidden=true},3200)}
  else if(document.fullscreenElement)document.exitFullscreen?.().catch(()=>{})
  const b=tool('full'),text=on?'Exit':'Full screen';b.innerHTML=(on?'<b aria-hidden="true">✕</b>':grow)+'<span>'+text+'</span>';b.title=on?'Leave full screen':text
  layout();changed();b.focus({preventScroll:true})
 }
 document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&asked&&box)full(false)},{signal:stop.signal})
 // One tap on the picture hides or shows the buttons. A drag or a double tap does not.
 let down=null,tap=0
 canvas.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY,performance.now()]},{signal:stop.signal})
 canvas.addEventListener('click',e=>{
  if(!taps||!box||!down||hypot(e.clientX-down[0],e.clientY-down[1])>9||performance.now()-down[2]>500)return
  if(tap){clearTimeout(tap);tap=0;return}
  tap=setTimeout(()=>{tap=0;if(!box)return;host.classList.toggle('y3Bare');tip.hidden=true;changed()},320)
 },{signal:stop.signal})
 // --- Buttons --------------------------------------------------------------------------------
 if(pick)pick.onchange=()=>{if(from){(choices()[pick.value]??choices().find(chosen))?.click();list()}else[...views.children].find(b=>b.dataset.y3===pick.value)?.click()}
 tools.onclick=e=>{
  const name=e.target.closest('[data-tool]')?.dataset.tool;if(!name)return
  if(name==='full'){full();return}
  const extra=toggles.find(t=>t.key===name)
  if(extra){extra.set(!extra.on());press();changed();return}
  // Names and the key follow the visitor to every map on the page.
  want[name]=!want[name];remember();for(const f of live)f()
 }
 if(menus)document.addEventListener('keydown',e=>{if(e.key==='Escape'&&box&&!document.querySelector('dialog[open]')){e.preventDefault();full(false)}},{signal:stop.signal})
 const again=()=>{press();changed()};live.add(again)
 press();layout()
 return {free,blocked,full,press,layout,
  get names(){return want.names},get keyed(){return want.key&&!!rows},get phone(){return phone()},get open(){return !!box},
  // The part of a flat map to fit a plan into, in pixels: below switches that sit on the
  // picture, and on a narrow map above the key.
  get room(){
   const a=canvas.getBoundingClientRect(),k=key.getBoundingClientRect(),t=tools.getBoundingClientRect()
   const top=t.width&&t.top<a.bottom?max(0,t.bottom-a.top):0,low=key.hidden||!k.width||a.width>phoneWidth&&k.width<a.width*.45?a.height:max(a.height*.5,k.top-a.top)
   return {top,low}
  },
  view(name){if(pick)pick.value=name},
  // A map with no names of its own hides that switch.
  naming(on){named=on;press()},
  // The key can change with the scene. An empty list hides its button too.
  key(list=[]){const next=list.map(keyRow).join('');if(next!==rows){rows=next;key.innerHTML='<ul>'+rows+'</ul>';key.classList.toggle('y3Many',list.length>9);press()}},
  year(text){if(year.textContent!==text){year.textContent=text;year.hidden=!text}},
  dispose(){full(false);live.delete(again);stop.abort();watch.disconnect();clearTimeout(tap)}}
}
