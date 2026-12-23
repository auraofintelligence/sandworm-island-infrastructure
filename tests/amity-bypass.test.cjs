const test=require('node:test')
const assert=require('node:assert/strict')
const {attachBypass,tweedPumped}=require('../public/amity-bypass.js')

const {annotations}=require('../public/amity-coast.js')

function harness(){
 const calls=[]
 const node=()=>({
  setAttribute(k,v){this[k]=v},
  toggleAttribute(k,on){this[k]=on}
 })
 const fields={'.acWaves':node(),'.acFlowKey':node(),'.acDrift':node(),input:{...node(),valueAsNumber:0},'.acSum b':node(),'.acSum strong':node()}
 const root={
  set innerHTML(html){
   this.html=html
   this.buttons=Array.from(html.matchAll(/data-drift="(\w+)"/g),m=>({...node(),dataset:{drift:m[1]}}))
   this.swell=Array.from(html.matchAll(/data-swell="(\w+)"/g),m=>({...node(),dataset:{swell:m[1]}}))
   this.sections=Array.from(html.matchAll(/data-study="(\w+)"/g),m=>({dataset:{study:m[1]}}))
   this.bars=Array.from(html.matchAll(/height:([\d.]+)%/g),m=>({...node(),height:Number(m[1])}))
  },
  querySelector:key=>fields[key],
  querySelectorAll(key){return key==='[data-swell]'?this.swell:key==='[data-drift]'?this.buttons:key==='[data-study]'?this.sections:this.bars}
 }
 attachBypass(root,key=>calls.push(key))
 return {root,calls,story:fields['.acDrift'],slider:fields.input}
}

test('Only choosing a drift mode changes the coastal map',()=>{
 const {root,calls,story}=harness()
 const pressed=()=>root.buttons.filter(b=>b['aria-pressed']==='true').map(b=>b.dataset.drift)
 assert.deepEqual(calls,[])
 assert.deepEqual(pressed(),['drift'])
 for(const [i,key] of ['drift','ebb','flood','storm'].entries()){
  root.buttons[i].onclick()
  assert.deepEqual(pressed(),[key])
  assert.match(story.innerHTML,[/Flinders Beach/,/outgoing tide/,/incoming tide/,/north-east/][i])
  assert.match(story.innerHTML,/redland\.qld\.gov\.au.*#page=/)
 }
 assert.deepEqual(calls,['drift','ebb','flood','storm'])
})

test('The sandbar stops return from pump reports to the relevant coastal evidence',()=>{
 const {root,calls,story}=harness()
 for(const [key,words] of [['tweed',null],['jumpinpin',/inlet separates/],['amity',/pale sandbars/]]){
  root.buttons.find(b=>b.dataset.drift===key).onclick()
  if(!words)continue
  assert.match(story.innerHTML,words)
  assert.deepEqual(root.sections.filter(s=>!s.hidden).map(s=>s.dataset.study),['coast','local'])
 }
 assert.deepEqual(calls,['tweed','jumpinpin','amity'])
})

test('Pump views keep operating reports separate from the Amity proposal',()=>{
 const {root,calls}=harness()
 const visible=()=>root.sections.filter(s=>!s.hidden).map(s=>s.dataset.study)
 assert.deepEqual(visible(),['coast','local'])
 root.buttons.find(b=>b.dataset.drift==='tweed').onclick()
 assert.deepEqual(visible(),['tweed'])
 root.buttons.find(b=>b.dataset.drift==='spit').onclick()
 assert.deepEqual(visible(),['spit','local'])
 assert.deepEqual(calls,['tweed','spit'])
})

test('Tweed monthly bars cover only Table 4 and keep dredging and The Spit separate',()=>{
 const {root,calls,slider}=harness()
 assert.equal(tweedPumped.length,12)
 assert.equal(tweedPumped.reduce((a,b)=>a+b,0),409635)
 assert.equal(root.bars.length,12)
 assert.match(root.html,/409,635 m³.*Snapper Rocks East.*0 m³.*Kirra.*259,527 m³/)
 assert.match(root.html,/about 500,000 m³ a year/)
 assert.match(root.html,/5,000 m³.*three sections of the campground/)
 assert.match(root.html,/12.5–20 pumping hours/)
 assert.match(root.html,/counting it twice/)
 assert.match(slider['aria-valuetext'],/May 2023, 35,478 m³/)
 for(const [i,month] of [[7,'Dec 2023, 14,328 m³'],[10,'Mar 2024, 49,535 m³'],[11,'Apr 2024, 42,896 m³']]){
  slider.valueAsNumber=i
  slider.oninput()
  assert.equal(slider['aria-valuetext'],month)
  assert.deepEqual(root.bars.filter(b=>b['data-current']),[root.bars[i]])
  assert.equal(root.bars[i].height,100*tweedPumped[i]/49535)
 }
 assert.deepEqual(calls,[])
})

function arrows(mode){
 const paths=[]
 annotations(mode,(coords,kind)=>paths.push({coords,kind}),()=>{})
 return paths
}
test('Amity and Jumpinpin reverse along the same registered channel for both tides',()=>{
 for(const [mode,outgoing,incoming,axis] of [['amity','ebb','flood',1],['jumpinpin','jumpEbb','jumpFlood',0]]){
  const channel=key=>arrows(key).filter(a=>a.kind==='tide').map(a=>a.coords)
  const [out]=channel(outgoing),[back]=channel(incoming)
  assert.ok(out.length>=3)
  assert.deepEqual(out,[...back].reverse())
  assert.ok(out.at(-1)[axis]>out[0][axis])
  const [a,b]=channel(mode)
  assert.deepEqual([...a].reverse().concat(b.slice(1)),out)
 }
})

test('Tide controls stay at Jumpinpin until the visitor chooses a different place',()=>{
 const {root,calls,story}=harness()
 const use=key=>root.buttons.find(b=>b.dataset.drift===key).onclick()
 for(const k of ['jumpinpin','ebb','flood']){
  use(k)
  assert.match(story.innerHTML,/Jumpinpin/)
  assert.equal(root.querySelector('.acWaves').hidden,true)
 }
 for(const k of ['amity','flood','ebb']){
  use(k)
  assert.match(story.innerHTML,/Rainbow Channel/)
 }
 assert.deepEqual(calls,['jumpinpin','jumpEbb','jumpFlood','amity','flood','ebb'])
})

test('Regional comparison shows both directions and reverses only the exposed reaches',()=>{
 const {root,calls,story}=harness()
 const north=arrows('north').filter(p=>!p.kind)
 const south=arrows('south').filter(p=>p.kind==='south')
 assert.ok(south.length>=3)
 assert.ok(north.length>south.length)
 for(const s of south){
  const end=s.coords.at(-1)
  assert.ok(s.coords[0][1]>end[1])
  assert.ok(north.some(p=>p.coords[0][0]===end[0]&&p.coords[0][1]===end[1]))
 }
 assert.deepEqual(arrows('drift').filter(p=>p.kind==='opposite').map(p=>p.coords),south.map(p=>p.coords))
 for(const [key,words] of [['north',/south-east/],['south',/north-east/],['drift',/Flinders Beach/]]){
  root.swell.find(b=>b.dataset.swell===key).onclick()
  assert.match(story.innerHTML,words)
  assert.deepEqual(root.swell.filter(b=>b['aria-pressed']==='true').map(b=>b.dataset.swell),[key])
 }
 assert.deepEqual(calls,['north','south','drift'])
})
