// Names, key, full screen and the phone layout for every 3D scene. Both viewers,
// scene-player.js and amity-yard-view.js, hand their box to sceneTools().
//   On a phone the buttons sit under the picture, so nothing covers the map.
//   Full screen leaves the picture and one slim bar. A tap hides the bar as well.
//   Names and the key stay on or off, whichever the visitor chose, in every scene.
// The styles are in amity-yard-3d.css.
const {max,hypot,ceil}=Math
export const phoneWidth=620
const lowest=400,store='sandworm-scene'
const read=()=>{try{return JSON.parse(localStorage.getItem(store))||{}}catch{return {}}}
const want={names:true,key:true,...read()}
const remember=()=>{try{localStorage.setItem(store,JSON.stringify(want))}catch{}}
const grow='<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'

// One row of the key. `kind` is line, dash, area, lots or dot. A row of years is
// {years:[[colour,text],...]}, so six shorelines still fit on a phone.
export const keyRow=r=>r.years?'<li class="y3Years">'+r.years.map(([c,t])=>'<span><i class="line" style="--c:'+c+'"></i>'+t+'</span>').join('')+'</li>'
 :'<li><i class="'+(r.kind||'line')+'" style="--c:'+r.colour+'"></i>'+r.text+'</li>'

// `toggles` are extra switches: {key,text,on(),set(on)}. `lines` lists every caption
// the scene can show, so the picture under a phone's caption never changes size.
// `changed` runs when the free part of the picture may have moved.
export function sceneTools(host,{canvas,about='3D scene',toggles=[],lines=[],changed=()=>{}}){
 const q=s=>host.querySelector(s),views=q('.y3Views'),bar=q('.y3Bar'),caption=q('.y3Step'),stop=new AbortController()
 const add=(tag,name,html='')=>{const e=document.createElement(tag);e.className=name;e.innerHTML=html;host.append(e);return e}
 const pick=add('label','y3Pick','<select aria-label="Choose a 3D view">'+[...views.children].map(b=>'<option value="'+b.dataset.y3+'">'+b.textContent+'</option>').join('')+'</select>').firstChild
 const button=(key,text,more='')=>'<button type="button" data-tool="'+key+'"'+more+'>'+text+'</button>'
 const tools=add('div','y3Tools',button('names','Names',' title="Show or hide the names"')+button('key','Key',' title="Show or hide what the colours mean" hidden')+toggles.map(t=>button(t.key,t.text)).join('')+button('full',grow+'<span>Full screen</span>',' title="Full screen"'))
 tools.setAttribute('role','group');tools.setAttribute('aria-label','Show, hide or fill the screen')
 const key=add('div','y3Key'),year=add('p','y3Year'),tip=add('p','y3Tip','Tap the picture to hide the buttons')
 key.setAttribute('role','note');key.setAttribute('aria-label','What the colours mean');key.hidden=year.hidden=tip.hidden=true
 const tool=name=>tools.querySelector('[data-tool='+name+']')
 let box=null,mark=null,rows='',asked=false,saysAt=0
 const phone=()=>host.classList.contains('y3Phone'),slim=()=>host.classList.contains('y3Slim')
 function press(){
  tool('names').setAttribute('aria-pressed',want.names);tool('key').setAttribute('aria-pressed',want.key);tool('key').hidden=!rows;key.hidden=!rows||!want.key
  for(const t of toggles)tool(t.key).setAttribute('aria-pressed',!!t.on())
 }
 // --- Which layout fits ---------------------------------------------------------------
 function layout(){
  const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return
  // A low box, like a phone on its side, gets the slim bar whatever its width.
  const low=h<lowest,sheet=!box&&!low&&w<=phoneWidth
  host.classList.toggle('y3Phone',sheet);host.classList.toggle('y3Slim',!!box||low)
  host.style.setProperty('--tools',tools.offsetWidth+'px')
  if(!sheet||saysAt===w)return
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
  const top=open?0:max(0,r(views).bottom-b.top),low=open?0:max(0,b.bottom-r(bar).top)
  // The key sits just above whatever is at the bottom of the picture.
  const under=slim()&&bar.offsetHeight?b.bottom-r(bar).top:low,gap=Math.round(r(host).bottom-b.bottom+under)+'px'
  if(host.style.getPropertyValue('--low')!==gap)host.style.setProperty('--low',gap)
  return {top,low,room:max(.4,(h-top-low)/h)}
 }
 // Boxes that no label may cover.
 function blocked(){
  const a=canvas.getBoundingClientRect(),out=[]
  for(const s of ['.sceneZoom','.y3Credit','.y3Key','.y3Tools','.y3Year',slim()?'.y3Bar':'.none',slim()?'.y3Pick':'.none']){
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
  if(on){
   mark=document.createComment('3D scene');host.before(mark);box=document.createElement('dialog');box.className='y3Screen';box.setAttribute('aria-label',about+', full screen')
   document.body.append(box);box.append(host);box.addEventListener('cancel',e=>{e.preventDefault();full(false)});box.showModal();host.classList.add('y3Full')
   asked=false;document.documentElement.requestFullscreen?.({navigationUI:'hide'})?.then(()=>{asked=true},()=>{})
   tip.hidden=false;setTimeout(()=>{tip.hidden=true},3200)
  }else{
   mark.replaceWith(host);box.close();box.remove();box=null;host.classList.remove('y3Full','y3Bare');tip.hidden=true
   if(document.fullscreenElement)document.exitFullscreen?.().catch(()=>{})
  }
  const b=tool('full'),text=on?'Exit':'Full screen';b.innerHTML=(on?'<b aria-hidden="true">✕</b>':grow)+'<span>'+text+'</span>';b.title=on?'Leave full screen':text
  layout();changed();b.focus({preventScroll:true})
 }
 document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&asked&&box)full(false)},{signal:stop.signal})
 // One tap on the picture hides or shows the buttons. A drag or a double tap does not.
 let down=null,tap=0
 canvas.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY,performance.now()]},{signal:stop.signal})
 canvas.addEventListener('click',e=>{
  if(!box||!down||hypot(e.clientX-down[0],e.clientY-down[1])>9||performance.now()-down[2]>500)return
  if(tap){clearTimeout(tap);tap=0;return}
  tap=setTimeout(()=>{tap=0;if(!box)return;host.classList.toggle('y3Bare');tip.hidden=true;changed()},320)
 },{signal:stop.signal})
 // --- Buttons --------------------------------------------------------------------------------
 pick.onchange=()=>[...views.children].find(b=>b.dataset.y3===pick.value)?.click()
 tools.onclick=e=>{
  const name=e.target.closest('[data-tool]')?.dataset.tool;if(!name)return
  if(name==='full'){full();return}
  const extra=toggles.find(t=>t.key===name);if(extra)extra.set(!extra.on());else{want[name]=!want[name];remember()}
  press();changed()
 }
 press();layout()
 return {free,blocked,full,press,layout,
  get names(){return want.names},get phone(){return phone()},get open(){return !!box},
  view(name){pick.value=name},
  // The key can change with the scene. An empty list hides its button too.
  key(list=[]){const next=list.map(keyRow).join('');if(next!==rows){rows=next;key.innerHTML='<ul>'+rows+'</ul>';press()}},
  year(text){if(year.textContent!==text){year.textContent=text;year.hidden=!text}},
  dispose(){full(false);stop.abort();watch.disconnect();clearTimeout(tap)}}
}
