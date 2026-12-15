import {example,examples} from './station-layout.js?v=gallery';
import {siteMap} from './station-map.js?v=gallery';
import {studioScene} from './station-scene.js?v=gallery';

// The illustrations are generic references. Only the separate measuring tool
// can draw a footprint on the map, and only after three points are marked.
const concepts=[
 {kind:'entry',file:'station-coastal',name:'Coastal',title:'Covered entrance',
  alt:'A low metal roof and timber screens shelter a glass lift and stairs.'},
 {kind:'bank',file:'station-bank',name:'Hillside',title:'Entrance in a bank',
  alt:'A curved retaining wall and handrail follow the path to a glazed entrance in a wooded slope.'},
 {kind:'indoor',file:'station-inside',name:'Basement',title:'Basement connection',
  alt:'A glass lift and lit stairwell open beside underground parking.'}
];
export function modelEditor(root,picker){
 root.innerHTML=`
 <div class="sd-station">
   <label for="sd-pick">Station</label><select id="sd-pick"></select>
 </div>
 <div class="sd-view">
   <canvas id="sd-map" tabindex="0" aria-label="Station aerial. Drag to pan. Arrows move one metre, Shift moves ten. Use plus and minus to zoom. When measuring, Enter marks the centre."></canvas>
   <canvas id="sd-model" hidden tabindex="0" aria-label="3D access study. Drag or use arrow keys to rotate. Hold Shift to move. Plus and minus zoom."></canvas>
   <a id="sd-photo" hidden target="_blank" rel="noopener"><img alt=""><span>Full image ↗</span></a>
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
       <button id="sd-back">← Site map</button><button id="sd-time">Pause</button>
     </div>
     <div class="sd-tools" id="sd-zoom">
       <button id="sd-out" aria-label="Zoom out">−</button><button id="sd-in" aria-label="Zoom in">+</button>
       <button id="sd-home">Centre</button>
     </div>
   </div>
   <p id="sd-error" role="status" hidden></p>
 </div>
 <div class="sd-gallery" role="group" aria-label="AI-generated entrance concepts">
   <div class="sd-heading">Entrance designs <span>AI concepts</span></div>
   ${concepts.map(c=>`<button type="button" data-kind="${c.kind}" aria-pressed="false" aria-label="View ${c.name.toLowerCase()} concept"><img src="images/${c.file}.webp" alt=""><span>${c.name}</span></button>`).join('')}
 </div>
 <div class="sd-controls">
   <div id="sd-site">
     <div class="sd-title" id="sd-where" role="status"></div>
     <p id="sd-context"></p>
     <div class="sd-layers">
       <label><input type="checkbox" id="sd-lots" checked>Lot lines</label>
       <label><input type="checkbox" id="sd-levels">Contours</label>
     </div>
     <p id="sd-level-info" hidden></p>
     <button id="sd-draw" disabled>Measure on the map</button>
     <p id="sd-readout" role="status" hidden></p><p id="sd-check" hidden></p><p id="sd-relief" hidden></p>
     <button id="sd-go" hidden></button><button id="sd-erase" hidden>Clear outline</button>
     <details>
       <summary>Map key &amp; measuring</summary>
       <p>Gold marks the proposed stop and road reserves. White lines show approximate lots. Aerial photos vary in age. Check the slope, buildings and access on site.</p>
       <p>Tap twice along one edge, then once to set the depth. Or move the map with the arrow keys and press Enter at each point.</p>
       <p>© State of Queensland · <a href="https://spatial-gis.information.qld.gov.au/arcgis/rest/services/PlanningCadastre/QSCF_LandParcelPropertyFramework/MapServer" target="_blank" rel="noopener">Parcels</a> · <a href="https://www.data.qld.gov.au/dataset/contours-1-metre-queensland-by-area-of-interest" target="_blank" rel="noopener">Heights</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>. Lines clipped for display.</p>
     </details>
   </div>
   <div id="sd-about" hidden>
     <div class="sd-title" id="sd-title" role="status"></div>
     <button id="sd-study">Explore access in 3D</button>
     <p id="sd-desc"></p>
     <p id="sd-size"></p><p id="sd-caution" hidden></p><p id="sd-slope" hidden></p>
     <p id="sd-limit"></p>
   </div>
   <button id="sd-saved" hidden></button>
 </div>`;
 const $=id=>root.querySelector('#sd-'+id),canvas=$('model'),pick=$('pick'),cameras=root.querySelector('.sd-cameras');
 const tiles=root.querySelectorAll('.sd-gallery button'),photo=$('photo'),img=photo.querySelector('img');
 let scene,draft,info,view,preview,paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const map=siteMap(root,()=>saved());
 function saved(){
   $('saved').hidden=!draft.model3d||draft.model3d===preview;
   if(draft.model3d)$('saved').textContent='Your 3D study · '+examples[draft.model3d.kind].name
 }
 function camera(key){
   root.dataset.view=key;
   for(const b of cameras.children)b.setAttribute('aria-pressed',b.dataset.camera===key);
   scene?.reset(key)
 }
 function show(key,v=null){
   const isMap=key==='map',isStudy=key==='study';
   view=key;preview=v;root.dataset.view=key;
   $('map').hidden=$('map-ui').hidden=$('site').hidden=!isMap;
   canvas.hidden=cameras.hidden=$('time').hidden=!isStudy;
   $('about').hidden=isMap;
   photo.hidden=$('study').hidden=key!=='photo';
   $('zoom').hidden=key==='photo';
   $('error').hidden=true;$('back').hidden=!info;
   $('play').hidden=isMap||(!isStudy&&!info);
   $('home').textContent=isMap?'Centre':'Reset';
   $('caution').hidden=$('slope').hidden=true;
   map.active(isMap);scene?.active(isStudy);saved();
   root.querySelector('.sd-controls').scrollTop=0;
   for(const tile of tiles)tile.setAttribute('aria-pressed',tile.dataset.kind===v?.kind);
   if(!v)return;
   const concept=concepts.find(c=>c.kind===v.kind);
   $('title').textContent=isStudy?examples[v.kind].name+' · 3D study':concept.title;
   $('desc').textContent=v.kind==='indoor'&&info?.key==='hotel'?'The hotel has a basement car park and bottle shop. This example shows just the lift and stairs. The actual layout is unknown.':examples[v.kind].text;
   $('size').hidden=!isStudy;
   $('size').textContent='Example · '+v.width+' × '+v.depth+' m above a '+v.length+' m platform, 12 m below.';
   $('limit').textContent=isStudy?'Illustrative dimensions. Site levels, access and cyclone loads still need checking.':'AI illustration of a possible entrance. The site and dimensions are unconfirmed.';
   if(!isStudy){
     photo.href=img.src='images/'+concept.file+'.webp';
     img.alt=concept.alt+' Open the full image in a new tab.';
     return
   }
   if(info&&v===map.example()){
     $('caution').hidden=false;
     $('caution').textContent=$('check').textContent.split('.')[0]+'.';
     $('slope').hidden=$('relief').hidden;
     $('slope').textContent=$('relief').textContent
   }
   try{
     scene??=studioScene(canvas);
     scene.build(v,draft.station);scene.active(true);motion();camera(v.kind==='indoor'?'cut':'surface')
   }catch(e){
     console.error(e);scene?.dispose();scene=null;
     $('error').hidden=false;$('error').textContent='3D is unavailable. You can still view the images or use Edit & save.'
   }
 }
 function motion(){$('time').textContent=paused?'Play':'Pause';scene?.pause(paused)}
 for(const tile of tiles)tile.onclick=()=>show('photo',example(tile.dataset.kind));
 $('time').onclick=()=>{paused=!paused;motion()};
 $('go').onclick=()=>{const v=map.example();if(v)show('study',v)};
 $('study').onclick=()=>show('study',preview);
 $('saved').onclick=()=>show('study',draft.model3d);
 $('back').onclick=()=>show('map');
 for(const b of cameras.children)b.onclick=()=>camera(b.dataset.camera);
 for(const [key,n] of [['in',1.3],['out',1/1.3]])$(key).onclick=()=>view==='map'?map.zoom(n):scene?.zoom(n);
 $('home').onclick=()=>view==='map'?map.centre():camera(root.dataset.view);
 pick.onchange=()=>{picker.value=pick.value;picker.onchange()};
 return {
   show(d,site){
     pick.replaceChildren(...Array.from(picker.options,o=>new Option(o.text,o.value)));
     pick.value=picker.value;
     if(draft===d){map.active(view==='map');scene?.active(view==='study');saved();return}
     draft=d;info=map.show(d,site);
     if(info)show('map');
     else if(d.model3d)show('study',d.model3d);
     else{
       show('map');$('site').hidden=$('map-ui').hidden=$('map').hidden=$('zoom').hidden=true;
       $('error').textContent='This file has no site position. Choose an entrance design or select a mapped stop.';$('error').hidden=false
     }
   },
   // Browsing the examples leaves the original draft and any imported study alone.
   usePreview(){if(preview)draft.model3d=preview},
   hide(){map.active(false);scene?.active(false)},
   dispose(){map.dispose();scene?.dispose()}
 }
}
