const test=require('node:test')
const assert=require('node:assert/strict')
const {tray,printFile,componentBrief,compare}=require('../public/maker-lab.js')
function cross([x,y,z],[u,v,w]){return [y*w-z*v,z*u-x*w,x*v-y*u]}
function dot(a,b){return a.reduce((sum,x,i)=>sum+x*b[i],0)}
test('The exported tray is closed, oriented outwards and matches both open pockets at every size',()=>{
 for(let d=30;d<=75;d++){
  const model=tray(d)
  const view=new DataView(printFile(model))
  const n=view.getUint32(80,true)
  assert.equal(view.byteLength,84+n*50)
  const edges=new Map()
  let volume6=0
  for(let i=0;i<n;i++){
   const read=k=>[0,1,2].map(j=>view.getFloat32(84+50*i+12*k+4*j,true))
   const normal=read(0),a=read(1),b=read(2),c=read(3)
   assert.ok(dot(cross(b.map((x,j)=>x-a[j]),c.map((x,j)=>x-a[j])),normal)>0)
   volume6+=dot(a,cross(b,c))
   for(const [p,q] of [[a,b],[b,c],[c,a]]){
     const key=p+'|'+q
     edges.set(key,(edges.get(key)||0)+1)
   }
  }
  assert.equal(volume6/6,(2*d+17)*(d+10)*24-2*(d+4)**2*21)
  for(const [edge,count] of edges){
   assert.equal(count,1)
   assert.equal(edges.get(edge.split('|').reverse().join('|')),1)
  }
 }
 assert.throws(()=>tray(0),RangeError)
})
test('Missing entries stay unpriced, zero is valid and ties stay visible in the brief',()=>{
 const rows=[{name:'Repair',cost:0,days:3},{name:'Make',cost:4,days:1},{name:'Buy',cost:NaN,days:1}]
 assert.match(compare(rows),/Waiting/)
 const brief=componentBrief(tray(50),3,rows,'Measured','')
 assert.match(brief.text,/unpriced/)
 assert.match(brief.text,/No supporting quotes/)
 assert.match(brief.text,/Measured/)
 assert.equal(brief.file,'sandworm-tray-r3-50mm')
 rows[2].cost=15
 assert.match(compare(rows),/Make and Buy · 1 day/)
 assert.match(compare(rows),/Lowest cost · Repair/)
})
