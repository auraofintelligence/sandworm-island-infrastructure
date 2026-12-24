// The Heights card and layer in Tunnel Studio. The Studio loads this the first
// time someone presses Heights. All the sums live in island-heights.js.
import {loadHeights,heightPicture,grid,coarse,rampStops,flatColour} from './island-heights.js';

// Places Luke has raised for the Flinders headquarters, then the flattest
// ground left on the island. Ideas only.
export const hqIdeas=[
 {name:'Flinders clearing',x:2000,z:900},
 {name:'North of the airport',x:2170,z:1310},
 {name:'Reserve South',x:3469,z:-10431},
 {name:'Amity flats',x:5610,z:-10790}
];
const num=new Intl.NumberFormat('en-AU');
export const away=m=>m<950?num.format(Math.round(m/10)*10)+' m':(m/1000).toFixed(1)+' km';
export const sand=v=>num.format(v<2000?Math.round(v/100)*100:Math.round(v/1000)*1000)+' m³';
const covers={sea:'sea or beach',water:'lake or creek',wet:'protected wetland',park:'national park',town:'town lots or road'};

// Two or three short sentences about one square yard.
export function describe(pad,lines=[]){
 const text=[Math.round(pad.level)+' m above the sea. Falls '+pad.falls.toFixed(pad.falls<10?1:0)+' m from its high side to its low side.',
   'Levelling it would move about '+sand(pad.dig)+' of sand.'];
 const over=Object.entries(covers).filter(([k])=>pad.share[k]>=.01).map(([k,name])=>Math.round(100*pad.share[k])+'% '+name);
 text.push(over.length?'It would cover '+over.join(', ')+'.':(pad.kind==='Reserve'?'Reserve land':pad.kind)+', clear of the park, wetlands and town.');
 if(!pad.share.sea&&pad.low<3)text.push('Its lowest part is '+pad.low.toFixed(1)+' m above the sea, so storm tides matter.');
 const near=lines.filter(l=>l.away<1500).slice(0,3);
 if(near.length)text.push('Nearest lines: '+near.map(l=>l.name+' '+away(l.away)).join(', ')+'.');
 return text
}

