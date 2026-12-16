import {cassette} from './mallon-production.js?v=2';

// The upper strand goes straight to the yard. Only the empty return
// is reeved through the surface store. The drawing is a schematic.
export function mountBelt(element){
 const mint='#83e5c9',sand='#ffbf78',white='#f2f3eb',muted='#adbfca';
 element.innerHTML=`
 <div style="color:${white};background:#0d222b;border-radius:12px;padding:clamp(10px,2vw,20px);font-variant-numeric:tabular-nums">
   <label style="display:block;cursor:pointer">
     <span style="display:flex;justify-content:space-between;align-items:baseline;font-weight:600">TBM advance <b style="font-size:1.25em;color:${mint}"></b></span>
     <input type="range" min="0" max="60" step="0.5" value="12" aria-label="TBM advance in metres"
       style="display:block;width:100%;margin:0;min-height:34px;padding:0;accent-color:${mint};cursor:ew-resize">
   </label>
   <div style="display:flex;justify-content:space-between;font-size:.8rem;color:${muted}"><span>0 m</span><span>60 m</span></div>
   <svg role="img" aria-label="Wet sand travels left to the yard. The empty belt returns through four moving pulleys to the tunnel boring machine." style="display:block;width:100%;height:auto;margin:10px 0;overflow:visible;font-family:inherit"></svg>
   <div data-readings style="display:grid;gap:12px 5px;border-top:1px solid #37515d;padding-top:13px">
     ${['Belt paid out','Belt in store','Advance left','Refills'].map(key=>`<div><span style="display:block;color:${muted};font-size:.85rem">${key}</span><strong style="display:block;line-height:1.4;font-size:1.12rem"></strong></div>`).join('')}
   </div>
 </div>`;
 const input=element.querySelector('input'),svg=element.querySelector('svg'),
       value=element.querySelector('b'),stats=element.querySelector('[data-readings]'),readings=stats.querySelectorAll('strong');
 function draw(){
   const advance=Number(input.value),{capacity,paid,lift,changes,left}=cassette(advance);
   const stored=capacity-8*lift;
   value.textContent=advance+' m';
   input.setAttribute('aria-valuetext',`${advance} metres advanced, ${paid} metres paid out, ${stored} metres stored, ${left} metres of advance left, ${changes} refills`);
   [paid,stored,left,changes].forEach((n,i)=>{readings[i].textContent=n+(i===3?'':' m')});
   readings[2].style.color=left?mint:sand;
   const w=Math.max(300,Math.round(svg.clientWidth)),small=w<480,ruler=w>=600;
   stats.style.gridTemplateColumns=`repeat(${w<520?2:4},minmax(0,1fr))`;
   const start=ruler?311:191+(w-300)*.19,limit=w-(small?53:76);
   const x=start+(limit-start)*advance/60;
   const lower=125+60*(1-lift/6);
   const line=(d,c,width)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${width}"/>`;
   const text=(x,y,label,colour,anchor='start',size=13)=>`<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${colour}" font-size="${size}" font-weight="600">${label}</text>`;
   const wheel=(cx,cy,r,c)=>`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${c}" stroke="#08171f" stroke-width="1.3"/><circle cx="${cx}" cy="${cy}" r="${r*.36}" fill="#203843" stroke="#d8e1dc" stroke-width=".9"/>`;
   // Five fixed guide wheels alternate with four on a common carriage.
   let wheels='',route='M20 98 H42 a6 6 0 0 1 6 6';
   for(let i=0;i<=4;i++){
     const cx=42+i*24;
     wheels+=wheel(cx,104,6,'#aabcc5');
     if(i===4)break;
     wheels+=wheel(cx+12,lower,6,mint);
     route+=` V${lower} a6 6 0 0 0 12 0 V104 `+(i===3?'a6 6 0 0 1 6 -6':'a6 6 0 0 1 12 0')
   }
   route+=' H'+x;
   let hangers='',loads='';
   for(let a=161,i=0;a<=x-23;a+=small?43:54,i++){
     const both=i%2===0;
     hangers+=line(`M${a-8} 34 h16 M${a} 34 V${both?106:66}`,'#95aab3',4)+
       line(`M${a-5} 34 v6 M${a+5} 34 v6`,white,1.6)+wheel(a,66,6,'#ff832d')+
       (both?wheel(a,106,6,'#ff832d'):'')
   }
   for(let a=32-(paid*2)%23;a<x-12;a+=23){
     if(a<15)continue;
     const h=6+Math.sin(a)*2;
     loads+=`<path d="M${a-7} 56 q5 -${h} 11 -${h} l7 3 6 ${h-3}Z" fill="#b47c48"/>`+
       line(`M${a-3} 52 l6 -${h-4} 6 2`,sand,1.6)
   }
   const tip=small?44:65;
   // Give the machine room to travel on wide screens. Refills occur only
   // when the next increment would exceed the belt already paid out.
   svg.setAttribute('viewBox',`0 0 ${w} 224`);
   svg.innerHTML=`
    ${text(3,17,'← Wet sand to yard',sand)}
    ${text(x+tip/2,17,'TBM',white,'middle')}
    ${line(`M147 30 H${x+tip}`,'#3e5863',5)}
    ${hangers}
    <g transform="translate(${x} 78)">
     <rect x="-10" y="-33" width="${tip+8}" height="66" rx="5" fill="#3e5562" stroke="#9baeb8"/>
     ${line(`M${tip-9} -33 v66 M${tip-18} -33 v66`,'#748995',3)}
     ${line(`M${tip} -38 v76`,mint,6)}
     ${[-32,-16,0,16,32].map(n=>line(`M${tip+2} ${n} h5`,'#e2ebe6',7)).join('')}
    </g>
    ${line('M33 194 V92 H147 V194','#3d5a67',3)}
    ${line(`M34 ${lower} H146`,'#47857e',9)}
    ${wheels}
    ${wheel(20,78,18,'#849aa5')}${wheel(x,78,18,'#849aa5')}
    ${line(`M${x} 58 H20 A20 20 0 0 0 20 98`,sand,3)}
    ${loads}
    ${line(route+` a20 20 0 0 0 0 -40`,mint,2.6)}
    ${text(155,132,'Return to TBM →',mint)}
    ${text(155,161,'Surface store',white)}
    ${text(155,179,'4 moving pulleys',muted)}
    ${text(155,197,'8 spans',muted)}
    ${text(90,216,left?'48 m capacity':'Refill to advance',left?muted:sand,'middle',12)}
    ${ruler?line(`M${start} 161 H${limit}`,'#4c6773',2)+line(`M${start} 161 H${x}`,mint,3)+
      [0,24,48,60].map(n=>{
        const tick=start+(limit-start)*n/60;
        return line(`M${tick} 156 v10`,muted,1)+text(tick,184,n+' m',muted,'middle',12)
      }).join('')+wheel(x,161,6,mint)+
      text((start+limit)/2,212,'48 m of belt covers 24 m of advance',white,'middle',12):''}`
 }
 input.addEventListener('input',draw);
 draw();
 const observer=new ResizeObserver(draw);
 observer.observe(element);
 return ()=>{observer.disconnect();input.removeEventListener('input',draw)}
}
