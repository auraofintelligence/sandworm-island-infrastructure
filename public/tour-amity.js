import {coastView} from './amity-coast.js'

// The journey uses the same coast map, arrows and imagery as the full study.
export function tourCoast(host,start,signal){
 host.innerHTML='<canvas tabindex="0" role="img" aria-label="Map of possible sand movement around Amity"></canvas>'+
  '<div class="coastTools"><button id="acZoomIn" aria-label="Zoom in">+</button><button id="acZoomOut" aria-label="Zoom out">−</button><button id="acFit">Full coast</button><button id="acOverlay" title="Show or hide the arrows">Arrows</button></div>'+
  '<a class="coastCredit" href="qsat-credits.txt" id="acSource">Loading imagery…</a>'
 let mode=start,show
 show=coastView(host.querySelector('canvas'),key=>{mode=key;show(mode,true)})
 show(mode,true)
 const arrows=host.querySelector('#acOverlay'),toggle=arrows.onclick
 arrows.onclick=()=>{toggle();arrows.setAttribute('aria-pressed',String(arrows.textContent.startsWith('Hide')));arrows.textContent='Arrows'}
 const size=new ResizeObserver(()=>show(mode))
 size.observe(host)
 signal.addEventListener('abort',()=>size.disconnect(),{once:true})
}
