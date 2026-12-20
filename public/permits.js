const scopes=[
 ['All activities','','Review 82 Claytons Road (23SL3665) and the recreation reserve (2SP251715) independently. Confirm current titles and boundaries. Repeat the checks below ground, in tidal areas and at each receiving site.'],
 ['Launch and tunnel','land rights water nature industry access','Map the launch, permanent occupation, temporary works, subsurface rights, groundwater effects, traffic and a workable recovery site.'],
 ['Amity shoreline and reefs','rights marine water nature land','Check the particular reach, proposed purpose and source of material. Separate beach nourishment, artificial reefs, energy devices and land reclamation.'],
 ['Amity to Mulgumpin','rights land marine water nature access industry','Luke Nathan Hayes proposes exploring an island-to-island connection. No alignment, QYAC position or mandate is assumed. Check both shores, the channel, subsurface tenure and park boundaries. Exclude mainland and SMBI links from this scenario.'],
 ['Aquaculture','marine water rights nature land industry','Identify species, stock origin, growing area and harvest method. Separate habitat research from producing food.'],
 ['Sand washing and reuse','industry land water rights nature','Identify whether each stream is excavated material, waste, a resource or a mineral. Keep water, residues and any mineral concentrates separate. Obtain written classification advice.']
]
export const files=[['permit-national.json','Commonwealth and rights'],['permit-qld.json','Queensland'],['permit-local.json','Local and regional']]
export function match(rows,scope=0,level='',kind='',query=''){
 const terms=query.toLowerCase().trim().split(/\s+/)
 const topics=scopes[scope][1]
 return rows.filter(r=>(!level||level===r.level)&&(!kind||kind===r.kind)&&(!topics||topics.split(' ').includes(r.topic))&&
    terms.every(t=>[r.title,r.topic,r.check,r.level,r.title.includes('Indigenous Land Use Agreement')?'ILUA':''].join(' ').toLowerCase().includes(t)))
}
export function packet(rows,scope=0){
 return {project:'Sandworm Island Infrastructure',scope:scopes[scope][0],context:scopes[scope][2],
   status:'AI suggestions for review. No legal conclusion or approval. Verify versions and geographical scope.',
   sources:rows.map(({level,title,url,topic,kind,check})=>({level,title,url,topic,kind,check,
    use:['Act','Regulation'].includes(kind)?'obtain official text':'reference only',
    version:null,commencement:null,retrieved:null,reviewer:null,verified:false}))}
}
if(typeof document!=='undefined'){
 const $=id=>document.getElementById('perm'+id)
 const rows=[]
 let shown=6,selected=[],failed=[]
 scopes.forEach(([name],i)=>$('Scope').add(new Option(name,i)))
 function render(){
  const i=+$('Scope').value
  $('Brief').textContent=scopes[i][2]
  selected=match(rows,i,$('Level').value,$('Type').value,$('Find').value)
  $('Rows').replaceChildren()
  for(const row of selected.slice(0,shown)){
   const a=document.createElement('a'),p=document.createElement('p'),small=document.createElement('small'),card=document.createElement('article')
   small.textContent=row.level+' · '+row.kind
   a.textContent=row.title+' ↗';a.href=row.url;a.target='_blank';a.rel='noopener'
   p.textContent=row.check;card.append(small,a,p);$('Rows').append(card)
  }
  $('Count').textContent=Math.min(shown,selected.length)+' of '+selected.length+' matching sources. '+(failed.length?'Unavailable · '+failed.join(', '):'Confirm the version in force on the date of the proposed work.')
  $('More').hidden=shown>=selected.length
  $('Save').disabled=$('Queue').disabled=!selected.length||!!failed.length
 }
 function download(json){
  const data=packet(selected,+$('Scope').value)
  const file=json?JSON.stringify(data,null,2):['# '+data.project+' · '+data.scope,data.status,data.context,...data.sources.map(s=>'## '+s.title+' ('+s.level+' · '+s.kind+')\n\n'+s.url+'\n\nReview question · '+s.check+'\n\n- [ ] Verify scope, commencement, amendments and currency\n- [ ] Record reviewer and evidence reference')].join('\n\n')
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([file],{type:json?'application/json':'text/markdown;charset=utf-8'}))
  a.download='sandworm-source-review.'+(json?'json':'md');a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500)
 }
 $('Save').onclick=()=>download(false);$('Queue').onclick=()=>download(true)
 $('More').onclick=()=>{shown+=6;render()}
 Promise.all(files.map(async([file,level])=>{
  try{
    const response=await fetch(file)
    if(!response.ok)throw Error()
    return (await response.json()).map(row=>({...row,level}))
  }catch{failed.push(level);return []}
 })).then(groups=>{
   rows.push(...groups.flat())
   for(const key of ['Scope','Level','Find','Type'])$(key).oninput=()=>{shown=6;render()}
   render()
 })
}