export function heightsLayer({view,refresh,frame,lines,hint}){
 const card=document.createElement('section');
 card.id='heightsCard';card.setAttribute('aria-label','Heights and flat ground');card.hidden=true;
 const stops=rampStops.map(([m,c])=>c+' '+(m/2.2).toFixed(1)+'%').join(',');
 card.innerHTML='<div class="between"><h2>Heights</h2><button class="text" data-close aria-label="Turn heights off">Close</button></div>'+
   '<div class="ramp" style="background:linear-gradient(90deg,'+stops+')"></div><div class="rampMarks"><span>Sea</span><span>50</span><span>100</span><span>150</span><span>200 m</span></div>'+
   '<label class="yardSize"><span>Yard size</span><input type="range" min="100" max="800" step="20" value="500"><output></output></label>'+
   '<p class="flatKey"><i style="background:'+flatColour+'"></i><span></span></p>'+
   '<div class="reading" aria-live="polite"><b></b><p></p></div>'+
   '<div class="chips" data-spots role="group" aria-label="Flattest places for this yard"></div>'+
   '<div class="chips" data-ideas role="group" aria-label="Headquarters ideas"></div>'+
   '<label class="ck"><input type="checkbox" checked> Skip the park, wetlands and town</label>'+
   '<small>Ground shape only. A real yard would start with the Quandamooka people and whoever holds the land. <a href="qsat-credits.txt">Heights © State of Queensland</a></small>';
 view.append(card);
 const q=s=>card.querySelector(s),slider=q('input[type=range]'),clear=q('input[type=checkbox]');
 let ground,picture,cover,found,chosen,on=false,wait;
 const size=()=>+slider.value;
 function paint(){
   picture=document.createElement('canvas');picture.width=grid.cols;picture.height=grid.rows;
   const ctx=picture.getContext('2d'),data=ctx.createImageData(grid.cols,grid.rows);
   heightPicture(ground,data.data);ctx.putImageData(data,0,0);
   cover=document.createElement('canvas');cover.width=coarse.cols;cover.height=coarse.rows
 }
 function search(){
   found=ground.flat(size(),{clear:clear.checked,limit:9});
   const ctx=cover.getContext('2d'),data=ctx.createImageData(coarse.cols,coarse.rows),rgb=[1,3,5].map(i=>parseInt(flatColour.slice(i,i+2),16));
   found.cover.forEach((v,i)=>{if(v){data.data.set(rgb,i*4);data.data[i*4+3]=255}});
   ctx.putImageData(data,0,0);
   q('output').textContent=size()+' × '+size()+' m';
   q('.flatKey span').textContent=found.spots.length?'Flat enough for this yard · '+num.format(Math.round(found.area))+' ha':'Nowhere is flat enough for this yard. Try a smaller one.';
   const label=document.createElement('span');label.textContent='Flattest';
   q('[data-spots]').replaceChildren(label,...found.spots.map((s,i)=>chip(String(i+1),'Spot '+(i+1),s.x,s.z)));
   q('[data-spots]').hidden=!found.spots.length;
   if(chosen)choose(chosen.name,chosen.pad.x,chosen.pad.z,false);else marks()
 }
 function chip(text,name,x,z){
   const b=document.createElement('button');b.type='button';b.textContent=text;b.dataset.name=name;
   if(text!==name)b.setAttribute('aria-label',name);
   b.onclick=()=>choose(name,x,z,true);return b
 }
 function clearChoice(){
   chosen=null;marks();
   q('.reading b').textContent='Test any spot';
   q('.reading p').textContent='Tap the ground, or pick a number or an idea below.'
 }
 function marks(){for(const b of card.querySelectorAll('.chips button'))b.setAttribute('aria-pressed',b.dataset.name===chosen?.name)}
 function choose(name,x,z,go){
   const spot=/^Spot (\d+)$/.exec(name),s=spot&&found.spots[spot[1]-1];
   // A new yard size gives new spots, so an old number may not exist.
   if(spot&&!s){clearChoice();return refresh()}
   const pad=s||ground.pad(x,z,size());
   chosen={name,pad};
   q('.reading b').textContent=name+' · '+size()+' m yard';
   q('.reading p').textContent=describe(pad,lines(pad.x,pad.z)).join(' ');
   marks();if(go)frame(pad.x,pad.z,Math.max(1100,size()*2.6),card);refresh()
 }
 q('[data-ideas]').append(Object.assign(document.createElement('span'),{textContent:'HQ ideas'}),...hqIdeas.map(p=>chip(p.name,p.name,p.x,p.z)));
 clearChoice();
 slider.oninput=()=>{q('output').textContent=size()+' × '+size()+' m';clearTimeout(wait);wait=setTimeout(()=>{search();refresh()},60)};
 clear.onchange=()=>{search();refresh()};
 q('[data-close]').onclick=()=>show(false);
 for(const type of ['pointerdown','wheel'])card.addEventListener(type,e=>e.stopPropagation());
 let turned=()=>{};
 async function show(want=!on){
   if(want&&!ground){
     hint('Loading heights…',true);
     try{ground=await loadHeights()}catch{hint('Heights did not load. Check your connection and try again.');return false}
     paint();search();hint('')
   }
   on=want;card.hidden=!on;view.classList.toggle('heightsOn',on);turned(on);refresh();return on
 }
 function square(ctx,cam,{x,z,size:s}){
   ctx.beginPath();for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]])ctx.lineTo(...cam.screen(x+a*s/2,z+b*s/2));ctx.closePath()
 }
 return {
   show,get on(){return on},get ground(){return on?ground:null},onTurn(f){turned=f},
   // For the map key, when the card itself is put away.
   key:()=>on?[{ramp:stops,marks:['Sea','100','200 m']},{kind:'area',colour:flatColour,text:'Flat enough for a '+size()+' m yard'}]:[],
   tap(x,z){if(!on||!ground.covers(x,z))return false;choose('Here',x,z,false);return true},
   choose:(name)=>{const p=hqIdeas.find(i=>i.name===name);if(p)choose(p.name,p.x,p.z,true)},
   draw(ctx,cam){
     if(!on)return;
     const w=grid.cols*grid.cell,h=grid.rows*grid.cell;
     ctx.save();ctx.transform(...cam.matrix);ctx.imageSmoothingQuality='high';
     ctx.globalAlpha=.84;ctx.drawImage(picture,grid.x,grid.z,w,h);
     ctx.globalAlpha=.5;ctx.drawImage(cover,grid.x,grid.z,w,h);ctx.restore()
   },
   // Numbers go on the top canvas, so tunnels never hide them.
   marks(ctx,cam){
     if(!on)return;
     ctx.save();ctx.lineJoin='round';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='700 12px "Segoe UI",system-ui,sans-serif';
     found.spots.forEach(s=>{square(ctx,cam,s);ctx.lineWidth=1.5;ctx.strokeStyle='#06262b';ctx.stroke()});
     if(chosen){square(ctx,cam,chosen.pad);ctx.fillStyle='#ffffff38';ctx.fill();ctx.lineWidth=6;ctx.strokeStyle='#06262b';ctx.stroke();ctx.lineWidth=3;ctx.strokeStyle='#fff';ctx.stroke()}
     found.spots.forEach((s,i)=>{
       const [a,b]=cam.screen(s.x,s.z);
       ctx.beginPath();ctx.arc(a,b,10,0,7);ctx.fillStyle='#06262b';ctx.fill();ctx.lineWidth=1.5;ctx.strokeStyle=flatColour;ctx.stroke();
       ctx.fillStyle='#fff';ctx.fillText(i+1,a,b+.5)
     });
     ctx.restore()
   }
 }
}
