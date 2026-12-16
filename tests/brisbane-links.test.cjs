const {test}=require('node:test')
const assert=require('node:assert/strict')
const {section,hop}=require('../public/brisbane-links.js')
const {brisbaneCuts,simulateBrisbane}=require('../public/brisbane-model.js')
function near(a,b){assert.ok(Math.abs(a-b)<1e-8,a+' vs '+b)}

test('Two mirrored D segments leave an empty chord gap, never a central guide',()=>{
 for(const cut of brisbaneCuts){
  const model=simulateBrisbane({diameter:cut})
  for(const gap of [.08,.20,.60])for(const mount of [.08,.12,.22]){
   const s=section({cut,gap,mount})
   near(2*s.r,model.inner)
   near(2*s.outer,model.outer)
   near(Math.hypot(s.f,s.h),s.p)
   near(2*s.f,gap)
   assert.equal(s.contacts.length,2)
   const [left,right]=s.contacts
   assert.equal(left.length,3)
   assert.equal(right.length,3)
   for(let i=0;i<3;i++){
    near(left[i].nx,-right[i].nx)
    near(left[i].ny,right[i].ny)
    for(const contact of [left[i],right[i]]){
     near(Math.hypot(...contact.inner),s.p)
     near(Math.hypot(...contact.outer),s.r)
     assert.ok(Math.abs(contact.inner[0])>gap/2)
     assert.equal(Math.sign(contact.ny),i-1)
    }
   }
   for(let y=0;y<=s.h;y+=.01)assert.ok(Math.sqrt(s.p**2-y**2)>=s.f-1e-9)
   assert.ok(s.blocked>0&&s.blocked<1)
   const one=section({cut,gap,mount,lanes:1})
   assert.ok(one.blocked>s.blocked/2&&one.blocked<1)
   assert.equal(one.contacts.length,1)
   for(const [i,contact] of one.contacts[0].entries()){
     near(Math.hypot(...contact.inner),one.p)
     near(Math.hypot(...contact.outer),one.r)
     assert.equal(Math.sign(contact.ny),i-1)
   }
   near(one.available,section({cut,mount,lanes:1}).available)
  }
 }
})
test('Passing area and maximum clear rectangular width include the shell allowance',()=>{
 const s=section()
 near(s.r,1.35)
 near(s.p,1.23)
 near(s.available,.8365756499114647)
 near(Math.hypot(s.available+s.skin+s.f,s.height/2),s.p-s.skin)
 assert.equal(s.fits,true)
 const smaller=section({cut:2.7})
 assert.equal(smaller.fits,false)
 assert.equal(Math.round(1000*(smaller.width-smaller.available)),103)
 assert.equal(section({cut:1.8}).available,0)
 assert.ok(section({gap:.3}).available<s.available)
 assert.ok(section({mount:.2}).available<s.available)
 let sum=0
 for(let j=0;j<10000;j++)sum+=2*(Math.sqrt(s.p**2-((j+.5)*s.h/10000)**2)-s.f)*s.h/10000
 assert.ok(Math.abs(sum-s.area)<1e-6)
 near(s.blocked,.7442876450704307)
})
test('One seat on each independent wall reverses at its own terminal',()=>{
 const one=hop(600,{lanes:1}),two=hop(600)
 near(two.ride,80+1/3)
 near(two.wait*2,one.wait)
 near(two.seatsHour,one.seatsHour*2)
 near(two.pod,175.5)
 assert.ok(hop(120).secondsSaved>0)
 assert.ok(hop(120,{transfer:true}).secondsSaved<0)
 assert.ok(hop(120,{lanes:1}).secondsSaved<0)
 assert.equal(hop(120,{ready:true}).wait,0)
 assert.ok(hop(120,{transfer:true,ready:true}).wait>0)
})
test('The study rejects invalid shell and journey dimensions',()=>{
 for(const opts of [{cut:0},{lanes:3},{height:-1},{width:Infinity},{gap:0},{gap:.61},{mount:.01},{offset:66},{offset:-1},{offset:NaN}]){
   assert.throws(()=>section(opts),RangeError)
 }
 for(const n of [0,-1,NaN,Infinity])assert.throws(()=>hop(n),RangeError)
})

test('A wider single shell is a different design with the same clear box',()=>{
 const one=section({cut:2.7,lanes:1})
 assert.equal(one.fits,true)
 assert.equal(section({cut:2.7,lanes:1,offset:0}).fits,false)
 near(one.width,.75)
 near(one.height,1.36)
 assert.equal(one.extension,1)
 assert.equal(section({cut:2.4,lanes:1}).extension,24)
 assert.equal(section({cut:2.1,lanes:1}).fits,false)
 assert.equal(section({cut:1.8,lanes:1}).fits,false)
 assert.equal(section({cut:1.8,lanes:1,height:.90}).fits,true)
 assert.equal(section({cut:2.1,lanes:1,height:1.27}).fits,true)
})
test('The displayed rectangle clears the flat and all four corners iff it fits',()=>{
 for(const cut of brisbaneCuts)for(const offset of [0,10,40,65,null])
 for(const mount of [.08,.12,.22])for(const width of [.5,.75,1.4])
 for(const height of [.9,1.36,2.1])for(const lanes of [1,2]){
   const s=section({cut,lanes,mount,width,height,offset})
   assert.ok(s.boxX>=s.f+s.skin-1e-9)
   const corners=[s.boxX,s.boxX+width].flatMap(x=>[height/2,-height/2].map(y=>Math.hypot(x,y)))
   assert.equal(s.fits,corners.every(d=>d<=s.p-s.skin+1e-9))
   assert.equal(s.fits,s.maxHeight+1e-9>=height)
   if(offset===null&&lanes===1&&s.extension>0&&s.fits)
     assert.equal(section({...s,offset:s.extension-1}).fits,false)
 }
})
