const test=require('node:test')
const assert=require('node:assert/strict')
const {readFileSync,statSync}=require('node:fs')
const {gunzipSync}=require('node:zlib')
const T=require('../public/three.min.js')
const {readHeights,heightPicture,grid,coarse,flatDepth,kinds}=require('../public/island-heights.js')
const {describe,hqIdeas,sand,away}=require('../public/heights-panel.js')
const {local,trace}=require('../public/tunnel-plan.js')
const {islandMap}=require('../public/mallon-route.js')

const file=__dirname+'/../public/island-heights.bin'
const ground=readHeights(new Uint8Array(gunzipSync(readFileSync(file))))
const at=(lon,lat)=>local([lon,lat])

test('The heights file stays small, and only loads when someone asks for it',()=>{
 assert.ok(statSync(file).size<1.2e6)
 const page=readFileSync(__dirname+'/../public/tunnel-studio.html','utf8'),studio=readFileSync(__dirname+'/../public/tunnel-studio.js','utf8')
 assert.ok(!/island-heights|heights-panel/.test(page))
 assert.ok(!/^import .*(island-heights|heights-panel)/m.test(studio))
 assert.match(studio,/import\('\.\/heights-panel\.js'\)/)
 assert.throws(()=>readHeights(new Uint8Array(10)))
})

test('Known places read true',()=>{
 // Blue Lake, Brown Lake (Bummiera) and the airport, against the state heights.
 const [bx,bz]=at(153.4326,-27.4917),[ax,az]=at(153.42681,-27.51949)
 assert.ok(ground.about(bx,bz).water&&Math.abs(ground.height(bx,bz)-57.8)<1)
 assert.ok(Math.abs(ground.height(ax,az)-69)<2&&ground.slope(ax,az)<6)
 assert.equal(ground.about(ax,az).kind,'Reserve')
 assert.ok(ground.about(...at(153.47,-27.55)).park)
 // Mount Hardgrave is the top of the island, at about 219 m.
 let top=0;for(const v of ground.h)if(v>top)top=v
 assert.ok(top*grid.step>205&&top*grid.step<225)
})

test('A yard counts every square inside it, and the sand cut fills the low side',()=>{
 const p=ground.pad(2170,1310,500)
 assert.equal(p.size,500);assert.ok(p.clear)
 assert.ok(p.low<p.level&&p.level<p.high&&Math.abs(p.falls-(p.high-p.low))<1e-9)
 let cut=0,fill=0
 for(let i=0;i<50;i++)for(let j=0;j<50;j++){
   const c=Math.round((p.x-250-grid.x)/10)+i,r=Math.round((p.z-250-grid.z)/10)+j,d=ground.h[r*grid.cols+c]*grid.step-p.level
   if(d>0)cut+=d*100;else fill-=d*100
 }
 assert.ok(Math.abs(cut-fill)<1&&Math.abs(cut-p.dig)<1)
})

test('Flat spots are flat, apart, and clear of the park, wetlands, water and town',()=>{
 for(const size of [200,500]){
   const f=ground.flat(size,{limit:9})
   assert.ok(f.spots.length>=5&&f.area>0)
   for(const s of f.spots){assert.ok(s.clear,JSON.stringify(s));assert.ok(s.depth<=flatDepth*1.35)}
   f.spots.forEach((a,i)=>f.spots.slice(i+1).forEach(b=>assert.ok(Math.max(Math.abs(a.x-b.x),Math.abs(a.z-b.z))>=size)))
   for(let i=0;i<f.cover.length;i++)if(f.cover[i])assert.ok(!(ground.land[i]&56))
 }
 // A bigger yard has fewer places to go.
 assert.ok(ground.flat(700).area<ground.flat(300).area)
 assert.ok(ground.flat(300,{clear:false}).area>ground.flat(300).area)
})

test('The two best headquarters spots share one flat shelf',()=>{
 const [clearing,airport]=hqIdeas.map(p=>ground.pad(p.x,p.z,500))
 assert.deepEqual(hqIdeas.slice(0,2).map(p=>p.name),['Flinders clearing','North of the airport'])
 assert.ok(clearing.clear&&airport.clear&&Math.abs(clearing.level-airport.level)<6)
 const reserve=ground.pad(hqIdeas[2].x,hqIdeas[2].z,500)
 assert.equal(hqIdeas[2].name,'Reserve South');// Sea, wetland and houses take more than half of a yard that size.
 assert.ok(reserve.share.wet+reserve.share.town+reserve.share.sea>.5)
})

test('The words match the numbers',()=>{
 const p=ground.pad(2170,1310,500),text=describe(p,[{name:'Flinders loop',away:104},{name:'Main Beach',away:1130},{name:'Dunwich',away:2500}]).join(' ')
 assert.match(text,/^58 m above the sea\. Falls 7\.\d m/)
 assert.ok(text.includes(sand(p.dig))&&text.includes('Reserve land, clear of the park'))
 assert.ok(text.includes('Flinders loop 100 m, Main Beach 1.1 km.')&&!text.includes('Dunwich'))
 assert.match(describe(ground.pad(5610,-10790,500)).join(' '),/storm tides matter/)
 assert.match(describe(ground.pad(3469,-10431,500)).join(' '),/It would cover .*protected wetland/)
 assert.equal(away(37),'40 m');assert.equal(sand(141700),'142,000 m³')
 assert.equal(kinds.length,6)
})

test('The picture leaves the sea clear and gets paler as the ground rises',()=>{
 const out=heightPicture(ground,new Uint8ClampedArray(grid.cols*grid.rows*4))
 const sum=[0,0],n=[0,0]
 for(let i=0;i<ground.h.length;i+=7){
   const m=ground.h[i]*grid.step
   assert.equal(out[i*4+3],m?255:0)
   const k=m>0&&m<8?0:m>120?1:-1;if(k>=0){sum[k]+=out[i*4]+out[i*4+1]+out[i*4+2];n[k]++}
 }
 assert.ok(sum[1]/n[1]>1.8*sum[0]/n[0])
 assert.equal(coarse.cols*2,grid.cols);assert.equal(coarse.rows*2,grid.rows)
})

test('Every line on the map has ground heights along it',()=>{
 for(const l of islandMap().lines)for(const p of trace(T,l).path)assert.ok(ground.covers(p.x,p.z),l.name)
})
