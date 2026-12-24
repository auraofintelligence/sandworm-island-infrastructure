const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {stops,stopFor}=require('../public/tour-scenes.js')
const {rooms}=require('../public/mallon-office.js')
const {stages}=require('../public/section-path.js')

const file=name=>path.join(__dirname,'../public',name)
const html=name=>fs.readFileSync(file(name),'utf8')
const tour=html('island-tour.html')
const photos={berth:'gumpi-berth-360',shore:'gumpi-foreshore-360',rocks:'gumpi-rocky-foreshore'}
const models=['dive','rise','gravity']

test('Coastal history, shift handover and community hours use their own examples and sources',()=>{
  const erosion=stopFor('products/erosion').views.find(v=>v.key==='erosion')
  assert.equal(erosion.image,'amity-erosion-1986.jpg')
  assert.match(erosion.tag,/Amity Point.*1986/)
  assert.match(erosion.credit,/Redland Libraries/)
  assert.equal(new URL(erosion.licence[1]).hostname,'creativecommons.org')
  assert.match(erosion.link[1],/amity-point-shoreline-erosion/)
  assert.match(stopFor('crew').line,/wash plant.*conveyor.*fitter/)
  for(const id of ['crew','service'])assert.doesNotMatch(JSON.stringify(stopFor(id)),/(wet|damp) joint/i)
  const time=stopFor('voice/time').views.find(v=>v.key==='time')
  assert.equal(time.link[1],'https://auraofintelligence.github.io/C-Hour-introduction/')
  assert.equal(time.example[1],'gumpi-industry.html#time')
})

test('The proposed Dunwich loop connects both ferry terminals with inland parking',()=>{
  const stop=stopFor('pod')
  for(const place of ['Junner Street','One Mile','Mallon Street'])assert.ok(stop.line.includes(place))
  assert.doesNotMatch([stop.title,stop.line,...stop.views.map(v=>v.hint)].join(' '),/wrong jetty|your lift home|return via One Mile|back to your car/i)
  assert.deepEqual(stop.views.map(v=>new URL(v.action,'https://example.org').searchParams.get('site')),['junner','junner','one'])
})

test('One public journey keeps old bookmarks and offers no duration or calculator',()=>{
  assert.equal(new Set(stops.map(s=>s.id)).size,stops.length)
  assert.equal(stops[0].id,'amity')
  assert.equal(stops.at(-1).id,'voice')
  assert.doesNotMatch(tour+html('island-tour.js'),/minutes?|\d+ min\b|<input |choose a tour/i)
  for(const stop of stops){
    assert.equal(stopFor('#'+stop.id),stop)
    for(const n of [5,15,30])assert.equal(stopFor('#'+n+'/'+stop.id),stop)
  }
  assert.equal(stopFor('#30/jetty').id,'pod')
  assert.equal(stopFor('#15/shops').id,'ferry')
  assert.equal(stopFor('#unknown'),undefined)
  for(const id of ['straddie','bay','service','dive','sand','products','crew','brisbane','export','fund'])assert.ok(stopFor(id))
  assert.equal(stopFor('#brisbane/pair').views.find(v=>v.key==='pair').action,'pods')
  assert.equal(stopFor('#brisbane/bags').views.find(v=>v.key==='bags').action,'layouts')
  assert.equal(stopFor('#brisbane').views[0].action,'city')
  assert.equal(stopFor('#brisbane/missing'),undefined)
  assert.ok(stopFor('crew').views.some(v=>v.action?.includes('room=plan')))
})

test('Each stop offers distinct choices, readable hints and a local fallback illustration',()=>{
  const images=new Set(),live=new Set()
  for(const stop of stops){
    assert.match(stop.id,/^[a-z][a-z0-9-]*$/)
    assert.notEqual(stop.id,'end')

    // Amity has four since 24 December 2026, when Luke asked for its old maps in 3D
    // beside the yard, the reef terminal and the pumps.
    assert.ok(stop.views.length>=2&&stop.views.length<=({amity:4,products:11,brisbane:6,export:4}[stop.id]||3),stop.id)
    assert.equal(new Set(stop.views.map(v=>v.label)).size,stop.views.length,stop.id)
    assert.equal(new Set(stop.views.map(v=>v.action||v.image)).size,stop.views.length,stop.id)
    for(const text of [stop.title,stop.line,stop.place])assert.ok(text.trim(),stop.id)
    images.add(stop.image)
    for(const view of stop.views){
      assert.ok(view.label.trim()&&view.hint.trim(),stop.id)
      assert.notEqual(Boolean(view.image),Boolean(view.action),stop.id)
      if(view.image)images.add(view.image)
      else if(!view.action.includes('.html?'))live.add(view.action)
    }
  }
  assert.deepEqual(live,new Set(['amity-history','amity-storm','amity-ebb','amity-yard','amity-terminal','amity-pumps','amity-shore','berth',...models,'shafts','network','lines','places','services','passengers','lot','equity','costs','future','inspect','lining','outlets','residue','markets','city','pods','layouts','scale']))
  for(const [action,image] of Object.entries(photos)){
    assert.ok(tour.includes('value="'+action+'"'))
    assert.ok(html('gumpi-360.js').includes(image+'.webp'))
    images.add(image)
  }
  for(const image of images){
    if(image==='rail-inspection.svg'||image.endsWith('.jpg')){
      const asset=fs.readFileSync(file('images/'+image))
      if(image.endsWith('.svg'))assert.match(asset.toString(),/^<svg [^>]+>/)
      else assert.equal(asset.readUInt16BE(0),0xffd8)
      continue
    }
    assert.match(image,/^[a-z0-9-]+$/)
    const data=fs.readFileSync(file('images/'+image+'.webp'))
    assert.equal(data.toString('ascii',0,4),'RIFF',image)
    assert.equal(data.toString('ascii',8,12),'WEBP',image)
    assert.equal(data.readUInt32LE(4)+8,data.length,image)
  }
})

test('Saved stories and embedded views resolve to the requested local pages, sections and cameras',()=>{
  const base='https://sandworm.test/'
  for(const stop of stops){
    const frames=stop.views.map(v=>v.action).filter(a=>a?.includes('.html?'))
    for(const href of [stop.href,...frames]){
      const url=new URL(href,base),params=url.searchParams,view=params.get('view')
      assert.equal(url.origin,new URL(base).origin,href)
      assert.match(url.pathname,/^\/[a-z0-9-]+\.html$/)
      const page=html(url.pathname)
      if(url.hash)assert.ok(page.includes('id="'+url.hash.slice(1)+'"'),href)
      if(frames.includes(href)){
        assert.ok(page.includes('tour-frame.js'),href)
        assert.ok(view&&!url.hash,href)
      }
      if(url.pathname==='/gumpi-stations.html'){
        assert.ok(page.includes('data-site="'+params.get('site')+'"'),href)
        assert.ok(['cam','jump'].some(k=>page.includes('data-'+k+'="'+view+'"')),href)
      }
      if(url.pathname==='/mallon-yard.html'){
        if(view==='loading'){
          assert.ok(page.includes('id="loadPlayer"'))
          assert.ok([null,'entry','trolley'].includes(params.get('step')),href)
        }else assert.ok(page.includes('data-view="'+view+'"'),href)
        if(params.has('room')){
          assert.equal(view,'office')
          assert.ok(Object.hasOwn(rooms,params.get('room')),href)
        }
      }
      if(params.has('stage'))assert.ok(stages.some(s=>s.key===params.get('stage')),href)
      if(params.has('layout'))assert.ok(page.includes('data-layout="'+params.get('layout')+'"'),href)
    }
  }
})
