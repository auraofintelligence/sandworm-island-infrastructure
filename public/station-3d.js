import {examples,indoor} from './station-layout.js?v=site';
import {siteMap} from './station-map.js?v=site';
import {studioScene} from './station-scene.js?v=site';

export function modelEditor(root,picker){
 root.innerHTML=`
 <div class="sd-view">
   <canvas id="sd-map" tabindex="0" aria-label="Station aerial. Drag to pan. Arrows move one metre, Shift moves ten. Use plus and minus to zoom. When measuring, Enter marks the centre."></canvas>
   <canvas id="sd-model" hidden tabindex="0" aria-label="Station sketch. Drag or use arrow keys to rotate. Hold Shift to move. Plus and minus zoom."></canvas>
   <div id="sd-map-ui">
     <p id="sd-loading" role="status">Loading aerial detail…</p>
     <p id="sd-hint" role="status" hidden></p>
     <a href="qsat-credits.txt" target="_blank" rel="noopener" id="sd-credit">Map credits</a>
   </div>
   <div class="sd-tools sd-cameras" role="group" aria-label="View the station" hidden>
     <button data-camera="surface">Entrance</button><button data-camera="plan">Inside</button>
     <button data-camera="cut">Cutaway</button><button data-camera="platform">Platform</button>
   </div>
   <div class="sd-base">
     <div class="sd-tools" id="sd-play" hidden>
       <button id="sd-back">← Map</button><button id="sd-time">Pause</button>
     </div>
     <div class="sd-tools">
       <button id="sd-out" aria-label="Zoom out">−</button><button id="sd-in" aria-label="Zoom in">+</button>
       <button id="sd-home">Centre</button>
     </div>
   </div>
   <p id="sd-error" role="status" hidden></p>
 </div>
 <div class="sd-controls">
   <label for="sd-pick">Station</label><select id="sd-pick"></select>
   <div id="sd-site">
     <section>
       <div class="sd-title" id="sd-where" role="status"></div>
       <p id="sd-context"></p>
       <div class="sd-layers">
         <label><input type="checkbox" id="sd-lots" checked>Lot lines</label>
         <label><input type="checkbox" id="sd-levels">Contours</label>
       </div>
       <p id="sd-level-info" hidden></p>
     </section>
     <section>
       <button id="sd-draw" disabled>Measure on the map</button>
       <p id="sd-readout" role="status" hidden></p><p id="sd-check" hidden></p><p id="sd-relief" hidden></p>
       <button id="sd-go" hidden></button><button id="sd-erase" hidden>Clear outline</button>
       <button id="sd-indoor" hidden>Explore a basement connection</button>
       <button id="sd-saved" hidden>View saved 3D sketch</button>
       <p>Measure an edge with two taps. A third tap marks the depth. This gives a rough area from above. The ground may slope or already be in use.</p>
     </section>
     <details>
       <summary>Reading this map</summary>
       <p>The gold circle marks the proposed stop. Gold lines trace road reserves and white lines trace lots. Boundaries are approximate. Aerial photos vary in age and detail.</p>
       <p>Drag to move. Pinch or scroll to zoom. Use the arrows to move the centre and Enter to mark each point.</p>
       <p>Only a site check can establish available space and access. An entrance sketch leaves the route unchanged.</p>
       <p>© State of Queensland · <a href="https://spatial-gis.information.qld.gov.au/arcgis/rest/services/PlanningCadastre/QSCF_LandParcelPropertyFramework/MapServer" target="_blank" rel="noopener">Parcels</a> · <a href="https://www.data.qld.gov.au/dataset/contours-1-metre-queensland-by-area-of-interest" target="_blank" rel="noopener">Heights</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>. Lines clipped for display.</p>
     </details>
   </div>
   <div id="sd-about" hidden>
     <section>
       <div class="sd-title" id="sd-title"></div><p id="sd-desc"></p>
       <p id="sd-size"></p><p id="sd-caution" hidden></p><p id="sd-slope" hidden></p>
       <p>The 12 m drop is an example. Actual heights, ground slope, access and cyclone loads need site-specific checks.</p>
       <p>Drag to rotate. Pinch or scroll to zoom.</p>
     </section>
   </div>
   <button id="sd-notes">Ideas &amp; files →</button>
 </div>`;
 const $=id=>root.querySelector('#sd-'+id),canvas=$('model'),pick=$('pick'),cameras=root.querySelector('.sd-cameras');
 let scene,draft,info,view,paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const map=siteMap(root,()=>{
   if(draft.model3d?.kind==='entry')delete draft.model3d;
   saved()
 });
 function saved(){
   $('saved').hidden=!draft.model3d;
   $('saved').textContent=draft.model3d?'View 3D sketch · '+examples[draft.model3d.kind].name:''
 }
 function camera(key){
   view=key;root.dataset.view=key;
   for(const b of cameras.children)b.setAttribute('aria-pressed',b.dataset.camera===key);
   scene?.reset(key)
 }
 function mode(isMap){
   $('map').hidden=$('map-ui').hidden=$('site').hidden=!isMap;
   canvas.hidden=$('play').hidden=cameras.hidden=$('about').hidden=isMap;
   $('error').hidden=true;$('back').hidden=!info;
   $('home').textContent=isMap?'Centre':'Reset';
   map.active(isMap);scene?.active(!isMap);root.querySelector('.sd-controls').scrollTop=0;
   if(isMap){view='map';root.dataset.view=view;saved()}
 }
 function model(v){
   mode(false);
   $('title').textContent=examples[v.kind].name;
   $('desc').textContent=v.kind==='indoor'&&info?.key==='hotel'?'Try a lift and stairs from the car park and bottle shop level. The drawing shows the connection alone. The hotel layout and the space required are still open.':examples[v.kind].text;
   $('size').textContent='Sketch · '+v.width+' × '+v.depth+' m above a '+v.length+' m platform.';
   $('caution').hidden=v.kind!=='entry'||!info;
   $('caution').textContent=$('check').hidden?'The drawing is separate from the map.':$('check').textContent.split('.')[0]+'.';
   $('slope').hidden=$('caution').hidden||$('relief').hidden;
   $('slope').textContent=$('relief').textContent;
   try{
     scene??=studioScene(canvas);
     scene.build(v,draft.station);scene.active(true);motion();camera(v.kind==='indoor'?'cut':'surface');
     draft.model3d=v
   }catch(e){
     console.error(e);scene?.dispose();scene=null;
     $('error').hidden=false;$('error').textContent='This browser could not start 3D. You can still use Ideas & files.'
   }
 }
 function motion(){$('time').textContent=paused?'Play':'Pause';scene?.pause(paused)}
 $('time').onclick=()=>{paused=!paused;motion()};
 $('go').onclick=()=>{const v=map.example();if(v)model(v)};
 $('indoor').onclick=()=>model(indoor());
 $('saved').onclick=()=>model(draft.model3d);
 $('back').onclick=()=>mode(true);
 for(const b of cameras.children)b.onclick=()=>camera(b.dataset.camera);
 for(const [key,n] of [['in',1.3],['out',1/1.3]])$(key).onclick=()=>view==='map'?map.zoom(n):scene?.zoom(n);
 $('home').onclick=()=>view==='map'?map.centre():camera(view);
 $('notes').onclick=()=>root.closest('dialog').querySelector('#swNotesBtn').click();
 pick.onchange=()=>{picker.value=pick.value;picker.onchange()};
 return {
   show(d,site){
     pick.replaceChildren(...Array.from(picker.options,o=>new Option(o.text,o.value)));
     pick.value=picker.value;
     if(draft===d){map.active(view==='map');scene?.active(view!=='map');return}
     draft=d;info=map.show(d,site);
     $('indoor').hidden=info?.key!=='hotel';
     if(info)mode(true);
     else if(d.model3d)model(d.model3d);
     else{
       mode(true);$('site').hidden=$('map-ui').hidden=$('map').hidden=true;
       $('error').textContent='This copy has no local map position. Choose a mapped stop or continue in Ideas & files.';$('error').hidden=false
     }
   },
   hide(){map.active(false);scene?.active(false)},
   dispose(){map.dispose();scene?.dispose()}
 }
}
