const {test}=require('node:test')
const assert=require('node:assert/strict')
const T=require('../public/three.min.js')
const {bay,bayData}=require('../public/tour-bay.js')
const {initial,model,roadIndex,islands}=require('../public/smbi-passenger.js')
const roads=require('../public/smbi-roads.json')
const coochi=require('../public/coochi-roads.json')
const all=[...roads,...coochi]

test('Household examples use mapped streets on the four SMBI islands',()=>{
  const {items,lines}=bayData(roads,'services')
  assert.deepEqual(lines,[])
  assert.deepEqual(new Set(items.map(i=>i.name)),new Set(islands.slice(0,4)))
  for(const item of items){
    const [x,y]=item.anchor
    const street=roads.filter(([name,place])=>name===item.topic&&place===item.name+' Island')
    const lon=153.235+x*.00012,lat=-27.505-y*.00012
    assert.ok(street.some(([,,,paths])=>paths.flat().some(([a,b])=>
      Math.abs(lon-a)<1e-8&&Math.abs(lat-b)<1e-8)),item.topic)
    assert.ok(item.focus.startsWith('M')&&item.roads.length>item.focus.length)
    assert.ok(item.copy.endsWith('?'))
  }
  assert.throws(()=>bayData([],'services'),/Missing street/)
})

test('The subway view keeps both transfers, all stops and the island geography of the passenger model',()=>{
  const index=roadIndex(all),network=model(T,initial(index),index)
  const {items,lines}=bayData(all,'passengers',T)
  assert.deepEqual(new Set(items.map(i=>i.name)),new Set(islands))
  const fallback=bayData(all,'passengers')
  assert.equal(lines.length,network.active.length)
  for(const line of lines){
    const {id,stops,d}=line
    assert.deepEqual(stops,fallback.lines.find(l=>l.id===id).stops)
    assert.equal(d.endsWith('Z'),id==='main')
    assert.equal(d.split('L').length,network[id].route.path.length)
    assert.equal(stops.length,network[id].points.length)
    for(const [i,[x,y]] of stops.entries()){
      const p=network[id].points[i]
      assert.ok(Math.abs(153.235+x*.00012-p.lon)<1e-8)
      assert.ok(Math.abs(-27.505-y*.00012-p.lat)<1e-8)
    }
  }
  const route=id=>lines.find(l=>l.id===id).stops
  assert.deepEqual(route('russell')[0],route('main')[0])
  assert.deepEqual(route('spur')[0],route('main')[2])
  const pin=name=>items.find(i=>i.name===name).anchor
  assert.deepEqual(pin('Coochiemudlo'),route('spur').at(-1))
  assert.ok(pin('Macleay')[0]<pin('Lamb')[0])
  assert.ok(pin('Karragarra')[1]<pin('Russell')[1])
  assert.ok(pin('Coochiemudlo')[1]<pin('Macleay')[1])
})

test('Island controls stay distinct on a small screen and release their observer on exit',async t=>{
  let resize,disconnected
  const size={width:295,height:173}
  class Element extends EventTarget {
    children=[]; style={}; classList={toggle(){}}
    get clientWidth(){return size.width}
    get clientHeight(){return size.height}
    get offsetWidth(){return this.textContent.length*8+19}
    get offsetHeight(){return 32}
    setAttribute(key,value){this[key]=value}
    append(child){this.children.push(child)}
    focus(){this.focused=true}
    remove(){this.removed=true}
  }
  const mock={
    document:{createElement:()=>new Element(),createElementNS:()=>new Element()},
    window:{THREE:T},
    fetch:async url=>({ok:true,json:()=>({'smbi-roads.json':roads,'coochi-roads.json':coochi})[url]}),
    ResizeObserver:class{
      constructor(cb){resize=cb}
      observe(){disconnected=false}
      disconnect(){disconnected=true}
    }
  }
  for(const key of Object.keys(mock)){
    const was=global[key]
    t.after(()=>{if(was===undefined)delete global[key];else global[key]=was})
    global[key]=mock[key]
  }
  for(const mode of ['passengers','services']){
    const host=new Element(),controller=new AbortController()
    await bay(host,mode,controller.signal)
    const [scene]=host.children,[frame,notes]=scene.children
    const buttons=frame.children.filter(n=>n.className==='bay-choice')
    assert.equal(buttons.length,mode==='services'?4:5)
    for(const b of buttons){
      b.dispatchEvent(new Event('click'))
      assert.equal(buttons.filter(n=>n['aria-pressed']==='true').length,1)
      assert.equal(b['aria-pressed'],'true')
      assert.ok(notes.children[0].textContent.startsWith(b.textContent))
      assert.ok(notes.children[1].textContent)
    }
    buttons.at(-1).dispatchEvent(Object.assign(new Event('keydown'),{key:'ArrowDown'}))
    assert.equal(buttons[0].focused,true)
    assert.equal(buttons[0]['aria-pressed'],'true')
    for(const [width,height] of [[295,173],[365,248],[795,190],[940,530]]){
      Object.assign(size,{width,height});resize()
      const labels=buttons.map(b=>({x:parseFloat(b.style.left),y:parseFloat(b.style.top),w:b.offsetWidth,h:b.offsetHeight}))
      for(const [i,a] of labels.entries()){
        assert.ok(a.x>=a.w/2&&a.x+a.w/2<=width)
        assert.ok(a.y-a.h/2>=45||a.x-a.w/2>200)
        assert.ok(a.y+a.h/2<=height-18)
        for(const b of labels.slice(i+1)){
          assert.ok(Math.abs(a.x-b.x)>=(a.w+b.w)/2||Math.abs(a.y-b.y)>=(a.h+b.h)/2)
        }
      }
    }
    controller.abort()
    assert.ok(disconnected&&scene.removed)
  }
})
