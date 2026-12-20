const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const root = path.resolve(__dirname,'../public')
const read = file => fs.readFileSync(path.join(root,file),'utf8')
const pages = fs.readdirSync(root).filter(file=>file.endsWith('.html'))

test('Articles stay visible and optional details never contain another disclosure',()=>{
  assert.doesNotMatch(read('site.js'), /createElement\(['"]details['"]\)|<details\b/i)
  for(const file of pages){
    let depth=0
    for(const tag of read(file).match(/<\/?details\b[^>]*>/gi)||[]){
      depth += tag.startsWith('</') ? -1 : 1
      assert.ok(depth===0 || depth===1, file+' '+tag)
    }
    assert.equal(depth,0,file)
  }
})

test('Each illustration has one subject across the two 16-sprite sheets',()=>{
  const sprites = pages.flatMap(file=>Array.from(read(file).matchAll(/class="isle (craft )?i(\d+)"/g),
    ([,craft,slot])=>[file,craft?'workshop':'projects',Number(slot)]))
  assert.equal(sprites.length,32)
  for (const [sheet,name] of [['workshop','design-workshop'],['projects','island-projects']]){
    const expected=Array.from({length:16},(_,n)=>n)
    assert.deepEqual(sprites.filter(([,pack])=>pack===sheet).map(([, ,n])=>n).sort((a,b)=>a-b),expected)
    assert.ok(read('site.css').includes('images/'+name+'.webp'))
    assert.ok(fs.existsSync(path.join(root,'images',name+'.webp')))
  }
  assert.match(read('sensorium.html'),/craft i13".*?Look for a leak/)
  assert.match(read('pathway.html'),/craft i9".*?Sound by the water/)
})

test('Community design links lead to visible examples and distinguish the proposed simulation',()=>{
  for(const file of ['index.html','pathway.html','island-tour.html'])
    assert.match(read(file),/href="workforce.html#ideas"/)
  const html=read('workforce.html')
  assert.match(html,/<section id="ideas">[^]*3D game world[^]*engineering work are still ahead/)
  assert.match(html,/<section id="hall-game">[^]*gumpi-stations.html\?site=junner&amp;view=hall/)
  assert.doesNotMatch(html,/piece of string|coin touching|paper game/i)
})
