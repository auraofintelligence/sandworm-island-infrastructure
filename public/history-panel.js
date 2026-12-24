// The notes beside Amity through time. They follow the slider, so the numbers and
// the source always belong to the year on show. Sources sit beside the claims
// they support. The lines and the sums come from amity-history.js.
import {stops,places,lots,sources as from,lineColours,originals,rings,inside} from './amity-history.js'

const {hypot,max,round}=Math
const fact=(label,value)=>'<div>'+label+'<b>'+value+'</b></div>'
// How far the land at the old point has gone back, along the arrow on the 1953 plan.
const start=[-459,-301],toward=[-300,-24]
export const pointBack=year=>{
 const list=rings(year),l=hypot(toward[0]-start[0],toward[1]-start[1]),dx=(toward[0]-start[0])/l,dz=(toward[1]-start[1])/l
 for(let d=0;d<700;d+=2)if(inside(list,start[0]+dx*d,start[1]+dz*d))return d
 return 700
}
const back=new Map(stops.map(s=>[s.year,pointBack(s.year)-pointBack(1886)]))
const tens=n=>round(n/10)*10
const original=s=>s.sheet==='plan'?from.plan:s.sheet==='map'?from.map:s.sheet==='satellite'?from.satellite:from.photos

// One line for the whole story. The years sit at their true distance apart.
export function lossChart(year){
 const w=340,h=132,left=8,right=42,top=24,low=26,span=w-left-right,x=y=>left+span*(y-1886)/140,most=40,y=v=>h-low-(h-low-top)*v/most
 const at=stops.map(s=>[x(s.year),y(s.gone),s]),now=at.find(p=>p[2].year===year)||at[0],guess=s=>s.year===1936||s.year===1979
 const label=(p,text,dy=-9,anchor='middle')=>'<text x="'+p[0].toFixed(1)+'" y="'+(p[1]+dy).toFixed(1)+'" text-anchor="'+anchor+'" class="hcNow">'+text+'</text>'
 return '<svg viewBox="0 0 '+w+' '+h+'" role="img" aria-label="Hectares of 1886 Amity under water. '+stops.map(s=>s.year+': '+s.gone).join(', ')+'.">'+
  [0,20,40].map(v=>'<line x1="'+left+'" x2="'+(w-right)+'" y1="'+y(v)+'" y2="'+y(v)+'" class="hcGrid"/><text x="'+(w-right+5)+'" y="'+(y(v)+4)+'" class="hcAxis">'+v+(v===40?' ha':'')+'</text>').join('')+
  [1886,1936,1953,1994,2026].map(v=>'<text x="'+x(v)+'" y="'+(h-8)+'" text-anchor="'+(v===1886?'start':v===2026?'end':'middle')+'" class="hcAxis">'+v+'</text>').join('')+
  '<polyline class="hcLine" points="'+at.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ')+'"/>'+
  at.map(p=>'<g data-year="'+p[2].year+'"><title>'+p[2].year+': '+p[2].gone+' hectares'+(guess(p[2])?', partly a guess':'')+'</title><circle cx="'+p[0].toFixed(1)+'" cy="'+p[1].toFixed(1)+'" r="11" fill="transparent"/><circle cx="'+p[0].toFixed(1)+'" cy="'+p[1].toFixed(1)+'" r="'+(p===now?5.5:3.6)+'" class="'+(guess(p[2])?'hcGuess':'hcDot')+(p===now?' hcOn':'')+'"/></g>').join('')+
  label(now,round(now[2].gone)+' ha',-11,now[2].year===1886?'start':now[2].year>2015?'end':'middle')+'</svg>'
}
// Hectares mean little to most people. A rugby league field with its in-goal areas
// is about 116 by 68 metres, so 0.79 of a hectare.
export const fields=ha=>max(5,5*round(ha/.79/5))
export function historyNotes(s,{link}){
 const first=s.year===1886,b=back.get(s.year),rough=s.year===1936||s.year===1979,gone=(rough?'about ':'')+round(s.gone)
 return {
  size:'A hectare is 100 by 100 metres, a bit bigger than a rugby league field.'+(first?'':' By '+s.year+' the sea had about '+fields(s.gone)+' fields of old Amity.'),
  facts:fact('1886 land under water',first?'None yet':gone+' hectares')+fact('First lots under water',s.lots+' of '+lots.length)+fact('Partly under water',s.part+(s.part===1?' lot':' lots'))+fact('The old point',b>4?(rough?'guess: ':'back ')+tens(b)+' m':'still there'),
  year:'<b>'+s.year+' · '+s.when+'.</b> '+s.line+(s.grown>1?' The beach had also built about '+round(s.grown)+' hectares of new land past the 1886 line.':'')+' '+link(original(s).replaceAll('&','&amp;'),s.sheet==='plan'?'The 1953 plan, page 9':s.sheet==='map'?'The 1980 map':s.sheet==='satellite'?'The satellite picture':'The state’s photos')
 }
}
export function historyPanel(notes,story,{viewer,state,link}){
 story('Where did old Amity go?','Slide from the first town plan to this summer. Flip between the original map and the same spot in 3D. Pink is land the sea has taken since 1886. Turn the names, the key and the old shorelines on or off.')
 const marked=stops.filter(s=>s.mark)
 notes.innerHTML='<div class="acData acFour" data-facts></div><p class="acHub" data-year></p>'+
  '<h4>How much has gone?</h4><div class="hcChart" data-chart></div><p data-size></p>'+
  '<p>The sea took about 32 hectares by 1953. The north beach then grew back for a while. Since 1994 it has been going again, and the loss is now the biggest on any map or photo here.</p>'+
  '<details class="hcTable"><summary>Every year in a table</summary><table><thead><tr><th>Year</th><th>Hectares gone</th><th>Lots under water</th><th>Old point</th></tr></thead><tbody>'+stops.map(s=>'<tr><td>'+s.year+'</td><td>'+s.gone.toFixed(1)+(s.year===1936||s.year===1979?' ?':'')+'</td><td>'+s.lots+'</td><td>'+(back.get(s.year)>4?tens(back.get(s.year))+' m'+(s.year===1936||s.year===1979?' ?':''):'–')+'</td></tr>').join('')+'</tbody></table><p class="acFine">A question mark means part of that shore is our guess.</p></details>'+
  '<h4>Old shorelines</h4><div class="hcKey">'+marked.map(s=>'<span><i style="background:'+lineColours[s.year]+'"></i>'+s.year+'</span>').join('')+'</div>'+
  '<div class="acModes" role="group" aria-label="Old shorelines"><button type="button" data-lines="on">Show</button><button type="button" data-lines="off">Hide</button></div>'+
  '<h4>What went under?</h4><ul class="hcPlaces">'+places.map(p=>'<li><b>'+p.name+(p.about?' <small>about here</small>':'')+'</b> '+p.text+' '+link(p.source,p.from)+' <button type="button" class="acLink" data-visit="'+p.key+'">Show me</button></li>').join('')+
  '<li><b>Tom Welsby’s house</b> The writer and politician had already moved his house twice by the mid 1930s, and called the place Calamity Point. Where it stood is not known. '+link(from.tales,'Amity Tales')+'</li>'+
  '<li><b>Streets</b> Two short streets at the old point have gone completely. Ellis, Ballow, Nuggin, Birch and Kindara streets have each lost an end. <button type="button" class="acLink" data-look="streets">Show me</button></li></ul>'+
  '<h4>How do we know?</h4><p>We lined every map up on lots that are still there. Most of the old lot lines land within two metres of today’s. A dashed line means nobody surveyed that part, so it is our guess between the years either side. Newer lots appear on the first sheet that draws them.</p>'+
  '<p>Houses are traced from the 2022 photo. Each one appears with the first photo that shows it. In 1979 we show the houses from 1994, because no open photo is closer. Trees on lost land are a sketch.</p>'+
  '<h4>Before the maps</h4><p>Quandamooka people have lived on Minjerribah for at least 21,000 years. '+link(from.guide,'2017 Straddie Guide')+' They call this place Pulan Pulan. '+link(from.name,'QYAC')+' Their stories of this shore are far older than any map here, and they are theirs to tell.</p>'+
  '<h4>More old maps</h4><p>Robert Dixon drew the point on small maps of the whole bay in '+link(from.dixon1840,'1840')+' and '+link(from.dixon1842,'1842')+'. A watercolour from October 1847 shows the '+link(from.painting,'pilot station')+'. Parish maps from '+link(from.parish1969,'1969')+' and '+link(from.parish1972,'1972')+' show the whole island and the sand banks off the point. They are too small to lay over the town.</p>'+
  '<h4>What is missing?</h4><p>Photos from the 1930s to the 1980s, and the real spots for the race track, the pilot station and the old houses. If your family has a photo, a map or a story, it could fill a gap here. '+link('https://strangebuttrue.xyz/contact.html','Get in touch')+'</p>'+
  '<p class="acFine">Town plan: Queensland State Archives, item ITM1380968, copied from Redland City Council’s 2024 study. Town map 1980: © State of Queensland, CC BY 4.0. Aerial photos: © State of Queensland, for non-commercial use, CC BY-NC. Satellite: contains modified Copernicus Sentinel data 2026. The state gives no warranty for its maps and photos. <a href="qsat-credits.txt">Full credits</a></p>'
 const q=s=>notes.querySelector(s)
 function show(s){
  state.year=s.year;const n=historyNotes(s,{link});q('[data-facts]').innerHTML=n.facts;q('[data-year]').innerHTML=n.year;q('[data-size]').textContent=n.size;q('[data-chart]').innerHTML=lossChart(s.year)
 }
 const press=()=>{for(const b of notes.querySelectorAll('[data-lines]'))b.setAttribute('aria-pressed',(b.dataset.lines==='on')===state.lines)}
 notes.onclick=e=>{
  const b=e.target.closest('[data-lines],[data-visit],[data-look],[data-chart] [data-year]'),v=viewer();if(!b)return
  if(b.dataset.lines){state.lines=b.dataset.lines==='on';press();v?.setLines(state.lines)}
  else if(b.dataset.visit)v?.visit(b.dataset.visit)
  else if(b.dataset.look)v?.look(b.dataset.look)
  else v?.year(Number(b.dataset.year))
 }
 show(stops.find(s=>s.year===state.year)||stops[0]);press()
 return {show,press}
}
// Without WebGL the originals still open, one under the other.
export const flatOriginals=()=>'<div class="hcFlat">'+Object.values(originals).map(o=>'<figure><img src="'+o.file+'" width="'+o.width+'" height="'+o.height+'" loading="lazy" alt="'+o.name+' of Amity"><figcaption>'+o.name+' · '+o.credit+'</figcaption></figure>').join('')+'</div>'
export const first=(params=new URLSearchParams())=>{const y=Number(params.get('year'));return {mode:params.get('show')==='map'?'map':'land',year:stops.some(s=>s.year===y)?y:1886,
 // Six shorelines at once is a tangle on a small screen, so a phone starts without them.
 lines:Math.min(globalThis.innerWidth||999,globalThis.innerHeight||999)>=700}}
