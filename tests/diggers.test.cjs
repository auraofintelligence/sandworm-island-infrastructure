const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const sharp=require('sharp')
const {cast,sequence}=require('../public/digger-cast.js')
const {routes}=require('../public/reading-routes.js')
test('All six guides point to distinct working routes and studies',()=>{
 const map=fs.readFileSync('public/site-map.html','utf8')
 assert.deepEqual(cast.map(c=>c.route).sort(),routes.map(r=>r.id).sort())
 for(const c of cast){
  assert.ok(map.includes('data-digger="'+c.id+'"'))
  assert.ok(map.includes('class="mapChapter" id="'+c.route+'"'))
  assert.equal(c.steps.length,3)
  for(const [,,,target] of c.steps)assert.ok(fs.existsSync('public/'+target.split(/[?#]/)[0]),target)
 }
})
test('Every digger has a transparent poster, twelve poses and a matching six second portable loop',async()=>{
 for(const {id,poster} of cast){
   const path='public/images/diggers/'+id
   const [still,sheet,loop]=await Promise.all(['','-frames','-loop'].map(s=>sharp(path+s+'.webp',{animated:true}).metadata()))
   const frames=sequence(id)
   assert.equal(frames[0][0],poster)
   assert.deepEqual([...new Set(frames.map(([i])=>i))].sort((a,b)=>a-b),Array.from({length:12},(_,i)=>i))
   assert.equal(frames.reduce((s,[,ms])=>s+ms,0),6000)
   assert.deepEqual([still.width,still.height,sheet.width,sheet.height,loop.width,loop.pageHeight],[320,320,1280,960,320,320])
   assert.deepEqual(loop.delay,frames.map(([,ms])=>ms))
   assert.ok(still.hasAlpha&&sheet.hasAlpha&&loop.hasAlpha&&loop.loop===0)
   const pixels=await sharp(path+'-frames.webp').extractChannel('alpha').raw().toBuffer()
   for(let i=0;i<12;i++){
    let opaque=0,edge=0
    for(let y=0;y<320;y++)for(let x=0;x<320;x++){
     const alpha=pixels[(Math.floor(i/4)*320+y)*1280+(i%4)*320+x]
     if(alpha>128)opaque++
     if(!x||!y||x===319||y===319)edge=Math.max(edge,alpha)
    }
    assert.ok(opaque>12000&&opaque<78000&&edge<80,id+' '+i+' edge '+edge+' pixels '+opaque)
   }
 }
})
