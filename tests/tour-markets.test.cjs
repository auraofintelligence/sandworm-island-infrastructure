const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {markets,cutScale,showStory}=require('../public/tour-stories.js')
const {stopFor}=require('../public/tour-scenes.js')

test('Four sites compare cut diameter with a 1.75 m adult on the same scale',()=>{
  assert.deepEqual(markets.map(m=>m.cut),[1,1.8,3,4.5])
  for(const m of markets){
    const key=cutScale(m)
    const [,centre,radius]=key.match(/translate\(40 ([\d.]+)\)">\s*<circle r="([\d.]+)"/)
    assert.equal(Number(centre)+Number(radius),76)
    assert.equal(Number(radius)*2,m.cut*16)
    assert.ok(key.includes('translate(94 48)')&&key.includes('1.75 m person'))
    assert.ok(key.includes(m.use)&&key.includes(m.cut.toFixed(1)+' m cut'))
    const bytes=fs.readFileSync(path.join(__dirname,'../public',m.photo))
    const header=bytes.toString('ascii',8,16)
    assert.match(header,/^WEBPVP8[ X]$/)
    const dimensions=header.endsWith('X')?
      [bytes.readUIntLE(24,3)+1,bytes.readUIntLE(27,3)+1]:
      [bytes.readUInt16LE(26),bytes.readUInt16LE(28)]
    assert.deepEqual(dimensions,[1536,1024])
    if(m.id==='doha')assert.match(key,/5 cm taller than the 1.75 m person/)
    assert.equal(stopFor('export/'+m.id).id,'export')
  }
})

test('Changing locations updates the image, area map, link and enlargement together',()=>{
  const elements={},buttons=markets.map(()=>({addEventListener(type,fn){this[type]=fn},setAttribute(){}}))
  const find=name=>elements[name]??=(name==='dialog'?{
    showModal(){this.open=true},close(){this.open=false}
  }:{setAttribute(){}})
  const host={querySelector:find,querySelectorAll:()=>buttons}
  const session=new AbortController()
  const saved={location:global.location,history:global.history}
  global.location={hash:'#export/dubai'}
  global.history={replaceState(_a,_b,url){location.hash=url}}
  try{
    showStory(host,'markets',session.signal)
    assert.equal(find('.market-case b').textContent,'Dubai')
    for(const [i,m] of markets.entries()){
      buttons[i].click()
      assert.equal(location.hash,'#export/'+m.id)
      assert.equal(find('.market-photo img').src,m.photo)
      assert.equal(find('.market-case .market-key').innerHTML,cutScale(m))
      assert.equal(new URL(find('.market-case a').href).searchParams.get('query'),m.area)
      find('.market-photo').onclick()
      assert.equal(find('dialog img').src,m.photo)
      assert.equal(find('dialog .market-key').innerHTML,cutScale(m))
      assert.ok(find('dialog b').textContent.includes(m.place))
      find('dialog button').onclick()
    }
    find('.market-photo').onclick()
    session.abort()
    assert.equal(find('dialog').open,false)
  }finally{
    for(const [key,val] of Object.entries(saved)){
      if(val===undefined)delete global[key]
      else global[key]=val
    }
  }
})
