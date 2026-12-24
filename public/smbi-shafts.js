import {sceneTools} from './scene-tools.js'
import {base,areas,islands,estimate} from './island-power.js'
import {boreRecords} from './smbi-bore-records.js'
import {mountShaftStudy} from './smbi-shaft-rig.js'

const $=id=>document.getElementById(id)
const write=(id,value)=>$(id).textContent=value
const number=(v,n=1)=>v.toLocaleString('en-AU',{minimumFractionDigits:n,maximumFractionDigits:n})
const quantity=(v,u,n=v<1?2:1)=>number(v,n)+' '+u
const inputs=[
 ['scale','Demand vs baseline',50,200,5,'%'],
 ['share','Household share',35,100,1,'%'],
 ['headroom','Extra capacity',0,100,5,'%'],
 ['motor','Lifting efficiency',50,100,1,'%'],
 ['generator','Generating efficiency',50,100,1,'%']
]
for(const a of areas)$('area').add(new Option(a.name,a.id))
for(const a of islands){
 $('location').add(new Option(a.name,a.name))
 const anchor=document.createElement('a')
 anchor.target='_blank'
 anchor.rel='noopener'
 anchor.href='https://www.abs.gov.au/census/find-census-data/quickstats/2021/'+a.code
 anchor.textContent=a.name+' ('+number(a.homes,0)+')'
 if($('census').childElementCount)$('census').append(', ')
 $('census').append(anchor)
}
let rig
const dimensions=['depth','length','clearance']
const query=new URLSearchParams(location.search)
for(const key of dimensions){
 const value=Number(query.get(key))
 if(value>=Number($(key).min)&&value<=10000)$(key).value=value
 $(key).oninput=update
 $(key).onchange=()=>{
   if(!$(key).checkValidity())$(key).value=base[key]
   update()
 }
}
if(areas.some(a=>a.id===query.get('area')))$('area').value=query.get('area')
const share=()=>areas.find(a=>a.id===$('area').value).share??base.share
for(const [id,caption,min,max,step] of inputs){
 const label=document.createElement('label')
 label.htmlFor=id
 label.innerHTML=caption+'<output for="'+id+'" id="'+id+'Value"></output>'
 const input=document.createElement('input')
 Object.assign(input,{id,type:'range',min,max,step,value:query.get(id)??(id==='share'?share():base[id])})
 input.oninput=update
 label.append(input)
 $('controls').append(label)
}
$('defaults').onclick=()=>{
 for(const key of dimensions)$(key).value=base[key]
 for(const [id] of inputs)$(id).value=id==='share'?share():base[id]
 update()
}
$('area').onchange=()=>{
 const selected=islands.find(a=>a.id===$('area').value)
 if(selected){$('location').value=selected.name;chooseIsland()}
 $('share').value=share()
 update()
}
function chart(mw){
 const series=mw.slice(12).concat(mw.slice(0,12))
 const height=Math.ceil(Math.max(...series)*10)/10
 let svg=''
 for(const mark of [0,.5,1]){
   const y=150-130*mark
   svg+='<path d="M52 '+y+'H592" stroke="#314b55"/><text x="44" y="'+(y+4)+'" text-anchor="end">'+number(height*mark,height<1?2:1)+'</text>'
 }
 for(let i=0;i<series.length;i++){
   const h=130*series[i]/height,x=52+i*11.25,c=i<24?'#efb563':'#83eed2'
   const caption=((6+Math.floor(i/2))%24)+(i%2?':30':':00')+' · '+quantity(series[i],'MW',2)
   svg+='<g fill="'+c+'"><title>'+caption+'</title><rect x="'+x+'" y="'+(150-h)+'" width="9" height="'+h+'" opacity=".6" rx="1.4"/><rect x="'+x+'" y="'+(150-h)+'" width="9" height="3" rx="1"/></g>'
 }
 for(const [i,t] of ['6 am','Noon','6 pm','Midnight','6 am'].entries()){
   svg+='<text x="'+(i===4?590:52+135*i)+'" y="175" text-anchor="'+(i===4?'end':i?'middle':'start')+'">'+t+'</text>'
 }
 $('curve').innerHTML=svg
}
function update(){
 for(const key of dimensions){
   $(key).setCustomValidity($(key).valueAsNumber>10000?'Maximum display value is 10,000 metres.':'')
   if(!$(key).checkValidity()){
     write('geometry','Enter a valid dimension. Results show the previous scenario.')
     return
   }
 }
 const options={area:$('area').value}
 for(const key of dimensions)options[key]=$(key).valueAsNumber
 if(Number($('cut').max)!==options.depth){
   $('cut').max=options.depth
   rig?.setDepth(options.depth)
 }
 $('compression').hidden=options.depth<=60
 for(const [id,,,,,unit] of inputs){
   options[id]=$(id).valueAsNumber
   write(id+'Value',options[id]+unit)
 }
 const s=estimate(options)
 const {bank,small}=s
 write('night',number(s.night,s.night<1?2:1))
 write('shareNote',number(100*s.night/s.daily)+'% of the day’s electricity falls between 6 pm and 6 am.')
 write('daily',quantity(s.daily,'MWh'))
 write('average',quantity(s.mean,'MW',2))
 write('peak',quantity(s.peak,'MW',2))
 write('scope',(s.site.id==='straddie'?'Dunwich, Amity Point and Point Lookout only. About 1,980 residential connections.':number(s.site.homes,0)+' occupied homes in the 2021 Census.')+' Uses regional profiles. Actual peaks may be higher.')
 chart(s.mw)
 $('curve').setAttribute('aria-label',s.site.name+', power in MW from 6 am to 6 am. Highest overnight half-hour '+quantity(s.peak,'MW',2))
 write('efficiency',number(s.efficiency*100)+'% round trip')
 write('target',number(s.target,s.target<1?2:1))
 write('margin','One night plus '+options.headroom+'% extra capacity.')
 write('stored',quantity(s.stored,'MWh'))
 write('full',quantity(s.full,'MWh'))
 write('refill',quantity(s.recharge,'MWh'))
 write('bankDetail',number(bank.lift,1)+' m travel · '+quantity(bank.kWh,'kWh',2)+' each')
 write('bank',bank.count===null?'No travel':number(bank.count,0)+' banks')
 write('smallDetail',quantity(small.tonnes,'t',2)+' · '+number(small.lift,1)+' m travel · '+quantity(small.kWh,'kWh',3)+' each')
 write('small',small.count===null?'No travel':number(small.count,0)+' shafts')
 write('drop',quantity(small.lift,'m',1))
 write('geometry',small.lift?'The SMBI shaft carries '+quantity(small.tonnes,'t',2)+' of sand in a 1.2 m diameter cylinder. For the same drop, the reference banks would need '+number(bank.shafts,0)+' larger shafts.':'The weight and clearances use all the available depth. There is no room to generate power.')
 $('runBank').hidden=small.lift<.01
 $('runBank').href='gravity-battery.html?'+new URLSearchParams({layout:'shaft',tonnes:bank.tonnes,lift:bank.lift,motor:options.motor,generator:options.generator})
 const url=new URL(location.href)
 for(const [key,value] of Object.entries(options))url.searchParams.set(key,value)
 history.replaceState(null,'',url)
}
function chooseLog(){
 const b=boreRecords.find(b=>b.rn===$('bore').value)
 write('rock',b.firstRock==null?'Unclear':b.firstRock+' m')
 write('bottom',b.depth+' m')
 write('strata',b.strata)
 $('report').href=b.url
 write('useDepth','Test '+b.depth+' m logged depth ↑')
 $('useDepth').onclick=()=>{
   $('depth').value=b.depth
   update()
   location.hash='overnight'
 }
 write('report','RN '+b.rn+' · Read bore report ↗')
}
function chooseIsland(){
 $('bore').replaceChildren()
 for(const b of boreRecords.filter(item=>item.island===$('location').value)){
   $('bore').add(new Option('RN '+b.rn,b.rn))
 }
 chooseLog()
}
$('location').onchange=chooseIsland
$('bore').onchange=chooseLog
$('location').value=islands.find(a=>a.id===$('area').value)?.name??'Russell'
chooseIsland()
update()
try{
 let running=false
 rig=mountShaftStudy(window.THREE,$('tower'),[...document.querySelectorAll('[data-camera]')],({fraction,playing})=>{
   running=playing
   const metres=Number($('cut').max)*fraction
   $('cut').value=metres
   write('metres',quantity(metres,'m',1))
   write('cycle',playing?'Pause':fraction===1?'Replay':'Play')
   write('mode',playing?'Sinking':fraction===1?'Complete':'Cutaway')
 })
 sceneTools($('stand'),{canvas:$('tower'),about:'Shaft cutaway',from:document.querySelector('.viewbar')}).naming(false)
 rig.setDepth(Number($('cut').max))
 rig.setFraction(.60)
 $('cut').oninput=()=>rig.setFraction($('cut').valueAsNumber/Number($('cut').max))
 $('cycle').onclick=()=>running?rig.pause():rig.play()
}catch(e){
 console.warn('Shaft preview unavailable',e)
 $('unavailable').hidden=false
 for(const el of document.querySelectorAll('#stand > :not(#unavailable)'))el.hidden=true
}
