import {coastView} from './amity-coast.js'

// The journey uses the same coast map, arrows and imagery as the full study.
export function tourCoast(host,start,signal){
 host.innerHTML='<div class="mapBox"><canvas tabindex="0" role="img" aria-label="Map of possible sand movement around Amity"></canvas><a class="mapCredit" href="qsat-credits.txt">Loading imagery…</a></div>'
 let mode=start,show
 show=coastView(host.firstChild,key=>{mode=key;show(mode,true)})
 show(mode,true)
 const size=new ResizeObserver(()=>show(mode))
 size.observe(host)
 signal.addEventListener('abort',()=>size.disconnect(),{once:true})
}

// Both yards, in the same 3D viewer as the full study.
export async function tourYard(host,signal){
 const [{yardViewer},{amityStudy,armLabels},{planYard},{hubs,hubChoices}]=await Promise.all([
  import('./amity-yard-view.js'),import('./amity-network.js'),import('./amity-yard.js'),import('./amity-hubs.js'),import('./three.min.js')])
 if(signal.aborted)return
 const T=window.THREE,box=document.createElement('div'),choice=document.createElement('div')
 box.className='tourYard';choice.className='tourHubs';choice.setAttribute('role','group');choice.setAttribute('aria-label','Compare the possible yards')
 host.replaceChildren(choice,box)
 const viewer=yardViewer(T,box,{names:armLabels})
 function open(yard){
  for(const b of choice.children)b.setAttribute('aria-pressed',b.dataset.hub===yard)
  const study=amityStudy(T,yard);viewer.show(planYard(study,'point'),study.routes)
 }
 choice.innerHTML=hubs.map(k=>'<button type="button" data-hub="'+k+'">'+hubChoices[k]+'</button>').join('')
 choice.onclick=e=>{const b=e.target.closest('[data-hub]');if(b)open(b.dataset.hub)}
 open('claytons')
 signal.addEventListener('abort',()=>viewer.dispose(),{once:true})
}

// The old maps, the reef terminal, the sand pumps and the shore line, in the same viewer as the full study.
export async function tourWorks(host,kind,signal){
 const [{terminalViewer,pumpViewer,shoreViewer}]=await Promise.all([import('./coast-view.js'),import('./three.min.js')])
 if(signal.aborted)return
 const box=document.createElement('div');box.className='tourWorks';host.replaceChildren(box)
 const viewer=await (kind==='history'?(await import('./history-view.js')).historyViewer:{pumps:pumpViewer,shore:shoreViewer}[kind]||terminalViewer)(window.THREE,box)
 if(signal.aborted)viewer.dispose()
 else signal.addEventListener('abort',()=>viewer.dispose(),{once:true})
}
