import {kinds,scopes,stages,dateToday,cents,validate,saveRecord,totals,csv} from './business-register.js'

const $=id=>document.getElementById(id)
const field=name=>$('rec-'+name)
const key='sandworm.business.register.v1'
const dialog=$('record-dialog')
const format=new Intl.NumberFormat('en-AU',{minimumFractionDigits:2,maximumFractionDigits:2})
const cash=n=>(n<0?'−':'')+'A$'+format.format(Math.abs(n)/100)
const uuid=()=>globalThis.crypto.randomUUID()
const labelDate=date=>new Date(date+'T00:00:00Z').toLocaleDateString('en-AU',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})
const status=$('book-status')
const privacy=status.textContent
let records=[],original=null,editing,blocked=false
function warn(message){
 $('book-warning').textContent=message
 $('book-warning').hidden=!message
}
function load(){
 try{
   original=localStorage.getItem(key)
   if(original!==null)records=validate(JSON.parse(original))
 }catch{
   blocked=true
   status.textContent='The saved register cannot be read. Editing is disabled to protect any records already here.'
 }
 $('book-add').disabled=blocked
}
function matches(r,filter){
 switch(filter){
   case 'all':return true
   case 'funding':return ['funding','capital'].includes(r.kind)
   case 'patient':return ['capital','principal','distribution'].includes(r.kind)
   case 'open':return ['proposed','committed'].includes(r.stage)
   case 'settled':case 'closed':return r.stage===filter
   default:return r.kind===filter
 }
}
function render(){
 const t=totals(records)
 for(const node of document.querySelectorAll('#tracker [data-total]')){
   const n=t[node.dataset.total]
   node.textContent=records.length?cash(n):'—'
   node.toggleAttribute('data-negative',n<0)
 }
 $('case-count').textContent=t.checks?t.accepted+' of '+t.checks:'—'
 const caution=[]
 if(t.balance<0)caution.push('Payments exceed recorded receipts. Check for missing funding or costs.')
 if(t.outstanding<0)caution.push('Principal repaid exceeds patient capital received. Check whether a transfer was a distribution.')
 warn(caution.join(' '))
 $('book-export').disabled=!records.length
 const list=records.filter(r=>matches(r,$('book-filter').value)).reverse().sort((a,b)=>b.date.localeCompare(a.date))
 $('book-count').textContent=list.length+' of '+records.length
 $('book-empty').hidden=!!list.length
 $('book-list').hidden=!list.length
 $('book-empty').textContent=blocked?'Register unavailable.':records.length?'No matching records. Change the filter to see other entries.':'No records yet. Add a funding request, an evidence note or a payment.'
 const body=$('book-rows')
 body.replaceChildren()
 for(const item of list){
   const row=body.insertRow()
   row.dataset.stage=item.stage
   const cell=text=>{const td=row.insertCell();td.textContent=text;return td}
   cell(labelDate(item.date))
   const scope=document.createElement('small')
   scope.textContent=scopes[item.scope]
   cell(item.label).append(scope)
   cell(kinds[item.kind])
   cell(stages(item.kind)[item.stage])
   cell(item.amount?cash(item.amount):'—')
   cell(item.source)
   const edit=document.createElement('button')
   edit.textContent='Edit'
   edit.setAttribute('aria-label','Edit '+item.label)
   edit.onclick=()=>openEditor(item)
   row.insertCell().append(edit)
 }
}

function fill(node,values){
 node.replaceChildren()
 for(const [value,label] of Object.entries(values))node.add(new Option(label,value))
}
function setKind(){
 const kind=field('kind').value
 fill(field('stage'),stages(kind))
 $('amount-line').hidden=field('amount').disabled=kind==='case'
 explain()
}
function explain(){
 const kind=field('kind').value,stage=field('stage').value
 let remainder=0
 if(editing&&editing.kind===kind&&['proposed','committed'].includes(editing.stage)&&stage==='settled'){
   try{remainder=editing.amount-cents(field('amount').value)}catch{}
 }
 $('remainder-line').hidden=remainder<=0
 if(remainder>0)$('remainder-text').textContent='Keep '+cash(remainder)+' open as '+stages(kind)[editing.stage].toLowerCase()+' with the original date and reference.'
 field('tip').textContent=kind==='case'?'Record the review status and the supporting document. This entry has no cash value.':
   stage==='closed'?'Cancelled records stay in the register and are excluded from every total.':
   stage==='settled'?'Enter only money that changed hands, using the payment date and reference. Record a fund transfer once, under principal or earnings.':
   'Open amounts do not change cash. When the payment clears, edit this line and select '+stages(kind).settled+'.'
}
function openEditor(item){
 editing=item
 $('record-title').textContent=item?'Edit record':'Add record'
 field('warning').hidden=true
 field('kind').value=item?.kind??'funding'
 setKind()
 if(item)field('stage').value=item.stage
 field('scope').value=item?.scope??'proof'
 field('date').max=dateToday()
 field('date').value=item?.date??dateToday()
 field('amount').value=item?.amount?(item.amount/100).toFixed(2):''
 field('source').value=item?.source??''
 field('label').value=item?.label??''
 field('carry').checked=true
 explain()
 dialog.showModal()
}
fill(field('kind'),kinds)
fill(field('scope'),scopes)
field('kind').onchange=setKind
field('stage').onchange=()=>{
 if(editing&&editing.stage!==field('stage').value)field('date').value=dateToday()
 explain()
}
field('amount').oninput=explain
$('book-filter').onchange=render
$('record-cancel').onclick=()=>dialog.close()
$('book-add').onclick=()=>openEditor()
$('record-form').onsubmit=e=>{
 e.preventDefault()
 try{
   const item={id:editing?.id??uuid()}
   for(const k of ['kind','scope','date','stage','source','label'])item[k]=field(k).value
   item.amount=item.kind==='case'?0:cents(field('amount').value)
   const carry=!$('remainder-line').hidden&&field('carry').checked
   const next=saveRecord(records,item,carry?uuid():null)
   const changes=JSON.stringify(next)
   if(localStorage.getItem(key)!==original)throw new Error('Another tab changed the register. Reload this page before editing.')
   localStorage.setItem(key,changes)
   original=changes
   records=next
   if(!matches(item,$('book-filter').value))$('book-filter').value='all'
   render()
   status.textContent=(carry?'Saved with the unpaid balance carried forward. ':'Saved. ')+privacy
   dialog.close()
 }catch(error){
   field('warning').textContent=error instanceof DOMException?'Could not save in this browser. Check storage settings and free space.':error.message
   field('warning').hidden=false
 }
}
$('book-export').onclick=()=>{
 const link=document.createElement('a')
 link.download='Sandworm-register-'+dateToday()+'.csv'
 link.href=URL.createObjectURL(new Blob(['\ufeff',csv(records)],{type:'text/csv;charset=utf-8'}))
 link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),5000)
}
window.addEventListener('storage',e=>{
 if((e.key===key||e.key===null)&&!dialog.open){
   records=[];blocked=false
   load();render()
   if(!blocked)status.textContent='Updated in another tab. '+privacy
 }
})
load()
render()
