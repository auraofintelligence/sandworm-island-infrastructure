const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')

// Exercise form handlers against the page's real field IDs, with a private
// in-memory store so test transactions never enter a user's register.
test('Tracker saves, filters and updates the cash and patient capital columns after reload',async t=>{
 const html=fs.readFileSync(path.join(__dirname,'../public/business.html'),'utf8')
 const element=()=>({
   dataset:{},children:[],hidden:false,
   append(node){this.children.push(node)},
   replaceChildren(){this.children=[]},
   insertCell(){const c=element();this.append(c);return c},
   insertRow(){return this.insertCell()},
   add(option){if(!this.children.length)this.value=option.value;this.append(option)},
   showModal(){this.open=true},close(){this.open=false},
   setAttribute(){},toggleAttribute(){}
 })
 const make=()=>Object.fromEntries([...html.matchAll(/ id="([^"]+)"/g)].map(m=>[m[1],element()]))
 let nodes=make(),stored=null
 const sums=Object.fromEntries([...html.matchAll(/ data-total="([^"]+)"/g)].map(m=>[m[1],{...element(),dataset:{total:m[1]}}]))
 const mocks={
   document:{getElementById:id=>nodes[id],querySelectorAll:()=>Object.values(sums),createElement:element},
   window:{addEventListener(){}},Option:class{constructor(label,value){this.label=label;this.value=value}},
   localStorage:{getItem:()=>stored,setItem:(k,v)=>{stored=v}}
 }
 for(const [name,value] of Object.entries(mocks)){
   const prior=Object.getOwnPropertyDescriptor(globalThis,name)
   Object.defineProperty(globalThis,name,{value,configurable:true})
   t.after(()=>{if(prior)Object.defineProperty(globalThis,name,prior);else delete globalThis[name]})
 }
 const setup=async token=>{
   nodes=make()
   nodes['book-filter'].value='all'
   await import('../public/business-tracker.js?'+token)
 }
 const field=id=>nodes['rec-'+id]
 const submit=()=>nodes['record-form'].onsubmit({preventDefault(){}})
 await setup('first')
 assert.equal(sums.invested.textContent,'—')
 nodes['book-add'].onclick()
 field('kind').value='capital'
 field('kind').onchange()
 field('stage').value='committed'
 field('stage').onchange()
 field('label').value='Test'
 field('source').value='Ref 1'
 field('amount').value='500'
 submit()
 assert.equal(nodes['record-dialog'].open,false)
 assert.equal(sums.committed.textContent,'A$500.00')
 assert.equal(sums.receipts.textContent,'A$0.00')
 await setup('reload')
 assert.equal(nodes['book-rows'].children.length,1)
 nodes['book-rows'].children[0].children.at(-1).children[0].onclick()
 field('stage').value='settled'
 field('stage').onchange()
 field('amount').value='125.50'
 field('amount').oninput()
 field('source').value='Paid 1'
 assert.equal(nodes['remainder-line'].hidden,false)
 submit()
 assert.equal(sums.receipts.textContent,'A$125.50')
 assert.equal(sums.outstanding.textContent,'A$125.50')
 assert.equal(sums.committed.textContent,'A$374.50')
 assert.equal(JSON.parse(stored).length,2)
 nodes['book-filter'].value='open'
 nodes['book-filter'].onchange()
 assert.equal(nodes['book-rows'].children.length,1)
 assert.equal(sums.balance.textContent,'A$125.50')
 await setup('second')
 assert.equal(sums.balance.textContent,'A$125.50')
 stored='bad data'
 await setup('bad-data')
 assert.equal(nodes['book-add'].disabled,true)
 assert.equal(stored,'bad data')
})
