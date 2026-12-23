const test=require('node:test')
const assert=require('node:assert/strict')
const {armourCasts,armourSTL}=require('../public/armour-cast.js')
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
const dot=(p,q)=>p.reduce((sum,n,i)=>sum+n*q[i],0)
const sub=(p,q)=>p.map((n,i)=>n-q[i])
const normal=([a,b,c])=>cross(sub(b,a),sub(c,a))
const volume=faces=>faces.reduce((n,[a,b,c])=>n+dot(a,cross(b,c))/6,0)
const near=(x,y,tol=1e-8)=>assert.ok(Math.abs(x-y)<tol,x+' vs '+y)
const bounds=mesh=>[0,1,2].map(i=>{
 const v=mesh.flat().map(p=>p[i])
 return [Math.min(...v),Math.max(...v)]
})
function solid(mesh){
 const edges=new Map()
 for(const face of mesh){
   assert.ok(Math.hypot(...normal(face))>1e-7)
   face.forEach((p,i)=>{
     const q=face[(i+1)%3],key=p+'|'+q
     assert.ok(!edges.has(key),'Repeated directed edge '+key)
     edges.set(key,q+'|'+p)
   })
 }
 for(const other of edges.values())assert.ok(edges.has(other),'Open seam '+other)
 assert.ok(volume(mesh)>0)
}

test('The original stepped tile has two shoulders below its offset ridge',()=>{
 const tile=armourCasts[2]
 assert.equal(tile.id,'tile')
 const points=tile.parts.cast.flat()
 const levels=[...new Set(points.map(p=>p[2]))].sort((a,b)=>a-b)
 assert.deepEqual(levels,[-.17,0,.10,.12,.24,.26,.39])
 const crest=points.filter(p=>p[2]===levels.at(-1)).map(p=>p[0])
 assert.ok(Math.min(...crest)+Math.max(...crest)<0)
})
for(const [index,model] of armourCasts.entries()){
 const {parts,width,depth,height,massKg,name}=model
 test(name+' dimensions and mass come from the closed solid',()=>{
   const spans=bounds(parts.cast).map(([a,b])=>b-a)
   spans.forEach((d,i)=>near(d,[width,depth,height][i]))
   near(model.volume,volume(parts.cast))
   near(massKg,model.volume*2400)
   assert.ok(massKg>=1000&&massKg<=4000)
 })
 test(name+' splits at its widest outline and has matching negative facets',()=>{
   for(const mesh of Object.values(parts))solid(mesh)
   for(const face of parts.cast){
     const z=face.map(p=>p[2]),upper=Math.max(...z)>0
     const part=upper?parts.top:parts.bottom
     assert.ok(z.every(n=>upper?n>=0:n<=0))
     assert.ok(normal(face)[2]*(upper?1:-1)>0,'Undercut')
     if(upper&&new Set(z).size===1)continue // crown includes the pouring opening
     const [a,b,c]=face
     assert.ok(part.some(f=>String(f)===String([a,c,b])),'Missing negative facet')
   }
   const seam=faces=>faces.filter(f=>f.every(p=>p[2]===0))
   const lower=seam(parts.bottom),upper=seam(parts.top)
   assert.ok(lower.length&&lower.every(f=>normal(f)[2]>0))
   assert.deepEqual(lower.map(([a,b,c])=>[a,c,b]),upper)
   // The sole missing material in the closed tool plus cast is the open sprue.
   const area=faces=>faces.reduce((n,f)=>n+normal(f)[2]/2,0)
   const floor=bounds(parts.bottom)[2][0],lid=bounds(parts.top)[2][1]
   const shell=-area(parts.bottom.filter(f=>f.every(p=>p[2]===floor)))
   const gap=shell*(lid-floor)-volume(parts.bottom)-volume(parts.top)-model.volume
   const mouth=shell-area(parts.top.filter(f=>f.every(p=>p[2]===lid)))
   assert.ok(mouth>0)
   const ratio=.21/.27
   near(gap,.1*mouth*(1+ratio+ratio**2)/3)
 })
 test(name+' exports each printable solid at 1:20 in millimetres',()=>{
   for(const [part,faces] of Object.entries(parts)){
     const data=new DataView(armourSTL(index,part))
     assert.equal(data.getUint32(80,true),faces.length)
     assert.equal(data.byteLength,84+faces.length*50)
     const mesh=faces.map((_,i)=>{
       const point=j=>[0,1,2].map(k=>data.getFloat32(84+i*50+j*12+k*4,true))
       const face=[1,2,3].map(point),n=normal(face)
       near(dot(point(0),n)/Math.hypot(...n),1,1e-6)
       return face
     })
     solid(mesh)
     bounds(mesh).forEach(([a,b],i)=>{
       const [lo,hi]=bounds(faces)[i]
       near(a,0);near(b,(hi-lo)*50,1e-5)
     })
     near(volume(mesh)/50**3,volume(faces),1e-6)
   }
 })
}
