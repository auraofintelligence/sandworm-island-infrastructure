const {test}=require('node:test')
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const vm=require('node:vm')

test('Sandy uses the existing loop, remembers pause and honours reduced motion',()=>{
 const buttons={sandyWelcome:{},sandyMotion:{hidden:true}}
 const pref={matches:false,addEventListener(_,f){this.change=f}}
 const values=new Map()
 const localStorage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)}
 function load(){
  vm.runInNewContext(readFileSync('public/sandy-welcome.js','utf8'),{
   document:{getElementById:id=>buttons[id]},matchMedia:()=>pref,localStorage,window:{addEventListener(){}}
  })
 }
 const still='images/diggers/sandy.webp',loop='images/diggers/sandy-loop.webp'
 const {sandyWelcome,sandyMotion}=buttons
 load()
 assert.equal(sandyWelcome.src,loop)
 assert.equal(sandyMotion.hidden,false)
 sandyMotion.onclick()
 assert.equal(sandyWelcome.src,still)
 load()
 assert.equal(sandyWelcome.src,still)
 sandyMotion.onclick()
 assert.equal(sandyWelcome.src,loop)
 pref.matches=true
 pref.change()
 assert.equal(sandyWelcome.src,still)
 load()
 assert.equal(sandyWelcome.src,still)
})
