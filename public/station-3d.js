import {examples,uses,sculptures,limits,example,maxStrip,layout} from './station-layout.js';
import {studioScene} from './station-scene.js?v=1';

const buttons=(options,key)=>Object.entries(options).map(([value,label])=>
  '<button data-'+key+'="'+value+'">'+label+'</button>').join('');
const field=(k,label)=>'<label class="sd-range">'+label+'<strong id="sd-'+k+'-out"></strong>'+
   '<input type="range" id="sd-'+k+'" step="1" aria-label="'+label+'"></label>';
const ideas=(k,title)=>'<div class="sd-title">'+title+'<strong id="sd-'+k+'-size"></strong></div>'+
  '<div class="sd-group" role="group" aria-label="'+title+'">'+buttons(uses,k)+'</div>'+
  '<select aria-label="'+title+' artwork" id="sd-'+k+'Art"><option value="">Match the roof style</option>'+
  Object.entries(sculptures).map(([id,label])=>'<option value="'+id+'">'+label+'</option>').join('')+'</select>'+
  '<p id="sd-'+k+'-note" hidden>Allow 3 m or more to try artwork or furniture.</p>';
const cameras={surface:'Surface',plan:'Roof off',cut:'Cutaway',platform:'Platform',bay:'Bay'};

export function modelEditor(root,picker,style){
 root.innerHTML=`
 <div class="sd-view">
   <canvas tabindex="0" aria-label="3D station. Drag or use arrow keys to rotate. Hold Shift to move. Plus and minus zoom. Home resets the view."></canvas>
   <div class="sd-tools sd-cameras" role="group" aria-label="View the station">${buttons(cameras,'camera')}</div>
   <div class="sd-base">
     <div class="sd-tools">
       <button id="sd-mark" aria-pressed="false" title="Highlight the space set aside">Show space</button>
       <button id="sd-time">Pause</button>
     </div>
     <div class="sd-tools">
       <button id="sd-out" aria-label="Zoom out">−</button>
       <button id="sd-in" aria-label="Zoom in">+</button>
       <button id="sd-home">Reset view</button>
     </div>
   </div>
   <p id="sd-error" role="status" hidden></p>
 </div>
 <div class="sd-controls">
   <label for="sd-pick">Station</label><select id="sd-pick"></select>
   <div class="sd-title">Try a design · example sizes</div>
   <div class="sd-designs" role="group" aria-label="3D examples">
     ${Object.entries(examples).map(([k,p])=>'<button data-kind="'+k+'">'+p.name+'<small>'+p.width+' × '+p.depth+' m</small></button>').join('')}
   </div>
   <label class="sd-check"><input type="checkbox" id="sd-same"> Keep my dimensions</label>
   <p id="sd-desc"></p>
   <section>
     <div class="sd-title">Surface plot<strong id="sd-total"></strong></div>
     ${field('width','Width')}${field('depth','Depth')}${field('keep','Strip set aside')}
     ${ideas('above','On the surface')}
   </section>
   <section>
     ${field('length','Platform length')}${field('room','Extra bay depth')}
     ${ideas('below','Beside the platform')}
   </section>
   <section>
     <p>All sizes are examples. The lift drops 12 m in every example. The gardens sit outside the plot. Real site limits are still open.</p>
     <button id="sd-notes">Add your own ideas &amp; save files →</button>
     <p>Save the whole station as JSON to reopen your version. Notes describe your ideas separately. Edits last until the page reloads.</p>
   </section>
   <p class="sd-help">Drag to turn. Pinch or scroll to zoom. Use two fingers or Shift and drag to move. Arrow keys turn the model.</p>
 </div>`;
 const $=id=>root.querySelector('#sd-'+id),canvas=root.querySelector('canvas'),error=$('error');
 const pick=$('pick'),preset=Object.hasOwn(examples,style)?style:'tide';
 let scene,v,draft,job,view='surface',marks=false,paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function group(k,fn){root.querySelectorAll('[data-'+k+']').forEach(b=>fn(b,b.dataset[k]))}
 function pressed(k,key){group(k,(b,value)=>b.setAttribute('aria-pressed',value===key))}
 function camera(key){
   view=key;pressed('camera',key);scene?.reset(key);
   root.dataset.view=key
 }
 function fail(e){
   console.error(e);scene?.dispose();scene=null;error.hidden=false;
   error.textContent='The 3D view could not start. You can still change the sizes and save your ideas. Try a browser with WebGL enabled for the model.'
 }
 try{scene=studioScene(canvas)}catch(e){fail(e)}
 function render(){
   clearTimeout(job);job=0;
   if(!scene||!v)return;
   try{scene.build(v,draft.station)}catch(e){fail(e)}
 }
 function update(delay=false){
   const l=layout(v);
   group('camera',(b,key)=>{if(key==='bay')b.disabled=!l.room});
   if(view==='bay'&&!l.room)camera('platform');
   pressed('kind',l.kind);$('desc').textContent=examples[l.kind].text;
   $('total').textContent=l.groundM2+' m²';
   for(const k of ['width','depth','keep','length','room']){
     const [min,max]=limits[k]||[0,maxStrip(v.width)];
     $(k).min=min;$(k).max=max;$(k).value=v[k];
     $(k+'-out').textContent=v[k]+' m';$(k).setAttribute('aria-valuetext',v[k]+' metres')
   }
   for(const k of ['above','below']){
     const top=k==='above',small=(top?v.keep:v.room)<3;
     $(k+'-size').textContent=(top?l.openM2:l.lowerM2)+' m²';
     pressed(k,l[k]);group(k,(b,key)=>b.disabled=small&&key!=='open');
     $(k+'-note').hidden=!small;
     const art=$(k+'Art');art.hidden=!['art','both','work'].includes(l[k]);art.value=v[k+'Art']||'';
     art.options[0].text='Art · '+sculptures[l.kind]+' (auto)'
   }
   canvas.setAttribute('aria-description',draft.station+' · '+examples[l.kind].name+'. '+l.width+' by '+l.depth+' m plot. '+
     l.openM2+' square metres set aside above ground. '+uses[l.above]+'. '+l.lowerM2+' square metres beside the '+l.length+' m platform. '+uses[l.below]+'.');
   clearTimeout(job);if(delay)job=setTimeout(render,115);else render()
 }
 function reveal(lower){
   if(lower&&view!=='platform'&&view!=='bay')camera('platform');
   else if(!lower&&view!=='surface'&&view!=='plan')camera('surface')
 }
 for(const k of ['width','depth','keep','length','room']){
   $(k).oninput=()=>{
     v[k]=Number($(k).value);v.keep=Math.min(v.keep,maxStrip(v.width));
     reveal(k==='length'||k==='room');update(true)
   };
   $(k).onchange=()=>{if(job)render()}
 }
 group('kind',(b,key)=>b.onclick=()=>{
   if(!$('same').checked){
     const {width,depth,room,keep,length}=example(key);Object.assign(v,{width,depth,room,keep,length})
   }
   v.kind=key;update();camera('surface')
 });
 for(const k of ['above','below']){
   const inspect=()=>{update();if(k==='below'&&v.room)camera('bay');else reveal(k==='below')};
   group(k,(b,key)=>b.onclick=()=>{v[k]=key;inspect()});
   $(k+'Art').onchange=e=>{
     if(e.target.value)v[k+'Art']=e.target.value;else delete v[k+'Art'];
     inspect()
   }
 }
 group('camera',(b,key)=>b.onclick=()=>camera(key));
 $('same').onchange=()=>group('kind',b=>b.querySelector('small').hidden=$('same').checked);
 $('mark').onclick=()=>{
   marks=!marks;$('mark').setAttribute('aria-pressed',marks);scene?.mark(marks);
   if(marks)$(view==='platform'||view==='bay'?'below-size':'above-size').scrollIntoView({block:'center'})
 };
 function motion(){$('time').textContent=paused?'Play':'Pause';scene?.pause(paused)}
 $('time').onclick=()=>{paused=!paused;motion()};
 motion();
 $('in').onclick=()=>scene?.zoom(1.28);$('out').onclick=()=>scene?.zoom(1/1.28);
 $('home').onclick=()=>camera(view);
 $('notes').onclick=()=>root.closest('dialog').querySelector('#swNotesBtn').click();
 pick.onchange=()=>{picker.value=pick.value;picker.onchange()};
 return {
   show(d){
     scene?.active(true);
     pick.replaceChildren(...Array.from(picker.options,o=>new Option(o.text,o.value)));
     pick.value=picker.value;
     if(draft===d)return;
     draft=d;v=d.model3d??=example(preset);update();camera('surface')
   },
   hide(){scene?.active(false)},
   dispose(){clearTimeout(job);scene?.dispose()}
 }
}
