import {areas,corridors} from './brisbane-areas.js';
import {sceneTools} from './scene-tools.js';

// These are hypothetical links between suburb reference points. A crossing
// alone is not a junction. No lane duplication or station works are implied.
export const layers=[
 ['all','All','1–4.5 m'],['main','Main','4–4.5 m','#69fadd'],
 ['local','Local','2.4–3.3 m','#ffca68'],['services','Services','1–1.5 m','#ff99ce']
];
function km([a,b],[c,d]){
 const rad=Math.PI/180;
 const h=Math.sin((d-b)*rad/2)**2+Math.cos(b*rad)*Math.cos(d*rad)*Math.sin((c-a)*rad/2)**2;
 return 12742*Math.asin(Math.sqrt(h))
}
export const links=corridors.flatMap(([cut,chain])=>{
 const nodes=chain.split('|'),layer=cut>=4?1:cut>=1.8?2:3;
 return nodes.slice(1).map((to,i)=>({from:nodes[i],to,cut,layer,length:km(areas[nodes[i]],areas[to])}))
});
export function network(group=0){
 const edges=links.filter(e=>!group||group===e.layer);
 return {edges,km:edges.reduce((d,e)=>d+e.length,0),places:new Set(edges.flatMap(e=>[e.from,e.to]))}
}
const label=s=>s==='BRISBANE CITY'?'Brisbane':s==='BRISBANE AIRPORT'?'Airport':s.toLowerCase().replace(/\b\w/g,x=>x.toUpperCase());
const columns=2040,rows=1860;
export const point=([lon,lat])=>[(lon-152.87)*6000,(-27.32-lat)*6000];
const priority=['BRISBANE CITY','CHERMSIDE','BRISBANE AIRPORT','CHANDLER','INDOOROOPILLY','SUNNYBANK','WYNNUM','FERNY GROVE','WACOL','COORPAROO','HERSTON','ASPLEY','KURABY','MITCHELTON','MOUNT GRAVATT','PORT OF BRISBANE','THE GAP','KENMORE','HAMILTON','MOOROOKA','NUNDAH','CARINDALE'];
const pretty=n=>Math.round(n).toLocaleString('en-AU');
export function showNetwork(host,signal,change){
 host.classList.add('city-map','mapBox');
 host.innerHTML=`<div class="city-plot mapStage"><canvas role="img"></canvas><span class="city-north">▲ N</span>
  <div class="city-credits"><a href="qsat-credits.txt" target="_blank" rel="noopener">QSat 2017 · © Planet Labs</a> · <a href="https://data.brisbane.qld.gov.au/explore/dataset/suburb-boundaries/" target="_blank" rel="noopener">© Brisbane City Council</a></div></div>
  <div class="city-bar"><div role="group" aria-label="Network layers">${layers.map(([id,title,range,c],i)=>`<button style="--route:${c||'#f9f6e8'}"><b>${title}</b> <small>${range}</small></button>`).join('')}</div>
  <div class="city-tally" aria-live="polite"></div></div>`;
 const canvas=host.querySelector('canvas'),ctx=canvas.getContext('2d'),buttons=host.querySelectorAll('button'),tally=host.querySelector('.city-tally');
 const img=new Image();let group=0,model,selected,points;
 // The buttons under the map name the colours. Full screen puts them away, so the key takes over.
 const tools=sceneTools(host,{canvas,about:'Brisbane map',from:host.querySelector('.city-bar [role=group]'),changed:()=>{key();refresh()}});
 function key(){tools.key(tools.open?layers.slice(1).filter((_,i)=>!group||group===i+1).map(([,name,range,colour],i)=>({kind:name==='Services'?'dash':'line',colour,text:name+' · '+range})):[])}
 function refresh(){
   const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(2,window.devicePixelRatio||1);
   if(!w||!h||signal.aborted||!model)return;
   canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
   ctx.setTransform(dpr,0,0,dpr,0,0);
   const W=columns*Math.cos(27.475*Math.PI/180),scale=Math.min(w/W,h/rows),mw=scale*W,mh=scale*rows,x=(w-mw)/2,y=(h-mh)/2;
   points=Object.fromEntries(Object.entries(areas).map(([k,v])=>{const [px,py]=point(v);return [k,[x+mw*px/columns,y+mh*py/rows]]}));
   ctx.fillStyle='#06242e';ctx.fillRect(0,0,w,h);
   if(img.naturalWidth){
     ctx.globalAlpha=.74;ctx.drawImage(img,x,y,mw,mh);ctx.globalAlpha=1;
     const shade=ctx.createLinearGradient(x,0,x+mw,0);
     ['#06242ee6','#06242e22','#06242e18','#06242ee6'].forEach((c,i)=>shade.addColorStop([0,.12,.9,1][i],c));
     ctx.fillStyle=shade;ctx.fillRect(x,y,mw,mh)
   }
   const unit=Math.max(.7,Math.min(1.45,mh/460));
   ctx.lineCap='round';ctx.lineJoin='round';
   function stroke(e){
     const [a,b]=points[e.from],[c,d]=points[e.to];
     ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(c,d);
     const width=unit*(.58+e.cut*.78);
     ctx.lineWidth=width+2.3*unit;ctx.strokeStyle='#03171f';ctx.stroke();
     ctx.lineWidth=width;ctx.strokeStyle=layers[e.layer][3];
     if(e.layer===3)ctx.setLineDash([3*unit,3*unit]);
     ctx.stroke();ctx.setLineDash([])
   }
   ctx.globalAlpha=.19;
   if(group)for(const e of links)if(e.layer!==group)stroke(e);
   ctx.globalAlpha=1;
   for(const e of model.edges)stroke(e);
   for(const name of model.places){
     const [a,b]=points[name],major=priority.includes(name)||name===selected;
     ctx.beginPath();ctx.arc(a,b,major?4*unit:2*unit,0,2*Math.PI);
     ctx.fillStyle=name===selected?'#ffbd44':'#fffae7';ctx.fill();
     ctx.strokeStyle='#03202b';ctx.lineWidth=major?1.8:1.1;ctx.stroke()
   }
   const font=Math.max(11,Math.min(17,mh*.031));
   ctx.font='bold '+font+'px system-ui';ctx.textBaseline='middle';
   const plot=canvas.getBoundingClientRect(),boxes=[...host.querySelectorAll('.city-north,.city-credits')].map(e=>e.getBoundingClientRect()).map(r=>[r.left-plot.left,r.top-plot.top,r.width,r.height]);
   const occupied=[...(tools.open?[]:[[0,0,185,48]]),...boxes,...tools.blocked().map(([l,t,r,b])=>[l,t,r-l,b-t])],most=occupied.length+Math.max(6,Math.round(mh/29));
   const names=new Set(tools.names?[selected,...priority,...model.places]:[selected]);
   for(const key of names){
     if(!model.places.has(key))continue;
     const [a,b]=points[key],str=label(key),tw=ctx.measureText(str).width;
     for(const [left,mid] of [[a+8,b],[a-tw-8,b],[a-tw/2,b-16],[a-tw/2,b+16]]){
       const l=Math.min(w-tw-7,Math.max(7,left)),t=mid-font*.63;
       if(t<4||t+font>h-4||occupied.some(([u,v,r,s])=>l<u+r&&l+tw>u&&t<v+s&&t+font*1.25>v))continue;
       ctx.strokeStyle='#051922';ctx.lineWidth=4;ctx.strokeText(str,l,mid);
       ctx.fillStyle=key===selected?'#ffcf76':'#fff';ctx.fillText(str,l,mid);
       occupied.push([l-8,t-6,tw+16,font*1.25+12]);break
     }
     if(occupied.length>most)break
   }
 }
 function show(i){
   group=i;model=network(i);selected=null;
   buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
   tally.textContent=`${model.places.size} suburbs · ${model.edges.length} links · ~${pretty(model.km)} km point to point`;
   canvas.setAttribute('aria-label','Brisbane. '+layers[i][1]+'. '+tally.textContent+'. Hypothetical links only.');
   key();refresh();change?.(i,model)
 }
 canvas.onclick=e=>{
   if(!points||tools.open)return;
   const d=k=>Math.hypot(points[k][0]-e.offsetX,points[k][1]-e.offsetY);
   const nearest=[...model.places].sort((a,b)=>d(a)-d(b))[0];
   if(d(nearest)>23||nearest===selected){show(group);return}
   selected=nearest;const joins=model.edges.filter(l=>l.from===nearest||l.to===nearest);
   tally.textContent=label(nearest)+' · '+joins.length+(joins.length===1?' link':' links')+' · '+[...new Set(joins.map(l=>l.cut))].sort((a,b)=>a-b).join(' / ')+' m cuts';
   refresh()
 };
 buttons.forEach((b,i)=>b.onclick=()=>show(i));
 const observer=new ResizeObserver(refresh);observer.observe(canvas);
 img.onload=refresh;img.src='images/brisbane-qsat.webp';show(0);
 signal.addEventListener('abort',()=>{img.onload=null;observer.disconnect();tools.dispose()},{once:true});
}
